// ── Video versions: a versions menu left of Generate video ──
// Rules (docs/VERSIONS.md):
//  · Every Generate video saves a version: the whole storyboard (every scene's take, script, on-screen text, voice, look) plus music.
//  · A version's number names its storyboard. Generating a storyboard that matches a version re-renders that version (same number);
//    generating anything else makes the next number, noting the version it came from. Versions are never overwritten or deleted.
//  · The Draft is the storyboard you are editing when it matches no version. There is one Draft.
//  · Switching to a version loads its storyboard. Download and export need its rendered file. Only the latest generated version has one,
//    so an older version is generated again first. Editing doesn't remove the file: while you edit, Export still offers the latest video.
// VERSIONS-API:START — the backend connects here. The UI calls only these; the prototype keeps everything in memory.
//   list(projectId)                 GET   /projects/:id/versions        → [{ id, n, name, createdAt, renderedAt, from, storyboard, fileUrl }]
//   create(projectId, version)      POST  /projects/:id/versions        Generate video on a storyboard that matches no version (starts a render)
//   rerender(projectId, versionId)  POST  /versions/:id/render          Generate video on a storyboard that matches a version
//   rename(versionId, name)         PATCH /versions/:id { name }
//   download(versionId)             GET   /versions/:id/file            → signed URL; only versions with a file
//   exportToStudio(versionId)       POST  /versions/:id/export          one export at a time
// Set window.TURBO_VERSIONS_API to an object with these methods to replace the in-memory one.
const VersionsAPI = window.TURBO_VERSIONS_API || {
  list: async () => V()?.vids || [],
  create: async () => {}, rerender: async () => {}, rename: async () => {},
  download: async () => null, exportToStudio: async () => {},
  keepsOldFiles: false,   // only the latest generated version keeps its file. An older version is generated again to download or export it
};
// VERSIONS-API:END
const vvSnap = (v) => v.scenes.map(s => { const { note, ...t } = verOf(s); return JSON.parse(JSON.stringify(t)); });
const vvKey = (v, snap = vvSnap(v)) => JSON.stringify([snap, v.musicName || S?.answers?.music || ''])
const vvName = (x) => x.name || `Version ${x.n}`;
const vvShown = (v) => (!v.scenes.some(s => s.draft) && (v.vids || []).find(x => x.key === vvKey(v))) || null;
// When a version was generated: Just now · 12 min ago · Today, 11:09 AM · Yesterday, 4:30 PM · Monday, 9:15 AM (this week)
// · Dec 2, 11:09 AM (this year) · Dec 2, 2025 (older). The full date and time is in the row's tooltip.
const vvTime = (at) => {
  const d = new Date(at), now = new Date(), mins = Math.floor((now - d) / 60000);
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const day0 = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day0(now) - day0(d)) / 864e5);
  if (mins < 1) return 'Just now';
  if (days === 0 && mins < 60) return `${mins} min ago`;
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  if (days < 7) return `${d.toLocaleDateString([], { weekday: 'long' })}, ${time}`;
  if (d.getFullYear() === now.getFullYear()) return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};
const vvFull = (at) => new Date(at).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const vvRecord = (v) => {   // after Generate video
  const vids = (v.vids ||= []), key = vvKey(v), now = Date.now();
  let x = vids.find(y => y.key === key), again = !!x;
  if (x) { x.renderedAt = now; VersionsAPI.rerender(S.projectId, x.n); }
  else { x = { n: vids.length + 1, name: '', at: now, renderedAt: now, from: v.vvBase ?? null, key, snap: vvSnap(v), music: v.musicName }; vids.push(x); VersionsAPI.create(S.projectId, x); }
  if (!VersionsAPI.keepsOldFiles) vids.forEach(y => { y.file = false; });
  x.file = true; v.vvBase = x.n; v.vvDraft = null;
  return Object.assign({}, x, { again });
};
const vvSync = (v) => {   // download follows the file of the version on screen
  if (v.finalizing) return;
  if (!v.vids?.length && v.finalReady && v.legacy) { vvRecord(v); return; }   // an older video that was already generated counts as Version 1
  const x = vvShown(v); if (!x) return;
  v.vvBase = x.n;
  if (x.file) { v.finalReady = true; v.genSig = genSig(v); } else { v.finalReady = false; v.genSig = null; }
};
const vvLoad = (v, snap) => v.scenes.forEach((s, i) => {   // puts a saved storyboard back, reusing a take that matches
  const want = JSON.stringify(snap[i]); s.draft = null;
  const k = s.versions.findIndex(t => { const { note, ...r } = t; return JSON.stringify(r) === want; });
  if (k >= 0) s.cur = k; else { s.versions.push({ ...JSON.parse(want), note: 'Restored' }); s.cur = s.versions.length - 1; }
});
const VV_CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const VV_PEN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M20.2419 3.75808C19.5645 3.08064 18.4661 3.08064 17.7887 3.75808L16.0775 5.46927L18.5307 7.92251L20.2419 6.21132C20.9194 5.53388 20.9194 4.43552 20.2419 3.75808ZM17.4701 8.98317L15.0168 6.52994L3.94863 17.5981L3.42431 20.5757L6.40186 20.0514L17.4701 8.98317ZM16.728 2.69742C17.9913 1.43419 20.0394 1.43419 21.3026 2.69742C22.5658 3.96065 22.5658 6.00875 21.3026 7.27198L7.29524 21.2793C7.18637 21.3882 7.04662 21.4609 6.89498 21.4876L2.63008 22.2386C2.38915 22.2811 2.14266 22.2033 1.96968 22.0303C1.7967 21.8573 1.71895 21.6109 1.76137 21.3699L2.51238 17.105C2.53909 16.9534 2.61181 16.8136 2.72069 16.7048L16.728 2.69742Z"/></svg>';   // from the design's icon set
const VV_DL = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M21.75 21.75C21.75 22.1642 21.4142 22.5 21 22.5L3 22.5C2.58579 22.5 2.25 22.1642 2.25 21.75C2.25 21.3358 2.58579 21 3 21L21 21C21.4142 21 21.75 21.3358 21.75 21.75ZM12.5426 18.2637C12.2645 18.4954 11.8605 18.4954 11.5824 18.2637L6.70736 14.2012C6.38916 13.936 6.34616 13.4631 6.61133 13.1449C6.87651 12.8267 7.34943 12.7837 7.66764 13.0488L11.3125 16.0862L11.3125 2.25C11.3125 1.83579 11.6483 1.5 12.0625 1.5C12.4767 1.5 12.8125 1.83579 12.8125 2.25L12.8125 16.0862L16.4574 13.0488C16.7756 12.7837 17.2485 12.8267 17.5137 13.1449C17.7788 13.4631 17.7358 13.936 17.4176 14.2012L12.5426 18.2637Z"/></svg>';   // from the design's icon set
const VV_EXP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M7.5498 13.633C7.5498 13.2188 7.88559 12.883 8.2998 12.883H13.8839L12.4595 11.4644C12.166 11.1721 12.1651 10.6972 12.4574 10.4038C12.7497 10.1103 13.2245 10.1093 13.518 10.4016L16.2291 13.1016C16.3704 13.2423 16.4498 13.4336 16.4498 13.633C16.4498 13.8324 16.3704 14.0237 16.2291 14.1644L13.518 16.8644C13.2245 17.1567 12.7497 17.1557 12.4574 16.8623C12.1651 16.5688 12.166 16.0939 12.4595 15.8016L13.8839 14.383H8.2998C7.88559 14.383 7.5498 14.0472 7.5498 13.633Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M4 4.25C3.58579 4.25 3.25 4.58579 3.25 5V19C3.25 19.4142 3.58579 19.75 4 19.75H20C20.4142 19.75 20.75 19.4142 20.75 19V7.83333C20.75 7.41912 20.4142 7.08333 20 7.08333H11.8502C11.1 7.08333 10.3992 6.7095 9.98144 6.08648L8.97275 4.58229C8.83348 4.37461 8.59988 4.25 8.34984 4.25H4ZM1.75 5C1.75 3.75736 2.75736 2.75 4 2.75H8.34984C9.09997 2.75 9.80077 3.12384 10.2186 3.74686L11.2273 5.25105C11.3665 5.45872 11.6001 5.58333 11.8502 5.58333H20C21.2426 5.58333 22.25 6.59069 22.25 7.83333V19C22.25 20.2426 21.2426 21.25 20 21.25H4C2.75736 21.25 1.75 20.2426 1.75 19V5Z"/></svg>';   // Transferred File (Transferred Folder), from the design: Export to Vyond Studio
 // version history
