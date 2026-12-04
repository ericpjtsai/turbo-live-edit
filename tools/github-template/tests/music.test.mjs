// Background music editor: every track can be previewed without selecting it.
//   node tests/music.test.mjs
import { launch, openPage, reporter } from './harness.mjs';

const r = reporter('Background music previews');
const browser = await launch();
const { page: p, errors } = await openPage(browser, { file: process.env.FILE || 'index.html' });
await p.fill('#prompt', 'Create a video to promote F1'); await p.click('#sendBtn'); await p.waitForTimeout(600);
let g = 0;
while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(350); }
await p.locator('.home-q .preset.tpl >> nth=0').hover(); await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); await p.waitForTimeout(500);
await p.click('.home-q [data-edit="music"]'); await p.waitForTimeout(300);

const plays = await p.locator('.modal [data-play]').evaluateAll(b => b.map(x => x.dataset.play));
r.check('Each track has a play button (not "No music")', plays.length === 3 && !plays.includes('No music'), plays.join(', '));
const selBefore = await p.evaluate(() => document.querySelector('.modal .opt.sel')?.dataset.v);
await p.click('.modal [data-play="Energetic pop"]'); await p.waitForTimeout(200);
r.check('Play starts that track', await p.locator('.modal [data-play="Energetic pop"].is-playing').count() === 1);
r.check('Playing does not change the selection', (await p.evaluate(() => document.querySelector('.modal .opt.sel')?.dataset.v)) === selBefore);
await p.click('.modal [data-play="Calm focus"]'); await p.waitForTimeout(200);
r.check('Playing another track stops the first', await p.locator('.modal .is-playing').count() === 1 && await p.locator('.modal [data-play="Calm focus"].is-playing').count() === 1);
await p.click('.modal .opt[data-v="Upbeat corporate"]'); await p.waitForTimeout(250);
r.check('Selecting a track keeps the preview playing', await p.locator('.modal [data-play="Calm focus"].is-playing').count() === 1);
await p.click('.modal [data-play="Calm focus"]'); await p.waitForTimeout(150);
r.check('Clicking again pauses', await p.locator('.modal .is-playing').count() === 0);
await p.click('.modal [data-play="Energetic pop"]'); await p.waitForTimeout(150);
await p.keyboard.press('Escape'); await p.waitForTimeout(250);
r.check('Closing the editor stops the music', await p.evaluate(() => !document.querySelector('.is-playing')));
r.check('No JS errors', !errors.length, errors[0]);
await browser.close();
r.done();
