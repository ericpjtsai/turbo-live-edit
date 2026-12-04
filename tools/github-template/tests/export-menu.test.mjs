// The player's ⋯ menu: Download and Export to Vyond Studio (Beta).
//   State 1   latest video: both items work.
//   State 1-1 another export is running: Export is greyed out; hover shows “Currently exporting video, try again later”.
//   State 1-2 a video made before Export was released (sidebar → Recent → older video, or #older-video):
//             Export is greyed out; hover shows “Generate this video again to enable export”. Generating it again turns Export on.
//   node tests/export-menu.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Export menu (player ⋯)');
const browser = await launch();
const file = process.env.FILE || 'index.html';
const item = (p, k) => p.locator(`#vp [data-${k}]`);
const tipShown = (p) => p.evaluate(() => { const t = document.querySelector('#vp .vm-tip'); return t ? getComputedStyle(t).opacity === '1' : false; });

const { page: p, errors } = await openPage(browser, { file, start: false });
await p.waitForTimeout(300);

// State 1
r.check('the menu is closed at first', await p.locator('#vp .vp-menu').isHidden());
await p.click('#vp [data-more]');
r.check('⋯ opens Download and Export to Vyond Studio (Beta)', await p.locator('#vp .vp-menu').isVisible()
  && (await p.locator('#vp .vp-menu > button').allInnerTexts()).map(s => s.replace(/\s+/g, ' ').trim()).join('|') === 'Download|Export to Vyond Studio Beta');
r.check('state 1: Export is on for the latest video', (await item(p, 'export').getAttribute('aria-disabled')) === null && !(await p.locator('#vp .vm-tip').count()));
r.check('captions and speed are their own player buttons now', await p.locator('#vp .vp-bar > [data-cap]').count() === 1 && await p.locator('#vp .vp-bar > [data-speed]').count() === 1);
await p.keyboard.press('Escape');
r.check('Esc closes the menu', await p.locator('#vp .vp-menu').isHidden());

await p.click('#vp [data-more]'); await item(p, 'download').click();
r.check('Download closes the menu and shows progress', await p.locator('#vp .vp-menu').isHidden() && (await p.locator('.p-wrow').last().textContent()).includes('Preparing the download'));
await p.waitForFunction(() => document.querySelector('.p-wrow:last-of-type .wr-t')?.textContent.includes('downloaded') || [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent.includes('Video downloaded')), null, { timeout: 5000 });
r.check('…then says the video is downloaded', true);

