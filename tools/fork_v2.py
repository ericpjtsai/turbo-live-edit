# Version 2: builds script-right.html (script panel on the right of the player) from index.html.
#   python3 tools/fork_v2.py && python3 tools/fork_v3.py      (run both after every change to index.html)
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=os.path.join(root,'index.html'); dst=os.path.join(root,'script-right.html')
s=open(src).read()
def rep(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)

css = """/* ── Variant: script panel on the right of the player (wide screens) ── */
@media (min-width:901px){
  .p-scroll:has(> #paneVideo:not([hidden])){overflow:hidden;padding-top:24px;padding-bottom:20px;}   /* same top space as the Project brief */
  #paneVideo:not([hidden]){flex:1 1 0;align-self:stretch;min-height:0;max-width:none;display:grid;grid-template-columns:minmax(0,1fr) clamp(280px,32%,420px);grid-template-rows:auto auto minmax(0,1fr);column-gap:24px;row-gap:0;}
  #paneVideo .v7-sticky{grid-column:1;grid-row:1;padding:0;}
  /* 16:9 player: as wide as its column, but never taller than the screen allows */
  /* never wider than 960px either: on large screens the player stays a comfortable size, centred, with the thumbnails matching its width */
  #paneVideo .v7-sticky .vp{width:max(320px, min(100%, calc((100dvh - 250px) * 16 / 9), 960px));height:auto;aspect-ratio:16/9;margin:0 auto;}
  #paneVideo .v7-scenes{width:max(320px, min(100%, calc((100dvh - 250px) * 16 / 9), 960px));margin-left:auto!important;margin-right:auto!important;box-sizing:border-box;}
  #paneVideo .v7-scenes{grid-column:1;grid-row:2;position:static;margin-top:0;padding:8px 0 0;}
  #paneVideo .v7-sticky::before,#paneVideo .v7-scenes::before{display:none;}
  /* thumbnails at full size in a scrolling row, with an always-visible scrollbar below */
  #paneVideo .vthumbs{overflow-x:scroll;gap:10px;padding:2px 2px 12px;scroll-snap-type:none;}
  #paneVideo .vthumb{flex:none;width:136px;}
  #paneVideo .vt-dur{display:block;right:4px;bottom:4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);padding:0 4px;}
  #paneVideo .vt-num{left:4px;top:4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);padding:0 4px;}
  #paneVideo .vt-editbtn{right:4px;bottom:4px;width:28px;height:28px;}
  #paneVideo .vt-editbtn svg{width:14px;height:14px;}
  /* script column: full height, scrolls on its own */
  #paneVideo #vCard{grid-column:2;grid-row:1 / span 3;min-height:0;margin:0;display:flex;flex-direction:column;overflow:hidden;}
  #paneVideo #vCard .v10-script-head{position:static;flex:none;padding:0 0 8px;}
  #paneVideo #vCard .v10-script-head .v10-dl{margin-right:0;}   /* inside the panel, so its hover box isn't cut off */
  #paneVideo #vCard .v10-script-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 4px 8px 0;scrollbar-width:thin;}
  #paneVideo #vCard .v10-text p{font-size:var(--font-size-para);line-height:var(--line-height-para);}
  #paneVideo #vCard .v10-row{padding:12px 48px 12px 16px;}
}
</style></head>"""
s=s.replace("</style></head>", css)

# Script scrolling: in this layout the list scrolls inside its own column, never the page
rep("""  const syncScriptRow = () => {
    const v=V(), list=$('#v10ScriptList'); if(!v||!list)return;
    const row=list.querySelector(`.v10-row[data-sc="${v.sel}"]`); if(!row)return;""",
"""  const sideScript = () => { const l=$('#v10ScriptList'); return !!l && getComputedStyle(l).overflowY==='auto' && l.scrollHeight>l.clientHeight+1; };
  const syncScriptRow = () => {
    const v=V(), list=$('#v10ScriptList'); if(!v||!list)return;
    const row=list.querySelector(`.v10-row[data-sc="${v.sel}"]`); if(!row)return;
    if (sideScript()) {
      const a=row.getBoundingClientRect(), b=list.getBoundingClientRect();
      if (a.top < b.top+8 || a.bottom > b.bottom-8) list.scrollTo({ top: list.scrollTop + (a.top-b.top) - Math.max(8,(b.height-a.height)/2), behavior:'smooth' });
      return;
    }""")
# Selecting a scene (thumbnail, timeline) brings its script into view in the side panel; the page itself never moves
rep("    if (!still && (seek || v.scriptSync!==false || scroll)) syncScriptRow();",
    "    if (!still && (seek || v.scriptSync!==false || scroll)) syncScriptRow(); else if (still && sideScript()) syncScriptRow();")
# "Characters and music" tab (replaces the Music tab): who speaks, each with a voice preview, then the background track
rep('aria-label="Script and music"', 'aria-label="Script, characters and music"')
rep('data-cardtab="music" aria-selected="${tab===\'music\'}">Music</button>', 'data-cardtab="music" aria-selected="${tab===\'music\'}">Characters and music</button>')
rep('id="vMusic" role="tabpanel" aria-label="Background music"', 'id="vMusic" role="tabpanel" aria-label="Characters and music"')
rep("""    const u = new SpeechSynthesisUtterance(`Hi, I'm ${name.split(' ')[0]}. I'll be your ${role.toLowerCase()} for ${S.title}.`);""",
    """    const u = new SpeechSynthesisUtterance(/^(Presenter|Narrator)$/.test(name) ? `Hi, I'll be your ${name.toLowerCase()} for ${S.title}.` : `Hi, I'm ${name.split(' ')[0]}. I'll be your ${role.toLowerCase()} for ${S.title}.`);""")
