// Reference screenshots of every live-edit state, for handover/README.md. Rerun after a design change:
//   node tools/screens.mjs            → handover/screens/desktop/*.jpg (1440×900) and handover/screens/phone/*.jpg (390×844)
// On a phone the chat and the workspace are one long page, so each phone state is shot at the chat (-chat) or the workspace (-work).
import { chromium } from 'playwright';
import http from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
const server = http.createServer(async (req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try { const body = await readFile(join(root, p === '/' ? 'index.html' : p)); res.writeHead(200, { 'Content-Type': TYPES[extname(p)] || 'text/html' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

// Each state: what to do to reach it, then which phone view shows it
const press = (page, sel) => page.$eval(sel, (el) => el.click());
const editScene = async (page, i, text) => {
  await press(page, `#v10ScriptList .v10-row[data-sc="${i}"] [data-editscene]`); await page.waitForTimeout(400);
  if (text) { await page.fill('#pInput', text); await page.keyboard.press('Enter'); await page.waitForTimeout(400); }
};
const STATES = [
  ['01-brief', ['chat'], async () => {}],
  ['02-preparing-script', ['work'], async (p) => { await press(p, '[data-genboard]'); await p.waitForTimeout(1200); }],
  ['03-preparing-visuals', ['work'], async (p) => { await p.waitForTimeout(2600); }],
  ['04-preview-ready', ['chat', 'work'], async (p) => { await p.waitForSelector('#vsHGen:not([disabled]):not([hidden])', { timeout: 90000 }); await p.waitForTimeout(900); }],
  ['05-edit-draft', ['chat', 'work'], async (p) => { await editScene(p, 1); }],
  ['06-queue', ['chat', 'work'], async (p) => { await p.fill('#pInput', 'Make it shorter'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); await editScene(p, 2, 'Make it darker'); }],
  ['07-plan', ['chat'], async (p) => { await press(p, '#pSend'); await p.waitForSelector('[data-chgo]:not([disabled])', { timeout: 15000 }); await p.waitForTimeout(700); }],
  ['08-updating', ['work'], async (p) => { await press(p, '[data-chgo]:not([disabled])'); await p.waitForTimeout(900); }],
  ['09-edited', ['chat', 'work'], async (p) => { await p.waitForFunction(() => !document.querySelector('.v10-updtag'), null, { timeout: 30000 }); await p.waitForTimeout(900); }],
  ['10-plan-conflict', ['chat'], async (p) => { await p.fill('#pInput', 'Make the presenter in scene 1 a woman'); await press(p, '#pSend'); await p.waitForSelector('.ch-hot', { timeout: 15000 }); await p.waitForTimeout(700); }],
  ['11-cancel', ['chat'], async (p) => { await press(p, '[data-chcancel]:not([disabled])'); await p.waitForTimeout(700); }],
  ['12-generating', ['work'], async (p) => { await p.waitForSelector('#vsHGen:not([disabled])'); await press(p, '#vsHGen'); await p.waitForTimeout(1200); }],
  ['13-generated', ['chat', 'work'], async (p) => { await p.waitForSelector('[data-vsdl]:not([aria-disabled="true"])', { timeout: 90000 }); await p.waitForTimeout(900); }],
  ['14-edited-after-video', ['chat', 'work'], async (p) => {
    await editScene(p, 4, 'Make it brighter'); await press(p, '#pSend'); await p.waitForSelector('[data-chgo]:not([disabled])', { timeout: 15000 }); await p.waitForTimeout(400); await press(p, '[data-chgo]:not([disabled])');
    await p.waitForFunction(() => !document.querySelector('.v10-updtag') && document.querySelector('.v10-edtag'), null, { timeout: 30000 }); await p.waitForTimeout(900); }],
  ['15-version-menu', ['work'], async (p) => { await press(p, '#vsHGen'); await p.waitForFunction(() => !V().finalizing && V().finalReady, null, { timeout: 90000 }); await p.waitForTimeout(900); await p.evaluate(() => { window.TURBO_VERSION_HISTORY_UI = true; renderThumbs(); renderCard(); }); await p.waitForTimeout(300); await p.click('#vsHist'); await p.waitForTimeout(500); }],   // the latest version gets its video, then the menu opens with a real click (no keyboard focus ring)
  ['16-viewing-version', ['work'], async (p) => { await p.click('.vv-menu [data-vvpick="1"]', { position: { x: 12, y: 12 } }); await p.waitForTimeout(900); }],
];

// Playwright's own Chromium (npx playwright install chromium), or another build at CHROMIUM_PATH
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const errors = [];
try {
  for (const [kind, viewport, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const out = join(root, 'handover/screens', kind); await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
    const page = await (await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile })).newPage();
    await page.addInitScript(() => { Math.random = () => 0.42; });   // same picks every run
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url); await page.waitForSelector('[data-genboard]'); await page.waitForTimeout(800);
    for (const [name, views, reach] of STATES) {
      await reach(page);
      const shot = (file) => page.screenshot({ path: join(out, file), type: 'jpeg', quality: 80 });
      if (!mobile) { await shot(`${name}.jpg`); continue; }
      for (const view of views) {
        await page.evaluate((v) => {
          const r = document.querySelector(v === 'chat' ? '.p-composer' : '#pTabs').getBoundingClientRect();
          scrollBy(0, v === 'chat' ? r.bottom + 40 - innerHeight : r.top - 8);
        }, view);
        await page.waitForTimeout(300); await shot(`${name}-${view}.jpg`);
      }
    }
    console.log(`${kind}: ${STATES.length} states`);
    await page.context().close();
  }
} finally { await browser.close(); server.close(); }
if (errors.length) { console.error(`Page errors:\n${errors.join('\n')}`); process.exit(1); }
