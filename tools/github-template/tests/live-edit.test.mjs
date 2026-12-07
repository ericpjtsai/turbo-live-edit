// The sample video (ABC Company payroll explainer, what the page opens on; also #live-edit):
// a live storyboard that fills in scene by scene → review and edit scenes from the transcript or the chat (only the touched
// scenes re-render, with Undo) → Generate video → Download / Export.
// Runs without Claude (keyword fallback) and with a faked claude.ai `sample` capability.
//   node tests/live-edit.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Live storyboard and editing (sample video)');
const browser = await launch();
const file = process.env.FILE || 'index.html';

const thumbs = (p) => p.evaluate(() => [...document.querySelectorAll('#paneVideo .vthumb')].map(t => ({
  gen: t.classList.contains('gen'), sel: t.classList.contains('sel'), img: !!t.querySelector('img'), pending: (t.title.split(' · ')[1] || ''), num: t.querySelector('.vt-num')?.textContent, label: !!t.querySelector('.vt-l, .vt-pending'), editing: t.classList.contains('editing') && !!t.querySelector('.vt-edit') })));
const send = async (p, text) => { await p.fill('#pInput', text); await p.press('#pInput', 'Enter'); };
const lastBot = (p) => p.locator('.p-bot').last().innerText();
const summary = (p) => p.locator('#vSummary').innerText().then(s => s.replace(/\s+/g, ' ').trim());
const idle = (p, ms = 12000) => p.waitForFunction(() => !document.querySelector('.vthumb.gen') && !document.querySelector('.p-wrow.busy'), null, { timeout: ms });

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
  r.check(`${tag} opens on the Storyboard tab, not the start page`, await p.locator('.p-tab[data-tab="video"][aria-selected="true"]').textContent() === 'Storyboard' && !(await p.locator('#prompt').isVisible()));
  r.check(`${tag} the chat shows the request and the confirmed brief`, (await p.locator('.p-user').first().innerText()).includes('ABC Company on payroll') && (await lastBot(p)).includes('Preparing your live storyboard'));
  let th = await thumbs(p);
  r.check(`${tag} 15 scenes start as placeholders`, th.length === 15 && th.every(t => !t.img) && (await summary(p)).startsWith('Storyboard · 0/15 previews ready'), await summary(p));
  r.check(`${tag} Generate video waits for every scene`, await p.locator('#vSummary [data-genvideo]').isDisabled());
  r.check(`${tag} the player shows the stage of the scene`, (await p.locator('#vp .vp-l[data-l="0"] .v2-stage-label').textContent()).includes('preparing audio'));
  r.check(`${tag} the player has the full length`, (await p.locator('#vp .vp-time').textContent()) === '0:00 / 2:15' && await p.locator('#vp .vp-seg').count() === 15);
  await p.waitForFunction(() => /\d+\/15 previews ready/.test(document.querySelector('#vSummary')?.innerText || '') && !/ 0\/15/.test(document.querySelector('#vSummary').innerText), null, { timeout: 15000 });
  r.check(`${tag} scenes fill in one by one`, /[1-9]\d?\/15 previews ready/.test(await summary(p)), await summary(p));
  await p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Live preview ready'), null, { timeout: 40000 });
  th = await thumbs(p);
  r.check(`${tag} the preview becomes ready for review`, (await summary(p)).startsWith('Storyboard · Ready for review') && !(await p.locator('#vSummary [data-genvideo]').isDisabled()) && th.every(t => t.img), await summary(p));
  r.check(`${tag} it says what generation will still add`, (await summary(p)).includes('Animation, video footage and lip-sync will be completed during video generation.') && (await lastBot(p)).includes('Your preview is ready'));
  r.check(`${tag} each scene's tooltip says what is still to come`, th[0].pending === 'Animation & lip-sync not generated' && th[1].pending === 'Animation not generated' && th[2].pending === 'Video footage not generated', th.slice(0, 3).map(t => t.pending).join(' | '));
  r.check(`${tag} thumbnails show a number badge, no text underneath`, th.every((t, k) => t.num === String(k + 1) && !t.label));
  r.check(`${tag} the transcript lists every scene with its start time`, await p.locator('#vCard .v10-row').count() === 15 && (await p.locator('#vCard .v10-row[data-sc="1"] .v10-time').textContent()) === '0:10');

  // Playback and picking scenes
  await p.click('#vp [data-play]'); await p.waitForTimeout(1300);
  const tPlay = await p.locator('#vp .vp-time').textContent();
  await p.click('#vp [data-play]');
  r.check(`${tag} play moves the playhead`, /^0:0[1-2] \//.test(tPlay), tPlay);
  await p.click('.vthumb[data-sc="2"]'); await p.waitForTimeout(200);
  r.check(`${tag} clicking a thumbnail selects the scene and seeks to it`, (await p.locator('#v7-count').textContent()) === 'Scene 03 of 15' && (await p.locator('#vp .vp-time').textContent()).startsWith('0:23') && await p.locator('#vCard .v10-row.is-active[data-sc="2"]').count() === 1);
  await p.click('#paneVideo [data-next]');
  r.check(`${tag} › moves to the next scene`, (await p.locator('#v7-count').textContent()) === 'Scene 04 of 15');
  await p.click('#vCard .v10-row[data-sc="5"] .v10-text'); await p.waitForTimeout(200);
  r.check(`${tag} clicking a line of the transcript jumps to its scene`, (await p.locator('#v7-count').textContent()) === 'Scene 06 of 15' && await p.locator('#vCard .v10-row.is-active[data-sc="5"]').count() === 1);

  // Edit scene → the scene is pinned to the composer; several scenes can be pinned
  await p.locator('#vCard .v10-row[data-sc="2"]').hover(); await p.click('#vCard .v10-row[data-sc="2"] [data-editscene]');
  r.check(`${tag} Edit scene pins the scene to the composer`, (await p.locator('#pCtx .ctx-chip').allInnerTexts()).map(s => s.trim()).join('|') === 'Scene 03' && (await p.getAttribute('#pInput', 'placeholder')) === 'Describe what to change…');
  r.check(`${tag} …and marks it Editing`, (await thumbs(p))[2].editing && (await p.locator('#vCard .v10-row[data-sc="2"] [data-editscene]').textContent()) === 'Editing');
  await p.locator('#vCard .v10-row[data-sc="4"]').hover(); await p.click('#vCard .v10-row[data-sc="4"] [data-editscene]');
  r.check(`${tag} a second scene can be added`, (await p.locator('#pCtx .ctx-chip').allInnerTexts()).map(s => s.trim()).join('|') === 'Scene 03|Scene 05');
  await p.click('#pCtx [data-unpin="4"]');
  r.check(`${tag} a pinned scene can be removed`, (await p.locator('#pCtx .ctx-chip').count()) === 1);

  // One scene: only that scene re-renders
  await send(p, 'Add more people to the office'); await p.waitForTimeout(300);
  th = await thumbs(p);
  r.check(`${tag} only the pinned scene regenerates`, th[2].gen && th.filter(t => t.gen).length === 1);
  r.check(`${tag} a live “working on it” row appears`, (await p.locator('.p-wrow.busy .wr-t').last().textContent()).startsWith('Ok, working on it'));
  await idle(p);
  r.check(`${tag} Turbo says what it changed`, ai === 'none' ? (await p.locator('.p-bot').nth(-2).innerText()).includes('adding more people to the office in scene 03') : (await p.locator('.p-bot').nth(-2).innerText()).includes('Claude is changing scene 03'), await p.locator('.p-bot').nth(-2).innerText());
  r.check(`${tag} …and that the scene is updated, with Undo`, (await lastBot(p)).includes('Scene 03 is updated') && await p.locator('.p-bot').last().locator('[data-undo]').count() === 1);
  if (ai === 'sample') r.check(`${tag} Claude’s rewrite reaches the transcript`, (await p.locator('#vCard .v10-row[data-sc="2"] .v10-text').innerText()).includes('Claude edit of scene 03'));
  const before = await p.locator('#vCard .v10-row[data-sc="2"] .v10-text').innerText();
  await p.locator('.p-bot [data-undo]').last().click();
  r.check(`${tag} Undo brings back the earlier version`, (await lastBot(p)).includes('back to v1') && (ai === 'none' || (await p.locator('#vCard .v10-row[data-sc="2"] .v10-text').innerText()) !== before));

  // Several scenes: Turbo asks to confirm the scope first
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

  // Generate the final video
  r.check(`${tag} before generating there is no Export`, await p.evaluate(() => { document.querySelector('#vp [data-more]').click(); const ok = !document.querySelector('#vp [data-export]') && !!document.querySelector('#vp [data-boardexport]'); document.querySelector('#vp [data-more]').click(); return ok; }));
  await p.click('#vSummary [data-genvideo]'); await p.waitForTimeout(300);
  r.check(`${tag} Generate video renders the final video`, (await p.locator('#vp .vp-cover').innerText()).includes('Generating') && (await summary(p)).includes('Generating video…'));
  await p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Video ready'), null, { timeout: 15000 });
  th = await thumbs(p);
  r.check(`${tag} the video is ready: no pending labels, Download offered`, (await summary(p)).startsWith('Video') && th.every(t => !t.pending) && await p.locator('#vSummary [data-download]').count() === 1);
  await p.click('#vSummary [data-download]');
  await p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Source video downloaded'), null, { timeout: 5000 });
  r.check(`${tag} Download gives the source video`, true);

  const text = await p.evaluate(() => document.querySelector('#project').innerText);
  r.check(`${tag} no undefined/null/template text`, !BAD.test(text), (text.match(BAD) || [])[0]);
  r.check(`${tag} no JS errors`, !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
