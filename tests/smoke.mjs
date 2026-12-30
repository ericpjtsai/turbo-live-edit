// Smoke test: open the page, generate the preview, edit a scene through the chat, generate the video.
// Fails on any page error. No API key needed (without Claude the page uses its built-in rules).
//   npm test                      the split files, served by a throwaway static server
//   FILE=dist/turbo.html npm test the one-file build (run npm run build first)
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try { const body = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'text/html' }); res.end(body); }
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
      await press(page, '#v10ScriptList .v10-row.is-active [data-editscene]');
      await page.fill('#pInput', 'Make it shorter');
      await page.keyboard.press('Enter');
      await page.waitForSelector('#pPending:not([hidden])');
    });
    await step('says the plan back and applies it on Confirm', async () => {
      await press(page, '#pSend');
      await page.waitForSelector('[data-chgo]:not([disabled])', { timeout: 15000 });
      await press(page, '[data-chgo]:not([disabled])');
      await page.waitForSelector('.v10-edtag', { timeout: 30000 });
    });
    await step('generates the video', async () => {
      await page.waitForSelector('#vsHGen:not([disabled])', { timeout: 60000 });
      await press(page, '#vsHGen');
      await page.waitForSelector('[data-vsdl]:not([disabled])', { timeout: 90000 });
    });
    if (viewport.width > 900) await step('version history: an edit to an older version becomes a new version, without a video', async () => {
      // docs/VERSIONS.md, rules 3 and 6. Version 1 is the preview, version 2 has the video.
      const off = (sel) => page.$eval(`#vCard ${sel}`, (el) => el.getAttribute('aria-disabled') === 'true');
      await page.waitForFunction(() => V().vids?.[1]?.file && !V().finalizing, null, { timeout: 90000 });
      await page.evaluate(() => { window.TURBO_VERSION_HISTORY_UI = true; renderThumbs(); });
      await press(page, '#vsHist'); await press(page, '.vv-menu [data-vvpick="1"]');
      await page.waitForFunction(() => V().vvView === 1 && !pInput.disabled);
      if (!(await off('[data-vsdl]'))) throw new Error('version 1 has no video, so Download should be off');
      await press(page, '#v10ScriptList .v10-row.is-active [data-editscene]');
      await page.fill('#pInput', 'Make it brighter'); await page.keyboard.press('Enter');
      await press(page, '#pSend');
      await page.waitForSelector('[data-chgo]:not([disabled])', { timeout: 15000 }); await press(page, '[data-chgo]:not([disabled])');
      await page.waitForFunction(() => { const x = V().vids[2]; return x && x.from === 1 && x.branch && !V().vvView; }, null, { timeout: 30000 });
      await page.waitForTimeout(300);
      if (!(await off('[data-vsdl]')) || !(await off('[data-vsexp]'))) throw new Error('the new version has no video, so Download and Export should be off');
      await press(page, '#vsHist'); await press(page, '.vv-menu [data-vvpick="2"]');
      await page.waitForFunction(() => V().vvView === 2); await page.waitForTimeout(300);
      if (await off('[data-vsdl]')) throw new Error('version 2 has a video, so Download should be on');
    });
    await page.close();
  }
} finally {
  await browser.close(); server.close();
}
if (errors.length) { console.error(`\nPage errors:\n${errors.join('\n')}`); process.exit(1); }
console.log('\nAll good.');
