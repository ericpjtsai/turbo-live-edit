# Vyond Turbo prototype

A clickable prototype of the Turbo video-creation flow:

prompt → close-ended questions → preset → video brief → story questions (with Claude's suggestions) → project brief, which you confirm → storyboard → generated video, which you edit live, one scene at a time.

The page opens on the sample video (an ABC Company payroll explainer) as a live storyboard, so editing can be tried right away. Open `/#start` for the full flow from the start page.

## Run it

```bash
npm install
cp .env.example .env      # add your ANTHROPIC_API_KEY
npm start                 # http://localhost:3000
```

Without a key the prototype still runs. The story step then uses its built-in suggestion templates.

## What's where

| Path | What |
|---|---|
| `index.html` | Page markup |
| `src/app.js` | Flow, UI and all the decision rules ([docs/ALGORITHMS.md](docs/ALGORITHMS.md)) |
| `src/ai-prompts.js` | Every Claude prompt and its answer schema ([docs/AI.md](docs/AI.md)) |
| `src/styles.css` | Styles; the Turbo design tokens are in its first `:root` block ([docs/STYLE.md](docs/STYLE.md)) |
| `server.mjs` | Static server + `/api/ai`, which calls Claude with your key, + `/api/credits`, a stand-in for the credit balance ([docs/CREDITS.md](docs/CREDITS.md)) |
| `presets/` | Preset preview clips; credits in `presets/SOURCES.md` |
| `scenes/` | The sample video's source MP4 and one frame per scene, plus stand-in scene art (see `scenes/SOURCES.md`) |
| `scripts/build-single.mjs` | `npm run build:single` → `dist/turbo.html`, one self-contained file for claude.ai |
| `scripts/import_clips.py` | Re-downloads and converts the preview clips (needs ffmpeg) |
| `tests/` | `npm test`: full flow for two prompts × three AI modes, custom options, the live storyboard and editing (`live-edit.test.mjs`) the ⋯ menu's Export states (`export-menu.test.mjs`), the Version 3 layout (`v3-layout.test.mjs`) and the phone type sizes (`mobile-type.test.mjs`) |

## Tests

```bash
npx playwright install chromium   # first time only
npm test
```

The tests never call Claude: they use fake answers for both AI routes (claude.ai `sample` and `/api/ai`). To test the single-file build:

```bash
npm run build:single && FILE=dist/turbo.html npm test
```

## Publishing to claude.ai

Run `npm run build:single`, then publish `dist/turbo.html` as an artifact with the `sample` capability. On claude.ai, Claude's suggestions run through the viewer's session, so no key or server is needed.

## Notes

- The preview clips are from GIPHY (see `presets/SOURCES.md`). Check each creator's terms before using them outside internal prototyping.
- Figtree stands in for the licensed Sailec font.
