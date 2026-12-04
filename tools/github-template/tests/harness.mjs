// Shared test setup: opens the prototype in Chromium with the project files served from disk.
// AI modes:  'none'   – no claude.ai runtime, /api/ai answers 501 → built-in templates
//            'sample' – a fake claude.ai `sample` capability (as on claude.ai)
//            'server' – a fake /api/ai endpoint (as with server.mjs and a real key)
// No API key is needed and nothing is sent to Claude.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };
export const BASE = 'http://proto.test/';

// Same fake answers for both AI transports, chosen from the task
export const fakeAnswer = (task, prompt) => {
  const q = (prompt.match(/Question: (.*)/) || [])[1] || '';
  if (task === 'directions') return { directions: ['A', 'B', 'C'].map(x => ({ label: `Direction ${x}`, full: `Idea ${x} for: ${q}` })) };
  if (task === 'revise') return { full: 'Revised draft, shorter and punchier.' };
  return { full: `Expanded draft for "${q}" with concrete detail across three sentences.` };
};

export async function launch() { return chromium.launch(); }

export async function openPage(browser, { ai = 'none', file = 'index.html' } = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (ai === 'sample') await page.addInitScript(() => {
    const taskOf = (p) => /exactly 3/.test(p) ? 'directions' : /^Revise/.test(p) ? 'revise' : 'expand';
    const s = async () => ({ text: '' });
    s.json = async (p) => { await new Promise(r => setTimeout(r, 300)); return window.__fakeAnswer(taskOf(p), p); };
    window.claude = { use: async (n) => n === 'sample' ? s : null };
  });
  if (ai === 'sample') await page.addInitScript(`window.__fakeAnswer = ${fakeAnswer.toString()};`);
  await page.route(`${BASE}**`, async (route) => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname === '/api/ai') {
      if (ai !== 'server') return route.fulfill({ status: 501, contentType: 'application/json', body: '{"error":"off"}' });
      const { task, prompt } = JSON.parse(req.postData());
      await new Promise(r => setTimeout(r, 300));
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(fakeAnswer(task, prompt)) });
    }
    const rel = url.pathname === '/' ? file : url.pathname.slice(1);
    const p = path.join(root, rel);
    if (!p.startsWith(root) || !fs.existsSync(p)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ contentType: TYPES[path.extname(p)] || 'application/octet-stream', body: fs.readFileSync(p) });
  });
  await page.goto(BASE);
  await page.waitForTimeout(400);
  return { page, errors };
}

// Tiny reporter
export function reporter(name) {
  let failed = 0;
  console.log(`\n${name}`);
  return {
    check(label, ok, detail = '') { if (!ok) failed++; console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`); },
    done() { console.log(failed ? `\n${failed} failed` : '\nAll passed'); process.exitCode = failed ? 1 : 0; },
  };
}
