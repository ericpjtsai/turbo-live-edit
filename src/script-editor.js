// ── Script editor (scene card): words you can select, pauses, emphasis, voice, timing, rewrites with a preview ──
// A script is plain text with two kinds of marks: [pause 0.5s] and *emphasis*. Captions and narration drop the marks.
// Changes to a generated scene go into its draft (Generate applies them as a new version); in the storyboard they apply right away.
const VOICE_STYLES = { Narrator: { pitch: 1, rate: 1 }, Warm: { pitch: .85, rate: .95 }, Bright: { pitch: 1.25, rate: 1.08 }, Deep: { pitch: .6, rate: .92 } };
const DEF_VOICE = { style: 'Narrator', speed: 1 };
const WPS = 2.6;   // spoken words per second at 1×
const PAUSE_RE = /^\[pause\s+([\d.]+)s\]$/i;
const tokensOf = (s) => String(s || '').match(/\[pause\s+[\d.]+s\]|\S+/gi) || [];
const isPause = (t) => PAUSE_RE.test(t);
const spokenOf = (s) => tokensOf(s).filter(t => !isPause(t)).join(' ').replace(/\*/g, '').replace(/[“”"]/g, '').trim();
const voiceOf = (x) => ({ ...DEF_VOICE, ...(x?.voice || {}) });
const estSecs = (script, voice) => {
  const toks = tokensOf(script), words = toks.filter(t => !isPause(t)).length;
  const pauses = toks.filter(isPause).reduce((n, t) => n + +t.match(PAUSE_RE)[1], 0);
  return words / (WPS * VOICE_STYLES[voice.style].rate * voice.speed) + pauses;
};
// *word* keeps its quotes and punctuation outside the stars: “*This* is…
const EMPH_RE = /^([“"(‘]*)\*(.+?)\*([”")’.,!?;:…—-]*)$/;
const emphToggle = (t) => { const m = t.match(EMPH_RE); if (m) return m[1] + m[2] + m[3]; const n = t.match(/^([“"(‘]*)(.*?)([”")’.,!?;:…—-]*)$/); return n[2] ? `${n[1]}*${n[2]}*${n[3]}` : t; };

