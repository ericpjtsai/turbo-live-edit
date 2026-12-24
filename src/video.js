// ───────── Video: storyboard → generation → live editing, one scene at a time ─────────
// After the brief is confirmed, Turbo splits it into scenes (storyboard), generates them, and then every
// change re-renders only the scene it touches. Each re-render is kept as a version, so any edit can be undone.
// S.video = { scenes, sel, at, t, playing, status: 'board' | 'rendering' | 'ready', editing, open, inline, vol, muted, captions, speed }
// scene  = { title, dur, art: {img} | {video, poster}, versions: [{script, onscreen, imagePrompt, look, note}], cur, draft, state: 'idle' | 'first' | 'gen' }
const paneVideo = $('#paneVideo');
const GEN_MS = 4200, FIRST_MS = 1100, FIRST_STEP = 450;   // simulated render times: one scene, first render
const two = (n) => String(n).padStart(2, '0');
const sceneName = (i) => `Scene ${two(i + 1)}`;
// Loading shimmer: every loader shares one clock, so re-renders never restart or jump the loop
const ldPhase = () => `-${((performance.now() / 1000) % 5).toFixed(3)}s`;
const REVEAL_MS = 1800;
// Layout stage: the scene's picture (image, video or avatar) is ready; the Remotion layout is still being written, so its wireframe sits on top
const rawHTML = (sc, kind, small) => { const age = Math.round(performance.now() - (sc._layAt || 0)); return `<img class="vt-raw" src="${sc.art.img || sc.art.poster || ''}" alt=""${age < 600 ? ` style="animation-delay:-${age}ms"` : ' data-shown'}>`; };   // Assets ready: the raw picture only, no layout wireframe
const revealOf = (sc) => {
  const ld = ['first','audio'].includes(sc.state) ? 'load' : sc.state === 'layout' ? 'lay' : sc.state === 'gen' ? 'gen' : '';
  if (ld) { sc._ld = ld; return null; }
  if (sc._ld) { sc._rvFrom = sc._ld; sc._ld = ''; sc._rv = performance.now(); }
  const age = sc._rv ? performance.now() - sc._rv : Infinity;
  return age < REVEAL_MS ? { age: Math.round(age), from: sc._rvFrom } : null;
};
const INFO_IC = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3C7.02944 3 3 7.02944 3 12C3 16.9706 7.02944 21 12 21C16.9706 21 21 16.9706 21 12C21 7.02944 16.9706 3 12 3ZM1.5 12C1.5 6.20101 6.20101 1.5 12 1.5C17.799 1.5 22.5 6.20101 22.5 12C22.5 17.799 17.799 22.5 12 22.5C6.20101 22.5 1.5 17.799 1.5 12Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/><path d="M13.0263 7.38158C13.0263 7.9484 12.5668 8.4079 12 8.4079C11.4332 8.4079 10.9737 7.9484 10.9737 7.38158C10.9737 6.81476 11.4332 6.35526 12 6.35526C12.5668 6.35526 13.0263 6.81476 13.0263 7.38158Z" fill="currentColor"/><path d="M9.40283 10.4605C9.40283 10.0463 9.73862 9.71053 10.1528 9.71053H12.2055C12.6197 9.71053 12.9555 10.0463 12.9555 10.4605V17.6447C12.9555 18.059 12.6197 18.3947 12.2055 18.3947C11.7913 18.3947 11.4555 18.059 11.4555 17.6447V11.2105H10.1528C9.73862 11.2105 9.40283 10.8747 9.40283 10.4605Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const WAND = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M20.2419 3.75808C19.5645 3.08064 18.4661 3.08064 17.7887 3.75808L16.0775 5.46927L18.5307 7.92251L20.2419 6.21132C20.9194 5.53388 20.9194 4.43552 20.2419 3.75808ZM17.4701 8.98317L15.0168 6.52994L3.94863 17.5981L3.42431 20.5757L6.40186 20.0514L17.4701 8.98317ZM16.728 2.69742C17.9913 1.43419 20.0394 1.43419 21.3026 2.69742C22.5658 3.96065 22.5658 6.00875 21.3026 7.27198L7.29524 21.2793C7.18637 21.3882 7.04662 21.4609 6.89498 21.4876L2.63008 22.2386C2.38915 22.2811 2.14266 22.2033 1.96968 22.0303C1.7967 21.8573 1.71895 21.6109 1.76137 21.3699L2.51238 17.105C2.53909 16.9534 2.61181 16.8136 2.72069 16.7048L16.728 2.69742Z"/></svg>';
const isMarked = (v, i) => (v?.targets||[]).includes(i) || v?.pendDraft === i || !!(v?.pending||[]).some(p => p.i === i);
const fmtT = (x) => { x = Math.max(0, Math.round(x)); return `${Math.floor(x / 60)}:${two(x % 60)}`; };
const V = () => S?.video || null;
const verOf = (sc) => sc.versions[sc.cur];
const totalOf = (v) => v.scenes.reduce((n, s) => n + s.dur, 0);
const startOf = (v, i) => v.scenes.slice(0, i).reduce((n, s) => n + s.dur, 0);
const sceneAt = (v, t) => { let acc = 0; for (let i = 0; i < v.scenes.length; i++) { acc += v.scenes[i].dur; if (t < acc) return i; } return v.scenes.length - 1; };
const SCENE_ART = (id) => (window.SCENE_MEDIA || {})[id]?.poster || `scenes/${id}.jpg`;
const ARROW = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14.395 4.71745C14.6891 4.42579 15.164 4.42778 15.4556 4.7219L22.0325 11.3541C22.3189 11.6429 22.323 12.1073 22.0417 12.401L15.4648 19.2687C15.1783 19.5679 14.7035 19.5782 14.4043 19.2917C14.1052 19.0052 14.0949 18.5304 14.3814 18.2313L19.7433 12.6322H2.5C2.08579 12.6322 1.75 12.2965 1.75 11.8822C1.75 11.468 2.08579 11.1322 2.5 11.1322H19.7L14.3905 5.7781C14.0989 5.48399 14.1009 5.00912 14.395 4.71745Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const XS = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19.4698 3.46978C19.7627 3.17689 20.2374 3.17689 20.5303 3.46978C20.8231 3.76269 20.8232 4.23749 20.5303 4.53033L13.0606 12.0001L20.5303 19.4698C20.8231 19.7627 20.8232 20.2375 20.5303 20.5303C20.2375 20.8232 19.7627 20.8231 19.4698 20.5303L12.0001 13.0606L4.53033 20.5303C4.23749 20.8232 3.76269 20.8231 3.46978 20.5303C3.17689 20.2374 3.17689 19.7627 3.46978 19.4698L10.9395 12.0001L3.46978 4.53033C3.17689 4.23744 3.17689 3.76268 3.46978 3.46978C3.76268 3.17689 4.23744 3.17689 4.53033 3.46978L12.0001 10.9395L19.4698 3.46978Z" fill="currentColor"/></svg>';
const PENCIL = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20.2419 3.75808C19.5645 3.08064 18.4661 3.08064 17.7887 3.75808L16.0775 5.46927L18.5307 7.92251L20.2419 6.21132C20.9194 5.53388 20.9194 4.43552 20.2419 3.75808ZM17.4701 8.98317L15.0168 6.52994L3.94863 17.5981L3.42431 20.5757L6.40186 20.0514L17.4701 8.98317ZM16.728 2.69742C17.9913 1.43419 20.0394 1.43419 21.3026 2.69742C22.5658 3.96065 22.5658 6.00875 21.3026 7.27198L7.29524 21.2793C7.18637 21.3882 7.04662 21.4609 6.89498 21.4876L2.63008 22.2386C2.38915 22.2811 2.14266 22.2033 1.96968 22.0303C1.7967 21.8573 1.71895 21.6109 1.76137 21.3699L2.51238 17.105C2.53909 16.9534 2.61181 16.8136 2.72069 16.7048L16.728 2.69742Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const COPY = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="5" y="5" width="9" height="9" rx="1.5"/><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"/></svg>';
const SPARK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2.1 2.1M10.5 10.5l2.1 2.1M3.4 12.6l2.1-2.1M10.5 5.5l2.1-2.1"/></svg>';
const CHECK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6.5 12 13 4.5"/></svg>';
const BIG_PLAY = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 5.9719C5 4.45976 6.7172 3.51199 8.09682 4.26268L18.9579 10.1725C20.3337 10.9212 20.3506 12.8032 18.9884 13.574L8.12733 19.7203C6.74787 20.5009 5 19.5551 5 18.028V5.9719Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const BIG_PAUSE = '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>';
const VOL_ON = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15.1061 1.81793C15.3729 1.93999 15.5441 2.2065 15.5441 2.49998V21.5C15.5441 21.7935 15.3729 22.06 15.1061 22.182C14.8392 22.3041 14.5256 22.2593 14.3036 22.0673L7.75309 16.4038H4C2.75736 16.4038 1.75 15.3965 1.75 14.1538V9.84613C1.75 8.60349 2.75736 7.59613 4 7.59613H7.75309L14.3036 1.93263C14.5256 1.74069 14.8392 1.69587 15.1061 1.81793ZM14.0441 4.13988L8.52288 8.91348C8.38661 9.0313 8.21249 9.09613 8.03235 9.09613H4C3.58579 9.09613 3.25 9.43192 3.25 9.84613V14.1538C3.25 14.568 3.58579 14.9038 4 14.9038H8.03235C8.21249 14.9038 8.38661 14.9687 8.52288 15.0865L14.0441 19.8601V4.13988Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/><path d="M18.0913 5.41482C18.3332 5.07862 18.8019 5.00222 19.1381 5.24417C21.0245 6.60174 22.25 8.8775 22.25 11.4412C22.25 14.0048 21.0245 16.2806 19.1381 17.6381C18.8019 17.8801 18.3332 17.8037 18.0913 17.4675C17.8493 17.1313 17.9257 16.6626 18.2619 16.4206C19.756 15.3454 20.75 13.523 20.75 11.4412C20.75 9.35927 19.756 7.53691 18.2619 6.46166C17.9257 6.21971 17.8493 5.75102 18.0913 5.41482Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';
const VOL_OFF = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M2.5 6h2.5l3.5-3v10L5 10H2.5z"/><path d="M11 6l3 4M14 6l-3 4"/></svg>';
const FULL = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M1.5 5.5C1.5 4.25736 2.50736 3.25 3.75 3.25H20.25C21.4926 3.25 22.5 4.25736 22.5 5.5V18.5C22.5 19.7426 21.4926 20.75 20.25 20.75H3.75C2.50736 20.75 1.5 19.7426 1.5 18.5V5.5ZM3.75 4.75C3.33579 4.75 3 5.08579 3 5.5V18.5C3 18.9142 3.33579 19.25 3.75 19.25H20.25C20.6642 19.25 21 18.9142 21 18.5V5.5C21 5.08579 20.6642 4.75 20.25 4.75H3.75ZM15.3099 6.5C15.3099 6.08579 15.6457 5.75 16.0599 5.75H19.25C19.6642 5.75 20 6.08579 20 6.5V9.78125C20 10.1955 19.6642 10.5312 19.25 10.5312C18.8358 10.5312 18.5 10.1955 18.5 9.78125V8.18402L14.7517 11.5575C14.4438 11.8346 13.9696 11.8096 13.6925 11.5017C13.4154 11.1938 13.4404 10.7196 13.7483 10.4425L17.2955 7.25H16.0599C15.6457 7.25 15.3099 6.91421 15.3099 6.5ZM10.3075 12.4983C10.5846 12.8062 10.5596 13.2804 10.2517 13.5575L6.70447 16.75H8.15273C8.56694 16.75 8.90273 17.0858 8.90273 17.5C8.90273 17.9142 8.56694 18.25 8.15273 18.25H4.75C4.33579 18.25 4 17.9142 4 17.5V13.9663C4 13.5521 4.33579 13.2163 4.75 13.2163C5.16421 13.2163 5.5 13.5521 5.5 13.9663V15.816L9.24828 12.4425C9.55616 12.1654 10.0304 12.1904 10.3075 12.4983Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>';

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
const FRAMES = [{ s: 1.02, x: 50, y: 50 }, { s: 1.16, x: 30, y: 45 }, { s: 1.16, x: 70, y: 55 }, { s: 1.32, x: 50, y: 42 }];
const FX = { darker: 'brightness(.68) contrast(1.08)', brighter: 'brightness(1.16)', warmer: 'sepia(.28) saturate(1.15)', mono: 'grayscale(1)', vivid: 'saturate(1.45)', muted: 'saturate(.55)' };
const TINT = { red: 'rgba(214, 40, 40, .34)', cooler: 'rgba(70, 120, 200, .26)' };
const mergeLook = (look, adds, newTake) => {
  const fx = new Set(look.fx);
  let frame = look.frame, flip = look.flip;
  adds.forEach(k => {
    if (k === 'closer') frame = 3; else if (k === 'wider') frame = 0; else if (k === 'flip') flip = !flip;
    else { if (OPPOSITE[k]) fx.delete(OPPOSITE[k]); fx.add(k); }
  });
  if (newTake && !adds.some(k => ['closer', 'wider', 'flip'].includes(k))) frame = frame === 3 ? 1 : (frame + 1) % 3;
  return { fx: [...fx], frame, flip };
};
const filterOf = (look) => look.fx.map(k => FX[k]).filter(Boolean).join(' ') || 'none';
const tintOf = (look) => look.fx.map(k => TINT[k]).find(Boolean) || 'transparent';

