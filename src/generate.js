// ── Steps: confirm → storyboard → generate ──
const addVideoTab = () => {
  if (!pTabs.querySelector('[data-tab="video"]')) pTabs.insertAdjacentHTML('beforeend', '<button type="button" class="p-tab" role="tab" aria-selected="false" data-tab="video"><span class="p-tab-l">Preview<span class="p-draft">Previewing clips</span></span></button>');
};
const beginPreview = async (v) => {
  v.status='preview'; v.finalReady=false; S.mode='video'; v.scenes.forEach(sc=>sc.state='first');
  renderVideo(); showTab('video'); seekTo(0);
  const row=workRow('Building your preview…');row.set('Writing the script…');
  // Same order as the backend: 1 storyboard JSON + script (skeleton UI meanwhile) → 2 TTS with word timestamps and the image/video/avatar
  // per scene (then its time, duration and picture show) → 3 Remotion layout code per scene (then the composed scene shows)
  const update=(sc,state)=>{if(!alive(v))return;sc.state=state;if(state==='layout'){sc._layAt=performance.now();if(v.at===v.scenes.indexOf(sc))v.restartNarration=true;}renderThumbs();renderPlayer();renderCard(true);};
  await wait(2200);if(!alive(v))return;row.set('Adding narration and visuals…');
  v._scriptAt=performance.now();v.scenes.forEach(sc=>{sc.state='audio';});renderThumbs();renderPlayer();renderCard(true);
  await Promise.all(v.scenes.map(async(sc,i)=>{await wait(1600+i*320);if(!alive(v))return;update(sc,'layout');await wait(1500+i*260);if(!alive(v))return;update(sc,'idle');}));
  if(!alive(v))return;row.done('Preview ready');pBot(`<p>Your preview is ready. Each scene starts as a still frame. Edit any scene, then generate the video when you’re happy with it.</p>${pResult({ img: pThumb(v), title: 'Preview', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-tabgo="video"' })}`);
};

const generateVideo = async () => {
  if (V()?.pending?.length) { toast('Send your edits first, so they are in the video'); return; }   // queued edits would be left out
  const v=V();if(!v||v.finalizing||v.scenes.some(s=>s.state!=='idle')){if(v)pBot('<p>Some scenes are still preparing. Render is available when all scenes are ready.</p>');return;}
  pUser('Generate video');stopVideo();v.finalizing=true;{ const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = true; }v.finalReady=false;v.solo=null;setEditing(null);v.finalPhase='Generating avatar lip-sync…';renderVideo();const row=workRow('Generating your video…');row.set('Generating avatar lip-sync…');await wait(1800);if(!alive(v))return;v.scenes.forEach(sc=>{if(['avatar','mixed'].includes(sc.kind))sc.lipReady=true;});v.finalPhase='Generating remaining scenes…';row.set(v.finalPhase);renderPlayer();await wait(1400);if(!alive(v))return;v.scenes.forEach(sc=>{sc.assetReady=true;});v.finalPhase='Rendering final video…';row.set(v.finalPhase);renderPlayer();await wait(1500);if(!alive(v))return;
  v.finalizing=false;v.finalReady=true;v.genSig=genSig(v);const vRec=vvRecord(v);v.status='ready';v.legacy=false;S.mode='video';renderVideo();row.note('Simulated: the original presenter motion and footage are shown; no new lip-sync or MP4 was generated.');row.done('Video ready');pBot(`<p>Your video is ready. Download it or export it to Vyond Studio from the Export menu. To change it, describe your edit here, then regenerate the video.</p>${pResult({ img: pThumb(v), title: 'Preview', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-goto="video"' })}`);
};

