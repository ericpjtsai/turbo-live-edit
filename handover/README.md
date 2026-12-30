# Handover: live editing and scene edit requests

This is the spec for two features to add to the production Turbo app. Production already has the chat and video generation, so this covers only what's new. It's written for the coding agent (or engineer) doing the work, and it goes with:

- **`PORTING.md`**: the rules. Production's code style and design system win; change the front end only; never change a backend contract without asking.
- **The running prototype**: `npm install && npm start`, then open http://localhost:3000. When this file and the prototype disagree, the prototype is right; please report the difference.
- **`handover/screens/`**: a reference screenshot of every state below, at 1440×900 (`desktop/`) and 390×844 (`phone/`). Rebuild them with `npm run screens` after a design change.
- **`chat/README.md`**: the full rules for the plan Turbo says back (conflicts and how each line is written).

## Scope

**New: build these.**

1. **Live editor.** The workspace once a preview exists: the player, the scene thumbnails and the script panel, all showing each scene's state as it changes (preparing, updating, edited). It also covers the notes on the player and the rules for Generate video, Download and Export. Version history (flow G) is on hold: the prototype hides its UI unless the page opens with `?versions`.
2. **Scene edit requests.** Asking for a change to one scene: start from that scene, describe the change, queue several, send them together. Turbo says the plan back, and nothing changes until **Confirm**.

**Already in production: reuse it, don't rebuild it.** The chat stream (messages, progress rows, result cards, the input), the video player, video generation, the project brief.

**Out of scope.** The storyboard view (the Video / Storyboard switch, with its Characters and audio card) and music changes.

## Try it in the prototype (2 minutes)

1. `npm start`, then open http://localhost:3000. The page opens at the sample project's brief.
2. Click **Generate preview** in the chat. Wait about 15 seconds.
3. Hover a script row and click its pencil, type "Make it shorter" and press Enter. Do the same on another scene with "Make it darker".
4. Press Send. Read the plan, then click **Confirm**. Watch the two scenes update.
5. Type "Make the presenter in scene 1 a woman" and send it. The plan flags a conflict. Click **Cancel**.
6. Click **Generate video**. Download and Export turn on. Edit a scene again, and its script row shows **Edited**.
7. Version history is hidden by default. To see it, open http://localhost:3000/?versions and repeat steps 2 and 6. Then click the clock button between **Generate video** and Download, pick the older version to go back to it, and pick the top row to come back. A change to the older version is saved as a new version.

## States

