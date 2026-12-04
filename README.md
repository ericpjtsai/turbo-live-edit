# Vyond Turbo prototype (fork)

A clickable prototype of the Turbo video-creation flow:
prompt → close-ended questions → preset → video brief → "Shape my story" questions (with Claude's suggestions) → project brief, which the user confirms → storyboard → generated video with live editing (change one scene at a time, in chat or inline, with versions and undo; a script editor; and a ⋯ menu with Download and Export to Vyond Studio). The page opens on a finished sample video; add `#start` to the URL for the full flow from the start page.

- `index.html` — the whole prototype in one self-contained file (preview clips embedded). This is the source of truth and what gets published as a claude.ai artifact.
- `presets/` — the preview clips (MP4 + poster) and their credits (`SOURCES.md`).
- `scenes/` — the sample video's scene pictures (from the "Video output" design).
- `tools/inline_media.py` — re-embeds `presets/*` and `scenes/*` into `index.html` after a clip or picture changes.
- `tools/import_clips.py` — downloads and converts the GIPHY clips (needs ffmpeg).
- `tools/export_github.mjs` — splits `index.html` into a runnable project in `export/` (`src/app.js`, `src/ai-prompts.js`, `src/styles.css`, `server.mjs`, docs, tests). The extra files come from `tools/github-template/`.

See `CLAUDE.md` for how to work on it, and `tools/github-template/docs/` for how every rule and Claude prompt works.
