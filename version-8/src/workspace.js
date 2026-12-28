/* The workspace: tabs, the video view (player, thumbnails, script) and the storyboard view. Change the state, then render() */
const pTabs = $('#pTabs'), pScroll = $('#pScroll'), paneBrief = $('#paneBrief'), paneBoard = $('#paneBoard');
const currentTab = () => S?.tab || 'brief';
const showTab = (name) => {
  const v = V(), board = name === 'video' && v?.view === 'board';
  S.tab = name; paneBrief.hidden = name !== 'brief'; paneVideo.hidden = name !== 'video' || board; paneBoard.hidden = !board;
  if (paneVideo.hidden) setPlaying(false);
  pScroll.scrollTop = 0; render();
};
const tabsHTML = (v) => {
  const tab = (k, label) => `<button class="p-tab" role="tab" data-k="${k}" data-tab="${k}" aria-selected="${currentTab() === k}">${label}</button>`;
  if (S.demoBrief) return tab('brief', 'Project brief');
  const seg = (k, on, label, ic) => `<button class="seg-b${on ? ' on' : ''}" data-sbview="${k}" aria-pressed="${on}" aria-label="${label}" data-tip="${label}">${icon(ic)}</button>`;
  return tab('brief', 'Project brief') + tab('video', 'Preview')
    + (currentTab() === 'video' ? `<span class="viewseg" role="group" aria-label="View">${seg('video', v.view !== 'board', 'Video view', 'video')}${seg('board', v.view === 'board', 'Storyboard view', 'grid')}</span>` : '');
};
pTabs.addEventListener('click', (e) => {
  const v = V(), t = e.target.closest('[data-tab]'), sw = e.target.closest('[data-sbview]'); if (!v) return;
  if (t) {
    const k = t.dataset.tab, changed = k !== currentTab() || (k === 'video' && v.view);
    if (k === 'video') v.view = null;   // Preview opens the video view
    showTab(k); if (changed) replay(k === 'brief' ? paneBrief : paneVideo, 'fade');
  } else if (sw) {
    const want = sw.dataset.sbview === 'board' ? 'board' : null; if (v.view === want) return;
    v.view = want; showTab('video'); replay(want ? paneBoard : paneVideo, 'fade'); $('.seg-b.on')?.focus();
  }
});

// ── Thumbnails: one per scene; 12 placeholders while the script is written ──
const firstLoad = (v) => !v.finalizing && v.scenes.some((sc) => sc.state === 'first');
const thumbHTML = (v, sc, i) => {
  const rv = revealOf(sc), look = verOf(sc).look, label = pendingLabel(v, sc), editing = isMarked(v, i);
  const pic = sc.state === 'audio' ? '' : loaderOf(sc, rv, building(sc)) + (building(sc) ? '' : `<img src="${sc.art.img}" alt=""${rv ? ` class="reveal ${rv}"` : ''} style="${pictureStyle(look)}">`);
  const canEdit = !v.finalizing && v.scenes.every((x) => x.state === 'idle');
  return `<button role="listitem" class="thumb${i === v.sel ? ' sel' : ''}${sc.state === 'gen' ? ' gen' : ''}${editing ? ' editing' : ''}" data-sc="${i}" aria-current="${i === v.sel}" aria-label="${sceneName(i)}: ${esc(sc.title)}${label ? `, ${esc(label)}` : ''}${editing ? ', editing' : ''}">`
    + `<span class="th-img">${pic}<span class="num" aria-hidden="true">${i + 1}</span>`
    + (canEdit ? `<span class="th-edit" role="button" tabindex="-1" data-editthumb="${i}" aria-label="Edit ${sceneName(i)}">${icon('pencil')}</span>` : '') + '</span></button>';
};
const thumbsHTML = (v) => firstLoad(v) ? '<span class="skel-thumb thumb"><span class="th-img"><span class="loader"></span></span></span>'.repeat(12) : v.scenes.map((sc, i) => thumbHTML(v, sc, i)).join('');