i=s.index('  const renderMusic = () => {'); j=s.index('\n  };\n',i)+5
s=s[:i]+r"""  // CHARACTERS:START — data for the "Characters and music" tab. See tools/github-template/docs/CHARACTERS.md.
  // Fill it from the storyboard's "## Characters" list: window.TURBO_CHARACTERS = [{ id, name, role, voice, figure }]
  // (or v.characters for one video). figure = URL of the character's full figure, background removed (transparent PNG/WebP);
  // the card shows its head and shoulders. Until a figure is supplied the slot shows a placeholder silhouette.
  const charsOf = (v) => {
    const given = v.characters || window.TURBO_CHARACTERS;
    if (Array.isArray(given) && given.length) return given.map(c => ({ id: c.id || '', name: c.name || 'Character', role: c.role || '', voice: c.voice || '', figure: c.figure || '' }));
    if (v.demo) return [{ id: 'character_1', name: 'Presenter', role: 'Narrator, on screen', figure: '' }];
    const cast = castOf(S.answers.avatar);
    if (cast.length) return cast.map((n, i) => ({ id: `character_${i + 1}`, name: n, role: i ? 'Co-host' : 'Narrator', figure: '' }));
    const voice = (VOICES[S.answers.tone] || VOICES['Neutral and informative'])[0];
    return [{ id: 'character_1', name: 'Narrator', role: 'Off-screen voice', voice, figure: '' }];
  };
  const FIGURE_PLACEHOLDER = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="25" r="11" fill="currentColor"/><path d="M10 64c1-14 10-22 22-22s21 8 22 22z" fill="currentColor"/></svg>';
  // CHARACTERS:END
  const renderMusic = () => {
    const el = $('#vMusic'), v = V(); if (!el || !v) return;
    const key = S.answers.music, none = key === 'No music';
    const name = v.musicName || MUSIC_INFO[key]?.[0] || key || 'Formally Yours';
    const playing = typeof audio !== 'undefined' && audio?.name === (key || 'Upbeat corporate');
    const chars = charsOf(v);
    el.innerHTML = `<section class="cm-sec" aria-label="Characters"><div class="cm-list">${chars.map(c => `<div class="cm-card cm-char">
        <span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : FIGURE_PLACEHOLDER}</span>
        <span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc([c.role, c.voice && `Voice: ${c.voice}`].filter(Boolean).join(' · '))}</span></span>
        <button type="button" class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${PLAY_ICON}</button></div>`).join('')}</div></section>
      <section class="cm-sec" aria-label="Music"><div class="cm-list"><div class="cm-card cm-music">
        <span class="cm-txt"><span class="cm-name">${none ? 'No music' : esc(name)}</span></span>
        ${none ? '' : `<button type="button" class="cm-play${playing ? ' is-playing' : ''}" data-music aria-label="Listen to ${esc(name)}">${playing ? PAUSE_ICON : PLAY_ICON}</button>`}</div></div></section>`;
  };
"""+s[j:]
rep("    if (t.closest('[data-music]')) {", "    const cv = t.closest('[data-charvoice]'); if (cv) { setPlaying(false); toggleVoice(cv.dataset.charvoice, cv.dataset.role.split(',')[0], cv); return; }\n    if (t.closest('[data-music]')) {")
s=s.replace("</style></head>", """/* Project brief: content takes 75% of the space, centred (wide screens) */
@media (min-width:901px){#paneBrief:not([hidden]){width:75%;max-width:75%;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box;}}
/* Characters and music tab */
#paneVideo #vCard .v10-music{display:flex;flex-direction:column;gap:16px;padding:4px 0 16px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;}
@media (min-width:901px){#paneVideo #vCard .v10-music:not([hidden]){flex:1;min-height:0;}}
#paneVideo .cm-sec{display:flex;flex-direction:column;gap:8px;}
#paneVideo .cm-sec + .cm-sec{padding-top:16px;border-top:1px solid var(--color-border-subtle);}   /* a line, not a heading, between characters and music */
#paneVideo .cm-list{display:flex;flex-direction:column;gap:8px;}
#paneVideo .cm-card{display:flex;align-items:center;gap:16px;padding:4px 16px 4px 4px;border-radius:12px;background:var(--color-background-layer);box-shadow:inset 0 0 0 1px var(--color-border-subtle);}
#paneVideo .cm-music{min-height:56px;padding:12px 16px;box-sizing:border-box;}
#paneVideo .cm-pic{flex:none;position:relative;width:64px;height:64px;border-radius:8px;overflow:hidden;background:var(--color-background-surface-subtle);color:var(--color-border-subtle);}
#paneVideo .cm-pic svg{display:block;width:100%;height:100%;}
/* the figure (background removed) fills the width from the top, so the head and shoulders show */
#paneVideo .cm-pic img{position:absolute;left:50%;top:6%;width:150%;height:auto;transform:translateX(-50%);}
#paneVideo .cm-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;}
#paneVideo .cm-char .cm-txt{margin-left:-8px;}   /* 8px from the picture */
#paneVideo .cm-name{font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-body);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
#paneVideo .cm-role{font-size:var(--font-size-caption);line-height:var(--line-height-caption);color:var(--color-text-subtle);}
#paneVideo .cm-play{flex:none;width:32px;height:32px;padding:8px;display:grid;place-items:center;border:0;border-radius:9999px;background:var(--color-background-surface);box-shadow:inset 0 0 0 1px var(--color-border-subtle);color:var(--color-icon-default);cursor:pointer;}
#paneVideo .cm-play svg{width:16px;height:16px;}
#paneVideo .cm-play:hover{background:var(--color-background-surface-hover);}
#paneVideo .cm-play.is-playing{color:var(--color-brand-hover);box-shadow:inset 0 0 0 1px var(--color-brand-border);}
#paneVideo .cm-play:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
</style></head>""")
# Video versions (Versions 2 and 3). Rules: tools/github-template/docs/VERSIONS.md
rep("v.finalizing=false;v.finalReady=true;v.genSig=genSig(v);",
    "v.finalizing=false;v.finalReady=true;v.genSig=genSig(v);const vRec=vvRecord(v);")
