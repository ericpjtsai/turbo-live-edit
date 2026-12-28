/* Versions (rules in README.md, "Versions") and what depends on them: Generate video, Download, Export, Edited tags, the
   lip-sync note, and the history UI, shown only with ?versions or window.TURBO_VERSION_HISTORY_UI = true */
const vvUI = () => !!window.TURBO_VERSION_HISTORY_UI || /[?&]versions(?:[=&]|$)/.test(location.search);
// VERSIONS-API:START: the backend connects here, or sets window.TURBO_VERSIONS_API (endpoints in README.md, "Versions")
const VersionsAPI = window.TURBO_VERSIONS_API || {
  list: async () => V()?.vids || [], create: async () => {}, rerender: async () => {}, rename: async () => {},
  download: async () => null, exportToStudio: async () => {},
  keepsOldFiles: false,   // only the latest generated version keeps its file
};
// VERSIONS-API:END
const takeKey = ({ note, ...t }) => JSON.stringify(t);   // a take, less its note
const vvSnap = (v) => v.scenes.map((s) => JSON.parse(takeKey(verOf(s))));
const vvKey = (v) => JSON.stringify([vvSnap(v), v.musicName || S?.answers?.music || '']);
const vvStamp = (x) => new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });
const vvFull = (at) => new Date(at).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const vvName = (x) => x.name || vvStamp(x);
const vids = (v) => v.vids || [];
const vvLatest = (v) => vids(v).at(-1) || null;
const vvFind = (v, n) => vids(v).find((x) => String(x.n) === String(n));
const vvShown = (v) => { const k = vvKey(v); return vids(v).findLast((x) => x.key === k) || null; };   // the version on screen
const vvHasVideo = (v) => vids(v).some((x) => x.video);
const vvSave = (v) => {
  const x = { n: vids(v).length + 1, name: '', at: Date.now(), renderedAt: null, video: false, file: false, key: vvKey(v), snap: vvSnap(v), music: v.musicName };
  (v.vids ||= []).push(x); VersionsAPI.create(S.projectId, x); return x;
};
// A storyboard update saves once every scene has settled (held 600ms, so a multi-scene edit saves once)
let vvSaveT = 0;
const settled = (v) => alive(v) && !S.demoBrief && !v.vvView && !v.finalizing && !v.pending?.length && v.scenes.every((s) => s.state === 'idle') && vvLatest(v)?.key !== vvKey(v);
const vvAutoSave = (v) => {
  if (!settled(v) || vvSaveT) return;
  vvSaveT = setTimeout(() => { vvSaveT = 0; if (settled(v)) { vvSave(v); render(); } }, 600);
};
// After Generate video: the version on screen has a video, and only it keeps a file
const vvRecord = (v) => {
  const x = vvShown(v) || vvSave(v);
  x.video = true; x.renderedAt = Date.now(); VersionsAPI.rerender(S.projectId, x.n);
  if (!VersionsAPI.keepsOldFiles) vids(v).forEach((y) => { y.file = false; });
  x.file = true;
};
// On every render: save a settled update; the player shows a generated video only if this storyboard has one
const vvSync = (v) => { vvAutoSave(v); if (!v.finalizing) v.finalReady = !!vvShown(v)?.file; };
const vvLoad = (v, snap) => v.scenes.forEach((s, i) => {
  const want = JSON.stringify(snap[i]), k = s.versions.findIndex((t) => takeKey(t) === want);
  if (k >= 0) s.cur = k; else { s.versions.push({ ...snap[i], note: 'Restored' }); s.cur = s.versions.length - 1; }
});
// On screen: view (an older version) · busy · ready (generated) · preview (f = the latest file)
const vvState = (v) => {
  if (!v || S.demoBrief) return null;
  if (v.vvView) return { k: 'view', x: vvFind(v, v.vvView) };
  if (v.finalizing) return { k: 'busy' };
  const x = vvShown(v);
  return x?.file ? { k: 'ready', x } : { k: 'preview', x, f: vids(v).find((y) => y.file) || null };
};
const fileOf = (v) => { const st = vvState(v); return st?.x?.file ? st.x : st?.f || null; };

