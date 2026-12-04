// Homepage questions: Next after going back, and a typed ("Something else") answer shown as its own card
// with Edit / Save as preset / Cancel.
//   node tests/questions.test.mjs
import { launch, openPage, reporter } from './harness.mjs';

const r = reporter('Homepage questions (Next button, typed answers)');
const browser = await launch();
const { page: p, errors } = await openPage(browser, { file: process.env.FILE || 'index.html' });
const title = () => p.textContent('.home-q .q-title');

await p.fill('#prompt', 'create a product launch video for vyond turbo'); await p.click('#sendBtn'); await p.waitForTimeout(600);
const q1 = await title();
r.check('Unanswered question offers Skip, not Next', await p.locator('.home-q [data-skip]').count() === 1 && !(await p.locator('.home-q [data-next]').count()));
await p.locator('.home-q .opt[data-v] >> nth=0').click(); await p.waitForTimeout(450);
const q2 = await title();
r.check('Picking an option still moves on straight away', q2 !== q1, q2);

// 1. Back to an answered question: its answer is selected and Next continues
await p.click('.home-q [data-back]'); await p.waitForTimeout(250);
r.check('Back shows the earlier answer selected', await p.locator('.home-q .opt.sel').count() === 1);
r.check('Answered question shows Next', await p.locator('.home-q [data-next]').count() === 1, await p.textContent('.home-q [data-next]').catch(() => ''));
await p.click('.home-q [data-next]'); await p.waitForTimeout(300);
r.check('Next returns to the next open question', (await title()) === q2);

// 1b. Answer two questions, go back two, Next steps one at a time (not to the first open question)
await p.locator('.home-q .opt[data-v] >> nth=1').click(); await p.waitForTimeout(450);
const q3 = await title();
await p.click('.home-q [data-back]'); await p.waitForTimeout(200); await p.click('.home-q [data-back]'); await p.waitForTimeout(200);
r.check('Back twice reaches question 1', (await title()) === q1);
await p.click('.home-q [data-next]'); await p.waitForTimeout(250);
r.check('Next from question 1 goes to question 2, not 3', (await title()) === q2, await title());
await p.locator('.home-q .opt[data-v] >> nth=0').click(); await p.waitForTimeout(450);
r.check('Changing an answer moves to the next question in order', (await title()) === q3, await title());
// Editing from an answer tag returns to where you were
await p.locator('.home-q .tag-edit').first().click(); await p.waitForTimeout(250);
r.check('Answer tag pencil opens that question', (await title()) === q1, await title());
await p.locator('.home-q .opt[data-v] >> nth=2').click(); await p.waitForTimeout(450);
r.check('After editing from a tag, you return to where you were', (await title()) === q3, await title());
await p.click('.home-q [data-back]'); await p.waitForTimeout(250);

// 2. Something else: the typed answer appears as a selected card with actions, and the question waits for Next
await p.click('.home-q [data-other]');
await p.fill('.home-q .other-row input', 'just talk to people in a casual way'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
r.check('Typed answer stays on the question', (await title()) === q2);
const card = p.locator('.home-q .opt.typed');
r.check('Typed answer shown as a selected card', (await card.count()) === 1 && (await card.textContent()).includes('just talk to people in a casual way') && (await card.getAttribute('class')).includes('sel'));
r.check('Card has Edit, Save as preset and Cancel', await card.locator('[data-tedit]').count() === 1 && await card.locator('[data-tsave]').count() === 1 && await card.locator('[data-tcancel]').count() === 1);
r.check('Typed answer also shows in the tags on top', (await p.textContent('.home-q .hq-done')).includes('just talk to people') || (await p.evaluate(() => document.querySelector('.home-q').innerText)).includes('just talk to people'));
r.check('Next appears for the typed answer', await p.locator('.home-q [data-next]').count() === 1);

// Edit
await card.locator('[data-tedit]').click(); await p.waitForTimeout(150);
r.check('Edit opens the text box with the answer', (await p.inputValue('.home-q .other-row input')) === 'just talk to people in a casual way');
await p.fill('.home-q .other-row input', 'Chat with customers casually'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
r.check('Edited answer replaces the card text', (await p.locator('.home-q .opt.typed').textContent()).includes('Chat with customers casually'));

// Cancel
await p.locator('.home-q .opt.typed [data-tcancel]').click(); await p.waitForTimeout(250);
r.check('Cancel removes the typed answer', !(await p.locator('.home-q .opt.typed').count()) && !(await p.locator('.home-q .opt.sel').count()));
r.check('After Cancel the question offers Skip again', await p.locator('.home-q [data-skip]').count() === 1);

// Save as preset → a custom option, selected
await p.click('.home-q [data-other]'); await p.fill('.home-q .other-row input', 'Spark curiosity'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
await p.locator('.home-q .opt.typed [data-tsave]').click(); await p.waitForTimeout(250);
r.check('Save as preset opens the option dialog with the name filled in', (await p.inputValue('#oName')) === 'Spark curiosity');
await p.click('[data-ok]'); await p.waitForTimeout(400);
const sel = await p.evaluate(() => { const o = document.querySelector('.home-q .opt.sel'); return o ? o.dataset.v + (o.querySelector('.custom-tag') ? ' [custom]' : '') : ''; });
r.check('Saved answer becomes a selected custom option', sel === 'Spark curiosity [custom]', sel);
r.check('Saved option is stored for next time', await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('turbo.customOptions') || '{}')).flat().some(o => o.name === 'Spark curiosity')));
await p.click('.home-q [data-next]'); await p.waitForTimeout(300);
r.check('Next moves on after saving', (await title()) !== q2);

