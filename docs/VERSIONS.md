# Video versions

Every generated video is saved as a version. Users can look back at earlier versions, but only the current one can be edited. Code: `src/versions.js`, between `VERSIONS-API:START` and `VERSIONS-API:END`.

## Rules

1. **Every Generate video saves a version.** A version stores the whole storyboard: every scene's take, script, on-screen text, voice and look, plus the music. Versions are numbered in order (Version 1, Version 2, …) and are never overwritten or deleted.
2. **A version is named for when it was generated**, for example **Dec 23, 7:42 AM**. That name is all the page shows: no "Version 1" labels.
   - The pencil on a row (shown on hover) renames it, in place: Enter saves, Esc cancels, clicking elsewhere saves. Any version can be renamed, even a view-only one, because the name isn't part of the video.
   - Clearing the name brings the timestamp back.
3. **What you edit is Current.** Right after a video, that's the latest version. Once you change anything, a **Draft** row ("Not generated yet", **Current**) appears on top, and the latest video becomes view only like the older ones. Scenes changed since that video show **Edited** in the script. The next Generate video turns the draft into the next version.
4. **Version history is a clock button between Generate video and Download.** It's always on. Before the first video its menu has one row, **Draft** ("Not generated yet", **Current**): the storyboard being worked on.
5. **The menu** lists every version by name, newest first. The latest has a **Current** badge; older ones say "View only" under the name. Names use the chat stream's text style (14/22.4, regular). Names sit flush left. A tick at the right end marks only a view-only version you're looking at; Current already marks where you are.
   - While a video is generating, it sits on top as **Generating…** with a loader right of the label and the Current badge. Rows can't be picked until it's done; then it takes its timestamp name. The Draft row shows the same loader, right of "Draft", and no subtitle while its scenes are still being prepared or updated. Clicking Generate video with the menu open keeps it open, so the Draft turns into Generating… in place.
6. **An older version is view only.** Picking it shows it in the player and the script. There's no strip over the page; instead:
   - the card is outlined in information blue and the clock button stays highlighted;
   - everything that edits is off: the chat input (placeholder "View only") and its upload, and the edit buttons on the player, the thumbnails and the script are hidden. Edited tags don't show;
   - a snackbar at the bottom of the card says "You're viewing **Sent to legal**. It's view only, so it can't be edited." It has no button. A press on a hidden edit control nudges it;
   - Generate video is off, and Download and Export are greyed out (only the latest version has a file);
   - it can't be restored or edited, only renamed.
7. **Picking the Current row** in the menu returns to the current version as you left it, edits included.
   The row's tooltip has the full date and time it was generated.
8. **Chat** understands:
   - "rename version 2 to Sent to legal"
   - "show version 1" (view it)
   - "back to current"
   - "show versions"
   - "restore version 1" answers that older versions are view only.

## Backend contract

Set `window.TURBO_VERSIONS_API` to replace the in-memory adapter:

| Method | Endpoint | When |
|---|---|---|
| `list(projectId)` | `GET /projects/:id/versions` → `[{ id, n, name, createdAt, renderedAt, storyboard, fileUrl }]` | Opening a project |
| `create(projectId, version)` | `POST /projects/:id/versions` | Generate video |
| `rerender(projectId, versionId)` | `POST /versions/:id/render` | Generate on a storyboard that matches the latest version |
| `rename(versionId, name)` | `PATCH /versions/:id` | Rename (`''` goes back to the timestamp) |
| `download(versionId)` | `GET /versions/:id/file` → signed URL | Download (only versions with a file) |
| `exportToStudio(versionId)` | `POST /versions/:id/export` | Export (one at a time) |

The backend keeps only the latest render. Older versions keep their storyboard so they can be viewed, not their file.
