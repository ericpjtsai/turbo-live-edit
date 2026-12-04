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

## 7b. Storyboard, video and live editing (`startStoryboard`, `generateVideo`, `regen`)

**Storyboard.** Each timed beat (`timedBeats`) becomes one scene with the beat's length. Claude (`scenes` task) writes each scene's script, on-screen text and image prompt; without Claude the beat text is used. A **Video** tab opens with the scenes as dashed placeholders. Chat edits change the text right away, because nothing is rendered yet.

**Generation.** "Generate video" (in the chat or on the player) renders every scene. Scenes appear one by one as they finish, and the player turns on when all are ready. In the prototype, rendering is simulated (`FIRST_MS`, `GEN_MS`). The pictures are the ranked preset clips (one per scene), or, in the sample video, the five illustrations from the design.

**Player.** One clock runs across all scenes, with one progress segment per scene; a segment click seeks to that scene. The scene under the playhead is shown, selected and narrated with the browser's speech voice, with on-screen text and captions over the picture. It has play/pause, a time readout, captions (CC), speed (1×, 1.5×, 2×), narration mute and volume, full screen, and a ⋯ menu. Keys: Space or K plays and pauses, and ← and → move between scenes.

**One scene at a time.** Every change re-renders only the scene it touches, so the rest of the video stays playable. While a scene renders, its thumbnail and picture fade and show "Generating". Each render adds a **version**: the card lists v1, v2… and any version can be shown again. The chat message for each update has **Undo**.

How a change reaches a scene:
| Way | What happens |
|---|---|
| **Edit scene** on the card | Pins "Editing · Scene NN" to the composer, with quick actions (Shorten the script, Make it darker, Closer shot, New take). The next message changes only that scene. × or Esc unpins it. |
| Scene number in a message | "scene 3", "scenes 2 and 4", "scenes 2 to 4", "all scenes" (`scenesIn`). Several scenes render in parallel. |
| No scene named | Turbo asks "Which scene should I change?" with one button per scene and "All scenes". |
| Pencil on Script or On-screen text | Inline edit. Saving marks the scene **Edited**, and its Generate button applies the edit as a new version (or Discard). |
| **Generate** on the card | A new take of the scene, with the same text and different framing. |
| Music in a message | Picks a track (calm, energetic, upbeat, or no music). No scene is re-rendered. |

**What an edit changes.** Claude (`editScene` task) gets the scene, the other scenes for context and the request. It returns the new script, on-screen text and image prompt, plus `looks`: picture adjustments from a fixed list (darker, brighter, warmer, cooler, red, mono, vivid, muted, closer, wider, flip). Without Claude, a keyword pass handles the common requests: quoted or "to …" text for the script or on-screen text, "shorten", and the same look words. Anything else is added to the image prompt as "Change: …" and the scene gets a new framing. The prototype can't draw new pictures, so it shows each look as a filter, colour wash or framing change on the scene's picture.

**Script editor.** The scene card's script is a list of word tokens, so it can be edited by selecting words:
- **Speaking time.** "5.0 sec spoken · scene 5.0 sec" is estimated from the word count (2.6 words a second at 1×), the voice's pace and the speed, plus any pauses. When the script runs longer than the scene, the time turns orange and a **Fit to N sec** chip appears.
- **Selection toolbar.** Selecting words shows Rewrite, Shorten, Emphasize and Add pause. Emphasis is stored as `*word*` and shown bold. A pause is stored as `[pause 0.5s]` and shown as a chip: a click makes it longer (0.5 → 1 → 1.5 → 2 s), and × removes it. Captions and the speaking voice skip both marks.
- **Rewrite chips.** Shorten, Expand, Friendlier, More formal and More dramatic rewrite the whole script. A rewrite never applies directly: a **Suggested** preview shows the old words struck out and the new words, with their speaking time, and offers Replace, Try again and Discard. Claude writes it (`rewriteScript` task); without Claude, built-in rules do it (drop filler words or sentences, add or remove contractions, add a closing line, add a dramatic break). Pause marks are kept whole.
- **Voice.** Voice (Narrator, Warm, Bright, Deep) and Speed (0.8× to 1.5×) are stored on the scene's version. **Listen** reads the script in that voice, pauses included, and highlights each word as it goes.
- **Edited and Undo.** On a generated video, every change marks the scene **Edited** until Generate makes it a new version. Each change can be undone one step at a time. On the storyboard, changes apply at once, with Undo.

**⋯ menu: Download and Export.** The menu has Download and Export to Vyond Studio (Beta). Both are simulated: Download shows a short progress row in the chat, and Export takes about 8 seconds.
| State | Export to Vyond Studio |
|---|---|
| 1. Latest video | On |
| 1-1. Another export is running | Greyed out. Hover: "Currently exporting video, try again later" |
| 1-2. Video made before Export was released | Greyed out. Hover: "Generate this video again to enable export". Clicking it offers **Generate again** in the chat; "generate the video again" in the chat does the same. Once the whole video is generated again, Export turns on. |

Download stays on in every state. To show state 1-2, open the sidebar and pick **Elf office, first cut** under Recent (or open `#older-video`).

**Sample video.** The page opens on a finished 24-second video built from the "Video output" design (five hand-drawn elf scenes), so the editing can be tried without going through the questions. The new-video button reopens a fresh copy. `#start` shows the original start page and the full flow; there, the link under the composer (or `#live-edit`) opens the sample video.

## 8. Saved choices (browser storage)

| Key | What |
|---|---|
| `turbo.customOptions` | The user's own options per item (`{ type: [{name, desc, instruction, cta?, beats?}] … }`): create, rename, edit, update, save as new, delete |
| `turbo.customPresets` | Saved presets (settings + edited details) |

Deleting an option the brief is using switches the brief to Turbo's suggestion right away.
