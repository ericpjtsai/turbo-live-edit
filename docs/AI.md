# Claude in Turbo

Claude does two things: it rewrites a scene when the user asks for an edit, and it rewrites part of a script. Everything else is rules in the code.

## Tasks

All prompts and their answer schemas are in **`src/ai-prompts.js`**. The browser and `server.mjs` load that same file.

| Task | When | Returns |
|---|---|---|
| `editScene` | A confirmed edit to one scene (`aiEdit` in `src/scene-edits.js`) | `{ reply, script, onscreen, imagePrompt, looks: [...] }` (`looks` from a fixed list the player can show) |
| `rewriteScript` | The script editor's rewrites (`suggestRewrite` in `src/script-editor.js`) | `{ text }` (keeps `[pause Xs]` and `*emphasis*` marks where they still fit) |

Each prompt gets the video's request as context (`videoBrief()` in `src/scene-edits.js`) and the other scenes' scripts, so an edit stays consistent with the rest of the video.

## How a request travels (`aiJSON` in `src/ai.js`)

1. **On claude.ai** (published as an artifact): the `sample` capability, asking for `claude-haiku-5-5` at low effort (quick tier if that model is unavailable).
2. **Anywhere else**: `POST window.TURBO_AI_ENDPOINT` (`/api/ai`, served by `server.mjs`) with `{ task, prompt }`. If the endpoint answers 404 or 501, the page stops calling it.
3. **No AI**: keyword rules in `src/scene-edits.js` handle the common asks (shorter, longer, darker, closer, new text in quotes…), and say what they did.

An edit waits at most 9 s for Claude and a rewrite 8 s; after that the keyword rules answer.

## Server (`server.mjs`)

- The key stays on the server, read from `.env` (`ANTHROPIC_API_KEY`). It never reaches the browser.
- Model: `TURBO_MODEL`, default `claude-haiku-5-5`, the cheapest Claude model, to keep testing costs low. Switch to `claude-opus-5-5` for richer edits. Effort: `TURBO_EFFORT`, default `low`. On claude.ai the page asks for the same model through `sample` (`AI_MODEL` in `src/ai.js`).
- Structured outputs (`output_config.format` with the task's JSON schema), so answers always parse.
- Server-side refusal fallback (`fallbacks: "default"`) on Opus and Sonnet: if a safety classifier declines, the API retries on a fallback model in the same call. Haiku has no server-side fallback, so a declined request falls back to the keyword rules.
- Only the known tasks are accepted, and prompts are capped at 8,000 characters. Static serving is limited to `index.html`, `styles/`, `src/`, `chat/` and `scenes/`.

## Changing a prompt

Edit `src/ai-prompts.js`. If you change the shape of an answer, update its `schema` there and the code that reads it (`aiEdit`, `suggestRewrite`). Then run `npm test`; it runs without Claude, so it checks the flow, not wording quality.
