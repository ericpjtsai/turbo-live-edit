// The player's ⋯ menu and the storyboard download, on the sample video.
//   Storyboard (before Generate video): ⋯ offers Download and Export to Vyond Studio, both greyed out with a hover tip;
//             the Script card's download button saves the storyboard as text.
//   State 1   latest video, generated: Download and Export to Vyond Studio (Beta) are on — Export is simulated for the sample.
//   State 1-2 a video made before Export was released (sidebar → Recent → older video, or #older-video):
//             Export is greyed out; hover shows “Generate this video again to enable export”. Generating it again turns Export on.
//   (State 1-1, another export running, applies to videos made in the full flow: see flow.test.mjs.)
//   node tests/export-menu.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Export menu (player ⋯) and storyboard download');
const browser = await launch();
const file = process.env.FILE || 'index.html';
// menu item labels without their hover tips
const items = (p) => p.evaluate(() => [...document.querySelectorAll('#vp .vp-menu > button')].map(b => { const c = b.cloneNode(true); c.querySelectorAll('.vm-tip').forEach(t => t.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }).join('|'));
const tipOf = (p, sel) => p.evaluate((s) => { const t = document.querySelector(`${s} .vm-tip`); return t && getComputedStyle(t).opacity === '1' ? t.textContent : ''; }, sel);
const rowDone = (p, text, timeout = 15000) => p.waitForFunction((t) => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === t), text, { timeout });

const { page: p, errors } = await openPage(browser, { file, start: false });
await p.waitForTimeout(300);

// Storyboard
r.check('the menu is closed at first', await p.locator('#vp .vp-menu').isHidden());
await p.click('#vp [data-more]');
r.check('on the storyboard, ⋯ offers Download and Export to Vyond Studio', await p.locator('#vp .vp-menu').isVisible() && (await items(p)) === 'Download|Export to Vyond StudioBeta', await items(p));
r.check('…both greyed out until the video is generated', (await p.getAttribute('#vp [data-download]', 'aria-disabled')) === 'true' && (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === 'true');
await p.hover('#vp [data-download]'); await p.waitForTimeout(250);
r.check('hover on Download says “Generate the video to download it”', (await tipOf(p, '#vp [data-download]')) === 'Generate the video to download it');
await p.hover('#vp [data-export]'); await p.waitForTimeout(250);
r.check('hover on Export says “Generate the video to export it”', (await tipOf(p, '#vp [data-export]')) === 'Generate the video to export it');
await p.click('#vp [data-download]', { force: true }); await p.waitForTimeout(300);
r.check('a greyed-out Download does nothing', !(await p.locator('.p-wrow .wr-t', { hasText: 'download' }).count()));
await p.keyboard.press('Escape');
r.check('Esc closes the menu', await p.locator('#vp .vp-menu').isHidden());

// Storyboard download (Script card header)
r.check('the Script card has a storyboard download button', await p.locator('#vCard [data-boardexport]').isVisible());
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#vCard [data-boardexport]')]);
const txt = await (await import('node:fs/promises')).readFile(await dl.path(), 'utf8');
r.check('it downloads every scene as text', dl.suggestedFilename() === 'storyboard.txt' && (txt.match(/^Scene \d\d — /gm) || []).length === 15 && txt.includes('Total rewards'));
await p.click('#vCard [data-cardtab="music"]');
r.check('…and hides on the Music tab', await p.locator('#vCard [data-boardexport]').isHidden());
await p.click('#vCard [data-cardtab="script"]');

// State 1: generate the sample, then Download and Export are on
await p.waitForSelector('[data-genvideo]:not([disabled])', { timeout: 45000 });
await p.click('[data-genvideo]'); await rowDone(p, 'Video ready');
await p.click('#vp [data-more]');
r.check('state 1: after generating, Download and Export to Vyond Studio (Beta) are on', (await items(p)) === 'Download|Export to Vyond StudioBeta' && (await p.getAttribute('#vp [data-download]', 'aria-disabled')) === null && (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === null && !(await p.locator('#vp .vm-tip').count()));
await p.click('#vp [data-export]');
r.check('Export on the sample says it is simulated', (await p.locator('.p-bot').last().innerText()).includes('Export to Studio is simulated'));
await p.click('#vp [data-more]'); await p.click('#vp [data-download]');
await rowDone(p, 'Source video downloaded', 6000);
r.check('Download gives the source video and closes the menu', await p.locator('#vp .vp-menu').isHidden());

// State 1-2
await p.click('#toggleSidebar');
r.check('the sidebar lists recent videos, the latest one current', (await p.locator('#navRecent .nr-i').count()) === 2 && (await p.locator('#navRecent .nr-i.on').innerText()).includes('Payroll and total rewards'));
await p.click('#navRecent [data-recent="older"]'); await p.waitForTimeout(400);
r.check('the older video opens as a finished video', (await p.locator('#navRecent .nr-i.on').innerText()).includes('Made before Export') && (await p.getAttribute('#vp [data-download]', 'aria-disabled')) === null);
await p.click('#vp [data-more]');
r.check('state 1-2: Export is greyed out for a video made before Export', (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === 'true');
r.check('…its tooltip is hidden until hover', !(await tipOf(p, '#vp [data-export]')));
await p.hover('#vp [data-export]'); await p.waitForTimeout(250);
r.check('…hover shows “Generate this video again to enable export”', (await tipOf(p, '#vp [data-export]')) === 'Generate this video again to enable export');
const box = await p.locator('#vp [data-export] .vm-tip').boundingBox(), vp = await p.locator('#vp').boundingBox();
r.check('…and the tooltip fits inside the player', box && box.y + box.height <= vp.y + vp.height && box.x >= vp.x && box.x + box.width <= vp.x + vp.width, JSON.stringify(box));
await p.click('#vp [data-export]', { force: true });   // aria-disabled: Playwright would wait for it
r.check('clicking the greyed-out Export offers Generate again in the chat', (await p.locator('.p-bot').last().innerText()).includes('made before Export to Vyond Studio') && await p.locator('.p-bot [data-again]').count() === 1);
await p.locator('.p-bot [data-again]').click(); await p.waitForTimeout(300);
r.check('Generate again renders the final video', (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Generating'));
await rowDone(p, 'Video ready');
await p.click('#vp [data-more]');
r.check('…and turns Export on', (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === null && !(await p.locator('#vp .vm-tip').count()));
await p.keyboard.press('Escape');

// The chat can ask for it too
await p.click('#navRecent [data-recent="older"]'); await p.waitForTimeout(400);
await p.fill('#pInput', 'generate the video again'); await p.press('#pInput', 'Enter'); await p.waitForTimeout(300);
r.check('“generate the video again” in the chat renders it again', (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Generating'));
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
