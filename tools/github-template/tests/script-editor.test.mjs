// The scene card's script editor: speaking time, select words → Rewrite / Shorten / Emphasize / Add pause,
// one-click rewrites with a Suggested preview (Replace / Try again / Discard), voice and speed, Listen, Undo.
// Runs without Claude (built-in rewrites) and with a faked claude.ai `sample` capability.
//   node tests/script-editor.test.mjs
import { openPage, launch, reporter } from './harness.mjs';

const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;
const r = reporter('Script editor (scene card)');
const browser = await launch();
const file = process.env.FILE || 'index.html';

const script = (p) => p.evaluate(() => document.querySelector('#vCard .sc-script').innerText.replace(/\s+/g, ' ').trim());
const pill = (p) => p.evaluate(() => document.querySelector('.vthumb.sel .vt-pill')?.textContent || '');
// select whole word tokens a..b, the way a mouse drag would
const select = async (p, a, b) => {
  await p.evaluate(([a, b]) => {
    const w = [...document.querySelectorAll('#vCard .sc-script [data-tok]')], rg = document.createRange();
    rg.setStartBefore(w[a]); rg.setEndAfter(w[b]); const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
  }, [a, b]);
  await p.locator('#vCard .sc-script').dispatchEvent('mouseup'); await p.waitForTimeout(80);
};

