// The sample video (ABC Company payroll explainer, what the page opens on; also #live-edit):
// a live storyboard that fills in scene by scene → review the scenes from the player, the thumbnails and the script →
// queue edits per scene (Edit scene → Add to edits → Submit) or ask in the chat (only the touched scenes re-render, with Undo)
// → Generate video → Download / Export.
// Runs without Claude (keyword fallback) and with a faked claude.ai `sample` capability.
//   node tests/live-edit.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Live storyboard and editing (sample video)');
const browser = await launch();
const file = process.env.FILE || 'index.html';

const thumbs = (p) => p.evaluate(() => [...document.querySelectorAll('#paneVideo .vthumb')].map(t => ({
  gen: t.classList.contains('gen'), sel: t.classList.contains('sel'), img: !!t.querySelector('img'), pending: (t.title.split(' · ')[1] || ''), num: t.querySelector('.vt-num')?.textContent, label: !!t.querySelector('.vt-l, .vt-pending'), editBtn: !!t.querySelector('[data-editthumb]') })));
const send = async (p, text) => { await p.fill('#pInput', text); await p.press('#pInput', 'Enter'); };
const lastBot = (p) => p.locator('.p-bot').last().innerText();
const gen = (p) => p.locator('[data-genvideo]');
const time = (p) => p.locator('#vp .vp-time').textContent();
const queue = (p) => p.locator('#pPending .pe-item .pe-t').allInnerTexts();
const idle = (p, ms = 15000) => p.waitForFunction(() => !document.querySelector('.vthumb.gen') && !document.querySelector('.p-wrow.busy'), null, { timeout: ms });
const rowDone = (p, text, timeout = 15000) => p.waitForFunction((t) => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === t), text, { timeout });
const editScene = async (p, i) => { await p.locator(`#vCard .v10-row[data-sc="${i}"]`).hover(); await p.click(`#vCard .v10-row[data-sc="${i}"] [data-editscene]`); await p.waitForTimeout(150); };

