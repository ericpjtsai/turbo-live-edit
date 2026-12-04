// Story step, right-hand pane: highlight + centering, live drafts, in-place editing with the chat locked,
// the brand/reference upload question, and the project brief without a review section.
//   node tests/story-pane.test.mjs
import { launch, openPage, reporter } from './harness.mjs';

const r = reporter('Story pane (highlight, live drafts, edit lock, brand upload)');
const browser = await launch();
const { page: p, errors } = await openPage(browser, { ai: 'sample', file: process.env.FILE || 'index.html' });
const rowText = (k) => p.evaluate(k => document.querySelector(`#paneBrief .st-row[data-k="${k}"] .val`)?.innerText.trim() || '', k);

await p.fill('#prompt', 'Create a video to promote F1'); await p.click('#sendBtn'); await p.waitForTimeout(600);
let g = 0; const homeQs = [];
while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { homeQs.push(await p.textContent('.home-q .q-title')); await p.click('.home-q [data-skip]'); await p.waitForTimeout(350); }
r.check('Homepage no longer asks about goal or success', !homeQs.some(t => /take away|know it worked/.test(t)), homeQs.join(' | '));
await p.locator('.home-q .preset.tpl >> nth=0').hover();
await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); await p.waitForTimeout(500);
await p.click('.home-q [data-create]'); await p.waitForTimeout(1500);

// 0. Goal and success: one question, first in the story step
r.check('Story step starts with the combined goal question', (await p.locator('.p-q-t').last().textContent()).includes('take away, and how will you know it worked'));
const goals = await p.locator('.p-chips .p-chip[data-c]').evaluateAll(b => b.map(x => x.dataset.c));
r.check('Options pair a goal with how to measure it', goals.length >= 5 && goals.every(x => x.includes(': ')), goals.slice(0, 3).join(' | '));
r.check('Turbo’s pick is first and marked Suggested', await p.locator('.p-chips .p-chip[data-c] >> nth=0').locator('.p-sug').count() === 1);
r.check('No AI directions for the goal question', !(await p.locator('.p-dirs').count()));
const pick = goals.find(x => x.startsWith('Teach a skill'));
await p.click(`.p-chips .p-chip[data-c="${pick}"]`); await p.waitForTimeout(700);
r.check('Goal answer shown on the right', (await rowText('goal')).startsWith(pick), await rowText('goal'));

// 1. Current question is highlighted and says it's being answered in the chat
const cur = await p.evaluate(() => document.querySelector('#paneBrief .st-row.now')?.dataset.k);
r.check('Current question highlighted on the right', cur === 'script', cur);
r.check('Current row says it is answered in the chat', (await rowText('script')).includes('Answering in the chat'));
r.check('Current row has no pencil', !(await p.locator('#paneBrief .st-row[data-k="script"] [data-stedit]').count()));

// 2. Pick a direction: writing state, then the AI draft is injected into the row
await p.waitForTimeout(700);
await p.locator('.p-dir[data-i] >> nth=0').click();
await p.waitForTimeout(100);
r.check('Right row says the draft is being written in the chat', (await rowText('script')).includes('Writing a draft in the chat'));
await p.waitForTimeout(800);
const card = () => p.locator('.p-confirm').last();
const cardText = async () => (await card().locator('.p-confirm-text').textContent()).trim();
r.check('Draft shown in a confirmation card in the chat', (await p.locator('.p-confirm').count()) === 1 && (await cardText()).startsWith('Expanded draft'));
r.check('Right shows only a pointer, not the draft', (await rowText('script')).includes('Draft ready in the chat') && !(await rowText('script')).includes('Expanded draft'));
r.check('Card offers Looks good, Edit and Try another version', await card().locator('[data-ok]').count() === 1 && await card().locator('[data-edit]').count() === 1 && await card().locator('[data-regen]').count() === 1);
r.check('No "click the text to edit" hint in the chat', !(await p.locator('.p-stream').textContent()).includes('You can click the text to edit it'));
await card().locator('[data-edit]').click(); await p.keyboard.type(' Ends on the grid.');
r.check('Editing switches the buttons to Save and Cancel', await card().locator('[data-save]').count() === 1 && await card().locator('[data-cancel]').count() === 1 && !(await card().locator('[data-ok]').count()));
await card().locator('[data-cancel]').click();
r.check('Cancel restores the draft and the buttons', !(await cardText()).includes('Ends on the grid') && await card().locator('[data-ok]').count() === 1);
const first = await cardText();
await card().locator('[data-regen]').click(); await p.waitForTimeout(900);
r.check('Try another version writes a new draft', (await p.locator('.p-confirm').count()) === 2 && (await cardText()) !== first, (await cardText()).slice(0, 40));
r.check('Older drafts can no longer be changed', await p.locator('.p-confirm').first().locator('.p-chips').count() === 0 && (await p.locator('.p-confirm-text').first().getAttribute('contenteditable')) === 'false');
await p.fill('#pInput', 'regenerate'); await p.keyboard.press('Enter'); await p.waitForTimeout(1000);
r.check('Typing "regenerate" in the chat asks for another version', (await p.locator('.p-confirm').count()) === 3);
await card().locator('.p-confirm-text').click(); await p.keyboard.press('End'); await p.keyboard.type(' Ends on the grid.');
r.check('Typing in the draft switches to Save', await card().locator('[data-save]').count() === 1);
await card().locator('[data-save]').click(); await p.waitForTimeout(800);
r.check('Save keeps the edited version in the brief', (await rowText('script')).includes('Ends on the grid.'));
r.check('Confirmed answer shown with a pencil', await p.locator('#paneBrief .st-row[data-k="script"] [data-stedit]').count() === 1);
const now2 = await p.evaluate(() => document.querySelector('#paneBrief .st-row.now')?.dataset.k);
r.check('Highlight moves to the next question', now2 === 'scenario', now2);
r.check('Five story questions in total', (await p.locator('#paneBrief .st-row').count()) === 5);
r.check('No format/length/language chips above the story', !(await p.locator('#paneBrief > .chips').count()));
r.check('"I’ll share key points" is gone', !(await p.locator('.p-chip[data-c="I’ll share key points"]').count()));

