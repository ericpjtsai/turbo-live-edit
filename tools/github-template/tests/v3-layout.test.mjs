// Version 3 layout (version-3.html): chat and script as cards on the surface, a top bar with the title,
// a chat button and the Project brief / Storyboard switcher, Generate video at the bottom of the script card,
// and one side card at a time on smaller screens.
//   FILE=version-3.html node tests/v3-layout.test.mjs     (skips on pages without the Version 3 layout)
import { openPage, launch, reporter } from './harness.mjs';

const r = reporter('Version 3 layout');
const file = process.env.FILE || 'index.html';
const browser = await launch();
const { page: p, errors } = await openPage(browser, { file, start: false });
if (!(await p.locator('.v3-bar').count())) {
  console.log('  SKIP  this page has no Version 3 layout (run with FILE=version-3.html)');
  await browser.close(); r.done(); process.exit(0);
}
const box = (sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return { x: b.x, y: b.y, w: b.width, h: b.height, vis: cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.5 }; }, sel);
const settle = () => p.waitForTimeout(650);   // the push transitions take 0.45s
const rowDone = (text, timeout = 45000) => p.waitForFunction((t) => [...document.querySelectorAll('.p-wrow .wr-t')].some(x => x.textContent === t), text, { timeout });

// Wide screen: both cards, no line next to the left menu
await p.setViewportSize({ width: 1440, height: 900 }); await settle();
r.check('no divider line next to the left menu', await p.evaluate(() => getComputedStyle(document.querySelector('.divider')).display === 'none'));
const chat = await box('.p-chat'), card = await box('#vCard'), rail = await box('.navbar');
r.check('the chat is a card with room next to the left menu', chat.vis && chat.w > 250 && chat.x - (rail.x + rail.w) >= 8 && await p.evaluate(() => getComputedStyle(document.querySelector('.p-chat')).borderRadius === '16px'), JSON.stringify(chat));
r.check('the script is a full-height card on the right', card.vis && card.y <= 10 && card.x + card.w >= 1430 - 1 && card.h > 850, JSON.stringify(card));
const vp = await box('#vp');
r.check('both cards are the same width', Math.abs(chat.w - card.w) <= 1, `${chat.w} / ${card.w}`);
const gapL = vp.x - (chat.x + chat.w), gapR = card.x - (vp.x + vp.w);
r.check('the player sits on the surface with the same room on both sides', gapL >= 31.5 && Math.abs(gapL - gapR) <= 1, `${Math.round(gapL)} / ${Math.round(gapR)}`);
r.check('…and takes all the width between the cards', vp.w >= card.x - (chat.x + chat.w) - 2 * 32 - 1, `${Math.round(vp.w)}px`);
r.check('the bar shows the title and the Storyboard switcher', (await p.locator('.v3-bar #pTitle').innerText()).includes('ABC Company') && (await p.locator('.v3-pill').innerText()).startsWith('Storyboard'));
r.check('the chat button is hidden on a wide screen', !(await box('.v3-chatbtn')).vis);
r.check('Generate video is hidden while the storyboard loads', await p.locator('[data-genvideo]').isHidden());
await rowDone('Live preview ready'); await p.waitForTimeout(500);
r.check('…and shows at the bottom of the script card once it can be used', await p.locator('#vCard > .p-tabact [data-genvideo]').isVisible() && Math.abs((await box('#vCard > .p-tabact')).y + (await box('#vCard > .p-tabact')).h - (card.y + card.h)) <= 2);
await p.click('#vCard [data-cardtab="music"]'); await p.waitForTimeout(200);
r.check('…also under the Music tab', await p.locator('[data-genvideo]').isVisible());
await p.click('#vCard [data-cardtab="script"]');

