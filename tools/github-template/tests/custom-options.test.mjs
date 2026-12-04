// Custom options: create, block duplicates, rename, edit, update in place, save as new,
// persist across reloads (and show in the homepage questions), delete with confirmation, cancel.
//   node tests/custom-options.test.mjs
import { launch, openPage, reporter } from './harness.mjs';

const r = reporter('Custom options (create / rename / edit / update / save as new / delete)');
const browser = await launch();
const { page: p, errors } = await openPage(browser, { file: process.env.FILE || 'index.html' });
const store=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('turbo.customOptions')||'{}'));
const toBrief=async(prompt)=>{await p.click('#newChat');await p.fill('#prompt',prompt);await p.click('#sendBtn');await p.waitForTimeout(500);
  let g=0;while(!(await p.locator('.home-q .preset.tpl').count())&&g++<10){await p.click('.home-q [data-skip]');await p.waitForTimeout(350);}
  await p.locator('.home-q .preset.tpl >> nth=0').hover();await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click();await p.waitForTimeout(500);};
const rowDesc=(k)=>p.evaluate(k=>[...document.querySelectorAll('.home-q .brief-rows > .k')].find(x=>x.textContent.trim()===k)?.nextElementSibling.querySelector('.desc')?.textContent||'',k);
const rowTitle=(k)=>p.evaluate(k=>[...document.querySelectorAll('.home-q .brief-rows > .k')].find(x=>x.textContent.trim()===k)?.nextElementSibling.querySelector('.vt')?.textContent.trim()||'',k);
await toBrief('Create a video to promote F1');
await p.click('.home-q [data-edit="type"]');await p.waitForTimeout(250);
await p.click('.modal [data-newopt]');await p.fill('#oName','Race-weekend hype');await p.fill('#oDesc','Countdown energy for race fans');await p.fill('#oInstr','Build excitement for the next Grand Prix with fast cuts and a countdown.');
await p.click('[data-ok]');await p.waitForTimeout(250);
r.check('Create: new option appears selected in the pop-up', (await p.evaluate(()=>document.querySelector('.modal .opt.sel')?.dataset.v))==='Race-weekend hype');
await p.click('.modal [data-save]');await p.waitForTimeout(300);
r.check('Create: brief shows the new video type', (await rowTitle('Video type'))==='Race-weekend hype');
r.check('Create: brief uses its instruction', (await rowDesc('Video type')).includes('Grand Prix'), await rowDesc('Video type'));
r.check('Create: saved to storage', (await store()).type?.some(o=>o.name==='Race-weekend hype'));
await p.click('.home-q [data-edit="type"]');await p.waitForTimeout(250);await p.click('.modal [data-newopt]');await p.fill('#oName','Announcement');
r.check('Create: duplicate name blocked', (await p.textContent('[data-err]')).includes('already') && await p.locator('[data-ok]').isDisabled());
await p.keyboard.press('Escape');await p.waitForTimeout(150);
await p.click('.modal .kebab[data-opt="Race-weekend hype"]');await p.click('.menu [data-i="0"]');await p.fill('#oName','Race hype');await p.click('[data-ok]');await p.waitForTimeout(250);
await p.click('.modal [data-save]');await p.waitForTimeout(300);
r.check('Rename: brief follows the rename', (await rowTitle('Video type'))==='Race hype');
await p.click('.home-q [data-edit="type"]');await p.waitForTimeout(250);
await p.click('.modal .kebab[data-opt="Race hype"]');await p.click('.menu [data-i="1"]');await p.fill('#oInstr','Short, loud and fast: three cuts and a countdown to lights out.');await p.click('[data-ok]');await p.waitForTimeout(250);
await p.click('.modal [data-save]');await p.waitForTimeout(300);
r.check('Edit: brief uses the edited instruction', (await rowDesc('Video type')).includes('lights out'), await rowDesc('Video type'));
await p.click('.home-q [data-edit="type"]');await p.waitForTimeout(250);
await p.fill('.modal [data-f="instruction"]','Countdown to lights out, then the drivers, then the ticket link.');
r.check('Update: "Update “Race hype”" appears after editing', await p.locator('[data-updateopt]').isVisible());
await p.click('[data-updateopt]');await p.waitForTimeout(200);await p.click('.modal [data-save]');await p.waitForTimeout(300);
const updated = await p.waitForFunction(() => JSON.parse(localStorage.getItem('turbo.customOptions') || '{}').type?.find(o => o.name === 'Race hype')?.instruction?.startsWith('Countdown to lights out'), null, { timeout: 3000 }).then(() => true, () => false);
r.check('Update: stored instruction updated', updated);
await p.click('.home-q [data-edit="goal"]');await p.waitForTimeout(250);
await p.fill('.modal [data-f="instruction"]','Fans feel the rush and book tickets for the next race.');await p.fill('#mCta','Book your race tickets');
r.check('Save as new: link shows after editing', await p.locator('[data-savenew]').isVisible(), await p.locator('[data-savenew]').textContent());
await p.click('[data-savenew]');await p.fill('#oName','Ticket rush');await p.click('[data-ok]');await p.waitForTimeout(250);await p.click('.modal [data-save]');await p.waitForTimeout(300);
r.check('Save as new: brief goal is the new option', (await rowTitle('Communication goal'))==='Ticket rush');
r.check('Save as new: CTA carried over', (await p.evaluate(()=>document.querySelector('.home-q .brief-rows').innerText)).includes('Book your race tickets'));
await p.reload();await p.waitForTimeout(400);
await p.fill('#prompt','Help me make a video');await p.click('#sendBtn');await p.waitForTimeout(500);
const qOpts=await p.evaluate(()=>[...document.querySelectorAll('.home-q .opt[data-v]')].map(o=>o.dataset.v+(o.querySelector('.custom-tag')?'[custom]':'')));
r.check('Persist: custom video type listed after reload, tagged Custom', qOpts.includes('Race hype[custom]'), qOpts.join(', '));
await p.click('.home-q .opt[data-v="Race hype"]');await p.waitForTimeout(400);
r.check('Persist: selecting it in the homepage question works', (await p.textContent('.tag-edit[data-k="type"]')).includes('Race hype'));
let g=0;while(!(await p.locator('.home-q .preset.tpl').count())&&g++<10){await p.click('.home-q [data-skip]');await p.waitForTimeout(350);}
await p.locator('.home-q .preset.tpl >> nth=0').hover();await p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]').click();await p.waitForTimeout(500);
await p.click('.home-q [data-edit="type"]');await p.waitForTimeout(250);
await p.click('.modal .kebab[data-opt="Race hype"]');await p.click('.menu [data-i="2"]');await p.waitForTimeout(150);
r.check('Delete: asks for confirmation', (await p.textContent('#dTitle')).includes('Delete'));
await p.click('[data-ok].btn-danger');await p.waitForTimeout(250);
r.check('Delete: removed from pop-up', !(await p.locator('.modal .opt[data-v="Race hype"]').count()));
await p.keyboard.press('Escape');await p.waitForTimeout(200);
r.check('Delete: brief falls back to a built-in type', (await rowTitle('Video type'))!=='Race hype', await rowTitle('Video type'));
r.check('Delete: removed from storage', !(await store()).type?.some(o=>o.name==='Race hype'));
r.check('Delete: other custom options kept', (await store()).goal?.some(o=>o.name==='Ticket rush'));
const before=await rowTitle('Background music');
await p.click('.home-q [data-edit="music"]');await p.waitForTimeout(200);await p.click('.modal .opt[data-v="No music"]');await p.click('.modal .btn-outline[data-close]');await p.waitForTimeout(200);
r.check('Cancel: no change to brief', (await rowTitle('Background music'))===before);
r.check('No JS errors', !errors.length, errors[0]);
await browser.close();
r.done();