// ── Generate video, Download, Export: on or off, the reason as the tooltip ──
const genState = (v) => {
  const st = vvState(v), n = v.scenes.filter((s) => s.state === 'idle').length, busy = !!v.finalizing;
  const why = st?.k === 'view' ? 'This version is view only. Go back to the current version to edit and generate.'
    : busy ? 'Generating the video. You can make another after it finishes.'
    : n < v.scenes.length ? `Drafting scenes (${n} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.`
    : vvLatest(v)?.video ? 'This video is generated. You can generate again after you edit a scene.' : '';
  return { label: busy ? 'Generating…' : 'Generate video', why };
};
const fileWhy = (v, what) => {
  const st = vvState(v);
  if (!fileOf(v) || st?.k === 'busy') return st?.k === 'busy' ? 'The video is still generating' : what === 'board' ? 'Generate the video first' : `Generate the video to enable ${what}`;
  return what !== 'download' && v.exporting ? 'Currently exporting video, try again later' : '';
};
const vvDownload = () => { const x = fileOf(V()); if (x) VersionsAPI.download(x.n); downloadVideo(); };
const vvExport = () => {
  const v = V(), x = fileOf(v);
  if (v.exporting) return toast('Currently exporting video, try again later');
  if (x) VersionsAPI.exportToStudio(x.n); exportVideo();
};

// ── Edited: changed since the latest video (before any video: since the first preview) ──
const vsLast = (v) => vids(v).find((x) => x.file) || vids(v).findLast((x) => x.video) || null;
const vsEdited = (v, i) => {
  if (v.vvView) return false;
  const x = vsLast(v); return x ? takeKey(verOf(v.scenes[i])) !== JSON.stringify(x.snap[i]) : !!v.scenes[i]._ed;
};
// What a scene lacks before the video is generated (thumbnail labels, the lip-sync note)
const pendingLabel = (v, sc) => {
  if (v.finalReady) return '';
  if (v.finalizing || sc.state === 'gen') return 'Generating…';
  if (loading(sc)) return 'Audio & visuals pending';
  if (sc.state === 'layout') return 'Layout pending';
  const lip = hasPresenter(sc) && !sc.lipReady, motion = !sc.assetReady && ['graphic', 'mixed'].includes(sc.kind);
  return lip && motion ? 'Animation & lip-sync not generated' : lip ? 'Lip-sync not generated' : motion ? 'Animation not generated'
    : sc.assetReady ? '' : sc.kind === 'clip' ? 'Video footage not generated' : 'Motion not generated';
};
const lipNote = (v, i) => !vvHasVideo(v) && /lip-sync not generated$/i.test(pendingLabel(v, v.scenes[i]));
const stills = (v) => !vvHasVideo(v) && !v.finalizing;

