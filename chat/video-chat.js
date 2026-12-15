// ═════════ CHAT:START — Video chat: understand → plan → check conflicts → confirm → apply ═════════
// THIS FILE IS THE CHAT. tools/fork_v2.py inlines it into Version 2 (script-right.html), and so into Versions 3 and 4,
// inside this block's start and end markers. Edit it here, never in the generated pages. Rules: chat/README.md.
//
// Scope: what the chat does with a scene edit before anything changes. It says back what it understood as a plan,
// flags requests that contradict each other, and changes nothing until the user presses Confirm.
// Not in scope: layout, styles and buttons of the page (front end), the version history chat (vvChat in
// tools/fork_v2.py), music changes (changeMusic), and the brief chat before the storyboard.
//
// It runs inside the page's main script and uses these names from it (keep them stable, or update them here):
//   state   V(), alive(v), S
//   chat    pBot(html), pUser(text), pInput, pRefresh(), toast(text), wait(ms), esc(text)
//   scenes  sceneName(i), scenesIn(text, n), globalKind(text), globalScope(kinds), regen(i, opts)
//   looks   LOOK_WORDS, OPPOSITE
//   redraw  renderPending(), renderThumbs(), renderCard(true), renderPlayer()
// The page calls only chatConfirm(items, opts) and chatItems(list, text). Everything else here is internal.

