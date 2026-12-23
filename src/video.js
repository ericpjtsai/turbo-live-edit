// ───────── Video: the preview, then live editing one scene at a time, then the final video ─────────
// After the brief, Turbo splits it into scenes and prepares each one; every edit re-renders only the scene it touches.
// S.video = { scenes, sel (selected scene), at (scene on screen), t (playhead, sec), playing, vol, muted, finalizing (generating the video),
//             made (the last generated video, src/video-actions.js), pending (queued edits, chat/chat-stream.js) }
// scene   = { title, dur, kind, art: {img}, take: { script, onscreen, imagePrompt, look } (what the scene shows now), edits (how many applied),
//             state: 'first' | 'audio' | 'layout' (preparing) | 'gen' (updating) | 'idle', assetReady, lipReady }
const paneVideo = $('#paneVideo');
const GEN_MS = 4200;   // simulated time to update one scene
const two = (n) => String(n).padStart(2, '0');
const sceneName = (i) => `Scene ${two(i + 1)}`;
// Loading shimmer: every loader shares one clock, so re-renders never restart or jump the loop
const ldPhase = () => `-${((performance.now() / 1000) % 5).toFixed(3)}s`;
const REVEAL_MS = 1800;
// Layout stage: the scene's picture (image, video or avatar) is ready; the Remotion layout is still being written, so its wireframe sits on top
const rawHTML = (sc) => { const age = Math.round(performance.now() - (sc._layAt || 0)); return `<img class="vt-raw" src="${sc.art.img || sc.art.poster || ''}" alt=""${age < 600 ? ` style="animation-delay:-${age}ms"` : ' data-shown'}>`; };   // Assets ready: the raw picture only, no layout wireframe
const revealOf = (sc) => {
  const ld = ['first','audio'].includes(sc.state) ? 'load' : sc.state === 'layout' ? 'lay' : sc.state === 'gen' ? 'gen' : '';
  if (ld) { sc._ld = ld; return null; }
  if (sc._ld) { sc._rvFrom = sc._ld; sc._ld = ''; sc._rv = performance.now(); }
  const age = sc._rv ? performance.now() - sc._rv : Infinity;
  return age < REVEAL_MS ? { age: Math.round(age), from: sc._rvFrom } : null;
};
const INFO_IC = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3ZM1.5 12C1.5 6.20101 6.20101 1.5 12 1.5C17.799 1.5 22.5 6.20101 22.5 12C22.5 17.799 17.799 22.5 12 22.5C6.20101 22.5 1.5 17.799 1.5 12Z"/><path d="M13.0263 7.38158C13.0263 7.9484 12.5668 8.4079 12 8.4079C11.4332 8.4079 10.9737 7.9484 10.9737 7.38158C10.9737 6.81476 11.4332 6.35526 12 6.35526C12.5668 6.35526 13.0263 6.81476 13.0263 7.38158Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.40283 10.4605C9.40283 10.0463 9.73862 9.71053 10.1528 9.71053H12.2055C12.6197 9.71053 12.9555 10.0463 12.9555 10.4605V17.6447C12.9555 18.059 12.6197 18.3947 12.2055 18.3947C11.7913 18.3947 11.4555 18.059 11.4555 17.6447V11.2105H10.1528C9.73862 11.2105 9.40283 10.8747 9.40283 10.4605Z"/></svg>';
const WAND = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M20.2419 3.75808C19.5645 3.08064 18.4661 3.08064 17.7887 3.75808L16.0775 5.46927L18.5307 7.92251L20.2419 6.21132C20.9194 5.53388 20.9194 4.43552 20.2419 3.75808ZM17.4701 8.98317L15.0168 6.52994L3.94863 17.5981L3.42431 20.5757L6.40186 20.0514L17.4701 8.98317ZM16.728 2.69742C17.9913 1.43419 20.0394 1.43419 21.3026 2.69742C22.5658 3.96065 22.5658 6.00875 21.3026 7.27198L7.29524 21.2793C7.18637 21.3882 7.04662 21.4609 6.89498 21.4876L2.63008 22.2386C2.38915 22.2811 2.14266 22.2033 1.96968 22.0303C1.7967 21.8573 1.71895 21.6109 1.76137 21.3699L2.51238 17.105C2.53909 16.9534 2.61181 16.8136 2.72069 16.7048L16.728 2.69742Z"/></svg>';
const isMarked = (v, i) => v?.pendDraft === i || !!(v?.pending||[]).some(p => p.i === i);
const fmtT = (x) => { x = Math.max(0, Math.round(x)); return `${Math.floor(x / 60)}:${two(x % 60)}`; };
const V = () => S?.video || null;
const totalOf = (v) => v.scenes.reduce((n, s) => n + s.dur, 0);
const startOf = (v, i) => v.scenes.slice(0, i).reduce((n, s) => n + s.dur, 0);
const sceneAt = (v, t) => { let acc = 0; for (let i = 0; i < v.scenes.length; i++) { acc += v.scenes[i].dur; if (t < acc) return i; } return v.scenes.length - 1; };
const SCENE_ART = (id) => (window.SCENE_MEDIA || {})[id]?.poster || `scenes/${id}.jpg`;
const ARROW = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h11M9.5 4.5 13 8l-3.5 3.5"/></svg>';
const XS = '<svg viewBox="0 0 8 8" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M1.5 1.5l5 5M6.5 1.5l-5 5"/></svg>';
const SPARK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2.1 2.1M10.5 10.5l2.1 2.1M3.4 12.6l2.1-2.1M10.5 5.5l2.1-2.1"/></svg>';
const CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6.5 12 13 4.5"/></svg>';
const BIG_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>';
const BIG_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>';
const VOL_ON = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M2.5 6h2.5l3.5-3v10L5 10H2.5z"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.8 3.8a6 6 0 0 1 0 8.4" stroke-linecap="round"/></svg>';
const VOL_OFF = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M2.5 6h2.5l3.5-3v10L5 10H2.5z"/><path d="M11 6l3 4M14 6l-3 4"/></svg>';
const FULL = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9"/></svg>';

