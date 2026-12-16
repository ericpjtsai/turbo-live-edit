# Video chat

This folder is the chat's logic for edits in the Video tab, kept apart from the front end on purpose.

- **Chat logic** lives in `chat/video-chat.js`, and only there. That covers how a request is read, the plan Turbo says back, conflict checks, confirming, and running the edits.
- **Front-end work** lives in `index.html` and `tools/fork_v2.py`. That covers layout, styles, buttons, the player and the storyboard.

Don't mix the two. A front-end change should not touch this folder. A chat change should not touch anything else, except the hooks listed under "Where it plugs in".

`tools/fork_v2.py` inlines `video-chat.js` into Version 2 (`script-right.html`), and so into Versions 3 and 4, which are built from it, between the `CHAT:START` and `CHAT:END` markers. Edit the file here, then run `python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py`. Never edit the chat inside the generated pages. Version 1 (`index.html`) keeps the old chat.

## What the chat does with an edit

Turbo never changes a scene straight from a message. Every edit goes through four steps:

1. **Read.** It splits the message into one request per scene: "make scene 1 darker and scene 2 brighter" is two requests. A clause that names no scene joins the clause before it. For each request it notes what is asked:
   - the presenter (a man or a woman, younger or older);
   - the voice;
   - picture changes (darker, warmer, closer…);
   - a new script or new on-screen text (quoted);
   - the length (shorter or longer).
2. **Say it back as a plan.** Turbo posts one message, in its own words (never quoting the user's message back), in three parts: **Needs your attention** (title and content), **Plan** (title and content), then the **Confirm** and **Cancel** buttons.
   - **Needs your attention** (on top, title in the warning colour, only when there is a conflict): one short bullet per conflict, for example "The presenter would switch between a man and a woman."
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
   - **Confirm** applies the plan as asked and runs one regeneration per scene. When several scenes change, it says which ("Scenes 1, 2 and 4 updated") and offers **Undo these changes**.
   - **Cancel** changes nothing and hands the request back: the typed message goes back in the box, or the queued edits go back in the list, so the user can adjust it and send again.

`TurboChat.resolve` can still apply a choice to a conflict (below), but the chat currently confirms the plan as asked.

How the choices are applied:
- Picking a gender rewrites the gender words in the requests ("woman" → "man"), so nothing else in them is lost.
- Picking one of two opposite looks removes the other look's word.
- Picking one of two texts drops the request with the other text.

## Where it plugs in

The page calls two functions. These are the only hooks, all in `tools/fork_v2.py`:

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

- The version history chat: "show version 1", "restore version 2" (`vvChat` in `tools/fork_v2.py`).
- Music changes (`changeMusic`).
- The brief chat before the storyboard (`pSendMsg` in `index.html`).

## For production

The reading and the conflict checks here are keyword rules, a stand-in for the real thing. In the app, the same steps (read, say back, flag conflicts, confirm) should use the app's own AI call and data. The presenter's current look, for example, should come from the storyboard, not from `v.demo`. Keep the four steps and the rules in the table above. Replace how the request is read.
