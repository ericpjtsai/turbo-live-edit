/* Entry point. The page opens on the sample project (ABC Company payroll explainer) at its project brief;
   "Generate preview" in the chat builds the preview, and the user edits from there. */

// ── Sample project ──
const BRIEF_TRAIN = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="2" width="9" height="6" rx="1"/><path d="M6 8v2M4 10.5h4M4 5.5l1.5-1.2L7 5.5l1-1"/></svg>';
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
  // The brief follows the Turbo project brief: Overview, Content requirements, Characters and audio
  const chip = (t, icon) => `<span class="demo-brief-chip${icon ? ' has-icon' : ''}">${icon ? `<span class="bf-ic" aria-hidden="true">${icon}</span>` : ''}${t}</span>`;
  const pres = `<div class="cm-card cm-char"><span class="cm-pic bf-face"><img src="${SCENE_ART(DEMO.scenes[0].art)}" alt=""></span><span class="cm-txt"><span class="cm-name">Presenter</span><span class="cm-role">Narrator, on screen</span></span><button type="button" class="cm-play" data-charvoice="Presenter" data-role="Narrator, on screen" aria-label="Hear Presenter’s voice">${PLAY_ICON}</button></div>`;
  const song = `<div class="cm-card cm-music"><span class="cm-txt"><span class="cm-name">${esc(DEMO.music)}</span></span><button type="button" class="cm-play" data-music aria-label="Listen to ${esc(DEMO.music)}">${PLAY_ICON}</button></div>`;
  paneBrief.innerHTML = `
    <div class="demo-brief-meta"><span>16:9 aspect ratio</span><span>Medium, 2-3 min</span><span>English</span></div>
    ${section('Overview',row('Objective','<p>A roughly two-minute explainer that walks ABC Company employees through payroll and total rewards: how they are classified, how they are paid, the benefits they get, the leave they can take and how long records are kept. It is meant to inform first, and judged by whether employees know where their pay and benefits come from. It follows the source video and keeps its presenter, in English and 16:9.</p>'+chip('Employee training',BRIEF_TRAIN))+row('Scenario','<p>A presenter in the office explains payroll and total rewards, moving in fifteen short scenes from the company’s pay approach to the final notes, with animated charts beside him.</p>'+chip('On-screen presenter'))+row('Style','<img class="demo-brief-style" src="'+SCENE_ART(DEMO.scenes[0].art)+'" alt="Presenter and graphics style">'))}
    ${section('Content requirements',row('Narrative flow',`<ul class="beats">${DEMO.scenes.map(sc=>`<li><b>${esc(sc.title)}</b><small>${esc(sc.script)}</small></li>`).join('')}</ul>`)+row('Palette',`<div class="palette">${['#0B2635','#254455','#E65916','#F5F7F8'].map(c=>`<span style="background:${c}"></span>`).join('')}</div>`))}
    ${section('Characters and audio',row('Characters',pres)+row('Music',song))}`;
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
  pBot(`<p>Here’s a project brief based on your request and source material.</p>${pResult({ title: 'Project brief', meta: 'Ready to review', attrs: 'data-tabgo="brief"' })}`);
  pBot('<p>There were a few things we would like to clarify with you before proceeding, please review and make the necessary changes before proceeding.</p>');
  const cta = pBot('<div class="p-ask"><div class="pa-tx"><p class="pa-q">Generate preview</p><p class="pa-s">Generate it from this brief now, or keep editing the brief first.</p></div><div class="pa-act"><button type="button" class="btn-line" data-briefkeep>Keep editing</button><button type="button" class="btn-sm" data-genboard>Generate preview</button></div></div>');
  const askOff = (off) => { const a = cta.querySelector('.p-ask'); a.classList.toggle('is-done', off); a.querySelectorAll('button').forEach(x => { x.disabled = off; }); a.querySelector('.pa-act').hidden = off; };   // an answered question keeps its words, not its buttons
  cta.querySelector('[data-briefkeep]').addEventListener('click', () => {
    askOff(true); pUser('Keep editing'); pInput.focus();
    // once they've sent an edit to the brief, the same question comes back at the bottom
    const again = () => { if (!S.demoBrief || !cta.isConnected) return; askOff(false); pStream.appendChild(cta); pScrollDown(); };
    const kept = pStream.lastElementChild, mo = new MutationObserver(() => { if (![...pStream.children].some(c => c.classList.contains('p-user') && kept.compareDocumentPosition(c) & 4)) return; mo.disconnect(); setTimeout(again, 1500); });
    mo.observe(pStream, { childList: true });
  });
  cta.querySelector('[data-genboard]').addEventListener('click', (e) => {
    if (!S.demoBrief) return; e.currentTarget.disabled = true; S.demoBrief = false;
    askOff(true); pInput.placeholder = 'What would you like to do next?';
    pUser('Generate preview');
    pBot('<p>Okay, working on the preview now.</p>');
    addVideoTab(); beginPreview(V());
  });
  pInput.placeholder = 'What would you like to do next?';   // the tip, where you type
};
pStream.addEventListener('click', (e) => { const b = e.target.closest('[data-tabgo]'); if (b) showTab(b.dataset.tabgo); });

// ── Start ──
openDemo();
