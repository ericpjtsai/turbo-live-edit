// Smoke test: open the page, generate the preview, edit a scene through the chat, generate the video.
// Fails on any page error. No API key needed (without Claude the page uses its built-in rules).
//   npm test                      the split files, served by a throwaway static server
//   FILE=dist/turbo.html npm test the one-file build (run npm run build first)
//   FILE=version-8/ npm test      version 8 (FILE=dist/turbo-v8.html for its one-file build); selectors cover both pages
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.gif': 'image/gif' };
const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try { const body = await readFile(join(root, p.endsWith('/') ? `${p}index.html` : p)); res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'text/html' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/${process.env.FILE || ''}`;

const press = (page, sel) => page.$eval(sel, (el) => el.click());   // some buttons only show on hover
const step = async (name, fn) => { process.stdout.write(`${name} … `); await fn(); console.log('ok'); };
// Playwright's own Chromium (npx playwright install chromium), or another build at CHROMIUM_PATH
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const errors = [];
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    console.log(`\n${viewport.width}×${viewport.height}`);
    const page = await browser.newPage({ viewport });
    page.on('pageerror', (e) => errors.push(e.message));
    await step('opens on the project brief', async () => { await page.goto(url); await page.waitForSelector('[data-genboard]'); });
    await step('generates the preview', async () => {
      await press(page, '[data-genboard]');
      await page.waitForSelector('#vsHGen:not([disabled]):not([hidden])', { timeout: 90000 });
    });
    await step('queues an edit from a script row', async () => {
      await press(page, '#v10ScriptList .v10-row.is-active [data-editscene], #scriptList .sc-row.sel [data-editscene]');
      await page.fill('#pInput', 'Make it shorter');
      await page.keyboard.press('Enter');
      await page.waitForSelector('#pPending:not([hidden])');
    });
    await step('says the plan back and applies it on Confirm', async () => {
      await press(page, '#pSend');
      await page.waitForSelector('[data-chgo]:not([disabled])', { timeout: 15000 });
      await press(page, '[data-chgo]:not([disabled])');
      await page.waitForSelector('.v10-edtag, #scriptList .tag:not(.updating)', { timeout: 30000 });
    });
    await step('generates the video', async () => {
      await page.waitForSelector('#vsHGen:not([disabled])', { timeout: 60000 });
      await press(page, '#vsHGen');
      await page.waitForSelector('[data-vsdl]:not([aria-disabled="true"])', { timeout: 90000 });
    });
    await page.close();
  }
} finally {
  await browser.close(); server.close();
}
if (errors.length) { console.error(`\nPage errors:\n${errors.join('\n')}`); process.exit(1); }
console.log('\nAll good.');
