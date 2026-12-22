/* Entry point. The page opens on the sample project (ABC Company payroll explainer) at its project brief;
   "Generate preview" in the chat builds the preview, and the user edits from there. */

// ── Sample project ──
const openDemo = () => {
  const legacy = false;                 
                                                                                                                                                                                                  
  S = { brandKit: null, prompt: DEMO.prompt, files: [], title: DEMO.prompt, answers: { music: 'Calm focus', language: 'English', length: '135 sec' }, auto: {}, skipped: {}, custom: {}, notes: [], details: {}, story: {}, mode: 'video', demo: true };
  S.video = newVideo(DEMO.scenes.map(s => Object.assign(makeScene({ ...s, art: { img: SCENE_ART(s.art) } }), {kind:s.kind, assetType:s.kind==='clip'?'clip':null, assetReady:legacy, lipReady:legacy})), { musicName: DEMO.music, legacy, demo:true, captions:false });
  main.classList.add('in-project'); project.hidden = false;
  const pt = $('#pTitle'); pt.textContent = "ABC Company Payroll and Total Rewards Explainer"; pt.title = pt.textContent;
  pStream.innerHTML = '';
  pTabs.innerHTML = '<button type="button" class="p-tab" role="tab" aria-selected="false" data-tab="brief">Project brief</button>';
  addVideoTab();
  paneBrief.classList.add('readonly');
  paneBrief.innerHTML = `
    <div class="demo-brief-meta"><span>16:9 aspect ratio</span><span>2 min 15 sec</span><span>English</span></div>
    ${section('Video overview',row('Objective','<p>Explain ABC Company payroll, worker classifications, compensation, benefits, leave and recordkeeping to employees.</p><span class="demo-brief-chip">Employee training</span>')+row('Scenario','<p>A presenter explains payroll and total rewards, intercut with animated charts and workplace footage.</p><span class="demo-brief-chip">On-screen presenter</span>')+row('Style','<img class="demo-brief-style" src="'+SCENE_ART(DEMO.scenes[0].art)+'" alt="Presenter and graphics style"><p>Dark navy backgrounds, white typography, orange accents, presenter and office footage.</p>'))}
    ${section('Content requirements',row('Narrative flow',`<ul class="beats">${DEMO.scenes.map(sc=>`<li><b>${esc(sc.title)}</b><small>${esc(sc.script)}</small></li>`).join('')}</ul>`)+row('References','<p>ABC Company Payroll and Total Rewards Explainer (1).mp4 · source video</p>')+row('Branding','<p>ABC Company · visual palette sampled from the source video</p>')+row('Palette',`<div class="palette">${['#0B2635','#254455','#E65916','#F5F7F8'].map(c=>`<span style="background:${c}"></span>`).join('')}</div>`)+row('Voiceover','<p>Original English soundtrack; presenter motion appears only after final generation.</p>')+row('Background music',`<p>${esc(DEMO.music)} · separate music stem unavailable</p>`))}
    <div class="sec demo-brief-review"><div class="sec-h"><span class="demo-info">i</span><span class="t">Things to review before storyboard generation</span><small>1 item</small></div><div class="demo-review-body"><p>Presenter motion is deferred to final generation. The prototype script is reconstructed from the source-video scene summaries and is not a verified verbatim transcript. Original video audio is retained.</p></div></div>`;
  pUser(DEMO.prompt);
  pBot('<p>Great, let me get on that right away! It will just be a minute for the project brief.</p>');
  pBot(`<p>Here’s the project brief based on your request.</p>${pResult({ icon: DOC, title: 'Project brief', meta: 'Ready to review', attrs: 'data-tabgo="brief"' })}`);
  pUser('Looks good. Proceed');
  pBot('<p>Okay, working on the preview now. It should give you a good impression of the overall runtime.</p>');
  pUser('Looks good. Proceed');
  pStream.insertAdjacentHTML('beforeend', `<div class="p-wrow done"><span class="wr-ic">${CHECK}</span><span class="wr-t">Video ready</span></div>`);
  pBot(`<p>The video you requested is done! Please review it and tell me anything you’d like to change. Click “Edit scene” to change one scene; the rest of the video stays as it is.</p>
    <div class="p-links">${linkHTML('Check the finished video', 'data-goto="video"')}</div>`);
  S.video.status = 'ready'; S.video.finalReady=true;
  renderVideo(); showTab('video'); seekTo(0);
  startAtBrief();                                                      
};
// The sample starts at the confirmed project brief; "Generate storyboard" in the chat runs the whole storyboard loading flow
const startAtBrief = () => {
  const v = S.video; v.demo = true; v.status = 'preview'; v.finalReady = false; S.demoBrief = true;
  { const g = document.getElementById('vsGen'); if (g) { g.hidden = true; g._h = ''; } document.body.classList.remove('vs-gen-on'); }
  pTabs.innerHTML = '<button type="button" class="p-tab" role="tab" aria-selected="true" data-tab="brief">Project brief</button>';
  showTab('brief');
  pStream.innerHTML = '';
  pUser(DEMO.prompt, [{ name: 'ABC Payroll and Total Rewards Explainer.mp4' }]);
  pBot('<p>Great, let me get on that right away! It will just be a minute for the project brief.</p>');
  { const r = workRow('Writing the project brief…'); ['Reviewing your request and source video', 'Putting a plan together', 'Writing the brief'].forEach(r.set); r.done('Project brief ready'); }
  pBot(`<p>Here’s a project brief based on your request and source material.</p>${pResult({ icon: DOC, title: 'Project brief', meta: 'Ready to review', attrs: 'data-tabgo="brief"' })}`);
  pBot('<p>There were a few things we would like to clarify with you before proceeding, please review and make the necessary changes before proceeding.</p>');
  const cta = pBot('<div class="p-ask"><div class="pa-tx"><p class="pa-q">Generate preview</p><p class="pa-s">Generate it from this brief now, or keep editing the brief first.</p></div><div class="pa-act"><button type="button" class="btn-line" data-briefkeep>Keep editing</button><button type="button" class="btn-sm" data-genboard>Generate preview</button></div></div>');
  const askOff = (off) => { const a = cta.querySelector('.p-ask'); a.classList.toggle('is-done', off); a.querySelectorAll('button').forEach(x => { x.disabled = off; }); };
  cta.querySelector('[data-briefkeep]').addEventListener('click', () => {
    askOff(true); pUser('Keep editing'); pInput.focus();
    // once they've sent an edit to the brief, the same question comes back at the bottom
    const again = () => { if (!S.demoBrief || !cta.isConnected) return; askOff(false); pStream.appendChild(cta); pScrollDown(); };
    const kept = pStream.lastElementChild, mo = new MutationObserver(() => { if (![...pStream.children].some(c => c.classList.contains('p-user') && kept.compareDocumentPosition(c) & 4)) return; mo.disconnect(); setTimeout(again, 1500); });
    mo.observe(pStream, { childList: true });
  });
  cta.querySelector('[data-genboard]').addEventListener('click', (e) => {
    if (!S.demoBrief) return; e.currentTarget.disabled = true; S.demoBrief = false;
    askOff(true); pInput.placeholder = 'What’s next?';
    pUser('Generate preview');
    pBot('<p>Okay, working on the preview now.</p>');
    addVideoTab(); beginPreview(V());
  });
  pInput.placeholder = 'Describe all your edits in one go…';   // the tip, where you type
};
pStream.addEventListener('click', (e) => { const b = e.target.closest('[data-tabgo]'); if (b) showTab(b.dataset.tabgo); });

// ── Start ──
openDemo();
