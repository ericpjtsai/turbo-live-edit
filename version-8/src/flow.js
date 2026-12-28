/* The steps: brief → preview (built scene by scene) → Generate video → Download / Export. Loaded last: opens the sample */
const beginPreview = async (v) => {
  v.scenes.forEach((sc) => setState(sc, 'first')); showTab('video');
  const row = workRow('Building your preview…'); row.set('Writing the script…');
  // As the backend does it: script (skeletons) → narration and picture per scene → each scene's layout
  await wait(2200); if (!alive(v)) return;
  row.set('Adding narration and visuals…'); v.scenes.forEach((sc) => setState(sc, 'audio')); render();
  await Promise.all(v.scenes.map(async (sc, i) => {
    await wait(1600 + i * 320); if (!alive(v)) return; setState(sc, 'layout'); render();
    await wait(1500 + i * 260); if (!alive(v)) return; setState(sc, 'idle'); render();
  }));
  if (!alive(v)) return;
  row.done('Preview ready');
  pBot(`<p>Your preview is ready. Each scene starts as a still frame. Edit any scene, then generate the video when you’re happy with it.</p>${pResult({ img: v.scenes[0].art.img, title: 'Preview', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-tabgo="video"' })}`);
};

const generateVideo = async () => {
  const v = V(); if (!v || v.finalizing) return;
  if (v.pending?.length) return toast('Send your edits first, so they are in the video');   // queued edits would be left out
  if (v.scenes.some((s) => s.state !== 'idle')) return pBot('<p>Some scenes are still preparing. Render is available when all scenes are ready.</p>');
  pUser('Generate video'); stopVideo();
  const row = workRow('Generating your video…'), phase = async (text, ms) => { v.finalPhase = text; row.set(text); render(); await wait(ms); return alive(v); };
  v.finalizing = true; v.finalReady = false;
  if (!await phase('Generating avatar lip-sync…', 1800)) return;
  v.scenes.forEach((sc) => { if (hasPresenter(sc)) sc.lipReady = true; });
  if (!await phase('Generating remaining scenes…', 1400)) return;
  v.scenes.forEach((sc) => { sc.assetReady = true; });
  if (!await phase('Rendering final video…', 1500)) return;
  v.finalizing = false; v.finalReady = true; v.status = 'ready'; vvRecord(v); render();
  row.note('Simulated: the original presenter motion and footage are shown; no new lip-sync or MP4 was generated.'); row.done('Video ready');
  pBot(`<p>Your video is ready. Download it or export it to Vyond Studio. To change it, describe your edit here, then regenerate the video.</p>${pResult({ img: v.scenes[0].art.img, title: 'Preview', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-goto="video"' })}`);
};
// Stand-ins: the sample downloads its source MP4 and stops Export at a note; the rest is the designed flow
const EXPORT_MS = 8000, DOWNLOAD_MS = 1500;
const downloadVideo = async () => {
  const v = V(), row = workRow('Preparing the download…');
  await wait(DOWNLOAD_MS); if (!alive(v)) return;
  if (!v.demo) return row.done('Video downloaded (MP4)');
  const a = document.createElement('a'); a.href = ABC_SOURCE; a.download = 'ABC Company source.mp4'; a.click(); row.done('Source video downloaded');
};
const exportVideo = async () => {
  const v = V(); if (v.demo) return pBot('<p>Export to Studio is simulated in this prototype.</p>');
  if (v.exporting) return;
  v.exporting = true; render();
  const row = workRow('Exporting to Vyond Studio…');
  await wait(EXPORT_MS); if (!alive(v)) return;
  v.exporting = false; render(); row.done('Exported to Vyond Studio');
  pBot('<p>Your video is in Vyond Studio now, ready to open and edit there.</p>');
};

