/* Around the player: what the video can do now, and what the workspace shows about it. Rules: docs/VIDEO-ACTIONS.md
   · Generate video, Download and Export, at the top of the script
   · the last generated video (v.made), which decides when Generate video is on and which scenes say "Edited"
   · the note on the player: lip-sync before the first video, "Edited" after it
   · still frames before the first video (‹ 1 / 15 ›), the video / storyboard view switch, and the handle between the video and the script */
const VV_DL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M21.75 21.75C21.75 22.1642 21.4142 22.5 21 22.5L3 22.5C2.58579 22.5 2.25 22.1642 2.25 21.75C2.25 21.3358 2.58579 21 3 21L21 21C21.4142 21 21.75 21.3358 21.75 21.75ZM12.5426 18.2637C12.2645 18.4954 11.8605 18.4954 11.5824 18.2637L6.70736 14.2012C6.38916 13.936 6.34616 13.4631 6.61133 13.1449C6.87651 12.8267 7.34943 12.7837 7.66764 13.0488L11.3125 16.0862L11.3125 2.25C11.3125 1.83579 11.6483 1.5 12.0625 1.5C12.4767 1.5 12.8125 1.83579 12.8125 2.25L12.8125 16.0862L16.4574 13.0488C16.7756 12.7837 17.2485 12.8267 17.5137 13.1449C17.7788 13.4631 17.7358 13.936 17.4176 14.2012L12.5426 18.2637Z"/></svg>';
const VV_EXP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.5498 13.633C7.5498 13.2188 7.88559 12.883 8.2998 12.883H13.8839L12.4595 11.4644C12.166 11.1721 12.1651 10.6972 12.4574 10.4038C12.7497 10.1103 13.2245 10.1093 13.518 10.4016L16.2291 13.1016C16.3704 13.2423 16.4498 13.4336 16.4498 13.633C16.4498 13.8324 16.3704 14.0237 16.2291 14.1644L13.518 16.8644C13.2245 17.1567 12.7497 17.1557 12.4574 16.8623C12.1651 16.5688 12.166 16.0939 12.4595 15.8016L13.8839 14.383H8.2998C7.88559 14.383 7.5498 14.0472 7.5498 13.633Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4 4.25C3.58579 4.25 3.25 4.58579 3.25 5V19C3.25 19.4142 3.58579 19.75 4 19.75H20C20.4142 19.75 20.75 19.4142 20.75 19V7.83333C20.75 7.41912 20.4142 7.08333 20 7.08333H11.8502C11.1 7.08333 10.3992 6.7095 9.98144 6.08648L8.97275 4.58229C8.83348 4.37461 8.59988 4.25 8.34984 4.25H4ZM1.75 5C1.75 3.75736 2.75736 2.75 4 2.75H8.34984C9.09997 2.75 9.80077 3.12384 10.2186 3.74686L11.2273 5.25105C11.3665 5.45872 11.6001 5.58333 11.8502 5.58333H20C21.2426 5.58333 22.25 6.59069 22.25 7.83333V19C22.25 20.2426 21.2426 21.25 20 21.25H4C2.75736 21.25 1.75 20.2426 1.75 19V5Z"/></svg>';   // Transferred File, from the design: Export to Vyond Studio
const VV_GRID = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.75 15C12.75 13.7574 13.7574 12.75 15 12.75H20.25C21.4926 12.75 22.5 13.7574 22.5 15V20.25C22.5 21.4926 21.4926 22.5 20.25 22.5H15C13.7574 22.5 12.75 21.4926 12.75 20.25V15ZM15 14.25C14.5858 14.25 14.25 14.5858 14.25 15V20.25C14.25 20.6642 14.5858 21 15 21H20.25C20.6642 21 21 20.6642 21 20.25V15C21 14.5858 20.6642 14.25 20.25 14.25H15Z"/><path fill-rule="evenodd" d="M1.5 3.75C1.5 2.50736 2.50736 1.5 3.75 1.5H9C10.2426 1.5 11.25 2.50736 11.25 3.75V9C11.25 10.2426 10.2426 11.25 9 11.25H3.75C2.50736 11.25 1.5 10.2426 1.5 9V3.75ZM3.75 3C3.33579 3 3 3.33579 3 3.75V9C3 9.41421 3.33579 9.75 3.75 9.75H9C9.41421 9.75 9.75 9.41421 9.75 9V3.75C9.75 3.33579 9.41421 3 9 3H3.75Z"/><path fill-rule="evenodd" d="M1.5 15C1.5 13.7574 2.50736 12.75 3.75 12.75H9C10.2426 12.75 11.25 13.7574 11.25 15V20.25C11.25 21.4926 10.2426 22.5 9 22.5H3.75C2.50736 22.5 1.5 21.4926 1.5 20.25V15ZM3.75 14.25C3.33579 14.25 3 14.5858 3 15V20.25C3 20.6642 3.33579 21 3.75 21H9C9.41421 21 9.75 20.6642 9.75 20.25V15C9.75 14.5858 9.41421 14.25 9 14.25H3.75Z"/><path fill-rule="evenodd" d="M12.75 3.75C12.75 2.50736 13.7574 1.5 15 1.5H20.25C21.4926 1.5 22.5 2.50736 22.5 3.75V9C22.5 10.2426 21.4926 11.25 20.25 11.25H15C13.7574 11.25 12.75 10.2426 12.75 9V3.75ZM15 3C14.5858 3 14.25 3.33579 14.25 3.75V9C14.25 9.41421 14.5858 9.75 15 9.75H20.25C20.6642 9.75 21 9.41421 21 9V3.75C21 3.33579 20.6642 3 20.25 3H15Z"/></svg>';
const VV_PLAYSQ = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M6.3 17.95C5.66487 17.95 5.15 18.4649 5.15 19.1C5.15 19.7351 5.66487 20.25 6.3 20.25C6.93513 20.25 7.45 19.7351 7.45 19.1C7.45 18.4649 6.93513 17.95 6.3 17.95ZM3.75763 18.35C4.08111 17.2517 5.09693 16.45 6.3 16.45C7.50307 16.45 8.51889 17.2517 8.84237 18.35L21.5 18.35C21.9142 18.35 22.25 18.6858 22.25 19.1C22.25 19.5142 21.9142 19.85 21.5 19.85L8.84237 19.85C8.51889 20.9483 7.50307 21.75 6.3 21.75C5.09693 21.75 4.08111 20.9483 3.75763 19.85H2.5C2.08579 19.85 1.75 19.5142 1.75 19.1C1.75 18.6858 2.08579 18.35 2.5 18.35H3.75763Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M2.75005 4.5C2.75005 3.25736 3.75741 2.25 5.00005 2.25H19C20.2427 2.25 21.25 3.25736 21.25 4.5V13C21.25 14.2426 20.2427 15.25 19 15.25H5.00005C3.75741 15.25 2.75005 14.2426 2.75005 13V4.5ZM5.00005 3.75C4.58584 3.75 4.25005 4.08579 4.25005 4.5V13C4.25005 13.4142 4.58584 13.75 5.00005 13.75H19C19.4143 13.75 19.75 13.4142 19.75 13V4.5C19.75 4.08579 19.4143 3.75 19 3.75H5.00005Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M10.1187 5.85419C10.3472 5.71928 10.6299 5.71512 10.8622 5.84325L14.8622 8.04913C15.0995 8.17998 15.2478 8.42864 15.25 8.6996C15.2523 8.97056 15.1082 9.22167 14.8732 9.35648L10.8732 11.6506C10.6411 11.7837 10.3556 11.7831 10.1241 11.649C9.89259 11.5149 9.75005 11.2676 9.75005 11V6.5C9.75005 6.23468 9.89023 5.9891 10.1187 5.85419ZM11.25 7.77009V9.70526L12.9702 8.7187L11.25 7.77009Z"/></svg>';   // Icon Library: Video Playback

