// ═════════ CHAT:START — Video chat: understand → plan → check conflicts → confirm → apply ═════════
// The chat's logic. Its UI (messages, work rows, the composer and the edit queue) is in chat/chat-stream.js. Rules: chat/README.md.
//
// Scope: what the chat does with a scene edit before anything changes. It says back what it understood as a plan,
// flags requests that contradict each other, and changes nothing until the user presses Confirm.
// Not in scope: layout, styles and buttons of the page (front end) and music changes (changeMusic in src/scene-edits.js).
//
// It shares the page's global scope and uses these names (keep them stable, or update them here):
//   state   V(), alive(v), S
//   chat    pBot(html), wait(ms), esc(text), workRow(label)
//   scenes  sceneName(i), scenesIn(text, n), globalKind(text), globalScope(kinds), regen(i, opts)
//   looks   LOOK_WORDS, OPPOSITE
//   kinds   v.scenes[i].kind ('mixed' and 'avatar' scenes show the presenter)
//   redraw  renderThumbs(), renderPlayer(), pResult(card)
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
  // Requests that contradict each other. ctx = { presenter: [scenes with the presenter on screen], current: 'male' | null }
  // Each conflict: { key, short (the warning line above the plan), detail, scenes }; note: true is information only.
  const conflicts = (items, ctx) => {
    const out = [], by = new Map();
    items.forEach((it) => { if (!by.has(it.i)) by.set(it.i, []); by.get(it.i).push(it); });
    const per = (key) => { const m = new Map(); items.forEach((it) => { if (it.f[key]) { if (!m.has(it.f[key])) m.set(it.f[key], new Set()); m.get(it.f[key]).add(it.i); } }); return m; };
    const list = (set) => [...set].sort((a, b) => a - b).map(sceneName).join(', ');

    // The same presenter, asked to be different people in different scenes (or in one scene)
    const pg = per('presenter');
    if (pg.size > 1) {
      const [a, b] = [...pg.keys()], shared = [...pg.values()].every((s) => [...s].every((i) => ctx.presenter.includes(i)));
      out.push({ key: 'presenter', short: 'The presenter would switch between a man and a woman.',
        detail: `${list(pg.get(a))}: ${WORD[a]}. ${list(pg.get(b))}: ${WORD[b]}.${shared ? ' It’s the same presenter in these scenes, so the video would switch from one person to another.' : ''}`,
        scenes: [...new Set([...pg.values()].flatMap((s) => [...s]))] });
    }
    // A presenter change that leaves the presenter as before in other scenes
    if (pg.size) {
      const asked = new Set([...pg.values()].flatMap((x) => [...x])), same = pg.size === 1 && ctx.current && [...pg.keys()][0] === ctx.current, rest = same ? [] : ctx.presenter.filter((i) => !asked.has(i));
      if (rest.length) out.push({ key: 'presenterRest', short: `The presenter would stay as before in ${sc(rest)}.`,
        detail: `${pg.size === 1 ? `You asked for ${WORD[[...pg.keys()][0]]} in ${list(asked)}.` : `You named ${list(asked)}.`} The presenter also appears in ${list(new Set(rest))}, which would stay as they are.`,
        scenes: [...asked, ...rest] });
      if (same) out.push({ key: 'same', note: true, detail: `The presenter is already ${WORD[ctx.current]} in this video.`, scenes: [...asked] });
    }
    // Voices that differ between scenes, or don't match the presenter asked for in the same scene
    const vg = per('voice');
    if (vg.size > 1) {
      const [a, b] = [...vg.keys()];
      out.push({ key: 'voice', short: `The voice would switch between ${a} and ${b}.`, detail: `${list(vg.get(a))}: ${a} voice. ${list(vg.get(b))}: ${b} voice.`,
        scenes: [...new Set([...vg.values()].flatMap((s) => [...s]))] });
    }
    by.forEach((its, i) => {
      const p = its.map((x) => x.f.presenter).find(Boolean), vo = its.map((x) => x.f.voice).find(Boolean);
      if (p && vo && p !== vo) out.push({ key: `match${i}`, short: `The voice wouldn’t match the presenter in ${sc([i])}.`,
        detail: `${cap(sc([i]))}: the presenter is ${WORD[p]}, the voice is ${vo}.`, scenes: [i] });
      // Opposite looks in one scene (darker and brighter…)
      const looks = new Set(its.flatMap((x) => x.f.looks || []));
      [...looks].forEach((k) => { const o = OPPOSITE[k]; if (o && looks.has(o) && k < o) out.push({ key: `look${i}${k}`, short: `${cap(k)} and ${o} cancel each other out in ${sc([i])}.`,
        detail: `${cap(sc([i]))} is asked to be both ${k} and ${o}.`, scenes: [i] }); });
      // Two different new texts for the same field
      ['script', 'onscreen', 'text'].forEach((field) => {
        const quotes = [...new Set(its.map((x) => x.f[field]).filter(Boolean))];
        if (quotes.length > 1) out.push({ key: `q${i}${field}`, short: `${cap(sc([i]))} would get two different ${field === 'onscreen' ? 'on-screen texts' : field === 'script' ? 'scripts' : 'texts'}.`,
          detail: `${cap(sc([i]))} is given two new ${field === 'onscreen' ? 'on-screen texts' : 'texts'}.`, scenes: [i] });
      });
      // Shorter and longer at once
      const lens = new Set(its.map((x) => x.f.length).filter(Boolean));
      if (lens.size > 1) out.push({ key: `len${i}`, short: `${cap(sc([i]))} would be both shorter and longer.`, detail: `${cap(sc([i]))} is asked to be both shorter and longer.`, scenes: [i] });
    });
    return out;
  };

  // The edits to run once the plan is confirmed, as asked: one per scene, requests for the same scene joined. [{ i, text }]
  const perScene = (items) => {
    const per = new Map();
    items.filter((it) => it.text.trim()).forEach((it) => { const t = per.get(it.i); per.set(it.i, t ? (t.includes(it.text) ? t : `${t}. ${it.text}`) : it.text); });
    return [...per].sort((a, b) => a[0] - b[0]).map(([i, text]) => ({ i, text }));
  };
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  // Scenes as people say them: "scene 1", "scenes 7, 10 and 15" (no leading zeros). Each number is kept as a
  // marker ⟦index⟧ so the chat can show it as a link to that scene (links) or as plain text (plain).
  const sc = (a) => { a = [...new Set(a)].sort((x, y) => x - y).map((i) => `⟦${i}⟧`); return `${a.length > 1 ? 'scenes' : 'scene'} ${a.join(', ').replace(/, (⟦\d+⟧)$/, ' and $1')}`; };
  const plain = (t) => String(t).replace(/⟦(\d+)⟧/g, (_, i) => String(+i + 1));
  const link = (i, text) => `<a href="#" class="ch-scn" data-chscene="${i}" title="Go to scene ${+i + 1}">${text}</a>`;
  const links = (html) => String(html).replace(/\b([Ss]cene) ⟦(\d+)⟧/g, (_, w, i) => link(i, `${w} ${+i + 1}`)).replace(/⟦(\d+)⟧/g, (_, i) => link(i, String(+i + 1)));
  return { read, conflicts, perScene, sc, cap, plain, links };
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
// items: [{ i, text }]. opts: { text (the typed message), kind (a whole-video change: 'the colours', 'the character'…) }
const chatConfirm = async (items, opts = {}) => {
  const v = V(); if (!v || !items.length) return;
  const ctx = { presenter: [...v.scenes.keys()].filter((i) => ['avatar', 'mixed'].includes(v.scenes[i].kind)), current: 'male' };   // the sample's presenter is a man
  const whole = opts.text || items.map((x) => x.text).join(' ');
  const reqs = items.map((it) => ({ ...it, f: TurboChat.read(it.text, whole) }));
  const found = TurboChat.conflicts(reqs, ctx);
  // The plan: one bullet per change, in Turbo's words (not the user's), changes shared by several scenes on one line.
  // Conflicts are listed above it as warning lines, with no title. Then Confirm or Cancel; nothing to answer per item.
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
  // Three parts, in this order: the conflicts (warning lines, no title, only when there are any), Plan (title + the
  // changes as bullets), then Confirm / Cancel. No question line: the buttons are the question.
  const sec = (cls, title, items) => `<div class="ch-sec ${cls}">${title ? `<p class="ch-title">${title}</p>` : ''}<ul class="ch-list">${items}</ul></div>`;
  const top = flags.length ? sec('ch-hot', '', flags.map((x) => `<li>${TurboChat.links(esc(x))}</li>`).join('')) : '';
  const m = pBot(`<div class="ch-body">${top}${sec('ch-info', 'Plan', bullets.map(li).join('') + notes.map((x) => `<li class="ch-note">${TurboChat.links(esc(x))}</li>`).join(''))}</div>`
    + `<div class="v2-plan-actions ch-actions"><button type="button" class="btn-sm" data-chgo>Confirm</button><button type="button" class="btn-line" data-chcancel>Cancel</button></div>`);
  m.classList.add('p-plan');   // the plan card keeps its look after its buttons are removed
  // Cancel changes nothing and clears the request
  m.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-chgo],[data-chcancel]'); if (!act || act.disabled || !alive(v)) return;
    m.querySelectorAll('button').forEach((b) => { b.disabled = true; }); m.querySelector('.ch-actions')?.remove();   // once answered, the buttons go; the plan stays
    if (act.matches('[data-chcancel]')) { pBot('<p>No changes made.</p>'); return; }
    await chatApply(v, TurboChat.perScene(reqs));
  });
};

// Runs the confirmed edits, one regeneration per scene
const chatApply = async (v, edits) => {
  if (edits.some((e) => v.scenes[e.i].state !== 'idle')) { pBot('<p>One or more of these scenes are still generating. Try again when they’re ready.</p>'); return; }
  // Several scenes: one "working on it" row for the whole update (regen with grouped shows none of its own)
  const n = new Set(edits.map((e) => e.i)).size, gRow = edits.length > 1 ? workRow('Ok, working on it…') : null;
  await Promise.all(edits.map((e) => regen(e.i, { text: e.text, grouped: edits.length > 1 })));
  gRow?.done(n > 1 ? `${n} scenes updated` : `${TurboChat.cap(TurboChat.plain(TurboChat.sc([edits[0].i])))} updated`);
  if (!alive(v) || edits.length < 2) return;
  pBot(pResult({ icon: VV_PLAYSQ, title: 'Preview', attrs: 'data-tabgo="video"' }));
};
// Scene numbers in chat messages are links: show that scene in the player, paused
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[data-chscene]'); if (!a) return;
  e.preventDefault(); const v = V(); if (!v) return;
  setPlaying(false); selectScene(+a.dataset.chscene, { still: true }); renderPlayer();
});
// ═════════ CHAT:END ═════════
