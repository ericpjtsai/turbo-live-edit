# How Turbo decides

Every rule here lives in `src/app.js`. Search for the name in **bold** to find the code. All of it is plain rules over the prompt text and the user's answers. Claude only writes the story suggestions (see [AI.md](AI.md)).

## 1. Reading the prompt: `infer`

Runs once on the homepage prompt and fills in the answers it can find. Turbo then skips those questions.

| Answer | Rule (first match wins) |
|---|---|
| Video type | `train, tutorial, how-to, lesson, tips, compliance, safety…` → Training / how-to · `onboard, welcome` → Onboarding · `promo, promote, marketing, ad, campaign, social…` → Marketing promo · `product launch, launch our/a/the/new, new product/feature` → Product explainer · `announce, launch, update, news` → Announcement · `explain, product, feature, demo` → Product explainer |
| Audience | `new hire(s)` → New hires · `employees, staff, team, managers, reps…` → Employees · `customers, clients, users` → Customers · `prospects, leads, buyers` → Prospects · `students, learners` → Learners |
| Length | An explicit duration is kept exactly ("2-minute" → **2 min**, "90 seconds" → 1 min 30 sec). `lenBucket` maps it to a bucket only for ranking. `quick, snappy, teaser` → Under 30 sec · `short` → 30–60 sec · `in-depth, detailed` → 2–5 min |
| Goal | `funny, comedy, parody, meme…` → Entertain |
| Language | **`langInfo`**: one primary language ("in Spanish", "English with…") plus any subtitle languages ("German subtitles", "captions in French and German"). A language named only for subtitles is never taken as the primary. |
| Tone | `friendly, warm, approachable` → Warm and human · `playful, fun` → Playful and funny · `energetic, upbeat` → Energetic · `serious, formal` → Serious and authoritative · `neutral, factual` → Neutral and informative |
| Format | `tiktok, reels, shorts, vertical, 9:16` → 9:16 · `square, 1:1` → 1:1 · `youtube, lms, landscape, 16:9` → 16:9 |

## 2. Asking only what's missing: `ORDER`, `askQuestions`

The close-ended questions are asked one by one in this order: type, audience, tone, length, format, language. Goal and success measure are asked later, as one question in the story step (see 7). Any that `infer` already answered are skipped. When the user skips a question, Turbo fills it with **`suggest`**:

| Item | Default when skipped |
|---|---|
| Audience | Training/Announcement → Employees · Onboarding → New hires · Promo → Prospects · else Customers |
| Goal | Funny prompt → Entertain · Training/Onboarding → Teach a skill · Announcement → Inform · else Persuade |
| Success | From goal: Teach → change a habit · Persuade/Inspire → take action · Entertain → remember and share · else understand it |
| Tone | From goal: Teach/Inform → Neutral · Persuade → Energetic · Inspire → Warm · Entertain → Playful |
| Length | Promo → Under 30 sec · Training/Onboarding → 1–2 min · else 30–60 sec |
| Format | From the preset if one is picked, else Promo → 9:16, otherwise 16:9 |
| Narrative | "Top 5 / 3 tips…" in the prompt → Top-N list · else from the preset · Training → Step by step · Announcement → Customer story · else Problem → solution |
| Character, music | From the scene preset, else by video type |

Moving through the questions:
- Picking an option moves on straight away.
- Going **Back** shows the earlier answer selected, with a **Next** button. On the last open question it reads "Next: pick a preset".
- An answer typed with **Something else** stays on the question as its own selected card. The card has **Edit** (change the text), **Save as preset** (saves it as your own option for that item, shown with a Custom tag next time) and **Cancel** (clears the answer and brings back Skip). **Next** continues.

**Skip** never picks silently. A scene Turbo holds in reserve after a skipped preset doesn't steer other suggestions (`scenePicked`), so the narrative, character and music follow the video type. The question is marked in `S.skipped`, shows "Turbo will choose" in the tags and the brief, and nothing is pre-selected if the user goes back. Skipping the preset step applies no preset: the Scene row reads "Turbo will choose" until the user picks one.

**Subtitles** are picked under the language question and in the language edit pop-up (`subtitleRow`). They are shown as their own row in the brief.

**Editing the request** (the pencil on it) edits the text in place. Previous answers are kept. Only values the new wording states, or changes, are updated, and no questions are re-asked.

Bookkeeping in `S` (the app state):
- `S.auto[k]` marks a value Turbo filled in (a skip or a default), not one the user chose.
- `S.seen[k]` marks a question the user saw, answered or skipped. Presets never overwrite something the user has seen (see 4).

