// Shared test setup: opens the prototype in Chromium with the project files served from disk.
// AI modes (tasks: directions, expand, revise, scenes, editScene, rewriteScript):  'none'   – no claude.ai runtime, /api/ai answers 501 → built-in templates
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
export const CREDITS = { available: 1500000, total: 1500000, resetsOn: '2027-01-01' };   // server.mjs's demo balance

// Same fake answers for both AI transports, chosen from the task
export const fakeAnswer = (task, prompt) => {
  const q = (prompt.match(/Question: (.*)/) || [])[1] || '';
  if (task === 'scenes') { const n = +(prompt.match(/with exactly (\d+) items/) || [])[1] || 3; return { scenes: Array.from({ length: n }, (_, i) => ({ script: `“Claude script for scene ${i + 1}.”`, onscreen: `Claude text ${i + 1}`, imagePrompt: `Claude picture for scene ${i + 1}.` })) }; }
  if (task === 'rewriteScript') return { text: `Claude rewrite ${/different version/.test(prompt) ? 'again' : 'one'}.` };
  if (task === 'editScene') { const n = (prompt.match(/Scene (\d+) of/) || [])[1]; return { reply: `Got it — Claude is changing scene ${n}.`, script: `“Claude edit of scene ${n}.”`, onscreen: `Claude text ${n}`, imagePrompt: `Claude picture ${n}.`, looks: ['darker'] }; }
  if (task === 'directions') return { directions: ['A', 'B', 'C'].map(x => ({ label: `Direction ${x}`, full: `Idea ${x} for: ${q}` })) };
  if (task === 'revise') return { full: 'Revised draft, shorter and punchier.' };
  return { full: `Expanded draft for "${q}" with concrete detail across three sentences.` };
};

export async function launch() { return chromium.launch(); }

// mobile: a phone (touch screen, mobile viewport); pass viewport for its size, e.g. { width: 390, height: 844 }
export async function openPage(browser, { ai = 'none', file = 'index.html', start = true, viewport = { width: 1280, height: 900 }, mobile = false } = {}) {
  const page = mobile ? await (await browser.newContext({ viewport, isMobile: true, hasTouch: true })).newPage() : await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (ai === 'sample') await page.addInitScript(() => {
    const taskOf = (p) => /^Rewrite part of a voiceover/.test(p) ? 'rewriteScript' : /^Write the storyboard/.test(p) ? 'scenes' : /^You edit one scene/.test(p) ? 'editScene' : /exactly 3/.test(p) ? 'directions' : /^Revise/.test(p) ? 'revise' : 'expand';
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
    if (url.pathname === '/api/credits') return route.fulfill({ contentType: 'application/json', body: JSON.stringify(CREDITS) });   // as server.mjs
    const rel = url.pathname === '/' ? file : url.pathname.slice(1);
    const p = path.join(root, rel);
    if (!p.startsWith(root) || !fs.existsSync(p)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ contentType: TYPES[path.extname(p)] || 'application/octet-stream', body: fs.readFileSync(p) });
  });
  await page.goto(BASE + (start ? '#start' : ''));   // the page opens on the sample video; #start shows the start page and full flow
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
