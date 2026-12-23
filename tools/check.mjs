// Fast check (no browser): every script parses, every file index.html loads exists, and the one-file build runs.
//   node tools/check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const files = [...html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^":]+)"/g)].map((m) => m[1]);
let failed = false;
for (const f of files) {
  if (!existsSync(join(root, f))) { console.error(`missing: ${f}`); failed = true; continue; }
  if (f.endsWith('.js')) {
    try { execFileSync(process.execPath, ['--check', join(root, f)], { stdio: 'pipe' }); }
    catch (e) { console.error(`syntax error in ${f}\n${e.stderr}`); failed = true; }
  }
}
if (!failed) execFileSync(process.execPath, [join(root, 'tools/build.mjs')], { stdio: 'inherit' });
console.log(failed ? 'check failed' : `ok: ${files.length} files`);
process.exit(failed ? 1 : 0);