// ── The last generated video: each scene's take as it was when the video was generated ──
const takeKey = (sc) => JSON.stringify(sc.take);
const madeRecord = (v) => { v.made = v.scenes.map(takeKey); };   // after Generate video
// Scenes changed since the video was generated (before the first video: scenes edited since the preview)
const vidEdited = (v) => v.scenes.map((sc, i) => (v.made ? takeKey(sc) !== v.made[i] : sc.edits > 0) ? i : -1).filter(i => i >= 0);
// The video on screen is the generated one: nothing changed since
const vidReady = (v) => !!v.made && !v.finalizing && !vidEdited(v).length;
// Before the first video the player shows still frames, one scene at a time
const vidSlides = (v) => !!v && !v.made && !v.finalizing;

// ── The note on the player: what the scene on screen is missing, or that it changed since the video ──
const vidNote = (v, i) => {
  if (!v.made) return /lip-sync not generated$/i.test(pendingSceneLabel(v, v.scenes[i])) ? { k: 'lip', t: 'Lip-sync will be added after generating video.' } : '';   // only scenes with a presenter
  if (vidEdited(v).includes(i)) { if (v._noteK !== 'ed') { v._noteK = 'ed'; v.noticeOff = false; } return { k: 'ed', t: 'Your changes will appear when you generate the video.' }; }
  v._noteK = '';
  return '';
};
// Each scene writes its own (hidden) note; one copy sits beside the player, above the scene layers and the loading cover,
// so it never fades or blinks with them while the player redraws. It's rebuilt only when the note itself changes.
const noteNode = { el: null, ro: null };
const notePos = () => {
  const m = noteNode.el, vp = document.getElementById('vp'); if (!m || !vp || m.parentNode !== vp.parentNode) return;
  const t = vp.offsetTop + 16 + 'px', l = vp.offsetLeft + 16 + 'px', mw = Math.max(30, vp.offsetWidth - 24 - 96) + 'px';   // top left; leaves room for Edit scene on the right
  if (m.style.top !== t) m.style.top = t; if (m.style.left !== l) m.style.left = l; m.style.right = 'auto';
  if (m.style.getPropertyValue('--vv-note-max') !== mw) m.style.setProperty('--vv-note-max', mw);
};
const noteSync = () => {
  const vp = document.getElementById('vp'); if (!vp?.parentNode) return;
  const onL = vp.querySelector('.vp-l.on'), src = onL ? onL.querySelector('.vv-prev') : vp.querySelector('.vp-l .vv-prev');
  let m = noteNode.el;
  if (!src) { if (m?.isConnected && !m._rm) m._rm = setTimeout(() => { m._rm = 0; const on = document.querySelector('#vp .vp-l.on'); if (!(on ? on.querySelector('.vv-prev') : document.querySelector('#vp .vp-l .vv-prev'))) m.remove(); }, 400); return; }   // the scenes redraw for a moment without a note: keep it
  if (m?._rm) { clearTimeout(m._rm); m._rm = 0; }
  if (!m) m = noteNode.el = document.createElement('span');
  if (m.parentNode !== vp.parentNode) vp.parentNode.appendChild(m);
  const c = src.className + ' vv-prev-out'; if (m.className !== c) m.className = c;
  const h = src.innerHTML.replace(/ tabindex="-?\d+"/g, ''); if (m._h !== h) { m.innerHTML = src.innerHTML; m._h = h; }
  notePos();
  if (noteNode.ro?.el !== vp) { noteNode.ro?.disconnect(); noteNode.ro = new ResizeObserver(notePos); noteNode.ro.el = vp; noteNode.ro.observe(vp); noteNode.ro.observe(vp.parentNode); }
};
new MutationObserver(noteSync).observe(paneVideo, { childList: true, subtree: true });
// Its × folds it to the info icon; the icon opens it again. A press on it doesn't play or pause the video.
document.addEventListener('click', (e) => {
  const v = V(), t = e.target; if (!v || !t.closest?.('.vv-prev')) return;
  e.stopPropagation();
  const nx = t.closest('[data-closenotice]'), ni = t.closest('[data-opennotice]'); if (!nx && !(ni && v.noticeOff)) return;
  v.noticeOff = !!nx;
  document.querySelectorAll('.vv-note').forEach(n => { n.classList.toggle('off', v.noticeOff); n.querySelector('.ni').tabIndex = v.noticeOff ? 0 : -1; n.querySelector('.nx').tabIndex = v.noticeOff ? -1 : 0; });
  (v.noticeOff ? document.querySelector('.vv-prev-out .ni') : document.querySelector('.vv-prev-out .nx'))?.focus();
}, true);