// ── How a picture changes. Claude (or the keyword fallback) names adjustments from this list; the player renders them. ──
const LOOKS = ['darker', 'brighter', 'warmer', 'cooler', 'red', 'mono', 'vivid', 'muted', 'closer', 'wider', 'flip'];
const OPPOSITE = { darker: 'brighter', brighter: 'darker', warmer: 'cooler', cooler: 'warmer', mono: 'vivid', vivid: 'mono', muted: 'vivid', closer: 'wider', wider: 'closer' };
const LOOK_WORDS = [
  ['darker', /\b(dark(?:er)?|gloom\w*|night|moody|charcoal|dim(?:mer)?|suffocat\w*)\b/i], ['brighter', /\b(bright(?:er)?|light(?:er)?|sunny|cheer\w*)\b/i],
  ['warmer', /\b(warm(?:er)?|cosy|cozy|beige|golden)\b/i], ['cooler', /\b(cool(?:er)?|cold(?:er)?|blue)\b/i],
  ['red', /\b(red|alarm\w*|panic\w*|flash\w*|urgent)\b/i], ['mono', /\b(black and white|b&w|gr[ae]y ?scale|monochrome)\b/i],
  ['vivid', /\b(vivid|colou?rful|saturated|punch(?:y|ier))\b/i], ['muted', /\b(muted|desaturat\w*|washed)\b/i],
  ['closer', /\b(close[- ]?up|zoom(?:ed)? in|closer|tighter)\b/i], ['wider', /\b(wide(?:r)?(?: shot)?|zoom(?:ed)? out|establishing)\b/i],
  ['flip', /\b(flip|mirror)\b/i],
];
const FX = { darker: 'brightness(.68) contrast(1.08)', brighter: 'brightness(1.16)', warmer: 'sepia(.28) saturate(1.15)', mono: 'grayscale(1)', vivid: 'saturate(1.45)', muted: 'saturate(.55)' };
const TINT = { red: 'rgba(214, 40, 40, .34)', cooler: 'rgba(70, 120, 200, .26)' };
const mergeLook = (look, adds) => {   // closer and wider change the image prompt only; the prototype has no other shot
  const fx = new Set(look.fx);
  let flip = look.flip;
  adds.forEach(k => {
    if (k === 'flip') flip = !flip;
    else if (k !== 'closer' && k !== 'wider') { if (OPPOSITE[k]) fx.delete(OPPOSITE[k]); fx.add(k); }
  });
  return { fx: [...fx], flip };
};
const filterOf = (look) => look.fx.map(k => FX[k]).filter(Boolean).join(' ') || 'none';
const tintOf = (look) => look.fx.map(k => TINT[k]).find(Boolean) || 'transparent';

