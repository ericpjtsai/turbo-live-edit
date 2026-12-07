// The player's ⋯ menu on the sample video.
//   Storyboard (before Generate video): Export storyboard only.
//   State 1   latest video, generated: Export storyboard + Export to Vyond Studio (Beta) — Export is simulated for the sample.
//   State 1-2 a video made before Export was released (sidebar → Recent → older video, or #older-video):
//             Export is greyed out; hover shows “Generate this video again to enable export”. Generating it again turns Export on.
//   (State 1-1, another export running, applies to videos made in the full flow: see flow.test.mjs.)
//   node tests/export-menu.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Export menu (player ⋯)');
const browser = await launch();
const file = process.env.FILE || 'index.html';
const items = (p) => p.locator('#vp .vp-menu > button').allInnerTexts().then(a => a.map(s => s.replace(/\s+/g, ' ').trim()).join('|'));
const tipShown = (p) => p.evaluate(() => { const t = document.querySelector('#vp .vm-tip'); return t ? getComputedStyle(t).opacity === '1' : false; });
const rowDone = (p, text, timeout = 15000) => p.waitForFunction((t) => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === t), text, { timeout });

const { page: p, errors } = await openPage(browser, { file, start: false });
await p.waitForTimeout(300);

// Storyboard
r.check('the menu is closed at first', await p.locator('#vp .vp-menu').isHidden());
await p.click('#vp [data-more]');
r.check('on the storyboard, ⋯ only offers Export storyboard', await p.locator('#vp .vp-menu').isVisible() && (await items(p)) === 'Export storyboard');
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#vp [data-boardexport]')]);
const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
r.check('Export storyboard downloads every scene as text', dl.suggestedFilename() === 'storyboard.txt' && (txt.match(/^Scene \d\d — /gm) || []).length === 15 && txt.includes('Total rewards'));
r.check('…and closes the menu', await p.locator('#vp .vp-menu').isHidden());
await p.click('#vp [data-more]'); await p.keyboard.press('Escape');
r.check('Esc closes the menu', await p.locator('#vp .vp-menu').isHidden());

// State 1: generate the sample, then Export is there and on
await p.waitForSelector('#vSummary [data-genvideo]:not([disabled])', { timeout: 40000 });
await p.click('#vSummary [data-genvideo]'); await rowDone(p, 'Video ready');
await p.click('#vp [data-more]');
r.check('state 1: after generating, ⋯ offers Export to Vyond Studio (Beta)', (await items(p)) === 'Export storyboard|Export to Vyond Studio Beta' && (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === null && !(await p.locator('#vp .vm-tip').count()));
await p.click('#vp [data-export]');
r.check('Export on the sample says it is simulated', (await p.locator('.p-bot').last().innerText()).includes('Export to Studio is simulated'));

// State 1-2
await p.click('#toggleSidebar');
r.check('the sidebar lists recent videos, the latest one current', (await p.locator('#navRecent .nr-i').count()) === 2 && (await p.locator('#navRecent .nr-i.on').innerText()).includes('Payroll and total rewards'));
await p.click('#navRecent [data-recent="older"]'); await p.waitForTimeout(400);
r.check('the older video opens as a finished video', (await p.locator('#navRecent .nr-i.on').innerText()).includes('Made before Export') && (await p.locator('#vSummary').innerText()).startsWith('Video'));
await p.click('#vp [data-more]');
r.check('state 1-2: Export is greyed out for a video made before Export', (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === 'true');
r.check('…its tooltip is hidden until hover', !(await tipShown(p)));
await p.hover('#vp [data-export]'); await p.waitForTimeout(250);
r.check('…hover shows “Generate this video again to enable export”', await tipShown(p) && (await p.locator('#vp .vm-tip').textContent()) === 'Generate this video again to enable export');
const box = await p.locator('#vp .vm-tip').boundingBox(), vp = await p.locator('#vp').boundingBox();
r.check('…and the tooltip fits inside the player', box && box.y + box.height <= vp.y + vp.height && box.x >= vp.x && box.x + box.width <= vp.x + vp.width, JSON.stringify(box));
await p.click('#vp [data-export]', { force: true });   // aria-disabled: Playwright would wait for it
r.check('clicking the greyed-out Export offers Generate again in the chat', (await p.locator('.p-bot').last().innerText()).includes('made before Export to Vyond Studio') && await p.locator('.p-bot [data-again]').count() === 1);
await p.locator('.p-bot [data-again]').click(); await p.waitForTimeout(300);
r.check('Generate again renders the final video', (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Generating final video'));
await rowDone(p, 'Video ready');
await p.click('#vp [data-more]');
r.check('…and turns Export on', (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === null && !(await p.locator('#vp .vm-tip').count()));
await p.keyboard.press('Escape');

// The chat can ask for it too
await p.click('#navRecent [data-recent="older"]'); await p.waitForTimeout(400);
await p.fill('#pInput', 'generate the video again'); await p.press('#pInput', 'Enter'); await p.waitForTimeout(300);
r.check('“generate the video again” in the chat renders it again', (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Generating final video'));
await rowDone(p, 'Video ready');
await p.click('#vp [data-more]');
r.check('…and turns Export on', (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === null);
await p.keyboard.press('Escape');

await p.click('#newChat'); await p.waitForTimeout(300);
r.check('New video opens the latest one again', (await p.locator('#navRecent .nr-i.on').innerText()).includes('Payroll and total rewards'));

const text = await p.evaluate(() => document.querySelector('#project').innerText);
r.check('no undefined/null/template text', !BAD.test(text), (text.match(BAD) || [])[0]);
r.check('no JS errors', !errors.length, errors[0]);
await p.close();

const { page: q, errors: e2 } = await openPage(browser, { file, start: false });
await q.evaluate(() => { location.hash = '#older-video'; }); await q.waitForTimeout(400);
await q.click('#vp [data-more]');
r.check('#older-video opens the older video', (await q.locator('#vp [data-export]').getAttribute('aria-disabled')) === 'true');
r.check('no JS errors (direct link)', !e2.length, e2[0]);
await q.close();

await browser.close();
r.done();
