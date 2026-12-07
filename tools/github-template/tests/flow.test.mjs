// End-to-end: prompt → close-ended questions → preset → video brief → story questions → project brief (confirm) → storyboard → video.
// Runs every prompt with each AI transport (none / claude.ai sample / server endpoint).
//   node tests/flow.test.mjs            (or: npm test)
//   FILE=dist/turbo.html node tests/flow.test.mjs   to test the single-file build
import { launch, openPage, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const CASES = [
  { prompt: 'Create a video to promote F1', type: 'Marketing promo', title: 'F1' },
  { prompt: 'Create a product launch video for Vyond turbo', type: 'Product explainer', title: 'Vyond turbo' },
];
const r = reporter('Full flow');
const browser = await launch();

let first = true;   // the export checks run once
for (const ai of ['none', 'sample', 'server']) for (const c of CASES) {
  const tag = `[${ai}] ${c.prompt}:`;
  const { page: p, errors } = await openPage(browser, { ai, file: process.env.FILE || 'index.html' });
  // The single-file build (dist/turbo.html) is for claude.ai and has no server endpoint
  if (ai === 'server' && !(await p.evaluate(() => window.TURBO_AI_ENDPOINT))) { console.log(`  SKIP  ${tag} page has no TURBO_AI_ENDPOINT`); await p.close(); continue; }
  const texts = [];
  await p.fill('#prompt', c.prompt); await p.click('#sendBtn'); await p.waitForTimeout(600);

  let asked = 0;
  while (!(await p.locator('.home-q .preset.tpl').count()) && asked++ < 10) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(350); }
  r.check(`${tag} questions lead to presets`, await p.locator('.home-q .preset.tpl').count() > 0, `${asked} asked`);
  await p.locator('.home-q .preset.tpl >> nth=0').hover();
  await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); await p.waitForTimeout(500);

  const typeVal = await p.evaluate(() => [...document.querySelectorAll('.home-q .brief-rows > .k')].find(k => k.textContent.trim() === 'Video type')?.nextElementSibling.querySelector('.vt')?.textContent.trim());
  r.check(`${tag} video type read from prompt`, typeVal === c.type, typeVal);
  texts.push(await p.evaluate(() => document.querySelector('.home-q .brief-rows')?.innerText || ''));

  await p.click('.home-q [data-create]'); await p.waitForTimeout(1500);
  let n = 0, aiDirs = 0;
  while (await p.locator('.p-q').count() && await p.locator('.p-chips').count() && n++ < 9) {
    await p.waitForTimeout(ai === 'none' ? 150 : 700);
    const dirs = await p.evaluate(() => [...document.querySelectorAll('.p-dirs .p-dir[data-i]')].map(x => `${x.textContent} ${x.title}`));
    texts.push(...dirs);
    if (dirs.some(d => d.startsWith('Direction '))) aiDirs++;
    if (dirs.length) {
      await p.locator('.p-dir[data-i] >> nth=0').click(); await p.waitForTimeout(ai === 'none' ? 300 : 800);
      if (n === 2) { await p.fill('#pInput', 'make it shorter'); await p.press('#pInput', 'Enter'); await p.waitForTimeout(ai === 'none' ? 300 : 800); }
      texts.push(await p.locator('.p-confirm-text').last().textContent());
      await p.locator('.p-confirm [data-ok]').last().click();
    } else {
      const none = p.locator('.p-chips .p-chip[data-c="I don’t have any"]');   // this run checks the no-brand path
      await ((await none.count()) ? none : p.locator('.p-chips .p-chip[data-c]').first()).click();
    }
    await p.waitForTimeout(450);
  }
  if (ai === 'none') r.check(`${tag} directions come from built-in templates`, aiDirs === 0);
  else r.check(`${tag} directions come from Claude`, aiDirs > 0, `${aiDirs} questions`);
  if (ai !== 'none') r.check(`${tag} feedback revises the draft`, texts.includes('Revised draft, shorter and punchier.'));

  await p.waitForTimeout(4300);
  texts.push(await p.evaluate(() => document.querySelector('#paneBrief')?.innerText || ''));
  // No brand materials given: Branding and Palette stay empty (no default kit, no scene colours)
  const rowVal = (scope, label) => p.evaluate(([sc, l]) => { const r = [...document.querySelectorAll(`${sc} .row`)].find(x => x.querySelector('.lbl')?.textContent.trim() === l); return r ? r.querySelector('.val').textContent.trim() : null; }, [scope, label]);
  r.check(`${tag} brief: Branding empty without brand materials`, (await rowVal('#paneBrief', 'Branding')) === '—', await rowVal('#paneBrief', 'Branding'));
  r.check(`${tag} brief: Palette empty without brand materials`, (await rowVal('#paneBrief', 'Palette')) === '—');
  const confirm = await p.locator('[data-proceed]').count();
  r.check(`${tag} project brief offers Confirm`, confirm > 0 && (await p.locator('[data-proceed]').last().textContent()).trim() === 'Confirm');
  r.check(`${tag} Video brief mentions the topic`, (await p.evaluate(() => document.querySelector('#paneBrief [data-sec="Video brief"]').innerText)).includes(c.title));
  if (confirm) {
    await p.locator('[data-proceed]').last().click(); await p.waitForTimeout(700);
    r.check(`${tag} confirmed brief is read-only`, await p.evaluate(() => document.querySelector('#paneBrief').classList.contains('readonly')));
    // Confirm → live storyboard on the new Storyboard tab → Generate video → finished video
    await p.waitForSelector('#paneVideo .vthumb', { timeout: 12000 });
    const nScenes = await p.locator('#paneVideo .vthumb').count();
    r.check(`${tag} Confirm opens the live storyboard on a Storyboard tab`, await p.locator('.p-tab[data-tab="video"][aria-selected="true"]').count() === 1 && nScenes >= 3, `${nScenes} scenes`);
    await p.waitForSelector('[data-genvideo]:not([disabled])', { timeout: 40000 });
    r.check(`${tag} every scene gets a preview`, await p.evaluate(() => [...document.querySelectorAll('#paneVideo .vthumb')].every(t => t.querySelector('img'))) && (await p.locator('.p-bot').last().innerText()).includes('Your preview is ready'));
    if (ai !== 'none') r.check(`${tag} storyboard script comes from Claude`, (await p.locator('#vCard .v10-text').first().innerText()).includes('Claude script for scene 1'));
    texts.push(await p.evaluate(() => document.querySelector('#paneVideo').innerText));
    await p.click('[data-genvideo]');
    await p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Video ready'), null, { timeout: 15000 });
    r.check(`${tag} the video is generated`, (await p.getAttribute('#vp [data-download]', 'aria-disabled')) === null && await p.evaluate(() => document.querySelector('.p-tab[data-tab="video"] .p-draft').hidden) && !(await p.locator('#vp [data-play]').isDisabled()));
    if (first) {
      // Export state 1-1 (another export running) — the sample video only simulates Export, so it is checked here
      first = false;
      await p.click('#vp [data-more]'); await p.click('#vp [data-export]');
      r.check(`${tag} Export to Vyond Studio starts an export`, (await p.locator('.p-wrow.busy .wr-t').last().textContent()).includes('Exporting to Vyond Studio'));
      await p.click('#vp [data-more]');
      r.check(`${tag} while it runs, Export is greyed out`, (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === 'true');
      await p.hover('#vp [data-export]'); await p.waitForTimeout(250);
      r.check(`${tag} …hover shows “Currently exporting video, try again later”`, (await p.locator('#vp .vm-tip').textContent()) === 'Currently exporting video, try again later'
        && await p.evaluate(() => getComputedStyle(document.querySelector('#vp .vm-tip')).opacity === '1'));
      await p.keyboard.press('Escape');
      await p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Exported to Vyond Studio'), null, { timeout: 12000 });
      await p.click('#vp [data-more]');
      r.check(`${tag} after the export, Export is on again`, (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === null);
      await p.keyboard.press('Escape');
    }
    texts.push(await p.evaluate(() => document.querySelector('#paneVideo').innerText));
  }
  const bad = texts.filter(t => BAD.test(t));
  r.check(`${tag} no undefined/null/template text anywhere`, !bad.length, bad[0]?.slice(0, 120));
  r.check(`${tag} no JS errors`, !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
