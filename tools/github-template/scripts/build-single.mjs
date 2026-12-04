// Bundle the project back into one self-contained HTML file (dist/turbo.html):
// CSS, prompts, app script, preset clips and scene art are all inlined. Use it to publish the
// prototype as a claude.ai artifact, where AI calls go through the `sample` capability
// instead of server.mjs.   npm run build:single
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const inlineScript = (code) => `<script>\n${code.replace(/<\/script/gi, '<\\/script')}</script>`;

const collect = (folder) => {
  const media = {};
  for (const f of fs.readdirSync(path.join(root, folder)).sort()) {
    const ext = path.extname(f), id = path.basename(f, ext);
    const kind = { '.jpg': ['poster', 'image/jpeg'], '.png': ['poster', 'image/png'], '.mp4': ['video', 'video/mp4'] }[ext];
    if (!kind) continue;
    (media[id] ||= {})[kind[0]] = `data:${kind[1]};base64,${fs.readFileSync(path.join(root, folder, f)).toString('base64')}`;
  }
  return media;
};
const media = collect('presets'), scenes = collect('scenes');

let html = read('index.html');
const swap = (from, to) => { if (!html.includes(from)) throw new Error(`index.html no longer contains: ${from}`); html = html.replace(from, () => to); };
swap('<link rel="stylesheet" href="src/styles.css">', `<style>\n${read('src/styles.css')}</style>`);
html = html.replace(/<script>\s*\/\/ Where the browser sends AI requests[\s\S]*?<\/script>\n/, '');   // artifacts use `sample`, not a server
swap('<script src="src/ai-prompts.js"></script>', `<!-- PRESET-MEDIA:START -->\n<script>window.PRESET_MEDIA = ${JSON.stringify(media)};</script>\n<!-- PRESET-MEDIA:END -->\n<!-- SCENE-MEDIA:START -->\n<script>window.SCENE_MEDIA = ${JSON.stringify(scenes)};</script>\n<!-- SCENE-MEDIA:END -->\n` + inlineScript(read('src/ai-prompts.js')));
swap('<script src="src/app.js"></script>', inlineScript(read('src/app.js')));

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/turbo.html'), html);
console.log(`dist/turbo.html  ${Math.round(html.length / 1024)} KB (publish with the sample capability for AI suggestions)`);
