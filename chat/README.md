# Video chat

This folder is the chat, kept apart from the workspace on purpose.

| File | What's in it |
|---|---|
| `chat-stream.js` | The stream UI: messages (`pUser`, `pBot`), work rows (`workRow`), result cards (`pResult`), the composer (`pInput`, `pSend`, `pSendMsg`) and the edit queue (`openSceneEdit`, `addPending`, `renderPending`, `pendingSend`). |
| `chat.css` | Styles for all of the above. |
| `video-chat.js` | The logic: how a request is read, the plan Turbo says back, conflict checks, Confirm, and running the edits. |

The workspace (player, script, storyboard, versions) lives in `src/` and `styles/`. Don't mix the two: a workspace change should not touch this folder, and a chat change should not touch anything else, except the hooks listed under "Where it plugs in".

## What the chat does with an edit

Turbo never changes a scene straight from a message. Every edit goes through four steps:

1. **Read.** It splits the message into one request per scene: "make scene 1 darker and scene 2 brighter" is two requests. A clause that names no scene joins the clause before it. For each request it notes what is asked:
   - the presenter (a man or a woman, younger or older);
   - the voice;
   - picture changes (darker, warmer, closer…);
   - a new script or new on-screen text (quoted);
   - the length (shorter or longer).
2. **Say it back as a plan.** Turbo posts one message, in its own words (never quoting the user's message back), in three parts: the conflicts (no title), **Plan** (title and content), then the **Confirm** and **Cancel** buttons. Once the user answers, the buttons are removed and the plan stays as a record.
   - The conflicts (on top, no title, a warning-coloured bullet, only when there is a conflict): one short bullet per conflict, for example "The presenter would switch between a man and a woman."
   - **Plan** (below, as information): one bullet per change. Each bullet starts with its verb and ends with where it applies, and both are bold: "**Change** the presenter to a man **in scene 1**". The same change in several scenes is one bullet ("in scenes 1 and 4", or "in all scenes"). A note that needs no decision is a grey bullet, for example "The presenter is already a man in this video".
   - Scenes are written as people say them: "scene 1", "scenes 7, 10 and 15", never "Scene 01". Every scene number is a link: clicking it shows that scene in the player, paused.

   The conflicts it flags:

   | Conflict | Example |
   |---|---|
   | The presenter as two different people | Scene 1: a man, scene 4: a woman |
   | The presenter changed in some scenes only | A woman in scene 1; the presenter is also in scenes 4, 7, 10, 15 |
   | Two different voices | Scene 1: female voice, scene 2: male voice |
   | Voice doesn't match the presenter | Scene 1: a man with a female voice |
   | Opposite picture changes | Scene 2 darker and brighter |
   | Two new texts for one field | Scene 2 title "Pay rules" and "Your pay" |
   | Shorter and longer | Scene 3 shorter and longer |

3. **No question line.** The Confirm and Cancel buttons come straight after the plan; there are no questions per item and no choices to pick.
4. **Confirm or Cancel.**
   - **Confirm** applies the plan as asked and runs one regeneration per scene. Each scene being redone shows "Updating scene N" on the player and an "Updating…" tag in the script, then an **Edited** tag. When it's done, the chat posts a **Preview** card.
   - **Cancel** changes nothing, says "No changes made." and clears the request.

`TurboChat.resolve` can still apply a choice to a conflict (below), but the chat currently confirms the plan as asked.

How the choices are applied:
- Picking a gender rewrites the gender words in the requests ("woman" → "man"), so nothing else in them is lost.
- Picking one of two opposite looks removes the other look's word.
- Picking one of two texts drops the request with the other text.

## Where it plugs in

The page calls these. They are the only hooks (in `src/scene-edits.js` and `chat/chat-stream.js`):

| Hook | What calls it |
|---|---|
| `applyTo(list, text)` | A typed scene edit, and a scene picked after "Which scene should I change?". It calls `chatConfirm(chatItems(list, text), { from: 'typed', text })`. |
| `confirmGlobal(text, kind, list)` | A whole-video change (colours, fonts, the character…). It lists every scene the change reaches. |
| `pendingSend()` | Sending the queued edits. Presenter edits stay on their scenes, so the plan can flag the others. Other whole-video edits reach every scene they touch. |

`chatConfirm(items, opts)`:
- `items`: `[{ i, text }]`, the scene index and the request.
- `opts`: `{ from: 'typed' | 'queued', text, queued, kind, only }`.

The pure part is `TurboChat`, with `read`, `say`, `conflicts` and `resolve`, plus `sc`, `plain` and `links` for scene numbers (`sc` writes each number as a marker, `links` turns markers into scene links, `plain` into text). It has no DOM and no page state, so you can test it alone.

The page names the chat uses are listed at the top of `video-chat.js`. If you rename one of them in the page, update it there too.

## Not part of this chat

- The version history chat (`vvChat` in `src/versions.js`): "rename … to …", "show …", "back to current", "show versions"; "restore …" answers that older versions are view only. It is off unless the version history UI is on (`docs/VERSIONS.md`).
- Music changes (`changeMusic` in `src/scene-edits.js`).
- Messages sent while the project brief is open, before the preview: noted, nothing changes (`pSendMsg`).

## On phones (≤640px)

The chat is a bottom sheet over the workspace (Figma: "Phone – chat sheet", option B). Collapsed, it shows only the newest message and the composer, so the buttons in that message (Generate preview, Confirm, Cancel) stay reachable. The grip opens the whole conversation over a scrim (tap or swipe up; tap the scrim, swipe down or press Escape to close). The workspace gets bottom padding equal to the collapsed sheet (`--sheet-h`). Between 641 and 900px the chat stays above the workspace, and the page scrolls so the newest message sits just above the sticky composer.

## For production

The reading and the conflict checks here are keyword rules, a stand-in for the real thing. In the app, the same steps (read, say back, flag conflicts, confirm) should use the app's own AI call and data. The presenter's current look, for example, should come from the storyboard, not from `v.demo`. Keep the four steps and the rules in the table above. Replace how the request is read.
