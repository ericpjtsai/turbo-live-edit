Read `AGENTS.md` at the root of this repo in full before changing anything, and follow its "Git workflow" section. In short:

- Never commit or push to `main`. Do each task on its own branch from the latest `origin/main`, named `<your-name>/<short-change>`.
- Commit and push the branch after every prompt that changes files, using a short imperative commit message.
- Before opening a pull request, pushing to an open one, or merging, fetch `main`, tell the user what changed there, and rebase onto it. Use `--force-with-lease`, and only on your own branch.
- On a conflict, stop, explain both sides, and ask the user which to keep. Don't resolve it yourself.
- Ask the user before opening a pull request. Merge only when they ask, with Squash and merge.
- `index.html` is the source of truth. `script-right.html`, `version-3.html` and `version-4.html` are generated from it with `python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py`; never edit them by hand.
