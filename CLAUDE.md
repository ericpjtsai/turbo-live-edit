# Working on this prototype

## Source of truth
- `index.html` holds everything: markup, CSS and one main `<script>` (the last `<script>` block). Edit it directly.
- Preview clips are embedded as data URIs between `<!-- PRESET-MEDIA:START -->` and `<!-- PRESET-MEDIA:END -->`, and the sample video's source MP4, scene frames and stand-in art between `<!-- SCENE-MEDIA:START -->` and `<!-- SCENE-MEDIA:END -->`. Never hand-edit those blocks; change `presets/` or `scenes/` and run `python3 tools/inline_media.py`.
- After Confirm, the "Video" section of the script runs the live storyboard, editing and final generation (see `tools/github-template/docs/ALGORITHMS.md` §7b). The page opens on the sample video (ABC Company payroll explainer) as a live storyboard; `#start` shows the original start page and full flow (the tests use it); `#older-video` opens it as a video made before Export was released.
- Two layout variants are generated from `index.html`, never edited by hand: `script-right.html` (Version 2: script panel on the right) and `version-3.html` (Version 3: chat and script as cards on the surface, top bar with a view switcher). After any change to `index.html`, run `python3 tools/fork_v2.py && python3 tools/fork_v3.py`; if a patch no longer matches, the script stops with the text it could not find.
- Claude prompts and their answer schemas live in one block between `// AI-PROMPTS:START` and `// AI-PROMPTS:END` (exported to `src/ai-prompts.js`).
- Turbo credits (the balance pill and its details) live in one block between `// CREDITS:START` and `// CREDITS:END`. It is ready to connect: `TurboCredits.set({ available, total, resetsOn })` or a `window.TURBO_CREDITS_ENDPOINT` that answers that JSON. On claude.ai it shows a demo balance. See `tools/github-template/docs/CREDITS.md`.
- Versions 2 and 3: the side panel's "Characters and music" tab reads `window.TURBO_CHARACTERS` (`{ id, name, role, voice, figure }`, from the storyboard's Characters list); `figure` is the character's cut-out image for the `data-slot="character-figure"` slot. See `tools/github-template/docs/CHARACTERS.md`.

## Style (Turbo rules)
- Colours, type, radii and shadows are tokens in the first `:root` block of `index.html`; names and values follow the Turbo Figma library (`--color-text-heading`, `--color-text-body`, `--color-text-subtle`, `--color-border-subtle`, …). Use them; never hard-code a UI colour.
- Type: only the Turbo pairs (11/16, 11/17.6, 12/16, 12/19.2, 14/20, 14/22.4, 16/24, 20/28, 24/32, 32/42) and weights 400/500/700, written as tokens (`font-size: var(--font-size-body); line-height: var(--line-height-body);`), never px. On phones (≤640px, or touch ≤900px) the tokens switch to the iPhone text styles: reading text and chat 16/24, controls 15/20, labels 13/18, text fields 16px. One media query after `:root` does this; see STYLE.md, "Mobile type". Spacing: 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48. Radius: 4, 8, 12, 16, full.
- The full rules, and the colours deliberately left out (scene art, the player's dark controls, page gradients), are in `tools/github-template/docs/STYLE.md`.

## Check a change
1. Syntax: extract the last `<script>` block and run `node --check` on it.
2. Tests: `node tools/export_github.mjs`, then in `export/`: `npm install --omit=dev`, link Playwright if it is preinstalled globally, and `npm test` (runs `tests/*.test.mjs`; no API key needed — Claude is faked).
   - One-file build too: `npm run build:single && FILE=dist/turbo.html npm test`.
   - The variants: copy `script-right.html` and `version-3.html` into `export/`, then `FILE=script-right.html npm test` and `FILE=version-3.html npm test` (`tests/v3-layout.test.mjs` only runs on Version 3; `tests/mobile-type.test.mjs` checks the phone sizes).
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
