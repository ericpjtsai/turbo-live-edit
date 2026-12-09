# Video versions (Versions 2 and 3)

The versions menu is the pill next to the **Video** tab. It replaces the Draft label once a version exists and uses the same type. Code: `tools/fork_v2.py`, between `VERSIONS-API:START` and `VERSIONS-API:END`.

## Rules

1. **Every Generate video saves a version.** A version stores the whole storyboard: every scene's take, script, on-screen text, voice and look, plus the music. A prompt can change one scene or the whole video, so a version always stores everything.
2. **A version's number names its storyboard.**
   - Generate on a storyboard that matches an existing version re-renders that version. It keeps its number and only its render time changes.
   - Generate on anything else makes the next number, noting where it came from ("Version 3 · from Version 1").
   - The same storyboard never gets two numbers, and every number is a different video.
3. **Versions are kept forever.** They are never overwritten or deleted.
4. **The Draft** is the storyboard being edited when it matches no version.
   - There is one Draft.
   - Switching to a version keeps the Draft in the menu, so you can return to it.
   - Editing that version starts a new Draft, which replaces the old one.
5. **Switching back** loads that version's storyboard.
6. **Download and export need the version's rendered file.**
   - By default only the latest render keeps its file (`keepsOldFiles: false`).
   - To download or export an older version, generate it again first. It keeps its number (rule 2).
   - **Download** and **Export to Studio** are icons at the right end of the tab bar (on phones, on the banner) and work on the version on screen. Without a file they're turned off, and their tooltip and the banner say why.
7. **The status banner** sits under the tabs and replaces the Draft label on the Video tab. It appears once the first storyboard has been built (not while it builds). It shows the status on one line, with a small info icon on the left whose tooltip says what to do next (it shows at once on hover), with **Generate video** when there's something to render. It only redraws when its text changes, and the Download and Export icons show their tooltip as soon as you hover.
   - Draft (light amber): "Draft mode", tooltip "Click Generate video to render this video." **Generate video** is off until every scene is ready ("…once every scene is ready").
   - Edited from a version (light amber): the same as Draft, **Generate video**. (To go back, pick Version 2 in the versions menu.)
   - Generating: no banner (the player shows the progress).
   - Ready (light green): "Version 2 is ready to download or export." Shows for 2 seconds after it's generated, then fades away.
   - An older version without its file (light amber): "Version 1", tooltip "Only the latest version keeps its video. Click Generate video to render it again.", **Generate video**.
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
   - "go back to version 1"
   - "switch to Sent to legal"
   - "back to the draft"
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

`keepsOldFiles`: set it to `true` if the backend keeps every render. Older versions then download without generating again.
