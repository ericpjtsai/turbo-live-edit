/* The script panel (right of the player, or under it): Script and "Characters and audio" tabs, one row per scene.
   Also playback: one clock across all scenes; the scene under the playhead is shown and selected, and its row follows. */
// The words of a script as they are spoken: no pause marks, emphasis stars or quotes
const spokenOf = (s) => String(s || '').replace(/\[pause\s+[\d.]+s\]/gi, ' ').replace(/[*“”"]/g, '').replace(/\s+/g, ' ').trim();
// On-screen text under the script: one bullet per line
const ostHTML = (take) => {
  const li = (take?.onscreen || '').split(/\s*[\n|]\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');
  return li ? `<ul class="vs-ost" aria-label="On-screen text">${li}</ul>` : '';
};
const sideScript = () => { const l=$('#v10ScriptList'); return !!l && getComputedStyle(l).overflowY==='auto' && l.scrollHeight>l.clientHeight+1; };
const syncScriptRow = () => {
  const v=V(), list=$('#v10ScriptList'); if(!v||!list)return;
  const row=list.querySelector(`.v10-row[data-sc="${v.sel}"]`); if(!row)return;
  if (sideScript()) {
    const a=row.getBoundingClientRect(), b=list.getBoundingClientRect();
    if (a.top < b.top+8 || a.bottom > b.bottom-8) list.scrollTo({ top: list.scrollTop + (a.top-b.top) - Math.max(8,(b.height-a.height)/2), behavior:'smooth' });
    return;
  }
  const scroll=paneVideo.closest('.p-scroll'), sticky=paneVideo.querySelector('.v7-scenes');
  if(!scroll||!sticky)return;
  const a=row.getBoundingClientRect(), b=scroll.getBoundingClientRect(), h=sticky.getBoundingClientRect();
  const header=paneVideo.querySelector('.v10-script-head');
  const pinned=getComputedStyle(sticky).position==='sticky';
  const visibleTop=Math.max(b.top,pinned?h.bottom:b.top)+ (header?.getBoundingClientRect().height||0)+12, visibleBottom=b.bottom-12;
  if(visibleBottom<=visibleTop)return;
  if(a.top<visibleTop || a.bottom>visibleBottom) scroll.scrollTop += a.top-visibleTop;
};
const readingScroll=paneVideo.closest('.p-scroll');
const suspendReadingSync=()=>{const v=V();if(v&&!paneVideo.hidden)v.scriptSync=false;};
readingScroll?.addEventListener('wheel',suspendReadingSync,{passive:true});
readingScroll?.addEventListener('touchmove',suspendReadingSync,{passive:true});
readingScroll?.addEventListener('pointerdown',e=>{if(e.clientX>=readingScroll.getBoundingClientRect().right-16)suspendReadingSync();});
// The script row's edit button: the pencil from the Figma script component
const PENCIL = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2419 3.75808C19.5645 3.08064 18.4661 3.08064 17.7887 3.75808L16.0775 5.46927L18.5307 7.92251L20.2419 6.21132C20.9194 5.53388 20.9194 4.43552 20.2419 3.75808ZM17.4701 8.98317L15.0168 6.52994L3.94863 17.5981L3.42431 20.5757L6.40186 20.0514L17.4701 8.98317ZM16.728 2.69742C17.9913 1.43419 20.0394 1.43419 21.3026 2.69742C22.5658 3.96065 22.5658 6.00875 21.3026 7.27198L7.29524 21.2793C7.18637 21.3882 7.04662 21.4609 6.89498 21.4876L2.63008 22.2386C2.38915 22.2811 2.14266 22.2033 1.96968 22.0303C1.7967 21.8573 1.71895 21.6109 1.76137 21.3699L2.51238 17.105C2.53909 16.9534 2.61181 16.8136 2.72069 16.7048L16.728 2.69742Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const renderCard = () => {
  const v=V(), el=$('#vCard'); if(!v||!el)return;
  const old=$('#v10ScriptList'), top=old?.scrollTop||0, oldHead=el.querySelector(':scope > .v10-script-head'), oldHH=(() => { if (!oldHead || genBtn.parentNode !== oldHead) return oldHead?.outerHTML; const n = genBtn.nextSibling; genBtn.remove(); const h = oldHead.outerHTML; oldHead.insertBefore(genBtn, n); return h; })();   // the head is kept when only Generate video changed, so its tooltip doesn't flicker
  const tab=v.cardTab==='music'?'music':'script';
  el.innerHTML=`<div class="v10-script-head"><div class="v10-tabs" role="tablist" aria-label="Script, characters and audio"><button type="button" role="tab" class="v10-tab" data-cardtab="script" aria-selected="${tab==='script'}">Script</button><button type="button" role="tab" class="v10-tab" data-cardtab="music" aria-selected="${tab==='music'}">Characters and audio</button></div>${vidActsHTML(v)}</div><div class="v10-script-list" id="v10ScriptList" tabindex="0" aria-label="Video script" ${tab==='script'?'':'hidden'}></div><div class="v10-music" id="vMusic" role="tabpanel" aria-label="Characters and audio" ${tab==='music'?'':'hidden'}></div>`;
  { const nh = el.querySelector(':scope > .v10-script-head'); if (oldHead && nh && nh.outerHTML === oldHH) nh.replaceWith(oldHead); const hd = el.querySelector(':scope > .v10-script-head'); if (hd && genBtn.parentNode !== hd) hd.insertBefore(genBtn, hd.querySelector('.vs-exp')); }
  renderMusic();
  const list=$('#v10ScriptList');
  const suspend=()=>{v.scriptSync=false;};
  list.addEventListener('wheel',suspend,{passive:true});
  list.addEventListener('touchmove',suspend,{passive:true});
  list.addEventListener('keydown',e=>{if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(e.key))suspend();});
  list.addEventListener('pointerdown',e=>{if(e.clientX>=list.getBoundingClientRect().right-15)suspend();});
  const loadingAll=v.scenes.some(x=>x.state!=='idle');
  const scriptAge=performance.now()-(v._scriptAt||-1e9);
  const edited=vidEdited(v);
  if(initialLoad(v)) list.innerHTML=skelRows(); else list.innerHTML=v.scenes.map((sc,i)=>{
    const rowIn=scriptAge<700+i*60?` class="vs-in" style="animation-delay:${Math.round(i*60-scriptAge)}ms"`:'';
    const active=v.sel===i, busy=!!v.finalizing, target=isMarked(v,i), shown=sc.take;
    return `<div class="v10-row scard${active?' is-active':''}" data-sc="${i}" ${active?'aria-current="true"':''} style="margin:0;box-shadow:none"><div${rowIn}><div class="v10-meta"><button type="button" class="v10-time" data-v10seek="${i}" aria-label="Go to ${sceneName(i)}"><span class="v10-no sc-no">${i+1}</span>${sc.state==='first'?'':`<span class="v10-range">${fmtT(startOf(v,i))}</span>`}</button>${sc.state === 'gen' ? '<span class="v10-edtag v10-updtag"><span class="spin"></span>Updating…</span>' : target ? '<span class="v10-edtag v10-edittag">Editing in chat</span>' : edited.includes(i) ? '<span class="v10-edtag">Edited</span>' : ''}<div class="v10-actions">${loadingAll||busy?'':`<button type="button" class="v10-editic${target?' on':''}" data-editscene aria-label="Edit ${sceneName(i)}" title="${target?'Edit pending change':'Edit scene'}">${PENCIL}</button>`}</div></div><div class="v10-text" role="button" tabindex="0" data-v10seek="${i}" aria-label="Go to ${sceneName(i)}">${sc.state==='first'?`<span class="v10-skel" style="--ld:${ldPhase()}" aria-label="Writing the script"><i></i><i></i><i></i></span>`:`<p class="vs-say">${esc(spokenOf(shown.script))}</p>${ostHTML(shown)}`}</div></div></div>`;
  }).join('');
  list.scrollTop=top;
  const selAge = performance.now() - (v._selAt || -1e9);
  if (selAge < 400) {
    const on = list.querySelector('.v10-row.is-active'), off = list.querySelector(`.v10-row[data-sc="${v._selFrom}"]`);
    on?.classList.add('sel-in'); off?.classList.add('sel-out');
    [on, off].forEach(r => r && (r.style.animationDelay = `-${Math.round(selAge)}ms`));
  }
  const tabAge = performance.now() - (v._tabAt || -1e9);
  if (tabAge < 360) { const pane = tab === 'music' ? $('#vMusic') : list; pane.classList.add('tab-in'); pane.style.animationDelay = `-${Math.round(tabAge)}ms`; }
};

// CHARACTERS:START — data for the "Characters and music" tab. See docs/CHARACTERS.md.
// Fill it from the storyboard's "## Characters" list: window.TURBO_CHARACTERS = [{ id, name, role, voice, figure }]
// (or v.characters for one video). figure = URL of the character's full figure, background removed (transparent PNG/WebP);
// the card shows its head and shoulders. Until a figure is supplied the slot shows a placeholder silhouette.
const charsOf = (v) => {
  const given = v.characters || window.TURBO_CHARACTERS;
  if (Array.isArray(given) && given.length) return given.map(c => ({ id: c.id || '', name: c.name || 'Character', role: c.role || '', voice: c.voice || '', figure: c.figure || '' }));
  return [{ id: 'character_1', name: 'Presenter', role: 'Narrator, on screen', figure: '' }];   // the sample's presenter
};
const FIGURE_PLACEHOLDER = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="25" r="11" fill="currentColor"/><path d="M10 64c1-14 10-22 22-22s21 8 22 22z" fill="currentColor"/></svg>';
// CHARACTERS:END
const renderMusic = () => {
  const el = $('#vMusic'), v = V(); if (!el || !v) return;
  const key = S.answers.music, none = key === 'No music';
  const name = v.musicName || MUSIC_INFO[key]?.[0] || key || 'Formally Yours';
  const playing = audio?.name === (key || 'Upbeat corporate');
  const chars = charsOf(v);
  el.innerHTML = `<section class="cm-sec" aria-label="Characters"><div class="cm-list">${chars.map(c => `<div class="cm-card cm-char">
      <span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : FIGURE_PLACEHOLDER}</span>
      <span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc([c.role, c.voice && `Voice: ${c.voice}`].filter(Boolean).join(' · '))}</span></span>
      <button type="button" class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${PLAY_ICON}</button></div>`).join('')}</div></section>
    <section class="cm-sec" aria-label="Music"><div class="cm-list"><div class="cm-card cm-music">
      <span class="cm-txt"><span class="cm-name">${none ? 'No music' : esc(name)}</span></span>
      ${none ? '' : `<button type="button" class="cm-play${playing ? ' is-playing' : ''}" data-music aria-label="Listen to ${esc(name)}">${playing ? PAUSE_ICON : PLAY_ICON}</button>`}</div></div></section>`;
};