// ── Generate video: one button, kept across redraws of the script panel (src/script-panel.js puts it back) ──
const genBtn = Object.assign(document.createElement('button'), { type: 'button', id: 'vsHGen', className: 'btn-sm vv-gen vs-hgen' });
const genSync = (v, count) => {
  const head = document.querySelector('#vCard .v10-script-head'), ex = head?.querySelector('.vs-exp');
  if (!head) genBtn.remove(); else if (genBtn.parentNode !== head || genBtn.nextElementSibling !== ex) head.insertBefore(genBtn, ex);
  // On when there is something to generate: no video yet, or scenes edited since the video
  const busy = !!v.finalizing, ready = count === v.scenes.length;
  const why = busy ? 'Generating the video. You can make another after it finishes.'
    : !ready ? `Drafting scenes (${count} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.`
    : v.made && !vidEdited(v).length ? 'This video is generated. You can generate again after you edit a scene.' : '';
  const label = busy ? 'Generating…' : 'Generate video';
  if (genBtn.textContent !== label) genBtn.textContent = label;
  genBtn.disabled = !!why; if (why) { genBtn.dataset.tip = why; genBtn.setAttribute('aria-description', why); } else { delete genBtn.dataset.tip; genBtn.removeAttribute('aria-description'); }
};
genBtn.addEventListener('click', () => { const v = V(); if (!v || v.finalizing) return; v.view = null; showTab('video'); generateVideo(); });