const VV_RESTORE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
const VV_GRID = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.75 15C12.75 13.7574 13.7574 12.75 15 12.75H20.25C21.4926 12.75 22.5 13.7574 22.5 15V20.25C22.5 21.4926 21.4926 22.5 20.25 22.5H15C13.7574 22.5 12.75 21.4926 12.75 20.25V15ZM15 14.25C14.5858 14.25 14.25 14.5858 14.25 15V20.25C14.25 20.6642 14.5858 21 15 21H20.25C20.6642 21 21 20.6642 21 20.25V15C21 14.5858 20.6642 14.25 20.25 14.25H15Z"/><path fill-rule="evenodd" d="M1.5 3.75C1.5 2.50736 2.50736 1.5 3.75 1.5H9C10.2426 1.5 11.25 2.50736 11.25 3.75V9C11.25 10.2426 10.2426 11.25 9 11.25H3.75C2.50736 11.25 1.5 10.2426 1.5 9V3.75ZM3.75 3C3.33579 3 3 3.33579 3 3.75V9C3 9.41421 3.33579 9.75 3.75 9.75H9C9.41421 9.75 9.75 9.41421 9.75 9V3.75C9.75 3.33579 9.41421 3 9 3H3.75Z"/><path fill-rule="evenodd" d="M1.5 15C1.5 13.7574 2.50736 12.75 3.75 12.75H9C10.2426 12.75 11.25 13.7574 11.25 15V20.25C11.25 21.4926 10.2426 22.5 9 22.5H3.75C2.50736 22.5 1.5 21.4926 1.5 20.25V15ZM3.75 14.25C3.33579 14.25 3 14.5858 3 15V20.25C3 20.6642 3.33579 21 3.75 21H9C9.41421 21 9.75 20.6642 9.75 20.25V15C9.75 14.5858 9.41421 14.25 9 14.25H3.75Z"/><path fill-rule="evenodd" d="M12.75 3.75C12.75 2.50736 13.7574 1.5 15 1.5H20.25C21.4926 1.5 22.5 2.50736 22.5 3.75V9C22.5 10.2426 21.4926 11.25 20.25 11.25H15C13.7574 11.25 12.75 10.2426 12.75 9V3.75ZM15 3C14.5858 3 14.25 3.33579 14.25 3.75V9C14.25 9.41421 14.5858 9.75 15 9.75H20.25C20.6642 9.75 21 9.41421 21 9V3.75C21 3.33579 20.6642 3 20.25 3H15Z"/></svg>';
const VV_PLAYSQ = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M6.3 17.95C5.66487 17.95 5.15 18.4649 5.15 19.1C5.15 19.7351 5.66487 20.25 6.3 20.25C6.93513 20.25 7.45 19.7351 7.45 19.1C7.45 18.4649 6.93513 17.95 6.3 17.95ZM3.75763 18.35C4.08111 17.2517 5.09693 16.45 6.3 16.45C7.50307 16.45 8.51889 17.2517 8.84237 18.35L21.5 18.35C21.9142 18.35 22.25 18.6858 22.25 19.1C22.25 19.5142 21.9142 19.85 21.5 19.85L8.84237 19.85C8.51889 20.9483 7.50307 21.75 6.3 21.75C5.09693 21.75 4.08111 20.9483 3.75763 19.85H2.5C2.08579 19.85 1.75 19.5142 1.75 19.1C1.75 18.6858 2.08579 18.35 2.5 18.35H3.75763Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M2.75005 4.5C2.75005 3.25736 3.75741 2.25 5.00005 2.25H19C20.2427 2.25 21.25 3.25736 21.25 4.5V13C21.25 14.2426 20.2427 15.25 19 15.25H5.00005C3.75741 15.25 2.75005 14.2426 2.75005 13V4.5ZM5.00005 3.75C4.58584 3.75 4.25005 4.08579 4.25005 4.5V13C4.25005 13.4142 4.58584 13.75 5.00005 13.75H19C19.4143 13.75 19.75 13.4142 19.75 13V4.5C19.75 4.08579 19.4143 3.75 19 3.75H5.00005Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M10.1187 5.85419C10.3472 5.71928 10.6299 5.71512 10.8622 5.84325L14.8622 8.04913C15.0995 8.17998 15.2478 8.42864 15.25 8.6996C15.2523 8.97056 15.1082 9.22167 14.8732 9.35648L10.8732 11.6506C10.6411 11.7837 10.3556 11.7831 10.1241 11.649C9.89259 11.5149 9.75005 11.2676 9.75005 11V6.5C9.75005 6.23468 9.89023 5.9891 10.1187 5.85419ZM11.25 7.77009V9.70526L12.9702 8.7187L11.25 7.77009Z"/></svg>';   // Icon Library: Video Playback
 // storyboard view
