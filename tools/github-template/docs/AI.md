# Claude in Turbo

Claude writes the story suggestions in the "Shape my story" step. Everything else is rules (see [ALGORITHMS.md](ALGORITHMS.md)).

## Tasks

All prompts and their answer schemas are in **`src/ai-prompts.js`**. The browser and `server.mjs` load that same file.

| Task | When | Returns |
|---|---|---|
| `directions` | Each open-ended question: 3 distinct directions for this video | `{ directions: [{ label, full }] }` |
| `expand` | The user picks a direction: a fuller 3–4 sentence answer to confirm | `{ full }` |
| `revise` | The user types feedback on a draft | `{ full }` |
| `scenes` | Brief confirmed: one scene per timed beat | `{ scenes: [{ script, onscreen, imagePrompt }] }` |
| `editScene` | A change to one generated scene | `{ reply, script, onscreen, imagePrompt, looks: [...] }` (`looks` from a fixed list the player can show) |
| `rewriteScript` | A rewrite chip or the selection toolbar in the script editor: rewrite the whole script or the selected words | `{ text }` (keeps `[pause Xs]` and `*emphasis*` marks where they still fit) |

Every prompt includes the video context from `briefContext()` in `src/app.js` (the sample video passes only its request instead): the request, video type, audience, goal, tone, length, format, language and subtitles, preset, scene, character, the planned beats (including must-include items), source links and the story answers so far. The `directions` task also gets a per-question `guide`.

**Source links:** the browser can't read other websites, so a link is passed to Claude by address only. To ground the brief in the page itself, fetch it on the server (`server.mjs`) and add its text to the prompt. Answers come back in the video's language.

## How a request travels (`aiJSON` in `src/app.js`)

1. **On claude.ai** (published as an artifact): the `sample` capability, asking for `claude-haiku-5-5` at low effort (quick tier if that model is unavailable).
2. **Anywhere else**: `POST window.TURBO_AI_ENDPOINT` (`/api/ai`, served by `server.mjs`) with `{ task, prompt }`. If the endpoint answers 404 or 501, the page stops calling it.
3. **No AI**: built-in templates (`fallbackDirections`, a canned expansion). Revise asks the user to edit the draft by hand.

## Keeping it fast

- Directions time out after 6 s and expansions after 5 s. After that, the templates are used.
- Template directions show at once. Claude's replace them when they arrive.
- The next question's directions are fetched while the user answers the current one (`prefetchDirections`).
- Short prompts, short answers, and `TURBO_EFFORT=low` on the server.

## Server (`server.mjs`)

- The key stays on the server, read from `.env` (`ANTHROPIC_API_KEY`). It never reaches the browser.
- Model: `TURBO_MODEL`, default `claude-haiku-5-5`, the cheapest Claude model, to keep testing costs low. Switch to `claude-opus-5-5` for richer drafts. Effort: `TURBO_EFFORT`, default `low`. On claude.ai the page asks for the same model through `sample` (`AI_MODEL` in `src/app.js`).
- Structured outputs (`output_config.format` with the task's JSON schema), so answers always parse.
- Server-side refusal fallback (`fallbacks: "default"`) on Opus and Sonnet: if a safety classifier declines, the API retries on a fallback model in the same call. Haiku has no server-side fallback, so a declined request falls back to the page's templates.
- Only the three known tasks are accepted, and prompts are capped at 8,000 characters. Static serving is limited to `index.html`, `src/` and `presets/`.

## Changing a prompt

Edit `src/ai-prompts.js`. If you change the shape of an answer, update its `schema` there and the code that reads it in `src/app.js` (`getDirections`, `expand`, `revise`). Then run `npm test`. The tests use fake Claude answers, so they check the flow, not wording quality.
