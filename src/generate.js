// ── Steps: the preview (built scene by scene) → Generate video → Download / Export ──
const addVideoTab = () => {
  if (!pTabs.querySelector('[data-tab="video"]')) pTabs.insertAdjacentHTML('beforeend', '<button type="button" class="p-tab" role="tab" aria-selected="false" data-tab="video"><span class="p-tab-l">Preview</span></button>');
};
const beginPreview = async (v) => {
  v.status='preview'; v.finalReady=false; v.scenes.forEach(sc=>sc.state='first');
  renderVideo(); showTab('video'); seekTo(0);
  const row=workRow('Building your preview…');row.set('Writing the script…');
  // Same order as the backend: 1 storyboard JSON + script (skeleton UI meanwhile) → 2 TTS with word timestamps and the image/video/avatar
  // per scene (then its time, duration and picture show) → 3 Remotion layout code per scene (then the composed scene shows)
  const update=(sc,state)=>{if(!alive(v))return;sc.state=state;if(state==='layout'){sc._layAt=performance.now();if(v.at===v.scenes.indexOf(sc))v.restartNarration=true;}renderThumbs();renderPlayer();renderCard();};
  await wait(2200);if(!alive(v))return;row.set('Adding narration and visuals…');
  v._scriptAt=performance.now();v.scenes.forEach(sc=>{sc.state='audio';});renderThumbs();renderPlayer();renderCard();
  await Promise.all(v.scenes.map(async(sc,i)=>{await wait(1600+i*320);if(!alive(v))return;update(sc,'layout');await wait(1500+i*260);if(!alive(v))return;update(sc,'idle');}));
  if(!alive(v))return;row.done('Preview ready');pBot(`<p>Your preview is ready. Each scene starts as a still frame. Edit any scene, then generate the video when you’re happy with it.</p>${pResult({ img: pThumb(v), title: 'Preview', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-tabgo="video"' })}`);
};

const generateVideo = async () => {
  if (V()?.pending?.length) { toast('Send your edits first, so they are in the video'); return; }   // queued edits would be left out
  const v=V();if(!v||v.finalizing||v.scenes.some(s=>s.state!=='idle')){if(v)pBot('<p>Some scenes are still preparing. Render is available when all scenes are ready.</p>');return;}
  pUser('Generate video');stopVideo();v.finalizing=true;v.finalReady=false;v.finalPhase='Generating avatar lip-sync…';renderVideo();const row=workRow('Generating your video…');row.set('Generating avatar lip-sync…');await wait(1800);if(!alive(v))return;v.scenes.forEach(sc=>{if(['avatar','mixed'].includes(sc.kind))sc.lipReady=true;});v.finalPhase='Generating remaining scenes…';row.set(v.finalPhase);renderPlayer();await wait(1400);if(!alive(v))return;v.scenes.forEach(sc=>{sc.assetReady=true;});v.finalPhase='Rendering final video…';row.set(v.finalPhase);renderPlayer();await wait(1500);if(!alive(v))return;
  v.finalizing=false;v.finalReady=true;v.genSig=genSig(v);vvRecord(v);v.status='ready';renderVideo();row.note('Simulated: the original presenter motion and footage are shown; no new lip-sync or MP4 was generated.');row.done('Video ready');pBot(`<p>Your video is ready. Download it or export it to Vyond Studio. To change it, describe your edit here, then regenerate the video.</p>${pResult({ img: pThumb(v), title: 'Preview', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-goto="video"' })}`);
};

