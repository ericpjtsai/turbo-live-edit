/* The model (state shape in README.md), how a picture changes (looks), the characters and the sample project */
let S = null;
const V = () => S?.video || null;
const verOf = (sc) => sc.versions[sc.cur];
const totalOf = (v) => v.scenes.reduce((n, s) => n + s.dur, 0);
const startOf = (v, i) => v.scenes.slice(0, i).reduce((n, s) => n + s.dur, 0);
const sceneAt = (v, t) => { let acc = 0; for (let i = 0; i < v.scenes.length; i++) { acc += v.scenes[i].dur; if (t < acc) return i; } return v.scenes.length - 1; };
const atNow = (v) => sceneAt(v, Math.min(v.t, totalOf(v) - 0.001));
const sceneName = (i) => `Scene ${two(i + 1)}`;
const fmtT = (x) => { x = Math.max(0, Math.round(x)); return `${Math.floor(x / 60)}:${two(x % 60)}`; };
const loading = (sc) => sc.state === 'first' || sc.state === 'audio';
const building = (sc) => loading(sc) || sc.state === 'layout';
const hasPresenter = (sc) => sc.kind === 'avatar' || sc.kind === 'mixed';
const isMarked = (v, i) => v.pendDraft === i || (v.pending || []).some((p) => p.i === i);
const alive = (v) => !!v && S?.video === v;   // false once S.video was replaced

const makeScene = ({ title, dur, kind, script, onscreen, imagePrompt, img }) => ({ title, dur, kind, art: { img }, cur: 0, state: 'idle', assetReady: false, lipReady: false,
  versions: [{ script, onscreen, imagePrompt, look: { fx: [], frame: 0, flip: false }, note: 'First version' }] });
const newVideo = (scenes, extra) => ({ scenes, sel: 0, t: 0, playing: false, status: 'preview', vol: 0.8, muted: false, exporting: false, ...extra });

// ── Looks: Claude (or the keyword rules) names adjustments from this list; the player renders them ──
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
// A new take keeps the old look plus the new adjustments; frame is the take's crop (0–3)
const mergeLook = (look, adds, newTake) => {
  const fx = new Set(look.fx); let { frame, flip } = look;
  adds.forEach((k) => {
    if (k === 'closer') frame = 3; else if (k === 'wider') frame = 0; else if (k === 'flip') flip = !flip;
    else { fx.delete(OPPOSITE[k]); fx.add(k); }
  });
  if (newTake && !adds.some((k) => ['closer', 'wider', 'flip'].includes(k))) frame = frame === 3 ? 1 : (frame + 1) % 3;
  return { fx: [...fx], frame, flip };
};
const filterOf = (look) => look.fx.map((k) => FX[k]).filter(Boolean).join(' ') || 'none';
const tintOf = (look) => look.fx.map((k) => TINT[k]).find(Boolean) || 'transparent';
const pictureStyle = (look) => `filter:${filterOf(look)};transform:${look.flip ? 'scaleX(-1)' : 'none'}`;

// CHARACTERS:START — window.TURBO_CHARACTERS (or v.characters) = [{ id, name, role, voice, figure }] (docs/CHARACTERS.md)
const charsOf = (v) => {
  const given = v.characters || window.TURBO_CHARACTERS;
  if (Array.isArray(given) && given.length) return given.map((c) => ({ id: c.id || '', name: c.name || 'Character', role: c.role || '', voice: c.voice || '', figure: c.figure || '' }));
  return [{ id: 'character_1', name: 'Presenter', role: 'Narrator, on screen', figure: '' }];
};
// CHARACTERS:END

