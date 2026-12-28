/* Chat logic: read a request, say back the plan, flag conflicts, change nothing until Confirm, apply (README.md, "Chat") */

// ── 1. Reading one request (pure: no page state, no DOM) ──
const TurboChat = (() => {
  const PERSON = /\b(characters?|presenters?|avatars?|spokesperson|host|actors?|actress|person|people|speaker)\b/i;
  const VOICE = /\b(voice|voice-?over|narrat\w*|accent)\b/i;
  const AGE = [['younger', /\b(young(?:er)?|youthful)\b/i], ['older', /\b(old(?:er)?|elderly|senior|mature)\b/i]];
  const LENGTH = [['shorter', /\b(short(?:er|en)?|cut|trim|tighten|quicker|faster)\b/i], ['longer', /\b(long(?:er)?|lengthen|extend|slower)\b/i]];
  const QUOTE = /[“"]([^”"]+)[”"]/, ONSCREEN = /\b(on-?screen|title|heading|caption|text on|label|bullet)\b/i, SAY = /\b(script|say|says|said|line|narration|voice-?over|read)\b/i;
  // Nouns decide first ("make her a man" is a man), then pronouns
  const GENDER = [['female', /\b(female|woman|women|lady|ladies|girl|actress)\b/i], ['male', /\b(male|man|men|gentleman|guy|boy)\b/i],
    ['female', /\b(she|her)\b/i], ['male', /\b(he|him|his)\b/i]];
  const WORD = { male: 'a man', female: 'a woman' };
  const first = (list, text) => (list.find(([, re]) => re.test(text)) || [])[0];
  // context: the whole message, so "female in scene 2" after "the presenter male in scene 1" is the presenter
  const read = (text, context = text) => {
    const f = {}, g = first(GENDER, text), person = PERSON.test(text) || PERSON.test(context) || /\b(man|woman|male|female)\b/i.test(text);
    if (g && VOICE.test(text) && !PERSON.test(text)) f.voice = g; else if (g && person) f.presenter = g;
    const age = first(AGE, text); if (age && person) f.age = age;
    const looks = LOOK_WORDS.filter(([, re]) => re.test(text)).map(([k]) => k); if (looks.length) f.looks = looks;
    const q = text.match(QUOTE)?.[1].trim();
    if (q) f[ONSCREEN.test(text) ? 'onscreen' : SAY.test(text) ? 'script' : 'text'] = q;
    const len = first(LENGTH, text); if (len && !q) f.length = len;
    return f;
  };
  // Contradicting requests as warnings; { note } lines inform only. ctx: { presenter: [scenes], current: gender or null }
  const conflicts = (items, ctx) => {
    const out = [], by = new Map(), warn = (short) => out.push({ short });
    items.forEach((it) => by.set(it.i, [...(by.get(it.i) || []), it]));
    const per = (key) => { const m = new Map(); items.forEach((it) => { const k = it.f[key]; if (k) m.set(k, new Set([...(m.get(k) || []), it.i])); }); return m; };
    const pg = per('presenter'), vg = per('voice'), asked = new Set([...pg.values()].flatMap((x) => [...x]));
    if (pg.size > 1) warn('The presenter would switch between a man and a woman.');
    if (pg.size) {
      const same = pg.size === 1 && ctx.current && pg.has(ctx.current), rest = same ? [] : ctx.presenter.filter((i) => !asked.has(i));
      if (rest.length) warn(`The presenter would stay as before in ${sc(rest)}.`);
      if (same) out.push({ note: `The presenter is already ${WORD[ctx.current]} in this video.` });
    }
    if (vg.size > 1) warn(`The voice would switch between ${[...vg.keys()].join(' and ')}.`);
    by.forEach((its, i) => {
      const p = its.map((x) => x.f.presenter).find(Boolean), vo = its.map((x) => x.f.voice).find(Boolean), where = sc([i]);
      if (p && vo && p !== vo) warn(`The voice wouldn’t match the presenter in ${where}.`);
      const looks = new Set(its.flatMap((x) => x.f.looks || []));
      looks.forEach((k) => { const o = OPPOSITE[k]; if (looks.has(o) && k < o) warn(`${cap(k)} and ${o} cancel each other out in ${where}.`); });
      [['script', 'scripts'], ['onscreen', 'on-screen texts'], ['text', 'texts']].forEach(([field, name]) => {
        if (new Set(its.map((x) => x.f[field]).filter(Boolean)).size > 1) warn(`${cap(where)} would get two different ${name}.`);
      });
      if (new Set(its.map((x) => x.f.length).filter(Boolean)).size > 1) warn(`${cap(where)} would be both shorter and longer.`);
    });
    return out;
  };
  // One edit per scene, requests for the same scene joined
  const perScene = (items) => {
    const per = new Map();
    items.filter((it) => it.text.trim()).forEach((it) => { const t = per.get(it.i); per.set(it.i, !t ? it.text : t.includes(it.text) ? t : `${t}. ${it.text}`); });
    return [...per].sort((a, b) => a[0] - b[0]).map(([i, text]) => ({ i, text }));
  };
  // "scene 1", "scenes 7, 10 and 15", each number a marker ⟦index⟧ shown as a link (links) or text (plain)
  const sc = (a) => { a = [...new Set(a)].sort((x, y) => x - y).map((i) => `⟦${i}⟧`); return `${a.length > 1 ? 'scenes' : 'scene'} ${a.join(', ').replace(/, (⟦\d+⟧)$/, ' and $1')}`; };
  const plain = (t) => String(t).replace(/⟦(\d+)⟧/g, (_, i) => String(+i + 1));
  const link = (i, text) => `<a href="#" class="ch-scn" data-chscene="${i}" title="Go to scene ${+i + 1}">${text}</a>`;
  const links = (html) => String(html).replace(/\b([Ss]cene) ⟦(\d+)⟧/g, (_, w, i) => link(i, `${w} ${+i + 1}`)).replace(/⟦(\d+)⟧/g, (_, i) => link(i, String(+i + 1)));
  return { read, conflicts, perScene, sc, plain, links };
})();

