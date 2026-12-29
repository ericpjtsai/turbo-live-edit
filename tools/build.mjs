// Bundles the app into one self-contained file: dist/turbo.html
// Stylesheets and scripts are inlined in the order index.html loads them, and the media/ files are
// embedded as data URIs through window.SCENE_MEDIA (the app reads that first, then falls back to scenes/).
//   node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const dataUri = (p, type) => `data:${type};base64,${readFileSync(join(root, p)).toString('base64')}`;

// scenes/<name>.mp4 → SCENE_MEDIA[name].video, scenes/<id>.jpg → SCENE_MEDIA[id].poster, scenes/<name>.webp → SCENE_MEDIA[name].image
const media = {};
for (const f of readdirSync(join(root, 'scenes'))) {
  if (extname(f) === '.mp4') media[basename(f, '.mp4')] = { video: dataUri(`scenes/${f}`, 'video/mp4') };
  if (extname(f) === '.jpg') media[basename(f, '.jpg')] = { poster: dataUri(`scenes/${f}`, 'image/jpeg') };
  if (extname(f) === '.webp') media[basename(f, '.webp')] = { image: dataUri(`scenes/${f}`, 'image/webp') };   // character figures (background removed)
}

let html = read('index.html');
html = html.replace(/<link rel="stylesheet" href="([^":]+)">/g, (_, href) => `<style>\n${read(href)}</style>`);
let first = true;
html = html.replace(/<script src="([^":]+)"><\/script>/g, (_, src) => {
  const js = read(src).replace(/<\/script/gi, '<\\/script');
  const pre = first ? `<script>window.SCENE_MEDIA = ${JSON.stringify(media)};</script>\n` : '';
  first = false;
  return `${pre}<script>\n// ── ${src} ──\n${js}</script>`;
});
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist/turbo.html'), html);
console.log(`dist/turbo.html  ${(html.length / 1e6).toFixed(1)} MB`);
