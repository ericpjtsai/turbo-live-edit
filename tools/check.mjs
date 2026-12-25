// Fast check (no browser): every script parses, every file each page loads exists, and the one-file builds run.
//   node tools/check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// both pages: the current one and version 8 (version-8/index.html loads its files relative to its folder)
const files = ['index.html', 'version-8/index.html'].flatMap((page) => [...readFileSync(join(root, page), 'utf8')
  .matchAll(/<(?:script src|link rel="stylesheet" href)="([^":]+)"/g)].map((m) => join(dirname(page), m[1])));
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
