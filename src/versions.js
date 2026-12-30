// ── Versions and the workspace's main controls ──
// This file holds: storyboard versions (saved in the background; their history UI is hidden, see below), Generate video
// (#vsHGen at the top of the script), Download and Export (vsExpHTML, next to it; the storyboard view has its own Export menu),
// the Edited tags (vsEdited), the player's lip-sync note (vsNote), still frames before the first video (vsSlides), the
// Video/Storyboard view toggle in the tab row, and the handle between the video and the script on narrow screens.
// Rules (docs/VERSIONS.md):
//  · Versions are storyboard-based: every update to the storyboard (the first preview, each applied edit, a take or music change)
//    saves a version once every scene has settled. A version stores the whole storyboard plus music. Never overwritten or deleted.
//  · Each version is named for when it was saved; users can rename it.
//  · Generate video renders the latest version; the version then has a video. It doesn't make a new version.
//  · Any version can be opened from the menu and edited. A change to an older version is saved as a new version (made from it).
//  · Download and export need a rendered file. Every version with a video keeps its file. A new version made from an older one
//    has no video until it is generated, so Download and Export are off for it.
// ── The version history UI is HIDDEN for now (the clock button, its menu, opening older versions, the snackbar and the chat's
//    version commands). The product is moving to storyboard-only versions (docs/VERSIONS.md), so the UI is on hold.
//    Versions are still saved in the background: Generate video, Download, Export and the Edited tags read them.
//    Show it again with ?versions in the URL, or window.TURBO_VERSION_HISTORY_UI = true (read live, so the console works too).
const vvUI = () => !!window.TURBO_VERSION_HISTORY_UI || /[?&]versions(?:[=&]|$)/.test(location.search);
// VERSIONS-API:START — the backend connects here. The UI calls only these; the prototype keeps everything in memory.
//   list(projectId)                 GET   /projects/:id/versions        → [{ id, n, name, createdAt, renderedAt, from, branch, storyboard, fileUrl }]
//   create(projectId, version)      POST  /projects/:id/versions        the storyboard settled after an update: a new version (no render).
//                                                                        from: the version it was made from; branch: made from an older one
//   rerender(projectId, versionId)  POST  /versions/:id/render          Generate video renders that version
//   rename(versionId, name)         PATCH /versions/:id { name }         '' goes back to the timestamp name
//   download(versionId)             GET   /versions/:id/file            → signed URL; only versions with a file
//   exportToStudio(versionId)       POST  /versions/:id/export          one export at a time
// Set window.TURBO_VERSIONS_API to an object with these methods to replace the in-memory one.
const VersionsAPI = window.TURBO_VERSIONS_API || {
  list: async () => V()?.vids || [],
  create: async () => {}, rerender: async () => {}, rename: async () => {},
  download: async () => null, exportToStudio: async () => {},
  keepsOldFiles: true,   // every version with a video keeps its file, so it can be downloaded or exported at any time
};
// VERSIONS-API:END
const vvSnap = (v) => v.scenes.map(s => { const { note, ...t } = verOf(s); return JSON.parse(JSON.stringify(t)); });
const vvKey = (v, snap = vvSnap(v)) => JSON.stringify([snap, v.musicName || S?.answers?.music || ''])
// A version is named for when it was saved (Dec 23, 7:42:05 AM) until the user renames it
const vvStamp = (x) => new Date(x.at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });   // with seconds, so names stay different
const vvName = (x) => x.name || vvStamp(x);
const vvShown = (v) => (v.vids || []).slice().reverse().find(x => x.key === vvKey(v)) || null;   // the saved version that matches the storyboard on screen
const vvFull = (at) => new Date(at).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const vvSave = (v) => {   // the storyboard as it is now becomes the next version
  const vids = (v.vids ||= []), now = Date.now();
  const branch = v.vvFrom != null, from = branch ? v.vvFrom : (vvLatest(v)?.n ?? null); v.vvFrom = null;
  const x = { n: vids.length + 1, name: '', at: now, renderedAt: null, video: false, file: false, key: vvKey(v), snap: vvSnap(v), music: v.musicName, from, branch };
  vids.push(x); VersionsAPI.create(S.projectId, x); return x;
};
// Every storyboard update saves a version once all scenes have settled (held for a moment, so a multi-scene update saves once)
let vvSaveT = 0;
// While an older version is open, a change to it is saved as a new version made from it, and that new version is then on screen.
const vvAutoSave = (v) => {
  const ok = (v) => v && !S?.demoBrief && !v.finalizing && v.scenes?.length && !v.pending?.length
    && v.scenes.every(s => s.state === 'idle') && pTabs.querySelector('.p-tab[data-tab="video"]')
    && (v.vvView ? vvViewed(v) : vvLatest(v))?.key !== vvKey(v);
  if (!ok(v) || vvSaveT) return;
  vvSaveT = setTimeout(() => { vvSaveT = 0; const w = V(); if (!ok(w)) return;
    const branch = !!w.vvView; if (branch) { w.vvFrom = w.vvView; w.vvView = null; w.vvCur = null; }
    vvSave(w); renderThumbs(); if (branch) renderCard(); }, 600);   // Download and Export (drawn with the script) follow the new version
};
const vvViewed = (v) => (v.vids || []).find(y => y.n === v.vvView) || null;
const vvFrom = (v, x) => { const n = x.from !== undefined ? x.from : x.n - 1; return (v.vids || []).find(y => y.n === n) || null; };
// The video that Download and Export use for the storyboard on screen: the nearest version with a file, going back through the
// versions it was made from. A version made from an older one starts its own line: until it's generated, there is none.
const vvLineFile = (v, x) => { for (let i = 0; x && i < 999; i++) { if (x.file) return x; if (x.branch) return null; x = vvFrom(v, x); } return null; };
const vvRecord = (v) => {   // after Generate video: the version on screen (the latest) now has a video
  const vids = (v.vids ||= []), key = vvKey(v), now = Date.now();
  let x = vids.slice().reverse().find(y => y.key === key); const again = !!x?.video;
  if (!x) x = vvSave(v);
  x.video = true; x.renderedAt = now; VersionsAPI.rerender(S.projectId, x.n);
  if (!VersionsAPI.keepsOldFiles) vids.forEach(y => { y.file = false; });
  x.file = true; v.vvBase = x.n;
  return Object.assign({}, x, { again });
};
const vvSync = (v) => {   // download follows the file of the version on screen
  vvAutoSave(v);   // a settled storyboard update becomes a version
  if (v.finalizing) return;
  const x = vvShown(v); if (!x) return;
  v.vvBase = x.n;
  if (x.file) { v.finalReady = true; v.genSig = genSig(v); } else { v.finalReady = false; v.genSig = null; }
};
const vvLoad = (v, snap) => v.scenes.forEach((s, i) => {   // puts a saved storyboard back, reusing a take that matches
  const want = JSON.stringify(snap[i]);
  const k = s.versions.findIndex(t => { const { note, ...r } = t; return JSON.stringify(r) === want; });
  if (k >= 0) s.cur = k; else { s.versions.push({ ...JSON.parse(want), note: 'Restored' }); s.cur = s.versions.length - 1; }
});
const VV_DL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M21.75 21.75C21.75 22.1642 21.4142 22.5 21 22.5L3 22.5C2.58579 22.5 2.25 22.1642 2.25 21.75C2.25 21.3358 2.58579 21 3 21L21 21C21.4142 21 21.75 21.3358 21.75 21.75ZM12.5426 18.2637C12.2645 18.4954 11.8605 18.4954 11.5824 18.2637L6.70736 14.2012C6.38916 13.936 6.34616 13.4631 6.61133 13.1449C6.87651 12.8267 7.34943 12.7837 7.66764 13.0488L11.3125 16.0862L11.3125 2.25C11.3125 1.83579 11.6483 1.5 12.0625 1.5C12.4767 1.5 12.8125 1.83579 12.8125 2.25L12.8125 16.0862L16.4574 13.0488C16.7756 12.7837 17.2485 12.8267 17.5137 13.1449C17.7788 13.4631 17.7358 13.936 17.4176 14.2012L12.5426 18.2637Z"/></svg>';   // from the design's icon set
const VV_EXP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.5498 13.633C7.5498 13.2188 7.88559 12.883 8.2998 12.883H13.8839L12.4595 11.4644C12.166 11.1721 12.1651 10.6972 12.4574 10.4038C12.7497 10.1103 13.2245 10.1093 13.518 10.4016L16.2291 13.1016C16.3704 13.2423 16.4498 13.4336 16.4498 13.633C16.4498 13.8324 16.3704 14.0237 16.2291 14.1644L13.518 16.8644C13.2245 17.1567 12.7497 17.1557 12.4574 16.8623C12.1651 16.5688 12.166 16.0939 12.4595 15.8016L13.8839 14.383H8.2998C7.88559 14.383 7.5498 14.0472 7.5498 13.633Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4 4.25C3.58579 4.25 3.25 4.58579 3.25 5V19C3.25 19.4142 3.58579 19.75 4 19.75H20C20.4142 19.75 20.75 19.4142 20.75 19V7.83333C20.75 7.41912 20.4142 7.08333 20 7.08333H11.8502C11.1 7.08333 10.3992 6.7095 9.98144 6.08648L8.97275 4.58229C8.83348 4.37461 8.59988 4.25 8.34984 4.25H4ZM1.75 5C1.75 3.75736 2.75736 2.75 4 2.75H8.34984C9.09997 2.75 9.80077 3.12384 10.2186 3.74686L11.2273 5.25105C11.3665 5.45872 11.6001 5.58333 11.8502 5.58333H20C21.2426 5.58333 22.25 6.59069 22.25 7.83333V19C22.25 20.2426 21.2426 21.25 20 21.25H4C2.75736 21.25 1.75 20.2426 1.75 19V5Z"/></svg>';   // Transferred File (Transferred Folder), from the design: Export to Vyond Studio
const VV_GRID = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.75 15C12.75 13.7574 13.7574 12.75 15 12.75H20.25C21.4926 12.75 22.5 13.7574 22.5 15V20.25C22.5 21.4926 21.4926 22.5 20.25 22.5H15C13.7574 22.5 12.75 21.4926 12.75 20.25V15ZM15 14.25C14.5858 14.25 14.25 14.5858 14.25 15V20.25C14.25 20.6642 14.5858 21 15 21H20.25C20.6642 21 21 20.6642 21 20.25V15C21 14.5858 20.6642 14.25 20.25 14.25H15Z"/><path fill-rule="evenodd" d="M1.5 3.75C1.5 2.50736 2.50736 1.5 3.75 1.5H9C10.2426 1.5 11.25 2.50736 11.25 3.75V9C11.25 10.2426 10.2426 11.25 9 11.25H3.75C2.50736 11.25 1.5 10.2426 1.5 9V3.75ZM3.75 3C3.33579 3 3 3.33579 3 3.75V9C3 9.41421 3.33579 9.75 3.75 9.75H9C9.41421 9.75 9.75 9.41421 9.75 9V3.75C9.75 3.33579 9.41421 3 9 3H3.75Z"/><path fill-rule="evenodd" d="M1.5 15C1.5 13.7574 2.50736 12.75 3.75 12.75H9C10.2426 12.75 11.25 13.7574 11.25 15V20.25C11.25 21.4926 10.2426 22.5 9 22.5H3.75C2.50736 22.5 1.5 21.4926 1.5 20.25V15ZM3.75 14.25C3.33579 14.25 3 14.5858 3 15V20.25C3 20.6642 3.33579 21 3.75 21H9C9.41421 21 9.75 20.6642 9.75 20.25V15C9.75 14.5858 9.41421 14.25 9 14.25H3.75Z"/><path fill-rule="evenodd" d="M12.75 3.75C12.75 2.50736 13.7574 1.5 15 1.5H20.25C21.4926 1.5 22.5 2.50736 22.5 3.75V9C22.5 10.2426 21.4926 11.25 20.25 11.25H15C13.7574 11.25 12.75 10.2426 12.75 9V3.75ZM15 3C14.5858 3 14.25 3.33579 14.25 3.75V9C14.25 9.41421 14.5858 9.75 15 9.75H20.25C20.6642 9.75 21 9.41421 21 9V3.75C21 3.33579 20.6642 3 20.25 3H15Z"/></svg>';
const VV_PLAYSQ = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M6.3 17.95C5.66487 17.95 5.15 18.4649 5.15 19.1C5.15 19.7351 5.66487 20.25 6.3 20.25C6.93513 20.25 7.45 19.7351 7.45 19.1C7.45 18.4649 6.93513 17.95 6.3 17.95ZM3.75763 18.35C4.08111 17.2517 5.09693 16.45 6.3 16.45C7.50307 16.45 8.51889 17.2517 8.84237 18.35L21.5 18.35C21.9142 18.35 22.25 18.6858 22.25 19.1C22.25 19.5142 21.9142 19.85 21.5 19.85L8.84237 19.85C8.51889 20.9483 7.50307 21.75 6.3 21.75C5.09693 21.75 4.08111 20.9483 3.75763 19.85H2.5C2.08579 19.85 1.75 19.5142 1.75 19.1C1.75 18.6858 2.08579 18.35 2.5 18.35H3.75763Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M2.75005 4.5C2.75005 3.25736 3.75741 2.25 5.00005 2.25H19C20.2427 2.25 21.25 3.25736 21.25 4.5V13C21.25 14.2426 20.2427 15.25 19 15.25H5.00005C3.75741 15.25 2.75005 14.2426 2.75005 13V4.5ZM5.00005 3.75C4.58584 3.75 4.25005 4.08579 4.25005 4.5V13C4.25005 13.4142 4.58584 13.75 5.00005 13.75H19C19.4143 13.75 19.75 13.4142 19.75 13V4.5C19.75 4.08579 19.4143 3.75 19 3.75H5.00005Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M10.1187 5.85419C10.3472 5.71928 10.6299 5.71512 10.8622 5.84325L14.8622 8.04913C15.0995 8.17998 15.2478 8.42864 15.25 8.6996C15.2523 8.97056 15.1082 9.22167 14.8732 9.35648L10.8732 11.6506C10.6411 11.7837 10.3556 11.7831 10.1241 11.649C9.89259 11.5149 9.75005 11.2676 9.75005 11V6.5C9.75005 6.23468 9.89023 5.9891 10.1187 5.85419ZM11.25 7.77009V9.70526L12.9702 8.7187L11.25 7.77009Z"/></svg>';   // Icon Library: Video Playback
// The storyboard you work on. While an older version is on screen (read-only), it waits in v.vvCur.
// What the page is showing:  view (an older version, read-only) · busy (generating) · ready (a generated video) · preview (not generated yet)
const vvState = (v) => {
  if (!v || S?.demoBrief) return null;
  if (v.vvView) return { k: 'view', x: (v.vids || []).find(y => y.n === v.vvView) };
  if (v.finalizing) return { k: 'busy' };
  const shown = vvShown(v);
  if (shown && shown.file) return { k: 'ready', x: shown };
  return { k: 'preview', x: shown, f: vvLineFile(v, shown || vvLatest(v)) };   // not generated yet; f is the video it was edited from, still exportable (none for a new version made from an older one)
};
// ── Version history: the clock button between Generate video and Download. It lists the generated videos, newest first.
// The latest is at the top; the shaded row is what is on screen. Picking an older one opens it; a change to it becomes a new version.
// Each row is named for when it was saved; the pencil renames it (any version: the name isn't the video).
const VV_PEN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M20.2419 3.75808C19.5645 3.08064 18.4661 3.08064 17.7887 3.75808L16.0775 5.46927L18.5307 7.92251L20.2419 6.21132C20.9194 5.53388 20.9194 4.43552 20.2419 3.75808ZM17.4701 8.98317L15.0168 6.52994L3.94863 17.5981L3.42431 20.5757L6.40186 20.0514L17.4701 8.98317ZM16.728 2.69742C17.9913 1.43419 20.0394 1.43419 21.3026 2.69742C22.5658 3.96065 22.5658 6.00875 21.3026 7.27198L7.29524 21.2793C7.18637 21.3882 7.04662 21.4609 6.89498 21.4876L2.63008 22.2386C2.38915 22.2811 2.14266 22.2033 1.96968 22.0303C1.7967 21.8573 1.71895 21.6109 1.76137 21.3699L2.51238 17.105C2.53909 16.9534 2.61181 16.8136 2.72069 16.7048L16.728 2.69742Z"/></svg>';   // from the design's icon set
const VV_HIST = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.68222 11.8241C5.77553 7.67478 9.16832 4.33984 13.34 4.33984C17.5704 4.33984 20.9998 7.76924 20.9998 11.9996C20.9998 16.23 17.5704 19.6594 13.34 19.6594C10.9905 19.6594 8.88855 18.6025 7.48229 16.9354C7.21521 16.6188 6.74204 16.5786 6.42543 16.8457C6.10882 17.1128 6.06867 17.586 6.33575 17.9026C8.01482 19.893 10.5299 21.1594 13.34 21.1594C18.3988 21.1594 22.4998 17.0584 22.4998 11.9996C22.4998 6.94081 18.3988 2.83984 13.34 2.83984C8.36337 2.83984 4.31369 6.8087 4.18348 11.7539L2.73211 10.5361C2.4148 10.2698 1.94174 10.3112 1.67548 10.6285C1.40923 10.9458 1.45062 11.4189 1.76793 11.6852L4.70786 14.1521C4.86024 14.2799 5.05716 14.342 5.25532 14.3247C5.45347 14.3073 5.63663 14.212 5.76449 14.0596L8.23138 11.1197C8.49763 10.8024 8.45625 10.3293 8.13894 10.0631C7.82163 9.79681 7.34857 9.83819 7.08232 10.1555L5.68222 11.8241ZM14.09 8.15512C14.09 7.74091 13.7542 7.40512 13.34 7.40512C12.9258 7.40512 12.59 7.74091 12.59 8.15512V12.2257C12.59 12.4246 12.669 12.6154 12.8097 12.7561L15.5234 15.4698C15.8163 15.7627 16.2912 15.7627 16.5841 15.4698C16.877 15.1769 16.877 14.702 16.5841 14.4091L14.09 11.9151V8.15512Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const vvLatest = (v) => (v.vids || []).slice(-1)[0] || null;
const vvHasVideo = (v) => (v.vids || []).some(x => x.video);   // a version exists from the first preview; a video only after Generate video
const vvMenuHTML = (v) => {
  // Every storyboard version, newest first; the latest is the one you edit. While the storyboard is updating (the first preview,
  // or an edit being applied) a New version row with a loader sits on top. While a video renders, the latest row shows the loader.
  // The row on screen is selected (shaded); versions with a video show the video icon. The tooltip names the version a new one was made from.
  const gen = !!v.finalizing, vids = v.vids || [];
  const loading = !gen && (v.scenes || []).some(s => s.state && s.state !== 'idle');
  const last = vvLatest(v), spin = '<span class="spin" aria-hidden="true"></span>';
  const row = (x) => {
    const isCur = x === last, on = !loading && (v.vvView ? v.vvView === x.n : isCur), ren = v.vvRenaming === x.n, busy = gen && isCur;
    const src = x.branch ? vvFrom(v, x) : null;
    const vid = x.video ? `<span class="vv-vid" aria-hidden="true" data-tip="Has a video">${VV_PLAYSQ}</span>` : '';
    return `<div class="vv-row${on ? ' on' : ''}${ren ? ' ren' : ''}${busy ? ' vv-gen' : ''}" title="Saved ${esc(vvFull(x.at))}${src ? ` · made from ${esc(vvName(src))}` : ''}${x.video ? ` · video generated ${esc(vvFull(x.renderedAt))}` : ''}">`
      + (ren || gen ? '' : `<button type="button" class="vv-item" role="menuitemradio" aria-checked="${on}" data-vvpick="${isCur ? 'current' : x.n}" aria-label="${esc(vvName(x))}${x.video ? ', has a video' : ''}${isCur ? ', latest' : ''}"></button>`)
      + `<span class="vv-txt">${ren ? `<input class="vv-ren" data-vvren="${x.n}" value="${esc(vvName(x))}" maxlength="40" aria-label="Version name"><span class="vv-sub">Enter to save · Esc to cancel</span>`
          : `<span class="vv-line"><span class="vv-name"><span class="vv-nm">${esc(vvName(x))}</span>${busy ? spin : vid}<button type="button" class="vv-ic vv-pen" data-vvrename="${x.n}" aria-label="Rename ${esc(vvName(x))}" data-tip="Rename">${VV_PEN}</button></span></span>`}</span></div>`;
  };
  const top = loading ? `<div class="vv-row on vv-gen" role="menuitem" aria-disabled="true" aria-label="New version, loading"><span class="vv-txt"><span class="vv-line"><span class="vv-name"><span class="vv-nm">New version</span>${spin}</span></span></span></div>` : '';
  return `<div class="vv-menu" role="menu" aria-label="Version history" ${v.vvOpen ? '' : 'hidden'}><div class="vv-mhd" aria-hidden="true">Version history</div>${top}${vids.slice().reverse().map(row).join('')}</div>`;
};
// The Video view / Storyboard view toggle, a segmented control at the right end of the tab row (video view first, on by default)
const vvViewHTML = (v) => {
  const board = v.view === 'board';
  const seg = (k, on, label, ic) => `<button type="button" class="vv-act vv-seg-b${on ? ' on' : ''}" data-sbtoggle data-sbview="${k}" aria-pressed="${on}" aria-label="${label}" data-tip="${label}">${ic}</button>`;
  return `<span class="vv-seg" role="group" aria-label="View">${seg('video', !board, 'Video view', VV_PLAYSQ)}${seg('board', board, 'Storyboard view', VV_GRID)}</span>`;
};
// Narrow video area (wide screen, pane up to 960px): the script sits below the video, and a handle between them sets the split
const vvLayout = () => {
  if (!S?.video || S.demoBrief) return;
  const vc = document.getElementById('vCard'), vpEl = document.getElementById('vp');
  const inPanel = vc && !paneVideo.hidden && matchMedia('(min-width:901px)').matches;
  const stacked = inPanel && (document.getElementById('pScroll')?.clientWidth || 9999) <= 960;
  let sp = paneVideo.querySelector(':scope > .vv-split');
  if (stacked && vpEl) { if (!sp) { sp = document.createElement('div'); sp.className = 'vv-split'; sp.tabIndex = 0; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'horizontal'); sp.setAttribute('aria-label', 'Resize video and script'); sp.title = 'Drag to resize'; sp.innerHTML = '<span class="vv-grip" aria-hidden="true"></span>'; } if (sp.nextElementSibling !== vc) vc.before(sp); }
  else if (sp) sp.remove();
  if (stacked && vpEl && !paneVideo._vvUser) { try { vvSetPH(1e4); const ls = vc.querySelector('.v10-script-list'), lh = ls ? ls.getBoundingClientRect().height : 999; if (lh < 200) vvSetPH(vpEl.getBoundingClientRect().height - (200 - lh)); } catch (_) {} }   // as large as it can be while about two scenes of the script still show
};
const vvCardObs = new MutationObserver(vvLayout);
new MutationObserver(() => { const vc = document.getElementById('vCard'); if (vc && !vc._vvObs) { vc._vvObs = 1; vvCardObs.observe(vc, { childList: true }); } vvLayout(); }).observe(paneVideo, { childList: true });
addEventListener('resize', vvLayout);
{ const ps = document.getElementById('pScroll'); if (ps && window.ResizeObserver) new ResizeObserver(() => vvLayout()).observe(ps); }
// the handle between the video and the script: drag (or arrow keys) to give either more room
const vvSetPH = (h) => { const pw = paneVideo.clientWidth, ph = document.getElementById('pScroll')?.clientHeight || innerHeight;
  h = Math.max(180, Math.min(pw * 9 / 16, ph - 280, h));   /* 180px minimum (320px wide): the picture and its controls stay readable */ paneVideo.style.setProperty('--vv-ph', Math.round(h) + 'px'); };