## 3. Ranking presets: `rankTemplates`

Each preset has a profile (`PROFILES`): the video types, audiences, lengths and formats it suits. Its score:

| Signal | Points |
|---|---|
| Video type is the preset's first type / another listed type / not listed | +4 / +2.5 / −1 |
| Audience listed / not | +2 / −0.5 |
| Length listed / not | +1 / −0.5 |
| Format (16:9, 9:16, 1:1) listed / not | +2 / −1.5 |
| Each answer above that Turbo filled in (`S.auto`) | counts ×0.4 |
| Narrow preset (Sales playbook, Cyber, Pitch, Repurpose) whose subject words (`DOMAIN`) aren't in the prompt | −3 |
| Prompt words in `KEYWORDS` (for example `phish` → Cyber +7, `whiteboard` → Whiteboard +5) | as listed |
| The user's own saved preset | +1 |

Ties keep the list order (−0.01 per position). The top cards are shown, and the first one is marked "Suggested".

## 4. Applying a preset: `applyTemplate`

- **Built-in preset**: each setting takes the preset's value only if it is empty, or Turbo filled it and the user never saw that question. The user's own answers always stay.
- **Saved (custom) preset**: all its settings and edited details are applied. Its edited details win over the defaults.
- Brief items still empty after that (goal, narrative, character, music) come from `suggest`.
- **`refitToPreset`**: changing the scene preset re-picks the character, music, narrative and format, but only the ones Turbo chose.

## 5. Ranking scenes: `rankPresets`

Scores the 14 scene looks: by video type (for example Training → Whiteboard +3), audience, format (9:16 → Social +3) and prompt words (`presenter` → Studio +4, `slides` → Split +3, `data` → Motion +3…). A reason taken from the user's own words replaces a generic one.

## 6. Name and topic: `makeTitle`, `topicOf`

- **`makeTitle`**: takes the first sentence and pulls the subject out of "about / on / explaining X", "video/intro/guide of/for X" or "for ProductName". Otherwise it strips "create a…" and verbs like promote / launch / introduce, and cuts at "for / to our / into / so that". "Create a video to promote F1" → **F1**.
- **`topicOf`**: keeps capitals the user typed ("Vyond turbo") and lowercases generic topics inside sentences.

## 6b. Beats, length and must-include items: `timedBeats`, `includeItems`

- **Must-include items become beats.** They are read from the prompt, notes and edited instructions (after "include / add / end with…"), and from the "Must include" story answer.
- **Known items get a name:** Quiz, End slide, Recap, Legal line, Logo, Key statistic, Link. Any other item gets its own beat titled with its first words.
- **Order:** end items (quiz, end slide…) go last, and the others sit before the final narrative beat.
- **Timing** is weighted (narrative beats 1, must-include beats 0.6) and always ends exactly at the chosen length.

## 6c. Uploaded documents: `readUpload`, `extractFacts`

- **Reading:** text files (.txt, .md, .csv, .json, .html, .srt…) are read in the browser when they're added. Other types show "Not read" on their chip. Read files show "Read · N facts", with the facts in the chip's tooltip.
- **What's extracted:** the title, owner, contact, hotline or phone, emails, links, rules (sentences with must, shall, mandatory, required, never, at least, within N…) and quiz questions (the lines ending in "?" after a "Quiz" heading).
- **Where the facts are used:**
  - The title names the video when the prompt only points at the file ("from this SOP").
  - Video type and audience stated in the file fill gaps the prompt leaves.
  - The story step uses the file as the script source and pre-fills "Must include" from its facts. Both rows are labelled with the file name.
  - Beats: Quiz (with the actual questions), Who to contact (owner, hotline, email) and Key rules.
  - The brief gets a "Facts from <file>" row, and its References tile reads "Read · N facts used".
  - Claude is told to use the facts exactly.

## 6d. Brand kit, sources and the call to action

- **Brand kit:** one value (`brandKit`, copied to `S.brandKit`) drives everything: the chip in the composer and the request panel, the brief's Branding and Palette (the kit's colours), and the brand question, which is skipped when a kit is applied. The question also offers "Use my brand kit".
- **Links:** "Add from URL" only accepts real web addresses. The link's chip says "Source". It becomes the script source and is marked "Web page · used as a source" in References, and its address is passed to Claude. (Reading the page itself needs a server-side fetch; see AI.md.)
- **Call to action:** never invented. It comes only from the prompt ("call to action: …", "ask them to …") or the goal edit pop-up. Preset wording is shown only as a placeholder example in the pop-up's empty call-to-action field. Without one, the brief says "None yet. Add one".

