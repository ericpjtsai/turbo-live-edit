# Video versions

Every generated video is saved as a version. Users can look back at earlier versions, but only the current one can be edited. Code: `src/versions.js`, between `VERSIONS-API:START` and `VERSIONS-API:END`.

## Rules

1. **Every Generate video saves a version.** A version stores the whole storyboard: every scene's take, script, on-screen text, voice and look, plus the music. Versions are numbered in order (Version 1, Version 2, …) and are never overwritten or deleted.
2. **The latest version is the current one.** You edit it, and the next Generate video makes the next version from it. Scenes changed since that video show **Edited** in the script.
3. **Version history is a clock button between Generate video and Download.** Before the first video it's greyed out ("Generate a video to save the first version").
4. **The menu** lists every version, newest first, with when it was generated. The latest has a **Current** badge; older ones say "View only". A tick marks what's on screen.
5. **An older version is view only.** Picking it shows it in the player and the script, with a strip under the tabs: "You're viewing **Version 1**. It's view only." and **Back to current**.
   - The edit buttons hide, and Edited tags don't show. A press on an edit button nudges the strip.
   - Generate video is off ("This version is view only. Go back to the current version to edit and generate.").
   - It can't be restored, renamed or edited. To change something, go back to the current version and edit that.
   - Download and Export need a rendered file. Only the latest version has one, so they're greyed out while viewing an older version.
6. **Back to current**, or picking the Current row, returns to the current version as you left it, edits included.
7. **Time labels** show when each version was generated (Just now, 12 min ago, Today, 11:09 AM, Yesterday, 4:30 PM, Monday, 9:15 AM, Dec 2, 11:09 AM, Dec 2, 2025). The row's tooltip has the full date and time.
8. **Chat** understands:
   - "show version 1" (view it)
   - "back to current"
   - "show versions"
   - "restore version 1" answers that older versions are view only.

## Backend contract

Set `window.TURBO_VERSIONS_API` to replace the in-memory adapter:

| Method | Endpoint | When |
|---|---|---|
| `list(projectId)` | `GET /projects/:id/versions` → `[{ id, n, createdAt, renderedAt, storyboard, fileUrl }]` | Opening a project |
| `create(projectId, version)` | `POST /projects/:id/versions` | Generate video |
| `rerender(projectId, versionId)` | `POST /versions/:id/render` | Generate on a storyboard that matches the latest version |
| `download(versionId)` | `GET /versions/:id/file` → signed URL | Download (only versions with a file) |
| `exportToStudio(versionId)` | `POST /versions/:id/export` | Export (one at a time) |

The backend keeps only the latest render. Older versions keep their storyboard so they can be viewed, not their file.
