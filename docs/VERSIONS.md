# Storyboard versions

Every storyboard update is saved as a version. Users can go back to any earlier version and edit it: the change is saved as a new version. Code: `src/versions.js`, between `VERSIONS-API:START` and `VERSIONS-API:END`.

**The version history UI is hidden by default.** The clock button, its menu, opening older versions, the snackbar and the chat's version commands (rules 4–8) show only when the page opens with `?versions` in the URL, or when `window.TURBO_VERSION_HISTORY_UI = true` is set before the scripts load (`vvUI()` in `src/versions.js`). Versions are still saved in the background, so Generate video, Download, Export and the Edited tags work the same either way.

## Rules

1. **Versions are storyboard-based.** Every update to the storyboard saves a version: the first preview, each applied edit (a multi-scene update saves once, when every scene has settled), a take change, a music change. A version stores the whole storyboard: every scene's take, script, on-screen text, voice and look, plus the music. Versions are never overwritten or deleted.
2. **A version is named for when it was saved**, with seconds, for example **Dec 23, 7:42:05 AM**. That name is all the page shows: no "Version 1" labels.
   - The pencil on a row (shown on hover) renames it, in place: Enter saves, Esc cancels, clicking elsewhere saves. Any version can be renamed.
   - Clearing the name brings the timestamp back.
3. **Generate video renders the latest version**: it then has a video (a video icon after its name). Generating doesn't make a new version. Scenes changed since the last video show **Edited** in the script, and Generate video is on again.
   - **Every version with a video keeps it.** Download and Export work for that version at any time, also when you go back to it later.
   - **Editing the latest version** saves a new version that keeps using the last video for Download and Export until you generate again, as before.
4. **Version history is a clock button between Generate video and Download.** With the UI on, it's always shown.
5. **The menu** lists every version, newest first. Names use the chat stream's text style (14/22.4, regular) and sit flush left.
   - While the storyboard is updating (the first preview being prepared, or an edit being applied), a **New version** row with a loader sits on top. It becomes a timestamp once every scene has settled.
   - While a video renders, the latest row shows the loader, and rows can't be picked. Clicking Generate video with the menu open keeps it open.
   - Versions with a video show a video icon after the name.
   - **Selected** (a grey row) is always the row on screen: the latest, or the older version you went back to.
   The row's tooltip has when it was saved, the version it was made from (for one made from an older version) and, if it has a video, when that was generated.
6. **Going back to an older version.** Picking it shows it in the player and the script, and everything stays editable:
   - the clock button stays highlighted;
   - a snackbar at the bottom of the card says "Viewing **Sent to legal**. Changes are saved as a new version." for 5 seconds, then fades out over 500ms;
   - Download and Export are on if that version has a video, off if it doesn't;
   - Generate video is off until something changes (it renders only the latest version).
   - **Any change makes a new version.** Edit a scene from the script, the player or a thumbnail, or type a request in the chat. Once the change has settled it's saved as the next version, made from the one you went back to, and that new version is now on screen as the latest. For example: on version 2, go back to version 1 and ask for a change, and it's saved as version 3.
   - **A new version made from an older one has no video** until you generate it, so Download and Export are off for it (even if an earlier version has one). Its Edited tags show what changed from the version it was made from.
7. **Picking the top row** returns to the latest version as you left it.
8. **Chat** understands:
   - "rename … to Sent to legal"
   - "show …" (view a version by its name)
   - "back to current"
   - "show versions"
   - "restore …" saves a copy of that version as the new latest version.
   - Any other message while an older version is open is an edit request: it's saved as a new version (rule 6).

## Backend contract

Set `window.TURBO_VERSIONS_API` to replace the in-memory adapter:

| Method | Endpoint | When |
|---|---|---|
| `list(projectId)` | `GET /projects/:id/versions` → `[{ id, n, name, createdAt, renderedAt, from, branch, storyboard, fileUrl }]` | Opening a project |
| `create(projectId, version)` | `POST /projects/:id/versions` (with `from`: the version it was made from, and `branch`: true when that's an older version) | The storyboard settled after an update |
| `rerender(projectId, versionId)` | `POST /versions/:id/render` | Generate video (renders the latest version) |
| `rename(versionId, name)` | `PATCH /versions/:id` | Rename (`''` goes back to the timestamp) |
| `download(versionId)` | `GET /versions/:id/file` → signed URL | Download (only versions with a file) |
| `exportToStudio(versionId)` | `POST /versions/:id/export` | Export (one at a time) |

The backend keeps every render: each version with a video keeps its file, so it can be downloaded or exported at any time. Set `keepsOldFiles: false` on the adapter if a backend keeps only the latest render; then an older version's Download and Export are off.
