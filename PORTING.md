# Porting this prototype into the Turbo app

This file is for a coding agent working in the **production Turbo repository**, with this prototype (`turbo-live-edit`) open next to it as a reference. Read it in full before you change anything in production.

## What this repo is, and what it isn't

- This repo is a **design prototype**. It shows how the front end should look and behave: layout, components, copy, interactions, motion and states.
- It is **not production code**. It is plain HTML, CSS and browser scripts sharing one global scope, with no framework. Its data, AI calls, video generation, versions and exports are fakes, timers or stand-ins.
- So port **what the user sees and does**, never **how the prototype does it**. Rebuild each change in the production app's own code: its components, its file layout, its state management and its design system.

## Order of authority (when two things disagree)

1. **Production's backend contracts.** API calls, endpoints, request and response shapes, auth, config, feature flags and analytics events stay exactly as they are.
2. **Production's code style and structure.** Framework, folder layout, component patterns, naming, state management, styling method, lint and test conventions.
3. **Production's design system.** Its components, tokens and icons.
4. **This prototype's behaviour and look.** This is what you aim for, within limits 1 to 3.
5. **This repo's docs** (`docs/*.md`, `chat/README.md`). Where a doc and the running prototype disagree, the prototype is newer: follow it, and mention the difference.

## Don't touch the backend hookup

Front-end changes only. In production, do not change, rename, remove or add:

- API clients, endpoints, request or response shapes, GraphQL queries or mutations, websockets or polling;
- auth, sessions, permissions;
- environment variables, config files, build or deploy settings;
- server code, database schemas, migrations, background jobs;
- feature-flag keys and analytics or tracking event names, and the data they send;
- the data the front end reads from the server (store shape, types generated from the API).

The prototype fakes things that production does for real. Each time a prototype feature needs data or an action:

