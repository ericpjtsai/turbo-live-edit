// Bundles each page into one self-contained file: index.html → dist/turbo.html, version-8/index.html → dist/turbo-v8.html
// Stylesheets and scripts are inlined in the order the page loads them, and the media/ files are
// embedded as data URIs through window.SCENE_MEDIA (the app reads that first, then falls back to scenes/).
// Version 8's own pictures (version-8/assets/) become data URIs too.
//   node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const dataUri = (p, type) => `data:${type};base64,${readFileSync(join(root, p)).toString('base64')}`;

// scenes/<name>.mp4 → SCENE_MEDIA[name].video, scenes/<id>.jpg → SCENE_MEDIA[id].poster
const media = {};
for (const f of readdirSync(join(root, 'scenes'))) {
  if (extname(f) === '.mp4') media[basename(f, '.mp4')] = { video: dataUri(`scenes/${f}`, 'video/mp4') };
  if (extname(f) === '.jpg') media[basename(f, '.jpg')] = { poster: dataUri(`scenes/${f}`, 'image/jpeg') };
}

const bundle = (page, out) => {
  const dir = dirname(page);
  let html = read(page);
  html = html.replace(/<link rel="stylesheet" href="([^":]+)">/g, (_, href) => `<style>\n${read(join(dir, href))}</style>`);
  let first = true;
  html = html.replace(/<script src="([^":]+)"><\/script>/g, (_, src) => {
    const js = read(join(dir, src)).replace(/<\/script/gi, '<\\/script');
    const pre = first ? `<script>window.SCENE_MEDIA = ${JSON.stringify(media)};</script>\n` : '';
    first = false;
    return `${pre}<script>\n// ── ${src} ──\n${js}</script>`;
  });
  html = html.replace(/(["'(])assets\/([\w.-]+\.gif)/g, (_, q, f) => q + dataUri(join(dir, 'assets', f), 'image/gif'));
  writeFileSync(join(root, out), html);
  console.log(`${out}  ${(html.length / 1e6).toFixed(1)} MB`);
};
mkdirSync(join(root, 'dist'), { recursive: true });
bundle('index.html', 'dist/turbo.html');
bundle('version-8/index.html', 'dist/turbo-v8.html');