const VV_CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
// The storyboard you work on. While an older version is on screen (read-only), it waits in v.vvCur.
const vvCurKey = (v) => v.vvView ? (v.vvCur ? vvKey(v, v.vvCur.snap) : null) : (v.scenes.some(s => s.draft) ? null : vvKey(v));
const vvCurrent = (v) => { const k = vvCurKey(v); return (k && (v.vids || []).find(x => x.key === k)) || null; };
// What the page is showing:  view (an older version, read-only) · busy (generating) · ready (a generated video) · preview (not generated yet)
const vvState = (v) => {
  if (!v || S?.demoBrief) return null;
  if (v.vvView) return { k: 'view', x: (v.vids || []).find(y => y.n === v.vvView) };
  if (v.finalizing) return { k: 'busy' };
  const shown = vvShown(v);
  if (shown && shown.file) return { k: 'ready', x: shown };
  if (v.finalReady && v.legacy) return { k: 'ready' };
  return { k: 'preview', x: shown, f: (v.vids || []).find(y => y.file) || null };   // not generated yet (or its file is gone); f is the latest video, still exportable
};
// ── Version history: the clock button left of the main button. The Current badge marks the storyboard you work on;
// the tick marks what is on screen. Picking another version shows it read-only, with Restore.
// A draft is named for the version it becomes when generated: Version 2 draft (V.2 draft on the player's tag). Before any version: Draft.
const vvDraftN = (v) => (v.vids || []).length + 1;
const vvDraftName = (v, short) => (v.vids || []).length ? (short ? `V.${vvDraftN(v)} draft` : `Version ${vvDraftN(v)} draft`) : 'Draft';
const vvMenuHTML = (v) => {
  const vids = v.vids || [], cur = vvCurrent(v), onN = v.vvView || cur?.n || null;
  const tick = (on) => `<span class="vv-tick" aria-hidden="true">${on ? VV_CHECK : ''}</span>`;
  const badge = '<span class="vv-badge">Current</span>';
  // The whole row picks the version (a full-size button behind the content); the pencil sits on top
  const row = (x) => {
    const on = onN === x.n, isCur = cur === x, ren = v.vvRenaming === x.n;
    const sub = `${x.name ? `Version ${x.n} · ` : ''}${vvTime(x.renderedAt || x.at)}`;
    return `<div class="vv-row${on ? ' on' : ''}${ren ? ' ren' : ''}" title="Generated ${esc(vvFull(x.renderedAt || x.at))}">`
      + (ren ? '' : `<button type="button" class="vv-item" role="menuitemradio" aria-checked="${on}" data-vvpick="${x.n}" aria-label="${esc(vvName(x))}${isCur ? ', current' : ''}, ${esc(sub)}"></button>`)
      + tick(on)
      + `<span class="vv-txt">${ren ? `<input class="vv-ren" data-vvren="${x.n}" value="${esc(vvName(x))}" maxlength="40" aria-label="Name for Version ${x.n}"><span class="vv-sub">Enter to save · Esc to cancel</span>`
          : `<span class="vv-line"><span class="vv-name" data-vvpick="${x.n}"><span class="vv-nm">${esc(vvName(x))}</span><button type="button" class="vv-ic vv-pen" data-vvrename="${x.n}" aria-label="Rename ${esc(vvName(x))}" title="Rename">${VV_PEN}</button></span>${isCur ? badge : ''}</span><span class="vv-sub" aria-hidden="true">${esc(sub)}</span>`}</span></div>`;
  };
  // The storyboard you work on, when it has changes that were never generated
  const top = cur ? '' : `<div class="vv-row${v.vvView ? '' : ' on'}"><button type="button" class="vv-item" role="menuitemradio" aria-checked="${!v.vvView}" data-vvpick="current" aria-label="${vvDraftName(v)}, current, not generated yet"></button>${tick(!v.vvView)}<span class="vv-txt"><span class="vv-line"><span class="vv-name"><span class="vv-nm">${vvDraftName(v)}</span></span>${badge}</span><span class="vv-sub" aria-hidden="true">Not generated yet</span></span></div>`;
  // Drafts kept from earlier edits, newest first
  const drafts = (v.vvDrafts || []).slice().reverse().map(d => `<div class="vv-row" title="Edited ${esc(vvFull(d.at))}"><button type="button" class="vv-item" role="menuitemradio" aria-checked="false" data-vvpick="d${d.id}" aria-label="${vvDraftName(v)}, not generated, edited ${esc(vvTime(d.at))}"></button>${tick(false)}<span class="vv-txt"><span class="vv-line"><span class="vv-name"><span class="vv-nm">${vvDraftName(v)}</span></span></span><span class="vv-sub" aria-hidden="true">Not generated · edited ${esc(vvTime(d.at).replace(/^\w/, c => c.toLowerCase()))}</span></span></div>`).join('');
  return `<div class="vv-menu" role="menu" aria-label="Version history" ${v.vvOpen ? '' : 'hidden'}><div class="vv-mhd" aria-hidden="true">Version history</div>${top}${drafts}${vids.slice().reverse().map(row).join('')}</div>`;
};
// ── The main button says where you are: Generate video → Generating… → Export (Download video, Export to Vyond Studio)
const vvActHTML = (v, count) => {
  const st = vvState(v); if (!st) return '';
  // Version history opens from the player's tag (Preview | V.1 video ▾), not from this row
  // Download (a menu: the video, the script) and Export to Vyond Studio are two icon buttons, always there.
  // The video and the export work only on a generated video that is on screen; the script always downloads.
  const dl = (hasVideo) => {
    const off = (why) => why ? `aria-disabled="true" title="${why}"` : '';
    const noVid = hasVideo ? '' : st.k === 'busy' ? 'The video is still generating' : 'Generate the video first';
    const noExp = noVid || (v.exporting ? 'Currently exporting video, try again later' : '');
    return `<button type="button" class="vv-act" data-vvdlnow ${noVid ? 'aria-disabled="true"' : ''} aria-label="${noVid ? (st.k === 'busy' ? `Download video. ${noVid}` : 'Download video. Generate the video to enable download') : vsDlTip(v)}" data-tip="${noVid ? (st.k === 'busy' ? `Download video · ${noVid}` : 'Generate the video to enable download') : vsDlTip(v)}">${VV_DL}</button>`
      + `<button type="button" class="vv-act" data-vvexpnow ${noExp ? 'aria-disabled="true"' : ''} aria-label="Export to Vyond Studio (Beta)${noExp ? `. ${noVid ? 'Generate the video to enable export' : noExp}` : ''}" data-tip="${noExp ? (noVid && st.k !== 'busy' ? 'Generate the video to enable export' : `Export to Vyond Studio (Beta) · ${noExp}`) : 'Export to Vyond Studio (Beta)'}">${VV_EXP}</button>`;   // one button, on and off with Download; Export storyboard lives in the storyboard view
  };
  let main;
  // Both buttons are always there. Generate video works only when there is something to generate: a draft (edits not
  // generated yet) or an older version whose file is gone. On a generated video it's off.
  const gen = (why, done) => { const wait = !why && count !== v.scenes.length; why ||= wait ? `Drafting scenes (${count} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.` : '';
    return `<button type="button" class="btn-sm vv-gen" data-genvideo ${why ? `disabled data-tip="${why}" aria-description="${why}"` : 'title=""'}>Generate video</button>`; };   // Generated once the video on screen is rendered
  if (st.k === 'view') main = dl(!!st.x?.file);   // an older version has no file: generate it again to download it
  else if (st.k === 'busy') main = dl(false);
  else if (st.k === 'ready') main = dl(true);
  else main = dl(!!st.f);   // edits pending: Download and Export use the last generated video   // a draft: the latest video is exported from the version history
  const board = v.view === 'board';
  // Video view / storyboard (grid) view: a segmented control next to the Video tab, video view first and on by default
  const seg = (k, on, label, ic) => `<button type="button" class="vv-act vv-seg-b${on ? ' on' : ''}" data-sbtoggle data-sbview="${k}" aria-pressed="${on}" aria-label="${label}" data-tip="${label}">${ic}</button>`;
  const view = `<span class="vv-seg" role="group" aria-label="View">${seg('video', !board, 'Video view', VV_PLAYSQ)}${seg('board', board, 'Storyboard view', VV_GRID)}</span>`;
  v._vvViewH = view;   // the storyboard view button sits next to the Video tab
  return main;
};
// One element for the buttons, kept even when the script panel redraws around it
let vvActNode = null;
const vvActEl = () => { if (!vvActNode) { vvActNode = document.createElement('div'); vvActNode.className = 'p-tabact'; } return vvActNode; };
const vvPlaceActs = () => {
  const act = vvActNode; if (!act || !act._vvH || !S?.video || S.demoBrief) return;
  const vc = document.getElementById('vCard');
  const inPanel = vc && !document.querySelector('.v3-bar') && !paneVideo.hidden && matchMedia('(min-width:901px)').matches;
  // narrow video area: the script sits below the video, and a handle between them sets the split
  const stacked = inPanel && (document.getElementById('pScroll')?.clientWidth || 9999) <= 960, vpEl = document.getElementById('vp');
  let sp = paneVideo.querySelector(':scope > .vv-split');
  if (stacked && vpEl) { if (!sp) { sp = document.createElement('div'); sp.className = 'vv-split'; sp.tabIndex = 0; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'horizontal'); sp.setAttribute('aria-label', 'Resize video and script'); sp.title = 'Drag to resize'; sp.innerHTML = '<span class="vv-grip" aria-hidden="true"></span>'; } if (sp.nextElementSibling !== vc) vc.before(sp); }
  else if (sp) sp.remove();
  if (stacked && vpEl && !paneVideo._vvUser) { try { vvSetPH(1e4); const ls = vc.querySelector('.v10-script-list'), lh = ls ? ls.getBoundingClientRect().height : 999; if (lh < 200) vvSetPH(vpEl.getBoundingClientRect().height - (200 - lh)); } catch (_) {} }   // as large as it can be while about two scenes of the script still show
  if (inPanel) { if (vc.firstElementChild !== act) vc.prepend(act); }
  else if (act.parentNode !== pTabs) pTabs.appendChild(act);
};
const vvCardObs = new MutationObserver(vvPlaceActs);
new MutationObserver(() => { const vc = document.getElementById('vCard'); if (vc && !vc._vvObs) { vc._vvObs = 1; vvCardObs.observe(vc, { childList: true }); } vvPlaceActs(); }).observe(paneVideo, { childList: true });
addEventListener('resize', vvPlaceActs);
{ const ps = document.getElementById('pScroll'); if (ps && window.ResizeObserver) new ResizeObserver(() => vvPlaceActs()).observe(ps); }
{ let q = 0; new MutationObserver(() => { if (q || !vvActNode || vvActNode.isConnected) return; q = requestAnimationFrame(() => { q = 0; vvPlaceActs(); }); }).observe(paneVideo, { childList: true, subtree: true }); }   // the player redraws: put the buttons back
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
  if (m.style.top !== t) m.style.top = t; if (m.style.left !== l) m.style.left = l; m.style.right = 'auto'; { const w = m.classList.contains('vs-strip') ? vp.offsetWidth - 32 + 'px' : ''; if (m.style.width !== w) m.style.width = w; }   /* Version 4: the strip spans the player */ if (m.style.getPropertyValue('--vv-note-max') !== mw) m.style.setProperty('--vv-note-max', mw);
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
  const tip = src.querySelector('.vv-prev-tip')?.textContent || '', h = src.innerHTML.replace(/vvpt\d+/g, 'vvptm').replace(/(<span class="vv-prev-tip"[^>]*>)[^<]*/, '$1');
  { const k = h.replace(/ tabindex="-?\d+"/g, ''); if (m._h !== k) { m.innerHTML = h; m._h = k; } }   // rebuilt only when the tag itself changes; a new tooltip text is swapped in place, so it doesn't blink
  const mt = m.querySelector('.vv-prev-tip'); if (mt && mt.textContent !== tip) mt.textContent = tip;
  vvTagPos();
  if (vvTagW.ro?.el !== vp) { vvTagW.ro?.disconnect(); vvTagW.ro = new ResizeObserver(vvTagPos); vvTagW.ro.el = vp; vvTagW.ro.observe(vp); vvTagW.ro.observe(vp.parentNode); }
};
new MutationObserver(vvTagW).observe(paneVideo, { childList: true, subtree: true });
// The version history menu: one node on the page, opened under its button right of the Preview tab
const vvTagBtn = () => [...document.querySelectorAll('#pTabs [data-vvbtn]')].find(b => b.offsetParent);
let vvMenuNode = null;
const vvPosMenu = () => {
  const m = vvMenuNode, v = V(); if (!m || !v) return;
  const b = v.vvOpen && vvTagBtn();
  if (v.vvOpen && !b) { v.vvOpen = false; renderThumbs(); return; }
  if (!b) return;
  const r = b.getBoundingClientRect();
  const mh = m.firstElementChild?.offsetHeight || 0, below = r.bottom + 6 + mh <= innerHeight - 8;   // opens upward when it doesn't fit below
  const mw = m.firstElementChild?.offsetWidth || 320;   // left-aligned with its button, kept on screen
  m.style.top = (below ? r.bottom + 6 : Math.max(8, r.top - 6 - mh)) + 'px'; m.style.left = Math.max(12, Math.min(r.left, innerWidth - 12 - mw)) + 'px'; m.style.right = 'auto';
};
addEventListener('resize', vvPosMenu); addEventListener('scroll', vvPosMenu, true);
const vvMenu = (v) => {
  if (!vvMenuNode) { vvMenuNode = document.createElement('div'); vvMenuNode.className = 'vv vv-pm'; document.body.appendChild(vvMenuNode); }
  const h = vvMenuHTML(v); if (vvMenuNode._h !== h) { vvMenuNode.innerHTML = h; vvMenuNode._h = h; }
  if (v.vvOpen) requestAnimationFrame(vvPosMenu);
};
// ── What changed since the video was generated, per scene
const VS_INFO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25v3.5"/><circle cx="8" cy="5.1" r=".2" fill="currentColor"/></svg>';
const vsLast = (v) => (v.vids || []).find(x => x.file) || (v.vids || []).slice(-1)[0] || null;   // the video people have now
const vsEdited = (v) => { const x = vsLast(v); if (!x) return v.scenes.map((sc, i) => sc._ed ? i : -1).filter(i => i >= 0);
  return v.scenes.map((sc, i) => { const { note, ...t } = verOf(sc); return JSON.stringify(t) !== JSON.stringify(x.snap[i]) ? i : -1; }).filter(i => i >= 0); };
