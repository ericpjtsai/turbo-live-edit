/* How a request changes the video: Claude's editScene answer (else keyword rules), re-rendering a scene, whole-video
   changes, music. chat/logic.js calls these after Confirm */
const VERBS = 'add make change remove use shorten put swap replace show zoom turn give move rewrite set cut drop try keep fix lengthen include mention say write delete update'.split(' ');
const gerund = (w) => VERBS.includes(w) && `${/[^aeiouy]e$/.test(w) ? w.slice(0, -1) : /^(put|swap|set|cut|drop)$/.test(w) ? w + w.at(-1) : w}ing`;
// "make it darker and change the text" → "Got it — making it darker and changing the text in scene 2."
const replyFor = (text, i) => {
  const clean = text.trim().replace(/[.!]+$/, '').replace(/\s+(?:in|to|for|on)\s+scenes?\s*0?\d+\b/gi, '').replace(/^(?:in\s+)?scenes?\s*0?\d+\s*[:,-]?\s*/i, '').replace(/\bscenes?\s*0?\d+\b/gi, 'it');
  let ok = true;
  const out = clean.replace(/^please\s+/i, '').split(/(\s+and\s+)/).map((x, k) => {
    if (k % 2) return x;
    const m = x.match(/^(\w+)\b(.*)$/), g = m && gerund(m[1].toLowerCase()); if (k === 0 && !g) ok = false; return g ? g + m[2] : x;
  }).join('');
  return ok ? `Got it — ${out} in scene ${i + 1}.` : `Got it — updating scene ${i + 1}: “${clean}”.`;
};
const looksIn = (text) => LOOK_WORDS.filter(([, re]) => re.test(text)).map(([k]) => k);
// Without Claude: quoted text replaces the on-screen text or script, "shorter" keeps about half, looks from keywords
const fallbackEdit = (sc, text, i) => {
  let { script, onscreen, imagePrompt } = verOf(sc), textChanged = true;
  const said = ((text.match(/[“"]([^”"]+)[”"]/) || [])[1] || (text.match(/\b(?:to|say|says|reads?)\s*[:]?\s*(.+)$/i) || [])[1])?.trim();
  const aboutText = /\b(on[- ]screen|title|caption|headline|text)\b/i.test(text), aboutScript = /\b(script|line|voice ?over|narrat\w*|says?|said|words?)\b/i.test(text);
  if (said && aboutText && !aboutScript) onscreen = said;
  else if (said && aboutScript) script = `“${said.replace(/^[“"]|[”"]$/g, '')}”`;
  else if (/\b(shorten|shorter|trim|tighten|cut (?:it )?down|fewer words)\b/i.test(text)) {
    const plain = script.replace(/^[“"]|[”"]$/g, ''), parts = plain.match(/[^.!?]+[.!?]+/g) || [plain], words = plain.split(/\s+/);
    script = `“${(parts.length > 1 ? parts.slice(0, Math.ceil(parts.length / 2)).join('') : words.slice(0, Math.max(4, Math.ceil(words.length * 0.6))).join(' ')).trim()}”`;
  } else textChanged = false;
  const looks = looksIn(text);
  if (!textChanged || looks.length) imagePrompt = `${imagePrompt.replace(/\s*Change: .*$/s, '')} Change: ${text.trim().replace(/[.]+$/, '')}.`;
  return { reply: replyFor(text, i), script, onscreen, imagePrompt, looks, newTake: !textChanged && !looks.length };
};
const aiEdit = async (v, i, text) => {
  const sc = v.scenes[i], t = verOf(sc);
  const others = v.scenes.map((s, k) => k === i ? null : `${k + 1}: ${verOf(s).script}`).filter(Boolean).join('\n');
  const r = await aiJSON('editScene', { n: two(i + 1), total: v.scenes.length, dur: sc.dur, script: t.script, onscreen: t.onscreen, imagePrompt: t.imagePrompt, others, instruction: text, brief: `Video request: "${S.prompt}"` }, 9000);
  if (typeof r?.script !== 'string' || typeof r.imagePrompt !== 'string') return null;
  const looks = (Array.isArray(r.looks) ? r.looks : []).filter((k) => LOOKS.includes(k)), onscreen = typeof r.onscreen === 'string' ? r.onscreen.trim() : t.onscreen;
  const textChanged = r.script.trim() !== t.script.trim() || onscreen !== String(t.onscreen || '').trim();
  return { reply: String(r.reply || replyFor(text, i)), script: r.script.trim() || t.script, onscreen, imagePrompt: r.imagePrompt.trim() || t.imagePrompt, looks: [...new Set([...looks, ...looksIn(text)])], newTake: !textChanged && !looks.length };
};

// Re-render one scene: the edit becomes a new take (sc.versions, sc.cur); grouped: the caller shows one work row
const GEN_MS = 4200;   // simulated re-render (text-only edits: 1s)
const regen = async (i, { text, grouped = false }) => {
  const v = V(), sc = v?.scenes[i]; if (sc?.state !== 'idle') return;
  v.finalReady = false; if (hasPresenter(sc)) sc.lipReady = false; setState(sc, 'gen'); render();
  const t0 = Date.now(), row = grouped ? null : workRow('Ok, working on it…');
  const [ai] = await Promise.all([aiEdit(v, i, text), wait(700)]); if (!alive(v)) return;
  const next = ai || fallbackEdit(sc, text, i);
  if (!grouped) pBot(`<p>${esc(next.reply)}</p>`);
  await wait((/\b(title|text|caption|headline|script)\b/i.test(text) ? 1000 : GEN_MS) - (Date.now() - t0)); if (!alive(v)) return;
  sc.versions.push({ script: next.script, onscreen: next.onscreen, imagePrompt: next.imagePrompt, look: mergeLook(verOf(sc).look, next.looks, next.newTake), note: `Edit: ${text}` });
  sc.cur = sc.versions.length - 1; sc.assetReady = false; sc._ed = true; setState(sc, 'idle'); render();
  if (row) { row.done(`Scene ${i + 1} updated`); pBot(previewCard()); }
};

// The scenes a message names: "scene 3", "scenes 2 and 4", "scenes 2 to 5", "all scenes"
const ALL_SCENES = /\b(all|every|each)\s+(?:the\s+)?scenes?\b|\b(whole|entire)\s+video\b/i;
const scenesIn = (text, n) => {
  if (ALL_SCENES.test(text)) return [...Array(n).keys()];
  const out = new Set();
  for (const m of text.matchAll(/\bscenes?\s*((?:0?\d+(?:\s*(?:,|and|&|to|-)\s*)?)+)/gi)) {
    const nums = m[1].match(/\d+/g).map(Number), range = /\bto\b|-/.test(m[1]) && nums.length === 2;
    (range ? Array.from({ length: Math.max(0, nums[1] - nums[0] + 1) }, (_, k) => nums[0] + k) : nums).forEach((x) => { if (x >= 1 && x <= n) out.add(x - 1); });
  }
  return [...out];
};
const MUSIC_PICK = [[/\b(no|without|remove|drop|turn off)\b.*\bmusic\b|\bmusic\b.*\b(off|out)\b/i, 'No music'], [/\b(calm|quiet|soft|gentle|relax\w*|slow\w*)\b/i, 'Calm focus'],
  [/\b(energetic|energy|pop|fast\w*|hype|exciting)\b/i, 'Energetic pop'], [/\b(upbeat|corporate|happy|positive)\b/i, 'Upbeat corporate']];
const changeMusic = async (text) => {   // under every scene, so nothing re-renders
  const keys = Object.keys(MUSIC), pick = MUSIC_PICK.find(([re]) => re.test(text))?.[1] || keys[(keys.indexOf(S.answers.music) + 1) % keys.length];
  S.answers.music = pick; V().musicName = null; syncSoundtrack(V(), true); render();
  await wait(400);
  pBot(pick === 'No music' ? '<p>Music removed. The video is voiceover only now.</p>' : `<p>Music changed to ${esc(MUSIC[pick].name)}. It plays under every scene, so no scene needs to be re-rendered.</p>`);
};
const askWhich = (text) => {
  const v = V(), m = pBot(`<p>Which scene should I change?</p><div class="p-chips">${v.scenes.map((_, i) => `<button class="p-chip" data-pick="${i}">${sceneName(i)}</button>`).join('')}<button class="p-chip" data-pick="all">All scenes</button></div>`);
  m.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b || !alive(v)) return;
    m.querySelectorAll('[data-pick]').forEach((x) => { x.disabled = true; });
    applyTo(b.dataset.pick === 'all' ? [...v.scenes.keys()] : [+b.dataset.pick], text);
  });
};
// Every edit is said back as a plan; nothing changes until Confirm
const applyTo = (list, text) => chatConfirm(chatItems(list, text), { text });
// Changes that reach every scene (what the brief sets, colours, fonts, the character…), by keyword
const GLOBAL_KINDS = [
  [/\b(characters?|presenters?|avatars?|spokesperson|host|actor)\b/i, 'the character'],
  [/\bbrand(?:\s*kit|ing)?\b|\blogo\b/i, 'the brand kit'],
  [/\b(colou?rs?|palette|colou?r\s*scheme|theme)\b/i, 'the colours'],
  [/\b(fonts?|typefaces?|typography)\b/i, 'the fonts'],
  [/\bnarrative\b|\bstory\s*(?:line|flow|arc)?\b|\b(?:re-?order|order of (?:the )?scenes|flow|pacing|structure)\b/i, 'the narrative flow'],
  [/\b(tone|mood|overall (?:style|look))\b/i, 'the tone'],
  [/\b(narrator|voice\s*-?over|voice)\b/i, 'the narrator voice'],
  [/\b(language|translate|translation)\b/i, 'the language'],
  [/\b(audience|viewers?)\b|\bfor (?:new |our |the )?(?:managers|employees|staff|customers|clients|executives|students|beginners|hires|leaders|team)\b/i, 'the audience'],
  [/\b(video length|length of the video|duration|running time)\b|\b\d+\s*(?:min(?:ute)?s?|sec(?:ond)?s?)\s+(?:long|video)\b/i, 'the length'],
  [/\b(format|video type|template|preset)\b/i, 'the format'],
  [/\b(goal|objective|purpose|call to action|cta|success measure|key message)\b/i, 'the goal'],
  [/\b(visual style|art style|illustrat\w*|cartoon|realistic|photo-?real\w*|3d|flat style)\b/i, 'the visual style'],
  [/\b(subtitles?|captions?)\b/i, 'the subtitles'],
  [/\bmust include\b|\b(project )?brief\b/i, 'the project brief'],
  [/\baspect ratio\b|\b(16:9|9:16|1:1|vertical|square|landscape)\b/i, 'the aspect ratio'],
];
const globalKind = (text) => GLOBAL_KINDS.find(([re]) => re.test(text))?.[1] || null;
// The character changes only where the presenter is on screen
const globalScope = (kinds) => {
  const v = V(), all = [...v.scenes.keys()], on = all.filter((i) => hasPresenter(v.scenes[i]));
  return kinds.every((k) => k === 'the character') && on.length ? on : all;
};
const confirmGlobal = (text, kind, list) => {
  const v = V(), scope = globalScope([kind]), sel = [...new Set(list)].filter((i) => i < v.scenes.length);
  const only = sel.length && sel.some((i) => scope.includes(i)) && scope.some((i) => !sel.includes(i)) ? sel : null;
  chatConfirm([...new Set([...scope, ...sel])].sort((a, b) => a - b).map((i) => ({ i, text })), { text, kind, only });
};