// 3. Centering: the current row sits in the middle part of the pane when the pane can scroll
await p.locator('.p-chips .p-chip[data-c]').first().click(); await p.waitForTimeout(900);   // answer the story
await p.waitForTimeout(500);
const pos = await p.evaluate(() => {
  const sc = document.querySelector('#pScroll'), row = document.querySelector('#paneBrief .st-row.now');
  if (!row || sc.scrollHeight <= sc.clientHeight) return null;
  const a = sc.getBoundingClientRect(), b = row.getBoundingClientRect();
  return ((b.top + b.bottom) / 2 - a.top) / a.height;
});
r.check('Current row scrolled toward the middle of the pane', pos === null || (pos > .2 && pos < .8), pos === null ? 'pane fits without scrolling' : pos.toFixed(2));

// 4. Edit an answered row: chat locks, save updates, note in chat, unlock
await p.click('#paneBrief .st-row[data-k="script"] [data-stedit]'); await p.waitForTimeout(200);
r.check('Pencil opens an editor in the row', await p.locator('#paneBrief .st-row[data-k="script"] textarea').count() === 1);
r.check('Chat is locked while editing', await p.evaluate(() => document.querySelector('.p-chat').classList.contains('locked') && document.querySelector('#pInput').disabled));
r.check('Lock banner names the item', (await p.textContent('#pLockText')).includes('Script or key lines'));
r.check('Other pencils are ignored while editing', await p.evaluate(() => { document.querySelector('#paneBrief [data-stedit="scenario"]')?.click(); return document.querySelectorAll('#paneBrief .st-row textarea').length === 1; }));
await p.fill('#paneBrief .st-row[data-k="script"] textarea', 'Lights out and away we go.');
await p.click('#paneBrief [data-stsave]'); await p.waitForTimeout(300);
r.check('Saved edit shown in the row', (await rowText('script')).startsWith('Lights out and away we go.'));
r.check('Row marked "Edited by you"', (await rowText('script')).includes('Edited by you'));
r.check('Chat gets a note about the edit', (await p.locator('.p-note').last().textContent()).includes('Script or key lines'));
r.check('Chat unlocked after saving', !(await p.evaluate(() => document.querySelector('.p-chat').classList.contains('locked') || document.querySelector('#pInput').disabled)));
await p.click('#paneBrief .st-row[data-k="script"] [data-stedit]'); await p.fill('#paneBrief .st-row[data-k="script"] textarea', 'Discard me');
await p.click('#pLockCancel'); await p.waitForTimeout(200);
r.check('Cancel from the chat banner discards the edit', (await rowText('script')).startsWith('Lights out and away we go.'));

