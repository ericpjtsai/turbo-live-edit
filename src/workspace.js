const paneBrief = $('#paneBrief'), pTabs = $('#pTabs'), pScroll = $('#pScroll');

const section = (title, body) => `<div class="sec"><div class="sec-h"><span class="t">${title}</span></div>${body}</div>`;
const row = (label, val) => `<div class="row"><span class="lbl">${label}</span><div class="val">${val}</div></div>`;

// Static storyboard: read-only, laid out like the project brief. It shows each scene's current take.
const sbPane = () => { let el = document.getElementById('paneBoard'); if (!el) { el = document.createElement('div'); el.className = 'p-pane'; el.id = 'paneBoard'; el.setAttribute('role', 'tabpanel'); el.hidden = true; paneBrief.after(el); } return el; };
const renderBoard = () => {
  const v = S?.video, el = sbPane(); if (!v || el.hidden) return;
  const chars = charsOf(v);
  const key = S.answers?.music, none = key === 'No music', mname = v.musicName || MUSIC_INFO[key]?.[0] || key || 'Formally Yours';
  const charCards = chars.map(c => `<div class="cm-card cm-char"><span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : FIGURE_PLACEHOLDER}</span><span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc(c.role)}</span></span><button type="button" class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${PLAY_ICON}</button></div>`).join('');
  const music = `<div class="cm-card cm-music"><span class="cm-txt"><span class="cm-name">${none ? 'No music' : esc(mname)}</span></span>${none ? '' : `<button type="button" class="cm-play" data-music aria-label="Listen to ${esc(mname)}">${PLAY_ICON}</button>`}</div>`;
  const scenes = v.scenes.map((sc, i) => {
    const take = sc.take, src = sc.art?.img || '';
    const on = (take.onscreen || '').split(/\s*[\n|]\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');   // one bullet per line
    const busyS = ['first','audio'].includes(sc.state);
    return `<div class="sec sb-scene"><span class="sb-pic">${src ? `<img class="sb-img" src="${src}" alt="Scene ${i + 1}" loading="lazy" style="filter:${filterOf(take.look)};transform:${take.look?.flip ? 'scaleX(-1)' : 'none'}">` : '<span class="sb-img" aria-hidden="true"></span>'}<span class="sb-tag sb-tag-no sc-no on-media">${i + 1}</span>${busyS ? '' : `<span class="sb-tag sb-tag-dur">${two(Math.floor(Math.max(0, Math.round(sc.dur || 0)) / 60))}:${two(Math.max(0, Math.round(sc.dur || 0)) % 60)}</span>`}</span>`
      + `<div class="sb-body"><div class="sb-grp"><div class="sb-lbl">Script</div>`
      + `<p class="sb-v">${esc(spokenOf(take.script || ''))}</p>`
      + `</div>` + (on ? `<div class="sb-grp"><div class="sb-lbl">On-screen text</div><ul class="sb-v sb-ost-list">${on}</ul></div>` : '') + `</div></div>`;
  }).join('');
  // Export: Export to Vyond Studio once the video on screen is generated; Export storyboard any time
  const why = vidReady(v) ? '' : v.finalizing ? 'The video is still generating' : 'Generate the video first';
  const sbExp = `<div class="p-tabact sb-act"><div class="vv-dl"><button type="button" class="vv-act" data-sbdlbtn aria-haspopup="menu" aria-expanded="${!!v.sbDlOpen}" aria-label="Export storyboard" data-tip="Export storyboard">${VV_EXP}</button>`
    + `<div class="vv-dlmenu" role="menu" aria-label="Export" ${v.sbDlOpen ? '' : 'hidden'}>`
    + `<button type="button" role="menuitem" data-vvexpnow ${why ? `aria-disabled="true" title="${why}"` : ''}>${VV_EXP}<span>Export to Vyond Studio (Beta)</span></button>`
    + `<button type="button" role="menuitem" data-vvscript>${VV_GRID}<span>Export storyboard</span></button></div></div></div>`;
  const sbHead = (t) => `<div class="sec-h"><span class="t">${t}</span></div>`;
  const html = `<div class="sb-top">${sbExp}</div>`
    + `<div class="sec sb-card sb-cast">${sbHead('Characters and audio')}<div class="sb-rows"><div class="sb-r"><span class="sb-k">Characters</span><div class="sb-v sb-chars">${charCards}</div></div><div class="sb-r"><span class="sb-k">Music</span><div class="sb-v">${music}</div></div></div></div>`
    + `<div class="sec sb-card sb-story">${sbHead('Storyboard')}<div class="sb-list">${scenes}</div></div>`;
  if (el._html !== html) { el.innerHTML = html; el._html = html; }
};
document.addEventListener('click', (e) => {
  const sw = e.target.closest?.('[data-sbtoggle]'); if (sw && S?.video) { const v = S.video, want = sw.dataset.sbview === 'board' ? 'board' : null; if ((v.view || null) === want) return; v.view = want; showTab('video'); renderThumbs(); fadeIn(v.view === 'board' ? sbPane() : paneVideo); document.querySelector('.vv-seg-b.on')?.focus(); return; }
  const el = e.target.closest?.('#paneBoard [data-charvoice],#paneBoard [data-music],#paneBrief [data-charvoice],#paneBrief [data-music]'); if (!el) return;
  setPlaying(false);
  if (el.matches('[data-charvoice]')) toggleVoice(el.dataset.charvoice, el.dataset.role.split(',')[0], el); else toggleMusic(S.answers.music, el);
});
// The storyboard's Export menu
document.addEventListener('click', (e) => {
  const v = V(), t = e.target; if (!v) return;
  if (t.closest?.('[data-sbdlbtn]')) { v.sbDlOpen = !v.sbDlOpen; renderBoard(); if (v.sbDlOpen) document.querySelector('#paneBoard .vv-dlmenu [role="menuitem"]')?.focus(); return; }
  if (!v.sbDlOpen) return;
  v.sbDlOpen = false; renderBoard();   // any other click closes it
  const off = t.closest?.('.vv-dlmenu [aria-disabled="true"]'); if (off) { toast(off.title); return; }   // the menu was just redrawn, so t is no longer in #paneBoard
  if (t.closest?.('[data-vvexpnow]')) { exportVideo(); return; }
  if (t.closest?.('[data-vvscript]')) {   // plain-text script of the storyboard (stand-in for the real export)
    const txt = v.scenes.map((sc, i) => { const r = sc.take; return `Scene ${i + 1} — ${sc.title} (${sc.dur}s)\nScript: ${r.script}\nOn-screen:\n${String(r.onscreen || '').split('\n').map(x => `• ${x}`).join('\n')}`; }).join('\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'storyboard.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
});
document.addEventListener('keydown', (e) => { const v = V(); if (e.key === 'Escape' && v?.sbDlOpen) { v.sbDlOpen = false; renderBoard(); document.querySelector('[data-sbdlbtn]')?.focus(); } }, true);
const showTab = (name) => {
  pTabs.querySelectorAll('.p-tab').forEach(t => t.setAttribute('aria-selected', t.dataset.tab === name));
  paneBrief.hidden = name !== 'brief';
  const sbOn = name === 'video' && S?.video?.view === 'board'; if (sbOn && S.video.playing) setPlaying(false);
  paneVideo.hidden = name !== 'video' || sbOn; sbPane().hidden = !sbOn; renderBoard();
  if (name !== 'video' && S?.video?.playing) setPlaying(false);
  pScroll.scrollTop = 0;
};
pTabs.addEventListener('click', (e) => {
  const t = e.target.closest('.p-tab'); if (!t) return;
  const k = t.dataset.tab, v = S?.video;
  if (v && k === 'video') { const ch = v.view != null; v.view = null; showTab('video'); if (ch) { renderThumbs(); fadeIn(paneVideo); } return; }
  showTab(k);
});
