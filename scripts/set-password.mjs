import crypto from 'node:crypto';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';

const ROOT = process.cwd();
const WRANGLER_BIN = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');

function promptHidden(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
    });

    const origWrite = rl._writeToOutput;
    rl._writeToOutput = function (str) {
      if (rl.stdoutMuted) {
        if (str === '\r\n' || str === '\n' || str === '\r') {
          origWrite.call(this, '\n');
        }
      } else {
        origWrite.call(this, str);
      }
    };

    rl.stdoutMuted = false;
    rl.question(question, answer => {
      rl.close();
      resolve(answer);
    });
    rl.stdoutMuted = true;
  });
}

function putSecret(name, value) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [WRANGLER_BIN, 'secret', 'put', name], {
      stdio: ['pipe', 'inherit', 'inherit'],
    });

    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error(`wrangler secret put ${name} exited with code ${code}`));
    });

    child.stdin.write(`${value}\n`);
    child.stdin.end();
  });
}

async function main() {
  console.log('\n🔐 Facebook Archive — Easy Password Setup\n');

  let password = process.argv[2];
  if (!password) {
    password = (await promptHidden('Enter new archive password: ')).trim();
    if (!password) {
      console.error('❌ Password cannot be empty.');
      process.exit(1);
    }
    const confirm = (await promptHidden('Confirm new password: ')).trim();
    if (password !== confirm) {
      console.error('❌ Passwords do not match. Please try again.');
      process.exit(1);
    }
  }

  const sessionSecret = crypto.randomBytes(32).toString('hex');

  console.log('\nUpdating Cloudflare Worker secrets...');
  await putSecret('ARCHIVE_PASSWORD', password);
  await putSecret('SESSION_SECRET', sessionSecret);

  console.log('\n✅ Done! Your new password is active immediately (old sessions have been signed out).');
  console.log('   Open: https://fb-archive.enamulkhanbd.workers.dev\n');
}

main().catch(err => {
  console.error('\n❌ Failed to update password:', err.message);
  process.exit(1);
});