// ── The sample project: ABC Company's payroll explainer; media in ../scenes ──
const media = (id) => (window.SCENE_MEDIA || {})[id];
const SCENE_ART = (id) => media(id)?.poster || `../scenes/${id}.jpg`;
const ABC_SOURCE = media('abc-payroll')?.video || '../scenes/abc-payroll.mp4';
const DEMO = {
  title: 'ABC Company Payroll and Total Rewards Explainer',
  prompt: 'Create an employee explainer for ABC Company on payroll and total rewards, using a presenter, animated graphics and workplace footage.',
  music: 'Original video soundtrack (mixed)',
  // [title, duration (s), kind, script, on-screen text (one line per item)]
  scenes: [
    ["Total rewards", 10, 'mixed',
     "At ABC Company, our total rewards approach is market-competitive, fiscally responsible, and compliant. It covers your pay, how your work is valued, and our health and welfare programs.",
     "Total rewards\nMarket-competitive\nFiscally responsible\nCompliant\nCovers: how you're paid, how work is valued, health & welfare programs"],
    ["Your classification sets your pay rules", 12.916667, 'graphic',
     "Your employee classification determines your pay rules. Exempt employees receive a fixed salary and are not eligible for overtime. Non-exempt employees are eligible for minimum wage and overtime pay.",
     "Your classification sets your pay rules\nFLSA = Fair Labor Standards Act\nExempt (salaried): fixed salary, not eligible for overtime\nNon-exempt (hourly / salaried): minimum wage, overtime pay"],
    ["Worker categories", 5.416666, 'clip',
     "Our worker categories include regular full-time and part-time employees, interns, and per diem or on-call workers.",
     "Worker categories\nRegular full-time: 30+ hrs/week, full benefits\nRegular part-time: under 30 hrs/week, statutory benefits, 401(k), pro-rated PTO (paid time off)\nIntern: fixed-term, paid hourly, generally ineligible for benefits\nPer diem / on-call: no guaranteed hours, ineligible for benefits\nExempt pay: improper deductions are reimbursed"],
    ["Salary band", 8.916667, 'mixed',
     "Each salary band has three reference points: a minimum, a midpoint, and a maximum.",
     "Salary band\nMinimum → Midpoint → Maximum\nNew-hire placement: between minimum and midpoint\nMerit increase: annual, Q1 review cycle, not guaranteed\nBands set by annual market benchmarking and internal equity"],
    ["Bonuses", 10.25, 'clip',
     "Eligible roles may receive annual performance bonuses. Spot bonuses of up to five hundred dollars are also available.",
     "Bonuses\nAnnual performance bonus (eligible roles): company EBITDA + individual KPIs\nSpot bonus: up to $500, discretionary, taxable\nEBITDA = earnings before interest, taxes, depreciation and amortization\nKPIs = key performance indicators"],
    ["Shift differentials", 7.25, 'graphic',
     "Second shift adds one dollar and fifty cents per hour, third shift adds two dollars and fifty cents, and weekend shifts add three dollars.",
     "Shift differentials: non-exempt only\nAdded to base rate, per hour\nSecond shift (evening): +$1.50/hr\nThird shift (overnight): +$2.50/hr\nWeekend (Saturday & Sunday): +$3.00/hr"],
    ["How your time counts", 9.583333, 'mixed',
     "Here is how your time counts. We use a five-minute grace period and round time to the nearest quarter hour. Break rules also apply.",
     "How your time counts\n±5 minutes grace around your shift\nRounded to the nearest quarter-hour: 8:07 → 8:00, 8:08 → 8:15\n6+ hours worked (non-exempt): clock out for a 30-minute unpaid meal break"],
    ["Overtime rate", 5, 'graphic',
     "Overtime is paid at one and a half times the regular rate for hours over forty in a workweek.",
     "Overtime rate: 1.5×\nHours over 40 in a workweek\nNon-discretionary bonuses are included in the regular rate"],
    ["Payroll corrections and remote work", 9.25, 'clip',
     "Payroll corrections cover both underpayments and overpayments. Be sure to review the rules that apply to remote work as well.",
     "Payroll corrections & remote work\nUnderpayment: corrected immediately or on the next payroll\nOverpayment: may be recouped on a reasonable repayment schedule\nRemote: live and work in registered states\n30 days' prior HR approval to relocate"],
    ["Benefits timeline", 10.875, 'mixed',
     "Our benefits timeline includes the day-thirty milestone and open enrollment in November. We also offer healthcare and dependent care flexible spending accounts.",
     "Benefits timeline\nDay 30: eligible on the 1st of the following month\nNovember: open enrollment, effective Jan 1\nHealthcare FSA: $637 carryover\nDependent care FSA: up to $5,000 per household, no rollover\nFSA = Flexible Spending Account"],
    ["Wellness", 7.416667, 'clip',
     "Our wellness program includes a fifty-dollar monthly wellness benefit, along with an employee assistance program.",
     "Wellness\n$50/month gym stipend (taxable fringe benefit)\nEAP: free, confidential counseling, up to 5 sessions per issue\nEAP = Employee Assistance Program"],
    ["401(k) and tuition reimbursement", 13.75, 'graphic',
     "Our 401(k) plan is offered through Fidelity, with traditional and Roth options. Tuition reimbursement is available up to five thousand two hundred and fifty dollars per year.",
     "401(k) via Fidelity: Traditional or Roth, catch-up contributions at 50+\nTuition reimbursement: up to $5,250 per year\nBy grade: A 100%, B 80%, C or below 0%\nLeave voluntarily within 12 months → repay 100%"],
    ["Leave of absence", 5.175, 'clip',
     "Leave options include military leave, jury duty, voting, and leave for victims of crime.",
     "Leave of absence\nMilitary leave (USERRA)\nJury duty: full salary, up to 10 days\nVoting: up to 2 paid hours\nVictims of crime: unpaid, job-protected"],
    ["How long records are kept", 6.658333, 'graphic',
     "Payroll records, tax records, and benefits and ERISA records are subject to record retention rules.",
     "How long records are kept (minimum)\nPayroll records: at least 3 years\nTax records: at least 4 years\nBenefits/ERISA records: at least 6 years\nERISA = Employee Retirement Income Security Act"],
    ["Final notes", 12.75, 'mixed',
     "As a final note, always check the latest rules that apply to your role.",
     "Final notes: check the latest rules for your role\nHIPAA-compliant, encrypted servers; HR & Finance access only\nNot an employment contract: at-will employment, local/state law prevails"],
  ].map(([title, dur, kind, script, onscreen], i) => ({ title, dur, kind, script, onscreen, imagePrompt: `Source video frame: ${title}; ${kind} composition.`, img: SCENE_ART(`abc${two(i + 1)}`) })),
};