// ── Script panel: Generate video, version history, Download, Export, then a row per scene ──
const scriptHTML = (v) => {
  const g = genState(v), dl = fileWhy(v, 'download'), ex = fileWhy(v, 'export'), off = (why) => why ? ' aria-disabled="true"' : '';
  const head = `<div class="sc-head"><button id="vsHGen" class="btn-sm"${g.why ? ` disabled data-tip="${esc(g.why)}" aria-description="${esc(g.why)}"` : ''}>${g.label}</button>`
    + `<button id="vsHist" class="act" data-vvbtn aria-haspopup="menu" aria-expanded="${!!v.vvOpen}" aria-label="Version history" data-tip="Version history"${vvUI() ? '' : ' hidden'}>${icon('history')}</button>`
    + `<span class="sc-acts"><button class="act" data-vsdl aria-label="Download" data-tip="${esc(dl || 'Download')}"${off(dl)}>${icon('download')}</button>`
    + `<button class="act" data-vsexp aria-label="Export to Vyond Studio" data-tip="${esc(ex || 'Export to Vyond Studio')}"${off(ex)}>${icon('export')}</button></span></div>`;
  const skel = '<span class="skel"><i></i><i></i><i></i></span>';
  const rows = firstLoad(v) ? `<div class="skel-row sc-row" aria-hidden="true"><div class="sc-meta"><span class="skel short"><i></i></span></div><div class="sc-text">${skel}</div></div>`.repeat(Math.max(8, v.scenes.length))
    : v.scenes.map((sc, i) => {
      const edit = isMarked(v, i), busy = v.finalizing || v.scenes.some((x) => x.state !== 'idle');
      const tag = sc.state === 'gen' ? '<span class="tag updating"><span class="spin"></span>Updating…</span>' : vsEdited(v, i) ? '<span class="tag">Edited</span>' : '';
      return `<div class="sc-row${v.sel === i ? ' sel' : ''}" data-sc="${i}" style="--i:${i}"${v.sel === i ? ' aria-current="true"' : ''}><div class="sc-in"><div class="sc-meta">`
        + `<button class="sc-time" data-go="${i}" aria-label="Go to ${sceneName(i)}"><span class="num">${i + 1}</span>${sc.state === 'first' ? '' : `<span class="sc-start">${fmtT(startOf(v, i))}</span>`}</button>${tag}`
        + `<span class="sc-acts">${busy ? '' : `<button class="sc-edit${edit ? ' on' : ''}" data-editscene aria-label="Edit ${sceneName(i)}" data-tip="${edit ? 'Edit pending change' : 'Edit scene'}">${icon('pencil')}</button>`}</span></div>`
        + `<div class="sc-text" role="button" tabindex="0" data-go="${i}" aria-label="Go to ${sceneName(i)}">${sc.state === 'first' ? skel : `<p>${esc(spokenOf(verOf(sc).script))}</p>`}</div></div></div>`;
    }).join('');
  return `${head}<div class="sc-list" id="scriptList" tabindex="0" aria-label="Video script">${rows}</div>`;
};
// The spoken words only, without [pause 0.5s] marks and *emphasis*
const spokenOf = (s) => String(s || '').replace(/\[pause\s+[\d.]+s\]/gi, ' ').replace(/[*“”"]/g, '').replace(/\s+/g, ' ').trim();

// ── Storyboard view: read only, laid out like the brief ──
const castHTML = (chars, music) => chars.map((c) => `<div class="cm-card cm-char"><span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : icon('figure')}</span><span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc(c.role)}</span></span><button class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${icon('play')}</button></div>`).join('');
const musicCard = (name) => `<div class="cm-card cm-music"><span class="cm-txt"><span class="cm-name">${esc(name)}</span></span>${name === 'No music' ? '' : `<button class="cm-play" data-music aria-label="Listen to ${esc(name)}">${icon('play')}</button>`}</div>`;
const boardHTML = (v) => {
  const key = S.answers.music, mname = key === 'No music' ? key : v.musicName || MUSIC[key]?.name || key || 'Formally Yours', why = fileWhy(v, 'board');
  const scenes = v.scenes.map((sc, i) => {
    const t = verOf(sc), on = (t.onscreen || '').split(/\s*[\n|]\s*/).filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join(''), d = Math.max(0, Math.round(sc.dur || 0));
    return `<div class="sb-scene"><span class="sb-pic"><img class="sb-img" src="${sc.art.img}" alt="Scene ${i + 1}" loading="lazy" style="${pictureStyle(t.look)}"><span class="sb-tag num">${i + 1}</span>`
      + (loading(sc) ? '' : `<span class="sb-tag num sb-dur">${two(Math.floor(d / 60))}:${two(d % 60)}</span>`) + '</span>'
      + `<div class="sb-body"><div class="sb-grp"><div class="sb-lbl">Script</div><p class="sb-v">${esc(spokenOf(t.script))}</p></div>`
      + (on ? `<div class="sb-grp"><div class="sb-lbl">On-screen text</div><ul class="sb-v sb-ost">${on}</ul></div>` : '') + '</div></div>';
  }).join('');
  return `<div class="sb-top"><span class="sb-exp"><button class="act" data-sbdlbtn aria-haspopup="menu" aria-expanded="${!!v.sbDlOpen}" aria-label="Export storyboard" data-tip="Export storyboard">${icon('export')}</button>`
    + `<span class="menu" role="menu" aria-label="Export"${v.sbDlOpen ? '' : ' hidden'}><button role="menuitem" data-vvexpnow${why ? ` aria-disabled="true" title="${why}"` : ''}>${icon('export')}<span>Export to Vyond Studio (Beta)</span></button>`
    + `<button role="menuitem" data-vvscript>${icon('grid')}<span>Export storyboard</span></button></span></span></div>`
    + `<div class="sec"><div class="sec-h">Characters and audio</div><div class="sb-rows"><div class="sb-r"><span class="sb-k">Characters</span><div class="sb-v sb-chars">${castHTML(charsOf(v))}</div></div><div class="sb-r"><span class="sb-k">Music</span><div class="sb-v">${musicCard(mname)}</div></div></div></div>`
    + `<div class="sec"><div class="sec-h">Storyboard</div>${scenes}</div>`;
};
// The storyboard as plain text (stands in for the real export)
const storyboardText = (v) => v.scenes.map((sc, i) => { const t = verOf(sc); return `Scene ${i + 1} — ${sc.title} (${sc.dur}s)\nScript: ${t.script}\nOn-screen:\n${String(t.onscreen || '').split('\n').map((x) => `• ${x}`).join('\n')}`; }).join('\n\n');
const saveText = (name, txt) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
paneBoard.addEventListener('click', (e) => {
  const v = V(), t = e.target, off = t.closest('[aria-disabled="true"]');
  if (t.closest('[data-sbdlbtn]')) { v.sbDlOpen = !v.sbDlOpen; render(); if (v.sbDlOpen) paneBoard.querySelector('[role="menuitem"]')?.focus(); return; }
  if (off) toast(off.title); else if (t.closest('[data-vvscript]')) saveText('storyboard.txt', storyboardText(v)); else if (t.closest('[data-vvexpnow]')) vvExport();
});
document.addEventListener('click', (e) => { const v = V(); if (v?.sbDlOpen && !e.target.closest('[data-sbdlbtn]')) { v.sbDlOpen = false; render(); } });
document.addEventListener('keydown', (e) => { const v = V(); if (e.key === 'Escape' && v?.sbDlOpen) { v.sbDlOpen = false; render(); $('[data-sbdlbtn]')?.focus(); } });

// ── render(): everything that shows the video's state ──
const render = () => {
  const v = V(); if (!v) return;
  morph(pTabs, tabsHTML(v));
  if (S.demoBrief) return;
  vvSync(v);
  if (!paneBoard.hidden) morph(paneBoard, boardHTML(v));
  if (!$('#vp')) paneVideo.innerHTML = '<div class="vid-top"><div class="vp" id="vp" tabindex="-1" aria-label="Video player"></div><div id="vpNote"></div></div><div class="vid-strip"><div class="thumbs" id="vThumbs" role="list" aria-label="Scenes"></div></div><div class="split" tabindex="0" role="separator" aria-orientation="horizontal" aria-label="Resize video and script" title="Drag to resize"><span class="grip"></span></div><div id="script"></div>';
  renderPlayer();
  const th = $('#vThumbs'); morph(th, thumbsHTML(v)); th.setAttribute('aria-busy', firstLoad(v));
  morph($('#script'), scriptHTML(v));
  renderVersions(v); fitSplit();
};

// ── Selecting a scene: its thumbnail glides to the centre, its script row into view ──
const selectScene = (i, { seek = true, scroll = false, still = false } = {}) => {   // still: the page and the row stay put
  const v = V(); if (!v || i < 0 || i >= v.scenes.length) return;
  v.sel = i;
  if (seek) { if (!still) v.scriptSync = true; v.t = startOf(v, i); syncSoundtrack(v, true); }
  render(); centerThumb(i);
  if (!still && (seek || v.scriptSync !== false || scroll)) syncScriptRow(); else if (still && sideScript()) syncScriptRow();
};
const sideScript = () => { const l = $('#scriptList'); return !!l && getComputedStyle(l).overflowY === 'auto' && l.scrollHeight > l.clientHeight + 1; };
const syncScriptRow = () => {
  const v = V(), list = $('#scriptList'), row = list?.querySelector(`.sc-row[data-sc="${v.sel}"]`); if (!row) return;
  const a = row.getBoundingClientRect();
  if (sideScript()) {   // the script scrolls on its own: centre the row
    const b = list.getBoundingClientRect();
    if (a.top < b.top + 8 || a.bottom > b.bottom - 8) list.scrollTo({ top: list.scrollTop + a.top - b.top - Math.max(8, (b.height - a.height) / 2), behavior: 'smooth' });
    return;
  }
  const strip = $('.vid-strip'), b = pScroll.getBoundingClientRect(), pinned = getComputedStyle(strip).position === 'sticky';
  const top = Math.max(b.top, pinned ? strip.getBoundingClientRect().bottom : b.top) + $('.sc-head').offsetHeight + 12, bottom = b.bottom - 12;
  if (bottom > top && (a.top < top || a.bottom > bottom)) pScroll.scrollTop += a.top - top;
};
// Scrolling the script by hand stops it following playback until the next play or pick
const holdScript = () => { const v = V(); if (v && !paneVideo.hidden) v.scriptSync = false; };
pScroll.addEventListener('wheel', holdScript, { passive: true });
pScroll.addEventListener('touchmove', holdScript, { passive: true });
pScroll.addEventListener('pointerdown', (e) => { const l = e.target.closest('#scriptList') || pScroll; if (e.clientX >= l.getBoundingClientRect().right - 16) holdScript(); });
pScroll.addEventListener('keydown', (e) => { if (e.target.id === 'scriptList' && ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key)) holdScript(); });
// A tween that re-reads the strip each frame, so a redraw doesn't cut it short
let railAnim = 0;
const centerThumb = (i) => {
  const rail = $('#vThumbs'), th = rail?.querySelector(`.thumb[data-sc="${i}"]`); if (!th) return;
  const a = th.getBoundingClientRect(), b = rail.getBoundingClientRect(), from = rail.scrollLeft;
  const d = Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, from + a.left - b.left - (rail.clientWidth - a.width) / 2)) - from; if (Math.abs(d) < 1) return;
  const id = ++railAnim, t0 = performance.now(), dur = Math.min(650, 320 + Math.abs(d) * 0.35);
  const step = (now) => {
    const k = Math.min(1, (now - t0) / dur), r = $('#vThumbs'); if (id !== railAnim || !r) return;
    r.scrollLeft = from + d * (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

// ── Stacked layout (narrow workspace): the script under the video; the handle between sets the split ──
const splitEl = () => paneVideo.querySelector('.split');
const setSplit = (h) => { h = Math.max(180, Math.min(paneVideo.clientWidth * 9 / 16, pScroll.clientHeight - 280, h)); paneVideo.style.setProperty('--vv-ph', `${Math.round(h)}px`); };
const fitSplit = () => {   // as large as it can be while about two script rows show
  const sp = splitEl(); if (!sp || paneVideo.hidden || getComputedStyle(sp).display === 'none' || paneVideo._userSplit) return;
  setSplit(1e4); const lh = $('#scriptList').getBoundingClientRect().height;
  if (lh < 200) setSplit($('#vp').getBoundingClientRect().height - (200 - lh));
};
new ResizeObserver(() => fitSplit()).observe(pScroll);
paneVideo.addEventListener('pointerdown', (e) => {
  const sp = e.target.closest('.split'); if (!sp) return;
  e.preventDefault(); const y0 = e.clientY, h0 = $('#vp').getBoundingClientRect().height; sp.setPointerCapture(e.pointerId); sp.classList.add('on');
  const mv = (ev) => { paneVideo._userSplit = 1; setSplit(h0 + ev.clientY - y0); };
  const up = () => { sp.classList.remove('on'); sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); sp.removeEventListener('pointercancel', up); };
  sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up);
});