// ── Sample project: the ABC Company payroll explainer the page opens on (src/main.js) ──
const ABC_SOURCE = (window.SCENE_MEDIA || {})['abc-payroll']?.video || 'scenes/abc-payroll.mp4';   // the sample video's source
const abcAudio = new Audio(ABC_SOURCE); abcAudio.preload='metadata';
const syncAbcAudio = (v, force=false) => { if(!v?.demo || !v.playing || v.muted || ['first','audio'].includes(v.scenes[sceneAt(v,Math.min(v.t,totalOf(v)-.001))]?.state)){abcAudio.pause();return;} if(force || Math.abs(abcAudio.currentTime-v.t)>.65) abcAudio.currentTime=v.t; abcAudio.volume=v.vol; abcAudio.playbackRate=v.speed; if(abcAudio.paused)abcAudio.play().catch(()=>{}); };
const DEMO = {"prompt": "Create an employee explainer for ABC Company on payroll and total rewards, using a presenter, animated graphics and workplace footage.", "music": "Original video soundtrack (mixed)", "scenes": [{"title": "Total rewards", "dur": 10, "kind": "mixed", "script": "At ABC Company, our total rewards approach is market-competitive, fiscally responsible, and compliant. It covers your pay, how your work is valued, and our health and welfare programs.", "onscreen": "Total rewards\nMarket-competitive\nFiscally responsible\nCompliant\nCovers: how you're paid, how work is valued, health & welfare programs", "imagePrompt": "Source video frame: Total rewards; mixed composition.", "art": "abc01"}, {"title": "Your classification sets your pay rules", "dur": 12.916667, "kind": "graphic", "script": "Your employee classification determines your pay rules. Exempt employees receive a fixed salary and are not eligible for overtime. Non-exempt employees are eligible for minimum wage and overtime pay.", "onscreen": "Your classification sets your pay rules\nFLSA = Fair Labor Standards Act\nExempt (salaried): fixed salary, not eligible for overtime\nNon-exempt (hourly / salaried): minimum wage, overtime pay", "imagePrompt": "Source video frame: Your classification sets your pay rules; graphic composition.", "art": "abc02"}, {"title": "Worker categories", "dur": 5.416665999999999, "kind": "clip", "script": "Our worker categories include regular full-time and part-time employees, interns, and per diem or on-call workers.", "onscreen": "Worker categories\nRegular full-time: 30+ hrs/week, full benefits\nRegular part-time: under 30 hrs/week, statutory benefits, 401(k), pro-rated PTO (paid time off)\nIntern: fixed-term, paid hourly, generally ineligible for benefits\nPer diem / on-call: no guaranteed hours, ineligible for benefits\nExempt pay: improper deductions are reimbursed", "imagePrompt": "Source video frame: Worker categories; clip composition.", "art": "abc03"}, {"title": "Salary band", "dur": 8.916667, "kind": "mixed", "script": "Each salary band has three reference points: a minimum, a midpoint, and a maximum.", "onscreen": "Salary band\nMinimum \u2192 Midpoint \u2192 Maximum\nNew-hire placement: between minimum and midpoint\nMerit increase: annual, Q1 review cycle, not guaranteed\nBands set by annual market benchmarking and internal equity", "imagePrompt": "Source video frame: Salary band; mixed composition.", "art": "abc04"}, {"title": "Bonuses", "dur": 10.25, "kind": "clip", "script": "Eligible roles may receive annual performance bonuses. Spot bonuses of up to five hundred dollars are also available.", "onscreen": "Bonuses\nAnnual performance bonus (eligible roles): company EBITDA + individual KPIs\nSpot bonus: up to $500, discretionary, taxable\nEBITDA = earnings before interest, taxes, depreciation and amortization\nKPIs = key performance indicators", "imagePrompt": "Source video frame: Bonuses; clip composition.", "art": "abc05"}, {"title": "Shift differentials", "dur": 7.25, "kind": "graphic", "script": "Second shift adds one dollar and fifty cents per hour, third shift adds two dollars and fifty cents, and weekend shifts add three dollars.", "onscreen": "Shift differentials: non-exempt only\nAdded to base rate, per hour\nSecond shift (evening): +$1.50/hr\nThird shift (overnight): +$2.50/hr\nWeekend (Saturday & Sunday): +$3.00/hr", "imagePrompt": "Source video frame: Shift differentials; graphic composition.", "art": "abc06"}, {"title": "How your time counts", "dur": 9.583332999999996, "kind": "mixed", "script": "Here is how your time counts. We use a five-minute grace period and round time to the nearest quarter hour. Break rules also apply.", "onscreen": "How your time counts\n\u00b15 minutes grace around your shift\nRounded to the nearest quarter-hour: 8:07 \u2192 8:00, 8:08 \u2192 8:15\n6+ hours worked (non-exempt): clock out for a 30-minute unpaid meal break", "imagePrompt": "Source video frame: How your time counts; mixed composition.", "art": "abc07"}, {"title": "Overtime rate", "dur": 5.0, "kind": "graphic", "script": "Overtime is paid at one and a half times the regular rate for hours over forty in a workweek.", "onscreen": "Overtime rate: 1.5\u00d7\nHours over 40 in a workweek\nNon-discretionary bonuses are included in the regular rate", "imagePrompt": "Source video frame: Overtime rate; graphic composition.", "art": "abc08"}, {"title": "Payroll corrections and remote work", "dur": 9.25, "kind": "clip", "script": "Payroll corrections cover both underpayments and overpayments. Be sure to review the rules that apply to remote work as well.", "onscreen": "Payroll corrections & remote work\nUnderpayment: corrected immediately or on the next payroll\nOverpayment: may be recouped on a reasonable repayment schedule\nRemote: live and work in registered states\n30 days' prior HR approval to relocate", "imagePrompt": "Source video frame: Payroll corrections and remote work; clip composition.", "art": "abc09"}, {"title": "Benefits timeline", "dur": 10.875, "kind": "mixed", "script": "Our benefits timeline includes the day-thirty milestone and open enrollment in November. We also offer healthcare and dependent care flexible spending accounts.", "onscreen": "Benefits timeline\nDay 30: eligible on the 1st of the following month\nNovember: open enrollment, effective Jan 1\nHealthcare FSA: $637 carryover\nDependent care FSA: up to $5,000 per household, no rollover\nFSA = Flexible Spending Account", "imagePrompt": "Source video frame: Benefits timeline; mixed composition.", "art": "abc10"}, {"title": "Wellness", "dur": 7.416667000000004, "kind": "clip", "script": "Our wellness program includes a fifty-dollar monthly wellness benefit, along with an employee assistance program.", "onscreen": "Wellness\n$50/month gym stipend (taxable fringe benefit)\nEAP: free, confidential counseling, up to 5 sessions per issue\nEAP = Employee Assistance Program", "imagePrompt": "Source video frame: Wellness; clip composition.", "art": "abc11"}, {"title": "401(k) and tuition reimbursement", "dur": 13.75, "kind": "graphic", "script": "Our 401(k) plan is offered through Fidelity, with traditional and Roth options. Tuition reimbursement is available up to five thousand two hundred and fifty dollars per year.", "onscreen": "401(k) via Fidelity: Traditional or Roth, catch-up contributions at 50+\nTuition reimbursement: up to $5,250 per year\nBy grade: A 100%, B 80%, C or below 0%\nLeave voluntarily within 12 months \u2192 repay 100%", "imagePrompt": "Source video frame: 401(k) and tuition reimbursement; graphic composition.", "art": "abc12"}, {"title": "Leave of absence", "dur": 5.174999999999997, "kind": "clip", "script": "Leave options include military leave, jury duty, voting, and leave for victims of crime.", "onscreen": "Leave of absence\nMilitary leave (USERRA)\nJury duty: full salary, up to 10 days\nVoting: up to 2 paid hours\nVictims of crime: unpaid, job-protected", "imagePrompt": "Source video frame: Leave of absence; clip composition.", "art": "abc13"}, {"title": "How long records are kept", "dur": 6.658332999999999, "kind": "graphic", "script": "Payroll records, tax records, and benefits and ERISA records are subject to record retention rules.", "onscreen": "How long records are kept (minimum)\nPayroll records: at least 3 years\nTax records: at least 4 years\nBenefits/ERISA records: at least 6 years\nERISA = Employee Retirement Income Security Act", "imagePrompt": "Source video frame: How long records are kept; graphic composition.", "art": "abc14"}, {"title": "Final notes", "dur": 12.750000000000014, "kind": "mixed", "script": "As a final note, always check the latest rules that apply to your role.", "onscreen": "Final notes: check the latest rules for your role\nHIPAA-compliant, encrypted servers; HR & Finance access only\nNot an employment contract: at-will employment, local/state law prevails", "imagePrompt": "Source video frame: Final notes; mixed composition.", "art": "abc15"}]};

