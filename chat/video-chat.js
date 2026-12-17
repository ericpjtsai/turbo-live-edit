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
//   chat    pBot(html), pUser(text), pInput, pRefresh(), toast(text), wait(ms), esc(text), workRow(label)
//   scenes  sceneName(i), scenesIn(text, n), globalKind(text), globalScope(kinds), regen(i, opts)
//   looks   LOOK_WORDS, OPPOSITE
//   redraw  renderPending(), renderThumbs(), renderCard(true), renderPlayer()
//   go to   selectScene(i, { still: true }), setPlaying(false)   (a scene number in a chat message is a link)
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
      out.push({ key: 'presenter', short: 'The presenter would switch between a man and a woman.', title: 'The presenter is asked to be two different people',
        detail: `${list(pg.get(a))}: ${WORD[a]}. ${list(pg.get(b))}: ${WORD[b]}.${shared ? ' It’s the same presenter in these scenes, so the video would switch from one person to another.' : ''}`,
        scenes: [...new Set([...pg.values()].flatMap((s) => [...s]))],
        options: [{ id: a, label: `${cap(WORD[a])} in all of them` }, { id: b, label: `${cap(WORD[b])} in all of them` }, { id: 'keep', label: 'Keep as asked' }], pick: null });
    }
    // A presenter change that leaves the presenter as before in other scenes
    if (pg.size) {
      const asked = new Set([...pg.values()].flatMap((x) => [...x])), same = pg.size === 1 && ctx.current && [...pg.keys()][0] === ctx.current, rest = same ? [] : ctx.presenter.filter((i) => !asked.has(i));
      if (rest.length) out.push({ key: 'presenterRest', short: `The presenter would stay as before in ${sc(rest)}.`, title: 'The presenter also appears in other scenes',
        detail: `${pg.size === 1 ? `You asked for ${WORD[[...pg.keys()][0]]} in ${list(asked)}.` : `You named ${list(asked)}.`} The presenter also appears in ${list(new Set(rest))}, which would stay as they are.`,
        scenes: [...asked, ...rest], rest, options: [{ id: 'all', label: 'Change all of them' }, { id: 'only', label: 'Only the scenes I named' }], pick: null });
      if (same) out.push({ key: 'same', title: 'Nothing to change', note: true,
        detail: `The presenter is already ${WORD[ctx.current]} in this video.`, scenes: [...asked], options: [], pick: 'ok' });
    }
    // Voices that differ between scenes, or don't match the presenter asked for in the same scene
    const vg = per('voice');
    if (vg.size > 1) {
      const [a, b] = [...vg.keys()];
      out.push({ key: 'voice', short: `The voice would switch between ${a} and ${b}.`, title: 'The voice is asked to be two different voices', detail: `${list(vg.get(a))}: ${a} voice. ${list(vg.get(b))}: ${b} voice.`,
        scenes: [...new Set([...vg.values()].flatMap((s) => [...s]))], options: [{ id: a, label: `${cap(a)} voice everywhere` }, { id: b, label: `${cap(b)} voice everywhere` }, { id: 'keep', label: 'Keep as asked' }], pick: null });
    }
    by.forEach((its, i) => {
      const p = its.map((x) => x.f.presenter).find(Boolean), vo = its.map((x) => x.f.voice).find(Boolean);
      if (p && vo && p !== vo) out.push({ key: `match${i}`, kind: 'match', i, gender: p, short: `The voice wouldn’t match the presenter in ${sc([i])}.`, title: 'The voice doesn’t match the presenter',
        detail: `${cap(sc([i]))}: the presenter is ${WORD[p]}, the voice is ${vo}.`, scenes: [i], options: [{ id: 'match', label: `Use a ${p} voice` }, { id: 'keep', label: 'Keep as asked' }], pick: null });
      // Opposite looks in one scene (darker and brighter…)
      const looks = new Set(its.flatMap((x) => x.f.looks || []));
      [...looks].forEach((k) => { const o = OPPOSITE[k]; if (o && looks.has(o) && k < o) out.push({ key: `look${i}${k}`, kind: 'look', i, a: k, b: o, short: `${cap(k)} and ${o} cancel each other out in ${sc([i])}.`, title: 'Opposite changes to one picture',
        detail: `${cap(sc([i]))} is asked to be both ${k} and ${o}.`, scenes: [i], options: [{ id: k, label: cap(k) }, { id: o, label: cap(o) }], pick: null }); });
      // Two different new texts for the same field
      ['script', 'onscreen', 'text'].forEach((field) => {
        const quotes = [...new Set(its.map((x) => x.f[field]).filter(Boolean))];
        if (quotes.length > 1) out.push({ key: `q${i}${field}`, kind: 'quote', i, field, short: `${cap(sc([i]))} would get two different ${field === 'onscreen' ? 'on-screen texts' : field === 'script' ? 'scripts' : 'texts'}.`, title: `Two different ${field === 'onscreen' ? 'on-screen texts' : field === 'script' ? 'scripts' : 'texts'}`,
          detail: `${cap(sc([i]))} is given two new ${field === 'onscreen' ? 'on-screen texts' : 'texts'}.`, scenes: [i], options: quotes.map((q, k) => ({ id: String(k), label: `“${q}”`, quote: q })), pick: null });
      });
      // Shorter and longer at once
      const lens = new Set(its.map((x) => x.f.length).filter(Boolean));
      if (lens.size > 1) out.push({ key: `len${i}`, kind: 'len', i, short: `${cap(sc([i]))} would be both shorter and longer.`, title: 'Shorter and longer at once', detail: `${cap(sc([i]))} is asked to be both shorter and longer.`,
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
  // Scenes as people say them: "scene 1", "scenes 7, 10 and 15" (no leading zeros). Each number is kept as a
  // marker ⟦index⟧ so the chat can show it as a link to that scene (links) or as plain text (plain).
  const sc = (a) => { a = [...new Set(a)].sort((x, y) => x - y).map((i) => `⟦${i}⟧`); return `${a.length > 1 ? 'scenes' : 'scene'} ${a.join(', ').replace(/, (⟦\d+⟧)$/, ' and $1')}`; };
  const plain = (t) => String(t).replace(/⟦(\d+)⟧/g, (_, i) => String(+i + 1));
  const link = (i, text) => `<a href="#" class="ch-scn" data-chscene="${i}" title="Go to scene ${+i + 1}">${text}</a>`;
  const links = (html) => String(html).replace(/\b([Ss]cene) ⟦(\d+)⟧/g, (_, w, i) => link(i, `${w} ${+i + 1}`)).replace(/⟦(\d+)⟧/g, (_, i) => link(i, String(+i + 1)));
  return { read, say, conflicts, resolve, sc, cap, plain, links };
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
  // The plan: one bullet per change, in Turbo's words (not the user's), changes shared by several scenes on one line.
  // Conflicting changes are highlighted in place. One question below it, with Confirm or Cancel; nothing to answer per item.
  const hot = new Set(found.filter((c) => !c.note).flatMap((c) => c.scenes));
  const where = (s) => (new Set(s).size === v.scenes.length && s.length > 2 ? 'in all scenes' : `in ${TurboChat.sc(s)}`);
  // Each change starts with its verb: [verb, the rest]. The verb and the scenes are shown in bold.
  const phrase = (f) => {
    const out = [];
    if (opts.kind && !f.presenter && !f.voice) out.push(['Change', opts.kind]);
    if (f.presenter) out.push(['Change', `the presenter to ${f.presenter === 'male' ? 'a man' : 'a woman'}`]);
    if (f.age) out.push(['Make', `the presenter ${f.age}`]);
    if (f.voice) out.push(['Use', `a ${f.voice} voice`]);
    if (f.looks) out.push(['Make', `the picture ${f.looks.join(' and ')}`.replace('picture closer', 'shot closer').replace('picture wider', 'shot wider')]);
    if (f.script) out.push(['Change', `the script to “${f.script}”`]);
    if (f.onscreen) out.push(['Change', `the on-screen text to “${f.onscreen}”`]);
    if (f.text) out.push(['Change', `the text to “${f.text}”`]);
    if (f.length) out.push(['Make', `it ${f.length}`]);
    return out.length ? out : [['Update', 'it as you described']];
  };
  // Bullets: [{ say, scenes }] — the same change in several scenes is one bullet
  const bullets = [];
  reqs.forEach((r) => phrase(r.f).forEach(([verb, rest]) => { const say = `${verb} ${rest}`, b = bullets.find((x) => x.say === say); if (b) { if (!b.scenes.includes(r.i)) b.scenes.push(r.i); } else bullets.push({ say, verb, rest, scenes: [r.i] }); }));
  const flags = found.filter((c) => !c.note).map((c) => c.short || c.detail), notes = found.filter((c) => c.note).map((c) => c.detail);
  const li = (b) => `<li><b>${esc(b.verb)}</b> ${esc(b.rest)} <b>${TurboChat.links(esc(where(b.scenes)))}</b></li>`;
  await wait(300); if (!alive(v)) return;
  // Order: what needs attention first (conflicts, highlighted), then the plan itself as information, then notes
  // Three parts, in this order: Needs your attention (title + conflicts, only when there are any), Plan (title + the
  // changes as bullets), then Confirm / Cancel. No question line: the buttons are the question.
  const sec = (cls, title, items) => `<div class="ch-sec ${cls}"><p class="ch-title">${title}</p><ul class="ch-list">${items}</ul></div>`;
  const top = flags.length ? sec('ch-hot', 'Needs your attention', flags.map((x) => `<li>${TurboChat.links(esc(x))}</li>`).join('')) : '';
  const m = pBot(`<div class="ch-body">${top}${sec('ch-info', 'Plan', bullets.map(li).join('') + notes.map((x) => `<li class="ch-note">${TurboChat.links(esc(x))}</li>`).join(''))}</div>`
    + `<div class="v2-plan-actions ch-actions"><button type="button" class="btn-sm" data-chgo>Confirm</button><button type="button" class="btn-line" data-chcancel>Cancel</button></div>`);
  // Cancel changes nothing and hands the request back (typed message to the box, queued edits to the list) to adjust
  const putBack = () => {
    if (opts.from === 'queued' && opts.queued) { v.pending = [...opts.queued, ...(v.pending || [])]; renderPending(); renderThumbs(); renderCard(true); }
    else if (opts.text && !pInput.value.trim()) { pInput.value = opts.text; pRefresh(); }
  };
  m.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-chgo],[data-chcancel]'); if (!act || act.disabled || !alive(v)) return;
    m.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    if (act.matches('[data-chcancel]')) { putBack(); pBot(`<p>No changes made. ${opts.from === 'queued' ? 'Your edits are back in the list' : 'Your message is back in the box'} if you want to adjust it.</p>`); return; }
    await chatApply(v, TurboChat.resolve(reqs, found));
  });
};

