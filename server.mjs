// Local server for the Turbo prototype.
//  - serves index.html, styles/, src/, chat/, scenes/ and version-8/ (each index.html gets window.TURBO_AI_ENDPOINT = '/api/ai')
//  - POST /api/ai  { task: "editScene", prompt }  →  JSON answer from Claude (schemas in src/ai-prompts.js)
//
// The API key stays on the server (never in the browser). Config comes from .env:
//   ANTHROPIC_API_KEY   required for AI suggestions (without it /api/ai answers 501 and the page uses its templates)
//   TURBO_MODEL         default claude-haiku-5-5 (the cheapest Claude model; switch to claude-opus-5-5 for richer drafts)
//   TURBO_EFFORT        default low (fast answers; an edit waits at most 9 s before using the built-in rules)
//   PORT                default 3000
// Run: npm install, then npm start. Without a key the page still works, using its built-in rules.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';

const root = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(root, '.env')); } catch { /* no .env file: use the real environment */ }
// src/ai-prompts.js is a browser script that declares AI_PROMPTS; read the same file here
const AI_PROMPTS = new Function(`${fs.readFileSync(path.join(root, 'src/ai-prompts.js'), 'utf8')}\nreturn AI_PROMPTS;`)();

const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.TURBO_MODEL || 'claude-haiku-5-5';
const EFFORT = process.env.TURBO_EFFORT || 'low';
const hasCredentials = !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
const client = hasCredentials ? new Anthropic() : null;

const MAX_PROMPT = 8000;   // the prompts are short; this keeps the endpoint from being used as a general proxy
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mp4': 'video/mp4', '.jpg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif', '.md': 'text/markdown' };
const PUBLIC = [/^\/(version-8\/)?index\.html$/, /^\/(version-8\/)?(src|chat|styles)\/[\w.-]+\.(js|css)$/, /^\/version-8\/assets\/[\w.-]+\.gif$/, /^\/scenes\/[\w.-]+\.(jpg|png|mp4)$/];

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};

const readBody = (req) => new Promise((resolve, reject) => {
  let data = '';
  req.on('data', (c) => { data += c; if (data.length > MAX_PROMPT * 2) { reject(new Error('too large')); req.destroy(); } });
  req.on('end', () => resolve(data));
  req.on('error', reject);
});

// Haiku has no server-side refusal fallback; the larger models get one
const WITH_FALLBACK = !/haiku/i.test(MODEL);

async function askClaude(task, prompt) {
  const request = {
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: EFFORT, format: { type: 'json_schema', schema: AI_PROMPTS[task].schema } },
    messages: [{ role: 'user', content: prompt }],
  };
  const response = WITH_FALLBACK
    // If a safety classifier declines, the API re-runs the request on a fallback model in the same call
    ? await client.beta.messages.create({ ...request, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' })
    : await client.messages.create(request);
  if (response.stop_reason === 'refusal') return null;
  const text = response.content.find((b) => b.type === 'text')?.text;
  return text ? JSON.parse(text) : null;
}

async function handleAI(req, res) {
  if (!client) return send(res, 501, { error: 'No ANTHROPIC_API_KEY set; the page falls back to its templates.' });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch { return send(res, 400, { error: 'Invalid JSON body' }); }
  const { task, prompt } = body || {};
  if (!Object.hasOwn(AI_PROMPTS, task)) return send(res, 400, { error: `Unknown task. Use one of: ${Object.keys(AI_PROMPTS).join(', ')}` });
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > MAX_PROMPT) return send(res, 400, { error: 'prompt must be a non-empty string' });
  try {
    const answer = await askClaude(task, prompt);
    return answer ? send(res, 200, answer) : send(res, 502, { error: 'No answer' });
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) return send(res, 429, { error: 'Rate limited' });
    if (err instanceof Anthropic.APIError) { console.error(`Claude API error ${err.status}: ${err.message}`); return send(res, 502, { error: 'Claude API error' }); }
    if (err instanceof SyntaxError) return send(res, 502, { error: 'Answer was not valid JSON' });
    throw err;
  }
}

function serveFile(req, res) {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (url === '/version-8') { res.writeHead(301, { Location: '/version-8/' }); return res.end(); }
  const rel = url.endsWith('/') ? `${url}index.html` : url;
  if (!PUBLIC.some((re) => re.test(rel))) return send(res, 404, 'Not found', 'text/plain');
  const file = path.join(root, rel);
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found', 'text/plain');
    // the page asks this server for Claude answers
    if (rel.endsWith('/index.html')) data = String(data).replace('<script src=', `<script>window.TURBO_AI_ENDPOINT = '/api/ai';</script>\n<script src=`);
    send(res, 200, data, TYPES[path.extname(file)] || 'application/octet-stream');
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/ai') {
    handleAI(req, res).catch((err) => { console.error(err); send(res, 500, { error: 'Server error' }); });
  } else if (req.method === 'GET') serveFile(req, res);
  else send(res, 405, { error: 'Method not allowed' });
});

server.listen(PORT, () => {
  console.log(`Turbo prototype on http://localhost:${PORT}`);
  console.log(client ? `AI suggestions: ${MODEL} (effort ${EFFORT})` : 'AI suggestions off: set ANTHROPIC_API_KEY in .env to turn them on');
});