// ── Sample project: the ABC Company payroll explainer the page opens on (src/main.js) ──
const ABC_SOURCE = (window.SCENE_MEDIA || {})['abc-payroll']?.video || 'scenes/abc-payroll.mp4';   // the sample video's source
const abcAudio = new Audio(ABC_SOURCE); abcAudio.preload='metadata';
const syncAbcAudio = (v, force=false) => { if(!v || !v.playing || v.muted || ['first','audio'].includes(v.scenes[sceneAt(v,Math.min(v.t,totalOf(v)-.001))]?.state)){abcAudio.pause();return;} if(force || Math.abs(abcAudio.currentTime-v.t)>.65) abcAudio.currentTime=v.t; abcAudio.volume=v.vol; if(abcAudio.paused)abcAudio.play().catch(()=>{}); };
const DEMO = {"prompt": "Create an employee explainer for ABC Company on payroll and total rewards, using a presenter, animated graphics and workplace footage.", "music": "Original video soundtrack (mixed)", "scenes": [{"title": "Total rewards", "dur": 10, "kind": "mixed", "script": "At ABC Company, our total rewards approach is market-competitive, fiscally responsible, and compliant. It covers your pay, how your work is valued, and our health and welfare programs.", "onscreen": "Total rewards\nMarket-competitive\nFiscally responsible\nCompliant\nCovers: how you're paid, how work is valued, health & welfare programs", "imagePrompt": "Source video frame: Total rewards; mixed composition.", "art": "abc01"}, {"title": "Your classification sets your pay rules", "dur": 12.916667, "kind": "graphic", "script": "Your employee classification determines your pay rules. Exempt employees receive a fixed salary and are not eligible for overtime. Non-exempt employees are eligible for minimum wage and overtime pay.", "onscreen": "Your classification sets your pay rules\nFLSA = Fair Labor Standards Act\nExempt (salaried): fixed salary, not eligible for overtime\nNon-exempt (hourly / salaried): minimum wage, overtime pay", "imagePrompt": "Source video frame: Your classification sets your pay rules; graphic composition.", "art": "abc02"}, {"title": "Worker categories", "dur": 5.416665999999999, "kind": "clip", "script": "Our worker categories include regular full-time and part-time employees, interns, and per diem or on-call workers.", "onscreen": "Worker categories\nRegular full-time: 30+ hrs/week, full benefits\nRegular part-time: under 30 hrs/week, statutory benefits, 401(k), pro-rated PTO (paid time off)\nIntern: fixed-term, paid hourly, generally ineligible for benefits\nPer diem / on-call: no guaranteed hours, ineligible for benefits\nExempt pay: improper deductions are reimbursed", "imagePrompt": "Source video frame: Worker categories; clip composition.", "art": "abc03"}, {"title": "Salary band", "dur": 8.916667, "kind": "mixed", "script": "Each salary band has three reference points: a minimum, a midpoint, and a maximum.", "onscreen": "Salary band\nMinimum \u2192 Midpoint \u2192 Maximum\nNew-hire placement: between minimum and midpoint\nMerit increase: annual, Q1 review cycle, not guaranteed\nBands set by annual market benchmarking and internal equity", "imagePrompt": "Source video frame: Salary band; mixed composition.", "art": "abc04"}, {"title": "Bonuses", "dur": 10.25, "kind": "clip", "script": "Eligible roles may receive annual performance bonuses. Spot bonuses of up to five hundred dollars are also available.", "onscreen": "Bonuses\nAnnual performance bonus (eligible roles): company EBITDA + individual KPIs\nSpot bonus: up to $500, discretionary, taxable\nEBITDA = earnings before interest, taxes, depreciation and amortization\nKPIs = key performance indicators", "imagePrompt": "Source video frame: Bonuses; clip composition.", "art": "abc05"}, {"title": "Shift differentials", "dur": 7.25, "kind": "graphic", "script": "Second shift adds one dollar and fifty cents per hour, third shift adds two dollars and fifty cents, and weekend shifts add three dollars.", "onscreen": "Shift differentials: non-exempt only\nAdded to base rate, per hour\nSecond shift (evening): +$1.50/hr\nThird shift (overnight): +$2.50/hr\nWeekend (Saturday & Sunday): +$3.00/hr", "imagePrompt": "Source video frame: Shift differentials; graphic composition.", "art": "abc06"}, {"title": "How your time counts", "dur": 9.583332999999996, "kind": "mixed", "script": "Here is how your time counts. We use a five-minute grace period and round time to the nearest quarter hour. Break rules also apply.", "onscreen": "How your time counts\n\u00b15 minutes grace around your shift\nRounded to the nearest quarter-hour: 8:07 \u2192 8:00, 8:08 \u2192 8:15\n6+ hours worked (non-exempt): clock out for a 30-minute unpaid meal break", "imagePrompt": "Source video frame: How your time counts; mixed composition.", "art": "abc07"}, {"title": "Overtime rate", "dur": 5.0, "kind": "graphic", "script": "Overtime is paid at one and a half times the regular rate for hours over forty in a workweek.", "onscreen": "Overtime rate: 1.5\u00d7\nHours over 40 in a workweek\nNon-discretionary bonuses are included in the regular rate", "imagePrompt": "Source video frame: Overtime rate; graphic composition.", "art": "abc08"}, {"title": "Payroll corrections and remote work", "dur": 9.25, "kind": "clip", "script": "Payroll corrections cover both underpayments and overpayments. Be sure to review the rules that apply to remote work as well.", "onscreen": "Payroll corrections & remote work\nUnderpayment: corrected immediately or on the next payroll\nOverpayment: may be recouped on a reasonable repayment schedule\nRemote: live and work in registered states\n30 days' prior HR approval to relocate", "imagePrompt": "Source video frame: Payroll corrections and remote work; clip composition.", "art": "abc09"}, {"title": "Benefits timeline", "dur": 10.875, "kind": "mixed", "script": "Our benefits timeline includes the day-thirty milestone and open enrollment in November. We also offer healthcare and dependent care flexible spending accounts.", "onscreen": "Benefits timeline\nDay 30: eligible on the 1st of the following month\nNovember: open enrollment, effective Jan 1\nHealthcare FSA: $637 carryover\nDependent care FSA: up to $5,000 per household, no rollover\nFSA = Flexible Spending Account", "imagePrompt": "Source video frame: Benefits timeline; mixed composition.", "art": "abc10"}, {"title": "Wellness", "dur": 7.416667000000004, "kind": "clip", "script": "Our wellness program includes a fifty-dollar monthly wellness benefit, along with an employee assistance program.", "onscreen": "Wellness\n$50/month gym stipend (taxable fringe benefit)\nEAP: free, confidential counseling, up to 5 sessions per issue\nEAP = Employee Assistance Program", "imagePrompt": "Source video frame: Wellness; clip composition.", "art": "abc11"}, {"title": "401(k) and tuition reimbursement", "dur": 13.75, "kind": "graphic", "script": "Our 401(k) plan is offered through Fidelity, with traditional and Roth options. Tuition reimbursement is available up to five thousand two hundred and fifty dollars per year.", "onscreen": "401(k) via Fidelity: Traditional or Roth, catch-up contributions at 50+\nTuition reimbursement: up to $5,250 per year\nBy grade: A 100%, B 80%, C or below 0%\nLeave voluntarily within 12 months \u2192 repay 100%", "imagePrompt": "Source video frame: 401(k) and tuition reimbursement; graphic composition.", "art": "abc12"}, {"title": "Leave of absence", "dur": 5.174999999999997, "kind": "clip", "script": "Leave options include military leave, jury duty, voting, and leave for victims of crime.", "onscreen": "Leave of absence\nMilitary leave (USERRA)\nJury duty: full salary, up to 10 days\nVoting: up to 2 paid hours\nVictims of crime: unpaid, job-protected", "imagePrompt": "Source video frame: Leave of absence; clip composition.", "art": "abc13"}, {"title": "How long records are kept", "dur": 6.658332999999999, "kind": "graphic", "script": "Payroll records, tax records, and benefits and ERISA records are subject to record retention rules.", "onscreen": "How long records are kept (minimum)\nPayroll records: at least 3 years\nTax records: at least 4 years\nBenefits/ERISA records: at least 6 years\nERISA = Employee Retirement Income Security Act", "imagePrompt": "Source video frame: How long records are kept; graphic composition.", "art": "abc14"}, {"title": "Final notes", "dur": 12.750000000000014, "kind": "mixed", "script": "As a final note, always check the latest rules that apply to your role.", "onscreen": "Final notes: check the latest rules for your role\nHIPAA-compliant, encrypted servers; HR & Finance access only\nNot an employment contract: at-will employment, local/state law prevails", "imagePrompt": "Source video frame: Final notes; mixed composition.", "art": "abc15"}]};