// Under the chat box: the AI disclaimer behind an info icon on the left, the credits pill on the right
const crb = await box('#crBtn'), info = await box('.v3-info'), composer = await box('.p-composer');
r.check('the AI disclaimer is an info icon under the chat box, on the left', info.vis && info.y >= composer.y + composer.h && info.x - chat.x < 32 && !(await p.locator('.p-disc').count()), JSON.stringify(info));
await p.hover('.v3-info'); await p.waitForTimeout(300);
r.check('…hovering it shows the disclaimer in a tooltip', (await box('.v3-info .tip')).vis && (await p.locator('.v3-info .tip').innerText()).trim() === 'AI can make mistakes, please check responses.');
await p.mouse.move(720, 450); await p.waitForTimeout(300);
r.check('…which hides again', !(await box('.v3-info .tip')).vis);
r.check('the credit pill sits on the right, level with the info icon', crb.vis && Math.abs(crb.y + crb.h / 2 - (info.y + info.h / 2)) <= 2 && chat.x + chat.w - (crb.x + crb.w) < 24 && chat.y + chat.h - (crb.y + crb.h) < 24, JSON.stringify(crb));
await p.click('#crBtn'); await p.waitForTimeout(250);
const pop = await box('#crPop');
r.check('…and its details open above it, inside the card', pop.vis && pop.y + pop.h <= crb.y && pop.x >= chat.x && pop.x + pop.w <= chat.x + chat.w, JSON.stringify(pop));
await p.keyboard.press('Escape');

// View switcher
await p.click('.v3-pill'); await p.waitForTimeout(250);
r.check('the switcher opens a menu with both views, Storyboard checked', await p.locator('.v3-menu').isVisible() && (await p.locator('.v3-mi').allInnerTexts()).map(s => s.replace(/\s+/g, ' ').trim()).join('|') === 'Project brief|Storyboard Draft' && (await p.locator('.v3-mi[aria-checked="true"]').innerText()).startsWith('Storyboard'));
await p.keyboard.press('Escape');
r.check('Esc closes it', await p.locator('.v3-menu').isHidden());
await p.click('.v3-pill'); await p.click('.v3-mi[data-v3tab="0"]'); await settle();
r.check('choosing Project brief shows the brief and hides the script card', await p.locator('#paneBrief').isVisible() && await p.locator('#vCard').isHidden() && (await p.locator('.v3-pill').innerText()).startsWith('Project brief'));
r.check('…and the brief uses the space of the script card', (await box('#paneBrief')).x + (await box('#paneBrief')).w > 1300);
await p.locator('.v3-pill').focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(150);
r.check('ArrowDown on the switcher opens the menu and focuses an item', await p.locator('.v3-menu').isVisible() && await p.evaluate(() => document.activeElement.classList.contains('v3-mi')));
await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await settle();
r.check('…and the keyboard can switch back to Storyboard', await p.locator('#paneVideo').isVisible() && (await p.locator('.v3-pill').innerText()).startsWith('Storyboard'));

// Smaller screen: the chat folds away behind a button next to the title
await p.setViewportSize({ width: 1100, height: 800 }); await settle();
const title = await box('.v3-bar #pTitle'), btn = await box('.v3-chatbtn');
r.check('smaller screen: the chat folds away', (await box('.p-chat')).w <= 2);
r.check('…and a chat button shows right of the title', btn.vis && btn.x >= title.x + title.w - 1 && btn.x - (title.x + title.w) < 16);
r.check('…the script card stays', (await box('#vCard')).vis);
await p.click('.v3-chatbtn'); await p.waitForTimeout(200);
const mid = (await box('.p-chat')).w;
await settle();
r.check('the chat button brings the chat back with a transition', mid > 2 && mid < 250 && (await box('.p-chat')).w > 250, `${Math.round(mid)}px mid-way`);
r.check('…and pushes the script card out', !(await box('#vCard')).vis && (await box('#vp')).w > 600);
r.check('…a Script button takes its place', await p.locator('.v3-scriptbtn').isVisible() && (await p.getAttribute('.v3-chatbtn', 'aria-expanded')) === 'true');
await p.click('.v3-scriptbtn'); await settle();
r.check('Script brings the script card back and folds the chat', (await box('#vCard')).vis && (await box('.p-chat')).w <= 2 && await p.locator('.v3-scriptbtn').isHidden());

