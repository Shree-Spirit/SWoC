import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const viteEntry = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const authEntry = fileURLToPath(new URL('../server/dev-api.js', import.meta.url));
const children = [
  spawn(process.execPath, [viteEntry, ...process.argv.slice(2)], { cwd: projectRoot, stdio: 'inherit', env: process.env }),
  spawn(process.execPath, [authEntry], { cwd: projectRoot, stdio: 'inherit', env: process.env }),
];

let stopping = false;
function stop(signal = 'SIGTERM', exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (child.exitCode === null) child.kill(signal);
  process.exitCode = exitCode;
}

for (const child of children) {
  child.on('error', (error) => { console.error('Could not start a development server:', error.message); stop('SIGTERM', 1); });
  child.on('exit', (code) => {
    if (!stopping) stop('SIGTERM', code || 0);
  });
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));