const vsNote = (v, i) => {
  if (!(v.vids || []).length) { if (v.finalReady && v.legacy) return ''; const l = pendingSceneLabel(v, v.scenes[i]); return /lip-sync not generated$/i.test(l) ? { k: 'lip', t: 'Lip-sync will be added after generating video.' } : ''; }   // only scenes with a presenter   // before the first video: what the clip is missing
  return '';   // after a video, edited scenes show only their Edited tag in the script
};
const vsDlTip = (v) => { const n = (v.vids || []).length ? vsEdited(v).length : 0;
  return n ? `Downloads your current video, without your ${n === 1 ? 'edit' : `${n} edits`}` : 'Download video'; };
const vsGenSync = (v, count) => {
  const wrap = document.querySelector('.p-composer-wrap'), box = document.getElementById('pEditBox'); if (!wrap || !box) return;
  let el = document.getElementById('vsGen');
  if (!el) { el = document.createElement('div'); el.id = 'vsGen'; el.className = 'vs-gen'; el.setAttribute('role', 'status'); el.hidden = true; }
  if (el.nextElementSibling !== box) box.before(el);
  const st = vvState(v), ready = count === v.scenes.length;
  let msg = '';
  if (st && !S.demoBrief && pTabs.querySelector('[data-tab="video"]') && !v.finalizing && st.k !== 'view' && ready) {
    if (!(v.vids || []).length) { if (!(v.finalReady && v.legacy)) msg = 'Your storyboard is ready.'; }
    else { const n = vsEdited(v).length; if (n) msg = `You’ve edited ${n === 1 ? '1 scene' : `${n} scenes`}.`; }
  }
  const h = msg ? `<span class="vs-gen-t">${msg}</span><button type="button" class="btn-sm vs-gen-b" data-genvideo>Generate video</button>` : '';
  if (el._h !== h) { if (h) el.innerHTML = h; el._h = h; }
  el.hidden = true; document.body.classList.remove('vs-gen-on');   // the strip above the chat input is off for now: Generate video is in the tab row
  // the same action at the right end of the tab row, always there on the Storyboard tab (off with a reason when there is nothing to generate)
  let hb = window.__vsHGen || document.getElementById('vsHGen');
  if (!hb) { hb = document.createElement('button'); hb.type = 'button'; hb.id = 'vsHGen'; hb.className = 'btn-sm vv-gen vs-hgen'; } window.__vsHGen = hb;
  const head = document.querySelector('#vCard .v10-script-head');
  if (head) { const ex = head.querySelector('.vs-exp'); if (hb.parentNode !== head || hb.nextElementSibling !== ex) head.insertBefore(hb, ex); } else if (hb.parentNode !== pTabs) pTabs.appendChild(hb);
  const busy = st?.k === 'busy' || !!v.finalizing;
  const why = msg ? '' : busy ? 'Generating the video. You can make another after it finishes.'
    : !ready ? `Drafting scenes (${count} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.`
    : 'This video is generated. You can generate again after you edit a scene.';
  const label = busy ? 'Generating…' : 'Generate video';
  if (hb.textContent !== label) hb.textContent = label;
  hb.disabled = !!why; if (why) { hb.dataset.tip = why; hb.setAttribute('aria-description', why); } else { delete hb.dataset.tip; hb.removeAttribute('aria-description'); }
  hb.hidden = !head;   // the button sits at the top of the script
  vsAskSync(v, '');   // no Generate video question in the chat
  vsFoldSync(v);
};
// Generate video as a question in the chat. Asked when the storyboard is first ready, and again after each script edit;
// after a video is generated nothing is asked until the script is edited again. "Keep editing" waits for the next edit.
const vsAskSync = (v, msg) => {
  clearTimeout(vsAskSync._t);
  vsAskSync._t = setTimeout(() => {
    if (v !== V()) return;
    const live = pStream.querySelector('.p-ask[data-vsask]:not(.is-done)');
    if (S.demoBrief || !pTabs.querySelector('.p-tab[data-tab="video"]')) msg = '';   // only once the first storyboard is made
    if (!msg) { live?.closest('.p-bot')?.remove(); return; }   // generating or nothing to generate: an unanswered question goes away
    if (pStream.querySelector('.p-task.busy') || v.scenes.some(sc => sc.state !== 'idle')) { vsAskSync(v, msg); return; }   // after the work and its reply
    const sig = genSig(v), edited = msg.startsWith('You’ve');
    // after the first video, an edit asks to regenerate the storyboard first, then to update the video
    const stage = 'vid', key = sig + '#' + stage;
    if (live) { if (live.dataset.key === key) return; live.closest('.p-bot')?.remove(); }   // edited since: ask again at the bottom
    else if (v._askSig === key) return;   // already answered for this script
    const again = !!live || !!v._askSig;
    const Q = stage === 'sb'
      ? ['Regenerate the storyboard?', `${msg} Regenerate the storyboard to include your edits, or keep editing.`, 'Regenerate storyboard', 'data-vsregen']
      : edited ? ['Update the video?', 'Your storyboard is updated. Generate the video again to include your edits, or keep editing.', 'Generate video', 'data-vsgen']
      : ['Generate the video?', again ? 'You’ve edited the script. Generate the video now, or keep editing.' : 'Your video clips are ready. Generate the full video now, or keep editing the script first.', 'Generate video', 'data-vsgen'];
    if (Q[3] === 'data-vsgen' && ((v.vids || []).length || v.finalReady)) { Q[0] = 'Regenerate video'; Q[1] = 'Your edits aren’t in the video yet. Regenerate it to include them, or keep editing.'; Q[2] = 'Regenerate video'; }
    const card = pBot(`<div class="p-ask" data-vsask><div class="pa-tx"><p class="pa-q">${Q[0]}</p><p class="pa-s"></p></div><div class="pa-act"><button type="button" class="btn-line" data-vskeep>Keep editing</button><button type="button" class="btn-sm" ${Q[3]}>${Q[2]}${Q[3] === 'data-vsgen' ? `<span class="pa-cost" aria-label="uses ${(window.TURBO_VIDEO_COST?.(v) ?? v.scenes.length * 100).toLocaleString('en-US')} credits"><svg class="pa-coin" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" fill="url(#gcCoinA)"/><path fill="#fff" fill-rule="evenodd" clip-rule="evenodd" d="M8.03634 4.02254C7.94296 3.97897 7.83242 3.99979 7.76097 4.0744C7.68952 4.14901 7.67284 4.26103 7.71942 4.35348C8.12109 5.20777 8.1522 6.18401 7.82007 7.05341C7.71354 7.33229 7.42413 7.52405 7.1427 7.42446C6.55851 7.21773 5.78357 6.82821 5.44214 7.34536C5.12751 7.82191 4.96722 8.39777 5.0056 8.99174C5.00596 10.6533 6.34315 12 7.99254 12C9.63255 11.9777 10.9567 10.6438 10.9788 8.99174C11.1756 6.86689 9.98585 4.85775 8.03634 4.02254Z"/><path fill="#EF8E38" d="M8.01672 1.87036C10.1073 1.87042 11.9683 2.84955 13.1691 4.37329C11.8125 3.12778 10.0035 2.36747 8.01672 2.36743C6.03116 2.36743 4.22268 3.12628 2.86633 4.37036C4.06724 2.84826 5.92743 1.87036 8.01672 1.87036Z"/><defs><linearGradient id="gcCoinA" x1="8" y1=".667" x2="8" y2="15" gradientUnits="userSpaceOnUse"><stop stop-color="#FFBC48"/><stop offset="1" stop-color="#DF5F27"/></linearGradient></defs></svg>${(window.TURBO_VIDEO_COST?.(v) ?? v.scenes.length * 100).toLocaleString('en-US')}</span>` : ''}</button></div></div>`);
    card.querySelector('.pa-s').textContent = Q[1]; card.querySelector('.p-ask').dataset.key = key;
    const close = () => { v._askSig = key; const a = card.querySelector('.p-ask'); a.classList.add('is-done'); a.querySelectorAll('button').forEach(b => { b.disabled = true; }); };
    card.querySelector('[data-vskeep]').addEventListener('click', () => { close(); pUser('Keep editing'); pInput.focus(); });
    card.querySelector('[data-vsgen]')?.addEventListener('click', close);
    card.querySelector('[data-vsregen]')?.addEventListener('click', () => { close(); vsRegenBoard(v); });
  }, 120);
};
// Regenerate the storyboard: the edited scenes rebuild (simulated), then the video question follows
const vsRegenBoard = async (v) => {
  const idx = vsEdited(v); pUser('Regenerate preview'); stopVideo();
  const row = workRow('Regenerating your preview…'); row.set('Rewriting the edited scenes…');
  idx.forEach(i => { v.scenes[i].state = 'layout'; v.scenes[i]._layAt = performance.now(); }); renderThumbs(); renderPlayer(); renderCard(true);
  await wait(1400); if (!alive(v)) return; row.set('Laying out the scenes…');
  await wait(1200); if (!alive(v)) return;
  idx.forEach(i => { v.scenes[i].state = 'idle'; }); v._sbSig = genSig(v);
  row.done('Preview updated');
  pBot(`<p>Your preview is updated with your edits.</p>${pResult({ img: pThumb(v), title: 'Preview', meta: `${idx.length === 1 ? '1 scene' : `${idx.length} scenes`} updated · Just now`, attrs: 'data-tabgo="video"' })}`);
  renderThumbs(); renderPlayer(); renderCard(true);
};
// ── Video stage: after Generate video, the card folds down to its tab row and the video takes its place.
//    The chevron at the right end of the tab row moves the card up (storyboard) and down (video) again.
const VS_CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10l4-4 4 4"/></svg>';
const vsWide = () => matchMedia('(min-width:901px)').matches;
const vsFoldSync = (v) => {
  let fb = document.getElementById('vsFold');
  if (!fb) { fb = document.createElement('button'); fb.type = 'button'; fb.id = 'vsFold'; fb.className = 'vv-act vs-fold'; fb.innerHTML = VS_CHEV; }
  if (fb.parentNode !== pTabs || pTabs.lastElementChild !== fb) pTabs.appendChild(fb);
  const st = v && vvState(v), on = !!(v && v.vsStage);
  const label = on ? 'Show storyboard' : 'Show video only';
  if (fb.dataset.tip !== label) { fb.dataset.tip = label; fb.setAttribute('aria-label', label); }
  fb.setAttribute('aria-expanded', String(!on)); fb.classList.toggle('up', on);
  fb.hidden = !v || !st || !!S.demoBrief || !vsWide() || !((v.vids || []).length || st.k === 'busy' || v.finalizing || on);
  const want = on && !S.demoBrief && vsWide();
  if (!vsAnim && document.body.classList.contains('vs-stage') !== want) document.body.classList.toggle('vs-stage', want);
};
let vsAnim = false;
const vsStageSet = (on) => {
  const v = V(); if (!v || vsAnim) return; on = false;
  if (on === !!v.vsStage && document.body.classList.contains('vs-stage') === on) return;
  if (on) { v.view = null; showTab('video'); }
  const card = pTabs.closest('.p-card'), stick = () => document.querySelector('#paneVideo .v7-sticky');
  const ease = 'cubic-bezier(.4,0,.2,1)', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done = () => { v.vsStage = on; vsAnim = false; vsFoldSync(v); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };
  if (still || !card) { done(); return; }
  vsAnim = true;
  // where the card's top ends up when it is down
  const top0 = card.getBoundingClientRect().top;
  let downTop;
  if (document.body.classList.contains('vs-stage')) downTop = pTabs.getBoundingClientRect().top;   // already down: measure as it is
  else { document.body.classList.add('vs-stage'); downTop = pTabs.getBoundingClientRect().top; document.body.classList.remove('vs-stage'); }
  const d = downTop - top0;
  if (on) {   // 1) the whole card slides down, 2) the video fades in where the card was
    // the video starts to show while the card is still on its way down, so there is no empty moment
    document.body.classList.add('vs-going');
    const dur = 560, an = card.animate([{ transform: 'none' }, { transform: `translateY(${d}px)` }], { duration: dur, easing: ease });
    setTimeout(() => {
      const m = new DOMMatrixReadOnly(getComputedStyle(card).transform), y = m.m42;   // where the card is now
      an.cancel(); v.vsStage = true; document.body.classList.add('vs-stage'); document.body.classList.remove('vs-going'); renderPlayer();   // the stage plays the video
      const rest = dur * 0.4;
      pTabs.animate([{ transform: `translateY(${y - d}px)` }, { transform: 'none' }], { duration: rest, easing: 'ease-out' });
      stick()?.animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'ease-out' });
      setTimeout(done, rest);
    }, dur * 0.6);
  } else {   // 1) the video fades out, 2) the whole card slides back up from where its top showed
    const s = stick(), go = () => {
      v.vsStage = false; document.body.classList.remove('vs-stage'); stopVideo(); renderPlayer();   // back to the storyboard's still frames
      card.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 560, easing: ease }).finished.then(done);
    };
    if (s) s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(a => { go(); requestAnimationFrame(() => s.getAnimations().forEach(x => x.cancel())); }); else go();
  }
};
pTabs.addEventListener('click', (e) => {   // while the card is down, a click anywhere on it brings it back up
  if (!document.body.classList.contains('vs-stage') || e.target.closest('#vsFold')) return;
  vsStageSet(false);
}, true);
document.addEventListener('click', (e) => { if (!e.target.closest?.('#vsFold')) return; const v = V(); if (v) vsStageSet(!v.vsStage); });
addEventListener('resize', () => { const v = V(); if (v) vsFoldSync(v); });
document.addEventListener('click', (e) => { if (!e.target.closest?.('#vsGen [data-genvideo], #vsHGen, [data-vsgen]')) return; const v = V(); if (!v || v.finalizing) return;
  v.view = null; showTab('video'); vsStageSet(true); generateVideo(); });