## 7. Open-ended story questions: `STORY_QS`, `judgeStory`, `askStory`

Five questions are asked one by one in the project chat:

1. **Goal**: "What should viewers take away, and how will you know it worked?" Each option pairs a goal with its usual success measure (for example "Persuade: they take action"), including the user's own goals. Turbo's pick is listed first and marked Suggested. The answer sets the brief's communication goal and success measure, and the tone if Turbo chose it. Typed answers become a custom goal. The question is skipped if a goal was already chosen.
2. **Script or key lines**: paste them, or let Turbo write the script.
3. **Story**: the situation, who is in it and where it happens, in one answer.
4. **Must include**: facts, numbers, names, links or legal lines. "Only use facts I give" also tells Turbo not to invent examples.
5. **Brand and references**: upload a logo, brand kit, style guide or reference images (from the question's button or the chat's upload button), say there are none, or describe the brand in words. Uploaded files appear under Branding in the project brief.

**`judgeStory`** first reads the prompt, notes and files. A question it can answer is not asked; that row in the right-hand pane is marked "From your request".
- **Script**: quoted lines, "script", "voiceover:", "scene 1", more than 60 words, or an attached doc.
- **Story**: "about a … who …", "story about…", "follows…", or a sentence where a named person does something. Characters it finds ("Marcus, a busy rep", "a coworker named Priya") and a setting ("in the office / warehouse / store…") are added to the story answer.
- **Must include**: "must include / mention…", or percentages, prices, links, Q1–Q4.
- **Brand and references**: attached images, or files named like a logo, brand kit or style guide.

Each question has a `guide` that tells Claude what kind of direction fits. For example, the script question asks for ways to handle the script, not story hooks. For the first three questions, Turbo shows three directions, from Claude or from `fallbackDirections` (templates that use the topic, audience, character and call to action). Picking one writes a fuller draft (**`expand`**). Typed answers are used as written.

### Right-hand pane while the story is shaped: `storySection`, `paintStory`

- The row for the current question is highlighted and scrolled to the middle of the pane. It reads "Answering in the chat".
- When a direction is picked, Turbo writes a fuller draft into a card in the chat. The right-hand row only says "Writing a draft in the chat…", then "Draft ready in the chat".
- The card offers **Looks good**, **Edit** and **Try another version**. Editing the text (or clicking Edit) switches the buttons to **Save** and **Cancel**.
- Anything typed in the chat is feedback for **`revise`**. Typing "regenerate", "try again" or "another version" asks for a new draft, like the button does (**`another`**: Claude rewrites with a fresh angle; without AI, the next template direction).
- Older draft cards are frozen once a newer one appears.
- Above the chat box, a line says what the next message will answer ("question 3 of 5: Story", or feedback on a draft). The box is disabled while Turbo is writing, so text can't land on the wrong question.
- Answered rows have a pencil for editing in place, in this step and in the project brief. While a row is being edited, the chat is locked, with a banner and a Cancel link. The row being answered in the chat can't be edited with the pencil. So the same item is never changed in two places at once. A saved edit leaves a note in the chat and is marked "Edited by you".

### Project brief (the final result)

Sections, in order:
1. **Story**: the story answers, each editable with its pencil. The goal answer isn't repeated here, because the Video brief shows it.
2. **Content requirements**: references, branding, palette, and the user's notes if any.
3. **Video brief**: the same table and rows as the homepage card before "Shape my story" (`briefRowsHTML`), with the same edit pop-ups. It covers the goal and call to action, audience, scene and the timed narrative beats, so there is no separate overview or narrative-flow section. Source files and notes are left out here, because Content requirements already lists them.

**Confirm** locks the brief (read-only) and moves on to the storyboard.

## 7b. Live storyboard, editing and final video (`beginPreview`, `applyTo`, `regen`, `generateVideo`)

**Live storyboard.** After Confirm, each timed beat (`timedBeats`) becomes one scene with the beat's length. Claude (`scenes` task) writes each scene's script, on-screen text and image prompt; without Claude the beat text is used. The **Storyboard** tab fills in scene by scene, and each scene goes through four stages: structure ready → audio preview → layout preview → static preview. The summary above the player counts "N/15 previews ready". **Generate video** turns on when every scene has its preview. The prototype simulates the timing (about 20 seconds for the sample).

