/* Scene edits: how a request changes a scene (Claude's editScene answer, or keyword rules without Claude),
   regeneration of one scene, whole-video changes and music. Called by the chat (chat/video-chat.js). */

// ── Edits: Claude rewrites the scene; without Claude, a keyword pass handles the common asks ──
const GERUND = { add: 'adding', make: 'making', change: 'changing', remove: 'removing', use: 'using', shorten: 'shortening', put: 'putting', swap: 'swapping', replace: 'replacing', show: 'showing', zoom: 'zooming', turn: 'turning', give: 'giving', move: 'moving', rewrite: 'rewriting', set: 'setting', cut: 'cutting', drop: 'dropping', try: 'trying', keep: 'keeping', fix: 'fixing', lengthen: 'lengthening', include: 'including', mention: 'mentioning', say: 'saying', write: 'writing', delete: 'deleting', update: 'updating' };
const replyFor = (text, i) => {
  const clean = text.trim().replace(/[.!]+$/, '').replace(/\s+(?:in|to|for|on)\s+scenes?\s*0?\d+\b/gi, '').replace(/^(?:in\s+)?scenes?\s*0?\d+\s*[:,-]?\s*/i, '').replace(/\bscenes?\s*0?\d+\b/gi, 'it');
  // "make it darker and change the text" → "making it darker and changing the text"
  const parts = clean.replace(/^please\s+/i, '').split(/(\s+and\s+)/);
  let ok = true;
  const out = parts.map((x, k) => { if (k % 2) return x; const m = x.match(/^(\w+)\b(.*)$/), g = m && GERUND[m[1].toLowerCase()]; if (k === 0 && !g) ok = false; return g ? g + m[2] : x; }).join('');
  return ok ? `Got it — ${out} in ${sceneName(i).toLowerCase()}.` : `Got it — updating ${sceneName(i).toLowerCase()}: “${clean}”.`;
};
const looksIn = (text) => LOOK_WORDS.filter(([, re]) => re.test(text)).map(([k]) => k);
const fallbackEdit = (sc, text, i) => {
  const ver = verOf(sc), base = sc.draft ? { ...ver, ...sc.draft } : ver;
  let { script, onscreen, imagePrompt } = base;
  const quoted = (text.match(/[“"]([^”"]+)[”"]/) || [])[1];
  const to = (text.match(/\b(?:to|say|says|reads?)\s*[:]?\s*(.+)$/i) || [])[1];
  const aboutText = /\b(on[- ]screen|title|caption|headline|text)\b/i.test(text), aboutScript = /\b(script|line|voice ?over|narrat\w*|says?|said|words?)\b/i.test(text);
  let textChanged = false;
  if ((quoted || to) && aboutText && !aboutScript) { onscreen = (quoted || to).trim(); textChanged = true; }
  else if ((quoted || to) && aboutScript) { script = `“${(quoted || to).trim().replace(/^[“"]|[”"]$/g, '')}”`; textChanged = true; }
  else if (/\b(shorten|shorter|trim|tighten|cut (?:it )?down|fewer words)\b/i.test(text)) {
    const plain = script.replace(/^[“"]|[”"]$/g, ''), parts = plain.match(/[^.!?]+[.!?]+/g) || [plain];
    const keep = parts.length > 1 ? parts.slice(0, Math.max(1, Math.ceil(parts.length / 2))).join('').trim() : plain.split(/\s+/).slice(0, Math.max(4, Math.ceil(plain.split(/\s+/).length * .6))).join(' ');
    script = `“${keep.trim()}”`; textChanged = true;
  }
  const looks = looksIn(text);
  if (!textChanged || looks.length) imagePrompt = `${imagePrompt.replace(/\s*Change: .*$/s, '')} Change: ${text.trim().replace(/[.]+$/, '')}.`;
  return { reply: replyFor(text, i), script, onscreen, imagePrompt, looks, newTake: !textChanged && !looks.length };
};
const otherScenes = (v, i) => v.scenes.map((s, k) => k === i ? null : `${k + 1}: ${verOf(s).script}`).filter(Boolean).join('\n');
const videoBrief = () => `Video request: "${S.prompt}"`;
const aiEdit = async (v, i, text) => {
  const sc = v.scenes[i], ver = sc.draft ? { ...verOf(sc), ...sc.draft } : verOf(sc);
  const r = await aiJSON('editScene', { n: two(i + 1), total: v.scenes.length, dur: sc.dur, script: ver.script, onscreen: ver.onscreen, imagePrompt: ver.imagePrompt, others: otherScenes(v, i), instruction: text, brief: videoBrief() }, 9000);
  if (!r || typeof r.script !== 'string' || typeof r.imagePrompt !== 'string') return null;
  const looks = (Array.isArray(r.looks) ? r.looks : []).filter(k => LOOKS.includes(k));
  const textChanged = r.script.trim() !== ver.script.trim() || String(r.onscreen || '').trim() !== String(ver.onscreen || '').trim();
  return { reply: String(r.reply || replyFor(text, i)), script: r.script.trim() || ver.script, onscreen: typeof r.onscreen === 'string' ? r.onscreen.trim() : ver.onscreen,
    imagePrompt: r.imagePrompt.trim() || ver.imagePrompt, looks: [...new Set([...looks, ...looksIn(text)])], newTake: !textChanged && !looks.length };
};

// Re-render one scene. The rest of the video stays playable; the result is a new version that can be undone.
const regen = async (i, { text = '', take = false, fromDraft = false, grouped = false } = {}) => {
  const v = V(), sc = v?.scenes[i]; if (!sc || sc.state !== 'idle') return;
  v.finalReady=false; if(['avatar','mixed'].includes(sc.kind))sc.lipReady=false; sc.state = 'gen'; const t0 = Date.now(), prev = sc.cur, prevAssetReady=sc.assetReady;
  if (v.listen === i) stopListen();
  renderThumbs(); renderPlayer(); renderCard(true); if (v.playing && v.at === i) narrate(i);
  const row = grouped ? { done() {} } : workRow('Ok, working on it…');   // grouped: the caller shows one row for all scenes
  let next;
  if (text) {
    const [ai] = await Promise.all([aiEdit(v, i, text), wait(700)]);
    if (!alive(v)) return;
    next = ai || fallbackEdit(sc, text, i);
    if(!grouped)pBot(`<p>${esc(next.reply)}</p>`);
  } else {
    const base = verOf(sc), d = fromDraft ? sc.draft : null;
    next = { script: d?.script ?? base.script, onscreen: d?.onscreen ?? base.onscreen, voice: d?.voice ?? base.voice, imagePrompt: base.imagePrompt, looks: [], newTake: take };
  }
  await wait(Math.max(0, (/\b(title|text|caption|headline|script)\b/i.test(text)?1000:GEN_MS) - (Date.now() - t0)));
  if (!alive(v)) return;
  const base = verOf(sc);
  sc.versions.push({ script: next.script, onscreen: next.onscreen, imagePrompt: next.imagePrompt, voice: next.voice || base.voice, look: mergeLook(base.look, next.looks, next.newTake),
    note: text ? `Edit: ${text}` : fromDraft ? 'Your edits' : 'New take' });
  sc.cur = sc.versions.length - 1; sc.draft = null; sc.hist = []; sc.assetReady=false; sc.state = 'idle'; sc._ed = true; if (v.sugg?.i === i) v.sugg = null;
  if (v.inline && v.sel === i) v.inline = null;
  renderThumbs(); renderPlayer(); renderCard(true);
  row.done(`${sceneName(i)} updated`);
  if(grouped)return;
  pBot(pResult({ title: 'Preview', attrs: 'data-tabgo="video"' }));
};

// Which scenes does a message talk about? "scene 3", "scenes 2 and 4", "all scenes"
const scenesIn = (text, n) => {
  if (/\b(all|every|each)\s+(?:the\s+)?scenes?\b|\b(whole|entire)\s+video\b/i.test(text)) return [...Array(n).keys()];
  const out = new Set();
  for (const m of text.matchAll(/\bscenes?\s*((?:0?\d+(?:\s*(?:,|and|&|to|-)\s*)?)+)/gi)) {
    const nums = m[1].match(/\d+/g).map(Number), range = /\bto\b|-/.test(m[1]) && nums.length === 2;
    (range ? Array.from({ length: Math.max(0, nums[1] - nums[0] + 1) }, (_, k) => nums[0] + k) : nums).forEach(x => { if (x >= 1 && x <= n) out.add(x - 1); });
  }
  return [...out];
};
const MUSIC_PICK = [[/\b(no|without|remove|drop|turn off)\b.*\bmusic\b|\bmusic\b.*\b(off|out)\b/i, 'No music'], [/\b(calm|quiet|soft|gentle|relax\w*|slow\w*)\b/i, 'Calm focus'],
  [/\b(energetic|energy|pop|fast\w*|hype|exciting)\b/i, 'Energetic pop'], [/\b(upbeat|corporate|happy|positive)\b/i, 'Upbeat corporate']];
const changeMusic = async (text) => {
  const keys = Object.keys(MUSIC_INFO), now = S.answers.music;
  const pick = MUSIC_PICK.find(([re]) => re.test(text))?.[1] || keys[(keys.indexOf(now) + 1) % keys.length];
  S.answers.music = pick; V().musicName = null; syncVideoMusic(); renderPlayer(); renderMusic();
  await wait(400);
  pBot(pick === 'No music' ? '<p>Music removed. The video is voiceover only now.</p>' : `<p>Music changed to ${esc(MUSIC_INFO[pick][0])}. It plays under every scene, so no scene needs to be re-rendered.</p>`);
};
const askWhich = (text) => {
  const v = V();
  const m = pBot(`<p>Which scene should I change?</p><div class="p-chips">${v.scenes.map((s, i) => `<button type="button" class="p-chip" data-pick="${i}">${sceneName(i)}</button>`).join('')}<button type="button" class="p-chip" data-pick="all">All scenes</button></div>`);
  m.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b || !alive(v)) return;
    m.querySelectorAll('[data-pick]').forEach(x => { x.disabled = true; });
    const list = b.dataset.pick === 'all' ? [...v.scenes.keys()] : [+b.dataset.pick];
    applyTo(list, text);
  });
};
const applyTo = (list, text, sure) => {
  if (!sure) { chatConfirm(chatItems(list, text), { from: 'typed', text }); return; }   // CHAT: say the plan back first
  const v=V(); if(!v||v.finalizing)return;
  const selected=[...new Set(list)], explicit=scenesIn(text,v.scenes.length);
  // Local prototype heuristic: character consistency in sample story, not AI analysis.
  const cross=/\b(character|elf|person)\b/i.test(text)&&/\b(male|female|gender|same|replace|swap)\b/i.test(text);
  const proposed=[...new Set([...selected,...explicit,...(cross&&v.demo?[0,3].filter(i=>i<v.scenes.length):[])])].sort((a,b)=>a-b);
  const execute=async(indices)=>{
    if(!alive(v))return;
    if(indices.some(i=>v.scenes[i].state!=='idle')){pBot('<p>One or more affected scenes are still generating. Please try again when they are ready.</p>');return;}
    const previous=indices.map(i=>[i,v.scenes[i].cur,v.scenes[i].assetReady]);
    const gRow=indices.length>1?workRow('Ok, working on it…'):null;await Promise.all(indices.map(i=>regen(i,{text,grouped:indices.length>1})));gRow?.done(`${indices.length} scenes updated`);
    if(!alive(v)||indices.length===1)return;
    const m=pBot(`<p>${indices.map(sceneName).join(', ')} updated. Other scenes remain unchanged. Visual asset changes use sample media in this prototype.</p><button class="btn-line" data-v2undo>Undo changes</button>`);
    m.querySelector('[data-v2undo]').onclick=e=>{if(!alive(v)||previous.some(([i])=>v.scenes[i].state!=='idle'))return;e.currentTarget.disabled=true;previous.forEach(([i,k,ready])=>{v.scenes[i].cur=k;v.scenes[i].assetReady=ready;});renderThumbs();renderPlayer();renderCard(true);pBot('<p>Previous versions restored.</p>');};
  };
  if(sure||(proposed.length===1&&selected.length===1)){execute(sure?selected:proposed);return;}
  const added=proposed.some(i=>!selected.includes(i));
  const m=pBot(`<p>${added?'This request may affect more scenes than you selected.':'Please confirm the scope before I make changes.'}</p><div class="v2-plan">${proposed.map(i=>`<div class="v2-plan-row"><b>${sceneName(i)}</b><span>${esc(text)}</span></div>`).join('')}<div class="v2-plan-actions"><button class="btn-sm" data-scope="all">Confirm changes</button>${added?'<button class="btn-line" data-scope="selected">Selected scenes only</button>':''}<button class="btn-line" data-scope="cancel">Cancel</button></div></div>`);
  m.addEventListener('click',e=>{const b=e.target.closest('[data-scope]');if(!b||!alive(v)||b.disabled)return;m.querySelectorAll('[data-scope]').forEach(x=>x.disabled=true);if(b.dataset.scope==='cancel'){pBot('<p>No changes made.</p>');return;}execute(b.dataset.scope==='all'?proposed:selected);});
};
// A change that reaches every scene (anything the Project brief sets, colours, fonts, the character…) is confirmed first:
// all scenes, only the scenes you selected, or cancel. Local prototype heuristic, not AI analysis.
const GLOBAL_KINDS = [
  [/\b(characters?|presenters?|avatars?|spokesperson|host|actor)\b/i, 'the character'],
  [/\bbrand(?:\s*kit|ing)?\b|\blogo\b/i, 'the brand kit'],
  [/\b(colou?rs?|palette|colou?r\s*scheme|theme)\b/i, 'the colours'],
  [/\b(fonts?|typefaces?|typography)\b/i, 'the fonts'],
  [/\bnarrative\b|\bstory\s*(?:line|flow|arc)?\b|\b(?:re-?order|order of (?:the )?scenes|flow|pacing|structure)\b/i, 'the narrative flow'],
  [/\b(tone|mood|overall (?:style|look))\b/i, 'the tone'],
  [/\b(narrator|voice\s*-?over|voice)\b/i, 'the narrator voice'],
  [/\b(language|translate|translation)\b/i, 'the language'],
  // Anything else the Project brief sets is a whole-video change too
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
// The scenes a whole-video change reaches: the character only where the presenter is on screen; anything else every scene
const globalScope = (kinds) => { const v = V(), all = [...v.scenes.keys()]; if (kinds.every(k => k === 'the character')) { const on = all.filter(i => ['avatar', 'mixed'].includes(v.scenes[i].kind)); if (on.length) return on; } return all; };
const confirmGlobal = async (text, kind, list) => {   // CHAT: the plan covers every scene the change reaches
  const v = V(), scope = globalScope([kind]), sel = [...new Set(list)].filter(i => i < v.scenes.length);
  const only = sel.length && sel.some(i => scope.includes(i)) && scope.some(i => !sel.includes(i)) ? sel : null;
  chatConfirm([...new Set([...scope, ...sel])].sort((a, b) => a - b).map(i => ({ i, text })), { from: 'typed', text, kind, only });
};