// Runs the confirmed edits, one regeneration per scene, and offers Undo
const chatApply = async (v, edits) => {
  if (!edits.length) { pBot('<p>Nothing left to change after your choices.</p>'); return; }
  if (edits.some((e) => v.scenes[e.i].state !== 'idle')) { pBot('<p>One or more of these scenes are still generating. Try again when they’re ready.</p>'); return; }
  const before = edits.map((e) => [e.i, v.scenes[e.i].cur, v.scenes[e.i].assetReady]);
  // Several scenes: one "working on it" row for the whole update (regen with grouped shows none of its own)
  const n = new Set(edits.map((e) => e.i)).size, gRow = edits.length > 1 ? workRow('Ok, working on it…') : null;
  await Promise.all(edits.map((e) => regen(e.i, { text: e.text, grouped: edits.length > 1 })));
  gRow?.done(n > 1 ? `${n} scenes updated` : `${TurboChat.cap(TurboChat.plain(TurboChat.sc([edits[0].i])))} updated`);
  if (!alive(v) || edits.length < 2) return;
  const all = n === v.scenes.length;
  const m = pBot(`<p>${all ? 'All scenes updated.' : `${TurboChat.links(esc(TurboChat.cap(TurboChat.sc(edits.map((e) => e.i)))))} updated. Other scenes are unchanged.`}</p><div class="v2-plan-actions"><button type="button" class="btn-line" data-chundo>Undo these changes</button></div>`);
  m.querySelector('[data-chundo]').onclick = (e) => {
    if (!alive(v)) return;
    // A scene that is updating (or the video generating) can't be put back yet: say so instead of ignoring the click
    if (before.some(([i]) => v.scenes[i].state !== 'idle')) { toast('Wait until the scenes finish updating, then undo'); return; }
    e.currentTarget.disabled = true; before.forEach(([i, k, ready]) => { v.scenes[i].cur = k; v.scenes[i].assetReady = ready; });
    renderThumbs(); renderPlayer(); renderCard(true); pBot('<p>Previous versions restored.</p>');
  };
};
// Scene numbers in chat messages are links: show that scene in the player, paused
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[data-chscene]'); if (!a) return;
  e.preventDefault(); const v = V(); if (!v) return;
  setPlaying(false); v.solo = null; selectScene(+a.dataset.chscene, { still: true }); renderPlayer();
});
// ═════════ CHAT:END ═════════
