import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/unplugin';

const DATA_ROOT = path.resolve(process.cwd(), '.archive-dist', 'data');
const MEDIA_ROOT = path.resolve(process.cwd(), 'Accounts-Center');
const HAS_LOCAL_ARCHIVE = fs.existsSync(DATA_ROOT) && fs.existsSync(MEDIA_ROOT);
const REMOTE_R2_ORIGIN = process.env.VITE_R2_ORIGIN || 'https://fb-archive.enamulkhanbd.workers.dev';

function guessContentType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    '.json': 'application/json; charset=utf-8',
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
  return map[ext] || 'application/octet-stream';
}

function localArchiveApiPlugin(): Plugin {
  return {
    name: 'local-archive-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const rawUrl = req.url || '';
        const pathname = rawUrl.split('?')[0];

        if (pathname === '/api/auth/me') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ authenticated: true, authEnabled: false, mode: 'local' }));
          return;
        }
        if (pathname === '/api/auth/login' || pathname === '/api/auth/logout') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: true, authenticated: true }));
          return;
        }

        if (pathname.startsWith('/api/data/')) {
          const rel = decodeURIComponent(pathname.slice('/api/data/'.length)).replace(/^\/+/, '');
          const full = path.resolve(DATA_ROOT, rel);
          if (!full.startsWith(DATA_ROOT) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'Not found', rel }));
            return;
          }
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          fs.createReadStream(full).pipe(res);
          return;
        }

        if (pathname.startsWith('/api/media/')) {
          const rel = decodeURIComponent(pathname.slice('/api/media/'.length)).replace(/^\/+/, '');
          const full = path.resolve(MEDIA_ROOT, rel);
          if (!full.startsWith(MEDIA_ROOT) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
            res.statusCode = 404;
            res.end('Not found');
            return;
          }

          const stat = fs.statSync(full);
          const contentType = guessContentType(full);
          const range = req.headers.range;

          if (range) {
            const match = range.match(/bytes=(\d+)-(\d*)/);
            if (match) {
              const start = Number(match[1]);
              const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
              if (start >= stat.size || start > end) {
                res.statusCode = 416;
                res.setHeader('Content-Range', `bytes */${stat.size}`);
                res.end();
                return;
              }
              res.statusCode = 206;
              res.setHeader('Content-Type', contentType);
              res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
              res.setHeader('Content-Length', String(end - start + 1));
              res.setHeader('Accept-Ranges', 'bytes');
              fs.createReadStream(full, { start, end }).pipe(res);
              return;
            }
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', contentType);
          res.setHeader('Content-Length', String(stat.size));
          res.setHeader('Accept-Ranges', 'bytes');
          fs.createReadStream(full).pipe(res);
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [
    stylex.vite(),
    react(),
    ...(HAS_LOCAL_ARCHIVE ? [localArchiveApiPlugin()] : []),
  ],
  server: {
    port: 3000,
    open: false,
    ...(!HAS_LOCAL_ARCHIVE
      ? {
          proxy: {
            '/api': {
              target: REMOTE_R2_ORIGIN,
              changeOrigin: true,
              secure: true,
              cookieDomainRewrite: '',
            },
          },
        }
      : {}),
  },
});
