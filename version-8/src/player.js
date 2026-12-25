/* The player: a layer per scene, the loading cover, controls, and playback on one clock (the soundtrack follows it) */
const soundtrack = new Audio(ABC_SOURCE); soundtrack.preload = 'metadata';
const syncSoundtrack = (v, force) => {
  if (!v?.playing || v.muted || loading(v.scenes[atNow(v)])) { soundtrack.pause(); return; }
  if (force || Math.abs(soundtrack.currentTime - v.t) > 0.65) soundtrack.currentTime = v.t;
  soundtrack.volume = v.vol; if (soundtrack.paused) soundtrack.play().catch(() => {});
};
const REVEAL_MS = 1800;
// Every scene state change goes through here, so a scene that finishes can fade its picture in
const setState = (sc, state) => {
  if (state === 'idle' && sc.state !== 'idle') { sc._rvFrom = sc.state === 'layout' ? 'lay' : sc.state === 'gen' ? 'gen' : 'load'; sc._rv = performance.now(); }
  sc.state = state;
};
const revealOf = (sc) => sc.state === 'idle' && performance.now() - (sc._rv || -1e9) < REVEAL_MS ? sc._rvFrom : '';
// The loader while a picture is made; at the layout stage (or fading in from it) the raw picture shows under it
const loaderOf = (sc, rv, on) => on || rv === 'load' || rv === 'lay' ? `<span class="loader">${sc.state === 'layout' || rv === 'lay' ? `<img class="raw" src="${sc.art.img}" alt="">` : ''}</span>` : '';
const sparkle = (msg) => `<div class="aurora-content">${icon('sparkle')}<span>${esc(msg)}</span></div>`;

const layerHTML = (v, sc, i) => {
  const early = building(sc) || sc.state === 'gen', rv = revealOf(sc), look = verOf(sc).look;
  const loader = loaderOf(sc, rv, early);
  const cls = `vp-media${rv === 'load' ? ' reveal soft' : rv === 'lay' ? ' reveal lay' : ''}" style="filter:${filterOf(look)}`;
  const media = early ? '' : v.finalReady || sc.assetReady
    ? `<video class="${cls}" src="${ABC_SOURCE}" poster="${sc.art.img}" muted playsinline preload="metadata"></video>`
    : `<img class="${cls}" src="${sc.art.img}" alt="">`;
  return `<div class="vp-l ${sc.state}${i === v.at ? ' on' : ''}">${loader}${media}<div class="vp-tint" style="background:${tintOf(look)}"></div>`
    + (sc.state === 'gen' ? `<div class="vp-updcover" role="status">${sparkle(`Updating scene ${i + 1}`)}</div>` : '') + '</div>';
};
// The aurora cover while the preview is made or the video generates, then a 500ms fade
const coverHTML = (v) => {
  const on = v.finalizing || v.scenes.some(building);
  if (on) { v._cover = v.finalizing ? v.finalPhase || 'Generating your video' : 'Preparing preview'; v._coverOut = 0; }
  else if (v._cover && !v._coverOut) { v._coverOut = performance.now(); setTimeout(() => alive(v) && renderPlayer(), 520); }
  else if (v._cover && performance.now() - v._coverOut > 500) v._cover = null;
  if (!v._cover) return '';
  return `<div class="vp-cover${on ? '' : ' out'}" role="status" aria-live="polite"><div class="aurora-glow warm"></div><div class="aurora-glow cool"></div><div class="aurora-glow soft"></div>${sparkle(v._cover)}</div>`;
};
const playerHTML = (v) => {
  v.at = atNow(v);
  const ready = !v.finalizing, ui = ready && !v.scenes.some(building), vol = v.muted ? 0 : Math.round(v.vol * 100);
  return `<div class="vp-stage">${v.scenes.map((sc, i) => layerHTML(v, sc, i)).join('')}</div>`
    + (ui ? `<button class="vp-editbtn" data-vpedit aria-label="Edit the scene on screen">${icon('pencil')}<span>Edit scene</span></button>` : '')
    + `<div class="vp-ui${ui ? ' ui-in' : ' ui-off'}"${ui ? '' : ' aria-hidden="true" inert'}><div class="vp-segs">`
    + v.scenes.map((sc, i) => `<button class="vp-seg${sc.state === 'gen' ? ' gen' : ''}" data-seek="${i}" aria-label="Play from ${sceneName(i)}"${ready ? '' : ' disabled'}><i style="width:${progress(v, i)}%"></i></button>`).join('')
    + `</div><div class="vp-bar"><button class="vp-btn" data-play aria-label="${v.playing ? 'Pause' : 'Play'}"${ready ? '' : ' disabled'}>${icon(v.playing ? 'bigPause' : 'bigPlay')}</button><span class="vp-sp"></span>`
    + `<button class="vp-btn sm" data-mute aria-label="${v.muted ? 'Turn narration on' : 'Mute narration'}" title="Audio">${icon(v.muted ? 'volOff' : 'volOn')}</button>`
    + `<input type="range" class="vp-vol" min="0" max="100" value="${vol}" style="--vv:${vol}%" aria-label="Audio volume">`
    + `<button class="vp-btn sm" data-full aria-label="Full screen" title="Full screen">${icon('full')}</button></div></div>${coverHTML(v)}`;
};
// The lip-sync note for the scene on screen, before the first video; folds to its icon
const noteHTML = (v) => {
  const sc = v.scenes[v.at]; if (!sc || building(sc) || sc.state === 'gen' || v.finalizing || !lipNote(v, v.at)) return '';
  const t = 'Lip-sync will be added after generating video.';
  return `<span class="note-pill${v.noticeOff ? ' off' : ''}" role="note"><button class="ni" data-opennotice aria-label="${t}" tabindex="${v.noticeOff ? 0 : -1}">${icon('info')}</button>`
    + `<span class="nt">${t}</span><button class="nx" data-closenotice aria-label="Collapse" tabindex="${v.noticeOff ? -1 : 0}">${icon('close')}</button></span>`;
};
const progress = (v, i) => Math.min(100, Math.max(0, (v.t - startOf(v, i)) / v.scenes[i].dur * 100));
const renderPlayer = () => {
  const v = V(), vp = $('#vp'); if (!v || !vp) return;
  morph(vp, playerHTML(v));
  vp.classList.toggle('prep', v.finalizing || v.scenes.some(building));
  morph($('#vpNote'), noteHTML(v));
  syncMedia(v);
};

