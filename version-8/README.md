# Version 8

The same page as `index.html` (brief → preview → edit through the chat → Generate video → Download / Export, plus the hidden version history), rebuilt in 56% of the code. Nothing the page does was dropped: the smoke test passes on both pages, and every state in `handover/README.md` matches side by side at 1440, 1280 and phone width.

Start here if you are a coding agent bringing this page into another codebase. The rules in `/AGENTS.md`, `/PORTING.md` and `docs/` still apply; this file covers what is different in version 8.

## Run it

```bash
npm start                      # http://localhost:3000/version-8/  (add ?versions for the history UI)
npm run build                  # dist/turbo-v8.html, one file with media (next to dist/turbo.html)
npm run check                  # both pages: scripts parse, files exist, both builds run
FILE=version-8/ npm test       # the browser smoke test on version 8 (FILE=dist/turbo-v8.html for the build)
```

Version 8 reads the sample's media from `../scenes/` and the Claude prompts from `../src/ai-prompts.js` (the same file `server.mjs` uses), so it needs the repo around it. Its only own asset is the work-row spinner, `assets/working.gif`.

## Size

Measured in bytes of the code the browser loads (HTML, CSS, JS), comments included, assets and docs left out. The current page carries the spinner GIF inlined as base64 (26,443 B); it is left out of its count because version 8 keeps the same picture as a file.

| | Current page | Version 8 | |
|---|---:|---:|---:|
| HTML | 9,302 | 7,160 | 77% |
| CSS | 125,352 | 53,960 | 43% |
| JS | 176,992 | 112,189 | 63% |
| **Total** | **311,646** | **173,309** | **56%** |

Where the saving comes from: one renderer (`morph`, below) instead of hand-written updates and caches per panel; one icon map with duplicates merged; styles written once per component instead of overridden per breakpoint and state; dead code removed. Going further toward 50% would mean stripping the short comments and the token style the repo asks for, so it stops here.

## How it works

Plain browser scripts sharing one global scope, loaded in this order by `index.html` (a file may use at load time only names from files before it):

| File | What's in it |
|---|---|
| `styles/tokens.css` | The Turbo tokens (colours, type pairs, radii, shadows) and the phone type remap. The only place colours are set. |
| `styles/page.css` | Reset, sidebar, profile menu, tooltips (`data-tip`), buttons, toast, the project frame and tabs, the brief. |
| `chat/chat.css` | The chat column: messages, work rows, plan and question cards, the composer, the edit queue. |
| `styles/workspace.css` | Video view (player, aurora loader, controls, lip-sync note, thumbnails, script), stacked and phone layouts, storyboard view, version menu, snackbar. |
| `src/icons.js` | `ICON`: every icon by name, inline SVG in `currentColor`. |
| `src/util.js` | `$`, `esc`, `wait`, `toast`, and `morph`. |
| `src/data.js` | The state helpers (`S`, `V()`, `verOf`, `startOf`…), looks, `charsOf` (CHARACTERS hook), the sample project. |
| `src/shell.js` | Sidebar, search, profile menu, uploads, music and voice previews. |
| `../src/ai-prompts.js`, `src/ai.js` | Claude prompts and schemas; `aiJSON(task, vars)`. |
| `src/versions.js` | Versions (VERSIONS-API hook), Generate video / Download / Export state, Edited tags, the history UI and its chat commands. |
| `src/player.js` | The player: a layer per scene, the aurora cover, controls, playback on one clock, the soundtrack. |
| `src/workspace.js` | Tabs, thumbnails, the script panel, the storyboard view, `render()`, scene selection, the stacked layout's handle. |
| `src/edits.js` | What an edit does: Claude's `editScene` or keyword rules, `regen()`, whole-video changes, music. |
| `chat/stream.js` | Chat UI: `pUser`, `pBot`, `workRow`, `pResult`, the composer, the edit queue. |
| `chat/logic.js` | Chat logic: `TurboChat` (pure: read a request, conflicts), `chatItems`, `chatConfirm` (the plan card), `chatApply`. |
| `src/flow.js` | The steps: `beginPreview`, `generateVideo`, `downloadVideo`, `exportVideo`, the sample brief. Loaded last; opens the sample. |

### Rendering

Change the state, then call `render()`. Templates are plain functions of the state that return HTML strings (`thumbHTML`, `scriptHTML`, `playerHTML`, `menuHTML`…), and `morph(el, html)` makes `el`'s children match that HTML while keeping the elements that are already there. So nothing blinks: a kept element keeps its focus, scroll, hover, running CSS animation and playing video. A new element is inserted and its CSS entrance animation plays once.

An element is kept when its tag, its `id` or `data-k`, and its first class match. Put the class that says what an element is first (`skel-row sc-row` and `sc-row` are different elements, which is how a skeleton row hands over to a real one).

Loading loops (`shimmer`, `aurora-*`) run on one clock: after each morph, `syncLoops()` sets their start time to 0, so a loader added later moves in step with the others. A scene that finishes loading fades its picture in: `setState(sc, state)` records the change and `revealOf(sc)` names the fade for 1.8 s.

The chat stream is append-only (messages are added, never re-rendered), except work rows, which morph themselves.

### State

```
S = { prompt, title, files, answers: { music, language }, demoBrief, tab, video }
S.video (V()) = { scenes, sel, t (playhead, s), playing, vol, muted, status: 'preview' | 'ready',
  finalizing (Generate video running), finalPhase, finalReady (the video on screen is generated), exporting,
  view: null | 'board', pending: [{ i, text }], pendDraft, pendEdit, pendNote, noticeOff, vids (versions), demo }
scene = { title, dur, kind: 'avatar' | 'mixed' | 'graphic' | 'clip', art: { img }, versions: [take], cur, state,
  assetReady, lipReady, _ed }
take = { script, onscreen, imagePrompt, look: { fx, frame, flip }, note }
scene.state: 'first' (script being written) → 'audio' (narration and picture) → 'layout' → 'idle'; 'gen' while an edit renders
```