// ── Download and Export to Vyond Studio: two icon buttons right of Generate video, on once a video exists ──
// (after edits they still work, on the last generated video)
const vidActsHTML = (v) => {
  const has = !!v.made && !v.finalizing, why = (what) => has ? '' : v.finalizing ? 'The video is still generating' : `Generate the video to enable ${what}`;
  const dlWhy = why('download'), exWhy = why('export');
  return `<div class="vv-dl vs-exp vs-two"><button type="button" class="vv-act" data-vsdl aria-label="Download" data-tip="${esc(dlWhy || 'Download')}" ${dlWhy ? 'aria-disabled="true"' : ''}>${VV_DL}</button>`
    + `<button type="button" class="vv-act" data-vsexp aria-label="Export to Vyond Studio" data-tip="${esc(exWhy || 'Export to Vyond Studio')}" ${exWhy ? 'aria-disabled="true"' : ''}>${VV_EXP}</button></div>`;
};
document.addEventListener('click', (e) => {
  const it = e.target.closest?.('#vCard .vs-exp [data-vsdl], #vCard .vs-exp [data-vsexp]'); if (!it) return;
  e.stopPropagation(); e.preventDefault(); if (!V()) return;
  if (it.getAttribute('aria-disabled') === 'true') { toast(it.dataset.tip); return; }
  if (it.hasAttribute('data-vsdl')) downloadVideo(); else exportVideo();
}, true);

// ── Still frames before the first video: ‹ 1 / 15 › instead of play; a press on the picture does nothing ──
const vidNav = (v) => {
  const n = v.scenes.length, i = Math.max(0, Math.min(n - 1, v.sel || 0));
  const ch = (d) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<div class="vs-nav" role="group" aria-label="Scenes"><button type="button" class="vp-btn sm" data-vsstep="-1" aria-label="Previous scene" title="Previous scene" ${i ? '' : 'disabled'}>${ch('M10 3.5L5.5 8l4.5 4.5')}</button>`
    + `<span class="vs-count" aria-live="polite">${i + 1} / ${n}</span>`
    + `<button type="button" class="vp-btn sm" data-vsstep="1" aria-label="Next scene" title="Next scene" ${i < n - 1 ? '' : 'disabled'}>${ch('M6 3.5L10.5 8 6 12.5')}</button></div>`;
};
document.addEventListener('click', (e) => {
  const t = e.target, v = V(); if (!v || !vidSlides(v) || !t.closest?.('#vp') || t.closest('.vp-bar, .vp-editbtn, .vp-segs, .vp-cover')) return;
  e.stopPropagation();
}, true);
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('#vp [data-vsstep]'); if (!b) return;
  e.stopPropagation(); e.preventDefault(); const v = V(); if (!v || b.disabled) return;
  const i = Math.max(0, Math.min(v.scenes.length - 1, (v.sel || 0) + +b.dataset.vsstep));
  setPlaying(false); selectScene(i, { still: true }); renderPlayer();
  document.querySelector(`#vp [data-vsstep="${b.dataset.vsstep}"]`)?.focus();
}, true);

