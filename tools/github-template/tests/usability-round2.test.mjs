// Regression test for usability round 2: uploaded documents, URL validation, audience, preset skip, edit pop-up, no autopilot.
//   node tests/usability-round2.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, openPage, reporter } from './harness.mjs';

const SOP = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'sop.txt');
const r = reporter('Usability round 2 fixes');
const browser = await launch();
const brief = (p, sel) => p.evaluate(s => document.querySelector(s)?.innerText || '', sel);

// ── Run 1: SOP upload, skip the preset, go to the final brief ──
{
  const { page: p, errors } = await openPage(browser);
  r.check('Autopilot is gone', !(await p.locator('#autopilot, .autopilot').count()));
  await p.setInputFiles('#fileInput', [{ name: 'sop.txt', mimeType: 'text/plain', buffer: fs.readFileSync(SOP) }, { name: 'deck.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') }]);
  await p.waitForTimeout(300);
  const chips = await p.locator('#attachments .file-chip').evaluateAll(x => x.map(c => c.innerText.replace(/\s+/g, ' ').trim()));
  r.check('Text file is read, with the number of facts on its chip', chips.some(c => /sop\.txt.*Read · 8 facts/.test(c)), chips.join(' | '));
  r.check('Unsupported file says it was not read', chips.some(c => /deck\.pdf.*Not read/.test(c)));
  await p.fill('#prompt', 'Create a 2-minute onboarding video from this SOP for new hires');
  await p.click('#sendBtn'); await p.waitForTimeout(700);
  const asked = [];
  let g = 0;
  while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { asked.push(await p.textContent('.home-q .q-title')); await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
  r.check('"Who is it for?" is not asked when the prompt says new hires', !asked.some(t => /who is it for/i.test(t)), asked.join(' | '));
  await p.click('.home-q [data-skip]'); await p.waitForTimeout(500);   // skip the preset
  const home = await brief(p, '.home-q .brief-rows');
  r.check('Topic comes from the document title, not "This SOP"', home.includes('Information Security SOP') && !/This SOP/.test(home));
  r.check('Skipped preset: no preset applied on the video brief', !/\nPreset\n/.test(home) && home.includes('Turbo will choose'));
  await p.click('.home-q [data-create]'); await p.waitForTimeout(1500);
  const pane = await brief(p, '#paneBrief');
  r.check('Story step uses sop.txt as the script source', /Base the script on sop\.txt/.test(pane));
  r.check('Rows answered from the file say "From sop.txt"', await p.evaluate(() => document.querySelector('#paneBrief .st-row[data-k="script"] .st-src')?.textContent.includes('sop.txt')));
  r.check('Must-include facts come from sop.txt (owner, hotline, rules, quiz)', /From sop\.txt/.test(pane) && /Laura Becker/.test(pane) && /\+44 20 7946 0000/.test(pane) && /14 characters/.test(pane));
  // answer what is left (goal, story), then the final brief
  for (let k = 0; k < 5; k++) {
    if (!(await p.locator('.p-q').count()) || !(await p.locator('.p-chips .p-chip[data-c]').count())) break;
    const none = p.locator('.p-chips .p-chip[data-c="I don’t have any"]');
    await ((await none.count()) ? none : p.locator('.p-chips .p-chip[data-c]').first()).click(); await p.waitForTimeout(900);
  }
  await p.waitForTimeout(5600);
  const fin = await brief(p, '#paneBrief');
  r.check('Final brief lists the facts from sop.txt', /Facts from sop\.txt/.test(fin) && ['Laura Becker', '+44 20 7946 0000', 'security@example.com', 'MFA is mandatory'].every(x => fin.includes(x)));
  const beats = await p.evaluate(() => [...document.querySelectorAll('#paneBrief [data-sec="Video brief"] .bbeats li')].map(li => li.innerText.replace(/\n/g, ' ')));
  r.check('Quiz beat uses the 3 questions from the SOP', beats.some(b => /Quiz/.test(b) && /3 questions from sop\.txt/.test(b) && /How long must a password be/.test(b)), beats.map(b => b.slice(0, 40)).join(' | '));
  r.check('Owner and hotline map to a "Who to contact" beat', beats.some(b => /Who to contact/.test(b) && /Laura Becker/.test(b) && /7946 0000/.test(b)));
  r.check('Rules map to a "Key rules" beat', beats.some(b => /Key rules/.test(b) && /14 characters/.test(b)));
  r.check('Beats still end at 2:00', /–2:00/.test(beats.at(-1) || ''));
  r.check('Each fact maps to one beat, with no duplicates', beats.length <= 7 && beats.filter(b => /^\S+ Quiz/.test(b)).length === 1, `${beats.length} beats`);
  r.check('References show the file was read and used', /Read · 8 facts used/.test(fin));
  r.check('With the preset skipped, the narrative follows the video type (Step by step)', /Narrative style\s+Step by step/.test(fin), (fin.match(/Narrative style\s+[^\n]+/) || [''])[0]);
  r.check('Skipped preset stays unapplied in the final brief', !/\nPreset\n/.test(fin) && /Turbo will choose/.test(fin));
  r.check('No JS errors (run 1)', !errors.length, errors[0]);
  await p.close();
}