`alive(v)` is false once `S.video` was replaced; every async step checks it before it touches the page.

## Where a backend plugs in

The same hooks as the current page, with the same names and shapes:

| Hook | Where | What |
|---|---|---|
| `window.TURBO_VERSIONS_API` | `src/versions.js`, `VERSIONS-API:START/END` | Versions backend (table below). Without it, versions live in memory. |
| `window.TURBO_CHARACTERS` (or `v.characters`) | `src/data.js`, `CHARACTERS:START/END` | `[{ id, name, role, voice, figure }]` for the storyboard's Characters card (`docs/CHARACTERS.md`). `figure` is the full figure, background removed; without it the card shows a silhouette. |
| `window.TURBO_AI_ENDPOINT` | `src/ai.js` | Your server's Claude endpoint (`server.mjs` sets `/api/ai`). On claude.ai the `sample` capability is used instead (`claude-haiku-5-5`, low effort). Without either, keyword rules stand in. |
| `window.TURBO_VERSION_HISTORY_UI` or `?versions` | `src/versions.js` | Shows the version history UI. Versions are saved either way. |
| `window.SCENE_MEDIA` | `src/data.js` | `{ id: { poster, video } }` media for the sample (the one-file build fills it). |

### Versions

- Every settled update of the storyboard (the first preview, each applied edit, a music change) saves a version: the whole storyboard plus music, once every scene is idle (held 600 ms, so a multi-scene edit saves once). Versions are never overwritten or deleted. Each is named for when it was saved; users can rename it (an empty name goes back to the timestamp).
- The latest version is the one you edit. Generate video renders it (no new version). Older versions are view only: the edit buttons hide, the input is off, and a snackbar says so (once per version, 5 s, then a fade; pressing a hidden edit control shows it again with a nudge).
- Download and Export need a rendered file; only the latest rendered version keeps one (`keepsOldFiles: false`).

| Method | Endpoint | |
|---|---|---|
| `list(projectId)` | `GET /projects/:id/versions` | → `[{ id, n, name, createdAt, renderedAt, from, storyboard, fileUrl }]` |
| `create(projectId, version)` | `POST /projects/:id/versions` | a settled storyboard becomes a version (no render) |
| `rerender(projectId, versionId)` | `POST /versions/:id/render` | Generate video renders that version |
| `rename(versionId, name)` | `PATCH /versions/:id { name }` | `''` goes back to the timestamp name |
| `download(versionId)` | `GET /versions/:id/file` | → signed URL; only versions with a file |
| `exportToStudio(versionId)` | `POST /versions/:id/export` | one export at a time |

### Chat

The rules are the same as `chat/README.md` at the repo root. In short:

- A request is read, said back as a plan (warnings for conflicting requests first, then one bullet per change, the same change in several scenes on one line), and nothing changes until Confirm. Once answered, the buttons go and the plan stays.
- The edit queue: a scene's pencil opens a draft for it in the composer (a chip above the text). Enter adds it to the queue (up to 10); Send sends the whole queue, and a typed message follows it. State on `V()`: `pending`, `pendDraft` (the scene being written), `pendEdit` (the queued item being changed), `pendNote` (what was typed before; it comes back afterwards).
- Work rows show a spinner, "Title • 12s" and a chevron for the steps. Plain replies just before a row fold into its steps when it is done. While a row works, the composer shows the stop square and "Generating...".
- Without Claude, edits use keyword rules: quoted text replaces the on-screen text or the script, "shorter" keeps about half, looks come from `LOOK_WORDS`. A scene re-renders in 4.2 s (text-only edits 1 s), and the edit becomes a new take.
- Whole-video changes (`GLOBAL_KINDS` in `src/edits.js`, a keyword list) reach every scene; the character changes only where the presenter is on screen.

## Changing it

- **A new piece of UI**: add its state to `S` or `V()`, draw it in the template that owns its area, style it in the CSS file for that area, and call `render()` after changing the state. Give elements that come and go a stable first class or a `data-k`, so `morph` keeps them.
- **A click**: the panels use one delegated listener each (`paneVideo`, `paneBoard`, `pTabs`, `pStream`, the composer). Add a `data-` attribute to the button and a line to that listener.
- **Styles**: tokens only, Turbo type pairs only (`font-size: var(--font-size-body); line-height: var(--line-height-body);`), spacing 2–48, radius 4/8/12/16/full (`docs/STYLE.md`). Desktop chat text is one step smaller: `.p-chat` remaps the tokens, so write the normal token there.
- **Layouts**: desktop puts the player and thumbnails left and the script right; a workspace narrower than 960px stacks them with a drag handle (`.split`, also arrow keys); 900px and below is one long page with the thumbnails pinned.
- Keep chat code in `chat/` and workspace code in `src/` and `styles/`, as at the repo root.

## Differences from the current page

On purpose, all small:

- After a redraw, the thumbnail strip and the script keep the selected scene in view; the current page jumps them back to the start, because it rebuilds them.
- On phones the player fits the card's width; the current page keeps a 320px minimum and overflows a 390px screen.
- The narrow-workspace handle also moves with the arrow keys.
- Removed because nothing used them: the always-hidden "Editing" tag in the script, the keyboard/mouse input flag on `<html>` (no style read it), per-panel HTML caches, and the observer that copied the lip-sync note between panels.
