// Regression test for the usability-test scenario (compliance onboarding, EMEA, subtitles, quiz, brand kit, skips…).
//   node tests/usability.test.mjs
import { launch, openPage, reporter } from './harness.mjs';

const PROMPT = 'Create a 2-minute compliance onboarding video for new hires in EMEA about our information security policy: phishing, password hygiene, reporting incidents. Friendly tone, include quiz at end, English with German subtitles.';
const r = reporter('Usability scenario fixes');
const browser = await launch();
const rowVal = (p, scope, label) => p.evaluate(([sc, l]) => { const d = [...document.querySelectorAll(`${sc} .bmeta > div`)].find(x => x.querySelector('dt').textContent.trim() === l); return d ? d.querySelector('dd').textContent.trim() : null; }, [scope, label]);
const toBriefHome = async (p, { skipPreset = false } = {}) => {
  const asked = [];
  let g = 0;
  while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { asked.push(await p.textContent('.home-q .q-title')); await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
  if (skipPreset) await p.click('.home-q [data-skip]');
  else { await p.locator('.home-q .preset.tpl >> nth=0').hover(); await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); }
  await p.waitForTimeout(500);
  return asked;
};

// ── Run 1: brand kit from the + menu, a bad and a good URL, skip format and the preset ──
{
  const { page: p, errors } = await openPage(browser, { ai: 'sample' });
  await p.setViewportSize({ width: 1024, height: 800 });
  // Low priority: icon-only controls have names and tooltips
  const icons = await p.evaluate(() => ['#toggleSidebar', '#addBtn', '#sendBtn'].map(s => { const b = document.querySelector(s); return !!(b?.getAttribute('aria-label') && b?.title); }));
  r.check('Icon-only controls have aria-labels and tooltips', icons.every(Boolean));
  // Brand kit
  await p.click('#addBtn'); await p.click('.menu-item[data-action="brand"]'); await p.waitForTimeout(200);
  r.check('Brand kit shows a visible chip (logo and colours)', await p.locator('#attachments .kit-chip').count() === 1 && await p.locator('#attachments .kit-chip .kit-sw i').count() === 4);
  const t0 = Date.now(); await p.waitForFunction(() => !document.querySelector('#toast').classList.contains('show'), null, { timeout: 10000 });
  r.check('Toasts stay visible for at least 3.5 seconds', Date.now() - t0 > 3300, `${Date.now() - t0} ms`);
  // URL: invalid is rejected, valid is added as a source
  await p.click('#addBtn'); await p.click('.menu-item[data-action="link"]');
  await p.fill('#urlRow input', 'not a url'); await p.keyboard.press('Enter');
  r.check('Invalid URL is rejected with a message', (await p.textContent('#urlRow .url-err')).includes('web address'));
  await p.fill('#urlRow input', 'intranet.example.com/security-policy'); await p.keyboard.press('Enter');
  r.check('Valid URL is added with a "Source" state', await p.locator('#attachments .file-chip .src-state').count() === 1);
  await p.fill('#prompt', PROMPT); await p.click('#sendBtn'); await p.waitForTimeout(700);

  const asked = await toBriefHome(p, { skipPreset: true });
  r.check('Tone, length and language are read from the prompt (not asked)', !asked.some(t => /tone|long|language/i.test(t)), asked.join(' | '));
  const sc = '.home-q';
  r.check('Length keeps the exact "2 min"', (await rowVal(p, sc, 'Length')) === '2 min', await rowVal(p, sc, 'Length'));
  r.check('Primary language English', (await rowVal(p, sc, 'Language')) === 'English');
  r.check('German subtitles carried into the brief', (await rowVal(p, sc, 'Subtitles')) === 'German');
  r.check('"Friendly" sets the tone to Warm and human', (await rowVal(p, sc, 'Tone')) === 'Warm and human');
  r.check('A skipped question reads "Turbo will choose"', (await rowVal(p, sc, 'Format')) === 'Turbo will choose');
  const beats = await p.evaluate(() => [...document.querySelectorAll('.home-q .bbeats li')].map(li => li.innerText.replace(/\n/g, ' ')));
  r.check('Quiz requested in the prompt is its own beat', beats.some(b => b.includes('Quiz')), beats.join(' | '));
  r.check('Beats add up to the full 2 minutes', /–2:00/.test(beats.at(-1) || ''), beats.at(-1));
  r.check('Skipping the preset applies no preset', !(await p.locator('.home-q .bmeta dt', { hasText: /^Preset$/ }).count()) && (await p.evaluate(() => document.querySelector('.home-q .brief-rows').innerText)).includes('Turbo will choose'));
  r.check('No invented call to action', (await rowVal(p, sc, 'Call to action')).startsWith('None yet'));
  const sticky = await p.evaluate(() => getComputedStyle(document.querySelector('.home-q .card-foot')).position);
  r.check('"Next: Shape my story" bar is sticky', sticky === 'sticky', sticky);
  const tiny = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.className || e.tagName).slice(0, 5));
  r.check('No visible text smaller than 12px at 1024px wide', !tiny.length, tiny.join(', '));

  // Story step
  await p.click('.home-q [data-create]'); await p.waitForTimeout(1500);
  const top = (await p.textContent('#pTitle')).trim();
  r.check('Prompt is not repeated in the top bar', top !== PROMPT && top.length < 60, top);
  r.check('Brand question skipped: the brand kit already answers it', (await p.evaluate(() => document.querySelector('#paneBrief .st-row[data-k="brand"]')?.innerText || '')).includes('Brand kit'));
  r.check('URL is used as the script source', (await p.evaluate(() => document.querySelector('#paneBrief .st-row[data-k="script"]')?.innerText || '')).includes('intranet.example.com'));
  r.check('The composer says what the reply will answer', (await p.textContent('#pAnswering')).includes('question 1'));
  await p.locator('.p-chips .p-chip[data-c]').first().click(); await p.waitForTimeout(800);   // goal
  // story: pick a direction and check the input is blocked while Turbo writes
  await p.waitForTimeout(600);
  const dirLabels = await p.locator('.p-dir[data-i]').evaluateAll(x => x.map(y => y.textContent));
  await p.locator('.p-dir[data-i] >> nth=0').click(); await p.waitForTimeout(80);
  r.check('Input is disabled while a draft is being written', await p.locator('#pInput').isDisabled());
  await p.waitForTimeout(900);
  r.check('Input is enabled again for feedback on the draft', !(await p.locator('#pInput').isDisabled()) && (await p.textContent('#pAnswering')).includes('feedback'));
  await p.locator('.p-confirm [data-ok]').last().click(); await p.waitForTimeout(800);
  await p.fill('#pInput', 'A quiz and an end slide; passwords must be 14+ characters, MFA mandatory'); await p.keyboard.press('Enter'); await p.waitForTimeout(5800);
  const vb = await p.evaluate(() => [...document.querySelectorAll('#paneBrief [data-sec="Video brief"] .bbeats li')].map(li => li.innerText.replace(/\n/g, ' ')));
  r.check('Every must-include item maps to a beat (quiz, end slide, policy line)', ['Quiz', 'End slide', '14+ characters'].every(k => vb.some(b => b.includes(k))), vb.map(b => b.slice(0, 30)).join(' | '));
  r.check('Final beats still end at 2:00', /–2:00/.test(vb.at(-1) || ''));
  const branding = await p.evaluate(() => [...document.querySelectorAll('#paneBrief .row')].find(x => x.querySelector('.lbl')?.textContent === 'Branding')?.innerText || '');
  r.check('Branding shows the applied brand kit', branding.includes('Your brand kit'));
  r.check('Palette uses the brand kit colours', await p.evaluate(() => [...document.querySelectorAll('#paneBrief .palette > span')].map(x => x.style.background).length === 4));
  r.check('References mark the URL as a used source', (await p.evaluate(() => document.querySelector('#paneBrief').innerText)).includes('Web page · used as a source'));
  const all = await p.evaluate(() => document.querySelector('#paneBrief').innerText);
  r.check('No conflicting scene text (3D desk / inbox) or invented button', !/3D office|on-screen inbox|Report Phish/.test(all));
  r.check('No JS errors (run 1)', !errors.length, errors[0]);
  await p.close();
}

