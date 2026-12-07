// Mobile type: on phones the Turbo type tokens map to the iPhone text styles (docs/STYLE.md, "Mobile type");
// desktop keeps the Turbo sizes. Also checks that the larger text still fits on a phone.
//   node tests/mobile-type.test.mjs          (FILE=script-right.html / version-3.html for the other versions)
import { launch, openPage, reporter } from './harness.mjs';

const file = process.env.FILE || 'index.html';
const r = reporter('Mobile type');
const browser = await launch();
const PHONE = { width: 390, height: 844 };

// font-size/line-height of the first match, e.g. '16px/24px'
const type = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return 'missing'; const c = getComputedStyle(e); return `${c.fontSize}/${c.lineHeight}`; }, sel);
const ready = (p) => p.waitForFunction(() => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === 'Live preview ready'), null, { timeout: 60000 });
// elements that run past the right edge (outside anything that scrolls or clips sideways)
const tooWide = (p) => p.evaluate(() => {
  const W = innerWidth, out = [];
  const inScroller = (el) => { for (let q = el.parentElement; q; q = q.parentElement) { const c = getComputedStyle(q); if (/(auto|scroll|hidden|clip)/.test(c.overflowX) && q.scrollWidth > q.clientWidth + 1) return true; } return false; };
  for (const el of document.querySelectorAll('body *')) {
    const b = el.getBoundingClientRect(), c = getComputedStyle(el);
    if (!b.width || c.visibility === 'hidden' || c.position === 'fixed') continue;
    if (b.right > W + 1 && !inScroller(el)) out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`);
  }
  return [...new Set(out)];
});
// text fields that are visible and smaller than 16px (iOS zooms the page in when one of them gets focus)
const smallFields = (p) => p.evaluate(() => [...document.querySelectorAll('textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), [contenteditable="true"]')]
  .filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.className || e.tagName));

// ── Desktop keeps the Turbo sizes ──
{
  const { page: p, errors } = await openPage(browser, { file, start: false });
  await ready(p); await p.waitForTimeout(300);
  r.check('Desktop: the script is 14/22.4', await type(p, '#vCard .v10-text p') === '14px/22.4px', await type(p, '#vCard .v10-text p'));
  r.check('Desktop: chat messages are 14/20', await type(p, '.p-bot p') === '14px/20px' && await type(p, '.p-bubble') === '14px/20px');
  r.check('Desktop: the chat box is 14/20', await type(p, '#pInput') === '14px/20px');
  r.check('Desktop: the credit pill is 11/17.6', await type(p, '.cr-btn') === '11px/17.6px');
  await p.setViewportSize({ width: 800, height: 900 }); await p.waitForTimeout(200);
  r.check('A narrow desktop window (mouse) keeps the desktop sizes', await type(p, '#vCard .v10-text p') === '14px/22.4px');
  await p.setViewportSize({ width: 600, height: 900 }); await p.waitForTimeout(200);
  r.check('Below 640px wide a desktop window uses the phone sizes', await type(p, '#vCard .v10-text p') === '16px/24px');
  r.check('No JS errors (desktop)', !errors.length, errors[0]);
  await p.close();
}

// ── Phone: start page and questions ──
{
  const { page: p, errors } = await openPage(browser, { file, mobile: true, viewport: PHONE });
  r.check('Phone: the start headline is 28/34 (Title 1)', await type(p, '.headline') === '28px/34px', await type(p, '.headline'));
  r.check('Phone: the prompt box is 16px', (await type(p, '#prompt')).startsWith('16px'), await type(p, '#prompt'));
  r.check('Phone: nothing runs off the start page', !(await tooWide(p)).length, (await tooWide(p)).join(', '));
  await p.fill('#prompt', 'Create a product launch video for Vyond Turbo'); await p.click('#sendBtn'); await p.waitForTimeout(700);
  r.check('Phone: the question title is 20/28', await type(p, '.home-q .q-title') === '20px/28px', await type(p, '.home-q .q-title'));
  let g = 0;
  while (!(await p.locator('.home-q .preset.tpl').count()) && g++ < 10) { await p.click('.home-q [data-skip]'); await p.waitForTimeout(350); }
  const oneLine = () => p.locator('.home-q .card-foot button').evaluateAll(bs => bs.filter(b => b.offsetParent).map(b => [b.textContent.trim(), Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h > 40));
  r.check('Phone: the preset step buttons (Back, Show all, Skip) stay on one line', !(await oneLine()).length, JSON.stringify(await oneLine()));
  await p.locator('.home-q .preset.tpl >> nth=0').click(); await p.waitForTimeout(400);
  const go = p.locator('.home-q .preset.tpl >> nth=0').locator('[data-go]');
  if (await go.count() && await go.isVisible()) await go.click();
  await p.waitForTimeout(500);
  r.check('Phone: "Next: Shape my story" stays on one line', !(await oneLine()).length, JSON.stringify(await oneLine()));
  r.check('Phone: nothing runs off the video brief', !(await tooWide(p)).length, (await tooWide(p)).join(', '));
  await p.click('.home-q [data-create]'); await p.waitForTimeout(1800);
  const chip = await p.evaluate(() => { const c = [...document.querySelectorAll('.p-chip')].find(c => c.offsetParent && c.querySelector('*') && c.scrollHeight > 0); if (!c) return null; const a = c.getBoundingClientRect(), t = [...c.querySelectorAll('*')].pop().getBoundingClientRect(); return { inside: t.bottom <= a.bottom + 1 && t.right <= a.right + 1, fits: c.scrollHeight <= c.clientHeight + 2 }; });
  r.check('Phone: a long suggestion chip wraps and keeps its "Suggested" tag inside', !chip || (chip.inside && chip.fits), JSON.stringify(chip));
  r.check('No JS errors (phone, questions)', !errors.length, errors[0]);
  await p.context().close();
}

// ── Phone: the storyboard ──
{
  const { page: p, errors } = await openPage(browser, { file, start: false, mobile: true, viewport: PHONE });
  await ready(p); await p.waitForTimeout(300);
  r.check('Phone: the script is 16/24 (reading text)', await type(p, '#vCard .v10-text p') === '16px/24px', await type(p, '#vCard .v10-text p'));
  r.check('Phone: chat messages are 16/24', await type(p, '.p-bot p') === '16px/24px' && await type(p, '.p-bubble') === '16px/24px', `${await type(p, '.p-bot p')} ${await type(p, '.p-bubble')}`);
  r.check('Phone: buttons are 15/20 (Subheadline)', await type(p, '[data-genvideo]') === '15px/20px', await type(p, '[data-genvideo]'));
  r.check('Phone: scene numbers and times are 13/18 (Footnote)', await type(p, '#vCard .v10-time') === '13px/18px', await type(p, '#vCard .v10-time'));
  r.check('Phone: the credit pill is 12/18 (Caption 1)', await type(p, '.cr-btn') === '12px/18px', await type(p, '.cr-btn'));
  r.check('Phone: the chat box is 16px, so iOS does not zoom in on focus', (await type(p, '#pInput')).startsWith('16px'), await type(p, '#pInput'));
  if (await p.locator('.p-tabs > .p-tabact').count()) {
    const tabs = await p.evaluate(() => { const act = document.querySelector('.p-tabs > .p-tabact').getBoundingClientRect(), bar = document.querySelector('.p-tabs').getBoundingClientRect(), t = [...document.querySelectorAll('.p-tabs > .p-tab')].map(x => x.getBoundingClientRect()); return { full: Math.abs(act.width - (bar.width - 32)) < 2, above: t.every(x => x.top >= act.bottom), oneRow: t.every(x => Math.abs(x.top - t[0].top) < 1 && x.height <= 40) }; });
    r.check('Phone: Generate video gets a full-width row above the tabs, and the tabs fit on one line', tabs.full && tabs.above && tabs.oneRow, JSON.stringify(tabs));
  }
  const ph = await p.evaluate(() => { const t = document.getElementById('pInput'), c = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(t); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return [Math.ceil(c.measureText(t.placeholder).width), t.clientWidth]; });
  r.check('Phone: the chat box placeholder fits on one line', ph[0] <= ph[1], ph.join(' > '));
  r.check('Phone: nothing runs off the storyboard', !(await tooWide(p)).length, (await tooWide(p)).join(', '));
  r.check('Phone: every visible text field is at least 16px', !(await smallFields(p)).length, (await smallFields(p)).join(', '));
  r.check('No JS errors (phone, storyboard)', !errors.length, errors[0]);
  await p.context().close();
}

// ── A touch screen in the stacked layout (up to 900px) uses the phone sizes ──
{
  const { page: p } = await openPage(browser, { file, start: false, mobile: true, viewport: { width: 820, height: 1180 } });
  await ready(p); await p.waitForTimeout(300);
  r.check('Tablet (touch, 820 wide): the script is 16/24', await type(p, '#vCard .v10-text p') === '16px/24px', await type(p, '#vCard .v10-text p'));
  await p.context().close();
}

r.done();
await browser.close();