// ── Playback ──
let vRaf = 0, vLast = 0;
const syncMedia = (v) => {   // the scene on screen plays its video at the clock; the others pause
  $('#vp').querySelectorAll('.vp-l').forEach((l, i) => {
    const m = l.querySelector('video'); if (!m) return;
    if (i !== v.at) { m.pause(); return; }
    if (Math.abs(m.currentTime - v.t) > 0.5) m.currentTime = v.t;
    if (v.playing && m.paused) m.play().catch(() => {});
  });
  syncSoundtrack(v);
};
const paint = () => {   // every frame while playing, and after a seek
  const v = V(); if (!v || !$('#vp')) return;
  const i = atNow(v);
  if (i !== v.at) {
    if (v.playing) syncSoundtrack(v, true);
    if (v.playing && v.sel !== i) selectScene(i, { seek: false }); else renderPlayer();
  }
  $('#vp').querySelectorAll('.vp-seg i').forEach((x, k) => { x.style.width = `${progress(v, k)}%`; });
  syncMedia(v);
};
const tick = (ts) => {
  const v = V(); if (!v?.playing) { vRaf = 0; return; }
  v.t += vLast ? Math.min(0.25, (ts - vLast) / 1000) : 0; vLast = ts;
  if (v.t >= totalOf(v)) { v.t = totalOf(v); setPlaying(false); return; }
  paint(); vRaf = requestAnimationFrame(tick);
};
const setPlaying = (on) => {
  const v = V(); if (!v || v.finalizing || (!on && !v.playing)) return;
  if (on && v.t >= totalOf(v) - 0.05) v.t = 0;
  if (on) stopAudio();   // a music or voice preview stops when the video plays
  v.playing = on; vLast = 0; cancelAnimationFrame(vRaf); vRaf = 0;
  if (on) { v.scriptSync = true; syncScriptRow(); vRaf = requestAnimationFrame(tick); }
  renderPlayer(); syncSoundtrack(v, true);
};
const seekTo = (t) => { const v = V(); v.t = Math.max(0, Math.min(totalOf(v) - 0.01, t)); syncSoundtrack(v, true); paint(); };
const stopVideo = () => { const v = V(); if (v) v.playing = false; cancelAnimationFrame(vRaf); vRaf = 0; soundtrack.pause(); document.querySelectorAll('#vp video').forEach((x) => x.pause()); };

// ── Player controls ──
const paneVideo = $('#paneVideo');
paneVideo.addEventListener('click', async (e) => {
  const v = V(), t = e.target; if (!v || !t.closest('#vp, #vpNote')) return;
  if (t.closest('#vpNote')) {   // fold the note to its icon; the icon opens it again
    const nx = t.closest('[data-closenotice]');
    if (nx || (t.closest('[data-opennotice]') && v.noticeOff)) { v.noticeOff = !!nx; renderPlayer(); $(`#vpNote ${nx ? '.ni' : '.nx'}`)?.focus(); }
    return;
  }
  if (stills(v) && !t.closest('.vp-bar, .vp-editbtn, .vp-segs, .vp-cover')) return;   // still frames: a click on the picture does nothing
  const seg = t.closest('[data-seek]');
  if (seg) { const top = pScroll.scrollTop, i = +seg.dataset.seek; seekTo(startOf(v, i)); selectScene(i, { seek: false, still: true }); pScroll.scrollTop = top; return; }
  if (t.closest('[data-vpedit]')) { const i = atNow(v); setPlaying(false); selectScene(i, { still: true }); openSceneEdit(i); return; }
  if (t.closest('[data-play]')) return setPlaying(!v.playing);
  if (t.closest('[data-mute]')) { v.muted = !v.muted; if (!v.muted && !v.vol) v.vol = 0.8; renderPlayer(); syncSoundtrack(v, true); return; }
  if (t.closest('[data-full]')) { try { await (document.fullscreenElement ? document.exitFullscreen() : $('#vp').requestFullscreen()); } catch (x) { toast('Full screen isn’t available here'); } return; }
  if (t.closest('.vp-stage') && !$('#vp').classList.contains('prep')) setPlaying(!v.playing);
});
paneVideo.addEventListener('input', (e) => { const v = V(); if (v && e.target.matches('.vp-vol')) { v.vol = +e.target.value / 100; v.muted = !v.vol; renderPlayer(); } });
paneVideo.addEventListener('change', (e) => { if (e.target.matches('.vp-vol')) syncSoundtrack(V(), true); });