// ── Video view / storyboard view: a segmented control right of the Preview tab ──
const viewSwitchHTML = (v) => {
  const board = v.view === 'board';
  const seg = (k, on, label, ic) => `<button type="button" class="vv-act vv-seg-b${on ? ' on' : ''}" data-sbtoggle data-sbview="${k}" aria-pressed="${on}" aria-label="${label}" data-tip="${label}">${ic}</button>`;
  return `<span class="vv-seg" role="group" aria-label="View">${seg('video', !board, 'Video view', VV_PLAYSQ)}${seg('board', board, 'Storyboard view', VV_GRID)}</span>`;
};
// A short fade and lift as new content comes in: switching between video and storyboard view
const fadeIn = (el) => { if (!el || el.hidden) return; el.classList.remove('vv-fade'); void el.offsetWidth; el.classList.add('vv-fade'); };

// ── The handle between the video and the script: when the video area is narrow, the script sits below the video;
//    drag the handle (or use the arrow keys) to give either more room ──
const splitPlace = () => {
  if (!S?.video || S.demoBrief) return;
  const vc = document.getElementById('vCard'), vpEl = document.getElementById('vp');
  const stacked = vc && vpEl && !paneVideo.hidden && matchMedia('(min-width:901px)').matches && (pScroll.clientWidth || 9999) <= 960;
  let sp = paneVideo.querySelector(':scope > .vv-split');
  if (stacked) { if (!sp) { sp = document.createElement('div'); sp.className = 'vv-split'; sp.tabIndex = 0; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'horizontal'); sp.setAttribute('aria-label', 'Resize video and script'); sp.title = 'Drag to resize'; sp.innerHTML = '<span class="vv-grip" aria-hidden="true"></span>'; } if (sp.nextElementSibling !== vc) vc.before(sp); }
  else if (sp) sp.remove();
  if (stacked && !paneVideo._vvUser) { splitSet(1e4); const ls = vc.querySelector('.v10-script-list'), lh = ls ? ls.getBoundingClientRect().height : 999; if (lh < 200) splitSet(vpEl.getBoundingClientRect().height - (200 - lh)); }   // as large as it can be while about two scenes of the script still show
};
const splitSet = (h) => { const pw = paneVideo.clientWidth, ph = pScroll.clientHeight || innerHeight;
  h = Math.max(180, Math.min(pw * 9 / 16, ph - 280, h));   /* 180px minimum (320px wide): the picture and its controls stay readable */ paneVideo.style.setProperty('--vv-ph', Math.round(h) + 'px'); };
const splitCardObs = new MutationObserver(splitPlace);
new MutationObserver(() => { const vc = document.getElementById('vCard'); if (vc && !vc._vvObs) { vc._vvObs = 1; splitCardObs.observe(vc, { childList: true }); } splitPlace(); }).observe(paneVideo, { childList: true });
addEventListener('resize', splitPlace);
new ResizeObserver(() => splitPlace()).observe(pScroll);
document.addEventListener('pointerdown', (e) => { const sp = e.target.closest?.('.vv-split'); if (!sp) return;
  e.preventDefault(); const y0 = e.clientY, h0 = document.getElementById('vp')?.getBoundingClientRect().height || 300; sp.setPointerCapture?.(e.pointerId); sp.classList.add('on');
  const mv = (ev) => { paneVideo._vvUser = 1; splitSet(h0 + ev.clientY - y0); }, up = () => { sp.classList.remove('on'); sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); sp.removeEventListener('pointercancel', up); };
  sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up); });
document.addEventListener('keydown', (e) => { const sp = e.target.closest?.('.vv-split'); if (!sp || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault(); paneVideo._vvUser = 1; splitSet((document.getElementById('vp')?.getBoundingClientRect().height || 300) + (e.key === 'ArrowDown' ? 24 : -24)); });

// ── After every change to the scenes (from renderThumbs): the storyboard view, the buttons and the view switch follow ──
const renderActions = (v, count) => {
  renderBoard(); splitPlace(); genSync(v, count);
  const vt = pTabs.querySelector('.p-tab[data-tab="video"]'); if (!vt) return;
  let n = pTabs.querySelector(':scope > .vv-tabview'); if (!n) { n = document.createElement('span'); n.className = 'vv-tabview'; }
  if (n.previousElementSibling !== vt) vt.after(n);
  const h = viewSwitchHTML(v); if (n._h !== h) { n.innerHTML = h; n._h = h; }
};