rep("pBot('<p>Your video is ready. Download it or export it to Vyond Studio from the ••• menu in the player. If you edit a scene, Generate video turns on again.</p>",
    "pBot('<p>'+vvSaid(vRec)+' Download it or export it to Vyond Studio with the buttons at the top right. If you edit a scene, it becomes a Draft and Generate video turns on again.</p>")
# Status banner under the tabs, and Download / Export to Studio next to Generate video
rep("${v.finalizing ? 'Generating…' : 'Generate video'}</button>`;",
    "${v.finalizing ? 'Generating…' : 'Generate video'}</button>`; { const vvH = vvActs(v, act); if (act._vvH !== vvH) { act.innerHTML = vvH; act._vvH = vvH; } } vvBanner(v, count);   /* Generate video lives on the banner now; the icons redraw only when they change, so a tooltip doesn't flicker */")
rep("const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = !!v.finalReady;",
    "vvSync(v); const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = !!(v.finalReady || v.vids?.length); /* once there are versions, the versions pill replaces Draft */")
rep("""    act.innerHTML = `<button type="button" class="btn-sm" data-genvideo""",
    """    vvTab(v); const vvGenOld = `<button type="button" class="btn-sm" data-genvideo""")
rep("const noDownload = v.finalReady ? '' : 'Generate the video to download it';",
    "const vvFile = (v.vids || []).find(x => x.file), noDownload = v.finalReady ? '' : vvFile ? `Generate this storyboard to download it. ${vvName(vvFile)} can be downloaded from the versions menu` : 'Generate the video to download it';")
# The tab is called Video in Versions 2 and 3
rep('data-tab="video"><span class="p-tab-l">Storyboard<span class="p-draft">Draft</span></span></button>',
    'data-tab="video"><span class="p-tab-l">Video<span class="p-draft">Draft</span></span></button>')
# At the project brief there is no storyboard yet: no banner either
rep("    if (S?.demoBrief) { pTabs.querySelector('.p-tabact')?.remove(); return; }",
    "    if (S?.demoBrief) { pTabs.querySelector('.p-tabact')?.remove(); document.querySelector('.vv-banner')?.classList.add('vv-off'); return; }")
# Chat can switch, rename and list versions
rep("    if (S.video && ['board', 'rendering', 'video'].includes(S.mode)) { pInput.value = ''; pRefresh(); videoMessage(text, fileList); return; }",
    "    if (S.video && !fileList.length && vvChat(text)) { pInput.value = ''; pRefresh(); return; }\n    if (S.video && ['board', 'rendering', 'video'].includes(S.mode)) { pInput.value = ''; pRefresh(); videoMessage(text, fileList); return; }")
