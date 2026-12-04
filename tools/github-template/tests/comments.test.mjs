// Team comments: Shift+C, then click anything (or select text first). Uses a stand-in for claude.ai's comments API.
//   node tests/comments.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, openPage, reporter } from './harness.mjs';

const r = reporter('Team comments (Shift+C)');
const browser = await launch();
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => {
  window.__opened = [];
  const api = { openComposer: async (t) => { window.__opened.push(t.element ? (t.element.textContent || '').trim().slice(0, 40) : 'range:' + t.range.toString()); return { opened: true }; } };
  window.claude = { use: async (n) => (n === 'comments' ? api : null) };
});
await p.route('http://proto.test/**', (route) => {
  const u = new URL(route.request().url()), f = path.join(root, u.pathname === '/' ? (process.env.FILE || 'index.html') : u.pathname.slice(1));
  return fs.existsSync(f) ? route.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }) : route.fulfill({ status: 404, body: '' });
});
await p.goto('http://proto.test/#start'); await p.waitForTimeout(500);   // #start: the start page (the bare URL opens on the sample video)
await p.fill('#prompt', 'create a product launch video');
r.check('Typing in a text field is unaffected', (await p.inputValue('#prompt')).includes('product') && !(await p.locator('#cmtBanner').isVisible()));
await p.click('#sendBtn'); await p.waitForTimeout(600);
let g = 0; while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
await p.locator('body').click({ position: { x: 5, y: 450 } });
await p.keyboard.press('c');
r.check('Plain C does nothing (public testers won’t trigger it)', !(await p.locator('#cmtBanner').isVisible()));
await p.keyboard.press('Shift+C');
r.check('Shift+C enters comment mode', await p.locator('#cmtBanner').isVisible() && await p.evaluate(() => document.body.classList.contains('commenting')));
await p.keyboard.press('Escape');
r.check('Esc leaves comment mode', !(await p.locator('#cmtBanner').isVisible()));
await p.keyboard.press('Shift+C');
const card = p.locator('.home-q .preset.tpl >> nth=0'), name = (await card.locator('b').first().textContent()).trim();
await card.locator('b').first().click(); await p.waitForTimeout(200);
const opened = await p.evaluate(() => window.__opened);
r.check('Clicking opens the comment box on that element', opened.length === 1 && opened[0].includes(name), JSON.stringify(opened));
r.check('…without triggering it (preset not applied)', !(await p.locator('.home-q .brief-rows').count()));
r.check('Comment mode ends after one comment', !(await p.locator('#cmtBanner').isVisible()));
await p.evaluate(() => { const t = document.querySelector('.home-q .hq-text'), rg = document.createRange(); rg.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); });
await p.keyboard.press('Shift+C'); await p.waitForTimeout(150);
r.check('With text selected, Shift+C comments on that text', (await p.evaluate(() => window.__opened.at(-1))).startsWith('range:create a product launch video'));
r.check('No visible comment button', !(await p.locator('.cmt-btn, #cmtBtn').count()));
r.check('No JS errors', !errs.length, errs[0]);
await p.close();
const { page: q, errors: e2 } = await openPage(browser);
await q.locator('body').click({ position: { x: 5, y: 450 } });
await q.keyboard.press('Shift+C'); await q.waitForTimeout(200);
r.check('Anyone can open comment mode with Shift+C', await q.locator('#cmtBanner').isVisible());
await q.locator('#prompt').click({ force: true }); await q.waitForTimeout(200);
r.check('Without claude.ai comment access, clicking explains how to post', (await q.textContent('#toast')).includes('signed in to claude.ai') && !(await q.locator('#cmtBanner').isVisible()));
r.check('No JS errors (no comments)', !e2.length, e2[0]);
await browser.close();
r.done();