// ── Picking scenes: thumbnails, script rows, edit buttons, arrow keys ──
let pressOnEdit = false;   // touch snaps taps to nearby buttons: an edit counts only on the visible button
paneVideo.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.thumb')?.querySelector('[data-editthumb]'), r = b?.getBoundingClientRect();
  pressOnEdit = !!r && +getComputedStyle(b).opacity > 0.5 && Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) <= r.width / 2;
}, true);
paneVideo.addEventListener('click', (e) => {
  const v = V(), t = e.target; if (!v || t.closest('#vp, #vpNote')) return;
  const pick = (i, opts) => { setPlaying(false); selectScene(i, opts); };
  const eb = (pressOnEdit || e.detail === 0) && t.closest('[data-editthumb]'); pressOnEdit = false;
  if (eb) { pick(+eb.dataset.editthumb, { still: true }); openSceneEdit(+eb.dataset.editthumb); return; }
  const th = t.closest('.thumb[data-sc]'); if (th) return pick(+th.dataset.sc, { still: true });
  if (t.closest('#vsHGen')) { v.view = null; showTab('video'); return generateVideo(); }
  const file = t.closest('[data-vsdl],[data-vsexp]');
  if (file) return file.getAttribute('aria-disabled') ? toast(file.dataset.tip) : file.hasAttribute('data-vsdl') ? vvDownload() : vvExport();
  const row = t.closest('.sc-row[data-sc]'); if (!row) return;
  const i = +row.dataset.sc; v.scriptSync = true;
  if (t.closest('[data-editscene]')) { pick(i, { still: true }); openSceneEdit(i); }
  else if (t.closest('[data-go]') || !t.closest('button, a, input')) pick(i);
});
paneVideo.addEventListener('keydown', (e) => {
  if (e.target.matches('.sc-text') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); return; }
  const ud = { ArrowUp: -24, ArrowDown: 24 }[e.key];   // the handle moves with the arrows too
  if (ud && e.target.matches('.split')) { e.preventDefault(); paneVideo._userSplit = 1; setSplit($('#vp').getBoundingClientRect().height + ud); return; }
  const v = V(); if (!v || typing(e.target)) return;
  if ((e.key === ' ' && !e.target.closest('button')) || e.key === 'k') { e.preventDefault(); setPlaying(!v.playing); }
});
let sceneKeys = false;   // the arrows move between scenes once one was picked
const inScenes = (el) => !!el?.closest?.('#vp, .thumbs, #scriptList');
document.addEventListener('pointerdown', (e) => { sceneKeys = inScenes(e.target); }, true);
document.addEventListener('focusin', (e) => { if (inScenes(e.target)) sceneKeys = true; });
document.addEventListener('keydown', (e) => {
  const v = V(), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!d || !v || !sceneKeys || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || paneVideo.hidden || v.finalizing || typing(e.target) || e.target.closest('[role="menu"]')) return;
  const i = Math.max(0, Math.min(v.scenes.length - 1, v.sel + d)), strip = e.target.closest('.thumbs, #vp');
  e.preventDefault(); if (i === v.sel) return;
  if (!strip) setPlaying(false);
  selectScene(i); if (strip) $('.thumb.sel')?.focus({ preventScroll: true });
});
