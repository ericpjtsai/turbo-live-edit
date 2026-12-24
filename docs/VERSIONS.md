# Storyboard versions

Every storyboard update is saved as a version. Users can look back at earlier versions, but only the current one can be edited. Code: `src/versions.js`, between `VERSIONS-API:START` and `VERSIONS-API:END`.

**The version history UI is hidden by default.** The clock button, its menu, view-only mode, the snackbar and the chat's version commands (rules 4–8) show only when the page opens with `?versions` in the URL, or when `window.TURBO_VERSION_HISTORY_UI = true` is set before the scripts load (`vvUI()` in `src/versions.js`). Versions are still saved in the background, so Generate video, Download, Export and the Edited tags work the same either way.

## Rules

1. **Versions are storyboard-based.** Every update to the storyboard saves a version: the first preview, each applied edit (a multi-scene update saves once, when every scene has settled), a take change, a music change. A version stores the whole storyboard: every scene's take, script, on-screen text, voice and look, plus the music. Versions are never overwritten or deleted.
2. **A version is named for when it was saved**, with seconds, for example **Dec 23, 7:42:05 AM**. That name is all the page shows: no "Version 1" labels.
   - The pencil on a row (shown on hover) renames it, in place: Enter saves, Esc cancels, clicking elsewhere saves. Any version can be renamed, even a view-only one.
   - Clearing the name brings the timestamp back.
3. **The latest version is the one you edit.** Generate video renders it: the version then has a video (a video icon after its name). Generating doesn't make a new version. Scenes changed since the last video show **Edited** in the script, and Generate video is on again.
4. **Version history is a clock button between Generate video and Download.** With the UI on, it's always shown.
5. **The menu** lists every version, newest first. Names use the chat stream's text style (14/22.4, regular) and sit flush left.
   - While the storyboard is updating (the first preview being prepared, or an edit being applied), a **New version** row with a loader sits on top. It becomes a timestamp once every scene has settled.
   - While a video renders, the latest row shows the loader, and rows can't be picked. Clicking Generate video with the menu open keeps it open.
   - Versions with a video show a video icon after the name. Older versions have a **View only** tag on the right.
   - **Selected** (a grey row) is always the row on screen: the latest, or the view-only version you're looking at.
   The row's tooltip has when it was saved and, if it has a video, when that was generated.
6. **An older version is view only.** Picking it shows it in the player and the script:
   - the clock button stays highlighted;
   - everything that edits is off: the chat input (placeholder "View only") and its upload, and the edit buttons on the player, the thumbnails and the script are hidden. Edited tags don't show;
   - a snackbar at the bottom of the card says "Viewing **Sent to legal**. Past versions can't be edited." for 5 seconds, then fades out over 500ms. A press on a hidden edit control shows it again;
   - Generate video is off. Download and Export work only if that version holds the latest rendered file;
   - it can't be restored or edited, only renamed.
7. **Picking the top row** returns to the latest version as you left it.
8. **Chat** understands:
   - "rename … to Sent to legal"
   - "show …" (view a version by its name)
   - "back to current"
   - "show versions"
   - "restore …" answers that older versions are view only.

## Backend contract

Set `window.TURBO_VERSIONS_API` to replace the in-memory adapter:

| Method | Endpoint | When |
|---|---|---|
| `list(projectId)` | `GET /projects/:id/versions` → `[{ id, n, name, createdAt, renderedAt, storyboard, fileUrl }]` | Opening a project |
| `create(projectId, version)` | `POST /projects/:id/versions` | The storyboard settled after an update |
| `rerender(projectId, versionId)` | `POST /versions/:id/render` | Generate video (renders the latest version) |
| `rename(versionId, name)` | `PATCH /versions/:id` | Rename (`''` goes back to the timestamp) |
| `download(versionId)` | `GET /versions/:id/file` → signed URL | Download (only versions with a file) |
| `exportToStudio(versionId)` | `POST /versions/:id/export` | Export (one at a time) |

The backend keeps only the latest render. Older versions keep their storyboard so they can be viewed, not their file.