// ── Playback: one clock across all scenes; the scene under the playhead is shown and selected. The sample's sound is its source video's (abcAudio). ──
const paint = () => {
  const v = V(), vp = $('#vp'); if (!v || !vp) return;
  const total = totalOf(v), i = sceneAt(v, Math.min(v.t, total - .001)), sc = v.scenes[i], take = sc.take;
  if (i !== v.at) {
    v.at = i;
    vp.querySelectorAll('.vp-l').forEach(l => { const on = +l.dataset.l === i; l.classList.toggle('on', on); const vid = l.querySelector('video'); if (vid && !on) vid.pause(); });
    const l = vp.querySelector(`.vp-l[data-l="${i}"]`);
    if (l) { l.querySelector('.vp-ost').textContent = !sc.edits ? '' : (take.onscreen || '').split('\n')[0];   /* the player shows the heading line only */ l.querySelector('.vp-media').style.filter = filterOf(take.look); }
    const same = v.quiet === i && !v.restartNarration; v.restartNarration=false; v.quiet = null;
    if (v.playing) { if(sc.state==='idle') l?.querySelector('video')?.play().catch(() => {}); if (!same) syncAbcAudio(v, true); if (v.sel !== i) selectScene(i, { seek: false }); }
  }
  const m = vp.querySelector(`.vp-l[data-l="${i}"] .vp-media`);
  if(m?.tagName==='VIDEO'){if(Math.abs(m.currentTime-v.t)>.5)m.currentTime=v.t; if(v.playing&&m.paused)m.play().catch(()=>{});}
  vp.querySelectorAll('.vp-seg i').forEach((x) => { const k=+x.parentElement.dataset.seek, st = startOf(v, k), d = v.scenes[k].dur; x.style.width = `${Math.min(100, Math.max(0, (v.t - st) / d * 100))}%`; });
  vp.querySelector('.vp-time').textContent = `${fmtT(v.t)} / ${fmtT(total)}`;
  syncAbcAudio(v);
};
const tick = (ts) => {
  const v = V(); if (!v?.playing) { vRaf = 0; return; }
  const dt = vLast ? Math.min(.25, (ts - vLast) / 1000) : 0; vLast = ts;
  v.t += dt;
  if (v.t >= totalOf(v)) { v.t = totalOf(v); setPlaying(false); paint(); return; }
  paint(); vRaf = requestAnimationFrame(tick);
};
const setPlaying = (on) => {
  const v = V(); if (!v || v.finalizing) return;
  if (on && v.t >= totalOf(v) - .05) v.t = 0;
  if (on) stopAudio();   // a music preview stops when the video plays
  v.playing = on; vLast = 0; if (on) syncAbcAudio(v, true); else abcAudio.pause();
  const b = $('#vp [data-play]'); if (b) { b.innerHTML = on ? BIG_PAUSE : BIG_PLAY; b.setAttribute('aria-label', on ? 'Pause' : 'Play'); }
  if (on) { v.scriptSync=true; syncScriptRow(); v.at = -1; paint(); if (!vRaf) vRaf = requestAnimationFrame(tick); }
  else { cancelAnimationFrame(vRaf); vRaf = 0; $('#vp')?.querySelectorAll('video').forEach(x => x.pause()); }
};
const seekTo = (t) => { const v = V(); v.t = Math.max(0, Math.min(totalOf(v) - .01, t)); if(v.playing)syncAbcAudio(v, true); v.at = -1; paint(); };
// Scene row: glide the selected thumbnail to the centre (clamped at both ends, so the first scenes stay left-aligned).
// A hand-rolled tween re-reads #vThumbs every frame, so re-renders mid-scroll don't cut it short.
let railAnim = 0;
const centerThumb = (i) => {
  const rail0 = $('#vThumbs'); const th0 = rail0?.querySelector(`.vthumb[data-sc="${i}"]`); if (!th0) return;
  const max = rail0.scrollWidth - rail0.clientWidth;
  const a = th0.getBoundingClientRect(), b = rail0.getBoundingClientRect();
  const target = Math.max(0, Math.min(max, rail0.scrollLeft + (a.left - b.left) - (rail0.clientWidth - a.width) / 2));
  const from = rail0.scrollLeft, d = target - from; if (Math.abs(d) < 1) return;
  const id = ++railAnim, t0 = performance.now(), dur = Math.min(650, 320 + Math.abs(d) * 0.35);
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const step = (now) => {
    if (id !== railAnim) return; const rail = $('#vThumbs'); if (!rail) return;
    const k = Math.min(1, (now - t0) / dur);
    rail.style.scrollSnapType = 'none'; rail.scrollLeft = from + d * ease(k);
    if (k < 1) requestAnimationFrame(step); else rail.style.scrollSnapType = '';
  };
  requestAnimationFrame(step);
};
const selectScene = (i, { seek = true, still = false } = {}) => {   // still: keep the page and the scene row where they are
  const v = V(); if (!v || i < 0 || i >= v.scenes.length) return;
  if (v.sel !== i) { v._selFrom = v.sel; v._selAt = performance.now(); }
  v.sel = i;
  if (seek) { if(!still) v.scriptSync=true; seekTo(startOf(v, i)); }
  renderThumbs(); renderCard();
  const th = paneVideo.querySelector(`.vthumb[data-sc="${i}"]`);
  const rail = $('#vThumbs');
  if(th && rail) centerThumb(i);
  if (!still && (seek || v.scriptSync!==false)) syncScriptRow(); else if (still && sideScript()) syncScriptRow();
};
// Keyboard: once a scene (player, thumbnail or script row) is picked, ↑/↓ and ←/→ move to the previous/next scene
// (←/→ also work in browsers that don't focus a clicked thumbnail, such as Safari)
let sceneKeys = false;
document.addEventListener('pointerdown', (e) => { sceneKeys = !!e.target.closest?.('#paneVideo #vp, #paneVideo .vthumbs, #paneVideo #v10ScriptList'); }, true);
document.addEventListener('focusin', (e) => { if (e.target.closest?.('#paneVideo #vp, #paneVideo .vthumbs, #paneVideo #v10ScriptList')) sceneKeys = true; });
document.addEventListener('keydown', (e) => {
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !sceneKeys) return;
  const v = V(), el = e.target; if (!v || paneVideo.hidden || v.finalizing) return;
  if (el.closest?.('input, textarea, select, [contenteditable="true"], [role="menu"]')) return;
  const i = Math.max(0, Math.min(v.scenes.length - 1, v.sel + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1)));
  e.preventDefault(); if (i === v.sel) return;
  setPlaying(false); selectScene(i); renderPlayer();
});