for (const ai of ['none', 'sample']) {
  const tag = `[${ai}]`;
  // [none]: the page itself opens on the sample; [sample]: from the start page (#start) through its sample-video link
  const { page: p, errors } = await openPage(browser, { ai, file, start: ai !== 'none' });
  if (ai !== 'none') {
    r.check(`${tag} the start page (#start) links to the sample video`, await p.locator('#demoLink').isVisible());
    await p.click('#demoLink');
  }
  await p.waitForTimeout(400);

  // Live storyboard
  r.check(`${tag} opens on the Storyboard tab, not the start page`, (await p.locator('.p-tab[data-tab="video"][aria-selected="true"]').textContent()).startsWith('Storyboard') && !(await p.locator('#prompt').isVisible()));
  r.check(`${tag} the Storyboard tab is marked Draft`, await p.locator('.p-tab[data-tab="video"] .p-draft').isVisible() || await p.evaluate(() => !document.querySelector('.p-tab[data-tab="video"] .p-draft').hidden));
  r.check(`${tag} the chat shows the request and the confirmed brief`, (await p.locator('.p-user').first().innerText()).includes('ABC Company on payroll') && (await lastBot(p)).includes('Preparing your live storyboard'));
  let th = await thumbs(p);
  r.check(`${tag} 15 scenes start as placeholders`, th.length === 15 && th.every(t => !t.img));
  r.check(`${tag} Generate video waits for every scene`, await gen(p).isDisabled() && /0 of 15 scenes ready/.test(await gen(p).getAttribute('title')), await gen(p).getAttribute('title'));
  r.check(`${tag} no Edit buttons while the storyboard loads`, th.every(t => !t.editBtn) && await p.locator('#vCard [data-editscene]').count() === 0);
  r.check(`${tag} the player has the full length`, (await time(p)) === '0:00 / 2:15' && await p.locator('#vp .vp-seg').count() === 15, await time(p));
  r.check(`${tag} script rows show the scene number before the time loads`, (await p.locator('#vCard .v10-row[data-sc="0"] .v10-time').innerText()).trim() === '1');
  await p.waitForFunction(() => { const t = [...document.querySelectorAll('#paneVideo .vthumb')]; const n = t.filter(x => x.querySelector('img')).length; return n > 0 && n < t.length; }, null, { timeout: 20000 });
  r.check(`${tag} scenes fill in one by one`, true);
  await rowDone(p, 'Live preview ready', 45000);
  th = await thumbs(p);
  r.check(`${tag} the preview becomes ready for review`, !(await gen(p).isDisabled()) && th.every(t => t.img) && (await lastBot(p)).includes('Your preview is ready'));
  r.check(`${tag} each scene's tooltip says what is still to come`, th[0].pending === 'Animation & lip-sync not generated' && th[1].pending === 'Animation not generated' && th[2].pending === 'Video footage not generated', th.slice(0, 3).map(t => t.pending).join(' | '));
  r.check(`${tag} thumbnails show a number badge, no text underneath`, th.every((t, k) => t.num === String(k + 1) && !t.label));
  r.check(`${tag} the script lists every scene with its number and start time`, await p.locator('#vCard .v10-row').count() === 15 && (await p.locator('#vCard .v10-row[data-sc="1"] .v10-time').innerText()).replace(/\s+/g, '') === '2|0:10', await p.locator('#vCard .v10-row[data-sc="1"] .v10-time').innerText());
  r.check(`${tag} Edit buttons come back once every scene is ready`, th.every(t => t.editBtn) && await p.locator('#vCard [data-editscene]').count() === 15);

  // Script / Music tabs
  await p.click('#vCard [data-cardtab="music"]'); await p.waitForTimeout(200);
  r.check(`${tag} the Music tab shows the background track`, await p.locator('#vMusic .vm-name').isVisible() && (await p.locator('#vMusic .vm-name').innerText()).length > 0);
  await p.click('#vCard [data-cardtab="script"]'); await p.waitForTimeout(200);
  r.check(`${tag} …and Script brings the scenes back`, await p.locator('#v10ScriptList .v10-row').first().isVisible());

  // Credits: the balance button opens its details
  r.check(`${tag} the credit balance shows`, (await p.locator('#crBtn').innerText()).trim() === '1.5M' && await p.locator('#crPop').isHidden());
  await p.click('#crBtn');
  const cr = (await p.locator('#crPop').innerText()).replace(/\s+/g, ' ');
  r.check(`${tag} clicking it shows the details`, await p.locator('#crPop').isVisible() && cr.includes('Turbo credit balance') && cr.includes('Available credits 1,500,000') && cr.includes('100% remaining') && cr.includes('Resets on Jan 1'), cr);
  await p.keyboard.press('Escape');
  r.check(`${tag} …Esc closes them`, await p.locator('#crPop').isHidden() && (await p.getAttribute('#crBtn', 'aria-expanded')) === 'false');
  await p.click('#crBtn'); await p.mouse.click(5, 450);
  r.check(`${tag} …so does a click elsewhere`, await p.locator('#crPop').isHidden());

  // Credits are ready to connect: TurboCredits.set() and a balance endpoint (docs/CREDITS.md) update everything
  const crState = () => p.evaluate(() => { const q = (s) => document.querySelector(s); return { short: q('#crBtn').innerText.trim(), pop: q('#crPop').textContent.replace(/\s+/g, ' '), now: q('#crPop [data-cr="bar"]').getAttribute('aria-valuenow'), w: q('#crPop [data-cr="bar"] i').style.width, label: q('#crBtn').getAttribute('aria-label') }; });
  const crEvent = p.evaluate(() => new Promise((res) => window.addEventListener('turbo:credits', (e) => res(e.detail), { once: true })));
  await p.evaluate(() => TurboCredits.set({ available: 1495797, total: 1869746, resetsOn: '2026-12-01' }));
  let crs = await crState();
  r.check(`${tag} TurboCredits.set() updates the pill and the details`, crs.short === '1.4M' && crs.pop.includes('1,495,797') && crs.pop.includes('80% remaining') && crs.pop.includes('Resets on Dec 1') && crs.now === '80' && crs.w === '80%' && crs.label === 'Turbo credits: 1,495,797 available', JSON.stringify(crs));
  r.check(`${tag} …and announces the change`, (await crEvent).available === 1495797);
  await p.route('**/credits-test**', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ available: 950000, total: 1500000, resetsOn: '2027-02-01' }) }));
  await p.evaluate(() => { window.__crEp = window.TURBO_CREDITS_ENDPOINT; window.TURBO_CREDITS_ENDPOINT = '/credits-test'; return TurboCredits.refresh('test'); });
  crs = await crState();
  r.check(`${tag} …a balance endpoint does the same`, crs.short === '950K' && crs.pop.includes('950,000') && crs.pop.includes('63% remaining') && crs.pop.includes('Resets on Feb 1'), JSON.stringify(crs));
  await p.evaluate(() => { window.TURBO_CREDITS_ENDPOINT = window.__crEp; TurboCredits.set({ available: 1500000, total: 1500000, resetsOn: '2027-01-01' }); });

  // Playback and picking scenes
  await p.click('#vp [data-play]'); await p.waitForTimeout(1300);
  const tPlay = await time(p);
  await p.click('#vp [data-play]');
  r.check(`${tag} play moves the playhead`, /^0:0[1-2] \//.test(tPlay), tPlay);
  await p.click('.vthumb[data-sc="2"]'); await p.waitForTimeout(250);
  r.check(`${tag} clicking a thumbnail selects the scene and seeks to it`, (await thumbs(p))[2].sel && (await time(p)).startsWith('0:23') && await p.locator('#vCard .v10-row.is-active[data-sc="2"]').count() === 1, await time(p));
  await p.click('#vCard .v10-row[data-sc="5"] .v10-text'); await p.waitForTimeout(250);
  r.check(`${tag} clicking a line of the script jumps to its scene`, (await thumbs(p))[5].sel && await p.locator('#vCard .v10-row.is-active[data-sc="5"]').count() === 1);

  // Edit scene → a small edit card in the chat; Add to edits queues it
  await p.fill('#pInput', 'note for later');
  await editScene(p, 2);
  r.check(`${tag} Edit scene opens an edit for that scene in the chat`, await p.locator('#pDraft').isVisible() && (await p.locator('#pDraft .pd-t').innerText()).trim() === 'Scene 3' && (await p.getAttribute('#pInput', 'placeholder')) === 'Describe what to change in this scene…' && await p.evaluate(() => document.activeElement.id === 'pInput'));
  r.check(`${tag} …selects that scene`, (await thumbs(p))[2].sel);
  r.check(`${tag} …and starts empty, keeping what was typed in the chat`, (await p.inputValue('#pInput')) === '');
  await p.fill('#pInput', 'Add more people to the office');
  r.check(`${tag} the button reads Add to edits`, (await p.locator('#pSubmit').innerText()).trim() === 'Add to edits');
  await p.click('#pSubmit'); await p.waitForTimeout(200);
  r.check(`${tag} the edit joins the queue and the chat text comes back`, (await queue(p)).join('|') === 'Add more people to the office' && (await p.inputValue('#pInput')) === 'note for later' && await p.locator('#pDraft').isHidden(), `${(await queue(p)).join('|')} / “${await p.inputValue('#pInput')}”`);
  r.check(`${tag} the queue counts its edits`, (await p.locator('#pPending .pe-head').innerText()).includes('1/10') && (await p.locator('#pPending [data-psubmit]').innerText()).trim() === 'Submit 1 edit', await p.locator('#pPending [data-psubmit]').innerText());
  await editScene(p, 4); await p.fill('#pInput', 'Make it darker'); await p.click('#pSubmit'); await p.waitForTimeout(200);
  r.check(`${tag} a second scene can be queued`, (await queue(p)).length === 2 && (await p.locator('#pPending [data-psubmit]').innerText()).trim() === 'Submit 2 edits');
  await p.locator('#pPending .pe-item').nth(1).hover(); await p.click('#pPending [data-pedit="1"]'); await p.waitForTimeout(150);
  r.check(`${tag} a queued edit can be changed (button reads Done)`, (await p.inputValue('#pInput')) === 'Make it darker' && (await p.locator('#pSubmit').innerText()).trim() === 'Done' && await p.locator('#pPending .pe-item.on').count() === 1);
  await p.fill('#pInput', 'Make it much darker'); await p.click('#pSubmit'); await p.waitForTimeout(150);
  r.check(`${tag} …and saved`, (await queue(p))[1] === 'Make it much darker' && (await p.inputValue('#pInput')) === 'note for later', `${(await queue(p)).join('|')} / “${await p.inputValue('#pInput')}”`);
  await p.locator('#pPending .pe-item').nth(1).hover(); await p.click('#pPending [data-pdel="1"]'); await p.waitForTimeout(150);
  r.check(`${tag} a queued edit can be removed`, (await queue(p)).length === 1);
  await p.click('#pPending [data-petoggle]'); await p.waitForTimeout(500);
  r.check(`${tag} the queue collapses`, await p.locator('#pPending.collapsed').count() === 1 && await p.evaluate(() => document.querySelector('#pPending .pe-inner').getBoundingClientRect().height < 2));
  await p.click('#pPending [data-petoggle]'); await p.waitForTimeout(500);

  // Submit: only the queued scene re-renders; the chat text stays
  await p.click('#pPending [data-psubmit]'); await p.waitForTimeout(300);
  th = await thumbs(p);
  r.check(`${tag} Submit re-renders only the queued scene`, th[2].gen && th.filter(t => t.gen).length === 1 && await p.locator('#pPending').isHidden());
  r.check(`${tag} …and leaves the chat text alone`, (await p.inputValue('#pInput')) === 'note for later', `“${await p.inputValue('#pInput')}”`);
  r.check(`${tag} a live “working on it” row appears`, (await p.locator('.p-wrow.busy .wr-t').last().textContent()).startsWith('Ok, working on it'));
  await idle(p);
  r.check(`${tag} Turbo says what it changed`, ai === 'none' ? (await p.locator('.p-bot').nth(-2).innerText()).includes('adding more people to the office in scene 03') : (await p.locator('.p-bot').nth(-2).innerText()).includes('Claude is changing scene 03'), await p.locator('.p-bot').nth(-2).innerText());
  r.check(`${tag} …and that the scene is updated, with Undo`, (await lastBot(p)).includes('Scene 03 is updated') && await p.locator('.p-bot').last().locator('[data-undo]').count() === 1);
  if (ai === 'sample') r.check(`${tag} Claude’s rewrite reaches the script`, (await p.locator('#vCard .v10-row[data-sc="2"] .v10-text').innerText()).includes('Claude edit of scene 03'));
  const before = await p.locator('#vCard .v10-row[data-sc="2"] .v10-text').innerText();
  await p.locator('.p-bot [data-undo]').last().click();
  r.check(`${tag} Undo brings back the earlier version`, (await lastBot(p)).includes('back to v1') && (ai === 'none' || (await p.locator('#vCard .v10-row[data-sc="2"] .v10-text').innerText()) !== before));
  await p.fill('#pInput', '');

  // While Turbo works on something, Submit waits
  await editScene(p, 6); await p.fill('#pInput', 'Brighter'); await p.click('#pSubmit'); await p.waitForTimeout(150);
  await send(p, 'make scene 1 darker'); await p.waitForTimeout(250);
  r.check(`${tag} Submit is off while another request runs`, await p.locator('#pPending [data-psubmit]').isDisabled());
  await idle(p);
  r.check(`${tag} …and on again when it finishes`, !(await p.locator('#pPending [data-psubmit]').isDisabled()));
  await p.locator('#pPending .pe-item').first().hover(); await p.click('#pPending [data-pdel="0"]'); await p.waitForTimeout(150);

  // Several scenes from the chat: Turbo asks to confirm the scope first
  await send(p, 'make scenes 4 and 5 darker'); await p.waitForTimeout(500);
  r.check(`${tag} several scenes → Turbo lists them and asks to confirm`, (await lastBot(p)).includes('Please confirm the scope') && await p.locator('.p-bot').last().locator('.v2-plan-row').count() === 2);
  await p.locator('.p-bot').last().locator('[data-scope="cancel"]').click(); await p.waitForTimeout(200);
  r.check(`${tag} Cancel changes nothing`, (await lastBot(p)).includes('No changes made') && !(await thumbs(p)).some(t => t.gen));
  await send(p, 'make scenes 4 and 5 darker'); await p.waitForTimeout(500);
  await p.locator('.p-bot').last().locator('[data-scope="all"]').click(); await p.waitForTimeout(300);
  th = await thumbs(p);
  r.check(`${tag} Confirm re-renders those scenes in parallel`, th[3].gen && th[4].gen && th.filter(t => t.gen).length === 2);
  await idle(p);
  r.check(`${tag} …with one Undo for all of them`, (await lastBot(p)).includes('Scene 04, Scene 05 updated') && await p.locator('.p-bot').last().locator('[data-v2undo]').count() === 1);
  r.check(`${tag} keyword looks reach the pictures`, (await p.evaluate(() => document.querySelector('.vthumb[data-sc="4"] img').style.filter)).includes('brightness'));

  // No scene named: Turbo asks which one
  await send(p, 'make it brighter'); await p.waitForTimeout(600);
  r.check(`${tag} no scene named → Turbo asks which scene`, (await lastBot(p)).includes('Which scene should I change?') && await p.locator('.p-bot').last().locator('[data-pick]').count() === 16);
  await p.locator('.p-bot').last().locator('[data-pick="0"]').click(); await p.waitForTimeout(300);
  r.check(`${tag} picking a scene re-renders it`, (await thumbs(p))[0].gen);
  await idle(p);

  // Music
  await send(p, 'make the music more energetic'); await p.waitForTimeout(700);
  r.check(`${tag} music changes from the chat without re-rendering scenes`, (await lastBot(p)).includes('Music changed to') && !(await thumbs(p)).some(t => t.gen));
  await p.click('#vCard [data-cardtab="music"]'); await p.waitForTimeout(150);
  r.check(`${tag} …and the Music tab shows the new track`, (await lastBot(p)).includes(await p.locator('#vMusic .vm-name').innerText()));
  await p.click('#vMusic [data-musicedit]'); await p.waitForTimeout(150);
  r.check(`${tag} the music pencil starts a request in the chat`, (await p.inputValue('#pInput')) === 'Change the background music to ' && await p.evaluate(() => document.activeElement.id === 'pInput'));
  await p.fill('#pInput', ''); await p.click('#vCard [data-cardtab="script"]');

  // Before generating: the player's ⋯ menu has Download and Export, both waiting for the video
  await p.click('#vp [data-more]');
  r.check(`${tag} before generating, Download and Export are greyed out`, (await p.getAttribute('#vp [data-download]', 'aria-disabled')) === 'true' && (await p.getAttribute('#vp [data-export]', 'aria-disabled')) === 'true');
  await p.keyboard.press('Escape');

  // Generate the final video
  await gen(p).click(); await p.waitForTimeout(300);
  r.check(`${tag} Generate video renders the final video`, (await p.locator('#vp .vp-cover').innerText()).length > 0 && await gen(p).isDisabled() && (await gen(p).innerText()).includes('Generating'));
  r.check(`${tag} …and the chat shows its progress`, (await p.locator('.p-user').last().innerText()).includes('Generate video') && await p.locator('.p-wrow.busy').count() >= 1);
  await rowDone(p, 'Video ready');
  th = await thumbs(p);
  r.check(`${tag} the video is ready: no pending labels, no Draft`, th.every(t => !t.pending) && await p.evaluate(() => document.querySelector('.p-tab[data-tab="video"] .p-draft').hidden));
  r.check(`${tag} Generate stays off while the video is up to date`, await gen(p).isDisabled());
  await p.click('#vp [data-more]');
  r.check(`${tag} Download is on`, (await p.getAttribute('#vp [data-download]', 'aria-disabled')) === null);
  await p.click('#vp [data-download]');
  await rowDone(p, 'Source video downloaded', 6000);
  r.check(`${tag} Download gives the source video`, true);

  // An edit turns Generate on again
  await editScene(p, 1); await p.fill('#pInput', 'Shorter title'); await p.click('#pSubmit'); await p.waitForTimeout(150);
  await p.click('#pPending [data-psubmit]'); await idle(p);
  r.check(`${tag} after an edit, Generate video turns on again`, !(await gen(p).isDisabled()));

  const text = await p.evaluate(() => document.querySelector('#project').innerText);
  r.check(`${tag} no undefined/null/template text`, !BAD.test(text), (text.match(BAD) || [])[0]);
  r.check(`${tag} no JS errors`, !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