// ── Run 2: URL validation ──
{
  const { page: p, errors } = await openPage(browser);
  await p.click('#addBtn'); await p.click('.menu-item[data-action="link"]');
  const tryUrl = async (v) => { await p.fill('#urlRow input', v); await p.click('#urlRow button'); await p.waitForTimeout(100); return (await p.locator('#urlRow .url-err').textContent().catch(() => '')) || ''; };
  r.check('Empty field shows an error', (await tryUrl('')).includes('Paste a web address'));
  r.check('"not a url" is rejected', (await tryUrl('not a url')).length > 0);
  r.check('"htp:/broken" is rejected', (await tryUrl('htp:/broken')).length > 0);
  r.check('Nothing invalid was added', !(await p.locator('#attachments .file-chip').count()));
  await tryUrl('https://example.com/policy');
  r.check('A valid link is added', (await p.locator('#attachments .file-chip').count()) === 1);
  r.check('No JS errors (run 2)', !errors.length, errors[0]);
  await p.close();
}

// ── Run 3: audience suggestion and the Edit video type pop-up on a narrow screen ──
{
  const { page: p, errors } = await openPage(browser);
  await p.setViewportSize({ width: 427, height: 800 });
  await p.fill('#prompt', 'Create a welcome video for people starting at the company'); await p.click('#sendBtn'); await p.waitForTimeout(600);
  // pick Onboarding for type if asked, then check the audience suggestion
  if (/what kind/i.test(await p.textContent('.home-q .q-title'))) { await p.click('.home-q .opt[data-v="Onboarding"]'); await p.waitForTimeout(400); }
  if (/who is it for/i.test(await p.textContent('.home-q .q-title'))) {
    const sug = await p.evaluate(() => document.querySelector('.home-q .opt .rec')?.closest('.opt')?.dataset.v);
    r.check('Onboarding video suggests New hires as the audience', sug === 'New hires', sug);
  }
  let g = 0; while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(300); }
  await p.locator('.home-q .preset.tpl >> nth=0').hover(); await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click(); await p.waitForTimeout(400);
  await p.locator('.home-q [data-edit="type"]').first().click(); await p.waitForTimeout(400);
  const vis = await p.evaluate(() => { const body = document.querySelector('.modal .m-body'), b = body.getBoundingClientRect(); return [...body.querySelectorAll('.opt[data-v]')].map(o => { const r = o.getBoundingClientRect(); return { v: o.dataset.v, top: r.top - b.top }; }); });
  r.check('Edit video type lists all the types', vis.filter(x => !x.v.startsWith('New')).length >= 5, vis.map(x => x.v).join(', '));
  r.check('The pop-up opens at the top, so the first types are visible', vis[0].top >= 0 && vis[0].top < 200, `first at ${Math.round(vis[0].top)}px`);
  r.check('No JS errors (run 3)', !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