document.addEventListener('pointerdown', (e) => { const sp = e.target.closest?.('.vv-split'); if (!sp) return;
  e.preventDefault(); const y0 = e.clientY, h0 = document.getElementById('vp')?.getBoundingClientRect().height || 300; sp.setPointerCapture?.(e.pointerId); sp.classList.add('on');
  const mv = (ev) => { paneVideo._vvUser = 1; vvSetPH(h0 + ev.clientY - y0); }, up = () => { sp.classList.remove('on'); sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); sp.removeEventListener('pointercancel', up); };
  sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up); });
document.addEventListener('keydown', (e) => { const sp = e.target.closest?.('.vv-split'); if (!sp || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault(); paneVideo._vvUser = 1; vvSetPH((document.getElementById('vp')?.getBoundingClientRect().height || 300) + (e.key === 'ArrowDown' ? 24 : -24)); });
// Edit scene sits left of the player's tag, whose width follows the version name
// One tag on the player, above the scene layers and the loading cover, so it never fades or blinks with them.
// Each scene still writes its own (hidden) tag; this copies the one of the scene on screen.
// The tag sits beside the player (in its parent), not inside it: the player redraws itself while scenes load,
// and a tag inside would be rebuilt each time, so it and its tooltip would blink.
const vvTagPos = () => {
  const m = vvTagW.node, vp = document.getElementById('vp'); if (!m || !vp || m.parentNode !== vp.parentNode) return;
  const t = vp.offsetTop + 16 + 'px', l = vp.offsetLeft + 16 + 'px', mw = Math.max(30, vp.offsetWidth - 24 - 96) + 'px';   // top left; leaves room for Edit on the right
  if (m.style.top !== t) m.style.top = t; if (m.style.left !== l) m.style.left = l; m.style.right = 'auto'; if (m.style.getPropertyValue('--vv-note-max') !== mw) m.style.setProperty('--vv-note-max', mw);
};
const vvTagW = () => {
  const vp = document.getElementById('vp'); if (!vp?.parentNode) return;
  const onL = vp.querySelector('.vp-l.on'), src = onL ? onL.querySelector('.vv-prev') : vp.querySelector('.vp-l .vv-prev');
  let m = vvTagW.node;
  if (!src) { if (m?.isConnected && !m._rm) m._rm = setTimeout(() => { m._rm = 0; const on = document.querySelector('#vp .vp-l.on'); if (!(on ? on.querySelector('.vv-prev') : document.querySelector('#vp .vp-l .vv-prev'))) m.remove(); }, 400); return; }   /* the scenes redraw for a moment without a tag: keep it */
  if (m?._rm) { clearTimeout(m._rm); m._rm = 0; }
  if (!m) { m = vvTagW.node = document.createElement('span'); }
  if (m.parentNode !== vp.parentNode) vp.parentNode.appendChild(m);
  const c = src.className + ' vv-prev-out'; if (m.className !== c) m.className = c;
  const h = src.innerHTML, k = h.replace(/ tabindex="-?\d+"/g, ''); if (m._h !== k) { m.innerHTML = h; m._h = k; }   // rebuilt only when the note itself changes, so it doesn't blink
  vvTagPos();
  if (vvTagW.ro?.el !== vp) { vvTagW.ro?.disconnect(); vvTagW.ro = new ResizeObserver(vvTagPos); vvTagW.ro.el = vp; vvTagW.ro.observe(vp); vvTagW.ro.observe(vp.parentNode); }
};
new MutationObserver(vvTagW).observe(paneVideo, { childList: true, subtree: true });
// The version history menu: one node on the page, opened under its button in the script head
const vvTagBtn = () => [...document.querySelectorAll('[data-vvbtn]')].find(b => b.offsetParent);
let vvMenuNode = null;
const vvPosMenu = () => {
  const m = vvMenuNode, v = V(); if (!m || !v) return;
  const b = v.vvOpen && vvTagBtn();
  if (v.vvOpen && !b) { v.vvOpen = false; renderThumbs(); return; }
  if (!b) return;
  const r = b.getBoundingClientRect();
  const mh = m.firstElementChild?.offsetHeight || 0, below = r.bottom + 6 + mh <= innerHeight - 8;   // opens upward when it doesn't fit below
  const mw = m.firstElementChild?.offsetWidth || 320;   // right-aligned with its button, kept on screen
  m.style.top = (below ? r.bottom + 6 : Math.max(8, r.top - 6 - mh)) + 'px'; m.style.left = Math.max(12, Math.min(r.right - mw, innerWidth - 12 - mw)) + 'px'; m.style.right = 'auto';
};
addEventListener('resize', vvPosMenu); addEventListener('scroll', vvPosMenu, true);
const vvMenu = (v) => {
  if (!vvUI()) { v.vvOpen = false; if (vvMenuNode) vvMenuNode.hidden = true; return; }
  if (vvMenuNode) vvMenuNode.hidden = false;
  if (!vvMenuNode) { vvMenuNode = document.createElement('div'); vvMenuNode.className = 'vv vv-pm'; document.body.appendChild(vvMenuNode); }
  const h = vvMenuHTML(v); if (vvMenuNode._h !== h) { vvMenuNode.innerHTML = h; vvMenuNode._h = h; }
  if (v.vvOpen) requestAnimationFrame(vvPosMenu);
};
// ── What changed since the video was generated, per scene (the Edited tags), and the lip-sync note before the first video
// What the Edited tags compare with: an open older version itself; otherwise the nearest video back through the versions the
// latest was made from. A new version made from an older one, not generated yet, compares with the version it was made from.
const vsLast = (v) => {
  if (v.vvView) return vvViewed(v);
  for (let x = vvLatest(v), i = 0; x && i < 999; i++) { if (x.video) return x; if (x.branch) return vvFrom(v, x); x = vvFrom(v, x); }
  return null;
};
const vsEdited = (v) => {
  const x = vsLast(v); if (!x) return v.scenes.map((sc, i) => sc._ed ? i : -1).filter(i => i >= 0);
  return v.scenes.map((sc, i) => { const { note, ...t } = verOf(sc); return JSON.stringify(t) !== JSON.stringify(x.snap[i]) ? i : -1; }).filter(i => i >= 0); };
const vsNote = (v, i) => {
  if (!vvHasVideo(v)) { const l = pendingSceneLabel(v, v.scenes[i]); return /lip-sync not generated$/i.test(l) ? { k: 'lip', t: 'Lip-sync will be added after generating video.' } : ''; }   // only scenes with a presenter   // before the first video: what the clip is missing
  return '';   // after a video, edited scenes show only their Edited tag in the script
};
// Generate video (#vsHGen), at the top of the script beside Download and Export: on when every scene is ready and the latest
// version has no video yet (storyboard-based versions); otherwise off, with the reason as its tooltip.
const vsGenSync = (v, count) => {
  const st = vvState(v), ready = count === v.scenes.length;
  let can = false;
  if (st && !S.demoBrief && pTabs.querySelector('[data-tab="video"]') && !v.finalizing && st.k !== 'view' && ready) { const lat = vvLatest(v); can = !lat || !lat.video; }
  let hb = window.__vsHGen || document.getElementById('vsHGen');
  if (!hb) { hb = document.createElement('button'); hb.type = 'button'; hb.id = 'vsHGen'; hb.className = 'btn-sm vv-gen vs-hgen'; } window.__vsHGen = hb;
  const head = document.querySelector('#vCard .v10-script-head');
  let vh = window.__vsHist || document.getElementById('vsHist');
  if (!vh) { vh = document.createElement('button'); vh.type = 'button'; vh.id = 'vsHist'; vh.className = 'vv-act vs-hist'; vh.dataset.vvbtn = ''; vh.setAttribute('aria-haspopup', 'menu'); vh.innerHTML = VV_HIST; } window.__vsHist = vh;
  if (head) { const ex = head.querySelector('.vs-exp'); if (hb.parentNode !== head || hb.nextElementSibling !== vh || vh.nextElementSibling !== ex) { head.insertBefore(hb, ex); head.insertBefore(vh, ex); } } else if (hb.parentNode !== pTabs) pTabs.appendChild(hb);
  { const tip = 'Version history';   // always on: before the first video it shows the draft
    vh.hidden = !head || !vvUI(); vh.setAttribute('aria-expanded', String(!!v.vvOpen)); vh.classList.toggle('on', !!v.vvOpen);
    if (vh.dataset.tip !== tip) { vh.dataset.tip = tip; vh.setAttribute('aria-label', tip); } }
  const busy = st?.k === 'busy' || !!v.finalizing;
  const why = can ? '' : st?.k === 'view' ? 'Change this version to make a new one, then generate it. Or go back to the latest version.'
    : busy ? 'Generating the video. You can make another after it finishes.'
    : !ready ? `Drafting scenes (${count} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.`
    : 'This video is generated. You can generate again after you edit a scene.';
  const label = busy ? 'Generating…' : 'Generate video';
  if (hb.textContent !== label) hb.textContent = label;
  hb.disabled = !!why; if (why) { hb.dataset.tip = why; hb.setAttribute('aria-description', why); } else { delete hb.dataset.tip; hb.removeAttribute('aria-description'); }
  hb.hidden = !head;   // the button sits at the top of the script
};
document.addEventListener('click', (e) => { if (!e.target.closest?.('#vsHGen')) return; const v = V(); if (!v || v.finalizing) return;
  v.view = null; showTab('video'); generateVideo(); });
function vsExpHTML(v) {   // Download and Export, at the right of the script panel's header
  const st = vvState(v), has = !!st && (st.k === 'ready' || (st.k === 'view' && !!st.x?.file) || (st.k === 'preview' && !!st.f));
  const why = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video first') : v.exporting ? 'Currently exporting video, try again later' : '';
  const dlWhy = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video to enable download') : '';
  const exWhy = why === 'Generate the video first' ? 'Generate the video to enable export' : why;
  return `<div class="vv-dl vs-exp vs-two"><button type="button" class="vv-act" data-vsdl aria-label="Download" data-tip="${esc(dlWhy || 'Download')}" ${dlWhy ? 'aria-disabled="true"' : ''}>${VV_DL}</button>`
    + `<button type="button" class="vv-act" data-vsexp aria-label="Export to Vyond Studio" data-tip="${esc(exWhy || 'Export to Vyond Studio')}" ${exWhy ? 'aria-disabled="true"' : ''}>${VV_EXP}</button></div>`;
}
function vsSlides(v) { return !!v && !vvHasVideo(v) && !v.finalizing; }   // still frames only before the first video; then the player plays it
document.addEventListener('click', (e) => {   // still frames don't play: a click on the picture does nothing
  const t = e.target, v = V(); if (!v || !vsSlides(v) || !t.closest?.('#vp') || t.closest('.vp-bar, .vp-editbtn, .vp-segs, .vp-cover')) return;
  e.stopPropagation();
}, true);
document.addEventListener('click', (e) => {
  const it = e.target.closest?.('#vCard .vs-exp [data-vsdl], #vCard .vs-exp [data-vsexp]'); if (!it) return;
  e.stopPropagation(); e.preventDefault(); const v = V(); if (!v) return;
  if (it.getAttribute('aria-disabled') === 'true') { if (it.dataset.tip) toast(it.dataset.tip); return; }
  const st = vvState(v), x = st?.x?.file ? st.x : st?.f;
  if (it.hasAttribute('data-vsdl')) { if (x) vvDownload(x); else downloadVideo(); return; }
  if (x) vvExport(v, x); else if (v.exporting) toast('Currently exporting video, try again later'); else exportVideo();
}, true);
// After each redraw of the scenes: the storyboard view, the layout, the menu, Generate video and the view toggle follow
const vvActs = (v, count) => {
  renderBoard();   // the storyboard view follows edits
  vvLayout(); vvMenu(v); vsGenSync(v, count);
  const vt = pTabs.querySelector('.p-tab[data-tab="video"]'), h = vvViewHTML(v);
  if (vt) {
    let n = pTabs.querySelector(':scope > .vv-tabview'); if (!n) { n = document.createElement('span'); n.className = 'vv-tabview'; }
    if (n.previousElementSibling !== vt) vt.after(n);
    if (n._h !== h) { n.innerHTML = h; n._h = h; }   // redraw only on change, so a tooltip doesn't flicker
  }
  paneVideo.classList.toggle('vv-viewing', !!v.vvView);
};
// ── While an older version is on screen: the clock button is highlighted, and a snackbar at the bottom of the card names it and
//    says that changes are saved as a new version. Everything stays editable. The top row in the menu goes back to the latest.
const VV_INFO = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.54" fill="currentColor"/><rect x="8.88" y="8.4" width="2.4" height="6.6" rx="1.2" style="fill:var(--color-icon-inverse)"/><circle cx="10.08" cy="6" r="1.35" style="fill:var(--color-icon-inverse)"/></svg>';
let vvSnackNode = null;
// Placed on the next frame, once the view has redrawn: measured during renderVideo the card is short, and a phone's page jumps
const vvSnackPos = () => requestAnimationFrame(() => { const el = vvSnackNode, card = pTabs.closest('.p-card'); if (!el || !card || el.hidden) return;
  const r = card.getBoundingClientRect(); el.style.left = r.left + r.width / 2 + 'px'; el.style.top = Math.min(r.bottom, innerHeight) - 24 + 'px';   /* on a phone the card runs past the screen: stay on screen */ el.style.maxWidth = Math.max(240, Math.min(600, r.width - 48)) + 'px'; });
addEventListener('resize', vvSnackPos);
function vvBanner(v) {
  const st = vvState(v), on = st?.k === 'view' && !!st.x && !paneVideo.hidden;
  document.body.classList.toggle('vv-past', on);
  if (!vvSnackNode) { vvSnackNode = document.createElement('div'); vvSnackNode.className = 'vv-snack'; vvSnackNode.setAttribute('role', 'status'); vvSnackNode.hidden = true; document.body.appendChild(vvSnackNode); }
  const el = vvSnackNode;
  if (!on) { el.hidden = true; el._for = null; clearTimeout(el._t); return; }
  const x = st.x, html = `<span class="vv-snack-ic">${VV_INFO}</span><span class="vv-snack-t">Viewing <strong>${esc(vvName(x))}</strong>. Changes are saved as a new version.</span>`;
  if (el._h !== html) { el.innerHTML = html; el._h = html; }
  if (el._for !== x.n) { el._for = x.n; vvSnackShow(); }   // shown once per version picked, then it goes after 5 seconds
}
// The snackbar shows for 5 seconds, then fades out over 500ms: when an older version opens, and again when a hidden edit control is pressed
const vvSnackShow = () => { const el = vvSnackNode; if (!el) return; clearTimeout(el._t);
  el.classList.remove('out'); el.hidden = false; vvSnackPos();
  el._t = setTimeout(() => { el.classList.add('out'); el._t = setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 500); }, 5000); };