// ── Run 2: skips, suggestions and editing the prompt ──
{
  const { page: p, errors } = await openPage(browser);
  await p.fill('#prompt', 'Create a video about our new expense policy for employees'); await p.click('#sendBtn'); await p.waitForTimeout(600);
  // tone is asked here; skip it, go back: nothing pre-selected, a visible "Turbo will choose" note
  while (!/tone/i.test(await p.textContent('.home-q .q-title'))) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
  await p.click('.home-q [data-skip]'); await p.waitForTimeout(300);
  r.check('Skipped tone shows "Turbo will choose" in the tags', (await p.textContent('.home-q .hq-done')).includes('Tone: Turbo will choose'));
  await p.click('.home-q [data-back]'); await p.waitForTimeout(250);
  r.check('Back to a skipped question: nothing pre-selected', !(await p.locator('.home-q .opt.sel').count()) && (await p.textContent('.home-q .skip-note')).includes('Turbo will choose'));
  await p.click('.home-q [data-next]'); await p.waitForTimeout(250);
  // edit the prompt: answers kept, new wording applied, no restart
  const tagsBefore = await p.textContent('.home-q .hq-done');
  await p.click('.home-q [data-editprompt]');
  await p.fill('.hq-editor textarea', 'Create a playful video about our new expense policy for employees'); await p.click('.hq-editor [data-psave]'); await p.waitForTimeout(300);
  r.check('Editing the prompt stays on the same step (no restart)', await p.locator('.home-q').count() === 1 && await p.locator('.home-q .q-title').count() === 1);
  r.check('Request text updated in place', (await p.textContent('.home-q .hq-text')).includes('playful'));
  const tagsAfter = await p.textContent('.home-q .hq-done');
  r.check('New wording applied (tone now Playful and funny)', tagsAfter.includes('Playful and funny'), tagsAfter);
  r.check('Other answers kept', tagsBefore.replace(/Tone:[^A-Z]*Turbo will choose/, '').split(/\s{2,}/).every(t => tagsAfter.includes(t.trim())));
  // Goal options have distinct outcomes
  let g = 0; while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
  await p.locator('.home-q .preset.tpl >> nth=0').hover(); await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); await p.waitForTimeout(400);
  await p.click('.home-q [data-create]'); await p.waitForTimeout(1500);
  const goals = await p.locator('.p-chips .p-chip[data-c]').evaluateAll(x => x.map(y => y.dataset.c));
  const outcomes = goals.map(x => x.split(': ')[1]);
  r.check('Goal options have distinct outcomes', new Set(outcomes).size === outcomes.length, goals.join(' | '));
  await p.locator('.p-chips .p-chip[data-c]').first().click(); await p.waitForTimeout(900);
  const dirs = await p.locator('.p-dir[data-i]').evaluateAll(x => x.map(y => y.textContent));
  r.check('Script question offers script options, not opening hooks', dirs.length === 3 && !dirs.some(d => /^Open with/.test(d)), dirs.join(' | '));
  r.check('No JS errors (run 2)', !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