function vsExpHTML(v) {   // the storyboard's Export menu, at the right of the Script / Characters and audio tabs
  const st = vvState(v), has = !!st && (st.k === 'ready' || (st.k === 'view' && !!st.x?.file) || (st.k === 'preview' && !!st.f));
  const why = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video first') : v.exporting ? 'Currently exporting video, try again later' : '';
  const dlWhy = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video to enable download') : '';
  const exWhy = why === 'Generate the video first' ? 'Generate the video to enable export' : why;
  return `<div class="vv-dl vs-exp vs-two"><button type="button" class="vv-act" data-vsdl aria-label="Download" data-tip="${esc(dlWhy || 'Download')}" ${dlWhy ? 'aria-disabled="true"' : ''}>${VV_DL}</button>`
    + `<button type="button" class="vv-act" data-vsexp aria-label="Export to Vyond Studio" data-tip="${esc(exWhy || 'Export to Vyond Studio')}" ${exWhy ? 'aria-disabled="true"' : ''}>${VV_EXP}</button></div>`;
}
document.addEventListener('click', (e) => {   // opens and closes that menu; its items are handled with the rest of the export buttons
  const v = V(); if (!v) return;
  const b = e.target.closest?.('[data-vsexpbtn]');
  if (b) { e.stopPropagation(); v.vsExpOpen = !v.vsExpOpen; renderCard(true); if (v.vsExpOpen) document.querySelector('#vCard .vs-exp [role="menuitem"]')?.focus(); return; }
  if (v.vsExpOpen) { const off = e.target.closest?.('#vCard .vs-exp [aria-disabled="true"]'); if (off) { e.stopPropagation(); toast(off.title); }
    v.vsExpOpen = false; setTimeout(() => renderCard(true)); }
}, true);
function vsOst(ver) {   // on-screen text under the script
  const li = (ver?.onscreen || '').split(/\s*[\n|]\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');
  return li ? `<ul class="vs-ost" aria-label="On-screen text">${li}</ul>` : '';
}
function vsSlides(v) { return !!v && !(v.vids || []).length && !(v.finalReady && v.legacy) && !v.finalizing; }   // still frames only before the first video; then the player plays it   // Version 4: no video yet, or the storyboard view (card up)
function vsNav(v) {
  const n = v.scenes.length, i = Math.max(0, Math.min(n - 1, v.sel || 0));
  const ch = (d) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  return `<div class="vs-nav" role="group" aria-label="Scenes"><button type="button" class="vp-btn sm" data-vsstep="-1" aria-label="Previous scene" title="Previous scene" ${i ? '' : 'disabled'}>${ch('M10 3.5L5.5 8l4.5 4.5')}</button>`
    + `<span class="vs-count" aria-live="polite">${i + 1} / ${n}</span>`
    + `<button type="button" class="vp-btn sm" data-vsstep="1" aria-label="Next scene" title="Next scene" ${i < n - 1 ? '' : 'disabled'}>${ch('M6 3.5L10.5 8 6 12.5')}</button></div>`;
}
document.addEventListener('click', (e) => {   // still frames don't play: a click on the picture does nothing
  const t = e.target, v = V(); if (!v || !vsSlides(v) || !t.closest?.('#vp') || t.closest('.vp-bar, .vp-editbtn, .vp-segs, .v5-solo, .vp-cover')) return;
  e.stopPropagation();
}, true);
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('#vp [data-vsstep]'); if (!b) return;
  e.stopPropagation(); e.preventDefault(); const v = V(); if (!v || b.disabled) return;
  const i = Math.max(0, Math.min(v.scenes.length - 1, (v.sel || 0) + +b.dataset.vsstep));
  setPlaying(false); v.solo = null; selectScene(i, { still: true }); renderPlayer();
  document.querySelector(`#vp [data-vsstep="${b.dataset.vsstep}"]`)?.focus();
}, true);
document.addEventListener('click', (e) => {
  const it = e.target.closest?.('#vp .vp-menu [data-vsdl], #vp .vp-menu [data-vsexp], #vCard .vs-exp [data-vsdl], #vCard .vs-exp [data-vsexp]'); if (!it) return;
  e.stopPropagation(); e.preventDefault(); const v = V(); if (!v) return;
  if (it.getAttribute('aria-disabled') === 'true') { if (it.dataset.tip) toast(it.dataset.tip); return; }
  v.menu = false; renderPlayer();
  const st = vvState(v), x = st?.x?.file ? st.x : st?.f;
  if (it.hasAttribute('data-vsdl')) { if (x) vvDownload(v, x); else downloadVideo(); return; }
  if (x) vvExport(v, x); else if (v.exporting) toast('Currently exporting video, try again later'); else if (v.legacy) offerRegenerate(); else exportVideo();
}, true);
const vvActs = (v, act, count) => {
  renderBoard();   // the storyboard tab follows edits
  vvPlaceActs(); vvMenu(v); vsGenSync(v, count);
  const h = vvActHTML(v, count), vt = pTabs.querySelector('.p-tab[data-tab="video"]');
  // Version history: a dropdown right of the Preview tab, named after what's on screen (Draft, Version 1, Version 2 draft)
  let ver = pTabs.querySelector(':scope > .vv-tabver');
  if (vt) {
    if (!ver) { ver = document.createElement('span'); ver.className = 'vv-tabver'; }
    if (ver.previousElementSibling !== vt) vt.after(ver);
    const st = vvState(v), on = st?.k === 'view' ? st.x : vvCurrent(v), name = on ? vvName(on) : vvDraftName(v), short = on ? (on.name || `V.${on.n}`) : vvDraftName(v, true);   // phones show the short name
    const vh = `<button type="button" class="vv-ver-b" data-vvbtn aria-haspopup="menu" aria-expanded="${!!v.vvOpen}" aria-label="${esc(name)}. Version history" title="Version history"><span class="vv-ver-l">${esc(name)}</span><span class="vv-ver-s" aria-hidden="true">${esc(short)}</span>${VV_CHEV}</button>`;
    if (ver._h !== vh) { ver.innerHTML = vh; ver._h = vh; }
  } else ver?.remove();
  if (vt && v._vvViewH) {
    let n = pTabs.querySelector(':scope > .vv-tabview'); if (!n) { n = document.createElement('span'); n.className = 'vv-tabview'; }
    if (n.previousElementSibling !== ver) ver.after(n);
    pTabs.querySelector('.p-tab[data-tab="board"]')?.remove();   // one Storyboard tab holds the player and the script
    if (n._h !== v._vvViewH) { n.innerHTML = v._vvViewH; n._h = v._vvViewH; }
  }
  if (act._vvH !== h) { act.innerHTML = h; act._vvH = h; }   // redraw only on change, so a tooltip or an open menu doesn't flicker
  document.getElementById('paneVideo')?.classList.toggle('vv-viewing', !!v.vvView);
};
;
// ── Strip under the tabs while an older version is on screen (read-only): Back to current, or Restore it
function vvBanner(v) {
  let el = document.querySelector('.vv-banner');
  if (!el) { el = document.createElement('div'); el.className = 'vv-banner vv-off'; el.setAttribute('role', 'status'); document.getElementById('pScroll')?.before(el); }
  const st = vvState(v);
  if (st?.k !== 'view' || !st.x) { el.classList.add('vv-off'); el.setAttribute('aria-hidden', 'true'); return; }   // slides and fades away, keeping its last text
  el.removeAttribute('aria-hidden');
  const x = st.x, lose = !!v.vvCur && !vvCurrent(v);   // the storyboard you work on has edits that were never generated
  const html = `<span class="vv-bt">You’re viewing <strong>${esc(vvName(x))}</strong>. ${x.file ? 'To make changes, restore it.' : 'To download it, generate it again. To make changes, restore it.'}${lose ? ' Your edits stay in the version history as a draft.' : ''}</span>`
    + `<span class="vv-bbtns"><button type="button" class="vv-back" data-vvback>Back to current</button><button type="button" class="vv-restore" data-vvrestore>${VV_RESTORE}Restore</button></span>`;
  if (el.className !== 'vv-banner view') el.className = 'vv-banner view';
  if (el._html !== html) { el.innerHTML = html; el._html = html; }
}
const vvPick = (v, key) => {   // a row in the history: show that version, or go back to the current storyboard
  if (v.finalizing) { toast('The video is still generating'); return false; }
  const cur = vvCurrent(v);
  if (key === 'current' || (cur && String(cur.n) === String(key))) { vvBack(v); return true; }
  if (/^d\d+$/.test(key)) return vvOpenDraft(v, +key.slice(1));
  const x = (v.vids || []).find(y => String(y.n) === String(key)); if (!x || v.vvView === x.n) return false;
  if (!v.vvView) v.vvCur = { snap: vvSnap(v), base: v.vvBase };
  vvLoad(v, x.snap); v.vvView = x.n;
  setPlaying(false); setEditing(null); v.solo = null; vvSync(v); renderVideo(); return true;
};
const vvBack = (v) => {
  if (!v.vvView) return;
  const c = v.vvCur; v.vvView = null; v.vvCur = null;
  if (c) { vvLoad(v, c.snap); v.vvBase = c.base; }
  v.finalReady = false; v.genSig = null; setPlaying(false); vvSync(v); renderVideo();
};
// Drafts: edits that were never generated are never thrown away. Restoring another version, or opening a draft,
// keeps the storyboard you were working on in the history as a draft, if it matches no version.
const vvSaved = (v, snap) => { const k = vvKey(v, snap); return (v.vids || []).some(x => x.key === k) || (v.vvDrafts || []).some(d => vvKey(v, d.snap) === k); };
const vvKeep = (v, c) => { if (!c || vvSaved(v, c.snap)) return; (v.vvDrafts ||= []).push({ id: (v.vvDraftSeq = (v.vvDraftSeq || 0) + 1), snap: c.snap, base: c.base, at: Date.now() }); };
const vvOpenDraft = (v, id) => {
  const d = (v.vvDrafts || []).find(y => y.id === id); if (!d) return false;
  const c = v.vvView ? v.vvCur : (v.scenes.some(sc => sc.draft) ? null : { snap: vvSnap(v), base: v.vvBase });
  v.vvDrafts = v.vvDrafts.filter(y => y !== d); vvKeep(v, c);
  v.vvView = null; v.vvCur = null; vvLoad(v, d.snap); v.vvBase = d.base;
  v.finalReady = false; v.genSig = null; setPlaying(false); setEditing(null); vvSync(v); renderVideo();
  toast('Opened the draft'); return true;
};
const vvRestore = (v) => {   // the version on screen becomes the storyboard you work on; nothing is generated
  const x = (v.vids || []).find(y => y.n === v.vvView); if (!x) return;
  vvKeep(v, v.vvCur);   // the edits you were working on stay as a draft
  v.vvView = null; v.vvCur = null; v.vvBase = x.n; vvSync(v); renderVideo();
  toast(`Restored ${vvName(x)}`);
};
const vvRenameSave = (v, n, name) => {
  const x = (v.vids || []).find(y => y.n === n); v.vvRenaming = null; if (!x) return;
  name = name.trim(); if (name === `Version ${x.n}`) name = '';
  if (name !== x.name) { x.name = name; VersionsAPI.rename(x.n, name); }
  renderThumbs();
};
const vvDownload = (v, x) => { v.vvDlOpen = false; renderThumbs(); VersionsAPI.download(x.n); downloadVideo(); };
const vvExport = (v, x) => { if (v.exporting) { toast('Currently exporting video, try again later'); return; } v.vvDlOpen = false; renderThumbs(); if (v.legacy) { offerRegenerate(); return; } VersionsAPI.exportToStudio(x.n); exportVideo(); };
// While an older version is on screen, edits wait: the edit buttons hide, and a press on one points to Restore
document.addEventListener('click', (e) => {
  const v = V(), t = e.target; if (!v) return;
  if (t.closest?.('.vv-prev')) { e.stopPropagation(); const nx = t.closest('[data-closenotice]'), ni = t.closest('[data-opennotice]'); if (nx || (ni && v.noticeOff)) { v.noticeOff = !!nx; document.querySelectorAll('.vv-note').forEach(n => { n.classList.toggle('off', v.noticeOff); n.querySelector('.ni').tabIndex = v.noticeOff ? 0 : -1; n.querySelector('.nx').tabIndex = v.noticeOff ? -1 : 0; }); (v.noticeOff ? document.querySelector('.vv-prev-out .ni') : document.querySelector('.vv-prev-out .nx'))?.focus(); } return; }   // the Preview note: close it to its icon; the icon opens it again   // the player's tag opens the version history; it doesn't play or pause
  if (v.vvView && t.closest?.('[data-genvideo]')) { const x = (v.vids || []).find(y => y.n === v.vvView); v.vvView = null; v.vvCur = null; if (x) v.vvBase = x.n; document.getElementById('paneVideo')?.classList.remove('vv-viewing'); return; }   // generating an older version restores it, then generates it again
  if (!v.vvView || !t.closest?.('[data-vpedit],[data-editthumb],[data-editscene],[data-v2edit],[data-unpin]')) return;
  e.preventDefault(); e.stopPropagation();
  const el = document.querySelector('.vv-banner.view'); if (el) { el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); }
}, true);
// Chat: "show version 1", "restore version 2", "back to current", "rename version 2 to Sent to legal", "show versions"
const vvChat = (text) => {
  const v = V(), vids = v?.vids || []; if (!vids.length) return false;
  const say = (html) => { pUser(text); setTimeout(() => pBot(html), 300); return true; };
  const find = (q) => { q = q.trim().replace(/^["“']|["”'.!]$/g, '').toLowerCase(); const m = q.match(/^(?:v|version)\s*(\d+)$/); return vids.find(y => m ? y.n === +m[1] : y.name && y.name.toLowerCase() === q); };
  let m = text.match(/^\s*rename\s+(?:the\s+)?(.+?)\s+(?:to|as)\s+(.+?)\s*$/i);
  if (m) { const x = find(m[1]); if (x) { const old = vvName(x); vvRenameSave(v, x.n, m[2].replace(/^["“']|["”']$/g, '')); return say(`<p>Renamed ${esc(old)} to <strong>${esc(vvName(x))}</strong>.</p>`); } }
  if (/\b(?:list|show|see|what are)\b.*\bversions\b/i.test(text)) return say(`<p>${vids.length} version${vids.length > 1 ? 's' : ''}, newest first:</p><ul>${vids.slice().reverse().map(x => `<li>${esc(vvName(x))}${x.name ? ` (Version ${x.n})` : ''} · ${vvTime(x.renderedAt || x.at)}${vvCurrent(v) === x ? ' · current' : ''}</li>`).join('')}</ul><p>Say “show version 1” to look at one, or “restore version 1” to work from it.</p>`);
  m = text.match(/^\s*(?:please\s+)?(restore|revert\s+to|go\s+back\s+to|back\s+to|switch\s+(?:back\s+)?to|open|view|see|show(?:\s+me)?)\s+(?:the\s+)?(.+?)\s*$/i);
  if (m) {
    const restore = /^(?:restore|revert|go|switch)/i.test(m[1]), what = m[2].replace(/[.!]$/, '');
    if (/^(?:current|preview|draft|latest)(?:\s+(?:storyboard|version))?$/i.test(what)) {
      if (!v.vvView) return say('<p>You’re already on the current storyboard.</p>');
      vvBack(v); return say('<p>Back on the current storyboard.</p>');
    }
    const x = find(what);
    if (x) {
      if (v.finalizing) return say('<p>The video is still generating. Try again when it’s ready.</p>');
      const here = !v.vvView && vvCurrent(v) === x;
      if (restore) { if (here) return say(`<p>${esc(vvName(x))} is already the current storyboard.</p>`); if (v.vvView !== x.n) vvPick(v, x.n); vvRestore(v); return say(`<p>Restored ${esc(vvName(x))}. You can edit it now.</p>`); }
      if (here) return say(`<p>You’re already on ${esc(vvName(x))}.</p>`);
      vvPick(v, x.n); return say(`<p>Showing ${esc(vvName(x))}. To make changes, restore it.</p>`);
    }
  }
  if (v.vvView) { const x = vids.find(y => y.n === v.vvView); return say(`<p>You’re viewing ${esc(vvName(x))}. Restore it to make changes, or go back to the current storyboard.</p>`); }
  return false;
};
// A short fade and lift as new content comes in: switching versions, or between video and storyboard view
const vvFade = (el) => { if (!el || el.hidden) return; el.classList.remove('vv-fade'); void el.offsetWidth; el.classList.add('vv-fade'); };
const vvDocClick = (e) => {
  const v = V(); if (!v) return;
  const t = e.target;
  if (t.closest('[data-sbdlbtn]')) { v.sbDlOpen = !v.sbDlOpen; renderBoard(); if (v.sbDlOpen) document.querySelector('#paneBoard .vv-dlmenu [role="menuitem"]')?.focus(); return; }
  if (v.sbDlOpen) { v.sbDlOpen = false; renderBoard(); }   // any other click closes the storyboard's Export menu
  if (t.closest('[data-vvdlbtn]')) { v.vvDlOpen = !v.vvDlOpen; v.vvOpen = false; renderThumbs(); if (v.vvDlOpen) document.querySelector('.vv-dlmenu [role="menuitem"]')?.focus(); return; }
  const offItem = t.closest('.vv-dlmenu [aria-disabled="true"]'); if (offItem) { toast(offItem.title); return; }
  const offExp = t.closest('.vv-act[data-vvdlnow][aria-disabled="true"], .vv-act[data-vvexpnow][aria-disabled="true"]'); if (offExp) { toast(offExp.dataset.tip.split(' · ').pop()); return; }
  if (t.closest('[data-vvscript]')) {   // plain-text script of the storyboard on screen (stand-in for the real export)
    v.vvDlOpen = false; renderThumbs();
    const txt = v.scenes.map((sc, i) => { const r = sc.versions[sc.cur]; return `Scene ${i + 1} — ${sc.title} (${sc.dur}s)\nScript: ${r.script}\nOn-screen:\n${String(r.onscreen || '').split('\n').map(x => `• ${x}`).join('\n')}`; }).join('\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'storyboard.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return;
  }
  if (t.closest('[data-vvdlnow]')) { const st = vvState(v), x = st?.x?.file ? st.x : st?.f; if (x) vvDownload(v, x); else { v.vvDlOpen = false; renderThumbs(); downloadVideo(); } return; }
  if (t.closest('[data-vvexpnow]')) { v.vvDlOpen = false; const st = vvState(v), x = st?.x?.file ? st.x : st?.f; if (x) vvExport(v, x); else if (v.exporting) toast('Currently exporting video, try again later'); else { v.vvDlOpen = false; renderThumbs(); if (v.legacy) offerRegenerate(); else exportVideo(); } return; }
  if (t.closest('[data-vvback]')) { vvBack(v); vvFade(paneVideo); return; }
  if (t.closest('[data-vvrestore]')) { vvRestore(v); vvFade(paneVideo); return; }
  const btn = t.closest('[data-vvbtn]'), pick = !t.closest('[data-vvrename]') && t.closest('[data-vvpick]');   // the pencil sits inside the name: rename, don't pick
  if (btn) { v.vvOpen = !v.vvOpen; v.vvDlOpen = false; v.vvRenaming = null; renderThumbs(); if (v.vvOpen) { vvPosMenu(); document.querySelector('.vv-menu .vv-item')?.focus(); } return; }
  if (pick) { v.vvOpen = false; vvPick(v, pick.dataset.vvpick); renderThumbs(); vvFade(paneVideo); return; }
  const rn = t.closest('[data-vvrename]'); if (rn) { v.vvRenaming = +rn.dataset.vvrename; renderThumbs(); const inp = document.querySelector('.vv-ren'); inp?.focus(); inp?.select(); return; }
  let shut = false;
  if (v.vvOpen && !t.closest('.vv-menu')) { const ren = document.querySelector('.vv-ren'); if (ren) vvRenameSave(v, +ren.dataset.vvren, ren.value); v.vvOpen = false; shut = true; }
  if (v.vvDlOpen && !t.closest('.vv-dlmenu')) { v.vvDlOpen = false; shut = true; }
  if (shut) renderThumbs();
};
document.addEventListener('click', vvDocClick);
document.addEventListener('keydown', (e) => {
  const v = V(); if (!v) return;
  const ren = e.target.closest?.('.vv-ren');
  if (ren && e.key === 'Enter') { e.preventDefault(); vvRenameSave(v, +ren.dataset.vvren, ren.value); document.querySelector(`[data-vvpick="${ren.dataset.vvren}"]`)?.focus(); return; }
  if (ren && e.key === 'Escape') { e.preventDefault(); v.vvRenaming = null; renderThumbs(); return; }
  if (e.key === 'Escape' && v.vvOpen) { v.vvOpen = false; renderThumbs(); vvTagBtn()?.focus(); return; }
  if (e.key === 'Escape' && v.sbDlOpen) { v.sbDlOpen = false; renderBoard(); document.querySelector('[data-sbdlbtn]')?.focus(); }
  if (e.key === 'Escape' && v.vvDlOpen) { v.vvDlOpen = false; renderThumbs(); document.querySelector('[data-vvdlbtn]')?.focus(); }
}, true);
