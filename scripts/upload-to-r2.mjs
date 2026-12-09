import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const BUCKET = process.env.R2_BUCKET || 'fb-archive-data';
const PREFIX = process.env.R2_PREFIX || 'facebook';
const CONCURRENCY = Number(process.env.R2_CONCURRENCY || 12);
const ONLY_DATA = process.argv.includes('--data-only');
const ONLY_MEDIA = process.argv.includes('--media-only');
const DRY_RUN = process.argv.includes('--dry-run');

const DATA_DIR = path.join(ROOT, '.archive-dist', 'data');
const ARCHIVE_DIR = path.join(ROOT, 'Accounts-Center');
const STATE_FILE = path.join(ROOT, '.archive-dist', '.r2-uploaded.json');

const MEDIA_EXTENSIONS = new Set([
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg',
  '.mp4', '.mov', '.webm', '.m4v', '.3gp', '.avi',
  '.mp3', '.m4a', '.wav', '.ogg', '.aac', '.opus',
  '.pdf',
]);

const CONTENT_TYPES = {
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.pdf': 'application/pdf',
};

function walkFiles(dir, filterFn, baseDir = dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, filterFn, baseDir));
    } else if (!filterFn || filterFn(full)) {
      const rel = path.relative(baseDir, full).replace(/\\/g, '/');
      results.push({ full, rel, size: fs.statSync(full).size });
    }
  }
  return results;
}

function loadUploadedState() {
  if (!fs.existsSync(STATE_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch {
    return {};
  }
}

function saveUploadedState(state) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

async function uploadOne(item) {
  const ext = path.extname(item.full).toLowerCase();
  const contentType = CONTENT_TYPES[ext] || 'application/octet-stream';
  const r2ObjectPath = `${BUCKET}/${item.key}`;

  if (DRY_RUN) return;

  const wranglerBin = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const cmd = process.execPath;
  const args = [
    wranglerBin,
    'r2',
    'object',
    'put',
    r2ObjectPath,
    '--file',
    item.full,
    '--content-type',
    contentType,
    '--remote',
  ];

  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await execFileAsync(cmd, args);
      return;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, attempt * 1500));
      }
    }
  }
  throw lastErr;
}

async function main() {
  if (!fs.existsSync(DATA_DIR)) {
    console.error('Error: Run `npm run preprocess` first to generate .archive-dist/data/');
    process.exit(1);
  }

  const dataFiles = ONLY_MEDIA
    ? []
    : walkFiles(DATA_DIR, f => f.endsWith('.json')).map(f => ({
        ...f,
        key: `${PREFIX}/data/${f.rel}`,
      }));

  const mediaFiles = ONLY_DATA
    ? []
    : [
        ...walkFiles(path.join(ARCHIVE_DIR, 'your_facebook_activity'), f =>
          MEDIA_EXTENSIONS.has(path.extname(f).toLowerCase())
        ).map(f => ({
          ...f,
          key: `${PREFIX}/media/your_facebook_activity/${f.rel}`,
        })),
        ...walkFiles(path.join(ARCHIVE_DIR, 'files'), f =>
          MEDIA_EXTENSIONS.has(path.extname(f).toLowerCase())
        ).map(f => ({
          ...f,
          key: `${PREFIX}/media/files/${f.rel}`,
        })),
      ];

  const allItems = [...dataFiles, ...mediaFiles];
  const uploaded = loadUploadedState();

  const pending = allItems.filter(item => {
    // Always re-upload JSON data files; skip unchanged media files
    if (item.key.startsWith(`${PREFIX}/data/`)) return true;
    return uploaded[item.key] !== item.size;
  });

  const totalMB = (pending.reduce((s, i) => s + i.size, 0) / 1024 / 1024).toFixed(2);
  console.log(
    `R2 Sync -> bucket "${BUCKET}" (prefix "${PREFIX}/"): ${pending.length} files to upload (${totalMB} MB), ${
      allItems.length - pending.length
    } skipped.${DRY_RUN ? ' [DRY RUN]' : ''}`
  );

  let completed = 0;
  let failed = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < pending.length) {
      const idx = cursor++;
      const item = pending[idx];
      try {
        await uploadOne(item);
        if (!DRY_RUN) uploaded[item.key] = item.size;
        completed++;
        if (completed % 25 === 0 || completed === pending.length) {
          console.log(`  Uploaded ${completed}/${pending.length} (${failed} failed)`);
          if (!DRY_RUN) saveUploadedState(uploaded);
        }
      } catch (err) {
        failed++;
        console.error(`  Failed ${item.key}:`, err.message);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  if (!DRY_RUN) saveUploadedState(uploaded);
  console.log(`R2 sync complete: ${completed} uploaded, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

main();
