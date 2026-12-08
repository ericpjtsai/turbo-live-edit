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
# Version selector, left of Generate video: each generated video is saved as a version; "Draft" is the storyboard being edited
rep("v.finalizing=false;v.finalReady=true;v.genSig=genSig(v);",
    "v.finalizing=false;v.finalReady=true;v.genSig=genSig(v);(v.vids ||= []).push({ n: v.vids.length + 1, at: Date.now(), cur: v.scenes.map(s => s.cur) });v.draftCur=null;")
rep("""    act.innerHTML = `<button type="button" class="btn-sm" data-genvideo""",
    """    act.innerHTML = vvHTML(v) + `<button type="button" class="btn-sm" data-genvideo""")
rep("  // ── Script editor (scene card): words you can select",
r"""  // ── Video versions (dropdown left of Generate video) ──
  const vvShown = (v) => (v.vids || []).find(x => !v.scenes.some(s => s.draft) && x.cur.every((c, i) => v.scenes[i]?.cur === c)) || null;
  const VV_CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  const vvHTML = (v) => {
    const vids = v.vids || [], shown = vvShown(v), t = (at) => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const item = (key, name, sub, on) => `<button type="button" class="vv-item${on ? ' on' : ''}" role="menuitemradio" aria-checked="${on}" data-vvpick="${key}"><span class="vv-txt"><span class="vv-name">${name}</span><span class="vv-sub">${sub}</span></span>${on ? VV_CHECK : ''}</button>`;
    return `<div class="vv"><button type="button" class="vv-btn" data-vvbtn aria-haspopup="menu" aria-expanded="${!!v.vvOpen}">${shown ? `Version ${shown.n}` : 'Draft'}<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button>`
      + `<div class="vv-menu" role="menu" aria-label="Video versions" ${v.vvOpen ? '' : 'hidden'}>${item('draft', 'Draft', shown && !v.draftCur ? `No changes since Version ${shown.n}` : 'Storyboard you are editing', !shown)}`
      + (vids.length ? vids.slice().reverse().map(x => item(x.n, `Version ${x.n}`, `Generated ${t(x.at)}`, shown === x)).join('') : '<p class="vv-empty">Generated videos appear here as versions.</p>') + `</div></div>`;
  };
  const vvPick = (v, key) => {
    const shown = vvShown(v);
    if (key === 'draft') { if (shown && v.draftCur) { v.scenes.forEach((s, i) => { s.cur = v.draftCur[i] ?? s.cur; }); v.genSig = v.draftSig; v.draftCur = null; } }
    else { const x = (v.vids || []).find(y => String(y.n) === String(key)); if (!x || x === shown) return;
      if (!shown) { v.draftCur = v.scenes.map(s => s.cur); v.draftSig = v.genSig; v.scenes.forEach(s => { s.draft = null; }); }
      v.scenes.forEach((s, i) => { s.cur = x.cur[i] ?? s.cur; }); v.genSig = genSig(v); v.finalReady = true; }
    renderVideo();
  };
  document.addEventListener('click', (e) => {
    const v = V(); if (!v) return;
    const btn = e.target.closest('[data-vvbtn]'), pick = e.target.closest('[data-vvpick]');
    if (btn) { v.vvOpen = !v.vvOpen; renderThumbs(); return; }
    if (pick) { v.vvOpen = false; vvPick(v, pick.dataset.vvpick); renderThumbs(); return; }
    if (v.vvOpen && !e.target.closest('.vv-menu')) { v.vvOpen = false; renderThumbs(); }
  });
  document.addEventListener('keydown', (e) => { const v = V(); if (e.key === 'Escape' && v?.vvOpen) { v.vvOpen = false; renderThumbs(); document.querySelector('[data-vvbtn]')?.focus(); } });
  // ── Script editor (scene card): words you can select""")
s=s.replace("</style></head>", """/* Version selector */
.p-tabact{display:flex;align-items:center;gap:8px;}
.p-tabact .vv{position:relative;flex:none;}
.p-tabact .vv-btn{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 10px 0 12px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-background-surface);font:inherit;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-heading);white-space:nowrap;cursor:pointer;}
.p-tabact .vv-btn:hover{background:var(--color-background-surface-hover);}
.p-tabact .vv-btn:focus-visible{outline:2px solid var(--color-brand);outline-offset:1px;}
.p-tabact .vv-btn svg{width:16px;height:16px;color:var(--color-icon-default);transition:transform .15s;}
.p-tabact .vv-btn[aria-expanded="true"] svg{transform:rotate(180deg);}
.p-tabact .vv-menu{position:absolute;right:0;top:calc(100% + 4px);z-index:30;min-width:240px;padding:4px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-background-surface);box-shadow:var(--shadow-4);}
.p-tabact .vv-menu[hidden]{display:none;}
.p-tabact .vv-item{display:flex;align-items:center;gap:8px;width:100%;padding:8px 12px;border:0;border-radius:4px;background:transparent;font:inherit;text-align:left;cursor:pointer;}
.p-tabact .vv-item:hover{background:var(--color-background-surface-hover);}
.p-tabact .vv-item:focus-visible{outline:2px solid var(--color-brand);outline-offset:-2px;}
.p-tabact .vv-item svg{flex:none;width:16px;height:16px;color:var(--color-brand-hover);}
.p-tabact .vv-txt{flex:1;min-width:0;display:flex;flex-direction:column;}
.p-tabact .vv-name{font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-heading);}
.p-tabact .vv-sub{font-size:var(--font-size-caption);line-height:var(--line-height-caption);color:var(--color-text-subtle);}
.p-tabact .vv-empty{margin:0;padding:8px 12px;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
</style></head>""")
open(dst,'w').write(s); print('ok')