const makeScene = ({ title, dur, script, onscreen, imagePrompt, art, voice }) =>
  ({ title, dur, art, assetType: art.video?'clip':null, versions: [{ script, onscreen, imagePrompt, voice: { style: 'Narrator', speed: 1, ...(voice || {}) }, look: { fx: [], frame: 0, flip: false }, note: 'First version' }], cur: 0, draft: null, hist: [], state: 'idle' });
const newVideo = (scenes, extra = {}) => ({ scenes, sel: 0, at: -1, t: 0, playing: false, status: 'board', editing: null, open: false, inline: null,
  vol: .8, muted: false, musicVol: .35, musicMuted: false, mixOpen: false, captions: true, speed: 1, menu: false, exporting: false, legacy: false, ...extra });

// ── Timers belong to one video; replacing the video stops them ──
let vRaf = 0, vLast = 0;
const alive = (v) => !!v && S?.video === v;
const stopVideo = () => { stopVideoMusic(); const v = V(); if (v) v.playing = false; cancelAnimationFrame(vRaf); vRaf = 0; stopSpeech(); clearInterval(listenTimer); paneVideo.querySelectorAll('video').forEach(x => x.pause()); };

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
  if(v.finalReady) return '';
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
  const total = totalOf(v), ready = !v.finalizing;
  vp.classList.add('no-cap');
  const layer = (sc, i) => {
    const ver = verOf(sc), F = FRAMES[ver.look.frame] || FRAMES[0];
    const early=['first','audio','layout','gen'].includes(sc.state);
    const kind=sc.kind||'clip';
    const media = !early && vsSlides(v) && ((v.vids || []).length || (v.finalReady && v.legacy)) ? `<img class="vp-media" src="${sc.art.img || sc.art.poster || ''}" alt="">` : v.demo && !early && (v.finalReady||sc.assetReady) ? `<video class="vp-media" src="${ABC_SOURCE}" poster="${sc.art.img}" muted playsinline preload="metadata"></video>` : early ? `<div class="vp-media vt-load" style="--ld:${ldPhase()}" aria-label="Loading scene">${sc.state==='layout'?rawHTML(sc,kind):''}</div>` : sc.kind==='clip' && sc.assetReady ? `<video class="vp-media" src="${ABC_SOURCE}" poster="${sc.art.img}" muted loop playsinline preload="metadata"></video>` : sc.art.video ? `<video class="vp-media" src="${sc.art.video}" poster="${sc.art.poster||''}" muted loop playsinline preload="metadata"></video>` : `<img class="vp-media" src="${sc.art.img}" alt="">`;
    const frozen = v.demo && !early && sc.assetReady && !sc.lipReady && ['avatar','mixed'].includes(kind) && !v.finalReady ? `<img class="v8-frozen-avatar" src="${sc.art.img}" alt="Static presenter" aria-hidden="true">` : '';
    const notice = early || v.finalizing ? '' : vsNote(v, i);   // a strip, not a Draft tag   // only "Preview" while the video is a draft; no version name or history menu (that design is on eric/v4-versioning-draft-design)
    const rv = revealOf(sc), rvAttr = rv && rv.from === 'load' ? `vp-media vt-reveal load soft" style="animation-delay:-${rv.age}ms` : rv && rv.from === 'lay' ? `vp-media vt-reveal lay" style="animation-delay:-${rv.age}ms` : '';
    const mediaOut = rvAttr ? `<div class="vp-media vt-load" style="--ld:${ldPhase()}" aria-hidden="true">${rv.from === 'lay' ? `<img class="vt-raw" src="${sc.art.img || sc.art.poster || ''}" alt="" data-shown>` : ''}</div>${media.replace('class="vp-media"', `class="${rvAttr}"`)}` : media;
    const frozenOut = rvAttr && frozen ? frozen.replace('class="v8-frozen-avatar"', `class="v8-frozen-avatar vt-reveal load" style="animation-delay:-${rv.age}ms"`) : frozen;
    return `<div class="vp-l${sc.state !== 'idle' ? ' '+sc.state : ''}" data-l="${i}" style="--ox:${F.x}%;--oy:${F.y}%">
      ${mediaOut}${frozenOut}${notice && notice.k === 'lip' ? `<span class="vv-prev vv-prev-only vv-note${v.noticeOff?' off':''}" role="note"><button type="button" class="ni" data-opennotice aria-label="${esc(notice.t)}" ${v.noticeOff?'':'tabindex="-1"'}>${INFO_IC}</button><span class="nt">${notice.k === 'ed' ? '<span class="ntag">Edited</span>' : ''}${esc(notice.t)}</span><button type="button" class="nx" data-closenotice aria-label="Collapse" ${v.noticeOff?'tabindex="-1"':''}>${XS}</button></span>` : ''}${notice && notice.k !== 'lip'?`<span class="vv-prev vv-prev-only vs-strip vs-${notice.k}" role="status"><span class="vs-ic" aria-hidden="true">${notice.k === 'edited' ? VV_PEN : VS_INFO}</span><span class="vs-t">${notice.t}</span></span>`:''}<div class="vp-tint" style="background:${tintOf(ver.look)}"></div>
      <div class="vp-ost"></div>${sc.state === 'gen' ? `<div class="vp-updcover" role="status"><div class="aurora-content"><svg class="aurora-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M20.3687 5.5001C20.3687 5.5001 21.1541 10.2814 23.1897 12.3197C25.2252 14.358 30 15.1445 30 15.1445C30 15.1445 25.2884 15.6912 23.1897 17.7018C20.9955 19.8039 20.3687 24.7888 20.3687 24.7888C20.3687 24.7888 19.8926 19.7824 17.8149 17.7018C15.7371 15.6213 10.7375 15.1445 10.7375 15.1445C10.7375 15.1445 15.5122 14.358 17.5478 12.3197C19.5834 10.2814 20.3687 5.5001 20.3687 5.5001Z" fill="url(#aurGrad)"/><path d="M10.3881 16.9335C10.3881 16.9335 10.9202 20.1724 12.2991 21.5532C13.678 22.9341 16.9125 23.4668 16.9125 23.4668C16.9125 23.4668 13.7208 23.8371 12.2991 25.1992C10.8127 26.6232 10.3881 30.0001 10.3881 30.0001C10.3881 30.0001 10.0656 26.6086 8.65811 25.1992C7.25063 23.7898 3.86378 23.4668 3.86378 23.4668C3.86378 23.4668 7.09827 22.9341 8.4772 21.5532C9.85613 20.1724 10.3881 16.9335 10.3881 16.9335Z" fill="url(#aurGrad)"/><path d="M8.52437 1.99997C8.52437 1.99997 9.05638 5.23888 10.4353 6.61968C11.8142 8.00049 15.0487 8.53323 15.0487 8.53323C15.0487 8.53323 11.8571 8.90357 10.4353 10.2656C8.94892 11.6896 8.52437 15.0665 8.52437 15.0665C8.52437 15.0665 8.20181 11.675 6.79433 10.2656C5.38686 8.85623 2 8.53323 2 8.53323C2 8.53323 5.2345 8.00049 6.61342 6.61968C7.99235 5.23888 8.52437 1.99997 8.52437 1.99997Z" fill="url(#aurGrad)"/><defs><linearGradient id="aurGrad" x1="2" y1="16" x2="30" y2="16" gradientUnits="userSpaceOnUse"><stop stop-color="#FFBC48"/><stop offset="1" stop-color="#DF5F27"/></linearGradient></defs></svg><span class="aurora-message">Updating scene ${i + 1}</span></div></div>` : ''}</div>`;
  };
  // One loader covers the player while Turbo makes the scenes, and again while it generates the final video.
  // The thumbnails still show each scene's progress.
  const building = !v.finalizing && v.scenes.some(sc => ['first','audio','layout'].includes(sc.state));
  let cover = '';
  const AURORA_MSG = { first: 'Preparing preview', audio: 'Preparing preview', layout: 'Preparing preview' };
  const auroraHTML = (msg, outAge) => `<div class="vp-cover aurora-loading${outAge != null ? ' aurora-out' : ''}" role="status" aria-live="polite"${outAge != null ? ` style="animation-delay:-${outAge}ms"` : ''}><div class="aurora-glow aurora-warm" aria-hidden="true"></div><div class="aurora-glow aurora-cool" aria-hidden="true"></div><div class="aurora-glow aurora-soft" aria-hidden="true"></div><div class="aurora-content"><svg class="aurora-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M20.3687 5.5001C20.3687 5.5001 21.1541 10.2814 23.1897 12.3197C25.2252 14.358 30 15.1445 30 15.1445C30 15.1445 25.2884 15.6912 23.1897 17.7018C20.9955 19.8039 20.3687 24.7888 20.3687 24.7888C20.3687 24.7888 19.8926 19.7824 17.8149 17.7018C15.7371 15.6213 10.7375 15.1445 10.7375 15.1445C10.7375 15.1445 15.5122 14.358 17.5478 12.3197C19.5834 10.2814 20.3687 5.5001 20.3687 5.5001Z" fill="url(#aurGrad)"/><path d="M10.3881 16.9335C10.3881 16.9335 10.9202 20.1724 12.2991 21.5532C13.678 22.9341 16.9125 23.4668 16.9125 23.4668C16.9125 23.4668 13.7208 23.8371 12.2991 25.1992C10.8127 26.6232 10.3881 30.0001 10.3881 30.0001C10.3881 30.0001 10.0656 26.6086 8.65811 25.1992C7.25063 23.7898 3.86378 23.4668 3.86378 23.4668C3.86378 23.4668 7.09827 22.9341 8.4772 21.5532C9.85613 20.1724 10.3881 16.9335 10.3881 16.9335Z" fill="url(#aurGrad)"/><path d="M8.52437 1.99997C8.52437 1.99997 9.05638 5.23888 10.4353 6.61968C11.8142 8.00049 15.0487 8.53323 15.0487 8.53323C15.0487 8.53323 11.8571 8.90357 10.4353 10.2656C8.94892 11.6896 8.52437 15.0665 8.52437 15.0665C8.52437 15.0665 8.20181 11.675 6.79433 10.2656C5.38686 8.85623 2 8.53323 2 8.53323C2 8.53323 5.2345 8.00049 6.61342 6.61968C7.99235 5.23888 8.52437 1.99997 8.52437 1.99997Z" fill="url(#aurGrad)"/><defs><linearGradient id="aurGrad" x1="2" y1="16" x2="30" y2="16" gradientUnits="userSpaceOnUse"><stop stop-color="#FFBC48"/><stop offset="1" stop-color="#DF5F27"/></linearGradient></defs></svg> <span class="aurora-message">${esc(msg)}</span></div></div>`;
  if (building || v.finalizing) {
    v._auroraMsg = v.finalizing ? (v.finalPhase || 'Generating your video') : AURORA_MSG[['first', 'audio', 'layout'].find(st => v.scenes.some(sc => sc.state === st))]; v._auroraOut = null;
    cover = auroraHTML(v._auroraMsg);
  } else if (v._auroraMsg) {   // Remotion preview ready: the layer fades out over 500ms, revealing the playable preview
    const now = document.timeline.currentTime; if (v._auroraOut == null) v._auroraOut = now;
    const age = Math.round(now - v._auroraOut);
    if (age < 500) { cover = auroraHTML(v._auroraMsg, age); setTimeout(() => { if (alive(v) && v._auroraMsg) renderPlayer(); }, 520 - age); }
    else { v._auroraMsg = null; v._auroraOut = null; }
  }
  // Export: off while another export runs, and for videos made before Export existed (until generated again)
  const vvFile = (v.vids || []).find(x => x.file), noDownload = v.finalReady ? '' : vvFile ? `Generate this storyboard to download it. ${vvName(vvFile)} can be downloaded from the versions menu` : 'Generate the video to download it';
  const noExport = !v.finalReady ? 'Generate the video to export it' : v.exporting ? 'Currently exporting video, try again later' : v.legacy ? 'Generate this video again to enable export' : '';
  // Controls stay hidden until every scene has rendered (and while the final video renders), then fade in
  const uiReady = !v.finalizing && v.scenes.every(sc => !['first','audio','layout'].includes(sc.state));
  if (!uiReady) v._uiAt = null; else if (v._uiAt === null) v._uiAt = performance.now();
  const uiAge = v._uiAt ? performance.now() - v._uiAt : Infinity;
  const uiCls = !uiReady ? ' ui-off' : uiAge < 700 ? ' ui-in' : '', uiSty = uiReady && uiAge < 700 ? ` style="animation-delay:-${Math.round(uiAge)}ms"` : '';
  vp.classList.toggle('prep', !uiReady);
  vp.innerHTML = `
    <div class="vp-stage">${v.scenes.map(layer).join('')}</div>
    <div class="vp-cap" aria-live="off"></div>
    ${uiReady ? `<button type="button" class="vp-editbtn" data-vpedit aria-label="Edit the scene on screen">${PENCIL}<span>Edit scene</span></button>` : ''}
    <div class="vp-ui${uiCls}"${uiSty} ${uiReady ? '' : 'aria-hidden="true" inert'}>${v.solo!=null?`<div class="v5-solo">Previewing ${sceneName(v.solo)} <button data-exitsolo>Back to full video</button></div>`:""}
      <div class="vp-segs">${v.scenes.map((sc, i) => v.solo!=null&&v.solo!==i?'':`<button type="button" class="vp-seg${sc.state === 'gen' ? ' gen' : ''}" data-seek="${i}" aria-label="Play from ${sceneName(i)}" ${ready ? '' : 'disabled'}><i></i></button>`).join('')}</div>
      <div class="vp-bar${vsSlides(v) ? ' vs-slides' : ''}">${vsSlides(v) ? vsNav(v) : ''}
        <button type="button" class="vp-btn" data-play aria-label="${v.playing ? 'Pause' : 'Play'}" ${ready ? '' : 'disabled'}>${v.playing ? BIG_PAUSE : BIG_PLAY}</button>
        <span class="vp-time"></span><span class="vp-sp"></span>
        <button type="button" class="vp-btn sm" data-mute aria-label="${v.muted ? 'Turn narration on' : 'Mute narration'}" title="Audio">${v.muted ? VOL_OFF : VOL_ON}</button>
        <input type="range" class="vp-vol" min="0" max="100" style="--vv:${v.muted ? 0 : Math.round(v.vol * 100)}%" value="${v.muted ? 0 : Math.round(v.vol * 100)}" aria-label="Audio volume">
        <div class="vp-mix" ${v.demo?'style="display:none"':''}><button type="button" class="vp-btn sm" data-mix aria-label="Background music settings" aria-expanded="${v.mixOpen}" title="Background music"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>${v.musicMuted || S.answers.music==='No music' ? '<path d="M3 3l18 18"/>' : ''}</svg></button>
        <div class="vp-mix-panel" ${v.mixOpen?'':'hidden'}><strong>Background music</strong><small>${esc(S.answers.music==='No music'?'No music':v.musicName || MUSIC_INFO[S.answers.music]?.[0] || S.answers.music || 'Formally Yours')}</small><label>Volume <input type="range" data-musicvol min="0" max="100" value="${Math.round(v.musicVol*100)}" aria-label="Background music volume" ${S.answers.music==='No music'?'disabled':''}><span data-musicpct>${Math.round(v.musicVol*100)}%</span></label><button type="button" class="pill" data-musicmute aria-pressed="${v.musicMuted}" ${S.answers.music==='No music'?'disabled':''}>${v.musicMuted?'Unmute music':'Mute music'}</button><small>Applies to the entire video.</small></div></div>
        <button type="button" class="vp-btn sm" data-full aria-label="Full screen" title="Full screen">${FULL}</button>
        
      </div>
    </div>${cover}`;
  // Re-renders rebuild the loader; pin its animations to the page clock so the spinner never restarts
  // and the bar carries on sliding from where it was
  const ld = vp.querySelector(':scope > .vp-building');
  const pinLd = () => { if (!ld?.isConnected) return; ld.querySelector('.spin')?.getAnimations().forEach(a => { a.startTime = 0; }); ld.querySelector('.vp-prog i')?.getAnimations().forEach(a => { a.startTime = v._ldAt; }); };
  if (ld) { pinLd(); requestAnimationFrame(pinLd); }
  // The aurora keeps drifting across re-renders: its glows follow the page clock instead of restarting
  const au = vp.querySelector(':scope > .aurora-loading:not(.aurora-out)');
  const pinAu = () => { if (!au?.isConnected) return; au.querySelectorAll('.aurora-glow').forEach(g => g.getAnimations().forEach(a => { a.startTime = 0; })); };
  if (au) { pinAu(); requestAnimationFrame(pinAu); }
  // The fade-out and the video's ease-in follow the moment loading finished, however often the player re-renders
  const pinOut = () => { if (!v._ldOut) return; const o = vp.querySelector(':scope > .vp-building.out'); if (!o?.isConnected) return;
    [o, ...o.querySelectorAll('.vp-prog i')].forEach(el => el.getAnimations().forEach(a => { a.startTime = v._ldOut.at; }));
    vp.querySelector('.vp-stage')?.getAnimations().forEach(a => { a.startTime = v._ldOut.at; }); };
  if (v._ldOut) { vp.classList.add('ld-out'); pinOut(); requestAnimationFrame(pinOut); setTimeout(() => { if (v._ldOut && document.timeline.currentTime - v._ldOut.at > 900) { v._ldOut = null; vp.querySelector(':scope > .vp-building.out')?.remove(); vp.classList.remove('ld-out'); } }, 950); }
  else vp.classList.remove('ld-out');   // again next frame: a loader drawn while its tab was hidden has no animation yet
  v.quiet = v.at; v.at = -1; paint();   // a re-render keeps the narration going
};