| # | State | Screenshot | What's on screen |
|---|---|---|---|
| 1 | Brief, before the preview | `01-brief` | The chat asks to **Generate preview** (or Keep editing). Download and Export are off. |
| 2 | Preview: writing the script | `02-preparing-script` | Player: "Preparing preview". Thumbnails and script rows are skeletons. Progress row (the Figma "agent activity" component): spinner, "Building your preview… • 2s" (seconds so far) and a chevron that shows the steps. When done it reads, for example, "Preview ready • 14s". The input says "Generating..." with a stop square while Turbo works. |
| 3 | Preview: narration and visuals | `03-preparing-visuals` | The script text appears. Each thumbnail fills in as its scene is ready, one after another. Progress: "Adding narration and visuals…". |
| 4 | Preview ready | `04-preview-ready` | Every scene playable. Player note on presenter scenes: "Lip-sync will be added after generating video." **Generate video** is on. |
| 5 | Starting an edit | `05-edit-draft` | The scene is selected and paused. Its script row is highlighted with the orange bar (no label). The input shows a **Scene 2 ×** chip and the hint "Describe what to change in this scene…". |
| 6 | Edits queued | `06-queue` | The queue sits above the input. Each item shows the scene number, the request, and Edit and Remove buttons. |
| 7 | Plan | `07-plan` | The user's message lists the edits ("Scene 2: Make it shorter"). Turbo answers with **Plan**, then **Cancel** and **Confirm**. |
| 8 | Scenes updating | `08-updating` | Each scene being redone shows **Updating…** with a spinner on its script row and "Updating scene N" on the player. **Generate video** is off until they finish. |
| 9 | Scenes edited | `09-edited` | The rows show an **Edited** tag. Progress row: "2 scenes updated", then a **Preview** card. |
| 10 | Plan with a conflict | `10-plan-conflict` | The conflict line sits above the Plan, with a warning-coloured bullet and no title. Once the plan is confirmed or cancelled its buttons go away. |
| 11 | Cancelled | `11-cancel` | "No changes made." Both buttons go off. Nothing changes. |
| 12 | Generating the video | `12-generating` | The button reads **Generating…** and is off. The player shows each phase ("Generating avatar lip-sync…"). Download and Export are off. |
| 13 | Video generated | `13-generated` | Download and Export on. Generate video off. The Edited tags are cleared. |
| 14 | Edited after the video | `14-edited-after-video` | The row shows **Edited**. No note on the player. **Generate video** is on again. |
| 15 | Version history open (with `?versions`) | `15-version-menu` | After generating again: under the clock button, **Version history**, then every storyboard version, newest first: the latest (selected, grey, video icon), then older ones. |
| 16 | Viewing an older version (with `?versions`) | `16-viewing-version` | The clock button is highlighted. Everything stays editable. A blue snackbar at the bottom of the card, with no button: "Viewing **Dec 23, 7:42:05 AM**. Changes are saved as a new version." It fades out after 5 seconds. Generate video is off; Download and Export are on if that version has a video. |

On phones the chat and the workspace are one long page, so each phone screenshot is either `-chat` (scrolled to the input) or `-work` (scrolled to the workspace).

## Data each feature needs

Names are for clarity only; use production's own model.

- **Scene**:
  - number, duration, script, on-screen text, picture, voice
  - whether a presenter is on screen (presenter scenes get lip-sync)
  - **status**:
    - `preparing`, in three phases: script → narration and visuals → layout
    - `ready`
    - `updating`
  - **versions**: each confirmed edit adds a version and makes it current; nothing is overwritten.
- **Edited** (per scene):
  - before the first video: changed since the preview was built;
  - after a video: different from that scene in the last generated video.
  - Generating the video clears it.
- **Video**:
  - **status**: `preview` → `generating` → `generated`
  - the generated versions, each with a snapshot of every scene and a file. That snapshot is what "Edited" compares against.
- **Edit queue**: up to 10 items of `{ scene, request }`, plus at most one draft at a time (a new request for a scene, or a change to a queued item).
- **Plan**:
  - one line per change, with its scenes
  - conflicts, each with the scenes it touches
  - what's being confirmed: the typed text, or the queued items

## Flows

### A. Building the preview
1. The user clicks **Generate preview** (or sends it from the brief).
2. Each scene goes through: script → narration and visuals → layout → ready. The script panel shows the script as soon as it exists. Thumbnails and the player fill in scene by scene, so the user can play finished scenes while others prepare.
3. When every scene is ready, the progress row reads "Preview ready". Turbo says "Your preview is ready. Each scene starts as a still frame. Edit any scene, then generate the video when you're happy with it." under a **Preview** card.

### B. Starting an edit request
- **Where it starts:**
  - the pencil on a script row (shows on hover or focus on desktop, always on touch);
  - **Edit scene** on the player (on hover);
  - the edit button on a thumbnail.
- **On start:**
  - the scene is selected and paused;
  - its row is highlighted with the orange bar;
  - the input gets a **Scene N ×** chip and the hint "Describe what to change in this scene…";
  - whatever the user had typed is put aside and comes back afterwards.
- **Enter** (or **Add to edits**) adds the request to the queue.
- **Esc**, or the chip's ×, cancels the draft.
- A scene that's already queued opens its queued request for changing; the button then reads **Done**.
- No edit buttons show while scenes are preparing or the video is generating.

