# Turbo live edit

A prototype of the Vyond Turbo chat page, from the project brief to an edited, generated video. It opens on a sample project (ABC Company payroll explainer) at its project brief. From there:

1. **Generate preview** in the chat builds the preview, scene by scene ("Preparing preview").
2. **Edit**: the pencil on a script row starts an edit for that scene in the chat; edits queue above the input and go together. Turbo says each change back as a plan and changes nothing until **Confirm**. Edited scenes show "Updating scene N", then an **Edited** tag in the script.
3. **Generate video** at the top of the script turns the preview into a video; then **Download** and **Export** work. Edit again and generate again for a new video.

Every storyboard update is saved as a version in the background. The version history UI is hidden; open the page with `?versions` to see it (`docs/VERSIONS.md`).

It's a design prototype. Rendering, versions and exports are simulated; Claude rewrites scenes when it's available and keyword rules stand in when it isn't.

## Run it

```bash
npm install
npm start            # http://localhost:3000 (set ANTHROPIC_API_KEY in .env for Claude; see .env.example)
```

Any static server works too (open `index.html` through it, not as a file: Download and the video need http).

```bash
npm run build        # dist/turbo.html: everything, media included, in one file (what gets published as an artifact)
npm run check        # fast: scripts parse, files exist, the build runs (CI runs this)
npm test             # smoke test in a browser (Playwright): preview → edit → confirm → generate, desktop and phone
FILE=version-8/ npm test   # the same smoke test on version 8
npm run screens      # rebuild handover/screens after a design change
```

`npm test` and `npm run screens` drive Playwright's Chromium. Install it once with `npx playwright install chromium`, or point `CHROMIUM_PATH` at a Chromium that is already installed (for example `CHROMIUM_PATH=/opt/pw-browsers/chromium npm test` where a browser comes preinstalled for another Playwright version).

## Layout

| Path | What's in it |
|---|---|
| `index.html` | Markup only: the sidebar, the chat column and the workspace. Loads the files below, in order. |
| `styles/base.css` | Design tokens (`:root`), type scale, the page shell and shared components. |
| `styles/app.css` | The workspace: project brief, player, thumbnails, script, storyboard, version tags and menus. |
| `chat/chat.css` | The chat stream: messages, work rows, result cards, plan cards, the composer and the edit queue. |
| `src/core.js` | Shell and helpers: sidebar, profile menu, toast, uploads, voice and music previews, the `S` state. |
| `src/workspace.js` | Project brief sections, the storyboard view (with its Characters and audio card), tabs. |
| `src/ai-prompts.js`, `src/ai.js` | Claude prompts and answer schemas; how a request reaches Claude. |
| `src/video.js` | The video model, the sample project's data, and rendering of the player and thumbnails. |
| `src/versions.js` | Versions: Generate video / Download / Export, the player's notes, Edited tracking, and the version history UI (hidden unless `?versions`). |
| `src/script-editor.js` | The script panel, the characters' data (`CHARACTERS:START … END`), playback. |
| `src/scene-edits.js` | What an edit does to a scene, regeneration, whole-video changes, music. |
| `chat/chat-stream.js` | The chat stream UI: messages, work rows, the composer, the edit queue. |
| `chat/video-chat.js` | The chat's logic: read a request, say the plan back, flag conflicts, Confirm. See `chat/README.md`. |
| `src/generate.js` | Preview building, Generate video, download and export, workspace events. |
| `src/main.js` | Entry point: opens the sample project at its brief. |
| `scenes/` | The sample's source video and one frame per scene. |
| `version-8/` | The same page rebuilt in 56% of the code, for review: served at `/version-8/`, built to `dist/turbo-v8.html`. See `version-8/README.md`. |
| `server.mjs` | Local server: serves the files and `/api/ai` (Claude, key from `.env`). |
| `tools/build.mjs` | Builds `dist/turbo.html` (and `dist/turbo-v8.html` from `version-8/`). |
| `tools/check.mjs`, `tools/screens.mjs` | The fast check (`npm run check`); the handover screenshots (`npm run screens`). |
| `tests/smoke.mjs` | The browser smoke test (`npm test`). |
| `docs/` | `ARCHITECTURE.md` (a map of the code, its state and where a backend plugs in), and the rules: `STYLE.md` (tokens, traced to Iris's Figma library), `VERSIONS.md`, `CHARACTERS.md`, `AI.md`. |
| `.github/` | The `branch-check` workflow (CI runs `npm run check` on pull requests), the ruleset that protects `main`, the pull request template, CODEOWNERS, and Copilot's pointer to `AGENTS.md`. |
| `PORTING.md` | For a coding agent rebuilding this in the production app: the rules. |
| `handover/` | The spec for live editing and scene edit requests (`README.md`), a kickoff prompt for the production agent (`KICKOFF.md`), and a screenshot of every state (`screens/`, rebuilt by `npm run screens`). |

The scripts are plain browser scripts that share one global scope, so the load order in `index.html` matters: each file can use names from the files before it at load time, and any name inside functions that run later.

See `AGENTS.md` for how to work on it.
