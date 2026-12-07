#!/usr/bin/env node
// Export the prototype as a GitHub-ready project.
//
//   node tools/export_github.mjs [outDir]        (default: ./export)
//
// index.html (one self-contained file, used for the claude.ai artifact) is split into:
//   index.html          markup only
//   src/styles.css      all CSS
//   src/ai-prompts.js   every Claude prompt + the JSON schema each answer must follow
//   src/app.js          all flow logic and algorithms (inference, ranking, story judgement, briefs)
//   presets/, scenes/   preview clips and sample scene art as real files instead of inlined data URIs
// plus the files in tools/github-template/ (Claude server, build script, docs, tests).
// Re-run any time; the output folder is replaced.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const out = path.resolve(process.argv[2] || path.join(root, 'export'));
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const take = (re, what) => { const m = html.match(re); if (!m) throw new Error(`Could not find ${what} in index.html`); return m; };

// 1. CSS: the single <style> block in <head>
const css = take(/<style>\n?([\s\S]*?)<\/style>/, 'the <style> block')[1];

// 2. App script: the last <script> block (after the media block)
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const appMatch = scripts.at(-1);
let app = appMatch[1];

// 3. Prompts: the block between the AI-PROMPTS markers inside the app script
const pm = app.match(/[ \t]*\/\/ AI-PROMPTS:START[^\n]*\n([\s\S]*?)[ \t]*\/\/ AI-PROMPTS:END\n/);
if (!pm) throw new Error('Could not find the AI-PROMPTS markers in index.html');
const prompts = `// Claude prompts used by Turbo's "Shape my story" step.
// Loaded by the browser (window.AI_PROMPTS) and by server.mjs (globalThis.AI_PROMPTS), so both use the same schemas.
// Exported from index.html by tools/export_github.mjs; edit here once the project lives on GitHub.
(function (root) {
${pm[1].replace(/^  /gm, '  ')}
  root.AI_PROMPTS = AI_PROMPTS;
})(typeof window !== 'undefined' ? window : globalThis);
`;
app = app.replace(pm[0], '  const AI_PROMPTS = window.AI_PROMPTS;   // defined in src/ai-prompts.js\n');

// 4. Markup: drop inline CSS, media and script; link the new files
let page = html
  .replace(/<style>[\s\S]*?<\/style>/, '<link rel="stylesheet" href="src/styles.css">')
  .replace(/<!-- PRESET-MEDIA:START[\s\S]*?<!-- PRESET-MEDIA:END -->\n?/, '')
  .replace(/<!-- SCENE-MEDIA:START[\s\S]*?<!-- SCENE-MEDIA:END -->\n?/, '')
  .replace(appMatch[0], `<script>
  // Where the browser sends AI requests when it is not running on claude.ai (see server.mjs).
  // Remove this line to run without AI: Turbo then uses its built-in suggestion templates.
  window.TURBO_AI_ENDPOINT = '/api/ai';
  // Where the credit pill reads the balance (see server.mjs and docs/CREDITS.md). Remove it to show the demo balance.
  window.TURBO_CREDITS_ENDPOINT = '/api/credits';
</script>
<script src="src/ai-prompts.js"></script>
<script src="src/app.js"></script>`);

// 5. Write everything
fs.rmSync(out, { recursive: true, force: true });
const write = (rel, data) => { const p = path.join(out, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, data); };
write('index.html', page);
write('src/styles.css', css.replace(/^  /gm, ''));
write('src/ai-prompts.js', prompts);
write('src/app.js', `// Vyond Turbo prototype: flow, algorithms and UI. Exported from index.html by tools/export_github.mjs.\n${app.replace(/^\n/, '')}`);
fs.mkdirSync(path.join(out, 'presets'), { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'presets'))) fs.copyFileSync(path.join(root, 'presets', f), path.join(out, 'presets', f) ) ;
fs.cpSync(path.join(root, 'scenes'), path.join(out, 'scenes'), { recursive: true });
fs.cpSync(path.join(here, 'github-template'), out, { recursive: true });
fs.copyFileSync(path.join(here, 'import_clips.py'), path.join(out, 'scripts', 'import_clips.py'));

const kb = (rel) => Math.round(fs.statSync(path.join(out, rel)).size / 1024) + ' KB';
console.log(`Exported to ${out}`);
['index.html', 'src/styles.css', 'src/ai-prompts.js', 'src/app.js'].forEach(f => console.log(`  ${f.padEnd(20)} ${kb(f)}`));
console.log(`  presets/             ${fs.readdirSync(path.join(out, 'presets')).length} files`);
console.log('Next: cd into it, npm install, cp .env.example .env, npm start');
