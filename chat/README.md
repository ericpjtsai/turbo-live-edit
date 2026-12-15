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
2. **Say it back.** It posts a plan in the chat with one row per request: the scenes, the user's own words, and what Turbo read from them (for example "Presenter: a woman · Picture: darker"). If a request has nothing Turbo can name, the row says "I'll apply this as written". Requests with the same words share one row, so a whole-video change shows as "All scenes", not as 15 rows.
3. **Ask one question at a time.** Each conflict, and for a whole-video change with scenes selected the question "Where should this apply?", is asked on its own with its choices and a "1 of 3" counter. The scenes it concerns are highlighted in the plan in the warning colour. Once a question has an answer, it shrinks to one line ("The presenter is asked to be two different people: A man in all of them") and the next question shows. Confirm doesn't appear until every question has an answer.

   | Conflict | Example | Choices |
   |---|---|---|
   | The presenter as two different people | Scene 1: a man, scene 4: a woman | A man in all of them · A woman in all of them · Keep as asked |
   | The presenter changed in some scenes only | A woman in scene 1; the presenter is also in scenes 4, 7, 10, 15 | Change all of them · Only the scenes I named |
   | Two different voices | Scene 1: female voice, scene 2: male voice | One voice everywhere · Keep as asked |
   | Voice doesn't match the presenter | Scene 1: a man with a female voice | Use a male voice · Keep as asked |
   | Opposite picture changes | Scene 2 darker and brighter | Darker · Brighter |
   | Two new texts for one field | Scene 2 title "Pay rules" and "Your pay" | Either text |
   | Shorter and longer | Scene 3 shorter and longer | Shorter · Longer |

   A note that needs no answer shows as a grey line, not a question. For example: "The presenter is already a man in this video".
4. **One final question: "Is this right?"** It comes with **Confirm**, **Change** and **Cancel**. Change and Cancel are there from the first question on.
   - **Confirm** applies the answers and runs one regeneration per scene. When several scenes change, it offers **Undo these changes**.
   - **Change** puts the typed message back in the box, or puts the queued edits back in the list.
   - **Cancel** changes nothing.

How the choices are applied:
- Picking a gender rewrites the gender words in the requests ("woman" → "man"), so nothing else in them is lost.
- Picking one of two opposite looks removes the other look's word.
- Picking one of two texts drops the request with the other text.

## Where it plugs in

The page calls two functions. These are the only hooks, all in `tools/fork_v2.py`:

| Hook | What calls it |
|---|---|
| `applyTo(list, text)` | A typed scene edit, and a scene picked after "Which scene should I change?". It calls `chatConfirm(chatItems(list, text), { from: 'typed', text })`. |
| `confirmGlobal(text, kind, list)` | A whole-video change (colours, fonts, the character…). It lists every scene the change reaches, with "only the selected scenes" as a choice. |
| `pendingSend()` | Sending the queued edits. Presenter edits stay on their scenes, so the plan can ask about the others. Other whole-video edits reach every scene they touch. |

`chatConfirm(items, opts)`:
- `items`: `[{ i, text }]`, the scene index and the request.
- `opts`: `{ from: 'typed' | 'queued', text, queued, kind, only }`.

The pure part is `TurboChat`, with `read`, `say`, `conflicts` and `resolve`. It has no DOM and no page state, so you can test it alone.

The page names the chat uses are listed at the top of `video-chat.js`. If you rename one of them in the page, update it there too.

## Not part of this chat

- The version history chat: "show version 1", "restore version 2" (`vvChat` in `tools/fork_v2.py`).
- Music changes (`changeMusic`).
- The brief chat before the storyboard (`pSendMsg` in `index.html`).

## For production

The reading and the conflict checks here are keyword rules, a stand-in for the real thing. In the app, the same steps (read, say back, flag conflicts, confirm) should use the app's own AI call and data. The presenter's current look, for example, should come from the storyboard, not from `v.demo`. Keep the four steps and the rules in the table above. Replace how the request is read.