const thumbHTML = (sc, i) => {
  const v = V(), board = false, first = ['first','audio','layout'].includes(sc.state), gen = sc.state === 'gen';
  const ver = verOf(sc), src = sc.art.img || sc.art.poster;
  const img = board ? `<span class="vt-ph" aria-hidden="true"></span>`
    : sc.state === 'audio' ? (revealOf(sc), `<span class="vt-ph" aria-hidden="true"></span>`)   // Storyboard ready: a plain placeholder, no scene name while loading
    : first ? (revealOf(sc), `<span class="vt-load" style="--ld:${ldPhase()}" aria-hidden="true">${sc.state === 'layout' ? rawHTML(sc, sc.kind || 'clip', true) : ''}</span>`)
    : (() => { const rv = revealOf(sc); return `${rv && ['load', 'lay'].includes(rv.from) ? `<span class="vt-load" style="--ld:${ldPhase()}" aria-hidden="true">${rv.from === 'lay' ? `<img class="vt-raw" src="${src}" alt="" data-shown>` : ''}</span>` : ''}<img src="${src}" alt=""${rv ? ` class="vt-reveal ${rv.from}"` : ''} style="filter:${filterOf(ver.look)};transform:${ver.look.flip ? 'scaleX(-1)' : 'none'}${rv ? `;animation-delay:-${rv.age}ms` : ''}">`; })();
  const pending = pendingSceneLabel(v, sc);
  // The number badge says which scene it is; what is still pending is in the tooltip and the label
  const editing = isMarked(v,i);
  return `<button type="button" role="listitem" class="vthumb${i === v.sel ? ' sel' : ''}${gen ? ' gen' : ''}${board ? ' board' : ''}${editing ? ' editing' : ''}" data-sc="${i}" aria-current="${i === v.sel}" aria-label="${sceneName(i)}: ${esc(sc.title)}${pending ? ', '+esc(pending) : ''}${editing ? ', editing' : ''}">
    <span class="vt-img">${img}${!v.demo && !first && ver.onscreen ? `<span class="vt-ost">${esc(String(ver.onscreen).split('\n')[0])}</span>` : ''}<span class="vt-num" aria-hidden="true">${i + 1}</span>${editing ? '<span class="vt-edit" aria-hidden="true">Editing</span>' : ''}${['first','audio'].includes(sc.state) ? '' : `<span class="vt-dur">${fmtT(sc.dur)}</span>`}${v.scenes.every(x=>x.state==='idle') && !v.finalizing ? `<span class="vt-editbtn" role="button" tabindex="-1" data-editthumb="${i}" aria-label="Edit ${sceneName(i)}">${WAND}</span>` : ''}</span></button>`;
};
const genSig = (v) => v.scenes.map(sc => { const ver = verOf(sc); return `${sc.cur}/${sc.versions.length}/${ver.script}/${ver.onscreen}/${sc.draft ? 1 : 0}`; }).join('|');
const renderThumbs = () => { const v = V(), el = $('#vThumbs'); if (!v || !el) return; vvSync(v); const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = !!(v.finalReady || v.finalizing || v.vids?.length); /* once there are versions, the versions pill replaces Draft */
  // keep the strip's scroll; renderVideo passes a new, empty strip, which is at 0, and reading it would lay out the page with the card still empty
  const left = el.firstChild ? el.scrollLeft : 0; el.innerHTML = initialLoad(v) ? skelThumbs() : v.scenes.map(thumbHTML).join(''); el.setAttribute('aria-busy', String(initialLoad(v))); if (left) el.scrollLeft = left;
  const count = v.scenes.filter(s => s.state === 'idle').length, summary = $('#vSummary'); const counter=$('#v7-count'); if(counter) counter.textContent=initialLoad(v)?'':`${sceneName(v.sel)} of ${v.scenes.length}`;
  if (S?.demoBrief) { vvActEl().remove(); if (vvSnackNode) vvSnackNode.hidden = true; document.body.classList.remove('vv-legacy'); const g = document.getElementById('vsGen'); if (g) { g.hidden = true; g._h = ''; } document.body.classList.remove('vs-gen-on'); return; }   // still at the project brief: no storyboard yet
  // Main action, at the right end of the tab bar (it never scrolls): Generate video → Rendering… → Download
  const act = vvActEl(); if (!act.isConnected) pTabs.appendChild(act);
  vvActs(v, act, count); vvBanner(v);
};
