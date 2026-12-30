# Turbo style rules

Every colour, type size, spacing step, radius and shadow in the prototype follows these rules. The tokens live in one place: the `:root` block at the top of `styles/base.css`. New CSS uses the tokens and the scales below, never a one-off value.

## Where the tokens come from

The tokens follow Iris's Turbo / Nemo Figma library (the Web Design Library). This file says where each one comes from, so you can link it back to the design system.

**Naming rule.** A token `--color-<group>-<name>` is the library variable `color/<group>-<name>`, for example `--color-text-subtle` is `color/text-subtle`. Figma's Dev Mode code writes the same variables as `var(--color-text-subtle, #53656F)`, so the CSS names match. Spacing works the same way: `--spacing-gap-group-sm` is `spacing/gap-group-sm`.

**Sources** in the tables below:

- **Figma code**: the variable appears, with its value, in Figma Dev Mode HTML pasted into the design sessions (4–23 December 2026). The date says which paste.
- **A commit hash**: the commit that brought the variable in names it and the Figma component it came from (`git show <hash>`).

The repo has no Figma file link. Components are named as in Figma, with the node ID where one is on record (see [Components](#components)).

## Colour

### Library variables

| Token | Value | Library variable | Source | Used for |
|---|---|---|---|---|
| `--color-text-heading` | #2B363B | color/text-heading | Figma code | Titles, the main text in cards and the chat |
| `--color-text-body` | #3D4A52 | color/text-body | Figma code | Body text, labels, values |
| `--color-text-subtle` | #53656F | color/text-subtle | Figma code | Secondary text: meta, hints, times |
| `--color-text-link` | #41669F | color/text-link | Figma code | Scene links in the chat |
| `--color-text-inverse` | #FFFFFF | color/text-inverse | Figma code; f471011 | Text on dark fills: scene number badges, tooltips, the toast |
| `--color-text-warning` | #B25F00 | color/text-warning | 91b6748 | The bullets of a conflict in the plan |
| `--color-text-primary` | #CB4D16 | color/text-primary | Figma code (18 Dec, script card); 91b6748 | The selected scene's time, the Edited tag |
| `--color-icon-default` | #53656F | color/icon-default | Figma code | Icons and icon buttons |
| `--color-icon-emphasize` | #3D4A52 | color/icon-emphasize | Figma code | Icons that need more weight; the selected segment of the view switch |
| `--color-icon-secondary` | #41669F | color/icon-secondary | Figma code | The snackbar's info icon |
| `--color-icon-inverse` | #FFFFFF | color/icon-inverse | Figma code | Icons on dark fills: the player's controls |
| `--color-icon-primary` | #CB4D16 | color/icon-primary | Figma code (10 Dec, the dot on a selected tab) | Spinners, the logo mark |
| `--color-border-subtle` | #DDE1E3 | color/border-subtle | Figma code | Card, input and button borders, dividers |
| `--color-border-default` | #BCC3C8 | color/border-default | 7d77c3a | The text area and chips; the hover and focus border of chips, inputs and the composer |
| `--color-border-primary` | #CB4D16 | color/border-primary | Figma code | Focus rings, the selected tab's underline, the selected thumbnail, the text area on mouse focus |
| `--color-border-primary-subtle` | #EAB8A2 | color/border-primary-subtle | f471011 | The thumbnail being edited, spinner tracks |
| `--color-border-focused` | #0000FF | color/border-focused | 7d77c3a | The text area's ring when it is reached with Tab |
| `--color-background-surface` | #FFFFFF | color/background-surface | Figma code | The page, cards, popovers, inputs |
| `--color-background-surface-subtle` | #EEF0F1 | color/background-surface-subtle | Figma code | The selected script row, hover, chips, tracks, placeholders |
| `--color-background-surface-tertiary` | #EBF0F6 | color/background-surface-tertiary | Figma code (7 Dec, info tag) | Result thumbnails in the chat |
| `--color-background-secondary-surface` | #D8E0ED | color/background-secondary-surface | Figma code (23 Dec, snackbar) | The "Viewing …" snackbar (version history UI) |
| `--color-background-primary` | #CB4D16 | color/background-primary | Figma code (9 Dec, Primary button; 18 Dec, script card) | Primary buttons, the selected script row's 2px bar, the stop square, progress fills |
| `--color-background-layer` | #FFFFFF | color/background-layer | Figma code | Cards above the surface: the brief and storyboard cards |
| `--color-background-layer-inverse-hover` | #3D4A52 | color/background-layer-inverse-hover | Figma code (7 Dec, credit bar) | Hover on the dark send button; the bullets of the brief's narrative flow |
| `--color-background-overlay` | rgba(43,54,59,.5) | color/background-overlay | Figma code (4 Dec) | Scrims behind dialogs. Not used on this page |

The library also has these, seen in Figma code but not used on this page: `color/background-positive-subtle` #CFE2D2 and `color/border-positive-subtle` #A0C5A6 (a positive snackbar, 23 Dec; the page uses the secondary style instead).

### Values from Figma components

These have no library variable on record. Their values come from a Figma component or palette.

| Token | Value | Figma source | Used for |
|---|---|---|---|
| `--color-decor-pink` | #DF5F7E | "use case chip", decor colours | The use-case icon tile in the brief |
| `--color-border-media` | rgba(0,0,0,.04) | "scene thumbnail" component, idle ring (f471011) | The 1px line around thumbnails |
| `--color-border-prompt` | #93A3BA | Turbo Phase 1 scope › Prompt box, Autopilot off (c24049e) | Not used on this page |
| `--crown-a` / `--crown-b` | #FFBC48 / #DF5F27 | The credit coin in the credit balance menu (Figma code, 7 Dec) | The credit coin; the sparkle on the loading cover |
| `--aurora-base` | #FFFFFF | Mist Aurora player loader, Turbo Phase 1 Figma (c24049e) | The layer behind the player while the preview is prepared |
| `--aurora-glow-1` / `-2` / `-3` | #F5DBD0 / #D8E0ED / #EEF0F1 | The same loader: Flame 90, Galaxy Blue 90, Slate 95 | Its three glows |
| `--aurora-opacity`, `--aurora-duration` | 0.65, 4s | The same loader | Its glow strength and drift |

### Prototype extensions

States the library exports don't name yet. Check each against the library before shipping, and swap in the library variable if one exists.

| Token | Value | Used for |
|---|---|---|
| `--color-text-disabled` | #8A979E | Disabled text and icons; the quote marks around script lines |
| `--color-text-link-hover` | #2F4E7E | Link hover |
| `--color-border-focused-inverse` | #FFFFFF | Focus ring on dark fills (the player's controls) |
| `--color-background-surface-hover` | #F7F8F9 | Hover on rows, list items and ghost buttons |
| `--color-background-inverse` | #2B363B | Tooltips, the toast, the send button. Its hover is the library's `color/background-layer-inverse-hover`; the library name for the base colour isn't on record |
| `--color-brand-hover` | #B44212 | Hover on primary buttons; the music button while it plays |
| `--color-brand-text` | #8A3410 | Text on brand tints: the noscript banner |
| `--color-brand-tint` | #FFF4EC | The no-script banner |
| `--color-brand-tint-strong` | #FFEDE3 | The stop button behind its square |

### Video player

The player follows video conventions instead of the library, on purpose:

| Token | Value | Used for |
|---|---|---|
| `--player-letterbox` | #000000 | Behind the video in full screen |
| `--player-scrim` | rgba(0,0,0,.75) | The bottom of the controls' gradient over the video |
| `--player-glass` | rgba(20,28,33,.6) | The note pill over the video, with a 6px backdrop blur |
| `--player-glass-line` | rgba(255,255,255,.16) | The note pill's 1px outline |

The controls themselves use `--color-icon-inverse`, at 35–90% with `color-mix()` for the timeline and volume tracks.

### Colours outside the tokens

- the stand-in scene art in `scenes/`, and the look tints over it (`TINT` in `src/video.js`);
- the brand-kit palette swatches in the brief (`src/main.js`), which are user content;
- the avatar gradient in `styles/base.css`, a stand-in for the user's profile picture.

A tint of a token is written with `color-mix(in srgb, var(--token) N%, transparent)`, never as a new colour.

### Open questions for design

1. **Focus rings.** The library Text area uses `color/border-focused` (#0000FF) when it is reached with Tab (7d77c3a). Every other control on the page uses a 2px `color/border-primary` ring. Confirm which the library wants for buttons.
2. **Hover and tint colours.** The prototype extensions above (primary hover, brand tints, surface hover, link hover, disabled text) have no library variable on record.

## Type

Sailec, with Figtree as the stand-in when Sailec isn't installed. Weights: **400** regular, **500** medium, **700** bold. There is no 600.

| Size / line height | Turbo style | Use |
|---|---|---|
| 11 / 16 | Caption | Badges, pills, the credit pill, scene numbers on thumbnails and in the storyboard view, the storyboard's durations |
| 11 / 17.6 | Caption, paragraph | Multi-line captions; the credit pill and reset date |
| 12 / 16 | Label small (often 500) | Labels, meta, chips, hints |
| 12 / 19.2 | Paragraph small | Multi-line small text |
| 14 / 20 | Body, label (400 / 500) | Default UI text: buttons, inputs, menu items, chat |
| 14 / 22.4 | Paragraph | Multi-line reading text: the script, briefs, links in the chat |
| 16 / 24 | Heading small (500) | Popover and card titles |
| 20 / 28 | Heading | Question titles, the modal title on phones |
| 24 / 32 | Heading large | Modal titles |
| 32 / 42 | Display | The start-page headline |

Single-line UI uses the tight pairs (11/16, 12/16, 14/20); text that wraps over several lines uses the 1.6 pairs (11/17.6, 12/19.2, 14/22.4).

Every pair is a token in `:root`: `font-size: var(--font-size-body); line-height: var(--line-height-body);`. Use the tokens, not px, so the phone sizes below apply. The names are `caption`, `caption-para`, `label-sm`, `para-sm`, `body`, `para`, `heading-sm`, `heading`, `heading-lg` and `display`, plus:

- `input` (text fields) and `message` (chat messages), which look like Body on desktop but grow on phones;
- `badge` (11/16), the scene number badge, the same size everywhere;
- `body-s` (14/22.4), the library's Body S for chat replies and card lines.

The chat doesn't remap `badge` and `body-s` (see "Chat panel type").

The heading and display tokens are part of the scale but not used on this page. Fixed-size boxes stay in px: the stand-in scene art and the "+" on the new-option tile.

### Figma text styles

Iris's components name the library's text styles. They map to the tokens like this:

| Figma text style | Size / line height | Token | Where | Source |
|---|---|---|---|---|
| Label S | 11/16 | `caption`, `badge` | Scene number badges, the agent activity row | the `.sc-no` comment in `styles/base.css`, 4230d73 |
| Label (small), 24px component | 11/17.6 | `caption-para` | Brief labels | fcc49e3 |
| Label M | 12/19.2 | `para-sm` | Script row number and time, the loading cover, the Edit scene chip | the script rows' comment in `styles/app.css`, ed2f92b, dc5b0d4 |
| Title XS | 14/20, 500 | `body` + 500 | Plan and ask card titles | 824fd5e |
| Body S | 14/22.4 | `body-s` | Turbo's replies, chat bubbles, the lines of plan and ask cards | 824fd5e |

### Chat panel type
On desktop the chat panel uses two sizes only: Body (14/20) for messages, the input and links, and Label small (12/16) for everything smaller (progress rows, small buttons, the "AI can make mistakes" note). `chat/chat.css` does this by pointing the panel's type tokens at those two, so new chat UI that uses a token follows automatically. The exceptions are `body-s` and `badge`, which keep the library sizes. Don't set a px size in the chat. Phones keep the mobile scale below.

### Mobile type

On phones the tokens switch to the iPhone text styles at the default text size, the scale native phone apps such as the Claude app start from (Claude doesn't publish its own sizes). That means reading text and chat messages at 16/24, controls at 15/20, labels at 13/18 and captions at 12/16. "Phone" means a window up to 640px wide, or a touch screen up to 900px (phones in landscape, tablets in the stacked layout). The switch is one media query after `:root`; no component sets its own phone size.

| Token | Desktop | Phone | iPhone text style |
|---|---|---|---|
| `caption` | 11 / 16 | 12 / 16 | Caption 1 |
| `caption-para` | 11 / 17.6 | 12 / 18 | Caption 1, multi-line |
| `label-sm` | 12 / 16 | 13 / 18 | Footnote |
| `para-sm` | 12 / 19.2 | 13 / 20 | Footnote, multi-line |
| `body` | 14 / 20 | 15 / 20 | Subheadline: buttons, tabs, menu items |
| `para` | 14 / 22.4 | 16 / 24 | Reading text: the script, briefs, links in the chat |
| `message` | 14 / 20 | 16 / 24 | Reading text: chat messages |
| `body-s` | 14 / 22.4 | 16 / 24 | Reading text: Turbo's replies |
| `input` | 14 / 20 | 16 / 24 | Text fields: 16px, so iOS doesn't zoom in when one gets focus |
| `heading-sm` | 16 / 24 | 17 / 24 | Headline: card and popover titles |
| `heading` | 20 / 28 | 20 / 28 | Title 3: question titles |
| `heading-lg` | 24 / 32 | 22 / 28 | Title 2: modal titles |
| `display` | 32 / 42 | 28 / 34 | Title 1: the start headline |

`badge` stays 11/16 on phones. Weights stay 400 / 500 / 700. To keep the larger text fitting on a phone:

- footer buttons don't wrap their labels; on screens narrower than 390px the last button moves to a second row;
- long suggestion chips wrap inside the chip.

`npm test` runs the main flow at 390px as well as on desktop.

## Spacing

Padding, margin and gap use **2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48**. 2, 6 and 10 are for small insets inside components, as in the Turbo designs. 1px and 0.5px appear only as optical nudges, for example to centre an icon on a text line. Larger one-off values are allowed only to keep room for controls placed over a box: for example 60px on a queued edit for its buttons. The stand-in scene art is exempt.

Where Iris's Figma names a spacing variable, the CSS uses it as a token:

| Token | Value | Library variable | Used for |
|---|---|---|---|
| `--spacing-padding-component-xs` | 4px | spacing/padding-component-xs | View switch segments (top and bottom); the gap between a card title and its lines |
| `--spacing-padding-component-sm` | 8px | spacing/padding-component-sm | View switch segments (left and right) |
| `--spacing-gap-group-sm` | 8px | spacing/gap-group-sm | Between Download and Export |
| `--spacing-gap-group-md` | 16px | spacing/gap-group-md | Between messages in one chat turn, and between a card's parts |
| `--spacing-gap-section-md` | 24px | spacing/gap-section-md | Between a user turn and an agent turn in the chat |

Sources: 17ea73e (the view switch, Download and Export) and 824fd5e / ed2f92b (the chat stream, 231:8173). Other spacing stays in px on the scale: Figma's code writes spacing as px, so the variable behind each step isn't on record. Don't guess one.

## Radius

**4** (icon buttons, badges, small chips), **8** (buttons, inputs, menus, popovers, thumbnails), **12** (cards, large inputs, chat bubbles), **16** (large cards), **full** (pills; `var(--radius-full)`). 50% is kept for circles and ellipses.

A radius inside a bordered box is the outer radius minus the border, for example 11px inside a 12px card or 15px inside a 16px card. That is the only reason for an odd value. The 10px stop square in the composer has 2px corners.

## Shadow

| Token | Value | Source | Use |
|---|---|---|---|
| `--shadow-4` | 0 2px 4px rgba(0,0,0,.12), 0 0 4px rgba(0,0,0,.08) | Nemo Shadow 4 (1049d08); Figma code | Cards on the page surface, the composer, the selected view-switch segment, menus |
| `--shadow-popover` | 0 6px 12px rgba(0,0,0,.12), 0 0 12px rgba(0,0,0,.08) | Figma code (7 Dec, the credit balance menu) | Menus and popovers: the profile menu |
| `--shadow-edits` | 0 2px 10px rgba(0,0,0,.06) | Prototype extension | The edits card over the chat input |
| `--shadow-prompt-on` | 0 0 24px rgba(242,140,82,.28) | Turbo Phase 1 scope › Prompt box, Autopilot on (c24049e) | Not used on this page |

Borders drawn as `box-shadow: inset 0 0 0 1px …` use the border tokens, not these.

## Motion

Easing `cubic-bezier(.65,0,.35,1)` for every transition that moves or resizes something. Durations: 0.45s for panels sliding in, 0.2–0.35s for popovers and small state changes, and 0.12s for tooltips.

## Components

Iris's Figma components and where each one lives in the code. Each block in the CSS starts with a comment that names its component.

| Figma component | In the prototype | Code | Tokens |
|---|---|---|---|
| Chat stream ("Turbo-live-player", node 231:8173) | Messages, cards and turns in the chat | `chat/chat.css`, "Chat text and spacing from Iris's Figma chat stream" | text-heading, text-body, text-link; body-s; gap-group-md, gap-section-md |
| Agent activity (node 241:8447) | The work row: spinner, "Title • 12s", chevron | `chat/chat.css`, "Agent activity row"; `chat/chat-stream.js`, `workRow` | Label S, text-subtle |
| Chat composer (state=generating) | The input; "Generating…" with a stop square | `chat/chat.css`, "Composer from the Figma chat composer" | background-primary (stop square), brand-tint-strong |
| User message (chat stream) | The grey bubble, 12px corners, at most 240px | `chat/chat.css`, "User messages from the Figma chat stream" | surface-subtle, text-body, body-s |
| Text area (library) | The scene edit box, with the scene as a chip inside | `chat/chat.css`, `#pEditBox.drafting`; 7d77c3a | border-default, border-primary (mouse focus), border-focused (Tab) |
| Script component (Iris, 23 Dec) | Script rows: number badge, time, status, the selected row | `styles/app.css`, "Script rows from the Figma script component" | surface-subtle, background-primary bar, text-primary, Label M |
| Scene number | The dark number badge on thumbnails, script rows and the storyboard | `styles/base.css`, `.sc-no`; `styles/app.css`, `.vt-num` | text-heading at 72%, text-inverse, Label S |
| Scene thumbnail | The thumbnail rings | `styles/app.css`, "Thumbnail rings" | border-media, border-primary, border-primary-subtle |
| Action chip, leading icon (Nemo) | Edit scene on the player | `styles/app.css`, `#vp .vp-editbtn`; dc5b0d4 | surface, border-subtle, border-default (hover), Label M |
| Icon button, circle, small (Nemo) | The edit button on a script row | `styles/app.css`, `.v10-editic`; 97d1f89 | surface, border-subtle, icon-default |
| View switch (vv-seg) | Storyboard / video switch next to the tabs | `styles/app.css`, "View switch"; 17ea73e | padding-component-xs/-sm, icon-default, icon-emphasize, shadow-4 |
| Button, Primary, Medium (Web Design Library) | Generate video | `styles/app.css`, `.vs-hgen`; 9d6fcff | background-primary; 30% when disabled |
| Icon button, Medium | Download and Export | `src/versions.js` (`vsExpHTML`), `styles/app.css`, `.vs-exp`; 9d6fcff | icon-default, gap-group-sm |
| Loading cover (node 232:8019) | The Mist Aurora layer and its message | `styles/app.css`, "Loading cover"; `styles/base.css`, `--aurora-*` | aurora tokens, crown gradient, Label M |
| Label (small), 24px | Labels in the project brief | `styles/app.css`, "brief: labels are the library Label (small)" | caption-para, text-heading |
| Use case chip | The objective chip in the brief | `styles/app.css`, `#paneBrief .bf-ic` | decor-pink |
| Sidebar navigation (Turbo Phase 1 scope) | The left sidebar and profile menu | `styles/app.css`, "Sidebar, matching Figma" | shadow-popover, crown |
| Snackbar, secondary info (23 Dec) | The "Viewing …" snackbar (version history UI, hidden by default) | `styles/app.css`, `.vv-snack` | background-secondary-surface, icon-secondary |
| Icon Library | Player, chat and toolbar icons | `src/versions.js`, `chat/chat-stream.js` (comments name some of them); 173a88f | currentColor |