// Speech with pauses, in the scene's voice. One speaker at a time; a newer call cancels the older one.
let speakId = 0;
const stopSpeech = () => { speakId++; try { speechSynthesis.cancel(); } catch (e) {} };
const speakScript = (script, voice, vol = .8, rateMul = 1, onDone) => {
  stopSpeech(); const id = speakId;
  if (!('speechSynthesis' in window)) { onDone?.(); return false; }
  const st = VOICE_STYLES[voice.style] || VOICE_STYLES.Narrator, parts = [];
  tokensOf(script).forEach(t => { if (isPause(t)) parts.push({ pause: +t.match(PAUSE_RE)[1] }); else if (parts.length && parts.at(-1).text !== undefined) parts.at(-1).text += ' ' + t; else parts.push({ text: t }); });
  const next = (k) => {
    if (id !== speakId) return;
    if (k >= parts.length) { onDone?.(); return; }
    const p = parts[k];
    if (p.pause) { setTimeout(() => next(k + 1), p.pause * 1000 / rateMul); return; }
    const u = new SpeechSynthesisUtterance(p.text.replace(/\*/g, '').replace(/[“”"]/g, ''));
    u.volume = vol; u.pitch = st.pitch; u.rate = Math.min(2, st.rate * voice.speed * rateMul);
    u.onend = () => next(k + 1); u.onerror = () => next(k + 1);
    try { speechSynthesis.speak(u); } catch (e) { onDone?.(); }
  };
  next(0); return true;
};

// Word highlight: during playback it follows the playhead; for Listen it follows the estimated reading time
const highlightWord = (frac) => {
  const box = $('#vCard .sc-script'); if (!box) return;
  const words = [...box.querySelectorAll('.w')], k = frac == null ? -1 : Math.min(words.length - 1, Math.floor(frac * words.length));
  words.forEach((w, n) => { w.classList.toggle('now', n === k); w.classList.toggle('said', k >= 0 && n < k); });
};
let listenTimer = 0;
const stopListen = () => {
  const v = V(); clearInterval(listenTimer); listenTimer = 0;
  if (v?.listen != null) { v.listen = null; stopSpeech(); highlightWord(null); const b = $('#vCard [data-listen]'); if (b) { b.innerHTML = `${PLAY_ICON}Listen`; b.setAttribute('aria-pressed', 'false'); } }
};
const listen = (i) => {
  const v = V(), sc = v.scenes[i], shown = shownOf(sc), voice = voiceOf(shown);
  if (v.listen === i) { stopListen(); return; }
  stopListen(); setPlaying(false); stopAudio();
  v.listen = i;
  const b = $('#vCard [data-listen]'); if (b) { b.innerHTML = `${PAUSE_ICON}Stop`; b.setAttribute('aria-pressed', 'true'); }
  const dur = Math.max(.8, estSecs(shown.script, voice)), t0 = Date.now();
  speakScript(shown.script, voice, v.muted ? 0 : v.vol || .8, 1);
  listenTimer = setInterval(() => { const f = (Date.now() - t0) / 1000 / dur; if (f >= 1 || V()?.listen !== i) { stopListen(); return; } highlightWord(f); }, 80);
};

const shownOf = (sc) => sc.draft ? { ...verOf(sc), ...sc.draft } : verOf(sc);
// One change to a scene's script, on-screen text or voice. Keeps a history so it can be undone step by step.
const applyChange = (i, patch, { flash = false } = {}) => {
  const v = V(), sc = v.scenes[i], ver = verOf(sc);
  if (v.status === 'board') { (sc.hist ||= []).push({ board: true, prev: { script: ver.script, onscreen: ver.onscreen, voice: ver.voice } }); Object.assign(ver, patch); }
  else {
    (sc.hist ||= []).push({ prev: sc.draft ? { ...sc.draft } : null });
    const d = { ...(sc.draft || {}), ...patch };
    Object.keys(d).forEach(k => { if (JSON.stringify(d[k]) === JSON.stringify(ver[k] ?? (k === 'voice' ? DEF_VOICE : undefined))) delete d[k]; });
    sc.draft = Object.keys(d).length ? d : null;
  }
  v.sugg = null; stopListen();
  renderThumbs(); renderCard(true); if (v.status === 'ready' && v.at === i) { v.at = -1; v.quiet = i; paint(); }
  if (flash) flashCard();
};
const undoChange = (i) => {
  const v = V(), sc = v.scenes[i], h = sc.hist?.pop(); if (!h) return;
  if (h.board) Object.assign(verOf(sc), h.prev); else sc.draft = h.prev;
  v.sugg = null; renderThumbs(); renderCard(true);
};

// Rewrites: Claude when it can; otherwise simple local rewrites so the flow still works
const HOW = {
  rewrite: 'Say it a different way. Keep the meaning and roughly the same length.', shorten: 'Make it shorter. Keep the key point.',
  expand: 'Add one short, concrete sentence that fits the scene.', friendly: 'Make it friendlier and more casual.',
  formal: 'Make it more formal and professional.', dramatic: 'Make it more dramatic, with more tension.',
};
const CONTRACT = [[/\bIt is\b/g, 'It’s'], [/\bit is\b/g, 'it’s'], [/\bis not\b/g, 'isn’t'], [/\bdo not\b/gi, 'don’t'], [/\bWe are\b/g, 'We’re'], [/\bwe are\b/g, 'we’re'], [/\bYou are\b/g, 'You’re'], [/\byou are\b/g, 'you’re'], [/\bThat is\b/g, 'That’s'], [/\bthat is\b/g, 'that’s'], [/\bThere is\b/g, 'There’s'], [/\bcannot\b/g, 'can’t'], [/\bwill not\b/g, 'won’t'], [/\bhas stopped\b/g, '’s stopped']];
const EXPAND = [[/\b[Ii]t’s\b/g, m => m[0] === 'I' ? 'It is' : 'it is'], [/\bisn’t\b/g, 'is not'], [/\bdon’t\b/g, 'do not'], [/\b[Ww]e’re\b/g, m => m[0] + 'e are'], [/\b[Yy]ou’re\b/g, m => m[0] + 'ou are'], [/\b[Tt]hat’s\b/g, m => m[0] + 'hat is'], [/\b[Tt]here’s\b/g, m => m[0] + 'here is'], [/\bcan’t\b/g, 'cannot'], [/\bwon’t\b/g, 'will not']];
const FILLER = /\b(just|really|very|still|quite|actually|basically|simply|totally|literally|then)\s+/gi;
const sentences = (s) => s.match(/[^.!?…]+[.!?…]+["”]?|[^.!?…]+$/g)?.map(x => x.trim()).filter(Boolean) || [s];
const localRewrite = (text, how, sc, tries = 0) => {
  const held = [], hold = text.trim().replace(/\[pause\s+[\d.]+s\]/gi, m => `\u2063${held.push(m) - 1}\u2063`);
  const out = rewriteHeld(hold, how, sc, tries);
  return out.replace(/\u2063(\d+)\u2063/g, (m, k) => held[k]);
};
const rewriteHeld = (text, how, sc, tries) => {
  let s = text;
  const shorten = (x) => {
    const ss = sentences(x);
    if (ss.length > 2) return ss.slice(0, Math.ceil(ss.length / 2)).join(' ');
    const y = x.replace(FILLER, '');
    if (y !== x) return y;
    if (ss.length === 2) return ss[0];
    const w = x.split(/\s+/); return w.length > 5 ? w.slice(0, Math.ceil(w.length * .7)).join(' ').replace(/[,;:—-]+$/, '') + '.' : x;
  };
  if (how === 'shorten') return shorten(s);
  if (how === 'fit') { let y = s, n = 0; while (estSecs(y.replace(/\u2063\d+\u2063/g, '[pause 0.5s]'), voiceOf(shownOf(sc))) > sc.dur && n++ < 6) { const z = shorten(y); if (z === y) break; y = z; } return y; }
  if (how === 'friendly') { CONTRACT.forEach(([a, b]) => { s = s.replace(a, b); }); return /[.]$/.test(s) ? s.replace(/\.$/, '!') : s; }
  if (how === 'formal') { EXPAND.forEach(([a, b]) => { s = s.replace(a, b); }); return s.replace(/!/g, '.').replace(/\s*—\s*/g, ', '); }
  if (how === 'dramatic') { const ss = sentences(s); return ss.length > 1 ? ss.slice(0, -1).join(' ') + ' … ' + ss.at(-1).replace(/\.$/, '!') : s.replace(/\.$/, '…'); }
  if (how === 'expand') { const add = ['And nobody saw it coming.', 'And it is only getting started.', 'Nobody is ready for what comes next.']; return `${s.replace(/\s*$/, '')} ${add[tries % add.length]}`; }
  // rewrite: cycle through tones so each try is different
  return rewriteHeld(text, ['friendly', 'dramatic', 'formal'][tries % 3], sc, tries);
};
// Rewrite tokens a..b of the shown script (the whole script when a, b are null). Shows a preview to Replace or discard.
const suggestRewrite = async (i, how, a = null, b = null) => {
  const v = V(), sc = v.scenes[i], shown = shownOf(sc), toks = tokensOf(shown.script);
  const whole = a == null; if (whole) { a = 0; b = toks.length - 1; }
  const part = toks.slice(a, b + 1).join(' ');
  // quotes around the part stay put; only the words inside are rewritten
  const lead = (part.match(/^[“"]+/) || [''])[0], tail = (part.match(/[”"]+$/) || [''])[0];
  const inner = part.slice(lead.length, part.length - tail.length || undefined);
  const tries = v.sugg && v.sugg.i === i && v.sugg.how === how && v.sugg.a === a && v.sugg.b === b ? v.sugg.tries + 1 : 0;
  v.sugg = { i, how, a, b, tries, busy: true, old: part }; renderCard(true);
  const ask = how === 'fit' ? `Make it short enough to speak in about ${sc.dur} seconds.` : HOW[how];
  const [r] = await Promise.all([aiJSON('rewriteScript', { how: ask + (tries ? ' Give a different version from before.' : ''), script: shown.script, part: inner, dur: sc.dur, brief: videoBrief() }, 8000), wait(350)]);
  if (V()?.sugg?.i !== i || V().sugg.how !== how) return;
  let out = typeof r?.text === 'string' && r.text.trim() ? r.text.trim().replace(/^[“"]+|[”"]+$/g, '') : localRewrite(inner, how, sc, tries);
  if (out === inner) out = localRewrite(inner, how === 'shorten' || how === 'fit' ? 'shorten' : 'rewrite', sc, tries + 1);
  const neu = lead + out + tail;
  Object.assign(v.sugg, { busy: false, neu, full: [...toks.slice(0, a), neu, ...toks.slice(b + 1)].join(' ') });
  renderCard(true);
};

// The selection toolbar works on whole words: the tokens the selection touches
const selRange = () => {
  const box = $('#vCard .sc-script'), sel = getSelection();
  if (!box || !sel || sel.isCollapsed || !box.contains(sel.anchorNode) || !box.contains(sel.focusNode)) return null;
  const ks = [...box.querySelectorAll('[data-tok]')].filter(el => sel.containsNode(el, true)).map(el => +el.dataset.tok);
  return ks.length ? [Math.min(...ks), Math.max(...ks)] : null;
};
const showSelBar = () => {
  const bar = $('#vCard .sel-bar'), card = $('#vCard .scard'); if (!bar || !card) return;
  const r = selRange();
  if (!r) { bar.hidden = true; return; }
  const rect = getSelection().getRangeAt(0).getBoundingClientRect(), c = card.getBoundingClientRect();
  bar.hidden = false; bar.dataset.a = r[0]; bar.dataset.b = r[1];
  const x = Math.max(8, Math.min(c.width - bar.offsetWidth - 8, rect.left - c.left + rect.width / 2 - bar.offsetWidth / 2));
  bar.style.left = `${x}px`; bar.style.top = `${rect.top - c.top - bar.offsetHeight - 8}px`;
};

// Script editor events
paneVideo.addEventListener('mouseup', (e) => { if (e.target.closest('.sc-script')) setTimeout(showSelBar, 0); });
paneVideo.addEventListener('keyup', (e) => { if (e.target.closest?.('.sc-script') || e.shiftKey) setTimeout(showSelBar, 0); });
document.addEventListener('selectionchange', () => { const bar = $('#vCard .sel-bar'); if (bar && !bar.hidden && !selRange()) bar.hidden = true; });
paneVideo.addEventListener('mousedown', (e) => { if (e.target.closest('.sel-bar')) e.preventDefault(); });   // keep the selection while clicking the toolbar
paneVideo.addEventListener('change', (e) => {
  const v = V(), card = e.target.closest('.scard'); if (!v || !card) return;
  const i = +card.dataset.sc, voice = voiceOf(shownOf(v.scenes[i]));
  if (e.target.matches('[data-voice]')) applyChange(i, { voice: { ...voice, style: e.target.value } });
  if (e.target.matches('[data-vspeed]')) applyChange(i, { voice: { ...voice, speed: +e.target.value } });
});
paneVideo.addEventListener('click', (e) => {
  const v = V(), card = e.target.closest('.scard'); if (!v || !card) return;
  const i = +card.dataset.sc, sc = v.scenes[i], t = e.target;
  const shown = shownOf(sc), toks = tokensOf(shown.script), set = (list) => applyChange(i, { script: list.join(' ') });
  if (t.closest('[data-listen]')) { listen(i); return; }
  if (t.closest('[data-rw]')) { suggestRewrite(i, t.closest('[data-rw]').dataset.rw); return; }
  if (t.closest('[data-sgx]')) { v.sugg = null; renderCard(true); return; }
  if (t.closest('[data-sgagain]')) { const s = v.sugg; suggestRewrite(i, s.how, s.a === 0 && s.b === toks.length - 1 && s.how !== 'rewrite' ? null : s.a, s.a === 0 && s.b === toks.length - 1 && s.how !== 'rewrite' ? null : s.b); return; }
  if (t.closest('[data-sgok]')) { applyChange(i, { script: v.sugg.full }, { flash: true }); return; }
  if (t.closest('[data-undoedit]')) { undoChange(i); return; }
  const pz = t.closest('[data-pz]'); if (pz) { const k = +pz.dataset.pz, cur = +toks[k].match(PAUSE_RE)[1], nx = { .5: 1, 1: 1.5, 1.5: 2 }[cur] || .5; toks[k] = `[pause ${nx}s]`; set(toks); return; }
  const pzx = t.closest('[data-pzx]'); if (pzx) { toks.splice(+pzx.dataset.pzx, 1); set(toks); return; }
  const op = t.closest('[data-selop]'); if (op) {
    const bar = op.closest('.sel-bar'), a = +bar.dataset.a, b = +bar.dataset.b; getSelection().removeAllRanges(); bar.hidden = true;
    if (op.dataset.selop === 'emph') { for (let k = a; k <= b; k++) if (!isPause(toks[k])) toks[k] = emphToggle(toks[k]); set(toks); }
    else if (op.dataset.selop === 'pause') { toks.splice(b + 1, 0, '[pause 0.5s]'); set(toks); }
    else suggestRewrite(i, op.dataset.selop, a, b);
  }
});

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
const renderCard = (force = false) => {
  const v=V(), el=$('#vCard'); if(!v||!el)return;
  const old=$('#v10ScriptList'), top=old?.scrollTop||0, oldHead=el.querySelector(':scope > .v10-script-head'), oldHH=(() => { const keep = [window.__vsHGen, window.__vsHist].filter(x => x && oldHead && x.parentNode === oldHead); if (!oldHead || !keep.length) return oldHead?.outerHTML; const at = keep.map(x => x.nextSibling); keep.forEach(x => x.remove()); const h = oldHead.outerHTML; keep.forEach((x, k) => oldHead.insertBefore(x, at[k] && at[k].parentNode === oldHead ? at[k] : oldHead.querySelector('.vs-exp'))); return h; })(), oldAct=el.querySelector(':scope > .p-tabact');
  const tab=v.cardTab==='music'?'music':'script';
  el.innerHTML=`<div class="v10-script-head"><div class="v10-tabs" role="tablist" aria-label="Script, characters and audio"><button type="button" role="tab" class="v10-tab" data-cardtab="script" aria-selected="${tab==='script'}">Script</button><button type="button" role="tab" class="v10-tab" data-cardtab="music" aria-selected="${tab==='music'}">Characters and audio</button></div>${vsExpHTML(v)}</div><div class="v10-script-list" id="v10ScriptList" tabindex="0" aria-label="Video script" ${tab==='script'?'':'hidden'}></div><div class="v10-music" id="vMusic" role="tabpanel" aria-label="Characters and audio" ${tab==='music'?'':'hidden'}></div>`;
  { const nh = el.querySelector(':scope > .v10-script-head'); if (oldHead && nh && nh.outerHTML === oldHH) nh.replaceWith(oldHead); if (oldAct && !oldAct.isConnected) el.appendChild(oldAct); const hb = window.__vsHGen, vh = window.__vsHist, hd = el.querySelector(':scope > .v10-script-head'); if (hb && hd) { if (hb.parentNode !== hd) hd.insertBefore(hb, hd.querySelector('.vs-exp')); hb.hidden = false; } if (vh && hd) { if (vh.parentNode !== hd) hd.insertBefore(vh, hd.querySelector('.vs-exp')); vh.hidden = !vvUI(); } }   // Generate video and Version history survive the redraw
  renderMusic();
  const list=$('#v10ScriptList');
  const suspend=()=>{v.scriptSync=false;};
  list.addEventListener('wheel',suspend,{passive:true});
  list.addEventListener('touchmove',suspend,{passive:true});
  list.addEventListener('keydown',e=>{if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(e.key))suspend();});
  list.addEventListener('pointerdown',e=>{if(e.clientX>=list.getBoundingClientRect().right-15)suspend();});
  const loadingAll=v.scenes.some(x=>x.state!=='idle');
  const scriptAge=performance.now()-(v._scriptAt||-1e9), scriptIn=scriptAge<500?` class="v10-in" style="animation-delay:-${Math.round(scriptAge)}ms"`:'';
  if(initialLoad(v)) list.innerHTML=skelRows(); else list.innerHTML=v.scenes.map((sc,i)=>{
    const rowIn=scriptAge<700+i*60?` class="vs-in" style="animation-delay:${Math.round(i*60-scriptAge)}ms"`:'';
    const active=v.sel===i, gen=sc.state!=='idle', busy=!!v.finalizing, target=isMarked(v,i), shown=sc.draft?{...verOf(sc),...sc.draft}:verOf(sc);
    return `<div class="v10-row scard${active?' is-active':''}" data-sc="${i}" ${active?'aria-current="true"':''} style="margin:0;box-shadow:none"><div${rowIn}><div class="v10-meta"><button type="button" class="v10-time" data-v10seek="${i}" aria-label="Go to ${sceneName(i)}"><span class="v10-no sc-no">${i+1}</span>${sc.state==='first'?'':`<span class="v10-range">${fmtT(startOf(v,i))}</span>`}</button>${sc.state === 'gen' ? '<span class="v10-edtag v10-updtag"><span class="spin"></span>Updating…</span>' : target ? '<span class="v10-edtag v10-edittag">Editing</span>' : vsEdited(V()).includes(i) ? '<span class="v10-edtag">Edited</span>' : ''}<div class="v10-actions">${loadingAll||busy?'':`<button type="button" class="v10-editic${target?' on':''}" data-editscene aria-label="Edit ${sceneName(i)}" data-tip="${target?'Edit pending change':'Edit scene'}">${PENCIL}</button>`}</div></div><div class="v10-text" role="button" tabindex="0" data-v10seek="${i}" aria-label="Go to ${sceneName(i)}">${sc.state==='first'?`<span class="v10-skel" style="--ld:${ldPhase()}" aria-label="Writing the script"><i></i><i></i><i></i></span>`:`<p class="vs-say">${esc(spokenOf(shown.script))}</p>${vsOst(shown)}`}</div></div></div>`;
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
  if (v.demo) return [{ id: 'character_1', name: 'Presenter', role: 'Narrator, on screen', figure: '' }];
  const cast = castOf(S.answers.avatar);
  if (cast.length) return cast.map((n, i) => ({ id: `character_${i + 1}`, name: n, role: i ? 'Co-host' : 'Narrator', figure: '' }));
  const voice = (VOICES[S.answers.tone] || VOICES['Neutral and informative'])[0];
  return [{ id: 'character_1', name: 'Narrator', role: 'Off-screen voice', voice, figure: '' }];
};
const FIGURE_PLACEHOLDER = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="25" r="11" fill="currentColor"/><path d="M10 64c1-14 10-22 22-22s21 8 22 22z" fill="currentColor"/></svg>';
// CHARACTERS:END
const renderMusic = () => {
  const el = $('#vMusic'), v = V(); if (!el || !v) return;
  const key = S.answers.music, none = key === 'No music';
  const name = v.musicName || MUSIC_INFO[key]?.[0] || key || 'Formally Yours';
  const playing = typeof audio !== 'undefined' && audio?.name === (key || 'Upbeat corporate');
  const chars = charsOf(v);
  el.innerHTML = `<section class="cm-sec" aria-label="Characters"><div class="cm-list">${chars.map(c => `<div class="cm-card cm-char">
      <span class="cm-pic" data-slot="character-figure" data-character-id="${esc(c.id)}">${c.figure ? `<img src="${esc(c.figure)}" alt="">` : FIGURE_PLACEHOLDER}</span>
      <span class="cm-txt"><span class="cm-name">${esc(c.name)}</span><span class="cm-role">${esc([c.role, c.voice && `Voice: ${c.voice}`].filter(Boolean).join(' · '))}</span></span>
      <button type="button" class="cm-play" data-charvoice="${esc(c.name)}" data-role="${esc(c.role)}" aria-label="Hear ${esc(c.name)}’s voice">${PLAY_ICON}</button></div>`).join('')}</div></section>
    <section class="cm-sec" aria-label="Music"><div class="cm-list"><div class="cm-card cm-music">
      <span class="cm-txt"><span class="cm-name">${none ? 'No music' : esc(name)}</span></span>
      ${none ? '' : `<button type="button" class="cm-play${playing ? ' is-playing' : ''}" data-music aria-label="Listen to ${esc(name)}">${playing ? PAUSE_ICON : PLAY_ICON}</button>`}</div></div></section>`;
};

// ── Playback: one clock across all scenes; the scene under the playhead is shown, narrated and selected ──
const paint = () => {
  const v = V(), vp = $('#vp'); if (!v || !vp) return;
  const total = totalOf(v), i = sceneAt(v, Math.min(v.t, total - .001)), sc = v.scenes[i], ver = verOf(sc);
  if (i !== v.at) {
    v.at = i;
    vp.querySelectorAll('.vp-l').forEach(l => { const on = +l.dataset.l === i; l.classList.toggle('on', on); const vid = l.querySelector('video'); if (vid && !on) vid.pause(); });
    const l = vp.querySelector(`.vp-l[data-l="${i}"]`);
    if (l) { l.querySelector('.vp-ost').textContent = v.demo ? '' : (ver.onscreen || '').split('\n')[0];   /* the sample's frames already show their text; other videos show the heading line only */ l.querySelector('.vp-media').style.filter = filterOf(ver.look); }
    vp.querySelector('.vp-cap').textContent = v.demo ? '' : spokenOf(ver.script);
    const same = v.quiet === i && !v.restartNarration; v.restartNarration=false; v.quiet = null;
    if (v.playing) { if(sc.state==='idle') l?.querySelector('video')?.play().catch(() => {}); if (!same) narrate(i); if (v.sel !== i && !v.inline) selectScene(i, { seek: false }); }
  }
  const p = Math.min(1, Math.max(0, (v.t - startOf(v, i)) / sc.dur)), F = FRAMES[ver.look.frame] || FRAMES[0], s = F.s * (1 + .05 * p);
  const m = vp.querySelector(`.vp-l[data-l="${i}"] .vp-media`);
  if(v.demo && m?.tagName==='VIDEO'){if(Math.abs(m.currentTime-v.t)>.5)m.currentTime=v.t; m.playbackRate=v.speed;if(v.playing&&m.paused)m.play().catch(()=>{});}
  if (m && !v.demo) { m.style.transformOrigin = `${F.x}% ${F.y}%`; m.style.transform = `scale(${ver.look.flip ? -s : s}, ${s})`; }
  vp.querySelectorAll('.vp-seg i').forEach((x, index) => { const k=+x.parentElement.dataset.seek, st = startOf(v, k), d = v.scenes[k].dur; x.style.width = `${Math.min(100, Math.max(0, (v.t - st) / d * 100))}%`; });
  vp.querySelector('.vp-time').textContent = v.solo!=null?`${fmtT(Math.max(0,v.t-startOf(v,v.solo)))} / ${fmtT(v.scenes[v.solo].dur)}`:`${fmtT(v.t)} / ${fmtT(total)}`;
  // the selected scene's script follows the narration, word by word
  if(v.demo)syncAbcAudio(v);
  if (v.listen == null) highlightWord(v.playing && v.sel === i && !sc.draft ? Math.min(.999, p * sc.dur / Math.max(.5, Math.min(sc.dur, estSecs(ver.script, voiceOf(ver))))) : null);
};
const narrate = (i) => {
  const v = V(); stopSpeech();
  const sc = v.scenes[i];
  if(v.demo){syncAbcAudio(v,true);return;}
  if (!v.playing || v.muted || v.vol === 0 || ['first','audio','gen'].includes(sc.state)) return;
  speakScript(verOf(sc).script, voiceOf(verOf(sc)), v.vol, v.speed);
};
const tick = (ts) => {
  const v = V(); if (!v?.playing) { vRaf = 0; return; }
  const dt = vLast ? Math.min(.25, (ts - vLast) / 1000) : 0; vLast = ts;
  v.t += dt * v.speed;
  if(v.solo!=null && v.t>=startOf(v,v.solo)+v.scenes[v.solo].dur){v.t=startOf(v,v.solo)+v.scenes[v.solo].dur-.01;setPlaying(false);paint();return;}
  if (v.t >= totalOf(v)) { v.t = totalOf(v); setPlaying(false); paint(); return; }
  paint(); vRaf = requestAnimationFrame(tick);
};
const setPlaying = (on) => {
  const v = V(); if (!v || v.finalizing) return;
  if(on && v.solo!=null && v.t>=startOf(v,v.solo)+v.scenes[v.solo].dur-.05)v.t=startOf(v,v.solo);
  if (on && v.t >= totalOf(v) - .05) v.t = 0;
  if (on) stopAudio();   // a music preview stops when the video plays
  v.playing = on; vLast = 0; if(on) syncVideoMusic(); else stopVideoMusic();
  const b = $('#vp [data-play]'); if (b) { b.innerHTML = on ? BIG_PAUSE : BIG_PLAY; b.setAttribute('aria-label', on ? 'Pause' : 'Play'); }
  if (on) { v.scriptSync=true; syncScriptRow(); stopListen(); v.at = -1; paint(); if (!vRaf) vRaf = requestAnimationFrame(tick); }
  else { if(v.demo)abcAudio.pause(); cancelAnimationFrame(vRaf); vRaf = 0; stopSpeech(); highlightWord(null); $('#vp')?.querySelectorAll('video').forEach(x => x.pause()); }
};
const seekTo = (t) => { const v = V(); v.t = Math.max(0, Math.min(totalOf(v) - .01, t)); if(v.playing)syncVideoMusic(); v.at = -1; paint(); };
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
const selectScene = (i, { seek = true, scroll = false, still = false } = {}) => {   // still: keep the page and the scene row where they are
  const v = V(); if (!v || i < 0 || i >= v.scenes.length) return;
  if (v.inline) { v.inline = null; }
  if (v.sel !== i) { v.sugg = null; stopListen(); v._selFrom = v.sel; v._selAt = performance.now(); }
  v.sel = i;
  if (seek) { if(!still) v.scriptSync=true; if(v.solo!=null&&v.solo!==i){v.solo=null;renderPlayer();} seekTo(startOf(v, i)); }
  renderThumbs(); renderCard(true);
  const th = paneVideo.querySelector(`.vthumb[data-sc="${i}"]`);
  const rail = $('#vThumbs');
  if(th && rail) centerThumb(i);
  if (!still && (seek || v.scriptSync!==false || scroll)) syncScriptRow(); else if (still && sideScript()) syncScriptRow(); if(scroll) flashCard();
};
// Keyboard: once a scene (player, thumbnail or script row) is picked, ↑/↓ and ←/→ move to the previous/next scene
// (←/→ also work in browsers that don't focus a clicked thumbnail, such as Safari)
let sceneKeys = false;
document.addEventListener('pointerdown', (e) => { sceneKeys = !!e.target.closest?.('#paneVideo #vp, #paneVideo .vthumbs, #paneVideo #v10ScriptList'); }, true);
document.addEventListener('focusin', (e) => { if (e.target.closest?.('#paneVideo #vp, #paneVideo .vthumbs, #paneVideo #v10ScriptList')) sceneKeys = true; });
document.addEventListener('keydown', (e) => {
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !sceneKeys) return;
  const v = V(), el = e.target; if (!v || paneVideo.hidden || v.finalizing) return;
  if (el.closest?.('input, textarea, select, [contenteditable="true"], [role="menu"], .vp-mix-panel')) return;
  const i = Math.max(0, Math.min(v.scenes.length - 1, v.sel + (['ArrowDown', 'ArrowRight'].includes(e.key) ? 1 : -1)));
  e.preventDefault(); if (i === v.sel) return;
  setPlaying(false); v.solo = null; selectScene(i); renderPlayer();
});
const flashCard = () => { const c = $('#vCard .v10-row.is-active'); if (c) { c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1400); } };

const setEditing = (i, toggle=false) => {
  const v = V(); if (!v) return;
  let targets = v.targets || [];
  if(i==null) targets=[]; else if(toggle) targets=targets.includes(i)?targets.filter(x=>x!==i):[...targets,i]; else targets=[i];
  v.targets=targets; v.editing=targets[0]??null;
  const on=targets.length>0;
  pComposer.classList.toggle('has-ctx',on); pCtx.hidden=!on; pQuick.hidden=true;
  pCtx.innerHTML=targets.map(n=>`<span class="ctx-chip">${sceneName(n)}<button type="button" data-unpin="${n}" aria-label="Remove ${sceneName(n)}">${XS}</button></span>`).join('');
  pInput.placeholder=on?'Describe what to change…':'What’s next?';
  renderThumbs(); renderCard(true); if(on)pInput.focus();
};