const vvPick = (v, key) => {   // a row in the history: show that version, or go back to the current storyboard
  if (!vvUI() && key !== 'current') return false;
  if (v.finalizing) { toast('The video is still generating'); return false; }
  if (key === 'current') { vvBack(v); return true; }
  const x = (v.vids || []).find(y => String(y.n) === String(key)); if (!x || v.vvView === x.n) return false;
  if (!v.vvView) v.vvCur = { snap: vvSnap(v), base: v.vvBase };
  vvLoad(v, x.snap); v.vvView = x.n;
  setPlaying(false); vvSync(v); renderVideo(); return true;
};
const vvBack = (v) => {
  if (!v.vvView) return;
  const c = v.vvCur; v.vvView = null; v.vvCur = null;
  if (c) { vvLoad(v, c.snap); v.vvBase = c.base; }
  v.finalReady = false; v.genSig = null; setPlaying(false); vvSync(v); renderVideo();
};
const vvRestore = (v, x) => {   // "restore …" in the chat: a copy of an older version becomes the latest
  if (v.vvView !== x.n) { if (!v.vvView) v.vvCur = { snap: vvSnap(v), base: v.vvBase }; vvLoad(v, x.snap); }
  v.vvView = null; v.vvCur = null; v.vvFrom = x.n; vvSave(v);
  setPlaying(false); vvSync(v); renderVideo();
};
const vvRenameSave = (v, n, name) => {
  const x = (v.vids || []).find(y => y.n === n); v.vvRenaming = null; if (!x) return;
  name = name.trim(); if (name === vvStamp(x)) name = '';   // clearing the name, or typing the timestamp, goes back to the timestamp
  if (name !== (x.name || '')) { x.name = name; VersionsAPI.rename(x.n, name); }
  renderThumbs();
};
const vvDownload = (x) => { VersionsAPI.download(x.n); downloadVideo(); };
const vvExport = (v, x) => { if (v.exporting) { toast('Currently exporting video, try again later'); return; } VersionsAPI.exportToStudio(x.n); exportVideo(); };
// The Preview note on the player: close it to its icon; the icon opens it again
document.addEventListener('click', (e) => {
  const v = V(), t = e.target; if (!v) return;
  if (t.closest?.('.vv-prev')) { e.stopPropagation(); const nx = t.closest('[data-closenotice]'), ni = t.closest('[data-opennotice]'); if (nx || (ni && v.noticeOff)) { v.noticeOff = !!nx; document.querySelectorAll('.vv-note').forEach(n => { n.classList.toggle('off', v.noticeOff); n.querySelector('.ni').tabIndex = v.noticeOff ? 0 : -1; n.querySelector('.nx').tabIndex = v.noticeOff ? -1 : 0; }); (v.noticeOff ? document.querySelector('.vv-prev-out .ni') : document.querySelector('.vv-prev-out .nx'))?.focus(); } return; }   // the Preview note: close it to its icon; the icon opens it again   // the player's tag opens the version history; it doesn't play or pause
}, true);
// Chat: "show version 1", "back to current", "show versions", "restore …" (a copy becomes the latest). Other messages are edits.
const vvChat = (text) => {
  if (!vvUI()) return false;   // hidden with the rest of the version history UI
  const v = V(), vids = v?.vids || []; if (!vids.length) return false;
  const say = (html) => { pUser(text); setTimeout(() => pBot(html), 300); return true; };
  const find = (q) => { q = q.trim().replace(/^["“']|["”'.!]$/g, '').toLowerCase(); const m = q.match(/^(?:v|version)\s*(\d+)$/); return vids.find(y => m ? y.n === +m[1] : vvName(y).toLowerCase() === q); };
  const last = vvLatest(v);
  const rn = text.match(/^\s*rename\s+(?:the\s+)?(.+?)\s+(?:to|as)\s+(.+?)\s*$/i);
  if (rn) { const x = find(rn[1]); if (x) { const old = vvName(x); vvRenameSave(v, x.n, rn[2].replace(/^["“']|["”']$/g, '')); return say(`<p>Renamed ${esc(old)} to <strong>${esc(vvName(x))}</strong>.</p>`); } }
  if (/\b(?:list|show|see|what are)\b.*\bversions\b/i.test(text)) return say(`<p>${vids.length} version${vids.length > 1 ? 's' : ''}, newest first:</p><ul>${vids.slice().reverse().map(x => `<li>${esc(vvName(x))}${x === last ? ' (current)' : ''}</li>`).join('')}</ul><p>Open Version history next to Generate video to watch an older one.</p>`);
  const m = text.match(/^\s*(?:please\s+)?(restore|revert\s+to|go\s+back\s+to|back\s+to|switch\s+(?:back\s+)?to|open|view|see|show(?:\s+me)?)\s+(?:the\s+)?(.+?)\s*$/i);
  if (m) {
    const what = m[2].replace(/[.!]$/, '');
    if (/^(?:current|latest)(?:\s+(?:storyboard|version|video))?$/i.test(what)) {
      if (!v.vvView) return say('<p>You’re already on the current version.</p>');
      vvBack(v); return say('<p>Back on the current version.</p>');
    }
    const x = find(what);
    if (x) {
      if (v.finalizing) return say('<p>The video is still generating. Try again when it’s ready.</p>');
      if (/^restore|^revert/i.test(m[1]) && x !== last) { vvRestore(v, x); return say(`<p>Restored ${esc(vvName(x))} as a new version, <strong>${esc(vvName(vvLatest(v)))}</strong>.</p>`); }
      if (x === last) { if (!v.vvView) return say(`<p>You’re already on ${esc(vvName(x))}.</p>`); vvBack(v); return say(`<p>Back on ${esc(vvName(x))}, the current version.</p>`); }
      if (v.vvView === x.n) return say(`<p>You’re already viewing ${esc(vvName(x))}.</p>`);
      vvPick(v, x.n); return say(`<p>Showing ${esc(vvName(x))}. Any change you make is saved as a new version.</p>`);
    }
  }
  return false;   // anything else is an edit request: on an older version, it's saved as a new version
};
// A short fade and lift as new content comes in: switching versions, or between video and storyboard view
const vvFade = (el) => { if (!el || el.hidden) return; el.classList.remove('vv-fade'); void el.offsetWidth; el.classList.add('vv-fade'); };
const vvDocClick = (e) => {
  const v = V(); if (!v) return;
  const t = e.target;
  if (t.closest('[data-sbdlbtn]')) { v.sbDlOpen = !v.sbDlOpen; renderBoard(); if (v.sbDlOpen) document.querySelector('#paneBoard .vv-dlmenu [role="menuitem"]')?.focus(); return; }
  if (v.sbDlOpen) { v.sbDlOpen = false; renderBoard(); }   // any other click closes the storyboard's Export menu
  const offItem = t.closest('.vv-dlmenu [aria-disabled="true"]'); if (offItem) { toast(offItem.title); return; }
  if (t.closest('[data-vvscript]')) {   // plain-text script of the storyboard on screen (stand-in for the real export)
    const txt = v.scenes.map((sc, i) => { const r = sc.versions[sc.cur]; return `Scene ${i + 1} — ${sc.title} (${sc.dur}s)\nScript: ${r.script}\nOn-screen:\n${String(r.onscreen || '').split('\n').map(x => `• ${x}`).join('\n')}`; }).join('\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'storyboard.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return;
  }
  if (t.closest('[data-vvexpnow]')) { const st = vvState(v), x = st?.x?.file ? st.x : st?.f; if (x) vvExport(v, x); else if (v.exporting) toast('Currently exporting video, try again later'); else exportVideo(); return; }
  const btn = t.closest('[data-vvbtn]'), pick = !t.closest('[data-vvrename]') && t.closest('[data-vvpick]');
  if (btn) { v.vvOpen = !v.vvOpen; v.vvRenaming = null; renderThumbs(); if (v.vvOpen) { vvPosMenu(); document.querySelector('.vv-menu .vv-item')?.focus(); } return; }
  if (pick) { v.vvOpen = false; vvPick(v, pick.dataset.vvpick); renderThumbs(); vvFade(paneVideo); return; }
  const rn = t.closest('[data-vvrename]'); if (rn) { e.stopPropagation(); v.vvRenaming = +rn.dataset.vvrename; renderThumbs(); const inp = document.querySelector('.vv-ren'); inp?.focus(); inp?.select(); return; }
  let shut = false;
  if (v.vvOpen && !t.closest('.vv-menu') && !t.closest('#vsHGen')) {   // Generate video keeps the menu open: the Draft turns into Generating… in place
     const ren = document.querySelector('.vv-ren'); if (ren) vvRenameSave(v, +ren.dataset.vvren, ren.value); v.vvOpen = false; shut = true; }
  if (shut) renderThumbs();
};
document.addEventListener('click', vvDocClick);
document.addEventListener('keydown', (e) => {
  const v = V(); if (!v) return;
  const ren = e.target.closest?.('.vv-ren');
  if (ren && e.key === 'Enter') { e.preventDefault(); vvRenameSave(v, +ren.dataset.vvren, ren.value); document.querySelector(`.vv-menu [data-vvrename="${ren.dataset.vvren}"]`)?.closest('.vv-row')?.querySelector('.vv-item')?.focus(); return; }
  if (ren && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); v.vvRenaming = null; renderThumbs(); return; }
  if (e.key === 'Escape' && v.vvOpen) { v.vvOpen = false; renderThumbs(); vvTagBtn()?.focus(); return; }
  if (e.key === 'Escape' && v.sbDlOpen) { v.sbDlOpen = false; renderBoard(); document.querySelector('[data-sbdlbtn]')?.focus(); }
}, true);