const makeScene = ({ title, dur, kind, script, onscreen, imagePrompt, art }) =>
  ({ title, dur, kind, art, take: { script, onscreen, imagePrompt, look: { fx: [], flip: false } }, edits: 0, state: 'idle', assetReady: false, lipReady: false });
const newVideo = (scenes, extra = {}) => ({ scenes, sel: 0, at: -1, t: 0, playing: false, vol: .8, muted: false, ...extra });

// ── Timers belong to one video; replacing the video stops them ──
let vRaf = 0, vLast = 0;
const alive = (v) => !!v && S?.video === v;
const stopVideo = () => { abcAudio.pause(); const v = V(); if (v) v.playing = false; cancelAnimationFrame(vRaf); vRaf = 0; paneVideo.querySelectorAll('video').forEach(x => x.pause()); };

// ── Rendering: player, thumbnails, the selected scene, music. Each part re-renders on its own. ──
const renderVideo = () => {
  const v = V(); if (!v) return;
  paneVideo.innerHTML = `
    <div class="v7-sticky"><div class="vp" id="vp" tabindex="-1" aria-label="Video player"></div></div><div class="v7-scenes"><div class="vthumbs" id="vThumbs" role="list" aria-label="Scenes"></div></div><div id="vCard"></div>
    `;
  renderPlayer(); renderThumbs(); renderCard(true); renderMusic();
  const stickyStack=paneVideo.querySelector('.v7-scenes');
  paneVideo._scriptHeaderObserver?.disconnect();
  const measureScriptHeader=()=>{const pinned=getComputedStyle(stickyStack).position==='sticky';paneVideo.style.setProperty('--script-sticky-offset',`${pinned?stickyStack.getBoundingClientRect().height:0}px`);};
  measureScriptHeader();
  paneVideo._scriptHeaderObserver=new ResizeObserver(measureScriptHeader);
  paneVideo._scriptHeaderObserver.observe(stickyStack);
  const scrollBox=paneVideo.closest('.p-scroll'), markStuck=()=>{const sb=getComputedStyle(scrollBox).overflowY==='visible'?null:scrollBox;const top=sb?sb.getBoundingClientRect().top:0;stickyStack.classList.toggle('stuck',stickyStack.getBoundingClientRect().top<=top+.5&&(sb?sb.scrollTop:scrollY)>0);};
  if(!scrollBox._stuckWatch){scrollBox._stuckWatch=true;scrollBox.addEventListener('scroll',()=>paneVideo.querySelector('.v7-scenes')&&paneVideo._markStuck?.(),{passive:true});addEventListener('scroll',()=>paneVideo._markStuck?.(),{passive:true});}
  paneVideo._markStuck=markStuck; markStuck();
};