// Last question: Next leads to presets
let n = 0;
while (!(await p.locator('.home-q .preset.tpl').count()) && n++ < 10) {
  const last = await p.evaluate(() => [...document.querySelectorAll('.home-q .steps i')].slice(-1)[0]?.classList.contains('cur'));
  if (last) {
    await p.click('.home-q [data-other]'); await p.fill('.home-q .other-row input', 'My own answer'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
    r.check('Next on the last question says it goes to presets', (await p.textContent('.home-q [data-next]')).includes('pick a preset'));
    await p.click('.home-q [data-next]'); await p.waitForTimeout(500); break; }
  await p.click('.home-q [data-skip]'); await p.waitForTimeout(350);
}
r.check('Presets shown after the last question', await p.locator('.home-q .preset.tpl').count() > 0);
r.check('No JS errors', !errors.length, errors[0]);
await browser.close();
r.done();

// ── Language: subtitles can be picked on the same screen, both as a question and in its edit view ──
{
  const r2 = reporter('Language and subtitles on one screen');
  const browser2 = await launch();
  const { page: p, errors } = await openPage(browser2);
  await p.fill('#prompt', 'create a product launch video for Vydon turbo'); await p.click('#sendBtn'); await p.waitForTimeout(600);
  let g = 0;
  while (!/language/i.test(await p.textContent('.home-q .q-title')) && g++ < 8) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
  await p.evaluate(() => document.querySelector('.home-q .q-title').dataset.probe = '1');
  await p.click('.home-q .opt[data-v="English"]'); await p.waitForTimeout(300);
  r2.check('Picking a language does not re-render the screen', await p.locator('.home-q .q-title[data-probe="1"]').count() === 1);
  r2.check('Next replaces Skip and the tag updates', await p.locator('.home-q [data-next]').count() === 1 && !(await p.locator('.home-q [data-skip]').count()) && (await p.textContent('.home-q .hq-done')).includes('Language: English'));
  r2.check('Picking a language stays on the screen', /language/i.test(await p.textContent('.home-q .q-title')) && await p.locator('.home-q .opt.sel[data-v="English"]').count() === 1);
  r2.check('English is offered as a subtitle too (same-language captions)', await p.locator('.home-q [data-sub="English"]').count() === 1);
  r2.check('"None" is selected until a subtitle is picked', await p.locator('.home-q .sub-chip.on[data-sub=""]').count() === 1);
  await p.click('.home-q [data-sub="German"]'); await p.click('.home-q [data-sub="French"]');
  r2.check('Subtitles can be picked before moving on', await p.locator('.home-q .sub-chip.on').count() === 2);
  await p.click('.home-q [data-next]'); await p.waitForTimeout(500);
  r2.check('Next moves on to the presets', await p.locator('.home-q .preset.tpl').count() > 0);
  // Back from the presets returns to the last question, answers intact; Back from the brief returns to the presets
  await p.click('.home-q [data-back]'); await p.waitForTimeout(300);
  r2.check('Back from the presets returns to the last question', /language/i.test(await p.textContent('.home-q .q-title')) && await p.locator('.home-q .opt.sel[data-v="English"]').count() === 1 && await p.locator('.home-q .sub-chip.on').count() === 2);
  await p.click('.home-q [data-next]'); await p.waitForTimeout(400);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.locator('.home-q .preset.tpl >> nth=0').hover(); await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); await p.waitForTimeout(500);
  await p.waitForTimeout(800);
  r2.check('The video brief opens scrolled to the top', await p.evaluate(() => window.scrollY) < 5, `scrollY ${await p.evaluate(() => window.scrollY)}`);
  await p.click('.home-q [data-briefback]'); await p.waitForTimeout(400);
  r2.check('Back from the video brief returns to the presets', await p.locator('.home-q .preset.tpl').count() > 0 && !(await p.locator('.home-q .brief-rows').count()));
  const tag = await p.textContent('.home-q .tag-edit[data-k="language"]');
  r2.check('Language tag shows the subtitles', /English \+ German, French subtitles/.test(tag), tag.trim());
  // Edit view from the tag: subtitle changes enable Save; Cancel undoes them
  await p.click('.home-q .tag-edit[data-k="language"]'); await p.waitForTimeout(300);
  r2.check('Language edit view can be saved as is', !(await p.locator('.home-q [data-qsave]').isDisabled()));
  await p.click('.home-q [data-sub="Spanish"]');
  await p.click('.home-q [data-cancel]'); await p.waitForTimeout(400);
  r2.check('Cancel undoes the subtitle change', !(await p.textContent('.home-q .tag-edit[data-k="language"]')).includes('Spanish'));
  await p.click('.home-q .tag-edit[data-k="language"]'); await p.waitForTimeout(300);
  await p.click('.home-q [data-sub="Spanish"]'); await p.click('.home-q [data-qsave]'); await p.waitForTimeout(400);
  r2.check('Save keeps the new subtitle', (await p.textContent('.home-q .tag-edit[data-k="language"]')).includes('Spanish'));
  await p.click('.home-q .tag-edit[data-k="language"]'); await p.waitForTimeout(300);
  await p.click('.home-q [data-sub=""]'); await p.click('.home-q [data-qsave]'); await p.waitForTimeout(400);
  r2.check('"None" clears the subtitles', (await p.textContent('.home-q .tag-edit[data-k="language"]')).trim() === 'Language: English');
  r2.check('No JS errors', !errors.length, errors[0]);
  await browser2.close();
  r2.done();
}
