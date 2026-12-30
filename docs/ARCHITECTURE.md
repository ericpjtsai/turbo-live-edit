# How the code fits together

A map for an agent or engineer bringing this prototype into another code base. `PORTING.md` says what to port and what to leave behind; this file says where things are and what calls what. `README.md` lists every file.

## Files and load order

There is no bundler and there are no modules: `index.html` loads plain scripts that share one global scope. A file can use, at load time, only names from files loaded before it. Functions that run later can use names from any file.

| Order | File | Provides |
|---|---|---|
| 1 | `src/core.js` | `$`, `esc`, `wait`, `toast`, the sidebar, search and profile menu, uploads (`readUpload`), the `S` state, voice and music previews (`toggleVoice`, `toggleMusic`, `MUSIC_INFO`) |
| 2 | `src/workspace.js` | The tab row (`showTab`), the brief's `section` / `row` helpers, the storyboard view (`sbPane`, `renderBoard`) |
| 3 | `src/ai-prompts.js` | `AI_PROMPTS`: the one Claude task, `editScene`, with its prompt and answer schema (also loaded by `server.mjs`) |
| 4 | `src/ai.js` | `aiJSON(task, vars, ms)`: sends a task to Claude, or returns `null` so the keyword rules answer |
| 5 | `src/video.js` | The video model (`newVideo`, `makeScene`, `V()`, `verOf`), the sample's data (`DEMO`), the player (`renderVideo`, `renderPlayer`) and the thumbnails (`renderThumbs`) |
| 6 | `src/versions.js` | Storyboard versions, Generate video / Download / Export state (`vvState`), the Edited tags (`vsEdited`), the player notes, the storyboard's Export menu, and the version history UI (hidden unless `?versions`) |
| 7 | `src/script-editor.js` | The script panel (`renderCard`), the characters' data (`charsOf`), playback (`paint`, `setPlaying`, `seekTo`, `selectScene`) |
| 8 | `src/scene-edits.js` | What an edit does: `regen` (redo one scene), `aiEdit` and `fallbackEdit`, whole-video changes (`confirmGlobal`), music (`changeMusic`), "Which scene should I change?" (`askWhich`) |
| 9 | `chat/chat-stream.js` | The stream UI: `pUser`, `pBot`, `workRow`, `pResult`, the composer (`pSendMsg`, `pRefresh`) and the edit queue (`openSceneEdit`, `addPending`, `renderPending`, `pendingSend`) |
| 10 | `chat/video-chat.js` | `TurboChat` (reading a request, conflicts, the plan's wording; no DOM) and `chatConfirm` / `chatApply` (the plan message, Confirm, Cancel) |
| 11 | `src/generate.js` | `beginPreview`, `generateVideo`, `downloadVideo`, `exportVideo`, and the video pane's events |
| 12 | `src/main.js` | Opens the sample project at its brief (`openDemo`, `startAtBrief`) |

Styles load in this order: `styles/base.css` (tokens, type, the page shell, shared components), `chat/chat.css`, then `styles/app.css` (the workspace). Later rules win, and `app.css` overrides some earlier rules with `!important`, because the prototype was patched in layers. Tokens and their Figma sources are in `docs/STYLE.md`.

## State

Everything the page shows comes from one object, `S` (declared in `src/core.js`, filled by `openDemo` in `src/main.js`):

- `S.prompt`, `S.title`: the request; Claude prompts and the voice preview use them.
- `S.answers`: `{ music, language }`. `music` is a key of `MUSIC_INFO`; `language` is the language Claude writes in.
- `S.files`: uploads sent in the chat.
- `S.demoBrief`: `true` while the brief is open and no preview exists yet.
- `S.projectId`: read by the versions API calls; this prototype never sets it.
- `S.video`, also `V()`: the video, below.

`S.video` (the full list is at the top of `src/video.js`):

| Field | Meaning |
|---|---|
| `scenes` | The scenes, below |
| `sel`, `at`, `t`, `playing`, `vol`, `muted` | The selected scene, the scene under the playhead, the playhead in seconds, playback |
| `status` | `'preview'`, or `'ready'` once a video has been generated |
| `finalizing`, `finalPhase`, `finalReady` | Generate video is running, its current phase text, the video on screen is generated |
| `exporting` | An export is running |
| `view` | `null` (video view) or `'board'` (storyboard view) |
| `pending`, `pendDraft`, `pendEdit` | The edit queue (`[{ i, text }]`, at most `PEND_MAX`, 10) and the edit being written (a new one for scene `pendDraft`, or queued item `pendEdit`) |
| `noticeOff` | The user closed the player's lip-sync note |
| `vids`, `vvView`, `vvOpen` | Storyboard versions (below), the version being viewed, the history menu is open |
| `demo` | `true` for the sample project; marks its stand-ins |

A scene is `{ title, dur, kind, art, versions, cur, state, assetReady, lipReady, _ed }`:

- `kind`: `'avatar'`, `'mixed'`, `'graphic'` or `'clip'`. Avatar and mixed scenes get lip-sync when the video is generated.
- `versions`: every take of the scene, `{ script, onscreen, imagePrompt, look: { fx, frame, flip }, note }`. An edit adds one and moves `cur` to it; nothing is overwritten.
- `state`: `'first'` (script being written) → `'audio'` (narration and picture) → `'layout'` → `'idle'` (ready). `'gen'` while an edit redoes it.
- `_ed`: changed since the preview was built. After a video, `vsEdited(v)` compares each scene with that video instead.

A storyboard version (`v.vids`, saved by `vvSave` in `src/versions.js`) is `{ n, name, at, renderedAt, video, file, key, snap, music }`. `snap` is every scene's current take, `key` identifies the storyboard, `video` says it was generated, and `file` says its file is still kept (only the latest generated version keeps one).

## Rendering

There is no framework. Each render function rebuilds its part of the page from the state with `innerHTML`. Change the state, then call the render functions for what changed.

| Function | File | Draws |
|---|---|---|
| `renderVideo` | `src/video.js` | The video pane's frame, then `renderPlayer`, `renderThumbs` and `renderCard` |
| `renderPlayer` | `src/video.js` | The player: picture, controls, covers ("Preparing preview", "Updating scene N", the Generate video phases) and the note |
| `renderThumbs` | `src/video.js` | The thumbnails, then `vvActs` (`src/versions.js`): the storyboard view, the layout, the history menu, Generate video's state; and `vvBanner`: the snackbar and highlighted clock button while an older version is open |
| `renderCard` | `src/script-editor.js` | The script panel: Generate video, Download and Export on top, then one row per scene |
| `renderBoard` | `src/workspace.js` | The storyboard view, only while it is open |
| `renderPending` | `chat/chat-stream.js` | The edit queue and the draft chip above the input |
| `pRefresh` | `chat/chat-stream.js` | The Send button's state |
| `paint` | `src/script-editor.js` | Each frame while playing: the playhead, progress and the scene on screen |

## Events

Listeners are delegated (mostly on `document` or a pane) and find their target by a `data-*` attribute:

| Where | Handles |
|---|---|
| `src/generate.js` (on `#paneVideo`) | Player controls (`data-play`, `data-mute`, `data-full`, `data-seek`), thumbnails, script rows (`data-v10seek`), the edit buttons (`data-editscene`, `data-editthumb`, `data-vpedit`) |
| `src/versions.js` | Generate video (`#vsHGen`), Download and Export (`data-vsdl`, `data-vsexp`), the storyboard's Export menu (`data-sbdlbtn`, `data-vvexpnow`, `data-vvscript`), the player note (`data-closenotice`, `data-opennotice`), the history UI (the clock button `data-vvbtn`, `data-vvpick`, `data-vvrename`), the divider between player and script (`.vv-split`) |
| `src/workspace.js` | The Video / Storyboard switch (`data-sbtoggle`, with the view in `data-sbview`), audio buttons in the brief and the storyboard (`data-charvoice`, whose `data-role` picks the voice; `data-music`), the tab row |
| `chat/chat-stream.js` | The input (Enter, Esc), Send, the queue (`data-pedit`, `data-pdel`), the draft chip's × (`data-pdclose`), scene links in messages (`data-goto`) |
| `chat/video-chat.js` | Confirm and Cancel (`data-chgo`, `data-chcancel`), scene numbers in its messages (`data-chscene`: shows that scene, paused) |
| `src/scene-edits.js` | The scene chips under "Which scene should I change?" (`data-pick`) |
| `src/main.js` | Generate preview and Keep editing on the brief (`data-genboard`, `data-briefkeep`), result cards (`data-tabgo`) |
| `src/core.js` | The sidebar, search and the profile menu |

Other attributes the code reads: `data-sc` (a script row's scene, `.v10-row`), `data-l` (a scene's layer in the player, `.vp-l`), `data-tip` (tooltip text, shown by `src/core.js`), `data-input` on `<html>` (`kb` after Tab, `mouse` after a click, so focus rings show for the keyboard only), `data-shown` (a picture that is already in, so it doesn't fade in again), and the character slot's `data-slot` and `data-character-id` (see `docs/CHARACTERS.md`).

## What calls what

1. **Generate preview.** `data-genboard` (`src/main.js`) → `beginPreview(v)` (`src/generate.js`). Timers move every scene through `first` → `audio` → `layout` → `idle`, rendering after each step. When every scene is idle, `vvAutoSave` saves the first storyboard version.
2. **A queued edit.** The pencil on a script row, Edit scene on the player or the thumbnail's button → `openSceneEdit(i)` (`chat/chat-stream.js`): the draft chip. Enter → `addPending(i, text)`. Send → `pSendMsg` → `pendingSend()` → `chatConfirm(items, { from: 'queued' })` (`chat/video-chat.js`): the plan. Confirm → `chatApply` → `regen(i, { text, grouped })` for each scene (`src/scene-edits.js`) → `aiEdit` (Claude) or `fallbackEdit` (keyword rules) → a new take, `sc._ed = true`, render. Once all scenes settle, `vvAutoSave` saves a storyboard version.
3. **A typed message.** `pSendMsg` → `videoMessage` (`chat/chat-stream.js`). Named scenes → `applyTo(list, text)` → `chatConfirm(…, { from: 'typed' })`. A whole-video change → `confirmGlobal`. Music → `changeMusic`. No scene named → `askWhich`. With `?versions`, version commands go to `vvChat` first.
4. **Generate video.** `#vsHGen` (`src/versions.js`) → `generateVideo()` (`src/generate.js`): its phases on the player and in a progress row, then `vvRecord(v)`. The latest storyboard version gets the video and the file, and the Edited tags clear.
5. **Download and Export.** `data-vsdl` / `data-vsexp` (`src/versions.js`) → `vvDownload` / `vvExport` for a kept file, otherwise `downloadVideo` / `exportVideo` (`src/generate.js`).

## Where a backend plugs in

| Hook | File | What to provide |
|---|---|---|
| `window.TURBO_AI_ENDPOINT` | `src/ai.js` | A URL that takes `{ task, prompt }` and returns the JSON the task's schema describes. `server.mjs` serves `/api/ai` and sets it. On claude.ai the artifact `sample` capability is used instead. See `docs/AI.md`. |
| `AI_PROMPTS` | `src/ai-prompts.js` | Prompts and answer schemas. `server.mjs` accepts only the tasks listed here. |
| `window.TURBO_VERSIONS_API` | `src/versions.js`, `VERSIONS-API:START … END` | `list`, `create`, `rerender`, `rename`, `download`, `exportToStudio`. The calls pass `S.projectId`: set it when a project opens. See `docs/VERSIONS.md`. |
| `window.TURBO_VERSION_HISTORY_UI`, or `?versions` in the URL | `src/versions.js` (`vvUI`) | Shows the version history UI |
| `window.TURBO_CHARACTERS`, or `v.characters` | `src/script-editor.js`, `CHARACTERS:START … END` | The storyboard's characters. See `docs/CHARACTERS.md`. |
| `window.SCENE_MEDIA` | written by `tools/build.mjs` | `{ [id]: { poster, video } }`: the media of `scenes/` inlined for `dist/turbo.html` |

Timers stand in for real work. Replace them with the real progress:

- `beginPreview` (`src/generate.js`): the preview's steps.
- `GEN_MS` (`src/video.js`): 4.2 s to redo one edited scene.
- `generateVideo` (`src/generate.js`): the three phases.
- `DOWNLOAD_MS` and `EXPORT_MS` (`src/generate.js`): Download and Export.

## Checks

- `npm run check`: every script parses, every file `index.html` loads exists, and the build runs. CI runs the same.
- `npm test`: a browser smoke test (Playwright) of preview → edit → Confirm → Generate video, desktop and phone.
- `npm run screens`: the handover screenshots in `handover/screens/`.
- `npm run build`: `dist/turbo.html`, the one-file page that gets published.