const EXPORT_MS = 8000, DOWNLOAD_MS = 1500;
const downloadVideo = async () => {
  const v = V(), row = workRow('Preparing the download…');
  await wait(DOWNLOAD_MS); if (!alive(v)) return;
  if(v.demo){const a=document.createElement('a');a.href=ABC_SOURCE;a.download='ABC Company source.mp4';a.click();row.done('Source video downloaded');}else row.done('Video downloaded (MP4)');
};
const exportVideo = async () => {
  const v = V(); if(v.demo){pBot('<p>Export to Studio is simulated in this prototype.</p>');return;} if (v.exporting || v.legacy) return;
  v.exporting = true; renderPlayer();
  const row = workRow('Exporting to Vyond Studio…');
  await wait(EXPORT_MS); if (!alive(v)) return;
  v.exporting = false; renderPlayer();
  row.done('Exported to Vyond Studio');
  pBot('<p>Your video is in Vyond Studio now, ready to open and edit there.</p>');
};
const offerRegenerate = () => {
  const m = pBot(`<p>This video was made before Export to Vyond Studio was available. Generate it again to export it. Your scenes and edits stay the same.</p>
    <div class="p-cta"><span>It takes about a minute.</span><button type="button" class="btn-sm" data-again>Generate again</button></div>`);
  m.querySelector('[data-again]').addEventListener('click', (e) => { e.currentTarget.disabled = true; generateVideo(); });
};

