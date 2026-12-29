// ── Workspace: the tab row (Project brief, Preview) and the panes it shows: the brief, the video (player, scenes, script)
//    and the storyboard view (the same storyboard laid out like the brief; the Video/Storyboard toggle switches) ──
const paneBrief = $('#paneBrief'), pTabs = $('#pTabs'), pScroll = $('#pScroll');

const section = (title, body, extra = '') => `<div class="sec"><div class="sec-h"><span class="t">${title}</span>${extra}</div>${body}</div>`;
const row = (label, val) => `<div class="row"><span class="lbl">${label}</span><div class="val">${val}</div></div>`;

// Static storyboard: read-only, laid out like the project brief. It shows each scene's current take.
const sbPane = () => { let el = document.getElementById('paneBoard'); if (!el) { el = document.createElement('div'); el.className = 'p-pane'; el.id = 'paneBoard'; el.setAttribute('role', 'tabpanel'); el.hidden = true; paneBrief.after(el); } return el; };
const renderBoard = () => {
  const v = S?.video, el = sbPane(); if (!v || el.hidden) return;
  const chars = charsOf(v);
  const key = S.answers?.music, none = key === 'No music', mname = v.musicName || MUSIC_INFO[key]?.[0] || key || 'Formally Yours';
  const charCards = chars.map(c => `<div class="cm-card cm-char"><span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : FIGURE_PLACEHOLDER}</span><span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc(c.role)}</span></span><button type="button" class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${PLAY_ICON}</button></div>`).join('');
  const music = `<div class="cm-card cm-music"><span class="cm-pic cm-ico">${MUSIC_ICON}</span><span class="cm-txt"><span class="cm-name">${none ? 'No music' : esc(mname)}</span></span>${none ? '' : `<button type="button" class="cm-play" data-music aria-label="Listen to ${esc(mname)}">${PLAY_ICON}</button>`}</div>`;
  const scenes = v.scenes.map((sc, i) => {
    const ver = sc.versions[sc.cur], src = sc.art?.img || sc.art?.poster || '';
    const on = (ver.onscreen || '').split(/\s*[\n|]\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');   // one bullet per line
    const busyS = ['first','audio'].includes(sc.state);
    return `<div class="sec sb-scene"><span class="sb-pic">${src ? `<img class="sb-img" src="${src}" alt="Scene ${i + 1}" loading="lazy" style="filter:${filterOf(ver.look)};transform:${ver.look?.flip ? 'scaleX(-1)' : 'none'}">` : '<span class="sb-img" aria-hidden="true"></span>'}<span class="sb-tag sb-tag-no sc-no on-media">${i + 1}</span>${busyS ? '' : `<span class="sb-tag sb-tag-dur">${((x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`)(Math.max(0, Math.round(sc.dur || 0)))}</span>`}</span>`
      + `<div class="sb-body"><div class="sb-grp"><div class="sb-lbl">Script</div>`
      + `<p class="sb-v">${esc(spokenOf(ver.script || ''))}</p>`
      + `</div>` + (on ? `<div class="sb-grp"><div class="sb-lbl">On-screen text</div><ul class="sb-v sb-ost-list">${on}</ul></div>` : '') + `</div></div>`;
  }).join('');
  const sbExp = (() => {   // the same Export button and menu as the Video view's
    const st = vvState(v), has = !!st && (st.k === 'ready' || (st.k === 'view' && !!st.x?.file));
    const why = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video first') : v.exporting ? 'Currently exporting video, try again later' : '';
    return `<div class="p-tabact sb-act"><div class="vv-dl"><button type="button" class="vv-act" data-sbdlbtn aria-haspopup="menu" aria-expanded="${!!v.sbDlOpen}" aria-label="Export storyboard" data-tip="Export storyboard">${VV_EXP}</button>`
      + `<div class="vv-dlmenu" role="menu" aria-label="Export" ${v.sbDlOpen ? '' : 'hidden'}>`
      + `<button type="button" role="menuitem" data-vvexpnow ${why ? `aria-disabled="true" title="${why}"` : ''}>${VV_EXP}<span>Export to Vyond Studio (Beta)</span></button>`
      + `<button type="button" role="menuitem" data-vvscript>${VV_GRID}<span>Export storyboard</span></button></div></div></div>`;
  })();
  const sbHead = (t) => `<div class="sec-h"><span class="t">${t}</span></div>`;   // no fold button (Iris's Figma, Dec 15)
  const html = `<div class="sb-top">${sbExp}</div>`
    + `<div class="sec sb-card sb-cast">${sbHead('Characters and audio')}<div class="sb-rows"><div class="sb-r"><span class="sb-k">Characters</span><div class="sb-v sb-chars">${charCards}</div></div><div class="sb-r"><span class="sb-k">Music</span><div class="sb-v">${music}</div></div></div></div>`
    + `<div class="sec sb-card sb-story">${sbHead('Storyboard')}<div class="sb-list">${scenes}</div></div>`;
  if (el._html !== html) { el.innerHTML = html; el._html = html; }
};
document.addEventListener('click', (e) => {
  const sw = e.target.closest?.('[data-sbtoggle]'); if (sw && S?.video) { const v = S.video, want = sw.dataset.sbview ? (sw.dataset.sbview === 'board' ? 'board' : null) : (v.view === 'board' ? null : 'board'); if ((v.view || null) === want) return; v.view = want; showTab('video'); renderThumbs(); vvFade(v.view === 'board' ? sbPane() : paneVideo); document.querySelector('.vv-seg-b.on')?.focus(); return; }
  const el = e.target.closest?.('#paneBoard [data-charvoice],#paneBoard [data-music],#paneBrief [data-charvoice],#paneBrief [data-music]'); if (!el) return;
  const v = S?.video; if (!v) return;
  if (el.matches('[data-charvoice]')) { setPlaying(false); toggleVoice(el.dataset.charvoice, el.dataset.role.split(',')[0], el); return; }
  setPlaying(false); toggleMusic(S.answers.music, el);
});
const showTab = (name) => {
  pTabs.querySelectorAll('.p-tab').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === name));
  paneBrief.hidden = name !== 'brief';
  const sbOn = name === 'video' && S?.video?.view === 'board'; if (sbOn && S.video.playing) setPlaying(false);
  paneVideo.hidden = name !== 'video' || sbOn; sbPane().hidden = !sbOn; renderBoard(); vvLayout();
  if (name !== 'video' && S?.video?.playing) setPlaying(false);
  pScroll.scrollTop = 0;
};
pTabs.addEventListener('click', (e) => {
  const t = e.target.closest('.p-tab'); if (t) {
    const k = t.dataset.tab, v = S?.video, was = pTabs.querySelector('.p-tab[aria-selected="true"]')?.dataset.tab;
    // switching tabs fades the new pane in, like switching between the storyboard and video views
    if (v && k === 'video') { const ch = v.view != null; v.view = null; showTab('video'); if (ch) renderThumbs(); if (ch || was !== k) vvFade(paneVideo); return; }   // the Preview tab opens the video view
    showTab(k); if (was !== k) vvFade(k === 'brief' ? paneBrief : null); return; }
});