rep("  // ── Script editor (scene card): words you can select",
r"""  // ── Video versions: a versions menu left of Generate video ──
  // Rules (tools/github-template/docs/VERSIONS.md):
  //  · Every Generate video saves a version: the whole storyboard (every scene's take, script, on-screen text, voice, look) plus music.
  //  · A version's number names its storyboard. Generating a storyboard that matches a version re-renders that version (same number);
  //    generating anything else makes the next number, noting the version it came from. Versions are never overwritten or deleted.
  //  · The Draft is the storyboard you are editing when it matches no version. There is one Draft.
  //  · Switching to a version loads its storyboard. Download and export need its rendered file: if the file is gone, generate it again.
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
    keepsOldFiles: false,   // prototype: only the latest render keeps its file, so older versions are generated again before download
  };
  // VERSIONS-API:END
  const vvSnap = (v) => v.scenes.map(s => { const { note, ...t } = verOf(s); return JSON.parse(JSON.stringify(t)); });
  const vvKey = (v, snap = vvSnap(v)) => JSON.stringify([snap, v.musicName || S?.answers?.music || ''])
  const vvName = (x) => x.name || `Version ${x.n}`;
  const vvShown = (v) => (!v.scenes.some(s => s.draft) && (v.vids || []).find(x => x.key === vvKey(v))) || null;
  const vvSaid = (x) => esc(x.again ? `${vvName(x)} is generated again. The storyboard matches it, so it keeps its number.` : `Saved as ${vvName(x)}${x.from ? ` (from Version ${x.from})` : ''}.`);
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
  const vvHTML = (v) => {
    const vids = v.vids || []; if (!vids.length) return '';
    const shown = vvShown(v), draftLive = !shown, draft = draftLive || v.vvDraft;
    const draftSub = !draft ? '' : draftLive ? `Editing${v.vvBase ? ` · from Version ${v.vvBase}` : ''}` : `Edits from Version ${v.vvDraft.base ?? '?'}`;
    const tick = (on) => `<span class="vv-tick" aria-hidden="true">${on ? VV_CHECK : ''}</span>`;
    // The whole row picks the version (a full-size button behind the content); the pencil, download and export sit on top
    const row = (x) => {
      const on = shown === x, ren = v.vvRenaming === x.n, noFile = x.file ? '' : `Generate ${vvName(x)} again to download or export it`;
      const sub = `${x.name ? `Version ${x.n} · ` : ''}${vvTime(x.renderedAt || x.at)}${x.from ? ` · from Version ${x.from}` : ''}`;
      return `<div class="vv-row${on ? ' on' : ''}${ren ? ' ren' : ''}" title="Generated ${esc(vvFull(x.renderedAt || x.at))}">`
        + (ren ? '' : `<button type="button" class="vv-item" role="menuitemradio" aria-checked="${on}" data-vvpick="${x.n}" aria-label="${esc(vvName(x))}, ${esc(sub)}"></button>`)
        + tick(on)
        + `<span class="vv-txt">${ren ? `<input class="vv-ren" data-vvren="${x.n}" value="${esc(vvName(x))}" maxlength="40" aria-label="Name for Version ${x.n}"><span class="vv-sub">Enter to save · Esc to cancel</span>`
            : `<span class="vv-name" data-vvpick="${x.n}"><span class="vv-nm">${esc(vvName(x))}</span><button type="button" class="vv-ic vv-pen" data-vvrename="${x.n}" aria-label="Rename ${esc(vvName(x))}" title="Rename">${VV_PEN}</button></span><span class="vv-sub" aria-hidden="true">${esc(sub)}</span>`}</span>`
        + `<span class="vv-acts"><button type="button" class="vv-ic" data-vvexp="${x.n}" aria-label="Export ${esc(vvName(x))} to Vyond Studio" title="${noFile || (v.exporting ? 'Currently exporting video, try again later' : 'Export to Vyond Studio')}" ${noFile || v.exporting ? 'aria-disabled="true"' : ''}>${VV_EXP}</button>`
        + `<button type="button" class="vv-ic" data-vvdl="${x.n}" aria-label="Download ${esc(vvName(x))}" title="${noFile || 'Download'}" ${noFile ? 'aria-disabled="true"' : ''}>${VV_DL}</button></span></div>`;
    };
    return `<div class="vv"><button type="button" class="vv-btn${shown ? '' : ' draft'}" data-vvbtn aria-haspopup="menu" aria-expanded="${!!v.vvOpen}" aria-label="Storyboard version: ${shown ? esc(vvName(shown)) : 'Draft'}. Show versions"><span class="vv-lbl">${shown ? esc(vvName(shown)) : 'Draft'}</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button>`
      + `<div class="vv-menu" role="menu" aria-label="Video versions" ${v.vvOpen ? '' : 'hidden'}>`
      + (draft ? `<div class="vv-row${draftLive ? ' on' : ''}"><button type="button" class="vv-item" role="menuitemradio" aria-checked="${draftLive}" data-vvpick="draft" aria-label="Draft, ${esc(draftSub)}"></button>${tick(draftLive)}<span class="vv-txt"><span class="vv-name"><span class="vv-nm">Draft</span></span><span class="vv-sub" aria-hidden="true">${draftSub}</span></span></div>` : '')
      + vids.slice().reverse().map(row).join('') + `</div></div>`;
  };
  // The versions pill sits right after the Storyboard tab, in the place (and type) of the Draft label
  const vvTab = (v) => {
    const tab = pTabs.querySelector('[data-tab="video"]'); if (!tab) return;
    let el = pTabs.querySelector('.vv-tab'); if (!el) { el = document.createElement('div'); el.className = 'vv-tab'; }
    if (tab.nextElementSibling !== el) tab.after(el);
    el.innerHTML = vvHTML(v); el.hidden = !el.innerHTML;
  };
  // ── Status banner under the tabs (rules: tools/github-template/docs/VERSIONS.md) ──
  // Says whether the storyboard is a Draft or a generated version, and why Download and Export are off.
  const vvState = (v) => {   // draft · busy · ready · stale (a version whose file was replaced)
    if (!v || S?.demoBrief) return null;
    if (v.finalizing) return { k: 'busy', label: 'Generating the video…' };
    const shown = vvShown(v), base = v.vvBase && (v.vids || []).find(x => x.n === v.vvBase);
    if (shown && shown.file) return { k: 'ready', x: shown, label: `<strong>${esc(vvName(shown))}</strong> is ready to download or export.` };
    if (shown) return { k: 'stale', x: shown, label: `<strong>${esc(vvName(shown))}</strong>`, tip: 'Only the latest version keeps its video. Click Generate video to render it again.', gen: 'Generate video' };
    if (v.finalReady && v.legacy) return { k: 'ready', label: 'Your video is ready to download.' };
    if (base) return { k: 'draft', base, label: '<strong>Draft mode</strong>', tip: 'Click Generate video to render this video.', gen: 'Generate video' };
    return { k: 'draft', label: '<strong>Draft mode</strong>', tip: 'Click Generate video to render this video.', gen: 'Generate video' };
  };
  function vvBanner(v, ready = v?.scenes.length) {   // a function, so its timer can hang on it
    let el = document.querySelector('.vv-banner');
    if (!el) { el = document.createElement('div'); el.className = 'vv-banner vv-off'; el.setAttribute('role', 'status'); document.getElementById('pScroll')?.before(el); }
    const wait = ready !== v.scenes.length;
    // Shows once the first storyboard has been built (or for a video that already exists), then stays
    const building = v.scenes.some(sc => ['first', 'audio', 'layout'].includes(sc.state));
    if (building) v.vvSawBuild = true; else if (v.vvSawBuild) v.vvBuilt = true;
    let st = v.vvBuilt || v.finalReady || v.vids?.length ? vvState(v) : null;
    if (st?.k === 'busy') st = null;   // no banner while it generates: the player shows the progress
    if (st?.k === 'ready') {   // "Version N is ready" shows for 2 seconds, then fades away
      const key = st.x ? `${st.x.n}|${st.x.renderedAt}` : 'legacy';
      if (v.vvReadyKey !== key) { v.vvReadyKey = key; v.vvReadyUntil = Date.now() + 2000; clearTimeout(vvBanner.t); vvBanner.t = setTimeout(() => vvBanner(V()), 2000); }
      if (Date.now() >= v.vvReadyUntil) st = null;
    } if (!st) { el.classList.add('vv-off'); el.setAttribute('aria-hidden', 'true'); return; }   // slides and fades away, keeping its last text
    el.removeAttribute('aria-hidden');
    const tip = wait && st.k === 'draft' ? 'Click Generate video to render this video once every scene is ready.' : st.tip;
    // The message sits on the banner (no tooltip). Redraw only when something changed, so nothing flickers while it generates.
    // A small info icon on the left holds what to do next in its tooltip (shows at once on hover or focus)
    const html = (tip ? `<span class="vv-tipw"><button type="button" class="vv-bi vv-info" aria-label="${esc(tip)}">${INFO_IC}</button><span class="vv-tip" role="tooltip" aria-hidden="true">${esc(tip)}</span></span>`
        : `<span class="vv-bi" aria-hidden="true">${st.k === 'busy' ? '<i class="vv-spin"></i>' : VV_CHECK}</span>`)
      + `<span class="vv-bt">${st.label}</span>`
      + `<span class="vv-bacts">${vvActHTML(v)}</span>`   // phones: the tab bar has no room, so the icons sit here
      + (st.gen ? `<button type="button" class="btn-sm vv-gen" data-genvideo ${wait ? `disabled title="${ready} of ${v.scenes.length} scenes ready"` : 'title="Adds animation, video footage and lip-sync"'}>${st.gen}</button>` : '');
    const cls = `vv-banner ${st.k}`;
    if (el.className !== cls) el.className = cls;
    if (el._html !== html) { el.innerHTML = html; el._html = html; }
  };
  // Download and Export to Studio: icons at the right end of the tab bar. They work on the version on screen once it
  // has a file; until then they're turned off, and the banner and their tooltip say why.
  const vvActs = (v, act) => { act.classList.toggle('vv-ready', vvState(v)?.k === 'ready'); return vvActHTML(v); };
  const vvActHTML = (v) => {
    const st = vvState(v), ready = st?.k === 'ready';
    const off = (verb) => v.finalizing ? `You can ${verb} it when the video is ready` : st?.k === 'stale' ? `Generate ${vvName(st.x)} again to ${verb} it` : `Click Generate video first to ${verb} it`;
    const noExp = !ready ? off('export') : v.exporting ? 'Currently exporting video, try again later' : '';
    // data-tip: a tooltip that shows right away on hover (a title waits about a second)
    return `<button type="button" class="vv-act" data-vvexpnow aria-label="Export to Vyond Studio${noExp ? `. ${esc(noExp)}` : ''}" data-tip="${esc(noExp || 'Export to Vyond Studio')}" ${noExp ? 'aria-disabled="true"' : ''}>${VV_EXP}</button>`
      + `<button type="button" class="vv-act" data-vvdlnow aria-label="Download${ready ? '' : `. ${esc(off('download'))}`}" data-tip="${ready ? 'Download' : esc(off('download'))}" ${ready ? '' : 'aria-disabled="true"'}>${VV_DL}</button>`;
  };
  document.addEventListener('click', (e) => {
    const v = V(); if (!v) return;
    const t = e.target;
    if (t.closest('[data-vvdlnow]')) {
      const st = vvState(v);
      if (st?.k !== 'ready') { toast(st?.k === 'stale' ? `Generate ${vvName(st.x)} again to download it` : v.finalizing ? 'The video is still generating' : 'Generate the video to download it'); return; }
      if (st.x) vvDownload(v, st.x); else downloadVideo();
      return;
    }
    if (t.closest('[data-vvexpnow]')) {
      const st = vvState(v);
      if (st?.k !== 'ready') { toast(st?.k === 'stale' ? `Generate ${vvName(st.x)} again to export it` : v.finalizing ? 'The video is still generating' : 'Generate the video to export it'); return; }
      if (st.x) vvExport(v, st.x); else if (v.legacy) offerRegenerate(); else exportVideo();
      return;
    }
    if (t.closest('.vv-banner [data-genvideo]')) { generateVideo(); return; }
  });
  const vvPick = (v, key) => {
    const shown = vvShown(v);
    if (key === 'draft') { if (!shown || !v.vvDraft) return; vvLoad(v, v.vvDraft.snap); v.vvBase = v.vvDraft.base; v.finalReady = false; v.genSig = null; v.vvDraft = null; }
    else {
      const x = (v.vids || []).find(y => String(y.n) === String(key)); if (!x || x === shown) return false;
      if (!shown) v.vvDraft = { snap: vvSnap(v), base: v.vvBase };   // keep the Draft to come back to
      vvLoad(v, x.snap); v.vvBase = x.n;
    }
    setPlaying(false); setEditing(null); vvSync(v); renderVideo(); return true;
  };
  const vvRenameSave = (v, n, name) => {
    const x = (v.vids || []).find(y => y.n === n); v.vvRenaming = null; if (!x) return;
    name = name.trim(); if (name === `Version ${x.n}`) name = '';
    if (name !== x.name) { x.name = name; VersionsAPI.rename(x.n, name); }
    renderThumbs();
  };
  const vvDownload = (v, x) => { if (!x.file) { toast(`Generate ${vvName(x)} again to download it`); return; } v.vvOpen = false; renderThumbs(); VersionsAPI.download(x.n); downloadVideo(); };
  const vvExport = (v, x) => { if (!x.file) { toast(`Generate ${vvName(x)} again to export it`); return; } if (v.exporting) { toast('Currently exporting video, try again later'); return; } v.vvOpen = false; renderThumbs(); if (v.legacy) { offerRegenerate(); return; } VersionsAPI.exportToStudio(x.n); exportVideo(); };
  // Chat: "go back to version 1", "switch to the draft", "rename version 2 to Sent to legal", "show versions"
  const vvChat = (text) => {
    const v = V(), vids = v?.vids || []; if (!vids.length) return false;
    const say = (html) => { pUser(text); setTimeout(() => pBot(html), 300); return true; };
    const find = (q) => { q = q.trim().replace(/^["“']|["”'.!]$/g, '').toLowerCase(); const m = q.match(/^(?:v|version)\s*(\d+)$/); return vids.find(y => m ? y.n === +m[1] : y.name && y.name.toLowerCase() === q); };
    let m = text.match(/^\s*rename\s+(?:the\s+)?(.+?)\s+(?:to|as)\s+(.+?)\s*$/i);
    if (m) { const x = find(m[1]); if (x) { const old = vvName(x); vvRenameSave(v, x.n, m[2].replace(/^["“']|["”']$/g, '')); return say(`<p>Renamed ${esc(old)} to <strong>${esc(vvName(x))}</strong>.</p>`); } }
    if (/\b(?:list|show|see|what are)\b.*\bversions\b/i.test(text)) return say(`<p>${vids.length} version${vids.length > 1 ? 's' : ''}, newest first:</p><ul>${vids.slice().reverse().map(x => `<li>${esc(vvName(x))}${x.name ? ` (Version ${x.n})` : ''} · ${vvTime(x.renderedAt || x.at)}${x.file ? ' · ready to download' : ''}</li>`).join('')}</ul><p>Say “go back to version 1” to switch.</p>`);
    m = text.match(/^\s*(?:please\s+)?(?:go\s+back\s+to|back\s+to|switch\s+(?:back\s+)?to|revert\s+to|restore|open|use|show(?:\s+me)?)\s+(?:the\s+)?(.+?)\s*$/i);
    if (!m) return false;
    if (/^draft$/i.test(m[1].replace(/[.!]$/, ''))) {
      if (!vvShown(v)) return say('<p>You’re already on the Draft.</p>');
      if (!v.vvDraft) return say('<p>There’s no Draft right now. Edit a scene to start one.</p>');
      vvPick(v, 'draft'); return say('<p>Back on your Draft.</p>');
    }
    const x = find(m[1]); if (!x) return false;
    if (vvShown(v) === x) return say(`<p>You’re already on ${esc(vvName(x))}.</p>`);
    vvPick(v, x.n);
    return say(`<p>Switched to ${esc(vvName(x))}.${x.file ? '' : ' Generate it again to download or export it: it keeps its number.'}${v.vvDraft ? ' Your Draft is kept in the versions menu.' : ''}</p>`);
  };
  document.addEventListener('click', (e) => {
    const v = V(); if (!v) return;
    const t = e.target, btn = t.closest('[data-vvbtn]'), pick = !t.closest('[data-vvrename]') && t.closest('[data-vvpick]');   // the pencil sits inside the name: rename, don't pick
    if (btn) { v.vvOpen = !v.vvOpen; v.vvRenaming = null; renderThumbs(); if (v.vvOpen) document.querySelector('.vv-menu .vv-item')?.focus(); return; }
    if (pick) { v.vvOpen = false; vvPick(v, pick.dataset.vvpick); renderThumbs(); return; }
    const rn = t.closest('[data-vvrename]'); if (rn) { v.vvRenaming = +rn.dataset.vvrename; renderThumbs(); const inp = document.querySelector('.vv-ren'); inp?.focus(); inp?.select(); return; }
    const dl = t.closest('[data-vvdl]'); if (dl) { vvDownload(v, v.vids.find(x => x.n === +dl.dataset.vvdl)); return; }
    const ex = t.closest('[data-vvexp]'); if (ex) { vvExport(v, v.vids.find(x => x.n === +ex.dataset.vvexp)); return; }
    if (v.vvOpen && !t.closest('.vv-menu')) { const ren = document.querySelector('.vv-ren'); if (ren) vvRenameSave(v, +ren.dataset.vvren, ren.value); v.vvOpen = false; renderThumbs(); }
  });
  document.addEventListener('keydown', (e) => {
    const v = V(); if (!v) return;
    const ren = e.target.closest?.('.vv-ren');
    if (ren && e.key === 'Enter') { e.preventDefault(); vvRenameSave(v, +ren.dataset.vvren, ren.value); document.querySelector(`[data-vvpick="${ren.dataset.vvren}"]`)?.focus(); return; }
    if (ren && e.key === 'Escape') { e.preventDefault(); v.vvRenaming = null; renderThumbs(); return; }
    if (e.key === 'Escape' && v.vvOpen) { v.vvOpen = false; renderThumbs(); document.querySelector('[data-vvbtn]')?.focus(); }
  }, true);
  // ── Script editor (scene card): words you can select""")