// ── 1. Reading one request. Pure: no page state, no DOM. ──
const TurboChat = (() => {
  // Words that name a person on screen, and the person's gender
  const PERSON = /\b(characters?|presenters?|avatars?|spokesperson|host|actors?|actress|person|people|speaker)\b/i;
  const GENDER = [
    ['female', /\b(female|woman|women|lady|ladies|girl|actress|she|her)\b/i],
    ['male', /\b(male|man|men|gentleman|guy|boy|he|him|his)\b/i],
  ];
  const AGE = [['younger', /\b(young(?:er)?|youthful)\b/i], ['older', /\b(old(?:er)?|elderly|senior|mature)\b/i]];
  const VOICE = /\b(voice|voice-?over|narrat\w*|accent)\b/i;
  const LENGTH = [['shorter', /\b(short(?:er|en)?|cut|trim|tighten|quicker|faster)\b/i], ['longer', /\b(long(?:er)?|lengthen|extend|slower)\b/i]];
  const QUOTE = /[“"]([^”"]+)[”"]/;
  const ONSCREEN = /\b(on-?screen|title|heading|caption|text on|label|bullet)\b/i;
  const SAY = /\b(script|say|says|said|line|narration|voice-?over|read)\b/i;
  // Nouns decide first ("make her a man" is a man); pronouns only when there is no noun
  const NOUNS = [['female', /\b(female|woman|women|lady|ladies|girl|actress)\b/i], ['male', /\b(male|man|men|gentleman|guy|boy)\b/i]];
  const genderOf = (text) => (NOUNS.find(([, re]) => re.test(text)) || GENDER.find(([, re]) => re.test(text)) || [])[0] || null;
  const WORD = { male: 'a man', female: 'a woman' };

  // What one request asks for. `context` is the whole message, so "female in scene 2" after "make the presenter
  // male in scene 1" still reads as the presenter.
  const read = (text, context = text) => {
    const f = {};
    const g = genderOf(text);
    const aboutVoice = VOICE.test(text), aboutPerson = PERSON.test(text) || PERSON.test(context) || /\b(man|woman|male|female)\b/i.test(text);
    if (g && aboutVoice && !PERSON.test(text)) f.voice = g;
    else if (g && aboutPerson) f.presenter = g;
    const age = (AGE.find(([, re]) => re.test(text)) || [])[0];
    if (age && aboutPerson) f.age = age;
    const looks = LOOK_WORDS.filter(([, re]) => re.test(text)).map(([k]) => k);
    if (looks.length) f.looks = looks;
    const q = text.match(QUOTE);
    if (q) { if (ONSCREEN.test(text)) f.onscreen = q[1].trim(); else if (SAY.test(text)) f.script = q[1].trim(); else f.text = q[1].trim(); }
    const len = (LENGTH.find(([, re]) => re.test(text)) || [])[0];
    if (len && !q) f.length = len;
    return f;
  };
  // The plan in words: what the chat says back for one request
  const say = (f) => [
    f.presenter && `Presenter: ${WORD[f.presenter]}`,
    f.age && `Presenter: ${f.age}`,
    f.voice && `Voice: ${f.voice}`,
    f.looks && `Picture: ${f.looks.join(', ')}`,
    f.script && `Script: “${f.script}”`,
    f.onscreen && `On-screen text: “${f.onscreen}”`,
    f.text && `Text: “${f.text}”`,
    f.length && `Length: ${f.length}`,
  ].filter(Boolean);

  // Requests that contradict each other. ctx = { presenter: [scenes with the presenter on screen], current: 'male' | null }
  // Each conflict: { key, title, detail, scenes, options: [{ id, label }], pick (default option or null) }.
  // A conflict with pick null blocks Confirm until the user picks.
  const conflicts = (items, ctx) => {
    const out = [], by = new Map();
    items.forEach((it) => { if (!by.has(it.i)) by.set(it.i, []); by.get(it.i).push(it); });
    const per = (key) => { const m = new Map(); items.forEach((it) => { if (it.f[key]) { if (!m.has(it.f[key])) m.set(it.f[key], new Set()); m.get(it.f[key]).add(it.i); } }); return m; };
    const list = (set) => [...set].sort((a, b) => a - b).map(sceneName).join(', ');

    // The same presenter, asked to be different people in different scenes (or in one scene)
    const pg = per('presenter');
    if (pg.size > 1) {
      const [a, b] = [...pg.keys()], shared = [...pg.values()].every((s) => [...s].every((i) => ctx.presenter.includes(i)));
      out.push({ key: 'presenter', title: 'The presenter is asked to be two different people',
        detail: `${list(pg.get(a))}: ${WORD[a]}. ${list(pg.get(b))}: ${WORD[b]}.${shared ? ' It’s the same presenter in these scenes, so the video would switch from one person to another.' : ''}`,
        scenes: [...new Set([...pg.values()].flatMap((s) => [...s]))],
        options: [{ id: a, label: `${cap(WORD[a])} in all of them` }, { id: b, label: `${cap(WORD[b])} in all of them` }, { id: 'keep', label: 'Keep as asked' }], pick: null });
    }
    // A presenter change that leaves the presenter as before in other scenes
    if (pg.size) {
      const asked = new Set([...pg.values()].flatMap((x) => [...x])), same = pg.size === 1 && ctx.current && [...pg.keys()][0] === ctx.current, rest = same ? [] : ctx.presenter.filter((i) => !asked.has(i));
      if (rest.length) out.push({ key: 'presenterRest', title: 'The presenter also appears in other scenes',
        detail: `${pg.size === 1 ? `You asked for ${WORD[[...pg.keys()][0]]} in ${list(asked)}.` : `You named ${list(asked)}.`} The presenter also appears in ${list(new Set(rest))}, which would stay as they are.`,
        scenes: [...asked, ...rest], rest, options: [{ id: 'all', label: 'Change all of them' }, { id: 'only', label: 'Only the scenes I named' }], pick: null });
      if (same) out.push({ key: 'same', title: 'Nothing to change', note: true,
        detail: `The presenter is already ${WORD[ctx.current]} in this video.`, scenes: [...asked], options: [], pick: 'ok' });
    }
    // Voices that differ between scenes, or don't match the presenter asked for in the same scene
    const vg = per('voice');
    if (vg.size > 1) {
      const [a, b] = [...vg.keys()];
      out.push({ key: 'voice', title: 'The voice is asked to be two different voices', detail: `${list(vg.get(a))}: ${a} voice. ${list(vg.get(b))}: ${b} voice.`,
        scenes: [...new Set([...vg.values()].flatMap((s) => [...s]))], options: [{ id: a, label: `${cap(a)} voice everywhere` }, { id: b, label: `${cap(b)} voice everywhere` }, { id: 'keep', label: 'Keep as asked' }], pick: null });
    }
    by.forEach((its, i) => {
      const p = its.map((x) => x.f.presenter).find(Boolean), vo = its.map((x) => x.f.voice).find(Boolean);
      if (p && vo && p !== vo) out.push({ key: `match${i}`, kind: 'match', i, gender: p, title: 'The voice doesn’t match the presenter',
        detail: `${sceneName(i)}: the presenter is ${WORD[p]}, the voice is ${vo}.`, scenes: [i], options: [{ id: 'match', label: `Use a ${p} voice` }, { id: 'keep', label: 'Keep as asked' }], pick: null });
      // Opposite looks in one scene (darker and brighter…)
      const looks = new Set(its.flatMap((x) => x.f.looks || []));
      [...looks].forEach((k) => { const o = OPPOSITE[k]; if (o && looks.has(o) && k < o) out.push({ key: `look${i}${k}`, kind: 'look', i, a: k, b: o, title: 'Opposite changes to one picture',
        detail: `${sceneName(i)} is asked to be both ${k} and ${o}.`, scenes: [i], options: [{ id: k, label: cap(k) }, { id: o, label: cap(o) }], pick: null }); });
      // Two different new texts for the same field
      ['script', 'onscreen', 'text'].forEach((field) => {
        const quotes = [...new Set(its.map((x) => x.f[field]).filter(Boolean))];
        if (quotes.length > 1) out.push({ key: `q${i}${field}`, kind: 'quote', i, field, title: `Two different ${field === 'onscreen' ? 'on-screen texts' : field === 'script' ? 'scripts' : 'texts'}`,
          detail: `${sceneName(i)} is given two new ${field === 'onscreen' ? 'on-screen texts' : 'texts'}.`, scenes: [i], options: quotes.map((q, k) => ({ id: String(k), label: `“${q}”`, quote: q })), pick: null });
      });
      // Shorter and longer at once
      const lens = new Set(its.map((x) => x.f.length).filter(Boolean));
      if (lens.size > 1) out.push({ key: `len${i}`, kind: 'len', i, title: 'Shorter and longer at once', detail: `${sceneName(i)} is asked to be both shorter and longer.`,
        scenes: [i], options: [{ id: 'shorter', label: 'Shorter' }, { id: 'longer', label: 'Longer' }], pick: null });
    });
    return out;
  };

  // Swaps the gender words of a request, so "make her a woman" can become "make him a man" without losing the rest
  const SWAP = { female: 'male', woman: 'man', women: 'men', lady: 'gentleman', ladies: 'gentlemen', girl: 'boy', actress: 'actor', she: 'he', her: 'his',
    male: 'female', man: 'woman', men: 'women', gentleman: 'lady', guy: 'woman', boy: 'girl', he: 'she', him: 'her', his: 'her' };
  const toGender = (text, g) => text.replace(/\b(female|woman|women|lady|ladies|girl|actress|she|her|male|man|men|gentleman|guy|boy|he|him|his)\b/gi, (w) => {
    const lw = w.toLowerCase(), isF = ['female', 'woman', 'women', 'lady', 'ladies', 'girl', 'actress', 'she', 'her'].includes(lw);
    if ((g === 'female') === isF) return w;
    const r = SWAP[lw] || w; return w[0] === w[0].toUpperCase() ? cap(r) : r;
  });
  const dropLook = (text, k) => { const re = LOOK_WORDS.find(([key]) => key === k)?.[1]; return re ? text.replace(new RegExp(re.source, 'gi'), '').replace(/\s+(and|,)\s+(and|,)\s+/gi, ' and ').replace(/\s{2,}/g, ' ').replace(/\s+(and|,)\s*$/i, '').trim() : text; };
  const dropLen = (text, k) => text.replace(new RegExp((LENGTH.find(([key]) => key === k) || [])[1]?.source || '$^', 'gi'), '').replace(/\s{2,}/g, ' ').trim();

  // Applies the user's picks; returns the edits to run, one per scene: [{ i, text }]
  const resolve = (items, found) => {
    let out = items.map((it) => ({ ...it }));
    found.forEach((c) => {
      const p = c.pick; if (!p || p === 'keep' || p === 'ok') return;
      if (c.key === 'presenter' && (p === 'male' || p === 'female')) out.forEach((it) => { if (it.f.presenter && it.f.presenter !== p) { it.text = toGender(it.text, p); it.f = { ...it.f, presenter: p }; } });
      if (c.key === 'voice') out.forEach((it) => { if (it.f.voice && it.f.voice !== p) { it.text = toGender(it.text, p); it.f = { ...it.f, voice: p }; } });
      if (c.kind === 'match') out.forEach((it) => { if (it.i === c.i && it.f.voice) it.text = toGender(it.text, c.gender); });
      if (c.key === 'presenterRest' && p === 'all') { const src = out.find((it) => it.f.presenter); c.rest.forEach((i) => out.push({ i, text: src.text, f: src.f, added: true })); }
      if (c.kind === 'look') { const lose = p === c.a ? c.b : c.a; out.forEach((it) => { if (it.i === c.i && it.f.looks?.includes(lose)) it.text = dropLook(it.text, lose); }); }
      if (c.kind === 'quote') { const keep = c.options[+p].quote; out = out.filter((it) => !(it.i === c.i && it.f[c.field] && it.f[c.field] !== keep)); }
      if (c.kind === 'len') { const lose = p === 'shorter' ? 'longer' : 'shorter'; out.forEach((it) => { if (it.i === c.i && it.f.length === lose) it.text = dropLen(it.text, lose); }); }
    });
    // One edit per scene: requests for the same scene run together
    const per = new Map();
    out.filter((it) => it.text.trim()).forEach((it) => { const t = per.get(it.i); per.set(it.i, t ? (t.includes(it.text) ? t : `${t}. ${it.text}`) : it.text); });
    return [...per].sort((a, b) => a[0] - b[0]).map(([i, text]) => ({ i, text }));
  };
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  return { read, say, conflicts, resolve };
})();