// ── History UI: the clock button's menu lists every version, newest first ──
const menuHTML = (v) => {
  const gen = !!v.finalizing, last = vvLatest(v), spin = '<span class="spin" aria-hidden="true"></span>';
  const updating = !gen && !v.vvView && v.scenes.some((s) => s.state !== 'idle');
  const row = (x) => {
    const cur = x === last, on = v.vvView ? v.vvView === x.n : cur && !updating, ren = v.vvRenaming === x.n, busy = gen && cur;
    const vid = x.video ? `<span class="vv-vid" aria-hidden="true">${icon('video')}</span>` : '';
    return `<div class="vv-row${on ? ' on' : ''}${busy ? ' busy' : ''}" data-k="${x.n}" title="Saved ${esc(vvFull(x.at))}${x.video ? ` · video generated ${esc(vvFull(x.renderedAt))}` : ''}">`
      + (ren || gen ? '' : `<button class="vv-item" role="menuitemradio" aria-checked="${on}" data-vvpick="${cur ? 'current' : x.n}" aria-label="${esc(vvName(x))}${x.video ? ', has a video' : ''}${cur ? '' : ', view only'}"></button>`)
      + (ren ? `<span class="vv-txt"><input class="vv-ren" data-vvren="${x.n}" value="${esc(vvName(x))}" maxlength="40" aria-label="Version name"><span class="vv-sub">Enter to save · Esc to cancel</span></span>`
        : `<span class="vv-line"><span class="vv-name"><span class="vv-nm">${esc(vvName(x))}</span>${busy ? spin : vid}<button class="vv-pen" data-vvrename="${x.n}" aria-label="Rename ${esc(vvName(x))}" data-tip="Rename">${icon('pencil')}</button></span>${cur ? '' : '<span class="vv-badge">View only</span>'}</span>`)
      + '</div>';
  };
  return '<div class="vv-mhd" aria-hidden="true">Version history</div>'
    + (updating ? `<div class="vv-row on busy" role="menuitem" aria-disabled="true" aria-label="New version, loading"><span class="vv-line"><span class="vv-name"><span class="vv-nm">New version</span>${spin}</span></span></div>` : '')
    + vids(v).slice().reverse().map(row).join('');
};
const vvMenu = $('#vvMenu'), vvSnack = $('#vvSnack');
// Under its button, right-aligned; above when it doesn't fit
const placeMenu = () => {
  const b = $('#vsHist'); if (vvMenu.hidden || !b?.offsetParent) return;
  const r = b.getBoundingClientRect(), h = vvMenu.offsetHeight, w = vvMenu.offsetWidth, below = r.bottom + 6 + h <= innerHeight - 8;
  vvMenu.style.top = `${below ? r.bottom + 6 : Math.max(8, r.top - 6 - h)}px`;
  vvMenu.style.left = `${Math.max(12, Math.min(r.right - w, innerWidth - 12 - w))}px`;
};
addEventListener('resize', placeMenu); addEventListener('scroll', placeMenu, true);
// The menu, and view-only mode (input off, snackbar) while an older version shows
let inputWas = null;
const renderVersions = (v) => {
  if (!vvUI() || S.demoBrief) v.vvOpen = false;
  vvMenu.hidden = !v.vvOpen;
  if (v.vvOpen) { morph(vvMenu, menuHTML(v)); placeMenu(); }
  const st = vvState(v), on = st?.k === 'view' && !!st.x && v.view !== 'board' && currentTab() === 'video';
  document.body.classList.toggle('vv-view-only', on);
  if (on && inputWas == null) { inputWas = pInput.placeholder; pInput.blur(); }
  pInput.disabled = $('#pUpload').disabled = on;
  if (on) pInput.placeholder = 'View only'; else if (inputWas != null) { pInput.placeholder = inputWas; inputWas = null; }
  if (!on) { vvSnack.hidden = true; vvSnack._for = null; clearTimeout(vvSnack._t); return; }
  morph(vvSnack, `<span class="vv-snack-ic">${icon('infoFill')}</span><span>Viewing <strong>${esc(vvName(st.x))}</strong>. Past versions can’t be edited.</span>`);
  if (vvSnack._for !== st.x.n) { vvSnack._for = st.x.n; showSnack(); }
};
// 5s, then a fade; pressing a hidden edit control shows it again with a nudge
const showSnack = (nudge) => {
  clearTimeout(vvSnack._t); vvSnack.classList.remove('out'); vvSnack.hidden = false;
  if (nudge) replay(vvSnack, 'nudge');
  vvSnack._t = setTimeout(() => { vvSnack.classList.add('out'); vvSnack._t = setTimeout(() => { vvSnack.hidden = true; }, 500); }, 5000);
};
const vvPick = (v, key) => {
  if (v.finalizing) { toast('The video is still generating'); return; }
  if (key === 'current') return vvBack(v);
  const x = vvFind(v, key); if (!x || v.vvView === x.n) return;
  if (!v.vvView) v.vvCur = vvSnap(v);
  vvLoad(v, x.snap); v.vvView = x.n; setPlaying(false); render();
};
const vvBack = (v) => {
  if (!v.vvView) return;
  vvLoad(v, v.vvCur); v.vvView = v.vvCur = null; setPlaying(false); render();
};
const vvRename = (v, n, name) => {
  const x = vvFind(v, n); v.vvRenaming = null; if (!x) return;
  name = name.trim(); if (name === vvStamp(x)) name = '';
  if (name !== x.name) { x.name = name; VersionsAPI.rename(x.n, name); }
  render();
};
document.addEventListener('click', (e) => {
  const v = V(), t = e.target; if (!v) return;
  if (v.vvView && t.closest('[data-vpedit],[data-editthumb],[data-editscene]')) { e.preventDefault(); e.stopPropagation(); showSnack(!vvSnack.hidden); return; }
  const ren = vvMenu.querySelector('.vv-ren');
  if (t.closest('[data-vvbtn]')) { v.vvOpen = !v.vvOpen; v.vvRenaming = null; render(); if (v.vvOpen) vvMenu.querySelector('.vv-item')?.focus(); return; }
  const rn = t.closest('[data-vvrename]');
  if (rn) { v.vvRenaming = +rn.dataset.vvrename; render(); const inp = vvMenu.querySelector('.vv-ren'); inp?.focus(); inp?.select(); return; }
  const pick = t.closest('[data-vvpick]');
  if (pick) { v.vvOpen = false; vvPick(v, pick.dataset.vvpick); render(); replay($('#paneVideo'), 'fade'); return; }
  // a click outside closes the menu (not Generate video: its row turns into the loader)
  if (v.vvOpen && !t.closest('#vvMenu, #vsHGen')) { if (ren) vvRename(v, +ren.dataset.vvren, ren.value); v.vvOpen = false; render(); }
}, true);
document.addEventListener('keydown', (e) => {
  const v = V(), ren = e.target.closest?.('.vv-ren'); if (!v) return;
  if (ren && e.key === 'Enter') { e.preventDefault(); vvRename(v, +ren.dataset.vvren, ren.value); vvMenu.querySelector(`[data-k="${ren.dataset.vvren}"] .vv-item`)?.focus(); }
  else if (ren && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); v.vvRenaming = null; render(); }
  else if (e.key === 'Escape' && v.vvOpen) { v.vvOpen = false; render(); $('#vsHist')?.focus(); }
}, true);