for (const ai of ['none', 'sample']) {
  const tag = `[${ai}]`;
  const { page: p, errors } = await openPage(browser, { ai, file, start: false });
  await p.waitForTimeout(300);

  r.check(`${tag} the script shows its speaking time against the scene length`, (await p.locator('#vCard .sc-time').textContent()) === '5.0 sec spoken · scene 5.0 sec');
  r.check(`${tag} every word is its own token`, await p.locator('#vCard .sc-script .w').count() === 13);
  r.check(`${tag} rewrite chips, voice, speed and Listen are there`, await p.locator('#vCard [data-rw]').count() === 5 && await p.locator('#vCard [data-voice]').count() === 1 && await p.locator('#vCard [data-vspeed]').count() === 1 && await p.locator('#vCard [data-listen]').count() === 1);
  r.check(`${tag} no “Fit to” while the script fits`, !(await p.locator('#vCard [data-rw="fit"]').count()));

  // Selection toolbar
  r.check(`${tag} the selection toolbar is hidden until words are selected`, await p.locator('#vCard .sel-bar').isHidden());
  await select(p, 5, 8);   // “10:14 in the morning.”
  r.check(`${tag} selecting words shows Rewrite / Shorten / Emphasize / Add pause`, await p.locator('#vCard .sel-bar').isVisible() && (await p.locator('#vCard .sel-bar button').allTextContents()).join('|') === 'Rewrite|Shorten|Emphasize|Add pause');
  await p.click('#vCard [data-selop="emph"]');
  r.check(`${tag} Emphasize bolds the selected words and marks the scene Edited`, (await p.locator('#vCard .sc-script strong').allTextContents()).join(' ') === '10:14 in the morning' && await pill(p) === 'Edited');
  await select(p, 9, 9);
  await p.click('#vCard [data-selop="pause"]');
  r.check(`${tag} Add pause puts a 0.5s pause after the selection`, (await p.locator('#vCard .pz-l').textContent()).includes('0.5s') && (await script(p)).includes('Everything ⏸ 0.5s'));
  r.check(`${tag} the pause adds to the speaking time`, (await p.locator('#vCard .sc-time').textContent()).startsWith('5.5 sec spoken') && await p.locator('#vCard .sc-time.over').count() === 1);
  r.check(`${tag} a script over the scene length offers “Fit to 5.0 sec”`, (await p.locator('#vCard [data-rw="fit"]').textContent()) === 'Fit to 5.0 sec');
  await p.click('#vCard .pz-l');
  r.check(`${tag} clicking a pause makes it longer`, (await p.locator('#vCard .pz-l').textContent()).includes('1s'));
  await p.click('#vCard .pz-x');
  r.check(`${tag} a pause can be removed`, !(await p.locator('#vCard .pz').count()));
  await p.click('#vCard [data-undoedit]');
  r.check(`${tag} Undo puts the pause back`, await p.locator('#vCard .pz').count() === 1);

  // One-click rewrite with a preview
  await p.click('#vCard [data-rw="dramatic"]');
  await p.waitForSelector('#vCard [data-sgok]', { timeout: 9000 });
  const sg = await p.locator('#vCard .sc-sugg').innerText();
  r.check(`${tag} a rewrite shows a “Suggested” preview first`, sg.includes('Suggested · More dramatic') && await p.locator('#vCard .sg-t del').count() === 1 && await p.locator('#vCard .sg-t ins').count() === 1, sg);
  r.check(`${tag} the preview shows emphasis and pauses, not markup`, !/\*|\[pause/.test(sg), sg);
  if (ai === 'sample') r.check(`${tag} Claude writes the rewrite`, (await p.locator('#vCard .sg-t ins').textContent()).includes('Claude rewrite one'));
  else r.check(`${tag} the built-in rewrite keeps the pause whole`, (await p.locator('#vCard .sg-t ins').innerText()).includes('⏸ 1s'));
  await p.click('#vCard [data-sgagain]');
  await p.waitForSelector('#vCard [data-sgok]', { timeout: 9000 });
  if (ai === 'sample') r.check(`${tag} Try again asks for a different version`, (await p.locator('#vCard .sg-t ins').textContent()).includes('Claude rewrite again'));
  const before = await script(p);
  await p.click('#vCard [data-sgx]');
  r.check(`${tag} Discard keeps the script as it was`, !(await p.locator('#vCard .sc-sugg').count()) && (await script(p)) === before);
  await p.click('#vCard [data-rw="shorten"]');
  await p.waitForSelector('#vCard [data-sgok]', { timeout: 9000 });
  const neu = (await p.locator('#vCard .sg-t ins').innerText()).trim();
  await p.click('#vCard [data-sgok]');
  r.check(`${tag} Replace puts the new words in the script`, (await script(p)).includes(neu.replace(/[“”]/g, '').split(' ')[0]) && (await script(p)) !== before && !(await p.locator('#vCard .sc-sugg').count()));
  await p.click('#vCard [data-undoedit]');
  r.check(`${tag} Undo brings back the script before Replace`, (await script(p)) === before);

  // Rewrite part of the script from the selection
  await select(p, 11, 13);   // “is still fine.” (the pause chip is token 10)
  await p.click('#vCard [data-selop="rewrite"]');
  await p.waitForSelector('#vCard [data-sgok]', { timeout: 9000 });
  r.check(`${tag} Rewrite on a selection only rewrites those words`, (await p.locator('#vCard .sg-t del').innerText()).trim() === 'is still fine.”' && (await p.locator('#vCard .sg-t').innerText()).startsWith('“This is #vyond-development.'));
  await p.click('#vCard [data-sgx]');

  // Voice and speed
  await p.selectOption('#vCard [data-vspeed]', '0.8');
  r.check(`${tag} slower speed makes the speaking time longer`, (await p.locator('#vCard .sc-time').textContent()).startsWith('7.') || (await p.locator('#vCard .sc-time').textContent()).startsWith('6.'), await p.locator('#vCard .sc-time').textContent());
  await p.selectOption('#vCard [data-voice]', 'Warm');
  r.check(`${tag} voice and speed are kept on the scene`, (await p.locator('#vCard [data-voice]').inputValue()) === 'Warm' && (await p.locator('#vCard [data-vspeed]').inputValue()) === '0.8' && await pill(p) === 'Edited');

  // Listen
  await p.click('#vCard [data-listen]');
  r.check(`${tag} Listen turns into Stop while it plays`, (await p.getAttribute('#vCard [data-listen]', 'aria-pressed')) === 'true' && (await p.locator('#vCard [data-listen]').textContent()).includes('Stop'));
  await p.click('#vCard [data-listen]');
  r.check(`${tag} Stop ends it`, (await p.getAttribute('#vCard [data-listen]', 'aria-pressed')) === 'false');

  // Generate keeps the voice in the new version
  await p.click('#vCard [data-genscene]');
  r.check(`${tag} the script can’t be changed while the scene generates`, !(await p.locator('#vCard [data-rw]').count()) && await p.locator('#vCard [data-voice]').isDisabled());
  await p.waitForFunction(() => !document.querySelector('.vthumb.gen'), null, { timeout: 9000 });
  r.check(`${tag} Generate makes v2 with the new voice and pause`, await pill(p) === 'v2' && (await p.locator('#vCard [data-voice]').inputValue()) === 'Warm' && await p.locator('#vCard .pz').count() === 1 && await p.locator('#vCard .sc-script strong').count() === 4);
  r.check(`${tag} captions don’t show the markup`, !/\*|\[pause/.test(await p.locator('#vp .vp-cap').textContent()));

  // A scene being generated from chat can't be edited; other scenes still can
  await p.click('.vthumb[data-sc="3"]');
  r.check(`${tag} another scene has its own script and time`, (await script(p)).length > 10 && (await p.locator('#vCard [data-voice]').inputValue()) === 'Narrator');

  const text = await p.evaluate(() => document.querySelector('#project').innerText);
  r.check(`${tag} no undefined/null/template text`, !BAD.test(text), (text.match(BAD) || [])[0]);
  r.check(`${tag} no JS errors`, !errors.length, errors[0]);
  await p.close();
}
await browser.close();
r.done();