### C. The queue
- Up to 10 requests. An 11th shows the toast "Up to 10 pending edits. Send them first."
- Clicking an item shows its scene in the player. **Edit** puts its text back in the input; **Remove** deletes it.
- Pressing **Send** with a queue sends every queued request as one message: one line per request, "Scene 2: Make it shorter". If text is typed in the input as well, it's sent afterwards as a separate message.
- **Generate video** with a non-empty queue shows the toast "Send your edits first, so they are in the video".

### D. The plan, Confirm and Cancel
Every edit goes through this, whether queued or typed in the chat ("make scene 2 darker").

1. **Read**:
   - split the request into one change per scene;
   - a change to the whole video (presenter, colours, fonts, voice, language…) reaches every scene it touches.
2. **Say it back.** One message with up to three parts:
   - the conflicts (only when there is one, no title): one short line per conflict.
   - **Plan**: one line per change, in Turbo's words, never quoting the user. The verb and the scenes are bold: "**Make** it shorter **in scene 2**". The same change in several scenes is one line ("in scenes 1 and 4", "in all scenes"). Every scene number is a link that shows that scene in the player, paused.
   - **Cancel** and **Confirm**. No question line.
3. **Conflicts**, flagged but not blocking (the full table is in `chat/README.md`):
   - the presenter as two different people;
   - the presenter changed in some of their scenes only;
   - two voices;
   - a voice that doesn't match the presenter;
   - opposite picture changes;
   - two new texts for one field;
   - shorter and longer.
4. **Confirm**: the buttons go off and each scene is redone (flow E).
5. **Cancel**: the buttons go off, Turbo says "No changes made.", and the request is cleared.
6. **A typed message names no scene**: Turbo asks "Which scene should I change?" with one chip per scene and **All scenes**.

### E. A scene updating
1. While it's redone, the scene's status is `updating`:
   - **Updating…** on its row;
   - "Updating scene N" on the player when it's on screen;
   - **Generate video** stays off.
2. The rest of the video stays playable.
3. When it finishes:
   - the new version becomes current and the row shows **Edited**;
   - several scenes: the progress row reads "N scenes updated", then a **Preview** card;
   - one scene: "Scene N updated", Turbo says what it did ("Got it — making it brighter in scene 5."), then a **Preview** card.
4. Sending another edit for a scene that is still updating shows the toast "Some of these scenes are still generating. Try again when they are ready."

### F. Generate video, Download, Export

| | Generate video | Download, Export |
|---|---|---|
| Preparing | Off: "Drafting scenes (6 of 15 ready). You can generate the video once all scenes are ready." | Off: "Generate the video to enable download" / "…export" |
| Preview ready, or edited | On | Off before the first video; on after it (they use the last generated video) |
| Generating | **Generating…**, off: "Generating the video. You can make another after it finishes." | Off: "The video is still generating" |
| Generated, no edits since | Off: "This video is generated. You can generate again after you edit a scene." | On |

Generating runs in phases, each shown on the player and in the progress row:
1. "Generating avatar lip-sync…"
2. "Generating remaining scenes…"
3. "Rendering final video…"

Then the row reads "Video ready" and Turbo says "Your video is ready. Download it or export it to Vyond Studio. To change it, describe your edit here, then regenerate the video." under a **Preview** card.

