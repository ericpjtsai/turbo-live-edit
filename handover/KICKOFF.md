# Kickoff prompt

Paste this into the coding agent working in the production Turbo repo (Claude Code or another). First, clone the prototype next to that repo and give the agent access to it. In Claude Code, run `/add-dir ../turbo-live-edit`; in a cloud session, add `ericpjtsai/turbo-live-edit` to the session.

---

You're adding the front-end changes from a design prototype to this app. The prototype is the GitHub repo `ericpjtsai/turbo-live-edit`, branch `main`, at `../turbo-live-edit`. It is the design reference: read it and run it, but don't copy its code and don't change it. Everything you build goes in this repo, in this repo's code style, with its components and design tokens.

## 1. Set up
- If `../turbo-live-edit` isn't there, clone the repo there. If you can't, ask me for access.
- In the prototype folder, run `npm install && npm start` and open http://localhost:3000. You don't need an API key to click through the flows. "Try it in the prototype" in `handover/README.md` is a two-minute tour.
- The prototype's `AGENTS.md` is for work inside the prototype. Here, follow this repo's own `CLAUDE.md` or `AGENTS.md` and conventions.

## 2. Read, in this order (all in the prototype)
1. `PORTING.md`, written for you: the order of authority, the backend rules, the code-style rules, what each prototype fake stands in for, and the list of front-end changes. Read it in full.
2. `handover/README.md`: the spec for live editing and scene edit requests (states, flows, button rules, the data each feature needs, backend seams, build order, what not to copy). `handover/screens/` has a screenshot of every state at 1440×900 and 390×844.
3. `docs/STYLE.md`: the design tokens (the `:root` block of `styles/base.css`) and where each one comes from, with its Figma library variable where there is one.
4. `docs/ARCHITECTURE.md` (state, render functions, events, where the backend plugs in) and `README.md` (what each file holds), to find where a behaviour lives. Searching for a label or tooltip text works too.
5. When a step needs them: `chat/README.md` (the plan, Confirm and the conflict checks), `docs/VERSIONS.md` (Generate video, Download, Export, versions), `docs/CHARACTERS.md`, `docs/AI.md`.

Where a doc and the running prototype disagree, the prototype is newer: follow it and tell me.

## 3. Rules
- Front end only. Don't change, rename, remove or add API clients, endpoints, request or response shapes, auth, config, environment variables, build or deploy settings, server code, schemas, feature-flag keys, analytics events, or the data the front end reads from the server.
- When a feature needs data or an action, call the code here that already does it, unchanged. If nothing does, build the UI on the data that exists, or on a clearly marked stub, with `// TODO(backend): <what is missing>`. If the only way is a contract change, stop and ask.
- This repo wins on style. Reuse its components (button, menu, tooltip, tab, tag, modal, toast, input, icon) and its patterns for state, data fetching, i18n, accessibility and tests. Add a component only when nothing close exists, in this repo's style, next to similar ones.
- Port what the user sees and does: layout, UI text, interactions, motion and states. Put UI text through this repo's i18n, if it has one.
- Don't copy the prototype's code or data: the global `S` object, `innerHTML` rendering, `data-*` hooks, class names and IDs, `!important`, timers standing in for work, keyword rules standing in for AI, "Simulated: …" notes, the sample project and the `scenes/` media.
- Keep diffs small: only what each step needs, with no drive-by refactors, renames or reformatting.

## 4. Keep the link to the design system
- The prototype's tokens follow Iris's Turbo / Nemo Figma library (the Web Design Library). A token `--color-<group>-<name>` is the library variable `color/<group>-<name>`: `--color-text-subtle` is `color/text-subtle`.
- For each colour, type size, spacing step, radius and shadow, use this repo's token for the same library variable. Match on the variable, not the value: two tokens can share a value and mean different things. Never hard-code a value this repo has a token for.
- Never invent a Figma variable name. If a prototype token has no library variable, or this repo has no token for it, use the closest token this repo has and list it as a token gap.
- If you can open the Figma library (through the Figma MCP, for example), check the variables there instead of guessing.

## 5. Scope
- In scope: items 1 to 8 and 10 of "What changed on the front end" in `PORTING.md`. Some may already exist here; your map says which.
- On hold: the version history UI (item 9, and step 5 of the handover's build order). The prototype hides it unless the page opens with `?versions`. Build it only when I ask. The versions that Generate video, Download, Export and the Edited tags read are in scope, in step 4 of the handover's build order.
- The handover spec reuses this app's chat and video generation. If either is missing, stop and tell me.

## 6. Map before you build
- Find in this repo: the chat stream and input, the video player, the scene and storyboard data, the calls that generate and change scenes, the tokens and the component library, and the lint, type-check, test and screenshot tools.
- Write a map with a row for each in-scope item: the feature | already here? (yes, partly, no) | the files and components to change or reuse | the data it needs, and the existing call that provides it | what's missing, as `TODO(backend)` | open questions.
- Add a token table: prototype token | library variable | this repo's token, or "gap".
- Propose an order: steps 1 to 4 of the handover's build order, with any layout item a step depends on (`PORTING.md` items 1 to 3) before that step, and items 5 (chat input) and 8 (storyboard view) last.
- Show me the map and wait for my OK before you write any code.

## 7. Build one step per branch and pull request
For each step of the order I approve:
- Build it in this repo's style, with its components and tokens.
- Compare it with the prototype at 1440×900 and 390×844: take screenshots of this app in the same states at the same sizes and put them next to the ones in `handover/screens/` (for a state with no screenshot there, take one from the running prototype). Check hover, focus, disabled and loading states, tooltips and the keyboard (Tab, Esc) too. A build step's "Done when" line in the handover is its acceptance test.
- Run this repo's lint, type check and tests. All must pass.
- Run `git diff --stat` against the base branch and confirm that no API client, service, server, config, schema, generated type or analytics file changed.
- Follow this repo's rules for branches, commits and pull requests. Ask me before you open each pull request, and never merge one yourself.
- In the pull request, say what you built, what differs from the prototype and why, every `TODO(backend)` with what the backend would need, the token gaps, and the checks you ran. Show me the side-by-side screenshots; don't commit them.

## 8. Stop and ask when
- a step needs a backend contract change, a new endpoint or new data from the server;
- it needs a component this repo's design system doesn't have;
- the prototype and this app disagree on behaviour users rely on;
- neither the spec nor the prototype says what should happen (an error, an empty state, a permission);
- a step would change behaviour outside its scope.

When you're done, give me the full lists across all steps: `TODO(backend)` items, token gaps and open questions. If you find a bug or a doc mistake in the prototype, tell me; don't fix it there.