// Chat: "show version 1", "back to current", "show versions", "rename v2 to Final" (history UI only)
const vvChat = (text) => {
  const v = V(), all = v ? vids(v) : []; if (!vvUI() || !all.length) return false;
  const say = (html) => { pUser(text); setTimeout(() => pBot(html), 300); return true; };
  const find = (q) => { q = q.trim().replace(/^["“']|["”'.!]$/g, '').toLowerCase(); const m = q.match(/^(?:v|version)\s*(\d+)$/); return all.find((y) => m ? y.n === +m[1] : vvName(y).toLowerCase() === q); };
  const last = vvLatest(v), rn = text.match(/^\s*rename\s+(?:the\s+)?(.+?)\s+(?:to|as)\s+(.+?)\s*$/i);
  if (rn) { const x = find(rn[1]); if (x) { const old = vvName(x); vvRename(v, x.n, rn[2].replace(/^["“']|["”']$/g, '')); return say(`<p>Renamed ${esc(old)} to <strong>${esc(vvName(x))}</strong>.</p>`); } }
  if (/\b(?:list|show|see|what are)\b.*\bversions\b/i.test(text)) return say(`<p>${all.length} version${all.length > 1 ? 's' : ''}, newest first:</p><ul>${all.slice().reverse().map((x) => `<li>${esc(vvName(x))}${x === last ? ' (current)' : ''}</li>`).join('')}</ul><p>Open Version history next to Generate video to watch an older one.</p>`);
  const m = text.match(/^\s*(?:please\s+)?(restore|revert\s+to|go\s+back\s+to|back\s+to|switch\s+(?:back\s+)?to|open|view|see|show(?:\s+me)?)\s+(?:the\s+)?(.+?)\s*$/i);
  if (m) {
    const what = m[2].replace(/[.!]$/, '');
    if (/^(?:current|latest)(?:\s+(?:storyboard|version|video))?$/i.test(what)) {
      if (!v.vvView) return say('<p>You’re already on the current version.</p>');
      vvBack(v); return say('<p>Back on the current version.</p>');
    }
    const x = find(what);
    if (x) {
      const nm = esc(vvName(x));
      if (v.finalizing) return say('<p>The video is still generating. Try again when it’s ready.</p>');
      if (/^restore|^revert/i.test(m[1]) && x !== last) return say(`<p>Older versions are view only, so ${nm} can’t be restored. I can show it to you, or you can keep editing the current version.</p>`);
      if (x === last) { if (!v.vvView) return say(`<p>You’re already on ${nm}.</p>`); vvBack(v); return say(`<p>Back on ${nm}, the current version.</p>`); }
      if (v.vvView === x.n) return say(`<p>You’re already viewing ${nm}.</p>`);
      vvPick(v, x.n); return say(`<p>Showing ${nm}. It’s view only.</p>`);
    }
  }
  if (v.vvView) return say(`<p>You’re viewing ${esc(vvName(vvFind(v, v.vvView)))}, which is view only. Go back to the current version to make changes.</p>`);
  return false;
};
