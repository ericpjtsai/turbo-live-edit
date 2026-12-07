# Working on this prototype

## Source of truth
- `index.html` holds everything: markup, CSS and one main `<script>` (the last `<script>` block). Edit it directly.
- Preview clips are embedded as data URIs between `<!-- PRESET-MEDIA:START -->` and `<!-- PRESET-MEDIA:END -->`, and the sample video's source MP4, scene frames and stand-in art between `<!-- SCENE-MEDIA:START -->` and `<!-- SCENE-MEDIA:END -->`. Never hand-edit those blocks; change `presets/` or `scenes/` and run `python3 tools/inline_media.py`.
- After Confirm, the "Video" section of the script runs the live storyboard, editing and final generation (see `tools/github-template/docs/ALGORITHMS.md` §7b). The page opens on the sample video (ABC Company payroll explainer) as a live storyboard; `#start` shows the original start page and full flow (the tests use it); `#older-video` opens it as a video made before Export was released.
- Claude prompts and their answer schemas live in one block between `// AI-PROMPTS:START` and `// AI-PROMPTS:END` (exported to `src/ai-prompts.js`).

## Check a change
1. Syntax: extract the last `<script>` block and run `node --check` on it.
2. Tests: `node tools/export_github.mjs`, then in `export/`: `npm install --omit=dev`, link Playwright if it is preinstalled globally, and `npm test` (runs `tests/*.test.mjs`; no API key needed — Claude is faked).
   - One-file build too: `npm run build:single && FILE=dist/turbo.html npm test`.
3. Keep the test files in `tools/github-template/tests/` up to date — `export/` is regenerated and overwritten.

## Claude (AI suggestions)
- On claude.ai the page uses the artifact `sample` capability (model `claude-haiku-5-5`, low effort); elsewhere `window.TURBO_AI_ENDPOINT` → `server.mjs` (`/api/ai`, key from `.env`). Without either, built-in templates are used.

## Publishing
- Published as a claude.ai artifact with capabilities `{ sample: {}, comments: { composer_only: true } }` (Shift+C opens comment mode).
- This fork starts with no published link of its own: the first publish creates a new artifact.

## Conventions the owner asked for
- Keep the UI copy plain and short; no system-judgement labels except "Suggested" and "Turbo will choose" (for skipped items).
- Skips never silently apply a value or preset.
- Prefer small, verified changes; run the tests before publishing.
