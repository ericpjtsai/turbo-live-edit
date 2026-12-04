# Vyond Turbo prototype (fork)

A clickable prototype of the Turbo video-creation flow:
prompt → close-ended questions → preset → video brief → "Shape my story" questions (with Claude's suggestions) → project brief, which the user confirms.

- `index.html` — the whole prototype in one self-contained file (preview clips embedded). This is the source of truth and what gets published as a claude.ai artifact.
- `presets/` — the preview clips (MP4 + poster) and their credits (`SOURCES.md`).
- `tools/inline_media.py` — re-embeds `presets/*` into `index.html` after a clip changes.
- `tools/import_clips.py` — downloads and converts the GIPHY clips (needs ffmpeg).
- `tools/export_github.mjs` — splits `index.html` into a runnable project in `export/` (`src/app.js`, `src/ai-prompts.js`, `src/styles.css`, `server.mjs`, docs, tests). The extra files come from `tools/github-template/`.

See `CLAUDE.md` for how to work on it, and `tools/github-template/docs/` for how every rule and Claude prompt works.
