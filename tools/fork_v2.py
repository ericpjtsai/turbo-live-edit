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
    "pBot('<p>'+vvSaid(vRec)+' Download it or export it to Vyond Studio with the Download and Export buttons at the top right. If you edit a scene, the player shows a Preview until you generate the video again.</p>")
# The main button carries the state (Generate video → Generating… → Export), with version history beside it
rep("${v.finalizing ? 'Generating…' : 'Generate video'}</button>`;",
    "${v.finalizing ? 'Generating…' : 'Generate video'}</button>`; vvActs(v, act, count); vvBanner(v);")
rep("const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = !!v.finalReady;",
    "vvSync(v); const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = !!(v.finalReady || v.vids?.length); /* once there are versions, the versions pill replaces Draft */")
rep("""    act.innerHTML = `<button type="button" class="btn-sm" data-genvideo""",
    """    const vvGenOld = `<button type="button" class="btn-sm" data-genvideo""")
rep("const noDownload = v.finalReady ? '' : 'Generate the video to download it';",
    "const vvFile = (v.vids || []).find(x => x.file), noDownload = v.finalReady ? '' : vvFile ? `Generate this storyboard to download it. ${vvName(vvFile)} can be downloaded from the versions menu` : 'Generate the video to download it';")
# The tab is called Video in Versions 2 and 3
rep('data-tab="video"><span class="p-tab-l">Storyboard<span class="p-draft">Draft</span></span></button>',
    'data-tab="video"><span class="p-tab-l">Video<span class="p-draft">Draft</span></span></button>')
# At the project brief there is no storyboard yet: no banner either
rep("    if (S?.demoBrief) { pTabs.querySelector('.p-tabact')?.remove(); return; }",
    "    if (S?.demoBrief) { vvActEl().remove(); document.querySelector('.vv-banner')?.classList.add('vv-off'); return; }")
# The video's buttons sit at the top of the script panel on wide screens (Versions 2 and 4); elsewhere in the tab bar
rep("    let act = pTabs.querySelector('.p-tabact'); if (!act) { act = document.createElement('div'); act.className = 'p-tabact'; }\n    pTabs.appendChild(act);",
    "    const act = vvActEl(); if (!act.isConnected) pTabs.appendChild(act);")
# The player says Preview until the video is generated; its tooltip holds what used to be the "… not generated" notice
rep("const notice = !early && !v.finalizing ? pendingSceneLabel(v, sc) : '';",
    "const notice = (() => { const t = vvTag(v, early ? '' : pendingSceneLabel(v, sc)); return t && t.word ? t : ''; })();   // only \"Preview\" while the video is a draft; no version name or history menu (that design is on eric/v4-versioning-draft-design)")
