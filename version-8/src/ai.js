/* Claude calls (prompts in src/ai-prompts.js). Through the claude.ai `sample` capability, else window.TURBO_AI_ENDPOINT
   (server.mjs), else none: callers fall back to keyword rules */
let sampler = null, endpoint = window.TURBO_AI_ENDPOINT || null;
try { window.claude?.use?.('sample').then((x) => { sampler = x; }, () => {}); } catch (e) {}
const AI_MODEL = 'claude-haiku-5-5';
// Quick tier and a time limit: the flow never waits on Claude
const aiJSON = async (task, vars, ms = 6000) => {
  if (!sampler && !endpoint) return null;
  const prompt = AI_PROMPTS[task].build({ language: S.answers.language || 'English', ...vars });
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
  try {
    if (sampler) return await sampler.json(prompt, { model: AI_MODEL, modelTier: 'quick', effort: 'low', signal: ctl.signal });
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task, prompt }), signal: ctl.signal });
    if (res.status === 404 || res.status === 501) { endpoint = null; return null; }   // no server here: stop trying
    return res.ok ? await res.json() : null;
  } catch (e) { if (e?.code === 'not_granted') sampler = null; return null; }
  finally { clearTimeout(timer); }
};