**What a preview still lacks.** Thumbnails show only the scene number (a badge) and length. Until the final video is generated, hovering a thumbnail says what is missing, depending on the scene's kind: "Animation & lip-sync not generated" (presenter and graphics), "Animation not generated" (graphics) or "Video footage not generated" (footage).

**Player.** One clock runs across all scenes, with one progress segment per scene. It has play/pause, a time readout, audio mute and volume, full screen and a ⋯ menu. For videos made in the full flow, a music button sets the background music's volume, or mutes it, for the whole video. The sample video plays its own soundtrack instead. The summary and player scroll with the page, and their background runs the full width of the panel. The Scenes row ("Scene 03 of 15", ‹ ›, thumbnails) pins to the top once it reaches it, with the Script heading pinned under it.

**Script.** Under the player, the script lists every scene with its start time. Clicking a line jumps to that scene, and during playback the current line is highlighted and kept in view. Scrolling the script yourself stops it following playback until you pick a scene again. **Edit scene** appears on hover.

**Editing.** Every change re-renders only the scenes it touches, so the rest of the video stays playable.
| Way | What happens |
|---|---|
| **Edit scene** on a script line | Pins that scene to the composer as a chip. Several scenes can be pinned; × removes one. The next message changes the pinned scenes. |
| Scene number in a message | "scene 3", "scenes 2 and 4", "scenes 2 to 4", "all scenes" (`scenesIn`). |
| No scene named | Turbo asks "Which scene should I change?" with one button per scene and "All scenes". |
| Music in a message | Picks a track (calm, energetic, upbeat, or no music). No scene is re-rendered. |

One scene changes right away. For several scenes, Turbo first lists them and asks to confirm (Confirm changes / Cancel). If the request may affect scenes you didn't pick (a character swap in the sample), it also offers **Selected scenes only**. Each update has Undo: one per scene, or one for a group.

**What an edit changes.** Claude (`editScene` task) gets the scene, the other scenes for context and the request. It returns the new script, on-screen text and image prompt, plus `looks`: picture adjustments from a fixed list (darker, brighter, warmer, cooler, red, mono, vivid, muted, closer, wider, flip). Without Claude, a keyword pass handles the common requests: quoted or "to …" text for the script or on-screen text, "shorten", and the same look words. Anything else is added to the image prompt as "Change: …". The prototype can't draw new pictures, so it shows each look as a filter, colour wash or framing change on the scene's picture.

**Final video.** Generate video runs three simulated steps (avatar lip-sync, remaining scenes, final render). After that, the summary says **Video** and offers **Download**. For the sample, Download gives the source MP4.

**⋯ menu.** **Export storyboard** downloads every scene's script, heading and image prompt as `storyboard.txt`. **Export to Vyond Studio** (Beta) appears once the video is generated:
| State | Export to Vyond Studio |
|---|---|
| 1. Latest video | On. For the sample video it is simulated and says so. |
| 1-1. Another export is running | Greyed out. Hover: "Currently exporting video, try again later" (videos made in the full flow; the export takes about 8 seconds). |
| 1-2. Video made before Export was released | Greyed out. Hover: "Generate this video again to enable export". Clicking it offers **Generate again** in the chat; "generate the video again" in the chat does the same. Once the video is generated again, Export turns on. |

To show state 1-2, open the sidebar and pick **ABC Company · Final reference** under Recent (or open `#older-video`).

**Sample video.** The page opens on the ABC Company payroll and total rewards explainer (15 scenes, 2:15) as a live storyboard, so the whole flow can be shown without the questions. Its picture and sound come from the source video, `scenes/abc-payroll.mp4`, with one frame per scene (`scenes/abc01.jpg` – `abc15.jpg`). The new-video button reopens a fresh copy. `#start` shows the original start page and the full flow; there, the link under the composer (or `#live-edit`) opens the sample video.

**Not shown in the current layout.** The scene card's script editor (select words to rewrite, shorten, emphasize or add a pause; rewrite chips with a Suggested preview; voice, speed and Listen) and its `rewriteScript` task are still in the code (`scriptField`, `suggestRewrite`), but the script is now shown as a read-only transcript, so nothing opens them.

## 8. Saved choices (browser storage)

| Key | What |
|---|---|
| `turbo.customOptions` | The user's own options per item (`{ type: [{name, desc, instruction, cta?, beats?}] … }`): create, rename, edit, update, save as new, delete |
| `turbo.customPresets` | Saved presets (settings + edited details) |

Deleting an option the brief is using switches the brief to Turbo's suggestion right away.
