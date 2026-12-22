# Kickoff prompt

Paste this into the coding agent working in the production Turbo repo (Claude Code or another). First, clone the prototype next to that repo and give the agent access to it. In Claude Code, run `/add-dir ../turbo-live-edit`; in a cloud session, add `ericpjtsai/turbo-live-edit` to the session.

---

We're adding two features to this app: **live editing of a video preview** and **scene edit requests** (ask for a change to one scene, queue several, see the plan, Confirm). The design reference is the prototype repo `turbo-live-edit` (at `../turbo-live-edit`). Read it, but never copy its code. This app already has the chat and video generation: reuse them.

1. **Read, in the prototype:**
   - `handover/README.md`: the spec. Its states, flows, button rules, backend seams and build order.
   - `PORTING.md`: the rules. This repo's code style, components and tokens win. Front-end changes only. Never change an API call, endpoint, data shape, auth, config, feature flag or analytics event without asking me.
   - `chat/README.md`: how the plan is written and which conflicts it flags.
2. **See it run.** In the prototype folder, run `npm install && npm start` and follow "Try it in the prototype" in the spec. The screenshots of every state are in `handover/screens/` (desktop 1440×900, phone 390×844).
3. **Map before you build.** For each step of the spec's build order, list:
   - the files and components here that it touches or reuses (the chat stream, the input, the player);
   - the data it needs, and the backend call that provides it today;
   - anything the backend doesn't provide yet, as `TODO(backend)`;
   - open questions.

   Show me the map and wait for my OK.
4. **Build one step per branch and pull request**, in the spec's order. For each step:
   - match the screenshots for its states at both widths, hover and disabled states included;
   - run this repo's lint, type check and tests;
   - check `git diff --stat` shows no backend, config, schema or analytics changes;
   - in the pull request, say what differs from the prototype and why, and list every `TODO(backend)`.
5. **Stop and ask** when:
   - a step needs a backend contract change or a new endpoint;
   - it needs a component this repo's design system doesn't have;
   - the prototype and this app disagree on behaviour users rely on;
   - the spec and the prototype don't say what should happen (an error, an empty state, a permission).