// Things that need the chat open it
await p.locator('#vCard .v10-row[data-sc="3"]').hover(); await p.click('#vCard .v10-row[data-sc="3"] [data-editscene]'); await settle();
r.check('Edit scene opens the chat with the cursor in the edit box', (await box('.p-chat')).w > 250 && await p.evaluate(() => document.activeElement.id === 'pInput') && await p.locator('#pDraft').isVisible());
await p.keyboard.press('Escape'); await p.click('.v3-scriptbtn'); await settle();
await p.click('#vCard [data-cardtab="music"]'); await p.click('#vMusic [data-musicedit]'); await settle();
r.check('the music pencil opens the chat too', (await box('.p-chat')).w > 250 && (await p.inputValue('#pInput')) === 'Change the background music to ');
await p.fill('#pInput', ''); await p.click('.v3-scriptbtn'); await settle(); await p.click('#vCard [data-cardtab="script"]');
r.check('no dot on the chat button at first', await p.locator('.v3-dot').isHidden());
await p.click('[data-genvideo]'); await p.waitForTimeout(400);
r.check('a new chat message while the chat is folded puts a dot on the button', await p.locator('.v3-dot').isVisible());
r.check('Generate video disappears while it cannot be used', await p.locator('[data-genvideo]').isHidden());
await p.click('.v3-chatbtn'); await settle();
r.check('opening the chat clears the dot', await p.locator('.v3-dot').isHidden());
await rowDone('Video ready', 20000);
await p.click('.v3-chatbtn'); await settle();

// Project brief on a smaller screen: there is no script card, so the chat shows
await p.click('.v3-pill'); await p.click('.v3-mi[data-v3tab="0"]'); await settle();
r.check('Project brief on a smaller screen shows the chat, without the chat button', (await box('.p-chat')).w > 250 && !(await box('.v3-chatbtn')).vis);
await p.click('.v3-pill'); await p.click('.v3-mi[data-v3tab="1"]'); await settle();

// Phone-sized: the chat opens as a sheet over the page
await p.setViewportSize({ width: 820, height: 900 }); await settle();
r.check('phone-sized: the chat is hidden behind the chat button', !(await box('.p-chat')).vis && (await box('.v3-chatbtn')).vis);
await p.click('.v3-chatbtn'); await settle();
const sheet = await box('.p-chat');
r.check('the chat button opens it as a sheet with a scrim', sheet.vis && sheet.x <= 8 && sheet.w > 300 && await p.locator('.v3-scrim').isVisible());
await p.mouse.click(800, 450); await settle();
r.check('clicking the scrim closes it', !(await box('.p-chat')).vis && await p.locator('.v3-scrim').isHidden());

// Back to wide: everything shows again
await p.setViewportSize({ width: 1440, height: 900 }); await settle();
r.check('back on a wide screen both cards show', (await box('.p-chat')).w > 250 && (await box('#vCard')).vis && !(await box('.v3-chatbtn')).vis);

// Both side cards: every piece sits 16px from the card's left and right edges
const insets = await p.evaluate(() => {
  const out = {};
  const ins = (card, sel) => { const c = document.querySelector(card), e = [...c.querySelectorAll(sel)].find(x => x.getBoundingClientRect().width); if (!e) return null;
    const cr = c.getBoundingClientRect(), cs = getComputedStyle(c), r = e.getBoundingClientRect();
    return [Math.round(r.left - cr.left - parseFloat(cs.borderLeftWidth)), Math.round(cr.right - parseFloat(cs.borderRightWidth) - r.right)]; };
  for (const s of ['.p-bubble', '.p-bot p', '.p-wrow', '.p-composer', '.v3-chatfoot']) out['chat ' + s] = ins('.p-chat', s);
  for (const s of ['.v10-script-head', '.v10-row', '.p-tabact .btn-sm']) out['script ' + s] = ins('#vCard', s);
  out['script .v10-script-head'] = (() => { const h = document.querySelector('#vCard .v10-script-head'), c = getComputedStyle(h); return [parseFloat(c.paddingLeft), parseFloat(c.paddingRight)]; })();
  return out;
});
const off = Object.entries(insets).filter(([, v]) => v && (v[0] !== 16 || v[1] !== 16));
r.check('chat and script pieces are inset 16px on both sides', !off.length, JSON.stringify(off));
const ph = await p.evaluate(() => { const t = document.getElementById('pInput'); return t.value ? 'typed' : t.getBoundingClientRect().height; });
r.check('the empty chat box shows its whole placeholder (two lines when it is long)', ph === 40 || ph === 20, String(ph));
r.check('no JS errors', !errors.length, errors[0]);
await browser.close();
r.done();
