/* Claude calls. Prompts and answer schemas are in src/ai-prompts.js. Transport, tried in order:
   1. claude.ai artifact runtime (`sample` capability)
   2. your own server: window.TURBO_AI_ENDPOINT (server.mjs sets it to '/api/ai')
   3. nothing: callers use built-in rules instead (see the keyword fallbacks in src/scene-edits.js) */
let sampler = null;
try { window.claude?.use?.('sample').then(x => { sampler = x; }).catch(() => {}); } catch (e) {}
let endpoint = window.TURBO_AI_ENDPOINT || null;
const AI_MODEL = 'claude-haiku-5-5';
const aiAvailable = () => !!(sampler || endpoint);
// Fast path: quick model tier, short prompts, and a hard time limit so the flow never waits on AI
const aiJSON = async (task, vars, ms = 6000) => {
  if (!aiAvailable()) return null;
  const prompt = AI_PROMPTS[task].build({ language: S.answers.language || 'English', ...vars, brief: vars.brief ?? videoBrief() });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    // Cheapest Claude model while testing; the runtime falls back to the quick tier if it can't use it
    if (sampler) return await sampler.json(prompt, { model: AI_MODEL, modelTier: 'quick', effort: 'low', signal: ctl.signal });
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task, prompt }), signal: ctl.signal });
    if (res.status === 404 || res.status === 501) { endpoint = null; return null; }   // no server here: stop trying
    return res.ok ? await res.json() : null;
  }
  catch (e) { if (e?.code === 'not_granted') sampler = null; return null; }
  finally { clearTimeout(timer); }
};
