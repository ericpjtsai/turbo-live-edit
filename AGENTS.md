# Working on this prototype

This file is for every person and every coding agent (Claude Code, Copilot, Codex, Cursor, …) working on this repo. Read it in full before you change anything. The "Git workflow" section is required, and GitHub enforces most of it on `main`.

## Git workflow (required)
Several people and their agents work on this repo at the same time. `main` is protected on GitHub. It changes only through a pull request that a teammate has approved, that is up to date with `main`, and that passes the `branch-check` check. Direct pushes, force pushes and deleting `main` are blocked. These rules keep everyone's work safe, so follow them even when a task seems too small to need them.

### Branches
1. **One task, one branch.** At the start of a new task, run `git fetch origin main`, then `git switch -c <your-name>/<short-change> origin/main`, using lowercase words and hyphens (e.g. `amy/script-panel-spacing`). If the user is continuing a task whose branch already exists, switch to that branch instead.
2. **Never commit on `main`.** If you have uncommitted changes on `main`, run `git switch -c <branch>` first; this moves the changes to the new branch.
3. **Keep a branch to one change.** Start a new branch from `origin/main` for anything unrelated.

### Commits
4. **Commit and push after every prompt that changed files.** If `index.html` changed, regenerate the variants first (see "Source of truth"). Then commit and push with `git push -u origin <branch>`. End your reply with the branch name and the commit. If nothing changed, there is nothing to push.
5. **Write clear commit messages.** The subject is in the imperative ("Move the script panel to the right"), 72 characters at most, with no trailing period. If the reason isn't obvious, add a body after a blank line that explains why. Make one logical change per commit.
6. **Stage on purpose.** Check `git status` and add files by path. Never commit `.env`, keys or tokens, `export/`, `dist/`, `node_modules/`, or large files the prototype doesn't use.

### Staying up to date
7. **Check `main` for updates** before opening a pull request, before every push to a branch with an open pull request, and before any merge. Run `git fetch origin main` and `git log --oneline HEAD..origin/main`. If `main` has new commits, tell the user what changed (one line per commit), then bring them in with `git rebase origin/main`.
8. **Rewrite history only on your own branch,** and only with `git push --force-with-lease`, never `--force`. On someone else's branch, ask the user first, or use `git merge origin/main` instead of rebasing.

### Conflicts
9. **Don't resolve a conflict on your own.** If a rebase or merge stops on a conflict, run `git rebase --abort` (or `git merge --abort`). Show the user each conflicting file, and explain in plain words what each side does. Ask which to keep, or whether to combine them, and wait for the answer.
   - `index.html` is the only file to resolve by hand. For `script-right.html` and `version-3.html`, keep either side, then regenerate them once `index.html` is settled. For the media blocks, rerun `python3 tools/inline_media.py`.

