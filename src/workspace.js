const paneBrief = $('#paneBrief'), pTabs = $('#pTabs'), pScroll = $('#pScroll');

const section = (title, body, extra = '') => `<div class="sec" data-sec="${title}"><div class="sec-h"><span class="t">${title}</span>${extra}</div>${body}</div>`;
const row = (label, val) => `<div class="row"><span class="lbl">${label}</span><div class="val">${val}</div></div>`;

// Static storyboard: read-only, laid out like the project brief. It shows each scene's current take.
const sbPane = () => { let el = document.getElementById('paneBoard'); if (!el) { el = document.createElement('div'); el.className = 'p-pane'; el.id = 'paneBoard'; el.setAttribute('role', 'tabpanel'); el.hidden = true; paneBrief.after(el); } return el; };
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
    const on = (ver.onscreen || '').split(/\s*[\n|]\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');   // one bullet per line
    const busyS = ['first','audio'].includes(sc.state);
    return `<div class="sec sb-scene"><span class="sb-pic">${src ? `<img class="sb-img" src="${src}" alt="Scene ${i + 1}" loading="lazy" style="filter:${filterOf(ver.look)};transform:${ver.look?.flip ? 'scaleX(-1)' : 'none'}">` : '<span class="sb-img" aria-hidden="true"></span>'}<span class="sb-tag sb-tag-no sc-no on-media">${i + 1}</span>${busyS ? '' : `<span class="sb-tag sb-tag-dur">${((x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`)(Math.max(0, Math.round(sc.dur || 0)))}</span>`}</span>`
      + `<div class="sb-body"><div class="sb-grp"><div class="sb-lbl">Script</div>`
      + `<p class="sb-v">${esc(spokenOf(ver.script || ''))}</p>`
      + `</div>` + (on ? `<div class="sb-grp"><div class="sb-lbl">On-screen text</div><ul class="sb-v sb-ost-list">${on}</ul></div>` : '') + `</div></div>`;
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
  const castOpen = true, storyOpen = true;
  const sbHead = (t, k, open) => `<div class="sec-h"><span class="t">${t}</span></div>`;   // no fold button (Iris's Figma, Dec 15)
  const html = `<div class="sb-top">${sbExp}</div>`
    + `<div class="sec sb-card sb-cast${castOpen ? '' : ' fold'}">${sbHead('Characters and audio', 'cast', castOpen)}<div class="sb-rows"><div class="sb-r"><span class="sb-k">Characters</span><div class="sb-v sb-chars">${charCards}</div></div><div class="sb-r"><span class="sb-k">Music</span><div class="sb-v">${music}</div></div></div></div>`
    + `<div class="sec sb-card sb-story${storyOpen ? '' : ' fold'}">${sbHead('Storyboard', 'story', storyOpen)}<div class="sb-list">${scenes}</div></div>`;
  if (el._html !== html) { el.innerHTML = html; el._html = html; }
};
document.addEventListener('click', (e) => {
  const sw = e.target.closest?.('[data-sbtoggle]'); if (sw && S?.video) { const v = S.video, want = sw.dataset.sbview ? (sw.dataset.sbview === 'board' ? 'board' : null) : (v.view === 'board' ? null : 'board'); if ((v.view || null) === want) return; v.view = want; showTab('video'); renderThumbs(); vvFade(v.view === 'board' ? sbPane() : paneVideo); document.querySelector('.vv-seg-b.on')?.focus(); return; }
  const el = e.target.closest?.('#paneBoard [data-sbfold],#paneBoard [data-charvoice],#paneBoard [data-music],#paneBrief [data-charvoice],#paneBrief [data-music]'); if (!el) return;
  const v = S?.video; if (!v) return;
  if (el.matches('[data-sbfold]')) { v.sbFold = v.sbFold === false; renderBoard(); document.querySelector('#paneBoard [data-sbfold]')?.focus(); return; }
  if (el.matches('[data-charvoice]')) { setPlaying(false); toggleVoice(el.dataset.charvoice, el.dataset.role.split(',')[0], el); return; }
  setPlaying(false); toggleMusic(S.answers.music, el);
});
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('#paneBoard [data-sbtab]'); if (!b || !S?.video) return;
  const v = S.video, want = b.dataset.sbtab; if ((v.sbTab === 'cast' ? 'cast' : 'story') === want) return;
  v.sbTab = want; renderBoard(); document.querySelector(`#paneBoard [data-sbtab="${want}"]`)?.focus();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('#paneBoard [data-sbsec]'); if (!b || !S?.video) return;
  const v = S.video, k = b.dataset.sbsec;
  if (k === 'cast') v.sbCastOpen = v.sbCastOpen === false; else v.sbStoryOpen = v.sbStoryOpen === false;
  renderBoard(); document.querySelector(`#paneBoard [data-sbsec="${k}"]`)?.focus();
});
const showTab = (name) => {
  { const eff = name; pTabs.querySelectorAll('.p-tab').forEach(t => { const on = t.dataset.tab === eff; t.setAttribute('aria-selected', on); }); }
  paneBrief.hidden = name !== 'brief';
  // the player notice stays open until it is closed with its ×
  const sbOn = name === 'video' && S?.video?.view === 'board'; if (sbOn && S.video.playing) setPlaying(false);
  paneVideo.hidden = name !== 'video' || sbOn; sbPane().hidden = !sbOn; renderBoard(); vvPlaceActs();
  if (name !== 'video' && S?.video?.playing) setPlaying(false);
  pScroll.scrollTop = 0;
};
pTabs.addEventListener('click', (e) => {
  const t = e.target.closest('.p-tab'); if (t) {
    const k = t.dataset.tab, v = S?.video, was = pTabs.querySelector('.p-tab[aria-selected="true"]')?.dataset.tab;
    // switching tabs fades the new pane in, like switching between the storyboard and video views
    if (v && (k === 'video' || k === 'board')) { const want = k === 'board' ? 'board' : null, ch = (v.view || null) !== want; v.view = want; showTab('video'); if (ch) renderThumbs(); if (ch || was !== k) vvFade(want ? sbPane() : paneVideo); return; }
    showTab(k); if (was !== k) vvFade(k === 'brief' ? paneBrief : null); return; }
  const v = V(); if (!v) return;
  if (e.target.closest('[data-genvideo]')) { v.view = null; showTab('video'); generateVideo(); }   // the player shows the progress
  else if (e.target.closest('[data-download]') && v.finalReady) downloadVideo();
});