// ── Pane events ──
// A thumbnail's edit button opens the chat's edit state only when the press lands on it while it is showing. Touch screens
// would otherwise start an edit from a tap beside it (they snap taps to a nearby button) or on it while it is hidden.
let pressOnEdit = false;
paneVideo.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.vthumb')?.querySelector('[data-editthumb]'), r = b?.getBoundingClientRect();
  pressOnEdit = !!r && +getComputedStyle(b).opacity > .5 && Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= r.width / 2;   // inside the round button
}, true);
paneVideo.addEventListener('click', async (e) => {
  const v = V(); if (!v) return;
  const t = e.target;
  const rowHit=t.closest('#vCard .v10-row');if(rowHit&&!t.closest('[data-v10seek]')&&!t.closest('button,a,input,textarea,select,[contenteditable]')){setPlaying(false);v.solo=null;v.scriptSync=true;selectScene(+rowHit.dataset.sc);renderPlayer();return;}
  const scriptSeek=t.closest('[data-v10seek]');if(scriptSeek){setPlaying(false);v.solo=null;v.scriptSync=true;selectScene(+scriptSeek.dataset.v10seek);renderPlayer();return;}
  if(t.closest('[data-prev]')){selectScene(Math.max(0,v.sel-1));return;} if(t.closest('[data-next]')){selectScene(Math.min(v.scenes.length-1,v.sel+1));return;}
  if(t.closest('[data-exitsolo]')){setPlaying(false);v.solo=null;renderPlayer();return;}
  const solo=t.closest('[data-solo]');if(solo){setPlaying(false);selectScene(+solo.dataset.solo);v.solo=+solo.dataset.solo;renderPlayer();setPlaying(true);return;}
  if (t.closest('[data-genvideo]')) { generateVideo(); return; }
  const sel=t.closest('[data-v2select]');if(sel){selectScene(+sel.dataset.v2select);return;}
  const ed=t.closest('[data-v2edit]');if(ed){setEditing(+ed.dataset.v2edit,true);return;}
  if(t.closest('[data-boardexport]')){if(v.menu){v.menu=false;renderPlayer();}/* placeholder: plain-text storyboard; swap for the real export */const txt=v.scenes.map((sc,i)=>`${sceneName(i)} — ${sc.title} (${sc.dur}s)\n${verOf(sc).script}\nScene heading: ${verOf(sc).onscreen}\nImage prompt: ${verOf(sc).imagePrompt}`).join('\n\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain'}));a.download='storyboard.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;}
  // detail 0: pressed by a screen reader or the keyboard, which never sends a stray tap
  // Edit on the big video: edits the scene on screen, like the thumbnail's edit button
  if (t.closest('[data-vpedit]')) { e.preventDefault(); const i = sceneAt(v, Math.min(v.t, totalOf(v) - .001)); setPlaying(false); v.solo = null; selectScene(i, { still: true }); renderPlayer(); openEditPop(i, $('#vp [data-vpedit]')); return; }
  const eb = (pressOnEdit || e.detail === 0) && t.closest('[data-editthumb]'); pressOnEdit = false; if (eb) { e.preventDefault(); setPlaying(false); v.solo=null; selectScene(+eb.dataset.editthumb,{still:true}); renderPlayer(); const a=$(`#vThumbs [data-editthumb="${eb.dataset.editthumb}"]`)||eb; openEditPop(+eb.dataset.editthumb, a); return; }
  const th = t.closest('.vthumb'); if (th) { setPlaying(false);v.solo=null;selectScene(+th.dataset.sc,{still:true});renderPlayer(); return; }
  const seg = t.closest('[data-seek]'); if (seg) { const st = pScroll?.scrollTop; seekTo(startOf(v, +seg.dataset.seek)); selectScene(+seg.dataset.seek, { seek: false, still: true }); if (pScroll && st != null) pScroll.scrollTop = st; return; }
  if (t.closest('[data-play]')) { setPlaying(!v.playing); return; }
  if (t.closest('[data-mute]')) { v.muted = !v.muted; if (!v.muted && v.vol === 0) v.vol = .8; if (v.muted) stopSpeech(); else if (v.playing) narrate(v.at); renderPlayer(); return; }
  if (t.closest('[data-mix]')) { v.mixOpen=!v.mixOpen; const panel=$('#vp .vp-mix-panel');panel.hidden=!v.mixOpen; t.closest('[data-mix]').setAttribute('aria-expanded',v.mixOpen); return; }
  if (t.closest('[data-musicmute]')) { v.musicMuted=!v.musicMuted; musicGain(); renderPlayer(); $('#vp [data-musicmute]')?.focus(); return; }
  if (t.closest('[data-full]')) { const vp = $('#vp'); try { await (document.fullscreenElement ? document.exitFullscreen() : vp.requestFullscreen()); } catch (x) { toast('Full screen isn’t available here'); } return; }
  if (t.closest('[data-more]')) { v.menu = !v.menu; renderPlayer(); (v.menu ? $('#vp .vp-menu > button') : $('#vp [data-more]'))?.focus(); return; }
  if (t.closest('[data-cap]')) { v.captions = !v.captions; renderPlayer(); return; }
  if (t.closest('[data-speed]')) { v.speed = v.speed === 1 ? 1.5 : v.speed === 1.5 ? 2 : 1; if(v.playing){syncVideoMusic();narrate(v.at);} renderPlayer(); return; }
  if (t.closest('[data-download]')) { if(!v.finalReady)return; v.menu = false; renderPlayer(); downloadVideo(); return; }
  const ex = t.closest('[data-export]'); if (ex) {
    if (ex.getAttribute('aria-disabled') !== 'true') { v.menu = false; renderPlayer(); exportVideo(); }
    else if (v.finalReady && v.legacy && !v.exporting) { v.menu = false; renderPlayer(); offerRegenerate(); }
    return;
  }
  if (t.closest('[data-closenotice]') || t.closest('[data-opennotice]')) { const off = !!t.closest('[data-closenotice]'); if (!off && !v.noticeOff) return; v.noticeOff = off;
    document.querySelectorAll('#vp .v5-asset-notice').forEach(n => { n.classList.toggle('off', off); n.querySelector('.ni').tabIndex = off ? 0 : -1; n.querySelector('.nx').tabIndex = off ? -1 : 0; });
    return; }
  if (t.closest('.vp-stage') && !v.finalizing && !$('#vp').classList.contains('prep')) { setPlaying(!v.playing); return; }
  const ct = t.closest('[data-cardtab]'); if (ct) { if (v.cardTab !== ct.dataset.cardtab && !(v.cardTab == null && ct.dataset.cardtab === 'script')) v._tabAt = performance.now(); v.cardTab = ct.dataset.cardtab; if (v.cardTab !== 'music') stopAudio(); renderCard(true); $(`#vCard [data-cardtab="${v.cardTab}"]`)?.focus(); return; }
  if (t.closest('[data-musicedit]')) { stopAudio(); pInput.value = 'Change the background music to '; pRefresh?.(); pInput.focus(); pInput.setSelectionRange(pInput.value.length, pInput.value.length); return; }
  const cv = t.closest('[data-charvoice]'); if (cv) { setPlaying(false); toggleVoice(cv.dataset.charvoice, cv.dataset.role.split(',')[0], cv); return; }
  if (t.closest('[data-music]')) { setPlaying(false); toggleMusic(S.answers.music, t.closest('[data-music]')); return; }
  const card = t.closest('.scard'); if (!card) { if (v.menu && !t.closest('.vp-menu')) { v.menu = false; renderPlayer(); } return; }
  const i = +card.dataset.sc, sc = v.scenes[i];
  if (t.closest('[data-toggle]')) { v.open = !v.open; renderCard(true); return; }
  if (t.closest('[data-editscene]')) { setPlaying(false); v.solo = null; v.scriptSync = true; selectScene(i, { still: true }); renderPlayer(); openEditPop(i, t.closest('[data-editscene]')); return; }
  if (t.closest('[data-genscene]')) { const d = !!sc.draft; pUser(d ? `Generate ${sceneName(i)} with my edits` : `New take of ${sceneName(i)}`); regen(i, { take: !d, fromDraft: d }); return; }
  if (t.closest('[data-discard]')) { sc.draft = null; sc.hist = []; v.sugg = null; renderThumbs(); renderCard(true); return; }
  if (t.closest('[data-inline]')) { v.inline = t.closest('[data-inline]').dataset.inline; if (v.inline === 'onscreen') v.open = true; renderCard(true); return; }
  if (t.closest('[data-cancel]')) { v.inline = null; renderCard(true); return; }
  if (t.closest('[data-save]')) {
    const key = v.inline, val = card.querySelector('[data-ta]').value.trim(); v.inline = null;
    if (val !== (shownOf(sc)[key] ?? '')) applyChange(i, { [key]: val }); else renderCard(true);
    return;
  }
  if (t.closest('[data-copy]')) {
    const btn = t.closest('[data-copy]'), txt = verOf(sc).imagePrompt;
    try { await navigator.clipboard.writeText(txt); btn.querySelector('.tip').textContent = 'Copied'; } catch (x) { btn.querySelector('.tip').textContent = 'Copy isn’t available here'; }
    setTimeout(() => { if (btn.isConnected) btn.querySelector('.tip').textContent = 'Copy'; }, 1600); return;
  }
  const ver = t.closest('[data-ver]'); if (ver) { sc.cur = +ver.dataset.ver; renderThumbs(); renderPlayer(); renderCard(true); }
});
paneVideo.addEventListener('input', (e) => { const v = V(); if(v && e.target.matches('[data-musicvol]')) {v.musicVol=+e.target.value/100;musicGain();$('#vp [data-musicpct]').textContent=e.target.value+'%';} if (v && e.target.matches('.vp-vol')) { e.target.style.setProperty('--vv', e.target.value + '%'); v.vol = +e.target.value / 100; v.muted = v.vol === 0; const b = $('#vp [data-mute]'); if (b) b.innerHTML = v.muted ? VOL_OFF : VOL_ON; } });
paneVideo.addEventListener('change', (e) => { const v = V(); if (v?.playing && e.target.matches('.vp-vol')) narrate(v.at); });
paneVideo.addEventListener('keydown', (e) => {
  if(e.target.matches('.v10-text')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click();return;}
  const v = V(); if (v && e.target.matches('[data-v2select]') && ['Enter',' '].includes(e.key)) { e.preventDefault(); selectScene(+e.target.dataset.v2select); return; } if (!v || typing(e.target)) {
    if (v && e.target.matches?.('[data-ta]') && e.key === 'Escape') { v.inline = null; renderCard(true); }
    if (v && e.target.matches?.('[data-ta]') && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) paneVideo.querySelector('[data-save]')?.click();
    return;
  }
  if (e.key === ' ' && !e.target.closest('button') || e.key === 'k') { e.preventDefault(); setPlaying(!v.playing); }
  else if (e.key === 'ArrowRight' && e.target.closest('.vthumbs, .vp')) { e.preventDefault(); selectScene(Math.min(v.scenes.length - 1, v.sel + 1)); paneVideo.querySelector('.vthumb.sel')?.focus({preventScroll:true}); }
  else if (e.key === 'ArrowLeft' && e.target.closest('.vthumbs, .vp')) { e.preventDefault(); selectScene(Math.max(0, v.sel - 1)); paneVideo.querySelector('.vthumb.sel')?.focus({preventScroll:true}); }
  else if (e.key === 'Escape' && v.menu) { v.menu = false; renderPlayer(); $('#vp [data-more]')?.focus(); }
  else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('.vp-menu')) { e.preventDefault(); const its = [...paneVideo.querySelectorAll('.vp-menu > button')]; its[(its.indexOf(e.target.closest('button')) + (e.key === 'ArrowDown' ? 1 : its.length - 1)) % its.length]?.focus(); }
});
// Esc also closes the menu when focus has left the pane (a re-render can drop it)
document.addEventListener('keydown', (e) => { const v = V(); if (e.key === 'Escape' && v?.menu && !paneVideo.contains(e.target)) { v.menu = false; renderPlayer(); } });