// ── 2. From a typed message to requests: one per scene. "Make scene 1 darker and scene 2 brighter" is two. ──
const chatItems = (list, text) => {
  const v = V(), n = v.scenes.length, named = scenesIn(text, n);
  if (named.length > 1 && !/\b(all|every|each)\s+(?:the\s+)?scenes?\b|\b(whole|entire)\s+video\b/i.test(text)) {
    // Split into clauses at "and", ",", ";" or "." (not inside "scenes 1 and 2"); a clause with no scene joins the one before
    const parts = text.split(/\s*(?:[;.]|,?\s+and\s+|,)\s*(?!\s*0?\d)/i).filter(Boolean), out = [];
    parts.forEach((p) => { const s = scenesIn(p, n); if (s.length) s.forEach((i) => out.push({ i, text: p.trim() })); else if (out.length) out[out.length - 1].text += ` and ${p}`; });
    if (out.length) return out;
  }
  return [...new Set(list)].filter((i) => i < n).map((i) => ({ i, text }));
};

// ── 3. Say the plan back, flag conflicts, wait for Confirm. Then run the edits. ──
// items: [{ i, text }]. opts: { from: 'typed' | 'queued', text (the typed message), queued (the queued edits, to put back) }
const chatConfirm = async (items, opts = {}) => {
  const v = V(); if (!v || !items.length) return;
  const ctx = { presenter: [...v.scenes.keys()].filter((i) => ['avatar', 'mixed'].includes(v.scenes[i].kind)), current: v.demo ? 'male' : null };
  const whole = opts.text || items.map((x) => x.text).join(' ');
  const reqs = items.map((it) => ({ ...it, f: TurboChat.read(it.text, whole) }));
  const found = TurboChat.conflicts(reqs, ctx);
  // A whole-video change with scenes selected: where it applies is a choice, not a conflict (preset to everywhere)
  if (opts.only?.length) found.unshift({ key: 'scope', choice: true, title: 'Where should this apply?', detail: `It changes ${opts.kind || 'the whole video'}. You have ${opts.only.map(sceneName).join(', ')} selected.`,
    scenes: [], options: [{ id: 'all', label: `All ${new Set(items.map((x) => x.i)).size} scenes` }, { id: 'only', label: `Only ${opts.only.map(sceneName).join(', ')}` }], pick: 'all' });
  const hot = new Set(found.filter((c) => !c.note && !c.choice).flatMap((c) => c.scenes));
  // Rows: requests with the same words share a row, so "all scenes" is one line, not fifteen
  const rows = []; reqs.forEach((r) => { const row = rows.find((x) => x.text === r.text); if (row) row.scenes.push(r.i); else rows.push({ text: r.text, f: r.f, scenes: [r.i] }); });
  const names = (s) => { s = [...new Set(s)].sort((a, b) => a - b); return s.length === v.scenes.length && s.length > 2 ? 'All scenes' : s.length > 3 && s[s.length - 1] - s[0] === s.length - 1 ? `${sceneName(s[0])}–${sceneName(s[s.length - 1]).replace('Scene ', '')}` : s.map(sceneName).join(', '); };
  const SCENE_REF = /\s*\b(?:(?:in|for|on|to)\s+)?scenes?\s*0?\d+(?:\s*(?:,|and|&|to|-)\s*0?\d+)*\s*[:,-]?/gi;
  const clean = (t) => t.replace(/\b(make|turn|set|keep|get|give)\s+scenes?\s*0?\d+(?:\s*(?:,|and|&|to|-)\s*0?\d+)*/gi, '$1 it')   // "make scene 3 darker" → "make it darker"
    .replace(SCENE_REF, ' ').replace(/\s{2,}/g, ' ').trim() || t;
  const rowHTML = (r) => { const said = [...(opts.kind ? [`Whole video: ${opts.kind}`] : []), ...TurboChat.say(r.f)]; return `<li class="ch-row${r.scenes.some((i) => hot.has(i)) ? ' ch-hot' : ''}"><b>${esc(names(r.scenes))}</b><span class="ch-said">“${esc(clean(r.text))}”</span>${said.length ? `<span class="ch-read">${said.map(esc).join(' · ')}</span>` : '<span class="ch-read">I’ll apply this as written.</span>'}</li>`; };
  // One question at a time: each conflict (then "where should this apply?") is asked on its own; once every one has an
  // answer, the only question left is "Is this right?" with Confirm. Notes ("already a man") are not questions.
  const notes = found.filter((c) => c.note), asks = found.filter((c) => !c.note);
  asks.forEach((c) => { c.pick = null; });
  const cur = () => asks.find((c) => !c.pick);
  const label = (c) => c.options.find((o) => o.id === c.pick)?.label || '';
  const rowsHTML = () => { const q = cur(); hot.clear(); (q && !q.choice ? q.scenes : []).forEach((i) => hot.add(i)); return `<ol class="ch-rows">${rows.map(rowHTML).join('')}</ol>`; };
  const askHTML = () => {
    const q = cur(), k = found.indexOf(q);
    const done = asks.filter((c) => c.pick).map((c) => `<li>${esc(c.title)}: <b>${esc(label(c))}</b></li>`).join('');
    const btns = (go) => `<div class="v2-plan-actions">${go ? '<button type="button" class="btn-sm" data-chgo>Confirm</button>' : ''}<button type="button" class="btn-line" data-chchange>Change</button><button type="button" class="btn-line" data-chcancel>Cancel</button></div>`;
    return (notes.length ? notes.map((c) => `<p class="ch-notep">${esc(c.detail)}</p>`).join('') : '')
      + (done ? `<ul class="ch-done">${done}</ul>` : '')
      + (q ? `<div class="ch-conf${q.choice ? ' ch-choice' : ''}" role="group" aria-label="${esc(q.title)}"><p class="ch-conf-t">${esc(q.title)}${asks.length > 1 ? ` <span class="ch-step">${asks.indexOf(q) + 1} of ${asks.length}</span>` : ''}</p><p class="ch-conf-d">${esc(q.detail)}</p>`
        + `<div class="ch-opts">${q.options.map((o) => `<button type="button" class="p-chip" data-chopt="${k}" data-id="${esc(o.id)}">${esc(o.label)}</button>`).join('')}</div></div>${btns(false)}`
        : `<p class="ch-q">${rows.length === 1 && !asks.length ? 'Is that right?' : 'Is this right?'}</p>${btns(true)}`);
  };
  const head = rows.length === 1 ? '<p>Here’s what I understood.</p>' : `<p>Here’s my plan for your ${rows.length} changes.</p>`;
  await wait(300); if (!alive(v)) return;
  const m = pBot(`${head}<div class="v2-plan ch-plan"><div class="ch-rowsw">${rowsHTML()}</div><div class="ch-ask">${askHTML()}</div></div>`);
  const draw = () => { m.querySelector('.ch-rowsw').innerHTML = rowsHTML(); m.querySelector('.ch-ask').innerHTML = askHTML(); m.querySelector('.ch-ask .p-chip, .ch-ask [data-chgo]')?.focus(); };
  const ready = () => !cur();
  const putBack = () => {
    if (opts.from === 'queued' && opts.queued) { v.pending = [...opts.queued, ...(v.pending || [])]; renderPending(); renderThumbs(); renderCard(true); }
    else if (opts.text) { pInput.value = opts.text; pRefresh(); pInput.focus(); pInput.setSelectionRange(pInput.value.length, pInput.value.length); }
  };
  m.addEventListener('click', async (e) => {
    const t = e.target; if (!alive(v)) return;
    const opt = t.closest('[data-chopt]');
    if (opt && !opt.disabled) { found[+opt.dataset.chopt].pick = opt.dataset.id; draw(); return; }
    const act = t.closest('[data-chgo],[data-chchange],[data-chcancel]'); if (!act || act.disabled) return;
    if (act.matches('[data-chgo]') && !ready()) return;
    m.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    if (act.matches('[data-chchange]')) { putBack(); pBot(opts.from === 'queued' ? '<p>Your edits are back in the list. Change them, then send again.</p>' : '<p>Your message is back in the box. Change it, then send again.</p>'); return; }
    if (act.matches('[data-chcancel]')) { pBot('<p>No changes made.</p>'); return; }
    const scope = found.find((c) => c.key === 'scope');
    let edits = TurboChat.resolve(reqs, found); if (scope?.pick === 'only') edits = edits.filter((e) => scope && opts.only.includes(e.i));
    await chatApply(v, edits);
  });
};