### G. Version history
On hold. The prototype shows this UI only with `?versions` in the URL or `window.TURBO_VERSION_HISTORY_UI = true`; versions are still saved in the background either way.
- **The button** is a clock icon between **Generate video** and Download. While the first preview is being prepared, its menu shows a **New version** row with a loader.
- **Opening it** shows the menu under it, right-aligned (upward when there's no room).
- **The rows**: every storyboard version, newest first, named by when it was saved. Each applied edit (and the first preview) saves one; while the storyboard is updating, a **New version** row with a loader sits on top. Generate video renders the latest version, which then shows a video icon. The row on screen is selected (grey).
- **Renaming**: the pencil on a row (on hover) turns the name into a field. Enter saves, Esc cancels; an empty name brings back the timestamp.
- **Picking an older version** goes back to it (state 16): the clock button is highlighted, a snackbar names the version, and everything stays editable. Any change, from the script or the chat, is saved as a new version made from it, with no video until it's generated (Download and Export off). Every version with a video can be downloaded or exported at any time. Picking the top row returns, edits included.
- The full rules are in `docs/VERSIONS.md`.

### H. Notes on the player
- **Before the first video**, on scenes with a presenter: "Lip-sync will be added after generating video."
- **After a video**, no note: an edited scene shows only its **Edited** tag in the script.
- The user can close a note with ×. It stays closed until the note changes.

## Backend seams

The prototype fakes all of these. Use production's calls; where there isn't one, build behind a stub, mark it `// TODO(backend): …` and list it in your report.

| Step | In the prototype | Production needs |
|---|---|---|
| Building the preview, per-scene status | Timers in `beginPreview` (`src/generate.js`) | Per-scene progress from the existing pipeline (script, narration and visuals, layout) |
| Reading a request into a plan with conflicts | Keyword rules: `TurboChat.read` and `conflicts` (`chat/video-chat.js`) | An AI call that returns the changes per scene and the conflicts (for example `{ changes: [{ scene, what }], conflicts: [{ scenes, text }] }`), reading the presenter and voice from the storyboard |
| Redoing one scene | `aiEdit` (prompt `editScene` in `src/ai-prompts.js`) and `regen` (`src/scene-edits.js`) | Edit and re-render one scene and return its new version; the status must be readable while it runs |
| Generating the video | Timers in `generateVideo` (`src/generate.js`) | The existing render, with its phases |
| Versions and "Edited" | `VERSIONS-API:START … END` in `src/versions.js` | Store each generated version with a per-scene snapshot, so "Edited" can be worked out |
| Download, Export | Fakes in `src/generate.js` and `src/versions.js` | Existing endpoints |

## Build order (one pull request each)

1. **Scene states in the workspace.**
   - Statuses on the script rows, thumbnails and player (preparing, Updating…, Edited) and the player notes, driven by real per-scene status.
   - Done when states 2–4, 8, 9 and 14 match the screenshots at both widths.
2. **Starting an edit and the queue.**
   - The three edit buttons, the draft chip in the existing input, the queue above it, and its limits and toasts.
   - Done when states 5 and 6 match, and Esc, Remove, Edit, the 10-item limit and the typed-text hand-back all work.
3. **Plan and Confirm in the existing chat.**
   - The plan message, the conflict section, scene links, Confirm and Cancel, and "Which scene should I change?".
   - Done when states 7, 10 and 11 match, and nothing changes before Confirm.
4. **Hooking it to the backend.**
   - Redoing scenes, Generate video, versions, and the Generate video / Download / Export rules in flow F.
   - Done when states 12 and 13 match and every rule in the table holds.
5. **Version history** (on hold: build it only when asked).
   - The clock button between Generate video and Download, its menu, and viewing an older version (flow G).
   - Done when states 14–16 match at both widths (`npm run screens` turns the UI on for 15 and 16).

For each one: run production's lint, type check and tests, and compare with the screenshots at 1440 and 390 wide (including hover and disabled states).

## Don't copy these from the prototype
- **The keyword rules** that read requests and find conflicts. They're stand-ins; production should use its AI call.
- **The code itself**: the global `S` object, `innerHTML` rendering, `data-*` hooks, class names, and timers standing in for work.
- **Scene numbering**: the chips under "Which scene should I change?" say "Scene 01"; everywhere else says "Scene 1" or "scene 1". Use one style.
- **"Simulated: …" progress notes.** They're for the prototype only.
