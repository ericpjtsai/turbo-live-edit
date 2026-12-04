// Live editing of a generated video: the sample video (what the page opens on; also #live-edit) → play, pick scenes, edit one scene in chat
// or inline, and only that scene re-renders; every re-render is a version that can be undone.
// Runs without Claude (keyword fallback) and with a faked claude.ai `sample` capability.
//   node tests/live-edit.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Live editing (sample video)');
const browser = await launch();
const file = process.env.FILE || 'index.html';

const state = (p) => p.evaluate(() => [...document.querySelectorAll('#paneVideo .vthumb')].map(t => ({
  gen: t.classList.contains('gen'), sel: t.classList.contains('sel'), pill: t.querySelector('.vt-pill')?.textContent || '', img: !!t.querySelector('img'), filter: t.querySelector('img')?.style.filter || '' })));
const send = async (p, text) => { await p.fill('#pInput', text); await p.press('#pInput', 'Enter'); };
const lastBot = (p) => p.locator('.p-bot').last().textContent();

for (const ai of ['none', 'sample']) {
  const tag = `[${ai}]`;
  // [none]: the page itself opens on the video; [sample]: from the start page (#start) through its sample-video link
  const { page: p, errors } = await openPage(browser, { ai, file, start: ai !== 'none' });
  if (ai !== 'none') {
    r.check(`${tag} the start page (#start) links to the sample video`, await p.locator('#demoLink').isVisible());
    await p.click('#demoLink'); await p.waitForTimeout(300);
  } else {
    r.check(`${tag} the page opens on the video, not the start page`, await p.locator('#project').isVisible() && !(await p.locator('#prompt').isVisible()));
  }
  let th = await state(p);
  r.check(`${tag} the Video tab shows the finished video right away`, await p.locator('.p-tab[data-tab="video"][aria-selected="true"]').count() === 1 && th.length === 5 && th.every(t => t.img && !t.gen) && !(await p.locator('#vp .vp-cover').count()));
  r.check(`${tag} play works right away`, !(await p.locator('#vp [data-play]').isDisabled()) && (await lastBot(p)).includes('The video you requested is done'));
  r.check(`${tag} player has one segment per scene and the total time`, await p.locator('#vp .vp-seg').count() === 5 && (await p.locator('#vp .vp-time').textContent()) === '0:00 / 0:24');
  r.check(`${tag} on-screen text and captions show on the picture`, (await p.locator('#vp .vp-l.on .vp-ost').textContent()).includes('#vyond-development') && (await p.locator('#vp .vp-cap').textContent()).includes('10:14'));

  // Playback
  await p.click('#vp [data-play]'); await p.waitForTimeout(1300);
  const tPlay = await p.locator('#vp .vp-time').textContent();
  await p.click('#vp [data-play]');
  r.check(`${tag} play moves the playhead`, /^0:0[1-2] \//.test(tPlay), tPlay);

  // Picking a scene seeks the player and shows its card
  await p.click('.vthumb[data-sc="2"]'); await p.waitForTimeout(150);
  r.check(`${tag} clicking Scene 03 selects it and seeks to 0:10`, (await p.locator('#vCard .sc-h b').textContent()) === 'Scene 03' && (await p.locator('#vp .vp-time').textContent()).startsWith('0:10'));
  r.check(`${tag} card is collapsed: script only`, await p.locator('#vCard .sc-f').count() === 1);
  await p.click('#vCard [data-toggle]');
  r.check(`${tag} expanding shows on-screen text and image prompt with Copy`, (await p.evaluate(() => [...document.querySelectorAll('#vCard [data-f]')].map(f => f.dataset.f).join('|'))) === 'script|onscreen|imagePrompt' && await p.locator('#vCard [data-copy] .tip').textContent() === 'Copy');

  // Edit scene → chip in the composer
  await p.click('#vCard [data-editscene]');
  r.check(`${tag} Edit scene pins “Editing · Scene 03” to the composer`, (await p.locator('#pCtx .ctx-chip').textContent()).trim() === 'Editing · Scene 03' && await p.locator('#pQuick .p-chip').count() === 4);
  r.check(`${tag} composer asks for one change`, (await p.getAttribute('#pInput', 'placeholder')) === 'Describe one change to Scene 03');
  await p.click('#pCtx [data-unpin]');
  r.check(`${tag} the chip can be removed`, await p.locator('#pCtx').isHidden() && await p.locator('#pQuick').isHidden());
  await p.click('#vCard [data-editscene]');
  await send(p, 'Add more elfs to the working office');
  await p.waitForTimeout(250);
  th = await state(p);
  r.check(`${tag} only Scene 03 regenerates; the rest stay ready`, th[2].gen && th[2].pill === 'Generating' && th.filter(t => t.gen).length === 1);
  r.check(`${tag} the player stays usable while it regenerates`, !(await p.locator('#vp [data-play]').isDisabled()) && await p.locator('#vp .vp-l[data-l="2"].gen').count() === 1);
  r.check(`${tag} a live “working on it” row appears`, (await p.locator('.p-wrow.busy .wr-t').last().textContent()).startsWith('Ok, working on it'));
  r.check(`${tag} the chip clears after sending`, await p.locator('#pCtx').isHidden());
  await p.waitForTimeout(1100);
  const reply = await p.locator('.p-bot').last().textContent();
  r.check(`${tag} Turbo says what it is changing`, ai === 'none' ? reply.includes('Got it — adding more elfs to the working office in scene 03') : reply.includes('Got it — Claude is changing scene 03'), reply.trim());
  await p.waitForFunction(() => !document.querySelector('.vthumb.gen'), null, { timeout: 8000 });
  th = await state(p);
  r.check(`${tag} Scene 03 becomes v2`, th[2].pill === 'v2' && (await lastBot(p)).includes('Scene 03 is updated'));
  r.check(`${tag} Versions lists v1 and v2`, (await p.locator('#vCard [data-ver]').allTextContents()).join('|') === 'v1|v2 · showing');
  if (ai === 'sample') {
    r.check(`${tag} Claude’s rewrite is applied`, (await p.locator('#vCard .sc-v').first().textContent()).includes('Claude edit of scene 03') && th[2].filter.includes('brightness'));
  } else {
    r.check(`${tag} the image prompt records the change`, (await p.locator('#vCard [data-f="imagePrompt"] .sc-v').textContent()).includes('Change: Add more elfs to the working office.'));
  }
  await p.locator('.p-bot [data-undo]').last().click();
  th = await state(p);
  r.check(`${tag} Undo brings back v1 and keeps v2 under Versions`, th[2].pill === '' && (await lastBot(p)).includes('back to v1') && (await p.locator('#vCard [data-ver]').allTextContents()).join('|') === 'v1 · showing|v2');
  await p.click('#vCard [data-ver="1"]');
  r.check(`${tag} a version can be restored from the card`, (await state(p))[2].pill === 'v2');

  // Chat without a scene: Turbo asks which one
  await send(p, 'make it brighter'); await p.waitForTimeout(500);
  r.check(`${tag} no scene named → Turbo asks which scene`, (await lastBot(p)).includes('Which scene should I change?') && await p.locator('.p-bot [data-pick]').count() === 6);
  await p.locator('.p-bot [data-pick="1"]').last().click(); await p.waitForTimeout(250);
  // Scene numbers in the message: two scenes at once
  await send(p, 'make scenes 4 and 5 darker'); await p.waitForTimeout(300);
  th = await state(p);
  r.check(`${tag} picked scene and “scenes 4 and 5” regenerate in parallel`, th[1].gen && th[3].gen && th[4].gen && !th[0].gen && !th[2].gen, th.map(t => +t.gen).join(''));
  await p.waitForFunction(() => !document.querySelector('.vthumb.gen'), null, { timeout: 9000 });
  th = await state(p);
  r.check(`${tag} keyword looks reach the picture`, th[4].filter.includes('brightness(0.68)') && th[1].filter.includes('brightness'), th[4].filter);

  // Inline edit → Edited → Generate re-renders just that scene
  await p.click('.vthumb[data-sc="0"]');
  await p.click('#vCard [data-inline="script"]');
  await p.fill('#vCard [data-ta="script"]', '“It is 10:14. Everything is fine. For now.”');
  await p.click('#vCard [data-save]');
  r.check(`${tag} an inline edit marks the scene Edited`, (await state(p))[0].pill === 'Edited' && await p.locator('#vCard .sc-note').count() === 1 && await p.locator('#vCard [data-genscene].primary').count() === 1);
  await p.click('#vCard [data-genscene]');
  await p.waitForFunction(() => !document.querySelector('.vthumb.gen'), null, { timeout: 8000 });
  r.check(`${tag} Generate applies the edit as v2`, (await state(p))[0].pill === 'v2' && (await p.locator('#vCard .sc-v').first().textContent()).includes('For now.'));
  r.check(`${tag} the player shows the new on-screen text and caption`, (await p.locator('#vp .vp-cap').textContent()).includes('For now.'));

  // Quick action: New take
  await p.click('#vCard [data-editscene]');
  await p.click('#pQuick [data-quick="New take"]'); await p.waitForTimeout(200);
  r.check(`${tag} quick action “New take” regenerates the scene`, (await state(p))[0].gen);
  await p.waitForFunction(() => !document.querySelector('.vthumb.gen'), null, { timeout: 8000 });
  r.check(`${tag} …as v3`, (await state(p))[0].pill === 'v3');

  // Music is changed without re-rendering scenes
  await send(p, 'make the music more energetic'); await p.waitForTimeout(600);
  r.check(`${tag} music changes from the chat`, (await p.locator('#vMusic .mtile span').textContent()) === 'Avocado Inferno' && !(await state(p)).some(t => t.gen));

  // Player menu
  await p.click('#vp [data-more]'); await p.click('#vp [data-cap]');
  r.check(`${tag} captions can be turned off`, await p.locator('#vp.no-cap').count() === 1);
  await p.click('#vp [data-more]'); await p.click('#vp [data-speed]');
  r.check(`${tag} playback speed changes`, (await p.evaluate(() => { document.querySelector('#vp [data-more]').click(); return document.querySelector('#vp [data-speed] small').textContent; })) === '1.5×');

  const text = await p.evaluate(() => document.querySelector('#project').innerText);
  r.check(`${tag} no undefined/null/template text`, !BAD.test(text), (text.match(BAD) || [])[0]);
  r.check(`${tag} no JS errors`, !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