// Initial loading: the storyboard hasn't come back yet, so nothing may reveal how many scenes there are
const initialLoad = (v) => !!v && !v.finalizing && v.scenes.some(sc => sc.state === 'first');
const skelThumbs = () => Array.from({ length: 12 }, () => `<span class="vthumb vt-skel-th" aria-hidden="true"><span class="vt-img"><span class="vt-load" style="--ld:${ldPhase()}"></span></span></span>`).join('');
const skelRows = () => Array.from({ length: Math.max(8, V()?.scenes?.length || 0) }, () => `<div class="v10-row v10-row-skel" aria-hidden="true"><div class="v10-meta"><span class="v10-skel vs-skel-h" style="--ld:${ldPhase()}"><i></i></span></div><div class="v10-text"><span class="v10-skel" style="--ld:${ldPhase()}"><i></i><i></i><i></i></span></div></div>`).join('');
const pendingSceneLabel = (v, sc) => {
  if(vidReady(v)) return '';
  if(v.finalizing || sc.state === 'gen') return 'Generating…';
  if(['first','audio'].includes(sc.state)) return 'Audio & visuals pending';
  if(sc.state === 'layout') return 'Layout pending';
  const lip = ['avatar','mixed'].includes(sc.kind) && !sc.lipReady;
  const motion = !sc.assetReady && ['graphic','mixed'].includes(sc.kind);
  if(lip && motion) return 'Animation & lip-sync not generated';
  if(lip) return 'Lip-sync not generated';
  if(motion) return 'Animation not generated';
  if(!sc.assetReady && sc.kind==='clip') return 'Video footage not generated';
  return !sc.assetReady ? 'Motion not generated' : '';
};
const renderPlayer = () => {
  const v = V(), vp = $('#vp'); if (!v || !vp) return;
  const ready = !v.finalizing;
  const layer = (sc, i) => {
    const take = sc.take;
    const early=['first','audio','layout','gen'].includes(sc.state);
    const media = early ? `<div class="vp-media vt-load" style="--ld:${ldPhase()}" aria-label="Loading scene">${sc.state==='layout'?rawHTML(sc):''}</div>` : v.made || sc.assetReady ? `<video class="vp-media" src="${ABC_SOURCE}" poster="${sc.art.img}" muted playsinline preload="metadata"></video>` : `<img class="vp-media" src="${sc.art.img}" alt="">`;   // the sample plays its source video once a scene is generated
    const notice = early || v.finalizing ? '' : vidNote(v, i);
    const rv = revealOf(sc), rvAttr = rv && rv.from === 'load' ? `vp-media vt-reveal load soft" style="animation-delay:-${rv.age}ms` : rv && rv.from === 'lay' ? `vp-media vt-reveal lay" style="animation-delay:-${rv.age}ms` : '';
    const mediaOut = rvAttr ? `<div class="vp-media vt-load" style="--ld:${ldPhase()}" aria-hidden="true">${rv.from === 'lay' ? `<img class="vt-raw" src="${sc.art.img || sc.art.poster || ''}" alt="" data-shown>` : ''}</div>${media.replace('class="vp-media"', `class="${rvAttr}"`)}` : media;
    return `<div class="vp-l${sc.state !== 'idle' ? ' '+sc.state : ''}" data-l="${i}">
      ${mediaOut}${notice ? `<span class="vv-prev vv-prev-only vv-note${v.noticeOff?' off':''}" role="note"><button type="button" class="ni" data-opennotice aria-label="${esc(notice.t)}" ${v.noticeOff?'':'tabindex="-1"'}>${INFO_IC}</button><span class="nt">${notice.k === 'ed' ? '<span class="ntag">Edited</span>' : ''}${esc(notice.t)}</span><button type="button" class="nx" data-closenotice aria-label="Collapse" ${v.noticeOff?'tabindex="-1"':''}>${XS}</button></span>` : ''}<div class="vp-tint" style="background:${tintOf(take.look)}"></div>
      <div class="vp-ost"></div>${sc.state === 'gen' ? `<div class="vp-updcover" role="status"><div class="aurora-content"><svg class="aurora-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3Q21 18 37 20Q21 22 20 37Q18 22 3 20Q18 18 20 3Z" fill="currentColor"/></svg><span class="aurora-message">Updating scene ${i + 1}</span></div></div>` : ''}</div>`;
  };
  // One loader covers the player while Turbo makes the scenes, and again while it generates the final video.
  // The thumbnails still show each scene's progress.
  const building = !v.finalizing && v.scenes.some(sc => ['first','audio','layout'].includes(sc.state));
  let cover = '';
  const AURORA_MSG = { first: 'Preparing preview', audio: 'Preparing preview', layout: 'Preparing preview' };
  const auroraHTML = (msg, outAge) => `<div class="vp-cover aurora-loading${outAge != null ? ' aurora-out' : ''}" role="status" aria-live="polite"${outAge != null ? ` style="animation-delay:-${outAge}ms"` : ''}><div class="aurora-glow aurora-warm" aria-hidden="true"></div><div class="aurora-glow aurora-cool" aria-hidden="true"></div><div class="aurora-glow aurora-soft" aria-hidden="true"></div><div class="aurora-content"><svg class="aurora-icon" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3Q21 18 37 20Q21 22 20 37Q18 22 3 20Q18 18 20 3Z" fill="currentColor"/></svg><span class="aurora-message">${esc(msg)}</span></div></div>`;
  if (building || v.finalizing) {
    v._auroraMsg = v.finalizing ? (v.finalPhase || 'Generating your video') : AURORA_MSG[['first', 'audio', 'layout'].find(st => v.scenes.some(sc => sc.state === st))]; v._auroraOut = null;
    cover = auroraHTML(v._auroraMsg);
  } else if (v._auroraMsg) {   // Remotion preview ready: the layer fades out over 500ms, revealing the playable preview
    const now = document.timeline.currentTime; if (v._auroraOut == null) v._auroraOut = now;
    const age = Math.round(now - v._auroraOut);
    if (age < 500) { cover = auroraHTML(v._auroraMsg, age); setTimeout(() => { if (alive(v) && v._auroraMsg) renderPlayer(); }, 520 - age); }
    else { v._auroraMsg = null; v._auroraOut = null; }
  }
  // Controls stay hidden until every scene has rendered (and while the final video renders), then fade in
  const uiReady = !v.finalizing && v.scenes.every(sc => !['first','audio','layout'].includes(sc.state));
  if (!uiReady) v._uiAt = null; else if (v._uiAt === null) v._uiAt = performance.now();
  const uiAge = v._uiAt ? performance.now() - v._uiAt : Infinity;
  const uiCls = !uiReady ? ' ui-off' : uiAge < 700 ? ' ui-in' : '', uiSty = uiReady && uiAge < 700 ? ` style="animation-delay:-${Math.round(uiAge)}ms"` : '';
  vp.classList.toggle('prep', !uiReady);
  vp.innerHTML = `
    <div class="vp-stage">${v.scenes.map(layer).join('')}</div>
    ${uiReady ? `<button type="button" class="vp-editbtn" data-vpedit aria-label="Edit the scene on screen" title="Edit scene">${WAND}<span>Edit scene</span></button>` : ''}
    <div class="vp-ui${uiCls}"${uiSty} ${uiReady ? '' : 'aria-hidden="true" inert'}>
      <div class="vp-segs">${v.scenes.map((sc, i) => `<button type="button" class="vp-seg${sc.state === 'gen' ? ' gen' : ''}" data-seek="${i}" aria-label="Play from ${sceneName(i)}" ${ready ? '' : 'disabled'}><i></i></button>`).join('')}</div>
      <div class="vp-bar${vidSlides(v) ? ' vs-slides' : ''}">${vidSlides(v) ? vidNav(v) : ''}
        <button type="button" class="vp-btn" data-play aria-label="${v.playing ? 'Pause' : 'Play'}" ${ready ? '' : 'disabled'}>${v.playing ? BIG_PAUSE : BIG_PLAY}</button>
        <span class="vp-time"></span><span class="vp-sp"></span>
        <button type="button" class="vp-btn sm" data-mute aria-label="${v.muted ? 'Turn narration on' : 'Mute narration'}" title="Audio">${v.muted ? VOL_OFF : VOL_ON}</button>
        <input type="range" class="vp-vol" min="0" max="100" style="--vv:${v.muted ? 0 : Math.round(v.vol * 100)}%" value="${v.muted ? 0 : Math.round(v.vol * 100)}" aria-label="Audio volume">
        <button type="button" class="vp-btn sm" data-full aria-label="Full screen" title="Full screen">${FULL}</button>
      </div>
    </div>${cover}`;
  // The aurora keeps drifting across re-renders: its glows follow the page clock instead of restarting
  const au = vp.querySelector(':scope > .aurora-loading:not(.aurora-out)');
  const pinAu = () => { if (!au?.isConnected) return; au.querySelectorAll('.aurora-glow').forEach(g => g.getAnimations().forEach(a => { a.startTime = 0; })); };
  if (au) { pinAu(); requestAnimationFrame(pinAu); }
  v.quiet = v.at; v.at = -1; paint();   // a re-render keeps the sound going
};