// ── The sample project, at its brief ──
const briefHTML = () => {
  const sec = (title, body) => `<div class="sec"><div class="sec-h">${title}</div>${body}</div>`;
  const row = (label, val) => `<div class="row"><span class="lbl">${label}</span><div class="val">${val}</div></div>`;
  const chip = (t, ic) => `<span class="brief-chip">${ic ? `<span class="bf-ic" aria-hidden="true">${icon(ic)}</span>` : ''}${t}</span>`, art = DEMO.scenes[0].img;
  return `<div class="brief-meta"><span>16:9 aspect ratio</span><span>Medium, 2-3 min</span><span>English</span></div>`
    + sec('Overview', row('Objective', `<p>A roughly two-minute explainer that walks ABC Company employees through payroll and total rewards: how they are classified, how they are paid, the benefits they get, the leave they can take and how long records are kept. It is meant to inform first, and judged by whether employees know where their pay and benefits come from. It follows the source video and keeps its presenter, in English and 16:9.</p>${chip('Employee training', 'train')}`)
      + row('Scenario', `<p>A presenter in the office explains payroll and total rewards, moving in fifteen short scenes from the company’s pay approach to the final notes, with animated charts beside him.</p>${chip('On-screen presenter')}`)
      + row('Style', `<img class="brief-style" src="${art}" alt="Presenter and graphics style">`))
    + sec('Content requirements', row('Narrative flow', `<ul class="beats">${DEMO.scenes.map((sc) => `<li><b>${esc(sc.title)}</b><small>${esc(sc.script)}</small></li>`).join('')}</ul>`)
      + row('Palette', `<div class="palette">${['#0B2635', '#254455', '#E65916', '#F5F7F8'].map((c) => `<span style="background:${c}"></span>`).join('')}</div>`))
    + sec('Characters and audio', row('Characters', castHTML([{ id: '', name: 'Presenter', role: 'Narrator, on screen', figure: art }]).replace('cm-pic"', 'cm-pic bf-face"')) + row('Music', musicCard(DEMO.music)));
};
const openDemo = () => {
  S = { prompt: DEMO.prompt, title: DEMO.prompt, files: [], answers: { music: 'Calm focus', language: 'English' }, demoBrief: true };
  S.video = newVideo(DEMO.scenes.map(makeScene), { musicName: DEMO.music, demo: true });
  $('#pTitle').textContent = $('#pTitle').title = DEMO.title;
  paneBrief.innerHTML = briefHTML(); showTab('brief');
  pUser(DEMO.prompt, [{ name: 'ABC Payroll and Total Rewards Explainer.mp4' }]);
  pBot('<p>Great, let me get on that right away! It will just be a minute for the project brief.</p>');
  const r = workRow('Writing the project brief…'); ['Reviewing your request and source video', 'Putting a plan together', 'Writing the brief'].forEach(r.set); r.done('Project brief ready');
  pBot(`<p>Here’s a project brief based on your request and source material.</p>${pResult({ title: 'Project brief', attrs: 'data-tabgo="brief"' })}`);
  pBot('<p>There were a few things we would like to clarify with you before proceeding, please review and make the necessary changes before proceeding.</p>');
  const cta = pBot('<div class="p-ask"><div class="pa-tx"><p class="pa-q">Generate preview</p><p class="pa-s">Generate it from this brief now, or keep editing the brief first.</p></div><div class="pa-act"><button class="btn-line" data-briefkeep>Keep editing</button><button class="btn-sm" data-genboard>Generate preview</button></div></div>');
  const ask = cta.firstChild, answered = (on) => { ask.classList.toggle('is-done', on); ask.querySelector('.pa-act').hidden = on; };
  cta.addEventListener('click', (e) => {
    if (!S.demoBrief) return;
    if (e.target.closest('[data-briefkeep]')) {   // the question comes back 1.5s after their next message
      answered(true); pUser('Keep editing'); pInput.focus();
      const mo = new MutationObserver((ms) => {
        if (!ms.some((m) => [...m.addedNodes].some((n) => n.classList?.contains('p-user')))) return;
        mo.disconnect(); setTimeout(() => { if (S.demoBrief) { answered(false); pStream.append(cta); scrollDown(); } }, 1500);
      });
      mo.observe(pStream, { childList: true });
    } else if (e.target.closest('[data-genboard]')) {
      answered(true); S.demoBrief = false; pUser('Generate preview'); pBot('<p>Okay, working on the preview now.</p>'); beginPreview(V());
    }
  });
};
openDemo();