// ── 2. A message to requests, one per scene: "Make scene 1 darker and scene 2 brighter" is two ──
const chatItems = (list, text) => {
  const n = V().scenes.length, named = scenesIn(text, n);
  if (named.length > 1 && !ALL_SCENES.test(text)) {
    // split at and , ; . (not in "scenes 1 and 2"); a clause with no scene joins the one before
    const out = [];
    text.split(/\s*(?:[;.]|,?\s+and\s+|,)\s*(?!\s*0?\d)/i).filter(Boolean).forEach((p) => {
      const s = scenesIn(p, n); if (s.length) s.forEach((i) => out.push({ i, text: p.trim() })); else if (out.length) out.at(-1).text += ` and ${p}`;
    });
    if (out.length) return out;
  }
  return [...new Set(list)].filter((i) => i < n).map((i) => ({ i, text }));
};

// ── 3. The plan card: warnings, then a bullet per change, then Confirm / Cancel. opts: { text, kind (whole-video), only } ──
const chatConfirm = async (items, opts = {}) => {
  const v = V(); if (!v || !items.length) return;
  const ctx = { presenter: [...v.scenes.keys()].filter((i) => hasPresenter(v.scenes[i])), current: v.demo ? 'male' : null };
  const whole = opts.text || items.map((x) => x.text).join(' ');
  const reqs = items.map((it) => ({ ...it, f: TurboChat.read(it.text, whole) })), found = TurboChat.conflicts(reqs, ctx);
  const phrase = (f) => {   // [verb, the rest]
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
  const bullets = [];
  reqs.forEach((r) => phrase(r.f).forEach(([verb, rest]) => {
    const b = bullets.find((x) => x.verb === verb && x.rest === rest);
    if (!b) bullets.push({ verb, rest, scenes: [r.i] }); else if (!b.scenes.includes(r.i)) b.scenes.push(r.i);
  }));
  const where = (s) => new Set(s).size === v.scenes.length && s.length > 2 ? 'in all scenes' : `in ${TurboChat.sc(s)}`;
  const line = (x) => `<li>${TurboChat.links(esc(x))}</li>`;
  const flags = found.filter((c) => c.short).map((c) => line(c.short)).join(''), notes = found.filter((c) => c.note).map((c) => line(c.note)).join('');
  await wait(300); if (!alive(v)) return;
  const m = pBot('<div class="ch-body">' + (flags ? `<div class="ch-sec ch-hot"><ul class="ch-list">${flags}</ul></div>` : '')
    + `<div class="ch-sec"><p class="ch-title">Plan</p><ul class="ch-list">${bullets.map((b) => `<li><b>${esc(b.verb)}</b> ${esc(b.rest)} <b>${TurboChat.links(esc(where(b.scenes)))}</b></li>`).join('')}${notes}</ul></div></div>`
    + '<div class="ch-actions"><button class="btn-sm" data-chgo>Confirm</button><button class="btn-line" data-chcancel>Cancel</button></div>');
  m.classList.add('p-plan');
  m.addEventListener('click', (e) => {   // once answered, the buttons go
    const act = e.target.closest('[data-chgo],[data-chcancel]'); if (!act || !alive(v)) return;
    m.querySelector('.ch-actions').remove();
    if (act.matches('[data-chcancel]')) pBot('<p>No changes made.</p>'); else chatApply(v, TurboChat.perScene(reqs));
  });
};
// Runs the confirmed edits, a re-render per scene; several scenes share one work row
const chatApply = async (v, edits) => {
  if (!edits.length) return pBot('<p>Nothing left to change after your choices.</p>');
  if (edits.some((e) => v.scenes[e.i].state !== 'idle')) return pBot('<p>One or more of these scenes are still generating. Try again when they’re ready.</p>');
  const n = new Set(edits.map((e) => e.i)).size, many = edits.length > 1, row = many ? workRow('Ok, working on it…') : null;
  await Promise.all(edits.map((e) => regen(e.i, { text: e.text, grouped: many })));
  row?.done(n > 1 ? `${n} scenes updated` : `${cap(TurboChat.plain(TurboChat.sc([edits[0].i])))} updated`);
  if (many && alive(v)) pBot(previewCard());
};
// Scene numbers in the chat are links to the scene
pStream.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-chscene]'); if (!a) return;
  e.preventDefault(); setPlaying(false); selectScene(+a.dataset.chscene, { still: true });
});