s=s.replace("</style></head>", """/* Status banner under the tabs: Draft (light amber), generating, ready (light green); Generate video sits on it */
.vv-banner{flex:none;display:flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:8px 20px;box-sizing:border-box;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-body);background:#FFFBEF;position:relative;z-index:9;}
.p-card:has(#paneVideo[hidden]) .vv-banner{display:none;}
/* appear and disappear: the banner opens and closes smoothly while it fades */
.vv-banner{max-height:120px;overflow:visible;transition:max-height .35s cubic-bezier(.4,0,.2,1),min-height .35s cubic-bezier(.4,0,.2,1),padding .35s cubic-bezier(.4,0,.2,1),margin .35s cubic-bezier(.4,0,.2,1),opacity .25s ease,background-color .25s ease;}
.vv-banner.vv-off{overflow:hidden;max-height:0;min-height:0;padding-top:0;padding-bottom:0;margin-top:0!important;opacity:0;pointer-events:none;}
@media (prefers-reduced-motion:reduce){.vv-banner{transition:none;}}
.vv-tipw{position:relative;display:flex;align-items:center;}
.vv-banner .vv-tipw,.vv-banner > .vv-bi{transform:translateY(-1px);}   /* the font's capitals sit 1px above the line's centre: the icon follows them */
.vv-banner .vv-info{width:16px;height:16px;cursor:help;border-radius:50%;}
.vv-banner .vv-info svg{width:16px;height:16px;}
.vv-info:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.vv-tip{position:absolute;z-index:40;left:50%;top:calc(100% + 8px);transform:translateX(-50%);width:max-content;max-width:260px;padding:4px 10px;border-radius:4px;background:var(--color-background-inverse);color:#fff;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:400;text-align:left;white-space:normal;pointer-events:none;opacity:0;}
.vv-tipw:hover .vv-tip,.vv-info:focus-visible + .vv-tip{opacity:1;}
.vv-banner strong{font-weight:500;color:var(--color-text-heading);}
.vv-banner.ready{background:#F3FAF5;}
.vv-banner.busy{background:#F7F8F9;}
.vv-bi{flex:none;width:20px;height:20px;padding:0;border:0;background:none;display:grid;place-items:center;color:var(--color-icon-default);}
.vv-banner.ready .vv-bi{color:#1E7B43;}
.vv-banner.busy .vv-bi,.vv-banner.stale .vv-bi{color:var(--color-icon-default);}
.vv-bi svg{width:20px;height:20px;}
.vv-bt{display:block;min-width:0;}   /* one line where it fits, wraps where it doesn't */
.vv-spin{width:14px;height:14px;border:1.5px solid currentColor;border-right-color:transparent;border-radius:50%;animation:vvspin .8s linear infinite;}
@keyframes vvspin{to{transform:rotate(360deg);}}
.vv-bt{min-width:0;}
.vv-banner .vv-gen{flex:none;display:inline-flex;align-items:center;height:32px;margin-left:8px;padding:0 16px;font-size:var(--font-size-body);line-height:var(--line-height-body);}
.vv-banner .vv-gen:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.p-tab .p-draft{display:none!important;}   /* the banner says Draft */
/* Download and Export to Studio: icon buttons at the right end of the tab bar */
.p-tabs > .p-tabact{margin-left:auto;gap:4px;}
.vv-bacts{display:none;}
.vv-act{position:relative;}
.vv-act[data-tip]::after{content:attr(data-tip);position:absolute;z-index:40;right:0;top:calc(100% + 6px);width:max-content;max-width:240px;padding:4px 10px;border-radius:4px;background:var(--color-background-inverse);color:#fff;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:400;text-align:left;white-space:normal;pointer-events:none;opacity:0;}
.vv-act[data-tip]:hover::after,.vv-act[data-tip]:focus-visible::after{opacity:1;}
.vv-bacts .vv-act,.p-tabact .vv-act{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--color-icon-default);cursor:pointer;}
.vv-bacts .vv-act svg,.p-tabact .vv-act svg{width:20px;height:20px;}
.vv-bacts .vv-act:hover,.p-tabact .vv-act:hover{background:var(--color-background-surface-hover);color:var(--color-text-heading);}
.vv-bacts .vv-act[aria-disabled="true"],.p-tabact .vv-act[aria-disabled="true"]{color:var(--color-text-disabled);background:transparent;cursor:not-allowed;}
.vv-bacts .vv-act:focus-visible,.p-tabact .vv-act:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.p-card > .p-tabs{z-index:10;}
@media (max-width:640px){.p-tabs > .p-tabact{display:none;}.vv-banner{justify-content:flex-start;flex-wrap:wrap;row-gap:4px;padding:8px 8px 8px 16px;}.vv-banner .vv-bt{flex:1 1 180px;}.vv-bacts{display:flex;gap:0;margin-left:auto;order:9;}.vv-banner .vv-gen{margin-left:auto;}.vv-banner .vv-gen ~ .vv-bacts,.vv-banner:has(.vv-gen) .vv-bacts{margin-left:0;}}   /* above the banner: its underline and the versions menu stay on top */
@media (max-width:900px){.p-tabs:has(> .p-tabact){flex-wrap:nowrap;}.p-tabs > .p-tabact{order:0;flex-basis:auto;margin:-6px 0 0 auto;align-self:flex-start;}}
/* Versions menu */
.p-tabact{display:flex;align-items:center;gap:8px;}
/* Versions pill: same type as the Draft label (caption, medium), next to the Video tab */
.p-tabs > .vv-tab{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:16px;margin-left:-24px;padding-left:8px;z-index:5;}   /* built like a tab: 20px line, 16px gap, underline */
.p-tabs > .vv-tab::after{content:'';align-self:stretch;height:0;border-bottom:1.5px solid transparent;margin:-0.5px 0 0 -8px;}   /* the active tab's underline runs on under the pill */
.p-tabs > .p-tab[aria-selected="true"] + .vv-tab::after{border-color:var(--color-brand);}
.p-tabs > .vv-tab[hidden]{display:none;}
.vv-tab .vv{position:relative;flex:none;display:flex;height:20px;}   /* exactly the tab label's line, so the underlines meet */
.vv-tab .vv-btn{display:inline-flex;align-items:center;gap:2px;height:20px;max-width:180px;padding:1px 4px 0 8px;border:1px solid var(--color-border-default,#C2CBD0);border-radius:999px;background:transparent;font:inherit;font-size:var(--font-size-caption);line-height:var(--line-height-caption);font-weight:500;color:var(--color-text-body);white-space:nowrap;cursor:pointer;box-sizing:border-box;}
.vv-tab .vv-btn.draft{border-color:var(--color-brand);color:var(--color-brand);}
.vv-tab .vv-btn:hover{background:var(--color-background-surface-hover);}
.vv-tab .vv-btn.draft:hover{background:var(--color-brand-tint,#FCEEE7);}
.vv-tab .vv-btn:focus-visible{outline:2px solid var(--color-brand);outline-offset:1px;}
.vv-tab .vv-lbl{min-width:0;overflow:hidden;text-overflow:ellipsis;}
.vv-tab .vv-btn svg{flex:none;width:12px;height:12px;transition:transform .15s;}
.vv-tab .vv-btn[aria-expanded="true"] svg{transform:rotate(180deg);}
@media (max-width: 640px), (max-width: 900px) and (pointer: coarse){.vv-tab .vv-btn{padding-top:0;}}
.vv-tab .vv-menu{position:absolute;left:0;top:calc(100% + 4px);z-index:30;width:320px;max-height:min(420px,60vh);overflow:auto;padding:4px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-background-surface);box-shadow:var(--shadow-4);}
.vv-tab .vv-menu[hidden]{display:none;}
.vv-tab .vv-row{position:relative;display:flex;align-items:center;gap:8px;min-height:52px;padding:8px 4px 8px 8px;border-radius:4px;box-sizing:border-box;}
.vv-tab .vv-row:hover,.vv-tab .vv-row:focus-within{background:var(--color-background-surface-hover);}
.vv-tab .vv-item{position:absolute;inset:0;z-index:0;width:100%;padding:0;border:0;border-radius:4px;background:transparent;cursor:pointer;}
.vv-tab .vv-row > :not(.vv-item){position:relative;z-index:1;pointer-events:none;}   /* clicks fall through to the row's button */
.vv-tab .vv-row .vv-ic,.vv-tab .vv-row .vv-ren{pointer-events:auto;}
.vv-tab .vv-item:focus-visible,.vv-tab .vv-ic:focus-visible{outline:2px solid var(--color-brand);outline-offset:-2px;}
.vv-tab .vv-tick{flex:none;width:16px;height:16px;display:grid;place-items:center;color:var(--color-brand-hover);}
.vv-tab .vv-tick svg{width:16px;height:16px;}
.vv-tab .vv-txt{flex:1;min-width:0;display:flex;flex-direction:column;}
.vv-tab .vv-name{display:flex;align-items:center;gap:2px;min-width:0;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-heading);}
.vv-tab .vv-nm{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.vv-tab .vv-row.on .vv-nm{font-weight:500;}
.vv-tab .vv-name[data-vvpick]{align-self:flex-start;max-width:100%;pointer-events:auto;cursor:pointer;}   /* hovering the name (not the whole row) shows the pencil; a click still picks */
.vv-tab .vv-pen{width:20px!important;height:20px!important;border-radius:4px!important;opacity:0;transition:opacity .12s;}
.vv-tab .vv-pen svg{width:14px!important;height:14px!important;}
.vv-tab .vv-name:hover .vv-pen,.vv-tab .vv-pen:focus-visible{opacity:1;}
@media (hover:none){.vv-tab .vv-pen{opacity:1;}}
.vv-tab .vv-sub{font-size:var(--font-size-caption);line-height:var(--line-height-caption);color:var(--color-text-subtle);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.vv-tab .vv-acts{display:flex;gap:2px;flex:none;}
.vv-tab .vv-ic{display:grid;place-items:center;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:var(--color-icon-default);cursor:pointer;}
.vv-tab .vv-ic svg{width:16px;height:16px;}
.vv-tab .vv-ic:hover{background:var(--color-background-surface);color:var(--color-text-heading);}
.vv-tab .vv-ic[aria-disabled="true"]{opacity:.35;cursor:not-allowed;}
.vv-tab .vv-ren{width:100%;height:28px;padding:0 8px;border:1px solid var(--color-brand);border-radius:6px;font:inherit;font-size:var(--font-size-body);color:var(--color-text-heading);background:var(--color-background-surface);}
.vv-tab .vv-ren:focus{outline:none;box-shadow:0 0 0 2px var(--color-brand-border);}
</style></head>""")
# Download and export live in the versions menu, so the player has no ••• menu
i=s.index('<div class="vp-more">'); j=s.index('</div></div>', i)+len('</div></div>')
s=s[:i]+s[j:]
open(dst,'w').write(s); print('ok')