rep('''${notice?`<span class="v5-asset-notice${v.noticeOff?' off':''}${rv?' vt-late':''}"${rv?` style="animation-delay:${900-rv.age}ms"`:''}><button type="button" class="ni" data-opennotice aria-label="${esc(notice)}" title="${esc(notice)}" ${v.noticeOff?'':'tabindex="-1"'}>${INFO_IC}</button><span class="nt">${notice}</span><button type="button" class="nx" data-closenotice aria-label="Collapse" ${v.noticeOff?'tabindex="-1"':''}>${XS}</button></span>`:''}''',
    '''${notice?`<span class="vv-prev vv-prev-only vv-draft"><span class="vv-prev-b" tabindex="0" aria-describedby="vvpt${i}"><span class="vv-dt">Draft</span></span><span class="vv-prev-tip" id="vvpt${i}" role="tooltip">${esc(early ? '' : pendingSceneLabel(v, sc)) || 'Animation &amp; lip-sync not generated'}</span></span>`:''}''')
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
  const VV_CARET = '<svg class="vv-caret" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
  const VV_CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.75 12a8.25 8.25 0 1 0 2.42-5.83"/><path d="M3.75 3.75v3.6h3.6"/><path d="M12 7.5V12l3 2"/></svg>';   // version history
  const VV_RESTORE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
  const VV_GRID = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12.75 15C12.75 13.7574 13.7574 12.75 15 12.75H20.25C21.4926 12.75 22.5 13.7574 22.5 15V20.25C22.5 21.4926 21.4926 22.5 20.25 22.5H15C13.7574 22.5 12.75 21.4926 12.75 20.25V15ZM15 14.25C14.5858 14.25 14.25 14.5858 14.25 15V20.25C14.25 20.6642 14.5858 21 15 21H20.25C20.6642 21 21 20.6642 21 20.25V15C21 14.5858 20.6642 14.25 20.25 14.25H15Z"/><path fill-rule="evenodd" d="M1.5 3.75C1.5 2.50736 2.50736 1.5 3.75 1.5H9C10.2426 1.5 11.25 2.50736 11.25 3.75V9C11.25 10.2426 10.2426 11.25 9 11.25H3.75C2.50736 11.25 1.5 10.2426 1.5 9V3.75ZM3.75 3C3.33579 3 3 3.33579 3 3.75V9C3 9.41421 3.33579 9.75 3.75 9.75H9C9.41421 9.75 9.75 9.41421 9.75 9V3.75C9.75 3.33579 9.41421 3 9 3H3.75Z"/><path fill-rule="evenodd" d="M1.5 15C1.5 13.7574 2.50736 12.75 3.75 12.75H9C10.2426 12.75 11.25 13.7574 11.25 15V20.25C11.25 21.4926 10.2426 22.5 9 22.5H3.75C2.50736 22.5 1.5 21.4926 1.5 20.25V15ZM3.75 14.25C3.33579 14.25 3 14.5858 3 15V20.25C3 20.6642 3.33579 21 3.75 21H9C9.41421 21 9.75 20.6642 9.75 20.25V15C9.75 14.5858 9.41421 14.25 9 14.25H3.75Z"/><path fill-rule="evenodd" d="M12.75 3.75C12.75 2.50736 13.7574 1.5 15 1.5H20.25C21.4926 1.5 22.5 2.50736 22.5 3.75V9C22.5 10.2426 21.4926 11.25 20.25 11.25H15C13.7574 11.25 12.75 10.2426 12.75 9V3.75ZM15 3C14.5858 3 14.25 3.33579 14.25 3.75V9C14.25 9.41421 14.5858 9.75 15 9.75H20.25C20.6642 9.75 21 9.41421 21 9V3.75C21 3.33579 20.6642 3 20.25 3H15Z"/></svg>';
  const VV_PLAYSQ = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M1.5 3.75C1.5 2.50736 2.50736 1.5 3.75 1.5H20.25C21.4926 1.5 22.5 2.50736 22.5 3.75V20.25C22.5 21.4926 21.4926 22.5 20.25 22.5H3.75C2.50736 22.5 1.5 21.4926 1.5 20.25V3.75ZM3.75 3C3.33579 3 3 3.33579 3 3.75V20.25C3 20.6642 3.33579 21 3.75 21H20.25C20.6642 21 21 20.6642 21 20.25V3.75C21 3.33579 20.6642 3 20.25 3H3.75ZM9.12377 7.85128C9.35507 7.7171 9.64031 7.71623 9.87243 7.84898L15.8724 11.2803C16.104 11.4128 16.2478 11.6582 16.2501 11.925C16.2523 12.1918 16.1128 12.4396 15.8835 12.576L9.88349 16.1446C9.6517 16.2825 9.36374 16.2853 9.12932 16.152C8.89489 16.0186 8.7501 15.7697 8.7501 15.5V8.50003C8.7501 8.23263 8.89247 7.98545 9.12377 7.85128ZM10.2501 9.79294V14.1813L14.0116 11.9441L10.2501 9.79294Z"/></svg>';
  const VV_BOARD = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M4 2.75C2.75736 2.75 1.75 3.75736 1.75 5V19C1.75 20.2426 2.75736 21.25 4 21.25H20C21.2426 21.25 22.25 20.2426 22.25 19V5C22.25 3.75736 21.2426 2.75 20 2.75H4ZM6.5 4.25H4C3.58579 4.25 3.25 4.58579 3.25 5V7.53125H6.5V4.25ZM3.25 9.03125V13.9062H6.5V9.03125H3.25ZM3.25 15.4062V19C3.25 19.4142 3.58579 19.75 4 19.75H6.5V15.4062H3.25ZM8 19.75H20C20.4142 19.75 20.75 19.4142 20.75 19V15.4062H8V19.75ZM20.75 13.9062V9.03125H8V13.9062H20.75ZM20.75 7.53125V5C20.75 4.58579 20.4142 4.25 20 4.25H8V7.53125H20.75Z"/></svg>';   // storyboard view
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
      return `<div class="vv-dl"><button type="button" class="vv-act" data-vvdlbtn aria-haspopup="menu" aria-expanded="${!!v.vvDlOpen}" aria-label="Download" data-tip="Download">${VV_DL}</button>`
        + `<div class="vv-dlmenu" role="menu" aria-label="Download" ${v.vvDlOpen ? '' : 'hidden'}>`
        + `<button type="button" role="menuitem" data-vvdlnow ${off(noVid)}>${VV_DL}<span>Download video</span></button>`
        + `<button type="button" role="menuitem" data-vvscript>${VV_DL}<span>Download script</span></button></div></div>`
        + `<button type="button" class="vv-act" data-vvexpnow ${noExp ? 'aria-disabled="true"' : ''} aria-label="Export to Vyond Studio${noExp ? `. ${noExp}` : ''}" data-tip="${noExp ? `Export to Vyond Studio · ${noExp}` : 'Export to Vyond Studio (Beta)'}">${VV_EXP}</button>`;
    };
    let main;
    // Both buttons are always there. Generate video works only when there is something to generate: a draft (edits not
    // generated yet) or an older version whose file is gone. On a generated video it's off.
    const gen = (why, done) => { const wait = !why && count !== v.scenes.length; why ||= wait ? `Drafting scenes (${count} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.` : '';
      return `<button type="button" class="btn-sm vv-gen" data-genvideo ${why ? `disabled data-tip="${why}" aria-description="${why}"` : 'title=""'}>${done ? 'Generated' : 'Generate video'}</button>`; };   // Generated once the video on screen is rendered
    if (st.k === 'view') main = st.x?.file ? dl(true) + gen('This version is generated. You can generate again after you edit a scene.', true) : dl(false) + gen();   // an older version has no file: generate it again to download it
    else if (st.k === 'busy') main = dl(false) + '<button type="button" class="btn-sm vv-gen" disabled data-tip="Generating the video. You can make another after it finishes." aria-description="Generating the video">Generating…</button>';
    else if (st.k === 'ready') main = dl(true) + gen('This video is generated. You can generate again after you edit a scene.', true);
    else main = dl(false) + gen();   // a draft: the latest video is exported from the version history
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
    const mv = (ev) => vvSetPH(h0 + ev.clientY - y0), up = () => { sp.classList.remove('on'); sp.removeEventListener('pointermove', mv); sp.removeEventListener('pointerup', up); sp.removeEventListener('pointercancel', up); };
    sp.addEventListener('pointermove', mv); sp.addEventListener('pointerup', up); sp.addEventListener('pointercancel', up); });
  document.addEventListener('keydown', (e) => { const sp = e.target.closest?.('.vv-split'); if (!sp || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault(); vvSetPH((document.getElementById('vp')?.getBoundingClientRect().height || 300) + (e.key === 'ArrowDown' ? 24 : -24)); });
  // Edit scene sits left of the player's tag, whose width follows the version name
  // One tag on the player, above the scene layers and the loading cover, so it never fades or blinks with them.
  // Each scene still writes its own (hidden) tag; this copies the one of the scene on screen.
  // The tag sits beside the player (in its parent), not inside it: the player redraws itself while scenes load,
  // and a tag inside would be rebuilt each time, so it and its tooltip would blink.
  const vvTagPos = () => {
    const m = vvTagW.node, vp = document.getElementById('vp'); if (!m || !vp || m.parentNode !== vp.parentNode) return;
    const t = vp.offsetTop + 12 + 'px', l = vp.offsetLeft + 12 + 'px', mw = Math.max(30, vp.offsetWidth - 24 - 96) + 'px';   // top left; leaves room for Edit on the right
    if (m.style.top !== t) m.style.top = t; if (m.style.left !== l) m.style.left = l; m.style.right = 'auto'; if (m.style.getPropertyValue('--vv-note-max') !== mw) m.style.setProperty('--vv-note-max', mw);
  };
  const vvTagW = () => {
    const vp = document.getElementById('vp'); if (!vp?.parentNode) return;
    const src = vp.querySelector('.vp-l.on .vv-prev') || vp.querySelector('.vp-l .vv-prev');
    let m = vvTagW.node;
    if (!src) { if (m?.isConnected && !m._rm) m._rm = setTimeout(() => { m._rm = 0; if (!document.querySelector('#vp .vp-l .vv-prev')) m.remove(); }, 400); return; }   /* the scenes redraw for a moment without a tag: keep it */
    if (m?._rm) { clearTimeout(m._rm); m._rm = 0; }
    if (!m) { m = vvTagW.node = document.createElement('span'); }
    if (m.parentNode !== vp.parentNode) vp.parentNode.appendChild(m);
    const c = src.className + ' vv-prev-out'; if (m.className !== c) m.className = c;
    const tip = src.querySelector('.vv-prev-tip')?.textContent || '', h = src.innerHTML.replace(/vvpt\d+/g, 'vvptm').replace(/(<span class="vv-prev-tip"[^>]*>)[^<]*/, '$1');
    if (m._h !== h) { m.innerHTML = h; m._h = h; }   // rebuilt only when the tag itself changes; a new tooltip text is swapped in place, so it doesn't blink
    const mt = m.querySelector('.vv-prev-tip'); if (mt && mt.textContent !== tip) mt.textContent = tip;
    vvTagPos();
    if (vvTagW.ro?.el !== vp) { vvTagW.ro?.disconnect(); vvTagW.ro = new ResizeObserver(vvTagPos); vvTagW.ro.el = vp; vvTagW.ro.observe(vp); vvTagW.ro.observe(vp.parentNode); }
  };
  new MutationObserver(vvTagW).observe(paneVideo, { childList: true, subtree: true });
  // The version history menu: one node on the page, opened under the player's tag
  const vvTagBtn = () => [...document.querySelectorAll('#vp .vv-prev-b')].find(b => b.offsetParent);
  let vvMenuNode = null;
  const vvPosMenu = () => {
    const m = vvMenuNode, v = V(); if (!m || !v) return;
    const b = v.vvOpen && vvTagBtn();
    if (v.vvOpen && !b) { v.vvOpen = false; renderThumbs(); return; }
    if (!b) return;
    const r = b.getBoundingClientRect();
    const mh = m.firstElementChild?.offsetHeight || 0, below = r.bottom + 6 + mh <= innerHeight - 8;   // opens upward when it doesn't fit below
    m.style.top = (below ? r.bottom + 6 : Math.max(8, r.top - 6 - mh)) + 'px'; m.style.right = Math.max(12, innerWidth - r.right) + 'px';
  };
  addEventListener('resize', vvPosMenu); addEventListener('scroll', vvPosMenu, true);
  const vvMenu = (v) => {
    if (!vvMenuNode) { vvMenuNode = document.createElement('div'); vvMenuNode.className = 'vv vv-pm'; document.body.appendChild(vvMenuNode); }
    const h = vvMenuHTML(v); if (vvMenuNode._h !== h) { vvMenuNode.innerHTML = h; vvMenuNode._h = h; }
    if (v.vvOpen) requestAnimationFrame(vvPosMenu);
  };
  const vvActs = (v, act, count) => {
    vvPlaceActs(); vvMenu(v);
    const h = vvActHTML(v, count), vt = pTabs.querySelector('.p-tab[data-tab="video"]');
    if (vt && v._vvViewH) {
      let n = pTabs.querySelector(':scope > .vv-tabview'); if (!n) { n = document.createElement('span'); n.className = 'vv-tabview'; }
      if (n.previousElementSibling !== vt) vt.after(n);
      if (n._h !== v._vvViewH) { n.innerHTML = v._vvViewH; n._h = v._vvViewH; }
    }
    if (act._vvH !== h) { act.innerHTML = h; act._vvH = h; }   // redraw only on change, so a tooltip or an open menu doesn't flicker
    document.getElementById('paneVideo')?.classList.toggle('vv-viewing', !!v.vvView);
  };
  // ── Player tag: "Preview" until the video is generated. Its tooltip says what the final video adds to the scene on screen.
  const vvPreviewTip = (label) => ({
    'Animation & lip-sync not generated': 'Animation and lip-sync will be added in the final video.',
    'Lip-sync not generated': 'Lip-sync will be added in the final video.',
    'Animation not generated': 'Animation will be added in the final video.',
    'Video footage not generated': 'Video footage will be added in the final video.',
    'Motion not generated': 'Motion will be added in the final video.',
  })[label] || 'Generate video to make the final video.';
  // The tag also names what is on screen: Draft (never generated) · V.1 video (a generated version) · V.1 draft (edits made on Version 1).
  // It stays up while scenes load, without fading in, so it doesn't blink.
  const vvTag = (v, label) => {
    const st = vvState(v); if (!st) return null;
    const x = st.x, P = 'Preview', G = '';   // a generated video needs no word (the button says Generated); anything else is a Preview
    if (x?.file) return { word: G, name: `V.${x.n} video`, tip: 'The generated video for this version.' };
    if (st.k === 'view' && x) return { word: P, name: `V.${x.n} video`, tip: 'Generate this version again to download or export it.' };
    if (st.k === 'ready') return { word: G, name: 'Video', tip: 'The generated video.' };
    if (x) return { word: P, name: `V.${x.n} video`, tip: vvPreviewTip(label) };
    return { word: P, name: vvDraftName(v, true), tip: st.k === 'busy' ? 'Generating the final video.' : vvPreviewTip(label) };
  };;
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
    const offExp = t.closest('[data-vvexpnow][aria-disabled="true"]'); if (offExp) { toast(offExp.dataset.tip.split(' · ').pop()); return; }
    if (t.closest('[data-vvscript]')) {   // plain-text script of the storyboard on screen (stand-in for the real export)
      v.vvDlOpen = false; renderThumbs();
      const txt = v.scenes.map((sc, i) => { const r = sc.versions[sc.cur]; return `Scene ${i + 1} — ${sc.title} (${sc.dur}s)\nScript: ${r.script}\nOn-screen:\n${String(r.onscreen || '').split('\n').map(x => `• ${x}`).join('\n')}`; }).join('\n\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'script.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return;
    }
    if (t.closest('[data-vvdlnow]')) { const st = vvState(v), x = st?.x?.file ? st.x : st?.f; if (x) vvDownload(v, x); else { v.vvDlOpen = false; renderThumbs(); downloadVideo(); } return; }
    if (t.closest('[data-vvexpnow]')) { const st = vvState(v), x = st?.x?.file ? st.x : st?.f; if (x) vvExport(v, x); else if (v.exporting) toast('Currently exporting video, try again later'); else { v.vvDlOpen = false; renderThumbs(); if (v.legacy) offerRegenerate(); else exportVideo(); } return; }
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
  // ── Script editor (scene card): words you can select""")
s=s.replace("</style></head>", """/* Strip under the tabs while an older version is on screen: what you're viewing, Back to current, Restore */
.vv-banner{flex:none;display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:48px;padding:8px 12px 8px 20px;box-sizing:border-box;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-body);background:var(--color-background-surface-subtle);position:relative;z-index:9;}
.p-card:has(#paneVideo[hidden]) .vv-banner{display:none;}
/* appear and disappear: the strip opens and closes smoothly while it fades */
.vv-banner{max-height:120px;overflow:visible;transition:max-height .35s cubic-bezier(.4,0,.2,1),min-height .35s cubic-bezier(.4,0,.2,1),padding .35s cubic-bezier(.4,0,.2,1),margin .35s cubic-bezier(.4,0,.2,1),opacity .25s ease;}
.vv-banner.vv-off{overflow:hidden;max-height:0;min-height:0;padding-top:0;padding-bottom:0;margin-top:0!important;opacity:0;pointer-events:none;}
.vv-banner.nudge{animation:vvnudge .45s ease;}   /* a press on an edit button while viewing points here */
@keyframes vvnudge{20%{transform:translateX(-4px);}40%{transform:translateX(4px);}60%{transform:translateX(-2px);}80%{transform:translateX(2px);}}
@media (prefers-reduced-motion:reduce){.vv-banner{transition:none;}.vv-banner.nudge{animation:none;}}
.vv-banner strong{font-weight:500;color:var(--color-text-heading);}

.vv-bt{display:block;min-width:0;}
.vv-bbtns{flex:none;display:flex;align-items:center;gap:4px;}
.vv-back,.vv-restore{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:0;border-radius:6px;background:transparent;font:inherit;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:400;color:var(--color-text-body);white-space:nowrap;cursor:pointer;}   /* the same type as the banner text */
.vv-back:hover{background:var(--color-background-surface-hover);color:var(--color-text-heading);}
.vv-restore{background:var(--color-background-surface);box-shadow:inset 0 0 0 1px var(--color-border-subtle);color:var(--color-text-heading);}
.vv-restore:hover{background:var(--color-background-surface-hover);}
.vv-restore svg{width:16px;height:16px;}
.vv-back:focus-visible,.vv-restore:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
/* read-only while viewing: no edit buttons on the player, the thumbnails or the script */
#paneVideo.vv-viewing .vp-editbtn,#paneVideo.vv-viewing .vt-editbtn,#paneVideo.vv-viewing .v10-editic{display:none!important;}
.p-tab .p-draft{display:none!important;}   /* the player's Preview tag says it */
/* Player tag: Preview until the video is generated; the tooltip says what the final video adds */
#paneVideo .v5-asset-notice{display:none;}
#paneVideo .vv-prev{position:absolute;top:12px;right:12px;z-index:8;}
#vp:has(.vp-cover) > .vv-prev{z-index:9;}
#vp:has(> .vv-prev) .vp-editbtn{top:52px;right:12px;}   /* Edit scene sits under the player's tag */
#paneVideo .vv-prev-b{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 10px;border:0;border-radius:8px;background:var(--color-background-surface);color:var(--color-text-heading);font:inherit;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:500;cursor:pointer;box-shadow:var(--shadow-4);}   /* same size and spacing as Edit scene */
#paneVideo .vv-prev-b > *{display:flex;align-items:center;}
#paneVideo .vv-prev-sep{width:1px;height:12px;margin:0 4px;background:var(--color-border-subtle);}
#paneVideo .vv-prev-v{font-weight:400;color:var(--color-text-body);}
#paneVideo .vv-prev-b{cursor:pointer;}
#paneVideo .vv-prev-b:hover{background:var(--color-background-surface-hover);}
#paneVideo .vv-prev-b[aria-expanded="true"] + .vv-prev-tip{opacity:0!important;}
#paneVideo .vv-prev-b svg{display:block;width:14px;height:14px;color:var(--color-icon-default);}
#paneVideo .vv-prev-i{margin-right:2px;}
#paneVideo .vv-prev-b svg.vv-caret{width:12px;height:12px;margin-left:2px;}
#paneVideo .vv-prev-b:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
#paneVideo .vv-prev-tip{position:absolute;right:0;top:calc(100% + 6px);width:max-content;max-width:240px;padding:4px 10px;border-radius:4px;background:var(--color-background-inverse);color:#fff;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:400;pointer-events:none;opacity:0;transition:opacity .12s;}
#paneVideo .vv-prev:has(.vv-prev-i:hover) .vv-prev-tip,#paneVideo .vv-prev-b:focus-visible + .vv-prev-tip{opacity:1;}   /* only the info icon shows the tooltip */
#paneVideo .vv-prev-i{display:grid;place-items:center;}
#vp .vp-l .vv-prev{display:none;}   /* the player's single tag shows instead */
/* Right end of the tab bar: version history (clock), then the main button */
.p-tabact{display:flex;align-items:center;gap:8px;}
.p-tabs > .p-tabact{margin-left:auto;gap:8px;}
.vv-act{position:relative;}
.vv-act[data-tip]::after{content:attr(data-tip);position:absolute;z-index:40;right:0;top:calc(100% + 6px);width:max-content;max-width:240px;padding:4px 10px;border-radius:4px;background:var(--color-background-inverse);color:#fff;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:400;text-align:left;white-space:normal;pointer-events:none;opacity:0;}
.vv-act[data-tip]:hover::after,.vv-act[data-tip]:focus-visible::after{opacity:1;}
.vv-act[aria-expanded="true"]::after{display:none;}
.p-tabact .vv-act{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--color-icon-default);cursor:pointer;}
.p-tabact .vv-act svg{width:20px;height:20px;}
.p-tabact .vv-act:hover,.p-tabact .vv-act[aria-expanded="true"]{background:var(--color-background-surface-hover);color:var(--color-text-heading);}
.p-tabact .vv-act:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.p-card > .p-tabs{z-index:10;}   /* above the strip: the menus stay on top */
#paneVideo #vCard [data-boardexport]{display:none!important;}   /* Download script lives in Export */
.vv-dlsep{height:1px;margin:4px 0;background:var(--color-border-subtle);}
#pTabs:has(.p-tab[data-tab="brief"][aria-selected="true"]) .p-tabact{display:none!important;}   /* the video's buttons show only on the Video tab */
/* On wide screens the video's buttons sit at the top of the script panel (Versions 2 and 4) */
#paneVideo #vCard:has(> .p-tabact){overflow:visible;}
#vCard > .p-tabact{flex:none;align-self:stretch;width:100%;box-sizing:border-box;display:flex;justify-content:flex-end;gap:8px;padding:0 0 16px;margin:12px 0 16px;border-bottom:1px solid var(--color-border-subtle);}   /* Generate video lines up with the player tag; even space around the line */
/* Download and Export: two icon buttons */
.vv-tabview{display:flex;align-items:flex-start;margin:-6px 0 0 auto;}   /* video / storyboard view: a segmented control at the right end of the tab row, centred on the tab text */
@media (max-width:640px){.vv-tabview{margin-top:-4px;}}
@media (min-width:641px){#pTabs:has(> .p-tabact):not(:has(.vv-tabview [data-sbview="board"].on)) > .vv-tabview{order:5;margin-left:16px;}}   /* with the buttons in the tab row, the control goes after them, at the far right */
.vv-seg{display:inline-flex;gap:2px;padding:2px;border-radius:9999px;background:var(--color-background-surface-subtle);}
.vv-tabview .vv-seg-b{display:grid;place-items:center;width:36px;height:28px;padding:0;border:0;border-radius:9999px;background:transparent;color:var(--color-icon-default);cursor:pointer;position:relative;transition:background .15s,box-shadow .15s,color .15s;}
.vv-tabview .vv-seg-b svg{width:16px;height:16px;}
.vv-tabview .vv-seg-b:hover{color:var(--color-text-heading);}
.vv-tabview .vv-seg-b.on{background:var(--color-background-surface);color:var(--color-text-heading);box-shadow:var(--shadow-4);cursor:default;}
.vv-tabview .vv-seg-b:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
#pTabs:has(.vv-tabview [data-sbview="board"].on) .p-tabact{display:none!important;}   /* storyboard view: no Download, Export or Generate */
#pTabs:has(.p-tab[data-tab="brief"][aria-selected="true"]) .vv-tabview{display:none;}
.p-tabact .vv-sep{flex:none;align-self:center;width:1px;height:20px;background:var(--color-border-subtle);}
.p-tabact .vv-act[aria-disabled="true"]{color:var(--color-text-disabled);cursor:not-allowed;}
.p-tabact .vv-act[aria-disabled="true"]:hover{background:transparent;}
.p-tabact .vv-dl{flex:none!important;}
@keyframes vvFadeIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}
.vv-fade{animation:vvFadeIn .24s ease-out;}
@media (prefers-reduced-motion:reduce){.vv-fade{animation:none;}}
.p-tabact .vv-gen{order:-1;margin-right:auto;}
.p-tabact .vv-gen[data-tip]{position:relative;overflow:visible;}
.p-tabact .vv-gen:disabled{opacity:1;background:var(--color-background-surface-subtle);color:var(--color-text-disabled);}   /* the same look as before, without fading the tooltip */
.p-tabact .vv-gen[data-tip]::after{content:attr(data-tip);position:absolute;z-index:40;left:0;top:calc(100% + 6px);width:max-content;max-width:260px;padding:4px 10px;border-radius:4px;background:var(--color-background-inverse);color:var(--color-icon-inverse);font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:400;text-align:left;white-space:normal;pointer-events:none;opacity:0;transition:opacity .15s;}
.p-tabact .vv-gen[data-tip]:hover::after,.p-tabact .vv-gen[data-tip]:focus-visible::after{opacity:1;}   /* says why it's off, or what it does */   /* Generate video on the left, Download and Export on the right */
/* Export: one button, two ways out */
.vv-dl{position:relative;display:flex;}
.vv-dl2 .vv-dlbtn{background:var(--color-background-surface);color:var(--color-text-heading);border:1px solid var(--color-border-subtle);}
.vv-dl2 .vv-dlbtn:hover{background:var(--color-background-surface-hover);}
.vv-dlhd{padding:6px 12px 4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);color:var(--color-text-subtle);}
.p-tabact .vv-dlbtn{display:inline-flex;align-items:center;gap:4px;padding:0 10px 0 16px;}
.vv-dlbtn svg{width:14px;height:14px;transition:transform .15s;}
.vv-dlbtn[aria-expanded="true"] svg{transform:rotate(180deg);}
.vv-dlbtn:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.vv-dlmenu{position:absolute;right:0;top:calc(100% + 4px);z-index:30;display:flex;flex-direction:column;width:max-content;padding:4px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-background-surface);box-shadow:var(--shadow-4);box-sizing:border-box;}
.vv-dlmenu[hidden]{display:none;}
.vv-dlmenu [role="menuitem"]{display:flex;align-items:center;gap:8px;height:36px;padding:0 12px 0 8px;white-space:nowrap;border:0;border-radius:4px;background:transparent;font:inherit;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-heading);text-align:left;white-space:nowrap;cursor:pointer;}
.vv-dlmenu [role="menuitem"]:hover,.vv-dlmenu [role="menuitem"]:focus-visible{background:var(--color-background-surface-hover);outline:none;}
.vv-dlmenu [role="menuitem"] svg{flex:none;width:16px;height:16px;color:var(--color-icon-default);}
.vv-dlmenu [aria-disabled="true"]{color:var(--color-text-disabled);cursor:not-allowed;}
.vv-beta{margin-left:auto;height:20px;padding:0 6px;border-radius:4px;background:var(--color-background-surface-subtle);color:var(--color-text-body);font-size:var(--font-size-caption);line-height:20px;}
/* Version history menu, under the clock */
.p-tabact .vv{position:relative;display:flex;}
.vv-pm{position:fixed;z-index:60;}
.vv-pm .vv-menu{position:relative;z-index:30;width:320px;max-height:min(420px,60vh);overflow:auto;padding:4px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-background-surface);box-shadow:var(--shadow-4);box-sizing:border-box;}
.vv-pm .vv-menu[hidden]{display:none;}
.vv-menu .vv-mhd{padding:8px 8px 4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);font-weight:500;color:var(--color-text-subtle);}
.vv-menu .vv-row{position:relative;display:flex;align-items:center;gap:8px;min-height:52px;padding:8px 4px 8px 8px;border-radius:4px;box-sizing:border-box;}
.vv-menu .vv-row:hover,.vv-menu .vv-row:focus-within{background:var(--color-background-surface-hover);}
.vv-menu .vv-item{position:absolute;inset:0;z-index:0;width:100%;padding:0;border:0;border-radius:4px;background:transparent;cursor:pointer;}
.vv-menu .vv-row > :not(.vv-item){position:relative;z-index:1;pointer-events:none;}   /* clicks fall through to the row's button */
.vv-menu .vv-row .vv-ic,.vv-menu .vv-row .vv-ren{pointer-events:auto;}
.vv-menu .vv-item:focus-visible,.vv-menu .vv-ic:focus-visible{outline:2px solid var(--color-brand);outline-offset:-2px;}
.vv-menu .vv-tick{flex:none;width:16px;height:16px;display:grid;place-items:center;color:var(--color-brand-hover);}
.vv-menu .vv-tick svg{width:16px;height:16px;}
.vv-menu .vv-txt{flex:1;min-width:0;display:flex;flex-direction:column;}
.vv-menu .vv-line{display:flex;align-items:center;gap:6px;min-width:0;}
.vv-menu .vv-name{display:flex;align-items:center;gap:2px;min-width:0;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-heading);}
.vv-menu .vv-nm{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.vv-menu .vv-row.on .vv-nm{font-weight:500;}
.vv-menu .vv-name[data-vvpick]{max-width:100%;pointer-events:auto;cursor:pointer;}   /* hovering the name (not the whole row) shows the pencil; a click still picks */
.vv-menu .vv-badge{flex:none;margin:0 4px 0 auto;height:20px;padding:0 6px;border-radius:4px;background:var(--color-background-surface-subtle);color:var(--color-text-body);font-size:var(--font-size-caption);line-height:20px;font-weight:400;}
.vv-menu .vv-pen{width:20px!important;height:20px!important;border-radius:4px!important;opacity:0;transition:opacity .12s;}
.vv-menu .vv-pen svg{width:14px!important;height:14px!important;}
.vv-menu .vv-name:hover .vv-pen,.vv-menu .vv-pen:focus-visible{opacity:1;}
@media (hover:none){.vv-menu .vv-pen{opacity:1;}}
.vv-menu .vv-sub{font-size:var(--font-size-caption);line-height:var(--line-height-caption);color:var(--color-text-subtle);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.vv-menu .vv-ic{display:grid;place-items:center;width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:var(--color-icon-default);cursor:pointer;}
.vv-menu .vv-ic svg{width:16px;height:16px;}
.vv-menu .vv-ic:hover{background:var(--color-background-surface);color:var(--color-text-heading);}
.vv-menu .vv-ren{width:100%;height:28px;padding:0 8px;border:1px solid var(--color-brand);border-radius:6px;font:inherit;font-size:var(--font-size-body);color:var(--color-text-heading);background:var(--color-background-surface);}
.vv-menu .vv-ren:focus{outline:none;box-shadow:0 0 0 2px var(--color-brand-border);}
/* phones and tablets: the tabs and the buttons share one row */
@media (max-width:900px){.p-tabs:has(> .p-tabact){flex-wrap:nowrap;}.p-tabs > .p-tabact{order:0;flex-basis:auto;margin:-6px 0 0 auto;align-self:flex-start;}.p-tabs > .p-tabact .btn-sm{width:auto;height:32px;}}
@media (max-width:640px){.vv-banner{flex-wrap:wrap;row-gap:4px;padding:8px 8px 8px 16px;}.vv-banner .vv-bt{flex:1 1 220px;}.vv-bbtns{margin-left:auto;}
  /* phones: the buttons get their own full-width row above the tabs, as in the original layout */
  .p-tabs:has(> .p-tabact){flex-wrap:wrap;row-gap:12px;}
  .p-tabs > .p-tabact{gap:4px;}
  .p-tabs > .p-tabact .vv-act{width:36px!important;}
  .p-tabs > .p-tabact .vv-gen{min-width:0;padding:0 8px;overflow:hidden;text-overflow:ellipsis;}
  .p-tabs > .p-tabact{order:-1;flex-basis:100%;margin:0;align-self:stretch;}
  .p-tabs > .p-tabact > .btn-sm,.p-tabs > .p-tabact > .vv-dl{flex:1;}
  .p-tabs > .p-tabact .btn-sm{width:100%;height:40px;}
  .p-tabact .vv-dlbtn{justify-content:center;}
  .p-tabact .vv-act{width:40px;height:40px;}
  .vv-pm .vv-menu{width:min(320px,calc(100vw - 24px));}}
/* Storyboard tab: the static storyboard, laid out like the project brief */
#paneBoard{gap:24px;}
@media (max-width:640px){.vv-act.vv-view[data-tip]::after{right:auto;left:0;}}
.vv-act.vv-view.on{background:var(--color-background-surface-subtle);color:var(--color-text-heading);}
@media (min-width:901px){#paneBoard:not([hidden]){width:75%;max-width:75%;margin-left:auto!important;margin-right:auto!important;box-sizing:border-box;}}
#paneBoard .sec{padding-bottom:16px;}
.sb-fold{margin-left:auto;width:24px;height:24px;padding:4px;display:grid;place-items:center;border:0;border-radius:4px;background:none;color:var(--color-icon-default);cursor:pointer;}
.sb-fold svg{width:16px;height:16px;transform:rotate(180deg);transition:transform .2s;}
.sb-cast.fold .sb-fold svg{transform:none;}
.sb-cast.fold{padding-bottom:0!important;}
.sb-cast.fold .sec-h{border-bottom:0;}
.sb-cast.fold .sb-rows{display:none;}
.sb-fold:hover{background:var(--color-background-surface-hover);}
.sb-fold:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.sb-rows{display:flex;flex-direction:column;padding:0 16px;}
.sb-r{display:flex;gap:16px;align-items:flex-start;padding:16px 0;border-top:1px solid var(--color-border-subtle);}
.sb-r:first-child{border-top:0;}
.sb-cast .sb-k{width:140px;}
.sb-k{flex:none;width:80px;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:500;color:var(--color-text-heading);}
.sb-cast .sb-k{color:var(--color-text-body);}
.sb-v{flex:1;min-width:0;margin:0;font-size:var(--font-size-para);line-height:var(--line-height-para);color:var(--color-text-heading);}
.sb-v b{font-weight:700;}
.sb-chars{display:flex;flex-wrap:wrap;gap:8px;}
#paneBoard .cm-card{width:260px;max-width:100%;box-sizing:border-box;}
.sb-sh{height:48px;padding:12px 16px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:500;color:var(--color-text-heading);}
.sb-tag{height:20px;padding:0 4px;display:inline-flex;align-items:center;border-radius:4px;background:var(--color-background-surface-subtle);font-size:var(--font-size-caption);line-height:var(--line-height-caption);font-weight:400;color:var(--color-text-heading);}
/* compact scene rows: a small picture on the left, the words on the right, so the whole video can be read at a glance */
#paneBoard{gap:12px!important;}
#paneBoard .sec.sb-scene{display:flex;gap:16px;align-items:flex-start;padding:12px!important;}
.sb-img{flex:none;width:200px;aspect-ratio:16/9;object-fit:cover;border-radius:8px;display:block;background:var(--color-background-surface-subtle);}
.sb-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;}
.sb-meta{display:flex;align-items:center;gap:6px;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-weight:500;font-variant-numeric:tabular-nums;color:var(--color-text-subtle);}   /* as on the script cards: "1 | 0:00", then the words */
.sb-sep{color:var(--color-text-disabled);font-weight:400;}
.sb-body .sb-v + .sb-meta{margin-top:12px;padding-top:12px;border-top:1px solid var(--color-border-subtle);}   /* a line between the script and the on-screen text */
.sb-scene .sb-v{font-size:var(--font-size-para);line-height:var(--line-height-para);font-weight:400;color:var(--color-text-heading);}
@media (max-width:640px){#paneBoard .sec.sb-scene{display:grid;grid-template-columns:112px 1fr;gap:8px 12px;}.sb-img{width:112px;}.sb-body{display:contents;}.sb-body > *:not(.sb-meta:first-child){grid-column:1 / -1;}}   /* phone: picture and title side by side, the words full width below */
@media (max-width:640px){.sb-r{flex-direction:column;align-items:stretch;gap:4px;}.sb-k,.sb-cast .sb-k{width:auto;}#paneBoard .cm-card{width:100%;}}
</style></head>""")
# Storyboard tab: the static storyboard (every scene's frame, script, on-screen text and visuals), between Project brief and Video
rep("  const showTab = (name) => {\n",
    """  // Static storyboard: read-only, laid out like the project brief. It shows each scene's current take.
  const sbPane = () => { let el = document.getElementById('paneBoard'); if (!el) { el = document.createElement('div'); el.className = 'p-pane'; el.id = 'paneBoard'; el.setAttribute('role', 'tabpanel'); el.hidden = true; paneBrief.after(el); } return el; };
  const SB_KIND = { avatar: 'On-screen presenter', mixed: 'On-screen presenter', graphic: 'Vector graphics', clip: 'Video clip' };
  const renderBoard = () => {
    const v = S?.video, el = sbPane(); if (!v || el.hidden) return;
    const total = v.scenes.reduce((a, sc) => a + (+sc.dur || 0), 0), chars = charsOf(v), who = chars[0]?.name || 'Narrator';
    const len = total < 60 ? `${Math.round(total)} sec` : `About ${Math.round(total / 60)} min`;
    const key = S.answers?.music, none = key === 'No music', mname = v.musicName || MUSIC_INFO[key]?.[0] || key || 'Formally Yours';
    const chips = [`${v.scenes.length} scenes`, '16:9 aspect ratio', len, 'English'].map(x => `<span>${esc(x)}</span>`).join('');
    const charCards = chars.map(c => `<div class="cm-card cm-char"><span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : FIGURE_PLACEHOLDER}</span><span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc(c.role)}</span></span><button type="button" class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${PLAY_ICON}</button></div>`).join('');
    const music = `<div class="cm-card cm-music"><span class="cm-txt"><span class="cm-name">${none ? 'No music' : esc(mname)}</span></span>${none ? '' : `<button type="button" class="cm-play" data-music aria-label="Listen to ${esc(mname)}">${PLAY_ICON}</button>`}</div>`;
    const fold = v.sbFold !== false;   // folded until opened
    const cast = `<div class="sec sb-cast${fold ? ' fold' : ''}"><div class="sec-h"><span class="t">Characters and music</span><button type="button" class="sb-fold" data-sbfold aria-expanded="${!fold}" aria-label="${fold ? 'Show' : 'Hide'} characters and music">${VV_CHEV}</button></div>`
      + `<div class="sb-rows"><div class="sb-r"><span class="sb-k">Characters</span><div class="sb-v sb-chars">${charCards}</div></div><div class="sb-r"><span class="sb-k">Music</span><div class="sb-v">${music}</div></div></div></div>`;
    const scenes = v.scenes.map((sc, i) => {
      const ver = sc.versions[sc.cur], src = sc.art?.img || sc.art?.poster || '';
      const on = (ver.onscreen || '').split(/\\s*[\\n|]\\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');   // one bullet per line
      const busyS = ['first','audio'].includes(sc.state);
      return `<div class="sec sb-scene">${src ? `<img class="sb-img" src="${src}" alt="Scene ${i + 1}" loading="lazy" style="filter:${filterOf(ver.look)};transform:${ver.look?.flip ? 'scaleX(-1)' : 'none'}">` : '<span class="sb-img" aria-hidden="true"></span>'}`
        + `<div class="sb-body"><div class="sb-meta"><span class="sb-no">${i + 1}</span>${busyS ? '' : `<span class="sb-sep" aria-hidden="true">|</span>${fmtT(startOf(v, i))}`}</div>`
        + `<p class="sb-v">${esc(spokenOf(ver.script || ''))}</p>`
        + (on ? `<div class="sb-meta sb-ost">On-screen text</div><p class="sb-v">${on}</p>` : '') + `</div></div>`;
    }).join('');
    const tab = v.sbTab === 'cast' ? 'cast' : 'story';   // tabs: Storyboard (the scenes) / Characters and music
    const sbExp = (() => {   // the same Export button and menu as the Video view's
      const st = vvState(v), has = !!st && (st.k === 'ready' || (st.k === 'view' && !!st.x?.file));
      const why = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video first') : v.exporting ? 'Currently exporting video, try again later' : '';
      return `<div class="p-tabact sb-act"><div class="vv-dl"><button type="button" class="vv-act" data-sbdlbtn aria-haspopup="menu" aria-expanded="${!!v.sbDlOpen}" aria-label="Export storyboard" data-tip="Export storyboard">${VV_EXP}</button>`
        + `<div class="vv-dlmenu" role="menu" aria-label="Export" ${v.sbDlOpen ? '' : 'hidden'}>`
        + `<button type="button" role="menuitem" data-vvexpnow ${why ? `aria-disabled="true" title="${why}"` : ''}>${VV_EXP}<span>Export to Vyond Studio (Beta)</span></button>`
        + `<button type="button" role="menuitem" data-vvscript>${VV_GRID}<span>Export storyboard</span></button></div></div></div>`;
    })();
    const tabs = `<div class="sb-tabs" role="tablist" aria-label="Storyboard, characters and music"><button type="button" role="tab" class="sb-tab" data-sbtab="story" aria-selected="${tab === 'story'}">Storyboard</button><button type="button" role="tab" class="sb-tab" data-sbtab="cast" aria-selected="${tab === 'cast'}">Characters and music</button>${sbExp}</div>`;
    const castBody = `<div class="sec sb-cast sb-cast-tab" role="tabpanel"><div class="sb-rows"><div class="sb-r"><span class="sb-k">Characters</span><div class="sb-v sb-chars">${charCards}</div></div><div class="sb-r"><span class="sb-k">Music</span><div class="sb-v">${music}</div></div></div></div>`;
    const html = tabs + (tab === 'cast' ? castBody : scenes);
    if (el._html !== html) { el.innerHTML = html; el._html = html; }
  };
  document.addEventListener('click', (e) => {
    const sw = e.target.closest?.('[data-sbtoggle]'); if (sw && S?.video) { const v = S.video, want = sw.dataset.sbview ? (sw.dataset.sbview === 'board' ? 'board' : null) : (v.view === 'board' ? null : 'board'); if ((v.view || null) === want) return; v.view = want; showTab('video'); renderThumbs(); vvFade(v.view === 'board' ? sbPane() : paneVideo); document.querySelector('.vv-seg-b.on')?.focus(); return; }
    const el = e.target.closest?.('#paneBoard [data-sbfold],#paneBoard [data-charvoice],#paneBoard [data-music]'); if (!el) return;
    const v = S?.video; if (!v) return;
    if (el.matches('[data-sbfold]')) { v.sbFold = v.sbFold === false; renderBoard(); document.querySelector('#paneBoard [data-sbfold]')?.focus(); return; }
    if (el.matches('[data-charvoice]')) { setPlaying(false); toggleVoice(el.dataset.charvoice, el.dataset.role.split(',')[0], el); return; }
    setPlaying(false); toggleMusic(S.answers.music, el);
  });
  const showTab = (name) => {
""")
rep("    paneVideo.hidden = name !== 'video';\n", "    const sbOn = name === 'video' && S?.video?.view === 'board'; if (sbOn && S.video.playing) setPlaying(false);\n    paneVideo.hidden = name !== 'video' || sbOn; sbPane().hidden = !sbOn; renderBoard(); vvPlaceActs();\n")
rep("    if (e.target.closest('[data-genvideo]')) { showTab('video'); generateVideo(); }", "    if (e.target.closest('[data-genvideo]')) { v.view = null; showTab('video'); generateVideo(); }   // the player shows the progress")
rep("  const vvActs = (v, act, count) => {\n", "  const vvActs = (v, act, count) => {\n    renderBoard();   // the storyboard tab follows edits\n")
# Download and export live in the versions menu, so the player has no ••• menu
i=s.index('<div class="vp-more">'); j=s.index('</div></div>', i)+len('</div></div>')
s=s[:i]+s[j:]
# Changes to the whole video (colours, brand kit, fonts, narrative flow…) are confirmed before they apply
rep("    if(proposed.length===1&&selected.length===1){execute(proposed);return;}",
    "    if(sure||(proposed.length===1&&selected.length===1)){execute(sure?selected:proposed);return;}")
rep("  const applyTo = (list, text) => {", "  const applyTo = (list, text, sure) => {")
rep("    if (!list.length && /\\b(music|track|song|soundtrack)\\b/i.test(text)) { await changeMusic(text); return; }\n",
    "    if (!list.length && /\\b(music|track|song|soundtrack)\\b/i.test(text)) { await changeMusic(text); return; }\n"
    "    const gk = globalKind(text); if (gk && !scenesIn(text, v.scenes.length).length) { await wait(350); confirmGlobal(text, gk, list); return; }\n")
rep("    v.pending = []; renderPending();   // the chat input is separate: whatever is typed there stays\n    pUser(items.map(p => `${sceneNo(p.i)}: ${p.text}`).join('\\n'));\n",
    "    v.pending = []; renderPending();   // the chat input is separate: whatever is typed there stays\n    pUser(items.map(p => `${sceneNo(p.i)}: ${p.text}`).join('\\n'));\n"
    "    const gl = items.filter(p => globalKind(p.text));   // an edit that changes the whole video: ask before applying it to one scene only\n"
    "    if (gl.length && v.scenes.length > 1) {\n"
    "      const gk = [...new Set(gl.map(p => globalKind(p.text)))], scope = globalScope(gk);\n"
    "      await wait(350); const ans = scope.length < 2 ? 'sel' : await askGlobal(gk, gl.map(p => p.text).join(' · '), [...new Set(items.map(p => p.i))], scope);\n"
    "      if (!alive(v)) return;\n"
    "      if (ans === 'cancel') { v.pending = items; renderPending(); renderThumbs(); renderCard(true); return; }   // the edits go back in the list\n"
    "      if (ans === 'all') gl.forEach(g => scope.forEach(i => { if (!items.some(p => p.i === i)) items.push({ i, text: g.text }); }));\n"
    "      if (items.some(p => v.scenes[p.i].state !== 'idle')) { pBot('<p>One or more scenes are still generating. Please try again when they are ready.</p>'); return; }\n"
    "    }\n")
rep("  // Messages typed while the Video tab is active\n", """  // A change that reaches every scene (anything the Project brief sets, colours, fonts, the character…) is confirmed first:
  // all scenes, only the scenes you selected, or cancel. Local prototype heuristic, not AI analysis.
  const GLOBAL_KINDS = [
    [/\\b(characters?|presenters?|avatars?|spokesperson|host|actor)\\b/i, 'the character'],
    [/\\bbrand(?:\\s*kit|ing)?\\b|\\blogo\\b/i, 'the brand kit'],
    [/\\b(colou?rs?|palette|colou?r\\s*scheme|theme)\\b/i, 'the colours'],
    [/\\b(fonts?|typefaces?|typography)\\b/i, 'the fonts'],
    [/\\bnarrative\\b|\\bstory\\s*(?:line|flow|arc)?\\b|\\b(?:re-?order|order of (?:the )?scenes|flow|pacing|structure)\\b/i, 'the narrative flow'],
    [/\\b(tone|mood|overall (?:style|look))\\b/i, 'the tone'],
    [/\\b(narrator|voice\\s*-?over|voice)\\b/i, 'the narrator voice'],
    [/\\b(language|translate|translation)\\b/i, 'the language'],
    // Anything else the Project brief sets is a whole-video change too
    [/\\b(audience|viewers?)\\b|\\bfor (?:new |our |the )?(?:managers|employees|staff|customers|clients|executives|students|beginners|hires|leaders|team)\\b/i, 'the audience'],
    [/\\b(video length|length of the video|duration|running time)\\b|\\b\\d+\\s*(?:min(?:ute)?s?|sec(?:ond)?s?)\\s+(?:long|video)\\b/i, 'the length'],
    [/\\b(format|video type|template|preset)\\b/i, 'the format'],
    [/\\b(goal|objective|purpose|call to action|cta|success measure|key message)\\b/i, 'the goal'],
    [/\\b(visual style|art style|illustrat\\w*|cartoon|realistic|photo-?real\\w*|3d|flat style)\\b/i, 'the visual style'],
    [/\\b(subtitles?|captions?)\\b/i, 'the subtitles'],
    [/\\bmust include\\b|\\b(project )?brief\\b/i, 'the project brief'],
    [/\\baspect ratio\\b|\\b(16:9|9:16|1:1|vertical|square|landscape)\\b/i, 'the aspect ratio'],
  ];
  const globalKind = (text) => GLOBAL_KINDS.find(([re]) => re.test(text))?.[1] || null;
  // The scenes a whole-video change reaches: the character only where the presenter is on screen; anything else every scene
  const globalScope = (kinds) => { const v = V(), all = [...v.scenes.keys()]; if (kinds.every(k => k === 'the character')) { const on = all.filter(i => ['avatar', 'mixed'].includes(v.scenes[i].kind)); if (on.length) return on; } return all; };
  // Asks in chat; resolves 'all', 'sel' or 'cancel'
  const askGlobal = (kinds, quote, sel, scope) => new Promise((done) => {
    const v = V(), n = scope.length, every = n === v.scenes.length, names = scope.map(sceneName).join(', ');
    const q = kinds.length === 1 && kinds[0] === 'the character' ? `This changes the character, who appears in ${n} scene${n > 1 ? 's' : ''}. Change it everywhere it appears?` : `This changes ${esc(kinds.join(' and '))} for the whole video. Apply it to all ${n} scenes?`;
    const m = pBot(`<p>${q}</p>${every ? '' : `<p>Scenes: ${esc(names)}</p>`}<div class="v2-plan-actions p-reply-actions"><button class="btn-sm" data-gscope="all">Update</button><button class="btn-line" data-gscope="cancel">Cancel</button></div>`);   // two choices: Update (every scene listed) or Cancel (Iris, Dec 15)
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-gscope]'); if (!b || !alive(v) || b.disabled) return;
      m.querySelectorAll('[data-gscope]').forEach(x => { x.disabled = true; }); b.closest('.p-reply-actions')?.remove();   // the choices go away once one is picked
      if (b.dataset.gscope === 'cancel') pBot('<p>No changes made.</p>');
      done(b.dataset.gscope);
    });
  });
  const confirmGlobal = async (text, kind, list) => {
    const v = V(), scope = globalScope([kind]), sel = [...new Set(list)].filter(i => i < v.scenes.length);
    if (scope.length < 2) { if (sel.length) applyTo(sel, text, true); else askWhich(text); return; }   // only one scene has it: nothing to ask
    const ans = await askGlobal([kind], text, sel, scope); if (ans === 'cancel' || !alive(v)) return;
    applyTo(ans === 'all' ? [...new Set([...scope, ...sel])] : sel, text, true);
  };
  // Messages typed while the Video tab is active
""")
# ── Sidebar, prompt box and player loading (from the Turbo Phase 1 Figma: sidebar navigation, Prompt box, Mist Aurora) ──
LOGO_SVG = '<svg width="58" height="24" viewBox="0 0 58 24" fill="none" aria-hidden="true"><path d="M4.27777 2.88135L7.51888 21.1247H10.3605L13.5894 2.88135H10.8444L8.93944 15.6291L7.06666 2.88135H4.27777ZM45.2006 2.89746V21.133H49.6239C53.2994 21.1113 53.6011 18.1469 53.6761 16.4825V7.49246C53.5956 4.95968 52.6055 3.01135 49.5517 2.89746H45.2006ZM16.6567 5.28635L19.0944 13.1591V18.7508H20.9833V13.2225L23.3955 5.28801H21.3067L20.0472 10.6702L18.7555 5.28801L16.6567 5.28635ZM34.3189 5.28635V18.7508H36.2633V10.6297L38.93 18.7508H40.8672V5.28801H38.9367V13.9052L36.1739 5.28801L34.3189 5.28635ZM47.9772 5.5869H49.0428C49.2899 5.59339 49.5332 5.64955 49.7582 5.75203C49.9832 5.85452 50.1852 6.00125 50.3523 6.18346C50.5194 6.36568 50.6481 6.57966 50.7307 6.81266C50.8134 7.04566 50.8483 7.29291 50.8333 7.53968V16.7836C50.8559 16.9841 50.8381 17.1871 50.7809 17.3807C50.7237 17.5742 50.6284 17.7544 50.5005 17.9105C50.3726 18.0666 50.2147 18.1955 50.0362 18.2897C49.8577 18.3838 49.6622 18.4412 49.4611 18.4586H47.9778L47.9772 5.5869ZM28.5328 6.67413C28.2166 6.67456 27.9037 6.73743 27.6119 6.85914C27.3202 6.98084 27.0553 7.15898 26.8326 7.38332C26.6098 7.60766 26.4336 7.87379 26.314 8.16642C26.1944 8.45906 26.1337 8.77244 26.1356 9.08857V14.9541C26.1356 15.5899 26.3881 16.1997 26.8377 16.6492C27.2872 17.0988 27.897 17.3513 28.5328 17.3513C29.1686 17.3513 29.7783 17.0988 30.2279 16.6492C30.6774 16.1997 30.93 15.5899 30.93 14.9541V9.09024C30.9318 8.77401 30.8712 8.46054 30.7515 8.16783C30.6318 7.87512 30.4555 7.60895 30.2326 7.38459C30.0097 7.16023 29.7448 6.98212 29.4529 6.86048C29.1609 6.73885 28.8479 6.67608 28.5317 6.67579L28.5328 6.67413ZM28.5439 8.28524C28.6447 8.28538 28.7445 8.30543 28.8376 8.34424C28.9307 8.38305 29.0152 8.43985 29.0863 8.51139C29.1573 8.58293 29.2136 8.6678 29.2518 8.76112C29.29 8.85445 29.3094 8.9544 29.3089 9.05524V14.9886C29.3089 15.089 29.2891 15.1885 29.2507 15.2813C29.2122 15.3741 29.1559 15.4585 29.0848 15.5295C29.0138 15.6005 28.9295 15.6569 28.8366 15.6953C28.7438 15.7338 28.6443 15.7536 28.5439 15.7536C28.4434 15.7536 28.3439 15.7338 28.2511 15.6953C28.1583 15.6569 28.074 15.6005 28.0029 15.5295C27.9319 15.4585 27.8756 15.3741 27.8371 15.2813C27.7987 15.1885 27.7789 15.089 27.7789 14.9886V9.05579C27.7784 8.95505 27.7977 8.85519 27.8359 8.76193C27.874 8.66868 27.9302 8.58386 28.0011 8.51234C28.0721 8.44082 28.1564 8.38399 28.2494 8.34512C28.3423 8.30624 28.442 8.28608 28.5428 8.28579L28.5439 8.28524Z" fill="var(--color-brand)"/></svg>'

# Sidebar markup: logo + toggle header, search field, "Previous chats", profile row and menu
rep('        <button class="icon-btn" id="toggleSidebar" data-tip="Open sidebar" title="Open sidebar" aria-label="Open sidebar" aria-expanded="false">',
    '        <div class="nav-head">\n        <span class="nav-logo" role="img" aria-label="Vyond">' + LOGO_SVG + '</span>\n'
    '        <button class="icon-btn" id="toggleSidebar" data-tip="Open sidebar" title="Open sidebar" aria-label="Open sidebar" aria-expanded="false">')
rep('          <span class="lbl">Collapse</span>\n        </button>', '        </button>\n        </div>')
rep('          <span class="lbl">Search</span>\n        </button>',
    '          <span class="lbl">Search</span>\n        </button>\n'
    '        <label class="nav-search">\n'
    '          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="7.25"/><path d="M16 16l5 5"/></svg>\n'
    '          <input type="search" id="navSearch" placeholder="Search chat…" aria-label="Search chats">\n'
    '        </label>')
rep('        <div class="nav-recent" id="navRecent" aria-label="Recent videos">\n          <span class="nr-h">Recent</span>',
    '        <div class="nav-recent" id="navRecent" aria-label="Previous chats">\n          <span class="nr-h">Previous chats</span>')
rep('        <button class="icon-btn" data-tip="Account" aria-label="Account">\n          <span class="avatar">EP</span>\n          <span class="lbl">Account</span>\n        </button>\n      </div>\n    </div>\n  </nav>',
    '        <button class="icon-btn nav-profile" id="profileBtn" data-tip="Account" aria-label="Account" aria-haspopup="menu" aria-expanded="false" aria-controls="profileMenu">\n'
    '          <span class="avatar">JR</span>\n          <span class="lbl">jhnny_reynolds@vyond.com</span>\n        </button>\n      </div>\n    </div>\n'
    '    <!-- Profile menu: opens above the avatar, collapsed or expanded -->\n'
    '    <div class="profile-menu" id="profileMenu" role="menu" aria-label="Account">\n'
    '      <div class="pm-id"><b>Johnny Reynolds</b><span>Vyond</span></div>\n'
    '      <div class="pm-div" role="separator"></div>\n'
    '      <div class="pm-credit"><i class="pm-coin" aria-hidden="true"></i><span id="pmCredits">1,500,000</span><span class="pm-sr"> credits</span></div>\n'
    '    </div>\n  </nav>')

# Prompt box markup: text first, attachment tiles under it, use-case chip, Autopilot switch, character counter; no sample-video link
rep('            <div class="prompt-area">\n              <div class="attachments" id="attachments"></div>\n              <textarea id="prompt" rows="2" placeholder="Share your video topic, audience, goals - or drop in a doc. Let’s go!" aria-label="Video prompt"></textarea>\n            </div>',
    '            <div class="prompt-area">\n              <textarea id="prompt" rows="2" maxlength="10000" placeholder="Share your video topic, audience, goals - or drop in a doc. Let’s go!" aria-label="Video prompt"></textarea>\n              <div class="attachments" id="attachments"></div>\n            </div>')
rep('                </button>\n              </div>\n              <div class="right-controls">\n                <button type="button" class="send-btn" id="sendBtn" aria-label="Send" title="Send" disabled>',
    '                </button>\n'
    '                <button type="button" class="usecase-chip" id="useCaseBtn">\n'
    '                  <svg viewBox="0 0 16 16" aria-hidden="true"><defs><linearGradient id="ucSpark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFBC48"/><stop offset="1" stop-color="#DF5F27"/></linearGradient></defs><path fill="url(#ucSpark)" d="M6.5 2.5l1.2 3.8 3.8 1.2-3.8 1.2-1.2 3.8-1.2-3.8L1.5 7.5l3.8-1.2zM12.5 1l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5zM12.5 10.5l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4z"/></svg>\n'
    '                  <span>Start with a use case</span>\n'
    '                </button>\n'
    '              </div>\n              <div class="right-controls">\n'
    '                <label class="autopilot"><span>Autopilot</span><input type="checkbox" id="autopilot" role="switch"><span class="ap-sw" aria-hidden="true"><i></i></span></label>\n'
    '                <span class="char-count" id="charCount" hidden></span>\n'
    '                <button type="button" class="send-btn" id="sendBtn" aria-label="Send" title="Send" disabled>')
rep('        <button type="button" class="demo-link" id="demoLink">Or open a sample video and try editing it</button>\n', '')

# Sidebar and prompt box behaviour
rep("""  $('#newChat').addEventListener('click', () => { if (location.hash === '#start') { reset(); prompt.focus(); } else openDemo(); });   // outside #start, "new" reopens a fresh sample video\n""",
    """  // "New video" always goes back to the landing page (#start), from any screen
  $('#newChat').addEventListener('click', () => {
    try { history.replaceState(null, '', '#start'); } catch (e) {}
    reset(); window.scrollTo(0, 0); prompt.focus();
  });\n""")
rep("""  $('#searchBtn').addEventListener('click', () => toast('Search your videos (not wired in prototype)'));\n""",
    """  // Collapsed search icon opens the sidebar and focuses "Search chat…"; typing filters Previous chats
  const navSearch = $('#navSearch');
  $('#searchBtn').addEventListener('click', () => { if (!navbar.classList.contains('expanded')) toggle.click(); setTimeout(() => navSearch.focus(), 0); });
  navSearch.addEventListener('input', () => {
    const q = navSearch.value.trim().toLowerCase();
    document.querySelectorAll('#navRecent .nr-i').forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); });
  });
  // Profile menu: click the avatar (collapsed) or the email row (expanded); closes on outside click or Escape
  const profBtn = $('#profileBtn'), profMenu = $('#profileMenu');
  const setProf = (open) => { profMenu.classList.toggle('open', open); profBtn.setAttribute('aria-expanded', String(open)); };
  profBtn.addEventListener('click', (e) => { e.stopPropagation(); setProf(!profMenu.classList.contains('open')); });
  document.addEventListener('click', (e) => { if (profMenu.classList.contains('open') && !profMenu.contains(e.target)) setProf(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && profMenu.classList.contains('open')) { setProf(false); profBtn.focus(); } });
  addEventListener('turbo:credits', (e) => { const n = e.detail && e.detail.available; if (n != null) $('#pmCredits').textContent = Math.max(0, Math.floor(n)).toLocaleString('en-US'); });
  // Prompt box: Autopilot turns the box orange (Figma "Autopilot on"); the use-case chip has no destination yet
  const apSwitch = $('#autopilot');
  apSwitch.addEventListener('change', () => form.classList.toggle('autopilot-on', apSwitch.checked));
  $('#useCaseBtn').addEventListener('click', () => toast('Use cases aren\\u2019t wired in this prototype yet'));\n""")
rep("  // Textarea auto-grow + send state\n  const files = [];",
    "  // Textarea auto-grow + send state. The prompt grows to 240px of text (box reaches 400px), then scrolls.\n"
    "  // Counter (Figma \"Text counter behavior\"): shown from 9,000 characters; at 10,000 it turns red and Send is disabled.\n"
    "  const CHAR_MAX = 10000, CHAR_WARN = 9000;\n  const files = [];")
rep("    prompt.style.height = Math.min(prompt.scrollHeight, 280) + 'px';\n    send.disabled = !prompt.value.trim() && files.length === 0;\n  };",
    "    prompt.style.height = Math.min(prompt.scrollHeight, 240) + 'px';\n    send.disabled = !prompt.value.trim() && files.length === 0;\n"
    "    const n = prompt.value.length, cc = document.getElementById('charCount'), full = n >= CHAR_MAX;\n"
    "    if (cc) { cc.hidden = n < CHAR_WARN; cc.textContent = `${n.toLocaleString('en-US')}/${CHAR_MAX.toLocaleString('en-US')}`; cc.classList.toggle('over', full); }\n"
    "    send.classList.toggle('at-limit', full); send.setAttribute('aria-disabled', String(full));\n  };")
rep("    const text = prompt.value.trim(), fileList = files.slice();\n    if (!text && !fileList.length) return;\n",
    "    const text = prompt.value.trim(), fileList = files.slice();\n    if (!text && !fileList.length) return;\n"
    "    if (prompt.value.length >= CHAR_MAX) { toast(`Prompts can be up to ${(CHAR_MAX - 1).toLocaleString('en-US')} characters. Shorten it to continue.`); return; }\n")
# Attachment tiles (Figma: Nemo attachment tile, 200×48, one row under the prompt that scrolls sideways)
i = s.index("    attachments.innerHTML = kitChip();\n"); j = s.index("      attachments.appendChild(c);\n    });\n", i) + len("      attachments.appendChild(c);\n    });\n")
s = s[:i] + r"""    const FILE_IC = '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M9 1.5H4.5A1 1 0 0 0 3.5 2.5v11a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5z"/><path d="M9 1.5V5h3.5"/></svg>';
    const LINK_IC = '<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5L10 5"/><path d="M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1"/></svg>';
    const RM_IC = '<svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg>';
    attachments.innerHTML = '';
    const tile = (thumb, name, kind, tip, onRemove) => {
      const t = document.createElement('div'); t.className = 'att-tile'; if (tip) t.title = tip;
      t.innerHTML = `<span class="att-thumb">${thumb}</span><span class="att-txt"><b></b><small></small></span><button type="button" class="att-rm">${RM_IC}</button>`;
      t.querySelector('b').textContent = name; t.querySelector('small').textContent = kind;
      const rm = t.querySelector('.att-rm'); rm.setAttribute('aria-label', `Remove ${name}`); rm.title = 'Remove'; rm.addEventListener('click', onRemove);
      attachments.appendChild(t);
    };
    if (brandKit) tile(`<span class="kit-logo" style="background:${brandKit.colors[0]}">${esc(brandKit.logo)}</span>`, brandKit.name, 'Brand kit', `Logo, colours and fonts from ${brandKit.name}`, () => setBrandKit(null));
    files.forEach((f, i) => tile(f.url ? LINK_IC : FILE_IC, f.name, f.url ? 'Web page' : 'Reference file',
      f.read === 'ok' ? `Turbo read ${f.facts?.length || 0} fact${f.facts?.length === 1 ? '' : 's'} from this file` : (f.read === 'unsupported' || f.read === 'failed') ? 'Turbo can read text files here (.txt, .md, .csv, .html).' : '',
      () => { files.splice(i, 1); renderFiles(); }));
""" + s[j:]

# Player loading order. Initial loading reveals no scene count; thumbnails show a plain placeholder (no scene name) once the storyboard
# is ready and the raw image once assets arrive; the script fills in on its own. The player keeps one Mist Aurora layer
# until the Remotion preview is ready, then fades it out over 500ms. Final generation and edits keep the preview.
rep("${sc.state === 'layout' ? wireHTML(sc, kind, small) : ''}`; };", "`; };   // Assets ready: the raw picture only, no layout wireframe")
rep("    const img = board ? `<span class=\"vt-ph\">${esc(sc.title)}</span>`", "    const img = board ? `<span class=\"vt-ph\" aria-hidden=\"true\"></span>`")   # no scene name on loading thumbnails
rep("      : first ? (revealOf(sc), ",
    "      : sc.state === 'audio' ? (revealOf(sc), `<span class=\"vt-ph\" aria-hidden=\"true\"></span>`)   // Storyboard ready: a plain placeholder, no scene name while loading\n"
    "      : first ? (revealOf(sc), ")
rep("  const pendingSceneLabel = (v, sc) => {",
    "  // Initial loading: the storyboard hasn't come back yet, so nothing may reveal how many scenes there are\n"
    "  const initialLoad = (v) => !!v && !v.finalizing && v.scenes.some(sc => sc.state === 'first');\n"
    "  const skelThumbs = () => Array.from({ length: 12 }, () => `<span class=\"vthumb vt-skel-th\" aria-hidden=\"true\"><span class=\"vt-img\"><span class=\"vt-load\" style=\"--ld:${ldPhase()}\"></span></span></span>`).join('');\n"
    "  const skelRows = () => Array.from({ length: 3 }, () => `<div class=\"v10-row v10-row-skel\" aria-hidden=\"true\"><div class=\"v10-text\"><span class=\"v10-skel\" style=\"--ld:${ldPhase()}\"><i></i><i></i><i></i></span></div></div>`).join('');\n"
    "  const pendingSceneLabel = (v, sc) => {")
rep("el.innerHTML = v.scenes.map(thumbHTML).join('');", "el.innerHTML = initialLoad(v) ? skelThumbs() : v.scenes.map(thumbHTML).join(''); el.setAttribute('aria-busy', String(initialLoad(v)));")
rep("if(counter) counter.textContent=`${sceneName(v.sel)} of ${v.scenes.length}`;", "if(counter) counter.textContent=initialLoad(v)?'':`${sceneName(v.sel)} of ${v.scenes.length}`;")
rep("    list.innerHTML=v.scenes.map((sc,i)=>{", "    if(initialLoad(v)) list.innerHTML=skelRows(); else list.innerHTML=v.scenes.map((sc,i)=>{")
i = s.index("    let cover = '';\n", s.index("const building = !v.finalizing")); j = s.index("\n", s.index("    if (v._ldOut) cover = ", i)) + 1
s = s[:i] + r"""    let cover = '';
    const AURORA_MSG = { first: 'Creating your storyboard', audio: 'Generating voice and visuals', layout: 'Preparing your preview' };
    const auroraHTML = (msg, outAge) => `<div class="vp-cover aurora-loading${outAge != null ? ' aurora-out' : ''}" role="status" aria-live="polite"${outAge != null ? ` style="animation-delay:-${outAge}ms"` : ''}><div class="aurora-glow aurora-warm" aria-hidden="true"></div><div class="aurora-glow aurora-cool" aria-hidden="true"></div><div class="aurora-glow aurora-soft" aria-hidden="true"></div><div class="aurora-content"><svg class="aurora-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3Q21 18 37 20Q21 22 20 37Q18 22 3 20Q18 18 20 3Z" fill="currentColor"/></svg><span class="aurora-message">${esc(msg)}</span></div></div>`;
    if (building) {
      v._auroraMsg = AURORA_MSG[['first', 'audio', 'layout'].find(st => v.scenes.some(sc => sc.state === st))]; v._auroraOut = null;
      cover = auroraHTML(v._auroraMsg);
    } else if (v._auroraMsg) {   // Remotion preview ready: the layer fades out over 500ms, revealing the playable preview
      const now = document.timeline.currentTime; if (v._auroraOut == null) v._auroraOut = now;
      const age = Math.round(now - v._auroraOut);
      if (age < 500) { cover = auroraHTML(v._auroraMsg, age); setTimeout(() => { if (alive(v) && v._auroraMsg) renderPlayer(); }, 520 - age); }
      else { v._auroraMsg = null; v._auroraOut = null; }
    }
""" + s[j:]
rep("    if (ld) { pinLd(); requestAnimationFrame(pinLd); }",
    "    if (ld) { pinLd(); requestAnimationFrame(pinLd); }\n"
    "    // The aurora keeps drifting across re-renders: its glows follow the page clock instead of restarting\n"
    "    const au = vp.querySelector(':scope > .aurora-loading:not(.aurora-out)');\n"
    "    const pinAu = () => { if (!au?.isConnected) return; au.querySelectorAll('.aurora-glow, .aurora-icon, .aurora-message').forEach(g => g.getAnimations().forEach(a => { a.startTime = 0; })); };\n"
    "    if (au) { pinAu(); requestAnimationFrame(pinAu); }")

rep('</style></head>', r"""
/* ── Sidebar, matching Figma "Turbo Phase 1 scope › sidebar navigation" (collapsed 48px / expanded 280px, profile menu on click) ── */
.navbar.expanded .nav-main { width: 280px; padding: 12px 16px 16px; }
.nav-main > .nav-items:first-child { flex: 1 1 auto; min-height: 0; }
.navbar.expanded .nav-items { gap: 12px; }
.nav-head { display: flex; align-items: center; justify-content: center; width: 100%; }
.navbar.expanded .nav-head { justify-content: space-between; }
.nav-logo { display: none; flex: none; padding: 4px 0; line-height: 0; }
.nav-logo svg { display: block; width: 58px; height: 24px; }
.navbar.expanded .nav-logo { display: block; }
.navbar.expanded .icon-btn { height: 40px; padding: 8px; gap: 8px; }
.navbar.expanded #toggleSidebar { height: 32px; padding: 4px; flex: none; }
.navbar.expanded #searchBtn { display: none; }
.nav-search { display: none; align-items: center; gap: 8px; height: 40px; padding: 0 12px; border: 1px solid var(--color-border-subtle); border-radius: 4px; color: var(--color-icon-default); background: var(--color-background-surface); cursor: text; }
.navbar.expanded .nav-search { display: flex; }
.nav-search:hover { border-color: var(--color-border-hover); }
.nav-search:focus-within { border-color: var(--color-icon-default); }
.nav-search svg { width: 16px; height: 16px; flex: none; }
.nav-search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; padding: 0; background: transparent; font: 400 var(--font-size-body)/var(--line-height-body) var(--font); color: var(--color-text-heading); }
.nav-search input::placeholder { color: var(--color-text-subtle); }
.navbar.expanded .nav-recent { flex: 1 1 auto; min-height: 0; overflow-y: auto; gap: 0; margin: 0 -4px; padding: 0 4px; }
.navbar.expanded .nr-h { padding: 8px; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); }
.navbar.expanded .nr-i { display: block; flex: none; width: 100%; height: 40px; padding: 10px 8px; border-radius: 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.navbar.expanded .nr-i small { display: none; }
.nr-i[hidden] { display: none !important; }
.nav-profile .avatar { overflow: hidden; }
.navbar.expanded .nav-profile { width: 100%; border-radius: 8px; }
.navbar.expanded .nav-profile .lbl { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.nav-profile[aria-expanded="true"] { background: var(--color-background-surface-subtle); }
.navbar .nav-profile[aria-expanded="true"]:hover::after { display: none; }
.profile-menu { position: absolute; left: 8px; bottom: 60px; z-index: 30; width: 160px; padding: 8px 0; background: var(--color-background-surface); border-radius: 8px; box-shadow: var(--shadow-popover); display: none; }
.navbar.expanded .profile-menu { left: 16px; bottom: 64px; }
.profile-menu.open { display: block; animation: pop .12s ease-out; }
.pm-id { display: flex; flex-direction: column; gap: 4px; padding: 4px 16px; }
.pm-id b { font-weight: 400; font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-heading); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pm-id span { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-subtle); }
.pm-div { height: 1px; margin: 8px 0; background: var(--color-border-subtle); }
.pm-credit { display: flex; align-items: center; gap: 6px; padding: 8px 16px 0; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-body); font-variant-numeric: tabular-nums; }
.pm-coin { width: 14px; height: 14px; flex: none; border-radius: 50%; background: linear-gradient(135deg, var(--crown-a), var(--crown-b)); }
.pm-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* ── Landing prompt box, matching Figma "Turbo Phase 1 scope › Prompt box" (Autopilot off/on, empty/filled, 400px limit, text counter) ── */
:root {
  --color-border-prompt: #93A3BA;                         /* prompt box outline, Autopilot off (prototype extension) */
  --shadow-prompt-on: 0 0 24px rgba(242, 140, 82, .28);   /* orange glow, Autopilot on */
}
.prompt-container { gap: 24px; padding: 20px; border-radius: 16px; border-color: var(--color-border-prompt); transition: border-color .15s ease, box-shadow .2s ease; }
.prompt-container:focus-within { border-color: var(--color-border-prompt); }
.prompt-container.autopilot-on, .prompt-container.autopilot-on:focus-within { border-color: var(--color-brand); box-shadow: var(--shadow-prompt-on); }
.main:not(.chat) .prompt-area { min-height: 80px; }
.prompt-area { min-width: 0; }
#prompt { max-height: 240px; }
#attachments { flex-wrap: nowrap; gap: 8px; overflow-x: auto; scrollbar-width: none; }
#attachments::-webkit-scrollbar { display: none; }
.att-tile { position: relative; flex: none; display: flex; align-items: center; gap: 8px; width: 200px; height: 48px; padding: 3px 28px 3px 3px; border: 1px solid var(--color-border-subtle); border-radius: 8px; background: var(--color-background-surface); }
.att-thumb { width: 40px; height: 40px; flex: none; display: grid; place-items: center; border-radius: 6px; background: var(--color-background-surface-subtle); color: var(--color-icon-default); overflow: hidden; }
.att-thumb .kit-logo { width: 40px; height: 40px; border-radius: 6px; font-size: var(--font-size-heading-sm); line-height: var(--line-height-heading-sm); }
.att-txt { display: flex; flex-direction: column; min-width: 0; }
.att-txt b, .att-txt small { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.att-txt b { font-weight: 400; color: var(--color-text-heading); }
.att-txt small { color: var(--color-text-subtle); }
.att-rm { position: absolute; top: 50%; right: 6px; transform: translateY(-50%); width: 20px; height: 20px; border-radius: 4px; display: grid; place-items: center; color: var(--color-icon-default); opacity: 0; transition: opacity .12s ease, background .12s ease; }
.att-tile:hover .att-rm, .att-rm:focus-visible { opacity: 1; }
.att-rm:hover { background: var(--color-background-surface-subtle); }
.att-rm:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 0; }
@media (hover: none) { .att-rm { opacity: 1; } }
.more-options { height: 32px; }
.left-controls { gap: 16px; }
.usecase-chip { display: inline-flex; align-items: center; gap: 4px; height: 28px; padding: 0 8px; border: 1px solid var(--color-border-subtle); border-radius: 4px; background: var(--color-background-surface); font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-body); white-space: nowrap; transition: background .12s ease, border-color .12s ease; }
.usecase-chip:hover { background: var(--color-background-surface-hover); border-color: var(--color-border-hover); }
.usecase-chip:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 1px; }
.usecase-chip svg { width: 14px; height: 14px; flex: none; }
.right-controls { gap: 16px; }
.autopilot { position: relative; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; user-select: none; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-body); }
.autopilot input { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; pointer-events: none; }
.ap-sw { position: relative; width: 38px; height: 20px; flex: none; border-radius: var(--radius-full); background: var(--color-border-subtle); transition: background .15s ease; }
.ap-sw i { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: var(--color-icon-default); display: grid; place-items: center; transition: transform .18s ease, background .15s ease; }
.autopilot input:checked + .ap-sw { background: linear-gradient(90deg, var(--crown-a), var(--color-brand)); }
.autopilot input:checked + .ap-sw i { transform: translateX(18px); background: var(--color-background-surface); }
.autopilot input:checked + .ap-sw i::after { content: ''; width: 7px; height: 4px; margin-top: -2px; border-left: 1.5px solid var(--color-brand); border-bottom: 1.5px solid var(--color-brand); transform: rotate(-45deg); }
.autopilot input:focus-visible + .ap-sw { outline: 2px solid var(--color-brand); outline-offset: 2px; }
.char-count { margin-right: -8px; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-subtle); font-variant-numeric: tabular-nums; white-space: nowrap; }
.char-count.over { color: var(--color-danger); }
.prompt-container.autopilot-on .send-btn { background: var(--color-brand); }
.prompt-container.autopilot-on .send-btn:hover { background: var(--color-brand-hover); }
.send-btn.at-limit, .send-btn.at-limit:hover { opacity: .35; cursor: not-allowed; }
.main.chat .usecase-chip, .main.chat .autopilot, .main.chat .char-count,
.main.in-project .usecase-chip, .main.in-project .autopilot, .main.in-project .char-count { display: none; }

/* ── Player loading: thumbnail placeholders, Initial loading skeletons, and the Mist Aurora layer ── */
:root {
  --aurora-base: #FFFFFF;
  --aurora-glow-1: #F5DBD0;   /* Flame 90 */
  --aurora-glow-2: #D8E0ED;   /* Galaxy Blue 90 */
  --aurora-glow-3: #EEF0F1;   /* Slate 95 */
  --aurora-opacity: 0.65;
  --aurora-duration: 4s;
}
.vthumb .vt-ph { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 6px 8px; background: var(--color-background-surface-subtle); color: var(--color-text-subtle); font-size: var(--font-size-caption); line-height: var(--line-height-caption); text-align: center; overflow: hidden; overflow-wrap: anywhere; }
.vt-skel-th { pointer-events: none; }
.vt-skel-th .vt-img .vt-load { position: absolute; inset: 0; }
.v10-row-skel { margin: 0; box-shadow: none; pointer-events: none; }
.aurora-loading { position: absolute; inset: 0; z-index: 6; overflow: hidden; isolation: isolate; display: grid; place-items: center; background: var(--aurora-base); border-radius: inherit; }
.aurora-glow { position: absolute; border-radius: 50%; filter: blur(48px); opacity: var(--aurora-opacity); will-change: transform; pointer-events: none; }
.aurora-warm { width: 70%; height: 95%; left: -12%; top: -20%; background: var(--aurora-glow-1); animation: aurora-warm calc(var(--aurora-duration) * 3) ease-in-out infinite alternate; }
.aurora-cool { width: 65%; height: 90%; right: -14%; top: 5%; background: var(--aurora-glow-2); animation: aurora-cool calc(var(--aurora-duration) * 3.5) ease-in-out infinite alternate; }
.aurora-soft { width: 80%; height: 80%; left: 15%; bottom: -35%; background: var(--aurora-glow-3); animation: aurora-soft calc(var(--aurora-duration) * 2.5) ease-in-out infinite alternate; }
@keyframes aurora-warm { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(18%, 12%) scale(1.12); } 100% { transform: translate(32%, -4%) scale(.94); } }
@keyframes aurora-cool { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-22%, 10%) scale(.9); } 100% { transform: translate(-10%, -14%) scale(1.1); } }
@keyframes aurora-soft { 0% { transform: translate(0, 0) scale(1); } 50% { transform: translate(-14%, -18%) scale(1.08); } 100% { transform: translate(12%, -8%) scale(.96); } }
.aurora-content { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 0 24px; text-align: center; font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-body); }
.aurora-icon { width: 32px; height: 32px; flex: none; color: var(--color-brand); }
/* Loading motion, as in Figma "Wide 1920 – 03": the sparkle twinkles every 2s and turns a quarter per 4s loop (a 4-point star looks the same after 90°), the message breathes with it */
.aurora-icon { transform-origin: 50% 50%; animation: aurora-twinkle var(--aurora-duration) ease-in-out infinite; }
.aurora-message { animation: aurora-breathe calc(var(--aurora-duration) / 2) ease-in-out infinite; }
@keyframes aurora-twinkle { 0% { transform: rotate(0) scale(1); } 15% { transform: rotate(-7deg) scale(.78); } 27.5% { transform: rotate(-12deg) scale(1.15); animation-timing-function: ease-out; } 50% { transform: rotate(-45deg) scale(1); } 65% { transform: rotate(-52deg) scale(.78); } 77.5% { transform: rotate(-57deg) scale(1.15); } 100% { transform: rotate(-90deg) scale(1); } }
@keyframes aurora-breathe { 0%, 100% { opacity: 1; } 50% { opacity: .55; } }
.aurora-loading.aurora-out { pointer-events: none; animation: aurora-fade 500ms ease forwards; }
@keyframes aurora-fade { from { opacity: 1; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .aurora-glow, .aurora-icon, .aurora-message { animation: none; } }
</style></head>""")

# Edit-video components aligned with the Web Design Library (Button, Icon button, Label)
rep("${target?'<span>Editing</span>':''}", "${target?'<span class=\"lbl-tag lbl-editing\">Editing</span>':''}")
rep('</style></head>', """
/* ── Edit-video components, aligned with the Web Design Library ──
   Button: Medium is 36px. Icon button: 24 (small) or 32 (medium) only. Label: small, 18px. */
.p-tabact .vv-gen { height: 36px; }
#paneVideo .vthumb .vt-editbtn { width: 24px; height: 24px; }
#paneVideo .vthumb .vt-editbtn svg { width: 14px; height: 14px; }
.pe-item button { width: 24px; height: 24px; }
.pe-item button[data-pdel] { right: 8px; } .pe-item button[data-pedit] { right: 36px; }
.pe-tog { width: 24px; height: 24px; margin-right: -4px; }
.pe-tog svg { width: 16px; height: 16px; }
/* Edits list: when the item's buttons show, the text ends with an ellipsis before them instead of being cut */
.pe-item:hover .pe-t, .pe-item:focus-within .pe-t, .pe-item.on .pe-t { padding-right: 60px; }
.pe-item .pe-acts-bg { display: none; }
@media (hover:none) { .pe-item .pe-t { padding-right: 60px; } }
.lbl-tag { display: inline-flex; align-items: center; height: 18px; padding: 0 4px; border-radius: 4px; background: var(--color-background-surface-subtle); color: var(--color-text-body); font-size: var(--font-size-caption); line-height: var(--line-height-caption); white-space: nowrap; }
</style></head>""")

# Scene edit box as one library Text area: the scene is an Input chip inside it, Add to edits and Submit are Primary buttons
rep("  const pDraft = $('#pDraft');\n", "  const pDraft = $('#pDraft');\n  pDraft.closest('.p-editbox')?.querySelector('.p-composer')?.prepend(pDraft);   // the scene chip sits inside the text area (library Text area: text or chips)\n  // Focus via keyboard (Tab) vs mouse: the library styles them differently, and text fields always match :focus-visible\n  addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.dataset.input = 'kb'; }, true);\n  addEventListener('pointerdown', () => { document.documentElement.dataset.input = 'mouse'; }, true);\n")
rep('</style></head>', """
/* ── Scene edit box, following the library Text area: one container, scene as an Input chip, Primary actions ── */
:root {
  --color-border-default: #BCC3C8;   /* library color/border-default (text area, chips) */
  --color-border-focused: #0000FF;   /* library color/border-focused (keyboard focus) */
}
/* No orange frame or tint around the draft: just the text area, or the white Edits card when edits are queued */
#pEditBox.drafting { border-color: var(--color-border-subtle); box-shadow: 0 2px 10px rgba(0,0,0,.06); background: var(--color-background-surface); }
#pEditBox.drafting:not(:has(> .p-pending:not([hidden]))) { border: 0; padding: 0; background: none; box-shadow: none; }
/* Text area: 1px default border; mouse focus turns it orange, keyboard focus shows the 2px blue ring */
#pEditBox.drafting .p-composer { border: 1px solid var(--color-border-default); border-radius: 12px; background: var(--color-background-surface); box-shadow: none; }
#pEditBox.drafting .p-composer:focus-within { border-color: var(--color-border-primary); box-shadow: none; background: var(--color-background-surface); }
html[data-input="kb"] #pEditBox.drafting .p-composer:focus-within { border-color: var(--color-border-focused); box-shadow: inset 0 0 0 1px var(--color-border-focused); }
#pEditBox.drafting .p-composer:has(> .pd-head:not([hidden])) { grid-template-areas: "chip chip chip" "txt txt txt" "up . send"; }
/* Scene: an Input chip (28px, full radius, label text, trailing remove) */
#pEditBox .p-composer .pd-head { grid-area: chip; justify-self: start; display: inline-flex; align-items: center; gap: 4px; height: 28px; margin: 0; padding: 0 4px 0 10px; border: 1px solid var(--color-border-default); border-top-width: 1px; border-radius: var(--radius-full); background: var(--color-background-surface); }
#pEditBox .p-composer .pd-head[hidden] { display: none; }
#pEditBox .p-composer .pd-head .pd-t { flex: none; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 400; color: var(--color-text-body); }
#pEditBox .p-composer .pd-head .pd-x { width: 20px; height: 20px; margin: 0; border-radius: var(--radius-full); color: var(--color-icon-default); }
#pEditBox .p-composer .pd-head .pd-x:hover { background: var(--color-background-surface-subtle); }
#pEditBox .p-composer .pd-head .pd-x svg { width: 8px; height: 8px; }
/* Add to edits / Done: Primary, Small (24px) */
#pEditBox.drafting .p-composer .p-submit { height: 24px; padding: 0 8px; border-radius: 4px; background: var(--color-brand); color: var(--color-icon-inverse); font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; }
#pEditBox.drafting .p-composer .p-submit:hover:not(:disabled) { background: var(--color-brand-hover); }
#pEditBox.drafting .p-composer .p-submit:disabled { background: var(--color-background-surface-subtle); color: var(--color-text-disabled); }
/* Submit N edits: Primary, Medium (36px) */
.pe-send { height: 36px; border-radius: 4px; background: var(--color-brand); }
.pe-send:hover { background: var(--color-brand-hover); }
.pe-send:disabled { background: var(--color-background-surface-subtle); color: var(--color-text-disabled); }
/* The AI note is the text area's helper message: left-aligned under it */
.p-disc { text-align: left; padding: 0 4px; }
</style></head>""")

# Primary follows the next step: one orange button at a time. Add to edits is always Secondary; Submit N edits is the
# Primary while edits are queued (Generate video steps back and waits for them); otherwise Generate video is the Primary.
rep("  const renderPending0 = () => {\n",
    "  const renderPending0 = () => {\n"
    "    { const v0 = V(), queued = !!v0?.pending?.length, drafting = v0?.pendDraft != null || v0?.pendEdit != null;\n"
    "      document.body.classList.toggle('edits-queued', queued); document.body.classList.toggle('edit-drafting', drafting);\n"
    "      document.querySelectorAll('.vv-gen[data-genvideo]').forEach(b => { if (queued) { if (b.dataset.t0 == null) b.dataset.t0 = b.dataset.tip ?? ''; b.dataset.tip = 'Edits waiting to send. You can generate the video after you send them.'; } else if (b.dataset.t0 != null) { if (b.dataset.t0) b.dataset.tip = b.dataset.t0; else delete b.dataset.tip; delete b.dataset.t0; } }); }\n")
rep("  const generateVideo = async () => {\n",
    "  const generateVideo = async () => {\n"
    "    if (V()?.pending?.length) { toast('Submit your edits first, so they are in the video'); return; }   // queued edits would be left out\n")
rep('</style></head>', """
/* ── One Primary at a time ── */
/* Add to edits only adds to the list, so it is always Secondary (outline) */
#pEditBox.drafting .p-composer .p-submit { border: 1px solid var(--color-icon-default); background: var(--color-background-surface); color: var(--color-text-body); }
#pEditBox.drafting .p-composer .p-submit:hover:not(:disabled) { background: var(--color-background-surface-subtle); }
#pEditBox.drafting .p-composer .p-submit:disabled { border-color: var(--color-border-subtle); background: var(--color-background-surface); color: var(--color-text-disabled); }
/* Submit N edits: Primary, its own width, on the right */
.pe-cta { display: flex; justify-content: flex-end; }
.pe-send { width: auto; padding: 0 16px; }
/* With queued edits, Generate video waits for them; writing an edit leaves it as it is */
body.edits-queued .p-tabact .vv-gen:not(:disabled) { border: 1px solid var(--color-icon-default); background: var(--color-background-surface); color: var(--color-text-body); }
body.edits-queued .p-tabact .vv-gen:not(:disabled):hover { background: var(--color-background-surface-subtle); }
body.edits-queued .p-tabact .vv-gen:not(:disabled) { color: var(--color-text-disabled); border-color: var(--color-border-subtle); cursor: default; }
</style></head>""")

# ── Bulk edits, ChatGPT style: queued scene edits become a chip in the chat box; the list opens above it; Send submits them ──
s=s.replace("b.title = 'Submit your edits first, so they are in the video';","b.title = 'Send your edits first, so they are in the video';")
s=s.replace("toast('Submit your edits first, so they are in the video');","toast('Send your edits first, so they are in the video');")
rep("  const pDraft = $('#pDraft');\n",
    "  const pDraft = $('#pDraft');\n"
    "  const pEdChip = document.createElement('div'); pEdChip.id = 'pEdChip'; pEdChip.className = 'ed-chip'; pEdChip.hidden = true;\n")
rep("    pDraft.hidden = v?.pendDraft == null;",
    "    pDraft.hidden = dr == null;   // the scene being written or changed shows as a chip in the text area\n"
    "    pEdChip.hidden = true;   // the Edits box above the chat box shows the edits and folds them away\n"
    "    if (!pEdChip.hidden) pEdChip.innerHTML = `<button type=\"button\" class=\"ec-open\" data-ecopen aria-expanded=\"${!v.pendHide}\" aria-controls=\"pPending\" title=\"${v.pendHide ? 'Show edits' : 'Hide edits'}\">${EC_IC}<span>${list.length} edit${list.length > 1 ? 's' : ''}</span></button><button type=\"button\" class=\"ec-x\" data-ecclear aria-label=\"Remove all edits\" title=\"Remove all edits\">${XS}</button>`;")
rep("pPending.hidden = !list.length; pSubmit.hidden = !on;",
    "pPending.hidden = !list.length || dr != null; pSubmit.hidden = dr == null;")
i=s.index("    pPending.innerHTML = `<div class=\"pe-head\">"); j=s.index("\n",i)
s=s[:i]+"    pPending.innerHTML = `<div class=\"pe-list\">` + list.map((p, k) => `<div class=\"pe-item\" role=\"listitem\"><span class=\"pe-n\" aria-label=\"${sceneNo(p.i)}\">${p.i + 1}</span><p class=\"pe-t\">${esc(p.text)}</p><span class=\"pe-acts\"><button type=\"button\" data-pedit=\"${k}\" aria-label=\"Edit ${sceneNo(p.i)} change\" title=\"Edit\">${PE_PEN}</button><button type=\"button\" data-pdel=\"${k}\" aria-label=\"Remove ${sceneNo(p.i)} change\" title=\"Remove\">${PE_DEL}</button></span></div>`).join('') + `</div>`;"+s[j:]
rep("  const peThumb = (i) =>",
    "  const EC_IC = '<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M2.5 3.5A1 1 0 0 1 3.5 2.5h9a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1H7l-3 2.5v-2.5h-.5a1 1 0 0 1-1-1z\"/></svg>';\n"
    "  const PE_PEN = '<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10.5 2.5l3 3L6 13H3v-3z\"/></svg>';\n"
    "  const peThumb = (i) =>")
rep("  pInput.addEventListener('keydown', e => { const v = V(); if (e.key === 'Escape' && (v?.pendEdit != null || v?.pendDraft != null)) { e.preventDefault(); cancelDraft(); } });",
    "  pInput.addEventListener('keydown', e => { const v = V(); if (e.key === 'Escape' && (v?.pendEdit != null || v?.pendDraft != null)) { e.preventDefault(); cancelDraft(); } });\n"
    "  pDraft.after(pEdChip); pPending.setAttribute('role', 'list'); pPending.setAttribute('aria-label', 'Edits to send');\n"
    "  const setPendOpen = (open) => { const v = V(); if (!v) return; v.pendHide = !open; renderPending(); };\n"
    "  pEdChip.addEventListener('click', e => { const v = V(); if (!v) return;\n"
    "    if (e.target.closest('[data-ecclear]')) { v.pending = []; v.pendHide = false; renderPending(); renderThumbs(); renderCard(true); toast('Edits removed'); pInput.focus(); return; }\n"
    "    if (e.target.closest('[data-ecopen]')) setPendOpen(!!v.pendHide); });   // the list shows by default; the chip folds it away")
rep("pSend.disabled = !pInput.value.trim() || !!S?.storyBusy;",
    "pSend.disabled = (!pInput.value.trim() && !(S?.video?.pending?.length && S.video.pendDraft == null && S.video.pendEdit == null)) || !!S?.storyBusy;")
rep("    if (S.paneEditing) return;   // the chat is locked while an item is edited on the right\n",
    "    if (S.paneEditing) return;   // the chat is locked while an item is edited on the right\n"
    "    if (!fileList.length && S.video && V()?.pending?.length && V()?.pendDraft == null && V()?.pendEdit == null) {   // Send carries the queued edits; a typed message follows them\n"
    "      pInput.value = ''; pRefresh(); await pendingSend(); if (!text) return; pInput.value = text; return pSendMsg(); }\n")
rep("    if (!text && !fileList.length) return;\n    if (S.demoBrief)",
    "    if (!text && !fileList.length && !(S.video && V()?.pending?.length && V()?.pendDraft == null && V()?.pendEdit == null)) return;   // Send with only edits queued\n    if (S.demoBrief)")
rep('</style></head>', """
/* Bulk edits: chip in the chat box + list above it (ChatGPT style) */
.p-editbox { position: relative; }
.p-editbox.has-pending:not(.drafting) { border: 0; padding: 0; background: none; box-shadow: none; }
.p-editbox.has-pending:not(.drafting) .p-composer .send-btn { display: grid; }
.p-editbox.has-pending:not(.drafting) .p-composer .send-btn:disabled { display: none; }
.p-composer:has(> #pEdChip:not([hidden])) { display: grid; grid-template-columns: auto 1fr auto; grid-template-areas: "chip chip chip" "up txt send"; gap: 12px 16px; padding: 12px 20px 20px; align-items: center; }
.p-composer:has(> #pEdChip:not([hidden])) textarea { grid-area: txt; width: 100%; }
.p-composer:has(> #pEdChip:not([hidden])) .up { grid-area: up; }
.p-composer:has(> #pEdChip:not([hidden])) .send-btn { grid-area: send; }
.ed-chip { grid-area: chip; justify-self: start; display: inline-flex; align-items: center; gap: 2px; height: 28px; padding: 0 4px 0 0; border: 1px solid var(--color-border-default); border-radius: var(--radius-full); background: var(--color-background-surface); }
.ed-chip[hidden] { display: none; }
.ed-chip .ec-open { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 4px 0 10px; border-radius: var(--radius-full); font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-body); cursor: pointer; }
.ed-chip .ec-open svg { width: 14px; height: 14px; color: var(--color-icon-default); }
.ed-chip .ec-open:hover span { color: var(--color-text-heading); }
.ed-chip .ec-x { width: 20px; height: 20px; border-radius: var(--radius-full); display: grid; place-items: center; color: var(--color-icon-default); }
.ed-chip .ec-x:hover { background: var(--color-background-surface-subtle); }
.ed-chip .ec-x svg { width: 8px; height: 8px; }
.ed-chip button:focus-visible { outline: 2px solid var(--color-border-focused); outline-offset: 1px; }
#pPending { position: static; display: block; padding: 0; margin: 0; background: none; border: 0; border-radius: 0; box-shadow: none; }   /* queued edits stack inside the chat box, at the top, each in its own grey box (as in Claude) */
#pEditBox:has(> #pPending:not([hidden])) { gap: 0 !important; row-gap: 0 !important; padding: 8px 8px 0; border: 1px solid var(--color-border-subtle); border-radius: 16px; background: var(--color-background-surface); box-shadow: var(--shadow-4); }
#pEditBox:has(> #pPending:not([hidden])):focus-within { border-color: var(--color-border-hover); }
#pEditBox:has(> #pPending:not([hidden])) .p-composer.p-composer { border: 0 !important; border-radius: 0 0 16px 16px !important; box-shadow: none !important; background: transparent !important; }
#pPending .pe-head { display: flex; align-items: center; gap: 8px; padding: 0 4px; }
#pPending .pe-head b { font-size: var(--font-size-body); line-height: var(--line-height-body); font-weight: 500; color: var(--color-text-heading); margin-right: auto; }
#pPending .pe-head span { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-variant-numeric: tabular-nums; color: var(--color-text-subtle); }
#pPending .pe-fold { width: 24px; height: 24px; display: grid; place-items: center; border: 0; border-radius: 4px; background: none; color: var(--color-icon-default); cursor: pointer; }
#pPending .pe-fold:hover { background: var(--color-background-surface-hover); color: var(--color-text-heading); }
#pPending .pe-fold svg { width: 14px; height: 14px; }
#pPending .pe-list { display: flex; flex-direction: column; gap: 8px; max-height: 200px; overflow: auto; }
#pPending.collapsed .pe-list { display: flex; }
#pPending.collapsed .pe-list { display: none; }
#pPending[hidden] { display: none; }
#pPending .pe-item { flex: none; position: relative; display: flex; align-items: center; gap: 8px; min-height: 36px; padding: 6px 12px; border: 0; border-radius: 8px; background: var(--color-background-surface-subtle); cursor: pointer; }   /* one short grey box per edit: scene, then the change */   /* one short row per edit: scene, then the change */
#pPending .pe-th { flex: none; align-self: stretch; width: 80px; min-height: 48px; position: relative; background: var(--color-background-surface-subtle); }
#pPending .pe-th .pe-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: 0; box-shadow: none; }
#pPending .pe-th .pe-no { display: none; }
#pPending .pe-n { flex: none; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-subtle); }
#pPending .pe-acts { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); padding-left: 16px; background: linear-gradient(to right, transparent, var(--color-background-surface-hover) 16px); opacity: 0; transition: opacity .15s; }   /* over the text on hover, so the text uses the full width */
#pPending .pe-item:hover .pe-acts, #pPending .pe-item:focus-within .pe-acts { opacity: 1; }
@media (hover: none) { #pPending .pe-acts { opacity: 1; } }
#pPending .pe-item:hover { background: var(--color-background-surface-hover); }
#pPending .pe-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
#pPending .pe-tag { display: inline-flex; align-items: center; height: 18px; padding: 0 6px; border-radius: 4px; background: var(--color-background-surface-subtle); font-size: var(--font-size-caption); line-height: var(--line-height-caption); color: var(--color-text-body); }
#pPending .pe-acts { display: inline-flex; gap: 4px; }
#pPending .pe-acts button { position: static; transform: none; opacity: 1; width: 24px; height: 24px; border: 0; border-radius: 4px; background: none; display: grid; place-items: center; color: var(--color-icon-default); }
#pPending .pe-acts button:hover { background: var(--color-background-surface); color: var(--color-text-heading); }
#pPending .pe-acts button svg { width: 14px; height: 14px; }
#pPending .pe-t { flex: 1; min-width: 0; margin: 0; padding: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-heading); }
</style></head>""")

# ── Chat box hierarchy, Claude style: disclaimer above, a box with only the text (and chips) plus Send, tools in a row below ──
rep("  pDraft.after(pEdChip); pPending.setAttribute('role', 'list');",
    "  { const wrap = pEditBox.parentElement, disc = wrap.querySelector('.p-disc'), up = $('#pUpload'), tools = document.createElement('div');\n"
    "    if (disc) wrap.insertBefore(disc, pEditBox);\n"
    "    tools.className = 'p-tools'; pEditBox.after(tools);\n"
    "    if (up) { tools.appendChild(up); up.innerHTML = '<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M8 2.5v11M2.5 8h11\"/></svg>'; } }\n"
    "  pDraft.after(pEdChip); pPending.setAttribute('role', 'list');")
rep('</style></head>', """
/* Chat box hierarchy (Claude style): note above, text + Send in the box, tools below */
.p-composer-wrap .p-disc { order: 0; text-align: center; padding: 0; font-size: var(--font-size-caption); line-height: var(--line-height-caption); }
#pEditBox .p-composer { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "txt send"; gap: 8px 12px; align-items: end; min-height: 0; padding: 10px 10px 10px 16px; }
#pEditBox:not(.drafting) .p-composer { border: 1px solid var(--color-border-subtle); border-radius: 16px; background: var(--color-background-surface); box-shadow: var(--shadow-4); }
#pEditBox:not(.drafting) .p-composer:focus-within { border-color: var(--color-border-hover); }
#pEditBox .p-composer textarea { grid-area: txt; width: 100%; padding: 4px 0; }
#pEditBox .p-composer .send-btn, #pEditBox .p-composer .p-submit { grid-area: send; }
#pEditBox .p-composer .p-ctx { grid-area: ctx; }
#pEditBox .p-composer .pd-head, #pEditBox .p-composer .ed-chip { grid-area: chip; justify-self: start; }
#pEditBox .p-composer:has(> .p-ctx:not([hidden])) { grid-template-areas: "ctx ctx" "txt send"; }
#pEditBox .p-composer:has(> #pEdChip:not([hidden])) { grid-template-areas: "chip chip" "txt send"; padding: 10px 10px 10px 12px; }
#pEditBox .p-composer:has(> #pEdChip:not([hidden])) textarea { padding-left: 4px; }
#pEditBox.drafting .p-composer { grid-template-areas: "txt txt" ". send"; padding: 10px 10px 10px 12px; }
#pEditBox.drafting .p-composer:has(> .pd-head:not([hidden])) { grid-template-areas: "chip chip" "txt txt" ". send"; }
#pEditBox.drafting .p-composer textarea { padding: 0 4px; }
.p-tools { display: flex; align-items: center; gap: 4px; margin-top: -4px; padding: 0 4px; }
.p-tools .up { width: 28px; height: 28px; border-radius: 4px; display: grid; place-items: center; color: var(--color-icon-default); }
.p-tools .up:hover { background: var(--color-background-surface-subtle); color: var(--color-text-heading); }
.p-tools .up:focus-visible { outline: 2px solid var(--color-border-focused); outline-offset: 1px; }
.p-tools .up svg { width: 16px; height: 16px; }
.p-chat.locked .p-tools .up { pointer-events: none; opacity: .45; }
</style></head>""")

# ── Writing a scene edit: the arrow adds it to the edits (no separate "Add to edits" button), as in ChatGPT ──
rep("  pDraft.after(pEdChip); pPending.setAttribute('role', 'list');",
    "  pDraft.after(pEdChip); pPending.setAttribute('role', 'list');\n"
    "  { const ARROW_IC = pSend.innerHTML, ENTER_IC = '<svg viewBox=\"0 0 20 20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M15.5 4.5v5a2 2 0 0 1-2 2h-9\"/><path d=\"M8 8l-3.5 3.5L8 15\"/></svg>';\n"
    "    // Writing a scene edit: an enter arrow adds it to the edits; the send arrow is kept for sending\n"
    "    new MutationObserver(() => { const d = pEditBox.classList.contains('drafting'), l = d ? 'Save edit' : 'Send'; if (pSend.getAttribute('aria-label') !== l) { pSend.setAttribute('aria-label', l); pSend.title = ''; pSend.dataset.tip = l; pSend.innerHTML = d ? ENTER_IC : ARROW_IC; } }).observe(pEditBox, { attributes: true, attributeFilter: ['class'] }); }")
rep('</style></head>', """
#pEditBox .p-composer .send-btn { display: grid; }
#pEditBox .p-composer .send-btn[data-tip] { position: relative; }
#pEditBox .p-composer .send-btn[data-tip]::after { content: attr(data-tip); position: absolute; z-index: 40; right: 0; bottom: calc(100% + 6px); width: max-content; padding: 4px 10px; border-radius: 4px; background: var(--color-background-inverse); color: var(--color-text-inverse, #fff); font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 400; pointer-events: none; opacity: 0; transition: opacity .15s; }
#pEditBox .p-composer .send-btn[data-tip]:hover::after, #pEditBox .p-composer .send-btn[data-tip]:focus-visible::after { opacity: 1; }   /* says what the button does: Save edit or Send */
#pEditBox .p-composer .send-btn:disabled { background: none; color: var(--color-text-disabled); cursor: default; }
#pEditBox .p-composer .p-submit { display: none; }
</style></head>""")

# ── Chat box alignment: chips, text and the + tool share one left edge; Send keeps the same right inset in every state ──
rep('</style></head>', """
#pEditBox .p-composer, #pEditBox .p-composer:has(> #pEdChip:not([hidden])), #pEditBox.drafting .p-composer { grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; padding: 10px 10px 10px 16px; }
#pEditBox .p-composer textarea, #pEditBox .p-composer:has(> #pEdChip:not([hidden])) textarea, #pEditBox.drafting .p-composer textarea { padding-left: 0; padding-right: 0; }
.p-tools { padding: 0 0 0 11px; }
</style></head>""")

# Chat box: the text on the first line, + and Send on the second; the note goes back below the box
rep("    if (disc) wrap.insertBefore(disc, pEditBox);\n", "")
rep("    if (up) { tools.appendChild(up); up.innerHTML", "    if (up) { up.innerHTML")
rep('</style></head>', """
/* Chat box: text on line 1, + (left) and Send (right) on line 2; the note sits below the box */
.p-composer-wrap .p-disc { order: 10; text-align: left; padding: 0 16px; }   /* left-aligned with the text in the box */
.p-tools:empty { display: none; }
#pEditBox .p-composer { grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "txt txt txt" "up . send"; align-items: center; gap: 4px 8px; padding: 12px 10px 8px 16px; }
#pEditBox .p-composer > #pUpload { grid-area: up; display: grid; place-items: center; width: 28px; height: 28px; margin-left: -6px; border-radius: 4px; color: var(--color-icon-default); }
#pEditBox .p-composer > #pUpload:hover { background: var(--color-background-surface-subtle); color: var(--color-text-heading); }
#pEditBox .p-composer > #pUpload svg { width: 16px; height: 16px; }
#pEditBox .p-composer:has(> .p-ctx:not([hidden])) { grid-template-areas: "ctx ctx ctx" "txt txt txt" "up . send"; }
#pEditBox .p-composer:has(> #pEdChip:not([hidden])) { grid-template-areas: "chip chip chip" "txt txt txt" "up . send"; padding: 10px 10px 8px 12px; }
#pEditBox.drafting .p-composer { grid-template-areas: "txt txt txt" "up . send"; }
#pEditBox.drafting .p-composer:has(> .pd-head:not([hidden])) { grid-template-areas: "chip chip chip" "txt txt txt" "up . send"; }
</style></head>""")
# ── The chat box's send arrow points up ──
rep('aria-label="Send" title="Send" disabled>\n                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h12M11 5l5 5-5 5"/>',
    'aria-label="Send" title="Send" disabled>\n                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16V4M5 9l5-5 5 5"/>')
# ── One chat box in every state: the outer box draws the border, so the height change is one smooth box, and the text never shifts ──
rep('</style></head>', """
#pEditBox.p-editbox { border: 1px solid var(--color-border-subtle) !important; border-radius: 16px !important; background: var(--color-background-surface) !important; box-shadow: var(--shadow-4) !important; padding: 0 !important; gap: 0 !important; transition: border-color .2s; }
#pEditBox.p-editbox:focus-within { border-color: var(--color-border-hover) !important; }
#pEditBox.p-editbox.drafting { border-color: var(--color-border-primary) !important; }
#pEditBox.p-editbox:has(> #pPending:not([hidden])) { padding: 8px 8px 0 !important; }
#pEditBox .p-composer.p-composer { border: 0 !important; border-radius: 16px !important; box-shadow: none !important; background: transparent !important; padding: 12px 10px 8px 16px !important; }
#pEditBox.p-editbox:has(> #pPending:not([hidden])) .p-composer.p-composer { padding: 12px 0 8px 0 !important; }
#pEditBox.p-editbox:has(> #pPending:not([hidden])) .p-composer.p-composer textarea { padding-left: 16px !important; padding-right: 16px !important; }
#pEditBox.p-editbox:has(> #pPending:not([hidden])) .p-composer > #pUpload { margin-left: 0; }   /* + and the send button line up with the edges of the edits above */
#pEditBox.p-editbox { overflow: hidden; }   /* nothing spills out while the box changes size */
#pEditBox .p-composer.p-composer textarea { padding: 4px 0 !important; }
#pEditBox .p-composer .send-btn { transition: opacity .15s, background .15s; }
#pEditBox .p-composer .send-btn:disabled { opacity: 0; pointer-events: none; }   /* nothing to send: no button */
</style></head>""")
# ── While the chat box changes height, keep its bottom row (+ and the button) inside the border ──
rep("      pEditBox._an?.cancel(); pEditBox.style.overflow = 'hidden';",
    "      pEditBox._an?.cancel(); pEditBox.classList.add('is-resizing');")
rep("      pEditBox._an = an; an.onfinish = an.oncancel = () => { pEditBox.style.overflow = ''; };",
    "      pEditBox._an = an; an.onfinish = an.oncancel = () => { if (pEditBox._an === an) pEditBox.classList.remove('is-resizing'); };")
rep('</style></head>', """
#pEditBox.p-editbox.is-resizing { overflow: hidden !important; display: flex !important; flex-direction: column; justify-content: flex-end; }   /* the bottom row stays put; the top opens or closes */
#pEditBox.is-resizing > * { flex: none; }
#pPending .pe-n { display: inline-block; flex: none; padding: 4px; min-width: 16px; box-sizing: border-box; border-radius: 4px; background: rgba(43,54,59,.72); color: #fff; font-size: var(--font-size-caption); line-height: 1; text-box: trim-both cap alphabetic; font-weight: 400; text-align: center; font-variant-numeric: tabular-nums; }   /* the scene number, exactly as on the video thumbnails */
</style></head>""")
# ── Narrow video area (e.g. chat open on a laptop): the right column goes below the video and thumbnails ──
rep('</style></head>', """
@media (min-width:901px){ @container (max-width:960px){
  #paneVideo:not([hidden]){grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto auto minmax(0,1fr);row-gap:0;}
  /* the player's height is set by the handle below the thumbnails (--vv-ph); by default it leaves room for the script */
  #paneVideo .v7-sticky .vp{width:max(320px, min(100%, calc(var(--vv-ph, 180px) * 16 / 9)));}
  #paneVideo .v7-scenes{width:100%;}   /* the thumbnails use the full width, edge to edge */
  #paneVideo .vthumb{width:max(80px, calc(var(--vv-ph, 180px) * 16 / 9 * .18));}   /* same size against the video as in the wide view (136px beside a ~760px player) */
  #paneVideo > .vv-split{grid-column:1;grid-row:3;}
  #paneVideo #vCard{grid-column:1;grid-row:4;margin-top:0;min-height:120px;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr) auto;align-items:center;column-gap:16px;}
  /* the Script tabs and the Generate / Download / Export buttons share one line, so the script gets the room */
  #paneVideo #vCard > .v10-script-head{grid-column:1;grid-row:1;padding:0;}
  #paneVideo #vCard > .p-tabact{grid-column:2;grid-row:1;width:auto;margin:0;padding:0;border:0;}
  #paneVideo #vCard > .p-tabact .vv-gen{order:0;margin-right:8px;}
  #paneVideo #vCard > .v10-script-list{grid-column:1 / -1;grid-row:2;align-self:stretch;margin-top:12px;}
  #paneVideo #vCard > .v10-music{grid-column:1 / -1;grid-row:2;align-self:stretch;margin-top:12px;}
  /* scene number and time sit left of the script, so each scene saves a line */
  #paneVideo #vCard .v10-row > div{display:flex;align-items:baseline;gap:8px;}
  #paneVideo #vCard .v10-row .v10-meta{flex:none;width:56px;min-height:0;margin:0;}
  #paneVideo #vCard .v10-row .v10-text{flex:1;min-width:0;}
} }
.vv-split{display:none;}
@media (min-width:901px){ @container (max-width:960px){
  #paneVideo > .vv-split{display:flex;align-items:center;justify-content:center;height:20px;margin:12px 0 2px;position:relative;cursor:row-resize;touch-action:none;outline:none;}
  #paneVideo > .vv-split::before{content:'';position:absolute;left:0;right:0;top:50%;height:1px;background:var(--color-border-subtle);}
  #paneVideo > .vv-split .vv-grip{position:relative;width:32px;height:4px;border-radius:9999px;background:var(--color-border-default);transition:background .15s,width .15s;}   /* a quiet grip on the line; it shows more on hover */
  #paneVideo > .vv-split:hover .vv-grip,#paneVideo > .vv-split.on .vv-grip{background:var(--color-icon-default);width:44px;}
  #paneVideo > .vv-split:focus-visible .vv-grip{outline:2px solid var(--color-brand);outline-offset:2px;}
} }
</style></head>""")
# ── Smaller screens: the Project brief and the storyboard use the full width ──
rep('</style></head>', """
.p-scroll{container-type:inline-size;}
@container (max-width:960px){ #paneBrief:not([hidden]),#paneBoard:not([hidden]){width:100%!important;max-width:100%!important;} }
</style></head>""")
rep('</style></head>', """#paneVideo #vCard .v10-time{display:inline-flex;align-items:baseline;gap:6px;}   /* digits share a baseline, so the badge (4px around its digit) centres on the time */
#paneVideo #vCard .v10-time .v10-sep{display:none;}
#paneVideo #vCard .v10-time .v10-no{display:inline-block;min-width:16px;box-sizing:border-box;padding:4px;border-radius:4px;background:rgba(43,54,59,.72);color:#fff;font-size:var(--font-size-caption);line-height:1;text-box:trim-both cap alphabetic;font-weight:400;text-align:center;font-variant-numeric:tabular-nums;}   /* the scene number badge, as on the thumbnails and queued edits */
#paneVideo #vCard .v10-row.is-active .v10-time .v10-no{background:var(--color-brand);}
</style></head>""")
rep('</style></head>', """@property --vt-sb{syntax:'<number>';inherits:true;initial-value:1;}
#paneVideo .vthumbs{--vt-sb:1;transition:--vt-sb .4s ease;}
#paneVideo .vthumbs[aria-busy="true"]{--vt-sb:0;transition:none;}   /* no scrollbar until the scenes are known; then it fades in */
#paneVideo .vthumbs::-webkit-scrollbar-track{background:rgba(0,0,0,calc(.06 * var(--vt-sb)));}
#paneVideo .vthumbs::-webkit-scrollbar-thumb{background:color-mix(in srgb, var(--color-border-hover) calc(var(--vt-sb) * 100%), transparent);}
@supports not selector(::-webkit-scrollbar){#paneVideo .vthumbs{scrollbar-color:color-mix(in srgb, var(--color-border-hover) calc(var(--vt-sb) * 100%), transparent) rgba(0,0,0,calc(.06 * var(--vt-sb)));}}
</style></head>""")
rep('</style></head>', """/* one scene number badge everywhere: 4px around the digit, line height 1, trimmed to the digit */
#paneVideo .vt-num,.sb-meta .sb-no{display:inline-block;min-width:16px;height:auto;box-sizing:border-box;padding:4px;border-radius:4px;background:rgba(43,54,59,.72);color:#fff;font-size:var(--font-size-caption);line-height:1;text-box:trim-both cap alphabetic;font-weight:400;text-align:center;font-variant-numeric:tabular-nums;}
#paneVideo .vt-num{display:block;}
#paneVideo .vthumb.board .vt-num{background:var(--color-background-surface-subtle);color:var(--color-text-subtle);}
.sb-meta:has(> .sb-no){align-items:baseline;}
.sb-meta .sb-sep{display:none;}
</style></head>""")
rep('</style></head>', """#paneVideo #vCard .v10-meta{margin-bottom:8px;}   /* space between the scene number and the script */
</style></head>""")
rep('</style></head>', """#paneVideo .vv-prev-only .vv-prev-b{cursor:default;}
#paneVideo .vv-prev-only .vv-prev-b:hover{background:var(--color-background-surface);}
#paneVideo .vv-prev:has(.vv-prev-b:hover) .vv-prev-tip{opacity:1;}   /* the Preview tag (no menu): hovering it shows what the final video adds */
</style></head>""")
# The chat box follows its new height quickly: short, and fast at the start
rep("{ height: h1 + 'px' }], { duration: 420, easing: 'cubic-bezier(.65,0,.35,1)' });", "{ height: h1 + 'px' }], { duration: 180, easing: 'cubic-bezier(.2,0,0,1)' });")
rep('</style></head>', """@media (min-width:641px){ .p-composer-wrap .p-disc { font-size: 10px; line-height: var(--line-height-caption); white-space: nowrap; padding: 0; } }   /* smaller than the type scale on purpose, so the note fits on one line beside the chat box */
</style></head>""")
rep('</style></head>', """#paneVideo .vv-prev.vv-prev-out{position:absolute;z-index:9;}
.v7-sticky:has(> .vv-prev-out) #vp .vp-editbtn{top:52px;right:12px;}   /* Edit scene sits under the tag */
#vp:fullscreen ~ .vv-prev-out{display:none;}
</style></head>""")
rep('</style></head>', """/* Preview tag: smaller */
#paneVideo .vv-prev-only .vv-prev-b{height:24px;padding:0 8px;gap:4px;font-size:var(--font-size-caption);line-height:var(--line-height-caption);}
#paneVideo .vv-prev-only .vv-prev-b svg{width:12px;height:12px;}
#paneVideo .vv-prev-only .vv-prev-i{margin-right:0;}
.v7-sticky:has(> .vv-prev-out) #vp .vp-editbtn{top:44px;}
/* Editing: a pencil; beside the script it goes on the line under the scene number */
.lbl-tag.lbl-pen{width:16px;height:16px;padding:0;justify-content:center;background:none;color:var(--color-brand-text);}
.lbl-tag.lbl-pen svg{width:14px;height:14px;}
@media (min-width:901px){ @container (max-width:960px){ #paneVideo #vCard .v10-row .v10-meta:has(.lbl-pen){flex-wrap:wrap;row-gap:6px;} #paneVideo #vCard .v10-meta .lbl-pen{flex-basis:100%;justify-content:flex-start;} } }
</style></head>""")
# The script card is rebuilt on every loading step; keep its tab row (and the buttons beside it) when nothing in them changed, so they don't blink
rep("    const old=$('#v10ScriptList'), top=old?.scrollTop||0;",
    "    const old=$('#v10ScriptList'), top=old?.scrollTop||0, oldHead=el.querySelector(':scope > .v10-script-head'), oldHH=oldHead?.outerHTML, oldAct=el.querySelector(':scope > .p-tabact');")
rep("    renderMusic();\n    const list=$('#v10ScriptList');",
    "    { const nh = el.querySelector(':scope > .v10-script-head'); if (oldHead && nh && nh.outerHTML === oldHH) nh.replaceWith(oldHead); if (oldAct && !oldAct.isConnected) el.appendChild(oldAct); }\n    renderMusic();\n    const list=$('#v10ScriptList');")
# ── Web Design Library alignment on the Video tab: Filter chips for Script / Characters and music, Regular for the unselected
#    main tab, 18px labels for scene numbers and lengths, a 24px Preview tag with 4px corners, a 28px credits chip ──
rep('</style></head>', """
#pTabs .p-tab:not([aria-selected="true"]) { font-weight: 400; }
#paneVideo #vCard .v10-tabs { gap: 8px; }
#paneVideo #vCard .v10-tab { height: 28px; padding: 0 8px; border: 1px solid var(--color-border-subtle); border-radius: var(--radius-full); background: var(--color-background-surface); font-size: var(--font-size-label-sm); line-height: var(--line-height-para-sm); font-weight: 400; color: var(--color-text-subtle); }
#paneVideo #vCard .v10-tab:hover { background: var(--color-background-surface-subtle); border-color: var(--color-border-default); color: var(--color-text-body); }
#paneVideo #vCard .v10-tab[aria-selected="true"] { background: var(--color-icon-default); border-color: transparent; color: var(--color-icon-inverse); font-weight: 400; }
#paneVideo #vCard .v10-tab[aria-selected="true"]:hover { background: var(--color-text-body); }
#paneVideo .vt-num, .sb-meta .sb-no, #pPending .pe-n, #paneVideo #vCard .v10-time .v10-no, #paneVideo .vthumb .vt-dur { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 4px; line-height: 1; }
#paneVideo .vv-prev-b { height: 24px; border-radius: 4px; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); }
.p-top .cr-btn { height: 28px; padding: 0 8px; }
</style></head>""")

# White backgrounds: no warm gradient behind the Video tab or the Project brief
rep('</style></head>', """
#pScroll.p-scroll, .p-scroll:has(> #paneVideo:not([hidden])), .p-scroll:has(> #paneBoard:not([hidden])) { background: var(--color-background-surface); }
#paneVideo .v7-sticky, #paneVideo .v7-sticky::before, #paneVideo .v7-scenes::before, #paneVideo .v7-scenes.stuck::before { background: var(--color-background-surface); }
</style></head>""")

# ── Generate video and the icon buttons beside it, as in the Web Design Library: Primary Medium (8px corners, 12px padding),
#    disabled = brand at 30% with white text (the label stays "Generate video"); Icon button Medium (24px icon, disabled at 30%) ──
s=s.replace("${done ? 'Generated' : 'Generate video'}", "Generate video", 1)
rep('</style></head>', """
.p-tabact .vv-gen { border-radius: 8px; padding: 0 12px; margin-left: 8px; }   /* 16px from the icon buttons (8px row gap + 8px) */
.p-tabact .vv-gen:disabled, body.edits-queued .p-tabact .vv-gen:not(:disabled) { opacity: 1; border: 0; background: color-mix(in srgb, var(--color-brand) 30%, transparent); color: var(--color-icon-inverse); cursor: default; }
body.edits-queued .p-tabact .vv-gen:not(:disabled):hover { background: color-mix(in srgb, var(--color-brand) 30%, transparent); }
.p-tabact .vv-act svg { width: 24px; height: 24px; }
.p-tabact .vv-act[aria-disabled="true"] { color: var(--color-icon-default); }
.p-tabact .vv-act[aria-disabled="true"] svg { opacity: .3; }
</style></head>""")

# ── Script: the selected scene is a light brand tint with no frame; hover on the others is Slate 95 (same 8px corners) ──
rep('</style></head>', """
#paneVideo #vCard .v10-row.is-active, #paneVideo #vCard .v10-row.is-active:hover, #paneVideo #vCard .v10-row.is-active.sel-in, #paneVideo #vCard .v10-row.is-active.sel-in:hover {
  animation: none !important; background: var(--color-brand-tint) !important; box-shadow: none !important; border-radius: 8px !important; }
#paneVideo #vCard .v10-row:hover:not(.is-active) { background: var(--color-background-surface-subtle); box-shadow: none; border-radius: 8px; }
#paneVideo #vCard .v10-row.sel-out, #paneVideo #vCard .v10-row.sel-out:not(:hover) { box-shadow: none !important; border-radius: 8px; }   /* the row being left fades its tint only: no frame flashes */
</style></head>""")
# Loading skeletons use the same Mist Aurora colours as the "Creating your storyboard" cover
rep('</style></head>', """
/* Loading: the player keeps the Mist Aurora glows of its cover; every other skeleton (thumbnails, storyboard) is a plain grey shimmer */
.vt-load { background: var(--color-background-surface-subtle); }
.vt-load::before { background: linear-gradient(90deg, transparent 0%, var(--color-background-surface-hover) 25%, transparent 50%, transparent 50%, var(--color-background-surface-hover) 75%, transparent 100%); }
#paneVideo .vt-img:has(> .vt-load) { background: var(--color-background-surface-subtle); }
#vp .vt-load { isolation: isolate; background: radial-gradient(60% 55% at 55% 105%, color-mix(in srgb, var(--aurora-glow-3) 65%, transparent), transparent 70%), var(--aurora-base, #FFFFFF); }
#vp .vt-load::before, #vp .vt-load::after { content: ''; position: absolute; border-radius: 50%; filter: blur(min(48px, 25cqmin)); opacity: var(--aurora-opacity); will-change: transform; pointer-events: none; }
#vp .vt-load::before { width: 70%; height: 95%; left: -12%; top: -20%; bottom: auto; background: var(--aurora-glow-1); animation: aurora-warm calc(var(--aurora-duration) * 3) ease-in-out infinite alternate; animation-delay: var(--ld, 0s); }
#vp .vt-load::after { width: 65%; height: 90%; right: -14%; top: 5%; background: var(--aurora-glow-2); animation: aurora-cool calc(var(--aurora-duration) * 3.5) ease-in-out infinite alternate; animation-delay: var(--ld, 0s); }
@media (prefers-reduced-motion: reduce) { #vp .vt-load::before, #vp .vt-load::after { animation: none; } }
</style></head>""")

# Download is one icon button (the video); Export is a menu: Export to Vyond Studio, Export storyboard
a = s[s.index("      return `<div class=\"vv-dl\"><button type=\"button\" class=\"vv-act\" data-vvdlbtn"):]
a = a[:a.index("${VV_EXP}</button>`;")+len("${VV_EXP}</button>`;")]
s = s.replace(a, """      return `<button type="button" class="vv-act" data-vvdlnow ${noVid ? 'aria-disabled="true"' : ''} aria-label="${noVid ? (st.k === 'busy' ? `Download video. ${noVid}` : 'Download video. Generate the video to enable download') : 'Download video'}" data-tip="${noVid ? (st.k === 'busy' ? `Download video · ${noVid}` : 'Generate the video to enable download') : 'Download video'}">${VV_DL}</button>`
        + `<button type="button" class="vv-act" data-vvexpnow ${noExp ? 'aria-disabled="true"' : ''} aria-label="Export to Vyond Studio (Beta)${noExp ? `. ${noVid ? 'Generate the video to enable export' : noExp}` : ''}" data-tip="${noExp ? (noVid && st.k !== 'busy' ? 'Generate the video to enable export' : `Export to Vyond Studio (Beta) · ${noExp}`) : 'Export to Vyond Studio (Beta)'}">${VV_EXP}</button>`;   // one button, on and off with Download; Export storyboard lives in the storyboard view""", 1)
rep("const offExp = t.closest('[data-vvexpnow][aria-disabled=\"true\"]');", "const offExp = t.closest('.vv-act[data-vvdlnow][aria-disabled=\"true\"], .vv-act[data-vvexpnow][aria-disabled=\"true\"]');")
rep("a.download = 'script.txt';", "a.download = 'storyboard.txt';")
rep("if (t.closest('[data-vvexpnow]')) { const st", "if (t.closest('[data-vvexpnow]')) { v.vvDlOpen = false; const st")

# Characters and music live in the storyboard view now: the Video tab shows the script only, with no tabs
rep("    const tab=v.cardTab==='music'?'music':'script';", "    const tab='script';")
rep('</style></head>', """#paneVideo #vCard .v10-tabs{display:none;}
#paneVideo #vCard > .v10-script-head{display:none;}   /* no tabs left: the script moves up into their place */
#paneVideo #vCard > .p-tabact .vv-gen{margin-left:0;}   /* the buttons line up with the script's left and right edges */
@media (min-width:901px){ @container (max-width:960px){ #paneVideo #vCard > .p-tabact .vv-gen{margin:0 0 0 8px;} } }
</style></head>""")
rep('</style></head>', """/* Edit is the highlighted button (white); the Preview tag is a quiet dark-glass label */
#vp .vp-editbtn,#paneVideo .vt-editbtn{background:var(--color-background-surface);border-color:transparent;color:var(--color-text-heading);-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:var(--shadow-4);}
#vp .vp-editbtn:hover,#paneVideo .vt-editbtn:hover{background:var(--color-background-surface-hover);}
#vp .vp-editbtn:focus-visible{outline-color:var(--color-brand);}
#paneVideo .vv-prev-only .vv-prev-b,#paneVideo .vv-prev-only .vv-prev-b:hover{background:rgba(20,28,33,.6);border:1px solid rgba(255,255,255,.16);color:#fff;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:none;}
#paneVideo .vv-prev-only .vv-prev-b svg{color:#fff;}
</style></head>""")
rep('</style></head>', """/* Preview note, top left: the full text, and a close button that folds it to its info icon (as the earlier notice did) */
#paneVideo .vv-prev.vv-note{display:inline-flex;align-items:center;height:30px;padding:0 4px 0 0;border-radius:15px;background:rgba(20,28,33,.6);border:1px solid rgba(255,255,255,.16);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#fff;white-space:nowrap;overflow:hidden;box-sizing:border-box;max-width:min(var(--vv-note-max, 480px), 480px);transition:max-width .32s cubic-bezier(.2,0,0,1),padding .32s cubic-bezier(.2,0,0,1);font-size:var(--font-size-caption);line-height:var(--line-height-caption);}
#paneVideo .vv-note .ni{width:28px;height:28px;flex:none;display:grid;place-items:center;border:0;padding:0;background:none;color:#fff;border-radius:50%;cursor:default;}
#paneVideo .vv-note.off .ni{cursor:pointer;}
#paneVideo .vv-note .ni svg{width:14px;height:14px;}
#paneVideo .vv-note .nt{min-width:0;overflow:hidden;text-overflow:ellipsis;transition:opacity .22s .08s;}
#paneVideo .vv-note .nt b{font-weight:500;}
#paneVideo .vv-note .nx{width:22px;height:22px;margin-left:6px;flex:none;border:0;padding:0;background:none;border-radius:50%;display:grid;place-items:center;color:#fff;opacity:.75;cursor:pointer;transition:opacity .2s;}
#paneVideo .vv-note .nx:hover{opacity:1;background:rgba(255,255,255,.15);}
#paneVideo .vv-note .nx svg{width:8px;height:8px;}
#paneVideo .vv-note .ni:focus-visible,#paneVideo .vv-note .nx:focus-visible{outline:2px solid #fff;outline-offset:-2px;}
#paneVideo .vv-prev.vv-note.off{max-width:30px;padding:0;}
#paneVideo .vv-note.off .nt,#paneVideo .vv-note.off .nx{opacity:0;transition:opacity .12s;}
.v7-sticky:has(> .vv-prev-out) #vp .vp-editbtn{top:12px;}
#vp .vp-l .vv-prev.vv-note{display:none!important;}
#paneVideo .vv-prev.vv-note:not(.off){height:auto;min-height:30px;align-items:center;}
#paneVideo .vv-note:not(.off) .nt{white-space:normal;padding:8px 0;text-overflow:clip;text-box:trim-both cap alphabetic;}   /* trimmed to the letters, so one line sits in the middle; wrapped lines keep their spacing */   /* a narrow player wraps the note instead of cutting it */   /* each scene's own copy stays hidden; the one beside the player shows */   /* the note is on the left now: Edit goes back to the top right */
</style></head>""")
rep('</style></head>', """/* Draft tag, top left: hovering it explains what the final video adds */
#paneVideo .vv-draft .vv-prev-b{font-weight:500;border-radius:9999px;padding:0 10px;}
#paneVideo .vv-draft .vv-dt{display:block;line-height:1;text-box:trim-both cap alphabetic;}   /* trimmed to the letters, so they sit in the exact middle */   /* a pill, like the Edit button */
#paneVideo .vv-draft .vv-prev-tip{left:0;right:auto;max-width:none;white-space:nowrap;}   /* one line */
#vp .vp-l .vv-prev.vv-draft{display:none!important;}
</style></head>""")
# Storyboard view: tabs switch between the scenes and Characters and music
rep("  const showTab = (name) => {\n", """  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('#paneBoard [data-sbtab]'); if (!b || !S?.video) return;
    const v = S.video, want = b.dataset.sbtab; if ((v.sbTab === 'cast' ? 'cast' : 'story') === want) return;
    v.sbTab = want; renderBoard(); document.querySelector(`#paneBoard [data-sbtab="${want}"]`)?.focus();
  });
  const showTab = (name) => {
""")
rep('</style></head>', """#paneBoard .sb-tabs{display:flex;align-items:center;gap:8px;margin:0 0 4px;}   /* the cards keep their own 12px top margin: 16px in all */
#paneBoard .sb-act{margin-left:auto;}   /* Export at the right end of the tab row */
#paneBoard .sb-tab{height:28px;padding:0 8px;border:1px solid var(--color-border-subtle);border-radius:var(--radius-full);background:var(--color-background-surface);font:inherit;font-size:var(--font-size-label-sm);line-height:var(--line-height-para-sm);font-weight:400;color:var(--color-text-subtle);cursor:pointer;transition:background-color .18s ease,color .18s ease;}   /* the same filter chips the Video tab used */
#paneBoard .sb-tab:hover{background:var(--color-background-surface-subtle);border-color:var(--color-border-default);color:var(--color-text-body);}
#paneBoard .sb-tab[aria-selected="true"]{background:var(--color-icon-default);border-color:transparent;color:var(--color-icon-inverse);}
#paneBoard .sb-tab[aria-selected="true"]:hover{background:var(--color-text-body);}
#paneBoard .sb-tab:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
</style></head>""")
# ── Figma alignment (Iris's components, Dec 15): chat column 320px, chat items, composer spacing, brief labels and width,
#    collapsed "Tasks complete", and the new landing (headline, Popular use cases, disclosure) ──
s=s.replace('<span class="brand">Vyond Turbo</span><span class="rest">. Turn ideas into impact.</span>',
            '<span class="rest">Knowledge in. </span><span class="brand">Video</span><span class="rest">. Results out.</span>',1)
rep('<p class="disclosure">Turbo is an AI assistant that produces generated video content.</p>\n      </div>',
    '<p class="disclosure">Turbo is an agentic AI assistant that produces generated content.</p>\n      </div>\n'
    '      <div class="popular" aria-label="Popular use cases">\n'
    '        <div class="pop-head"><span>Popular</span><button type="button" class="pop-more" data-usecase>Browse more</button></div>\n'
    '        <div class="pop-cards">\n'
    '          <button type="button" class="uc-card" data-usecase><span class="uc-ic uc-ic-1"><svg viewBox="0 0 16 16" aria-hidden="true"><path fill-rule="evenodd" d="M8.5 10a1.5 1.5 0 0 1 1.5-1.5h3.5A1.5 1.5 0 0 1 15 10v3.5a1.5 1.5 0 0 1-1.5 1.5H10a1.5 1.5 0 0 1-1.5-1.5V10zm1.5-.5a.5.5 0 0 0-.5.5v3.5a.5.5 0 0 0 .5.5h3.5a.5.5 0 0 0 .5-.5V10a.5.5 0 0 0-.5-.5H10zM1 2.5A1.5 1.5 0 0 1 2.5 1H6a1.5 1.5 0 0 1 1.5 1.5V6A1.5 1.5 0 0 1 6 7.5H2.5A1.5 1.5 0 0 1 1 6V2.5zM2.5 2a.5.5 0 0 0-.5.5V6a.5.5 0 0 0 .5.5H6a.5.5 0 0 0 .5-.5V2.5A.5.5 0 0 0 6 2H2.5zM1 10a1.5 1.5 0 0 1 1.5-1.5H6A1.5 1.5 0 0 1 7.5 10v3.5A1.5 1.5 0 0 1 6 15H2.5A1.5 1.5 0 0 1 1 13.5V10zm1.5-.5a.5.5 0 0 0-.5.5v3.5a.5.5 0 0 0 .5.5H6a.5.5 0 0 0 .5-.5V10a.5.5 0 0 0-.5-.5H2.5zM8.5 2.5A1.5 1.5 0 0 1 10 1h3.5A1.5 1.5 0 0 1 15 2.5V6a1.5 1.5 0 0 1-1.5 1.5H10A1.5 1.5 0 0 1 8.5 6V2.5zM10 2a.5.5 0 0 0-.5.5V6a.5.5 0 0 0 .5.5h3.5A.5.5 0 0 0 14 6V2.5a.5.5 0 0 0-.5-.5H10z"/></svg></span><span class="uc-t">On-screen presenter</span><span class="uc-d">Neutral presenter delivers any briefed business content</span></button>\n'
    '          <button type="button" class="uc-card" data-usecase><span class="uc-ic uc-ic-2"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.94 5.77a.5.5 0 0 0-.86-.51l-1.18 1.95-1.05-1.05a.5.5 0 0 0-.75.05L6.94 7.75l-.59-.59a.5.5 0 0 0-.75.05L4.09 9.22a.5.5 0 1 0 .8.6l1.16-1.55.6.6a.5.5 0 0 0 .75-.05l1.16-1.55 1.1 1.1a.5.5 0 0 0 .78-.1l1.5-2.5z"/><path fill-rule="evenodd" d="M8 1.5a.5.5 0 0 1 .5.5v1h6a.5.5 0 0 1 0 1h-.39v7h.39a.5.5 0 0 1 0 1h-6v.66a1 1 0 1 1-1 0V12H1.5a.5.5 0 0 1 0-1h.39V4H1.5a.5.5 0 0 1 0-1h6V2a.5.5 0 0 1 .5-.5zM2.89 11V4h10.22v7H2.89z"/></svg></span><span class="uc-t">Quick explainer</span><span class="uc-d">Micro lesson: one hook, one takeaway, one application</span></button>\n'
    '          <button type="button" class="uc-card" data-usecase><span class="uc-ic uc-ic-3"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.21 2a.5.5 0 0 1 .5-.5h2.62a.5.5 0 0 1 .5.5v2.62a.5.5 0 0 1-1 0V3.27C10.54 6.88 5.49 8.17 1.61 7.74a.5.5 0 1 1 .11-1c3.66.41 8.42-.84 11.46-4.24h-1.47a.5.5 0 0 1-.5-.5z"/><path fill-rule="evenodd" d="M11.9 6.84a.5.5 0 0 1 .5-.5h1.89a.5.5 0 0 1 .5.5v6.94a.5.5 0 0 1-.5.5H12.4a.5.5 0 0 1-.5-.5V6.84zm1 .5v5.94h.89V7.34h-.89zM8.82 7.8a.5.5 0 0 0-.5.5v5.48a.5.5 0 0 0 .5.5h1.89a.5.5 0 0 0 .5-.5V8.3a.5.5 0 0 0-.5-.5H8.82zm.5 5.48V8.8h.89v4.48h-.89zM4.74 9.27a.5.5 0 0 1 .5-.5h1.9a.5.5 0 0 1 .5.5v4.5a.5.5 0 0 1-.5.5h-1.9a.5.5 0 0 1-.5-.5v-4.5zm1 .5v3.5h.9v-3.5h-.9zM1.17 10.25a.5.5 0 0 1 .5-.5h1.89a.5.5 0 0 1 .5.5v3.53a.5.5 0 0 1-.5.5H1.67a.5.5 0 0 1-.5-.5v-3.53zm1 .5v2.53h.89v-2.53h-.89z"/></svg></span><span class="uc-t">Sales playbook summary</span><span class="uc-d">Condensed playbook recall: when to run it, steps, quick tips</span></button>\n'
    '        </div>\n'
    '      </div>')
rep("  $('#useCaseBtn').addEventListener('click', () => toast('Use cases aren\\u2019t wired in this prototype yet'));",
    "  $('#useCaseBtn').addEventListener('click', () => toast('Use cases aren\\u2019t wired in this prototype yet'));\n"
    "  document.querySelectorAll('.popular [data-usecase]').forEach(b => b.addEventListener('click', () => toast('Use cases aren\\u2019t wired in this prototype yet')));")
# "Tasks complete" starts collapsed (Figma agent activity, expand=no)
rep('<div class="tasks"><button type="button" class="tasks-head" aria-expanded="true"><span>Tasks complete</span>',
    '<div class="tasks closed"><button type="button" class="tasks-head" aria-expanded="false"><span>Tasks complete</span>')
# chat box: the Upload icon from the library (arrow into a tray)
import re as _re
_m=_re.search(r'(id="pUpload"[^>]*>\s*)<svg[\s\S]*?</svg>', s); assert _m
s=s[:_m.start()]+_m.group(1)+'<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M8 1.17a.5.5 0 0 1 .35.14l2.82 2.82a.5.5 0 0 1-.71.7L8.5 2.88v8.65a.5.5 0 0 1-1 0V2.87L5.54 4.84a.5.5 0 1 1-.71-.71l2.82-2.82A.5.5 0 0 1 8 1.17zM1.67 10.31a.5.5 0 0 1 .5.5v2.11c0 .5.4.91.9.91h9.86c.5 0 .9-.4.9-.9v-2.12a.5.5 0 0 1 1 0v2.12c0 1.05-.85 1.9-1.9 1.9H3.07c-1.05 0-1.9-.85-1.9-1.9v-2.12a.5.5 0 0 1 .5-.5z"/></svg>'+s[_m.end():]
rep('</style></head>', """
/* Figma alignment (Iris's components): chat column 320px wide on desktop */
@media (min-width: 901px) { .p-chat { width: 320px; min-width: 320px; } }
.p-user { gap: 8px; }
.p-uploads .tile { width: 240px; }
.tasks-head, .tasks li { font-size: var(--font-size-caption); line-height: var(--line-height-caption); }
/* chat box (Figma "chat composer"): 20px padding, 16px between the text and the tools row, 14/22.4 text, the note centred below */
#pEditBox .p-composer, #pEditBox .p-composer:has(> #pEdChip:not([hidden])), #pEditBox.drafting .p-composer, #pEditBox.has-pending .p-composer { padding: 20px; row-gap: 16px; column-gap: 8px; }
#pEditBox .p-composer textarea, #pEditBox.drafting .p-composer textarea { font-size: var(--font-size-para); line-height: var(--line-height-para); padding: 0; }
#pEditBox .p-composer > #pUpload { width: 24px; height: 24px; margin-left: 0; }
#pEditBox .p-composer .send-btn { width: 32px; height: 32px; }   /* the library icon button is 32px, so the tools row is 32px high */
.p-composer-wrap .p-disc { text-align: center; padding: 0; }
/* brief: labels are the library Label (small): 24px high, 11/17.6, heading colour; cards are 720px wide, centred */
.demo-brief-meta span, .demo-brief-chip { display: inline-flex; align-items: center; height: 24px; padding: 0 4px; font-size: var(--font-size-caption-para); line-height: var(--line-height-caption-para); color: var(--color-text-heading); }
#paneBrief > .demo-brief-meta, #paneBrief > .sec { width: 100%; max-width: 720px; margin-left: auto; margin-right: auto; }
/* landing: "Video" in the brand gradient; Popular use cases below the prompt */
.headline.settled .brand { background: linear-gradient(90deg, var(--color-brand) 0%, var(--color-brand-light) 27%, var(--color-brand) 58%, var(--color-brand-light) 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
.popular { width: 100%; max-width: 760px; display: flex; flex-direction: column; gap: 8px; padding-top: 16px; }   /* 48px below the disclosure, as in Figma (32px slot gap + 16) */
.main.chat .popular, .main.home-asking .popular { display: none; }
.pop-head { display: flex; align-items: center; justify-content: space-between; height: 24px; }
.pop-head span { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-heading); }
.pop-more { height: 24px; padding: 0 8px; border-radius: 4px; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-link); }
.pop-more:hover { background: var(--color-background-surface-subtle); }
.pop-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.uc-card { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-height: 152px; padding: 12px; text-align: left; background: var(--color-background-surface); border: 1px solid var(--color-border-subtle); border-radius: 8px; transition: border-color .15s, box-shadow .15s; }
.uc-card:hover { border-color: var(--color-border-hover); box-shadow: var(--shadow-4); }
.uc-card:focus-visible { outline: 2px solid var(--color-border-focused); outline-offset: 1px; }
.uc-ic { width: 28px; height: 28px; margin-bottom: 8px; border-radius: 4px; display: grid; place-items: center; }
.uc-ic svg { width: 16px; height: 16px; fill: var(--color-icon-inverse); }
.uc-ic-1 { background: #9DAA68; } .uc-ic-2 { background: #D96B8A; } .uc-ic-3 { background: #E86A33; }   /* use-case art colours from the Web Design Library cards */
.uc-t { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-heading); }
.uc-d { font-size: var(--font-size-caption); line-height: var(--line-height-caption); color: var(--color-text-body); }
@media (max-width: 640px) { .pop-cards { grid-template-columns: 1fr; } .uc-card { min-height: 0; } }
</style></head>""")

# keep the library Upload icon (the chat box script used to swap it for a +)
_up_old="if (up) { up.innerHTML = '<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M8 2.5v11M2.5 8h11\"/></svg>'; } }"
assert s.count(_up_old)==1, s.count(_up_old)
s=s.replace(_up_old,"}")

# ── Script rows follow Iris's Figma "script" component (53:2924): number and time on top, "Editing" on the right, the script below ──
rep('</style></head>', """
#paneVideo #vCard .v10-row, #paneVideo #vCard .v10-row.is-active { padding: 12px !important; border-radius: 8px !important; }
#paneVideo #vCard .v10-row > div { display: flex !important; flex-direction: column; align-items: stretch; gap: 8px; }
#paneVideo #vCard .v10-row .v10-meta { display: flex; flex-wrap: nowrap !important; align-items: center; width: auto !important; min-height: 0; margin: 0 !important; gap: 8px; }
#paneVideo #vCard .v10-row .v10-text { flex: none; width: 100%; }
#paneVideo #vCard .v10-row .v10-text p { color: var(--color-text-body); max-width: none; }
#paneVideo #vCard .v10-meta .v10-time { align-items: center; gap: 8px; font-size: var(--font-size-para-sm); line-height: var(--line-height-para-sm); color: var(--color-text-heading); }
#paneVideo #vCard .v10-time .v10-no { display: inline-grid; place-items: center; height: 18px; min-width: 18px; padding: 0 6px; background: var(--color-text-heading); font-size: var(--font-size-caption-para); line-height: var(--line-height-caption-para); text-box: none; }
#paneVideo #vCard .v10-row.is-active .v10-meta .v10-time { color: var(--color-brand); }
#paneVideo #vCard .v10-row.is-active .v10-time .v10-no { background: var(--color-brand); }
#paneVideo #vCard .v10-row.is-active, #paneVideo #vCard .v10-row.is-active:hover, #paneVideo #vCard .v10-row.is-active.sel-in, #paneVideo #vCard .v10-row.is-active.sel-in:hover { background: color-mix(in srgb, var(--color-brand) 10%, var(--color-background-surface)) !important; }   /* #FAEDE8 in Figma */
#paneVideo #vCard .v10-meta .lbl-editing { margin-left: auto; height: 18px; background: color-mix(in srgb, var(--color-text-heading) 50%, transparent); color: var(--color-text-inverse, #fff); font-size: var(--font-size-caption-para); line-height: var(--line-height-caption-para); }
#paneVideo #vCard .v10-row .v10-actions { position: static; margin: -3px -4px -3px auto; }
#paneVideo #vCard .v10-meta .lbl-editing + .v10-actions { margin-left: 0; }
#paneVideo #vCard .v10-row .v10-editic { width: 24px; height: 24px; }
#paneVideo #vCard .v10-row .v10-editic svg { width: 14px; height: 14px; }
</style></head>""")


# ── Draft tag follows Iris's Figma Label (medium): 16px in from the player's corner, 4px corners, 12/19.2 on Slate at 50% ──
rep("const t = vp.offsetTop + 12 + 'px', l = vp.offsetLeft + 12 + 'px'", "const t = vp.offsetTop + 16 + 'px', l = vp.offsetLeft + 16 + 'px'")
rep('</style></head>', """
#paneVideo .vv-draft .vv-prev-b, #paneVideo .vv-prev-only.vv-draft .vv-prev-b { height: 24px; padding: 0 8px; border-radius: 4px; font-weight: 400; font-size: var(--font-size-para-sm); line-height: var(--line-height-para-sm); background: color-mix(in srgb, var(--color-text-heading) 50%, transparent); color: var(--color-text-inverse, #fff); }
#paneVideo .vv-prev-only.vv-draft .vv-prev-b:hover { background: color-mix(in srgb, var(--color-text-heading) 50%, transparent); }
</style></head>""")


# ── Storyboard view follows Iris's Figma (57:3143): Export on its own at the top right, then two folding cards,
#    "Characters and audio" (characters, music) and "Storyboard" (the scenes, without their own frames) ──
rep("    const html = tabs + (tab === 'cast' ? castBody : scenes);",
    "    const castOpen = true, storyOpen = true;\n"
    "    const sbHead = (t, k, open) => `<div class=\"sec-h\"><span class=\"t\">${t}</span></div>`;   // no fold button (Iris's Figma, Dec 15)\n"
    "    const html = `<div class=\"sb-top\">${sbExp}</div>`\n"
    "      + `<div class=\"sec sb-card sb-cast${castOpen ? '' : ' fold'}\">${sbHead('Characters and audio', 'cast', castOpen)}<div class=\"sb-rows\"><div class=\"sb-r\"><span class=\"sb-k\">Characters</span><div class=\"sb-v sb-chars\">${charCards}</div></div><div class=\"sb-r\"><span class=\"sb-k\">Music</span><div class=\"sb-v\">${music}</div></div></div></div>`\n"
    "      + `<div class=\"sec sb-card sb-story${storyOpen ? '' : ' fold'}\">${sbHead('Storyboard', 'story', storyOpen)}<div class=\"sb-list\">${scenes}</div></div>`;")
rep("  const showTab = (name) => {\n", """  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('#paneBoard [data-sbsec]'); if (!b || !S?.video) return;
    const v = S.video, k = b.dataset.sbsec;
    if (k === 'cast') v.sbCastOpen = v.sbCastOpen === false; else v.sbStoryOpen = v.sbStoryOpen === false;
    renderBoard(); document.querySelector(`#paneBoard [data-sbsec="${k}"]`)?.focus();
  });
  const showTab = (name) => {
""")
rep('</style></head>', """
#paneBoard .sb-top { display: flex; justify-content: flex-end; }
#paneBoard .sb-top .sb-act { margin-left: 0; }
#paneBoard .sec.sb-card { margin-top: 0; padding-bottom: 16px; }
#paneBoard .sec.sb-card + .sec.sb-card { margin-top: 24px; }
#paneBoard .sb-card .sb-r:last-child { padding-bottom: 0; }
#paneBoard .sb-card.fold { padding-bottom: 0 !important; }
#paneBoard .sb-card.fold .sec-h { border-bottom: 0; }
#paneBoard .sb-card.fold .sb-rows, #paneBoard .sb-card.fold .sb-list { display: none; }
#paneBoard .sb-card.fold .sb-fold svg { transform: none; }
#paneBoard .sb-list { display: flex; flex-direction: column; gap: 8px; }
#paneBoard .sb-list .sec.sb-scene { margin: 0 !important; border: 0 !important; box-shadow: none !important; border-radius: 12px; }
</style></head>""")


# ── Video view, script below the video (≤960px): the player starts as large as the room allows (Iris, Dec 15);
#    once the handle is dragged, the chosen size stays ──
rep("const mv = (ev) => vvSetPH(h0 + ev.clientY - y0),", "const mv = (ev) => { paneVideo._vvUser = 1; vvSetPH(h0 + ev.clientY - y0); },")
rep("e.preventDefault(); vvSetPH((document.getElementById('vp')", "e.preventDefault(); paneVideo._vvUser = 1; vvSetPH((document.getElementById('vp')")
rep("    else if (sp) sp.remove();\n    if (inPanel)", "    else if (sp) sp.remove();\n    if (stacked && vpEl && !paneVideo._vvUser) { try { vvSetPH(1e4); const ls = vc.querySelector('.v10-script-list'), lh = ls ? ls.getBoundingClientRect().height : 999; if (lh < 200) vvSetPH(vpEl.getBoundingClientRect().height - (200 - lh)); } catch (_) {} }   // as large as it can be while about two scenes of the script still show\n    if (inPanel)")


# ── Storyboard scenes follow Iris's Figma "sec" component (62:4317): a 240px picture with its number (top left) and
#    length (bottom right) on it, then "Script" and "On-screen text", each with its label above ──
rep("return `<div class=\"sec sb-scene\">${src ? ", "return `<div class=\"sec sb-scene\"><span class=\"sb-pic\">${src ? ")
rep(": '<span class=\"sb-img\" aria-hidden=\"true\"></span>'}`",
    ": '<span class=\"sb-img\" aria-hidden=\"true\"></span>'}<span class=\"sb-tag sb-tag-no\">${i + 1}</span>${busyS ? '' : `<span class=\"sb-tag sb-tag-dur\">${((x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`)(Math.max(0, Math.round(sc.dur || 0)))}</span>`}</span>`")
rep("+ `<div class=\"sb-body\"><div class=\"sb-meta\"><span class=\"sb-no\">${i + 1}</span>${busyS ? '' : `<span class=\"sb-sep\" aria-hidden=\"true\">|</span>${fmtT(startOf(v, i))}`}</div>`",
    "+ `<div class=\"sb-body\"><div class=\"sb-grp\"><div class=\"sb-lbl\">Script</div>`")
rep("+ (on ? `<div class=\"sb-meta sb-ost\">On-screen text</div><p class=\"sb-v\">${on}</p>` : '') + `</div></div>`;",
    "+ `</div>` + (on ? `<div class=\"sb-grp\"><div class=\"sb-lbl\">On-screen text</div><ul class=\"sb-v sb-ost-list\">${on}</ul></div>` : '') + `</div></div>`;")
rep('</style></head>', """
#paneBoard .sec.sb-scene { gap: 16px; padding: 12px !important; }
#paneBoard .sb-pic { position: relative; flex: none; width: 240px; aspect-ratio: 16 / 9; border-radius: 8px; overflow: hidden; background: var(--color-background-surface-subtle); }
#paneBoard .sb-pic .sb-img { width: 100%; height: 100%; border-radius: 0; }
#paneBoard .sb-tag { position: absolute; display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: 4px; background: color-mix(in srgb, var(--color-text-heading) 80%, transparent); color: var(--color-text-inverse, #fff); font-size: var(--font-size-caption-para); line-height: var(--line-height-caption-para); font-variant-numeric: tabular-nums; }
#paneBoard .sb-tag-no { top: 8px; left: 8px; }
#paneBoard .sb-tag-dur { right: 8px; bottom: 8px; }
#paneBoard .sb-scene .sb-body { gap: 16px; }
#paneBoard .sb-grp { display: flex; flex-direction: column; gap: 4px; }
#paneBoard .sb-ost-list { margin: 0; padding: 0 0 0 20px; list-style: disc; }   /* on-screen text: one bullet per line */
#paneBoard .sb-ost-list li::marker { color: var(--color-text-subtle); }
#paneBoard .sb-lbl { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-subtle); }
#paneBoard .sb-scene .sb-v { color: var(--color-text-body); }
@media (max-width:640px) { #paneBoard .sec.sb-scene { display: flex; flex-direction: column; gap: 12px; } #paneBoard .sb-pic { width: 100%; } #paneBoard .sb-scene .sb-body { display: flex; } }
</style></head>""")


# ── Storyboard rows, Figma update (Dec 15): 16px padding, rows touch (no gap), the scene number is a medium label (24px, 12/19.2) ──
rep('</style></head>', """
#paneBoard .sec.sb-scene { padding: 16px !important; }
#paneBoard .sb-list { gap: 0; }
#paneBoard .sb-tag-no { min-width: 24px; height: 24px; padding: 0 8px; font-size: var(--font-size-para-sm); line-height: var(--line-height-para-sm); }
</style></head>""")


# ── Script rows, Figma update (Dec 15): unselected rows use a Slate 80% number badge and body-colour time ──
rep('</style></head>', """
#paneVideo #vCard .v10-row:not(.is-active) .v10-time .v10-no { background: color-mix(in srgb, var(--color-text-heading) 80%, transparent); }
#paneVideo #vCard .v10-row:not(.is-active) .v10-meta .v10-time { color: var(--color-text-body); }
</style></head>""")


# ── The whole-video scope question reads as an ordinary agent reply (Iris, Dec 15): plain text, then the choices; no card ──
rep('</style></head>', """
.p-reply-actions { margin-top: 8px; }
</style></head>""")


# ── An update that reaches several scenes shows one "working on it" row for the whole update, not one per scene (Iris, Dec 15) ──
rep("const row = workRow('Ok, working on it…');\n    let next;", "const row = grouped ? { done() {} } : workRow('Ok, working on it…');   // grouped: the caller shows one row for all scenes\n    let next;")
rep("await Promise.all(indices.map(i=>regen(i,{text,grouped:indices.length>1})));",
    "const gRow=indices.length>1?workRow('Ok, working on it…'):null;await Promise.all(indices.map(i=>regen(i,{text,grouped:indices.length>1})));gRow?.done(`${indices.length} scenes updated`);")
rep("await Promise.all(items.map(p => regen(p.i, { text: p.text, grouped: items.length > 1 })));",
    "const gRow = items.length > 1 ? workRow('Ok, working on it…') : null;\n    await Promise.all(items.map(p => regen(p.i, { text: p.text, grouped: items.length > 1 })));\n    { const n = new Set(items.map(p => p.i)).size; gRow?.done(n > 1 ? `${n} scenes updated` : `${sceneName(items[0].i)} updated`); }")

# ── The chat panel uses two type sizes on desktop: Body 14/20 for reading text, Label small 12/16 for everything smaller.
#    Done by pointing the panel's type tokens at those two, so any part of the chat that uses a token follows. Phones keep
#    the iPhone scale (see STYLE.md, "Mobile type").
rep('</style></head>', """@media (min-width:901px), (min-width:641px) and (pointer:fine){
aside.p-chat{
  --font-size-caption:var(--font-size-label-sm);--line-height-caption:var(--line-height-label-sm);
  --font-size-caption-para:var(--font-size-label-sm);--line-height-caption-para:var(--line-height-label-sm);
  --font-size-para-sm:var(--font-size-label-sm);--line-height-para-sm:var(--line-height-label-sm);
  --font-size-para:var(--font-size-body);--line-height-para:var(--line-height-body);
  --font-size-input:var(--font-size-body);--line-height-input:var(--line-height-body);
  --font-size-message:var(--font-size-body);--line-height-message:var(--line-height-body);
  --font-size-heading-sm:var(--font-size-body);--line-height-heading-sm:var(--line-height-body);
  --font-size-heading:var(--font-size-body);--line-height-heading:var(--line-height-body);
}
aside.p-chat .p-composer-wrap .p-disc{font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);}
}
</style></head>""")

# ── Video chat: its logic lives in chat/video-chat.js (rules: chat/README.md) and is inlined here between CHAT:START and
#    CHAT:END. Every scene edit, typed or queued, is said back as a plan, checked for conflicts and run only after Confirm.
CHAT_JS = open(os.path.join(root, 'chat', 'video-chat.js')).read().rstrip('\n')
rep("  // Messages typed while the Video tab is active\n", '\n'.join(('  ' + l) if l else l for l in CHAT_JS.split('\n')) + "\n  // Messages typed while the Video tab is active\n")
# A typed edit goes through the chat's plan (confirmed edits call regen directly, so applyTo never runs twice)
rep("  const applyTo = (list, text, sure) => {\n", "  const applyTo = (list, text, sure) => {\n    if (!sure) { chatConfirm(chatItems(list, text), { from: 'typed', text }); return; }   // CHAT: say the plan back first\n")
# A whole-video change: the plan lists every scene it reaches, with "only the selected scenes" as a choice
a = s[s.index("  const confirmGlobal = async (text, kind, list) => {\n"):]
a = a[:a.index("  };\n") + len("  };\n")]
s = s.replace(a, """  const confirmGlobal = async (text, kind, list) => {   // CHAT: the plan covers every scene the change reaches
    const v = V(), scope = globalScope([kind]), sel = [...new Set(list)].filter(i => i < v.scenes.length);
    const only = sel.length && sel.some(i => scope.includes(i)) && scope.some(i => !sel.includes(i)) ? sel : null;
    chatConfirm([...new Set([...scope, ...sel])].sort((a, b) => a - b).map(i => ({ i, text })), { from: 'typed', text, kind, only });
  };
""", 1)
# Queued edits: the same plan, conflicts across the queued scenes included
a = s[s.index("    const gl = items.filter(p => globalKind(p.text));"):]
a = a[:a.index("Other scenes remain unchanged.</p>`);\n") + len("Other scenes remain unchanged.</p>`);\n")]
s = s.replace(a, """    // CHAT: whole-video edits reach every scene they touch; then the plan is said back and runs after Confirm
    const all = items.map(p => ({ i: p.i, text: p.text }));
    // (the presenter is left to the plan, which asks about the other scenes it appears in)
    const named = [...new Set(items.map(p => p.i))], gks = [...new Set(items.map(p => globalKind(p.text)).filter(k => k && k !== 'the character'))];
    items.filter(p => gks.includes(globalKind(p.text))).forEach(g => globalScope([globalKind(g.text)]).forEach(i => { if (!all.some(x => x.i === i && x.text === g.text)) all.push({ i, text: g.text }); }));
    chatConfirm(all, { from: 'queued', queued: items, kind: gks.join(' and ') || undefined, only: all.length > items.length ? named : null });
""", 1)
rep('</style></head>', """/* Chat plan (chat/video-chat.js): the plan as bullets in the message itself (no inner box), conflicts highlighted, one question */
.p-bot .ch-list{margin:4px 0 0;font-size:var(--font-size-message);line-height:var(--line-height-message);padding:0 0 0 20px;list-style:disc;display:grid;gap:4px;}
.p-bot .ch-list li::marker{color:var(--color-text-subtle);}
.p-bot .ch-body{display:grid;gap:12px;}   /* the two sections sit closer than separate messages */
.p-bot .ch-title{display:flex;align-items:center;gap:6px;margin:0;font-weight:500;color:var(--color-text-heading);}
.p-bot .ch-hot .ch-title{color:var(--color-warning);}
.p-bot .ch-hot .ch-title::before{content:'!';display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;background:var(--color-warning);color:var(--color-icon-inverse);font-size:var(--font-size-caption);line-height:1;font-weight:700;}
.p-bot .ch-hot li{color:var(--color-text-heading);}
.p-bot .ch-hot li::marker{color:var(--color-warning);}
.p-bot .ch-info li{color:var(--color-text-body);}
.p-bot .ch-list li.ch-note{color:var(--color-text-subtle);}
.p-bot .ch-info .ch-title{font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}   /* Plan: a step below Needs your attention */
.p-bot .ch-info b{font-weight:500;color:var(--color-text-heading);}
.p-bot .ch-scn{color:var(--color-text-link);text-decoration:underline;text-underline-offset:2px;font-weight:inherit;white-space:nowrap;cursor:pointer;}
.p-bot .ch-scn:hover{color:var(--color-text-link-hover);}
</style></head>""")
import re
s=re.sub(r'#paneVideo (\.cm-[^{,]*)\{', r'#paneVideo \1,#paneBoard \1{', s)
open(dst,'w').write(s); print('ok')