// 5. Remaining questions, then the brand question with an upload
let n = 0;
while (n++ < 8) {
  if (await p.locator('.p-chips [data-upload]').count()) break;
  const dir = p.locator('.p-dir[data-i]');
  if (await dir.count()) { await dir.first().click(); await p.waitForTimeout(900); await p.locator('[data-ok]').last().click(); }
  else await p.locator('.p-chips .p-chip[data-c]').first().click();
  await p.waitForTimeout(800);
}
r.check('Asks about brand materials or reference images', (await p.locator('.p-q-t').last().textContent()).includes('brand materials or reference images'));
const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.click('.p-chips [data-upload]')]);
await chooser.setFiles([{ name: 'f1-logo.png', mimeType: 'image/png', buffer: Buffer.from('x') }, { name: 'paddock-mood.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }]);
await p.waitForTimeout(600);
r.check('Upload answers the brand question', (await rowText('brand')).includes('f1-logo.png'));

// 6. Project brief: no review section, branding shows uploads, story rows editable
await p.waitForTimeout(5200);
const brief = await p.evaluate(() => document.querySelector('#paneBrief').innerText);
r.check('Project brief has no "Things to review" section', !brief.includes('Things to review'));
r.check('Branding shows the uploaded files', await p.evaluate(() => [...document.querySelectorAll('#paneBrief .row')].find(x => x.querySelector('.lbl')?.textContent === 'Branding')?.innerText.includes('f1-logo.png')));
r.check('Palette shown once brand materials are uploaded', await p.locator('#paneBrief .palette > span').count() === 4);
r.check('Story section in the brief has pencils', await p.locator('#paneBrief .story-sec [data-stedit]').count() === 3);
const order = await p.evaluate(() => [...document.querySelectorAll('#paneBrief > .sec')].map(x => x.dataset.sec));
r.check('Brief order: Story, Content requirements, Video brief (no Video overview)', order.join(' / ') === 'Story / Content requirements / Video brief', order.join(' / '));
r.check('Narrative flow is only in the Video brief table', !(await p.evaluate(() => document.querySelector('#paneBrief [data-sec="Content requirements"]').innerText)).includes('Narrative flow') && (await p.evaluate(() => document.querySelector('#paneBrief [data-sec="Video brief"]').innerText)).includes('Narrative style'));
r.check('No chips above the project brief', !(await p.locator('#paneBrief > .chips').count()));
const vb = await p.evaluate(() => [...document.querySelectorAll('#paneBrief [data-sec="Video brief"] .brief-rows > .k')].map(k => k.textContent.trim()));
r.check('Chosen goal and success flow into the Video brief', await p.evaluate(() => { const t = document.querySelector('#paneBrief [data-sec="Video brief"]').innerText; return t.includes('Teach a skill') && t.includes('They change a habit'); }));
r.check('Goal row is not repeated in the Story section', !(await p.locator('#paneBrief .story-sec .st-row[data-k="goal"]').count()));
r.check('Video brief table has the same rows as before "Shape my story"', vb.join(', ') === 'Scene, Video type, Communication goal, Narrative style, Character, Background music', vb.join(', '));
r.check('Brand row is not repeated in the Story section', !(await p.locator('#paneBrief .story-sec .st-row[data-k="brand"]').count()));
await p.click('#paneBrief .story-sec [data-stedit="scenario"]'); await p.fill('#paneBrief .st-row[data-k="scenario"] textarea', 'Silverstone pit lane at dawn');
await p.keyboard.press('Control+Enter');
const saved = await p.waitForFunction(() => document.querySelector('#paneBrief .st-row[data-k="scenario"] .val')?.innerText.trim().startsWith('Silverstone pit lane at dawn'), null, { timeout: 3000 }).then(() => true, () => false);
r.check('Editing in the project brief saves', saved, (await rowText('scenario')).slice(0, 60));
// Edit from the Video brief table in the final brief
await p.click('#paneBrief [data-sec="Video brief"] [data-edit="music"]'); await p.waitForTimeout(300);
await p.click('.modal .opt[data-v="No music"]'); await p.click('.modal [data-save]'); await p.waitForTimeout(500);
r.check('Editing the Video brief table updates the project brief', (await p.evaluate(() => document.querySelector('#paneBrief [data-sec="Video brief"]').innerText)).includes('No music'));
r.check('Still in the project brief after editing (Proceed available)', await p.locator('[data-proceed]').count() > 0 && await p.locator('#paneBrief .story-sec').count() === 1);
await p.locator('[data-proceed]').last().click(); await p.waitForTimeout(700);
r.check('Confirm keeps the edited story and locks the brief', (await rowText('scenario')).startsWith('Silverstone pit lane at dawn') && !(await p.locator('#paneBrief [data-stedit]').isVisible().catch(() => false)));
r.check('No JS errors', !errors.length, errors[0]);
await browser.close();
r.done();