### Pull requests
10. **Ask before opening a pull request.** Show the user the title, a short description, the changed files, what changed on `main`, and how any conflicts were settled. Open the pull request into `main` only after they say yes. Fill in the template and give them the link.
11. **Respond to review on the same branch.** A teammate reviews every pull request. Answer review comments with new commits on the same branch (don't open a new pull request), and resolve each conversation.
12. **Merge only when the user asks.** Never merge a pull request on your own initiative. Before merging, apply rules 7–9: update from `main`, and ask about any conflict. Then use **Squash and merge**, and only when the branch is up to date, approved, and passing `branch-check`. GitHub deletes the branch after the merge; also delete your local copy with `git switch main && git pull && git branch -d <branch>`.

## Source of truth
- `index.html` holds everything: markup, CSS and one main `<script>` (the last `<script>` block). Edit it directly.
- Preview clips are embedded as data URIs between `<!-- PRESET-MEDIA:START -->` and `<!-- PRESET-MEDIA:END -->`, and the sample video's source MP4, scene frames and stand-in art between `<!-- SCENE-MEDIA:START -->` and `<!-- SCENE-MEDIA:END -->`. Never hand-edit those blocks; change `presets/` or `scenes/` and run `python3 tools/inline_media.py`.
- After Confirm, the "Video" section of the script runs the live storyboard, editing and final generation (see `tools/github-template/docs/ALGORITHMS.md` §7b). The page opens on the sample video (ABC Company payroll explainer) as a live storyboard; `#start` shows the original start page and full flow (the tests use it); `#older-video` opens it as a video made before Export was released.
- Three layout variants are generated from `index.html`, never edited by hand: `script-right.html` (Version 2: script panel on the right), `version-3.html` (Version 3: chat and script as cards on the surface, top bar with a view switcher) , `version-4.html` (Version 4: the same layout as Version 2, chat on the left) and `version-5.html` (Version 5: Version 4 with a grey page where the chat is the only white card; written by `fork_v4.py`) and `version-6.html` (Version 6: Version 4 where generating the video slides the storyboard card down to a video stage; also written by `fork_v4.py`). After any change to `index.html`, run `python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py`; if a patch no longer matches, the script stops with the text it could not find. The `branch-check` check on every pull request fails if these three files don't match `index.html`.
- Claude prompts and their answer schemas live in one block between `// AI-PROMPTS:START` and `// AI-PROMPTS:END` (exported to `src/ai-prompts.js`).
- **The video chat is separate from the front end.** Its logic is in `chat/video-chat.js`: how an edit is read, the plan Turbo says back, conflict checks and Confirm. It's inlined into Versions 2, 3 and 4 between `CHAT:START` and `CHAT:END`. Read `chat/README.md` before you change how the chat behaves. Keep front-end changes (layout, styles, buttons) out of `chat/`, and chat logic out of everything else.
- Turbo credits (the balance pill and its details) live in one block between `// CREDITS:START` and `// CREDITS:END`. It is ready to connect: `TurboCredits.set({ available, total, resetsOn })` or a `window.TURBO_CREDITS_ENDPOINT` that answers that JSON. On claude.ai it shows a demo balance. See `tools/github-template/docs/CREDITS.md`.
- Versions 2 and 3: the side panel's "Characters and music" tab reads `window.TURBO_CHARACTERS` (`{ id, name, role, voice, figure }`, from the storyboard's Characters list); `figure` is the character's cut-out image for the `data-slot="character-figure"` slot. See `tools/github-template/docs/CHARACTERS.md`.
- Versions 2, 3 and 4: the main button (Generate video, Download, Export), the player's Preview tag and the version history (clock button) follow the rules in `tools/github-template/docs/VERSIONS.md`; the backend connects at `VERSIONS-API:START/END` in `tools/fork_v2.py` (or sets `window.TURBO_VERSIONS_API`).

## Style (Turbo rules)
- Colours, type, radii and shadows are tokens in the first `:root` block of `index.html`; names and values follow the Turbo Figma library (`--color-text-heading`, `--color-text-body`, `--color-text-subtle`, `--color-border-subtle`, …). Use them; never hard-code a UI colour.
- Type: only the Turbo pairs (11/16, 11/17.6, 12/16, 12/19.2, 14/20, 14/22.4, 16/24, 20/28, 24/32, 32/42) and weights 400/500/700, written as tokens (`font-size: var(--font-size-body); line-height: var(--line-height-body);`), never px. On phones (≤640px, or touch ≤900px) the tokens switch to the iPhone text styles: reading text and chat 16/24, controls 15/20, labels 13/18, text fields 16px. One media query after `:root` does this; see STYLE.md, "Mobile type". Spacing: 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48. Radius: 4, 8, 12, 16, full.
- The full rules, and the colours deliberately left out (scene art, the player's dark controls, page gradients), are in `tools/github-template/docs/STYLE.md`.

## Check a change
1. Syntax: extract the last `<script>` block and run `node --check` on it.
2. Tests: `node tools/export_github.mjs`, then in `export/`: `npm install --omit=dev`, link Playwright if it is preinstalled globally, and `npm test` (runs `tests/*.test.mjs`; no API key needed — Claude is faked).
   - One-file build too: `npm run build:single && FILE=dist/turbo.html npm test`.
   - The variants: copy `script-right.html` and `version-3.html` into `export/`, then `FILE=script-right.html npm test` and `FILE=version-3.html npm test` (`tests/v3-layout.test.mjs` only runs on Version 3; `tests/mobile-type.test.mjs` checks the phone sizes).
3. Keep the test files in `tools/github-template/tests/` up to date — `export/` is regenerated and overwritten.

## Claude (AI suggestions)
- On claude.ai the page uses the artifact `sample` capability (model `claude-haiku-5-5`, low effort); elsewhere `window.TURBO_AI_ENDPOINT` → `server.mjs` (`/api/ai`, key from `.env`). Without either, built-in templates are used.

## Publishing
- Published as a claude.ai artifact with capabilities `{ sample: {}, comments: { composer_only: true } }` (Shift+C opens comment mode).
- This fork starts with no published link of its own: the first publish creates a new artifact.

## Conventions the owner asked for
- Keep the UI copy plain and short; no system-judgement labels except "Suggested" and "Turbo will choose" (for skipped items).
- Skips never silently apply a value or preset.
- Prefer small, verified changes; run the tests before publishing.