// State 1-1
await p.click('#vp [data-more]'); await item(p, 'export').click();
r.check('Export starts an export', (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Exporting to Vyond Studio'));
await p.click('#vp [data-more]');
r.check('state 1-1: Export is greyed out while an export runs', (await item(p, 'export').getAttribute('aria-disabled')) === 'true' && (await item(p, 'download').getAttribute('aria-disabled')) === null);
r.check('…its tooltip is hidden until hover', !(await tipShown(p)));
await item(p, 'export').hover(); await p.waitForTimeout(200);
r.check('…hover shows “Currently exporting video, try again later”', await tipShown(p) && (await p.locator('#vp .vm-tip').textContent()) === 'Currently exporting video, try again later');
const box = await p.locator('#vp .vm-tip').boundingBox(), vp = await p.locator('#vp').boundingBox();
r.check('…and the tooltip fits inside the player', box && box.y + box.height <= vp.y + vp.height && box.x >= vp.x && box.x + box.width <= vp.x + vp.width, JSON.stringify(box));
await item(p, 'export').click({ force: true });   // aria-disabled: Playwright would wait for it
r.check('…clicking it does nothing', (await p.locator('.p-wrow.busy').count()) === 1);
await p.keyboard.press('Escape');
await p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Exported to Vyond Studio'), null, { timeout: 12000 });
r.check('the export finishes with a message', (await p.locator('.p-bot').last().textContent()).includes('in Vyond Studio now'));
await p.click('#vp [data-more]');
r.check('…and Export is on again', (await item(p, 'export').getAttribute('aria-disabled')) === null);
await p.keyboard.press('Escape');

// State 1-2
await p.click('#toggleSidebar');
r.check('the sidebar lists recent videos, the latest one current', (await p.locator('#navRecent .nr-i').count()) === 2 && (await p.locator('#navRecent .nr-i.on').textContent()).trim() === 'Elf office, Monday');
await p.click('#navRecent [data-recent="older"]'); await p.waitForTimeout(300);
r.check('the older video opens', (await p.locator('#navRecent .nr-i.on').innerText()).includes('first cut') && await p.locator('#vp .vp-seg').count() === 5);
await p.click('#vp [data-more]');
r.check('state 1-2: Export is greyed out for a video made before Export', (await item(p, 'export').getAttribute('aria-disabled')) === 'true');
await item(p, 'export').hover(); await p.waitForTimeout(200);
r.check('…hover shows “Generate this video again to enable export”', await tipShown(p) && (await p.locator('#vp .vm-tip').textContent()) === 'Generate this video again to enable export');
await item(p, 'download').hover(); await p.waitForTimeout(200);
r.check('…Download still works for it', (await item(p, 'download').getAttribute('aria-disabled')) === null && !(await tipShown(p)));
await item(p, 'export').click({ force: true });   // aria-disabled: Playwright would wait for it
r.check('clicking the greyed-out Export offers Generate again in the chat', (await p.locator('.p-bot').last().textContent()).includes('made before Export to Vyond Studio') && await p.locator('.p-bot [data-again]').count() === 1);
await p.locator('.p-bot [data-again]').click(); await p.waitForTimeout(300);
r.check('Generate again re-renders the whole video', (await p.locator('.vthumb').count()) === 5 && (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Generating your video') && await p.locator('#vp [data-more]').isDisabled());
await p.waitForFunction(() => !document.querySelector('.p-wrow.busy'), null, { timeout: 15000 });
r.check('…then says Export is available', (await p.locator('.p-bot').last().textContent()).includes('You can export it to Vyond Studio now'));
await p.click('#vp [data-more]');
r.check('…and Export is on', (await item(p, 'export').getAttribute('aria-disabled')) === null && !(await p.locator('#vp .vm-tip').count()));
await p.keyboard.press('Escape');

// The chat can ask for it too
await p.click('#navRecent [data-recent="older"]'); await p.waitForTimeout(300);
await p.fill('#pInput', 'generate the video again'); await p.press('#pInput', 'Enter');
await p.waitForTimeout(300);
r.check('“generate the video again” in the chat re-renders the whole video', (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Generating your video'));
await p.waitForFunction(() => !document.querySelector('.p-wrow.busy'), null, { timeout: 15000 });
await p.click('#vp [data-more]');
r.check('…and turns Export on', (await item(p, 'export').getAttribute('aria-disabled')) === null);
await p.keyboard.press('Escape');

// New video goes back to the latest
await p.click('#newChat'); await p.waitForTimeout(300);
r.check('New video opens the latest one again', (await p.locator('#navRecent .nr-i.on').textContent()).trim() === 'Elf office, Monday');

const text = await p.evaluate(() => document.querySelector('#project').innerText);
r.check('no undefined/null/template text', !BAD.test(text), (text.match(BAD) || [])[0]);
r.check('no JS errors', !errors.length, errors[0]);
await p.close();

// Direct link
const { page: q, errors: e2 } = await openPage(browser, { file, start: false });
await q.evaluate(() => { location.hash = '#older-video'; }); await q.waitForTimeout(300);
await q.click('#vp [data-more]');
r.check('#older-video opens the older video', (await q.locator('#vp [data-export]').getAttribute('aria-disabled')) === 'true');
r.check('no JS errors (direct link)', !e2.length, e2[0]);
await q.close();

await browser.close();
r.done();