// Runs the confirmed edits, one regeneration per scene, and offers Undo
const chatApply = async (v, edits) => {
  if (!edits.length) { pBot('<p>Nothing left to change after your choices.</p>'); return; }
  if (edits.some((e) => v.scenes[e.i].state !== 'idle')) { pBot('<p>One or more of these scenes are still generating. Try again when they’re ready.</p>'); return; }
  const before = edits.map((e) => [e.i, v.scenes[e.i].cur, v.scenes[e.i].assetReady]);
  await Promise.all(edits.map((e) => regen(e.i, { text: e.text, grouped: edits.length > 1 })));
  if (!alive(v) || edits.length < 2) return;
  const m = pBot(`<p>${esc(edits.map((e) => sceneName(e.i)).join(', '))} updated. Other scenes are unchanged.</p><button type="button" class="btn-line" data-chundo>Undo these changes</button>`);
  m.querySelector('[data-chundo]').onclick = (e) => {
    if (!alive(v) || before.some(([i]) => v.scenes[i].state !== 'idle')) return;
    e.currentTarget.disabled = true; before.forEach(([i, k, ready]) => { v.scenes[i].cur = k; v.scenes[i].assetReady = ready; });
    renderThumbs(); renderPlayer(); renderCard(true); pBot('<p>Previous versions restored.</p>');
  };
};
// ═════════ CHAT:END ═════════