1. **Find the production code that already does it**, and call that, unchanged.
2. **If production has no equivalent** (for example, a version history the backend doesn't store yet), don't invent an endpoint or change a contract. Build the UI behind the existing data, or with a clearly marked stub, add `// TODO(backend): …` that says what is missing, and list it in your report.
3. **If the only way is to change a contract, stop and ask.**

Where the prototype fakes things (map each to production, never copy them):

| In the prototype | What it stands in for |
|---|---|
| `src/ai-prompts.js`, `aiJSON` (`src/ai.js`), `server.mjs` | production's AI calls |
| timers in `beginPreview`, `generateVideo` (`src/generate.js`) and `regen` (`src/scene-edits.js`) | real scene drafting, preview and rendering |
| keyword rules in `src/scene-edits.js` and `chat/video-chat.js` | production's understanding of an edit request |
| `VERSIONS-API:START … END` in `src/versions.js`, `window.TURBO_VERSIONS_API` | version storage, download and Vyond Studio export |
| `window.TURBO_CHARACTERS` | the storyboard's characters |
| the sample project (ABC Company payroll, `src/main.js`, `src/video.js`), `scenes/` | real projects and media |
| `downloadVideo` and `exportVideo` (`src/generate.js`): in the sample, Download saves the source video and Export only says it is simulated; the timed export after that note is the designed flow | production's download and Vyond Studio export |
| Export storyboard, a blob download of `storyboard.txt` (`src/versions.js`) | production's export endpoints |

## Code style: match production, not this repo

- **Reuse before you add.** Use production's existing button, menu, tooltip, tab, tag, modal, toast, input and icon components. Add a component only if production has nothing close, and write it in production's style, next to similar ones.
- **Tokens.** This prototype uses tokens named after the Turbo Figma library (`--color-text-heading`, `--color-border-subtle`, `--font-size-body`, …; see `docs/STYLE.md`). Use production's equivalent token for each, not the raw value. Never hard-code a colour, size or shadow that production has a token for.
- **Don't copy** the prototype's class names, IDs, `data-*` hooks, `innerHTML` rendering, global state object (`S`), `!important` overrides, CSS that fights earlier CSS, or comments. They exist because the prototype is patched in layers.
- **Keep production's patterns** for state, effects, events, data fetching, i18n strings, accessibility and tests. Production's lint, type check and tests must pass.
- **Keep diffs small.** Change only what a feature needs. No drive-by refactors, renames or reformatting.

## Live editing and scene edit requests

If production already has the chat and video generation, start with `handover/README.md`: it is the spec for just these two features, with a screenshot of every state. `handover/KICKOFF.md` is the prompt to start with: it covers the whole list below, with the version history UI on hold, and the link from each token to the Figma library.

## How to read the prototype

- **Run it**: `npm install && npm start`, then open http://localhost:3000. It opens on the sample project's brief. Click **Generate preview** in the chat and wait about 15 seconds for the preview. Edit a scene with the pencil on a script row, send, Confirm, then **Generate video**.
- **The code**: `README.md` lists every file and what it holds; `docs/ARCHITECTURE.md` maps the state, the render functions, the events and where a backend plugs in. The chat is in `chat/` (stream UI, styles and logic); the workspace is in `src/` and `styles/`. To find where a feature lives, search for its visible text (a label or tooltip).
- **Rules already written down**: `docs/VERSIONS.md` (Generate, Download, Export, version history), `docs/STYLE.md` (tokens, type, spacing, and the Figma library variable behind each token), `docs/CHARACTERS.md`, `docs/AI.md`, `chat/README.md` (the plan and Confirm).
- **Check behaviour in the browser, not only in the code**: hover, focus, disabled states, tooltips, loading states, narrow and phone widths, keyboard (Tab, Escape).

## What changed on the front end (start here, then check the prototype)

This list is a starting point, not a spec. Open the prototype and confirm each item before you build it.

1. **Video view layout.** A player with a scene thumbnail strip, next to a script panel; on narrower screens they stack, with a draggable divider. Thumbnails scale with the player and never go below their minimum size. The thumbnail scrollbar fades in only once the scene count is known.
2. **Scene number badges.** One badge style everywhere a scene number appears (thumbnails, script, storyboard): a small dark square, text centred.
3. **Script panel.** Generate video on the left and Download and Export on the right, lined up with the script's edges; then a **Script** label and the rows. Each row shows the scene's number badge and start time on one line, then the script. The selected scene's row is grey with an orange bar on its left edge. No tabs above the script.
4. **Editing a scene.** The pencil on a script row opens a draft for that scene in the chat input. Enter adds it to a queue shown above the input; queued edits can be edited or removed, and Send sends them together. While a scene is redone, the player shows "Updating scene N" and the script row an "Updating…" tag; afterwards the row has an **Edited** tag until the next video is generated.
5. **Chat input.** Grows and shrinks with its text, quickly (about 180 ms). The "AI can make mistakes, please check responses." line is small and fits on one line.
6. **Main buttons.**
   - **Generate video**: off until all scenes are ready; says "Generating…" while it runs; off again once the video is generated and nothing has changed. Its tooltip says why it's off.
   - **Download** (icon) and **Export** (icon; Export to Vyond Studio): one button each, turned on and off together. They turn on once a video has been generated and keep using the last generated video after later edits. Off, their tooltips say "Generate the video to enable download" and "Generate the video to enable export", or "The video is still generating" while it generates. While an export runs, Export is off: "Currently exporting video, try again later".
7. **Notes on the player.** Before the video is generated, a note at the top left of the player says what the preview lacks ("Lip-sync will be added after generating video."); after the video, edited scenes get no note, only the **Edited** tag in the script. The note stays open until the user closes it, and must not blink while scenes load. The first preview shows "Preparing preview".
8. **Storyboard view.** A Video / Storyboard switch at the right of the tab row (Project brief, Preview) shows the same storyboard as a read-only page: a **Characters and audio** card (the presenter and the music, each playable) and a **Storyboard** card (each scene's picture, number, length, script and on-screen text). At its top right, an **Export storyboard** icon button opens a menu: Export to Vyond Studio (Beta), Export storyboard. Characters and music live only here, not in the video view.
9. **Version history (on hold).** Every storyboard update is saved as a version in the background, and Generate video, Download, Export and the Edited tags read those versions. The version history UI (a clock button between Generate video and Download, its menu, view-only mode) is hidden unless the page opens with `?versions`. Build it only when asked; the rules are in `docs/VERSIONS.md`.
10. **Chat: confirm before changing.** Every scene edit, typed or queued, is first said back as one message: the conflicts, if any (no title, a warning-coloured bullet each, for example a man in scene 1 and a woman in scene 4 when it's the same presenter), then **Plan** (one bullet per change in Turbo's words, verb and scenes in bold, each scene number a link), then **Cancel** and **Confirm**. Conflicts are flagged, not asked about: no question line, no choices. Nothing changes until Confirm; Cancel changes nothing, says "No changes made." and clears the request. This is chat logic, kept in `chat/video-chat.js` and described in `chat/README.md`. Port it as its own unit, separate from the front-end changes above. Rebuild the reading and conflict checks with production's AI call and data: the prototype's keyword rules are only stand-ins.

## How to work

1. **Map first.** Before you write code, write a table: prototype feature → production files and components it touches → backend touched? (must be "no") → open questions. Show it to the user and wait for an OK.
2. **One feature per branch and pull request**, in the order above unless the user says otherwise.
3. **For each feature:** build it in production's style, run production's lint, type check and tests, then compare production and prototype side by side at the same width (screenshots of both, including hover and disabled states).
4. **Prove the backend is untouched.** Before each commit, check `git diff --stat`: no changes in API clients, services, server, config, schema, generated types or analytics. Say so in the pull request.
5. **Report** what you ported, what differs from the prototype and why, and every `TODO(backend)` with what the backend would need.

## When to stop and ask

- The only way to build it changes a backend contract or adds an endpoint.
- Production's design system has no component close enough, and a new one would be a design decision.
- The prototype and production disagree on behaviour that users already rely on.
- You can't tell from the prototype what should happen (an empty state, an error, a permission).

## Pointer for the production repo

Add this to the production repo's `CLAUDE.md` (or `AGENTS.md`), so every agent there finds this guide:

```markdown
## Porting the Turbo live-edit prototype
The front-end redesign lives in the prototype repo `ericpjtsai/turbo-live-edit` (run it with `npm start`).
Before porting anything from it, read its `PORTING.md` in full and follow it:
match this repo's code style, structure and design system; change front-end code only;
never change API calls, endpoints, data shapes, auth, config, flags or analytics.
```