// Download and Export run on the generated video. Both are stand-ins: the sample downloads its source MP4 (a real project
// downloads the generated file), and Export to Vyond Studio stops at a note; the flow below the note is the designed one.
const EXPORT_MS = 8000, DOWNLOAD_MS = 1500;
const downloadVideo = async () => {
  const v = V(), row = workRow('Preparing the download…');
  await wait(DOWNLOAD_MS); if (!alive(v)) return;
  if (v.demo) { const a = document.createElement('a'); a.href = ABC_SOURCE; a.download = 'ABC Company source.mp4'; a.click(); row.done('Source video downloaded'); }
  else row.done('Video downloaded (MP4)');
};
const exportVideo = async () => {
  const v = V(); if (v.demo) { pBot('<p>Export to Studio is simulated in this prototype.</p>'); return; }
  if (v.exporting) return;
  v.exporting = true; renderPlayer();
  const row = workRow('Exporting to Vyond Studio…');
  await wait(EXPORT_MS); if (!alive(v)) return;
  v.exporting = false; renderPlayer();
  row.done('Exported to Vyond Studio');
  pBot('<p>Your video is in Vyond Studio now, ready to open and edit there.</p>');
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
  const rowHit=t.closest('#vCard .v10-row');if(rowHit&&!t.closest('[data-v10seek]')&&!t.closest('button,a,input,textarea,select,[contenteditable]')){setPlaying(false);v.scriptSync=true;selectScene(+rowHit.dataset.sc);renderPlayer();return;}
  const scriptSeek=t.closest('[data-v10seek]');if(scriptSeek){setPlaying(false);v.scriptSync=true;selectScene(+scriptSeek.dataset.v10seek);renderPlayer();return;}
  // Edit on the big video: edits the scene on screen, like the thumbnail's edit button
  if (t.closest('[data-vpedit]')) { e.preventDefault(); const i = sceneAt(v, Math.min(v.t, totalOf(v) - .001)); setPlaying(false); selectScene(i, { still: true }); renderPlayer(); openSceneEdit(i, $('#vp [data-vpedit]')); return; }
  // detail 0: pressed by a screen reader or the keyboard, which never sends a stray tap
  const eb = (pressOnEdit || e.detail === 0) && t.closest('[data-editthumb]'); pressOnEdit = false; if (eb) { e.preventDefault(); setPlaying(false); selectScene(+eb.dataset.editthumb,{still:true}); renderPlayer(); const a=$(`#vThumbs [data-editthumb="${eb.dataset.editthumb}"]`)||eb; openSceneEdit(+eb.dataset.editthumb, a); return; }
  const th = t.closest('.vthumb'); if (th) { setPlaying(false); selectScene(+th.dataset.sc, { still: true }); renderPlayer(); return; }
  const seg = t.closest('[data-seek]'); if (seg) { const st = pScroll?.scrollTop; seekTo(startOf(v, +seg.dataset.seek)); selectScene(+seg.dataset.seek, { seek: false, still: true }); if (pScroll && st != null) pScroll.scrollTop = st; return; }
  if (t.closest('[data-play]')) { setPlaying(!v.playing); return; }
  if (t.closest('[data-mute]')) { v.muted = !v.muted; if (!v.muted && v.vol === 0) v.vol = .8; if (v.muted) stopSpeech(); else if (v.playing) narrate(); renderPlayer(); return; }
  if (t.closest('[data-full]')) { const vp = $('#vp'); try { await (document.fullscreenElement ? document.exitFullscreen() : vp.requestFullscreen()); } catch (x) { toast('Full screen isn’t available here'); } return; }
  if (t.closest('.vp-stage') && !v.finalizing && !$('#vp').classList.contains('prep')) { setPlaying(!v.playing); return; }
  const ct = t.closest('[data-cardtab]'); if (ct) { if (v.cardTab !== ct.dataset.cardtab && !(v.cardTab == null && ct.dataset.cardtab === 'script')) v._tabAt = performance.now(); v.cardTab = ct.dataset.cardtab; if (v.cardTab !== 'music') stopAudio(); renderCard(); $(`#vCard [data-cardtab="${v.cardTab}"]`)?.focus(); return; }
  const cv = t.closest('[data-charvoice]'); if (cv) { setPlaying(false); toggleVoice(cv.dataset.charvoice, cv.dataset.role.split(',')[0], cv); return; }
  if (t.closest('[data-music]')) { setPlaying(false); toggleMusic(S.answers.music, t.closest('[data-music]')); return; }
  const card = t.closest('.scard'); if (!card) return;
  const i = +card.dataset.sc;
  if (t.closest('[data-editscene]')) { setPlaying(false); v.scriptSync = true; selectScene(i, { still: true }); renderPlayer(); openSceneEdit(i, t.closest('[data-editscene]')); return; }
});
paneVideo.addEventListener('input', (e) => { const v = V(); if (v && e.target.matches('.vp-vol')) { e.target.style.setProperty('--vv', e.target.value + '%'); v.vol = +e.target.value / 100; v.muted = v.vol === 0; const b = $('#vp [data-mute]'); if (b) b.innerHTML = v.muted ? VOL_OFF : VOL_ON; } });
paneVideo.addEventListener('change', (e) => { const v = V(); if (v?.playing && e.target.matches('.vp-vol')) narrate(); });
paneVideo.addEventListener('keydown', (e) => {
  if(e.target.matches('.v10-text')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click();return;}
  const v = V(); if (!v || typing(e.target)) return;
  if (e.key === ' ' && !e.target.closest('button') || e.key === 'k') { e.preventDefault(); setPlaying(!v.playing); }
  else if (e.key === 'ArrowRight' && e.target.closest('.vthumbs, .vp')) { e.preventDefault(); selectScene(Math.min(v.scenes.length - 1, v.sel + 1)); paneVideo.querySelector('.vthumb.sel')?.focus({preventScroll:true}); }
  else if (e.key === 'ArrowLeft' && e.target.closest('.vthumbs, .vp')) { e.preventDefault(); selectScene(Math.max(0, v.sel - 1)); paneVideo.querySelector('.vthumb.sel')?.focus({preventScroll:true}); }
});
