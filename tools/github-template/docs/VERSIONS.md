# Video versions (Versions 2, 3 and 4)

There is no Draft or "official" state to learn. The main button at the right end of the button row says where you are, the player says **Preview** until the video is generated, and every generated video is saved in the version history. Code: `tools/fork_v2.py`, between `VERSIONS-API:START` and `VERSIONS-API:END`.

## Rules

1. **Every Generate video saves a version.** A version stores the whole storyboard: every scene's take, script, on-screen text, voice and look, plus the music. A prompt can change one scene or the whole video, so a version always stores everything.
2. **A version's number names its storyboard.**
   - Generate on a storyboard that matches an existing version re-renders that version. It keeps its number and only its render time changes. (This happens when you generate an older version again to download it.)
   - Generate on anything else makes the next number.
   - The same storyboard never gets two numbers, and every number is a different video.
3. **Versions are kept forever.** They are never overwritten or deleted. Only the latest generated version keeps its file (`keepsOldFiles: false`): generating a new one removes the file of the one before.
4. **Buttons on the Video tab, always there:** **Download video** (icon), **Export** (icon, a menu: **Export to Vyond Studio** (Beta), **Export storyboard**) and orange **Generate video**. The storyboard view button sits right after the Video tab, sized to the tab text, its bottom on the text baseline and inside the Video underline. In the row, Generate video is on the left and Download and Export on the right, with a line under the row. On Project brief, and in storyboard view, Download, Export and Generate video are hidden.
   - Draft (not generated yet): Generate video works. It's off until every scene is ready (its tooltip says "3 of 5 scenes ready").
   - Generating: it says **Generating…** (off). The player shows the progress.
   - Download video and Export to Vyond Studio work only on a generated video that is on screen (otherwise greyed: "Generate the video first", or "The video is still generating"; Export is also off while another export runs). Export storyboard always works; it replaces the download icon in the script panel.
   - Generated, and nothing changed since: Generate video is greyed out (the library's disabled Primary: brand at 30%, white text; the label stays "Generate video"; tooltip "This video is already generated. Edit a scene to make a new version"), and Export's video items work.
   - Edit a scene after that, and Generate video works again: you're on the new version's preview. The latest video can still be downloaded or exported: open it from the version history, where Download and Export work. Once you generate the edits, its file is replaced.
5. **The player's tag is also the version history.** At the top right of the player, a white tag reads **Preview | <what is on screen>**: **Draft** (nothing generated yet), **V.1 video** (a generated version: no Preview word, and Generate video is greyed out; its label stays **Generate video**) or **V.2 draft** (edits after Version 1: the version it becomes). It is one tag on the player, above the scene layers and the loading cover, so it never blinks while scenes load. Hovering its info icon (only the icon) says what the final video adds to the scene on screen. Clicking it opens the version history under it (upward when there is no room). Edit scene sits under it.
6. **Version history** rows use the same words: the storyboard you work on is **Version 2 draft** (or **Draft** before any version), with the Current badge on the right; kept drafts use the same name, and every generated version follows.
   - Rows are newest first, with the time each was generated.
   - **Current** marks the storyboard you work on. When it has changes that were never generated, a **Preview** row ("Not generated yet") sits at the top.
   - A tick marks what's on screen.
7. **Viewing an older version is read-only.** Picking a row shows that version in the player and the script, with a strip under the tabs: "You're viewing Version 1. To make changes, restore it." with **Back to current** and **Restore**.
   - The edit buttons hide while you view. A press on one nudges the strip, and the chat answers that the version has to be restored first.
   - The latest generated version can be downloaded and exported. An older one has no file, so Download video and Export are greyed out and **Generate video** works and the strip says "To download it, generate it again. To make changes, restore it." Generate video restores it and renders it again under its own number; it then becomes the latest video.
   - **Restore** makes it the storyboard you work on (a toast says "Restored Version 1"). If the current storyboard had changes that were never generated, the strip says first that restoring replaces them.
   - **Back to current** returns to the storyboard you were working on, unchanged.
   - Edits are never thrown away. Restoring a version while you have edits that were never generated keeps them in the history as a **Draft** row ("Not generated · edited just now"). Picking a Draft makes it the storyboard you work on; whatever you were working on becomes a Draft in turn, if it matches no version.
8. **Rename** with the pencil on a row, or in the chat.
   - Names are free text. Clearing a name shows "Version N" again.
   - The number always stays visible under the name.
9. **Time labels** in the menu show when each version was generated. The row's tooltip has the full date and time.
   - Just now
   - 12 min ago
   - Today, 11:09 AM
   - Yesterday, 4:30 PM
   - Monday, 9:15 AM (within the last week)
   - Dec 2, 11:09 AM (this year)
   - Dec 2, 2025 (older)
10. **Chat** understands:
   - "show version 1" (view it, read-only)
   - "restore version 1", "go back to version 1", "switch to Sent to legal" (restore it)
   - "back to current"
   - "rename version 2 to Sent to legal"
   - "show versions"

## Backend contract

Set `window.TURBO_VERSIONS_API` to replace the in-memory adapter:

| Method | Endpoint | When |
|---|---|---|
| `list(projectId)` | `GET /projects/:id/versions` → `[{ id, n, name, createdAt, renderedAt, from, storyboard, fileUrl }]` | Opening a project |
| `create(projectId, version)` | `POST /projects/:id/versions` | Generate on a storyboard that matches no version |
| `rerender(projectId, versionId)` | `POST /versions/:id/render` | Generate on a storyboard that matches a version |
| `rename(versionId, name)` | `PATCH /versions/:id` | Rename |
| `download(versionId)` | `GET /versions/:id/file` → signed URL | Download (only versions with a file) |
| `exportToStudio(versionId)` | `POST /versions/:id/export` | Export (one at a time) |

`keepsOldFiles`: `false` by default: the backend keeps only the latest render, and an older version is generated again before it can be downloaded. Set it to `true` if every render is kept: every version then shows Export.