const thumbHTML = (sc, i) => {
  const v = V(), first = ['first','audio','layout'].includes(sc.state), gen = sc.state === 'gen';
  const take = sc.take, src = sc.art.img;
  const img = sc.state === 'audio' ? (revealOf(sc), `<span class="vt-ph" aria-hidden="true"></span>`)   // Storyboard ready: a plain placeholder, no scene name while loading
    : first ? (revealOf(sc), `<span class="vt-load" style="--ld:${ldPhase()}" aria-hidden="true">${sc.state === 'layout' ? rawHTML(sc) : ''}</span>`)
    : (() => { const rv = revealOf(sc); return `${rv && ['load', 'lay'].includes(rv.from) ? `<span class="vt-load" style="--ld:${ldPhase()}" aria-hidden="true">${rv.from === 'lay' ? `<img class="vt-raw" src="${src}" alt="" data-shown>` : ''}</span>` : ''}<img src="${src}" alt=""${rv ? ` class="vt-reveal ${rv.from}"` : ''} style="filter:${filterOf(take.look)};transform:${take.look.flip ? 'scaleX(-1)' : 'none'}${rv ? `;animation-delay:-${rv.age}ms` : ''}">`; })();
  const pending = pendingSceneLabel(v, sc);
  // The number badge says which scene it is; what is still pending is in the tooltip and the label
  const editing = isMarked(v,i);
  return `<button type="button" role="listitem" class="vthumb${i === v.sel ? ' sel' : ''}${gen ? ' gen' : ''}${editing ? ' editing' : ''}" data-sc="${i}" aria-current="${i === v.sel}" aria-label="${sceneName(i)}: ${esc(sc.title)}${pending ? ', '+esc(pending) : ''}${editing ? ', editing' : ''}">
    <span class="vt-img">${img}<span class="vt-num" aria-hidden="true">${i + 1}</span>${editing ? '<span class="vt-edit" aria-hidden="true">Editing</span>' : ''}${['first','audio'].includes(sc.state) ? '' : `<span class="vt-dur">${fmtT(sc.dur)}</span>`}${v.scenes.every(x=>x.state==='idle') && !v.finalizing ? `<span class="vt-editbtn" role="button" tabindex="-1" data-editthumb="${i}" aria-label="Edit ${sceneName(i)}">${WAND}</span>` : ''}</span></button>`;
};
const renderThumbs = () => { const v = V(), el = $('#vThumbs'); if (!v || !el) return; const left=el.scrollLeft; el.innerHTML = initialLoad(v) ? skelThumbs() : v.scenes.map(thumbHTML).join(''); el.setAttribute('aria-busy', String(initialLoad(v))); el.scrollLeft=left;
  const count = v.scenes.filter(s => s.state === 'idle').length;
  if (S?.demoBrief) return;   // still at the project brief: no storyboard yet
  renderActions(v, count);
};
