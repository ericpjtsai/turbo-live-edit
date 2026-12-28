/* Shared helpers, loaded first */
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const two = (n) => String(n).padStart(2, '0');
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const icon = (k) => ICON[k].replace('<svg', '<svg aria-hidden="true"');
const typing = (el) => !!el?.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastTimer;
const toast = (msg) => {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), Math.max(4000, msg.length * 70));
};

// ── morph(el, html): make el's children match html, keeping the elements already there (README.md, "Rendering").
//    An element is kept when its tag, its id or data-k, and its first class match. ──
const keyOf = (n) => n.nodeType !== 1 ? `#${n.nodeType}` : `${n.tagName}#${n.id || n.dataset.k || (n.getAttribute('class') || '').split(' ')[0]}`;
const morphKids = (a, b) => {
  let cur = a.firstChild;
  for (const nb of [...b.childNodes]) {
    const k = keyOf(nb);
    let m = cur; while (m && keyOf(m) !== k) m = m.nextSibling;
    if (!m) { a.insertBefore(nb, cur); continue; }
    while (cur !== m) { const nx = cur.nextSibling; cur.remove(); cur = nx; }
    morphNode(m, nb); cur = m.nextSibling;
  }
  while (cur) { const nx = cur.nextSibling; cur.remove(); cur = nx; }
};
const morphNode = (a, b) => {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.tagName === 'INPUT' && a !== document.activeElement && a.value !== b.value) a.value = b.value;
  morphKids(a, b);
};
const morph = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; morphKids(el, t.content); syncLoops(); };
// Loading loops run on one clock, so a loader added later moves in step with the others
const LOOPS = new Set(['shimmer', 'aurora-warm', 'aurora-cool', 'aurora-soft']);
const syncLoops = () => { for (const a of document.getAnimations()) if (LOOPS.has(a.animationName) && a.startTime !== 0) a.startTime = 0; };
// Plays a class's CSS animation again (a pane's fade)
const replay = (el, cls) => { if (!el || el.hidden) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
