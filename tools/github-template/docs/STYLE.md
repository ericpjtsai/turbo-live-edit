# Turbo style rules

Every colour, type size, spacing step and radius in the prototype follows these rules. The tokens live in one place: the `:root` block at the top of `src/styles.css` (the first `<style>` in `index.html`). New CSS uses the tokens and the scales below, never a one-off value.

## Colour

Names and values come from the Turbo Figma library (the `--color-*` variables in its exported HTML).

| Token | Value | Use |
|---|---|---|
| `--color-text-heading` | #2B363B | Titles, the main text in cards and the chat |
| `--color-text-body` | #3D4A52 | Body text, labels, values |
| `--color-text-subtle` | #53656F | Secondary text: meta, hints, timestamps, counters |
| `--color-text-link` | #41669F | Links |
| `--color-icon-default` | #53656F | Icons and icon buttons |
| `--color-icon-emphasize` | #3D4A52 | Icons that need more weight |
| `--color-icon-secondary` | #41669F | Blue icons and markers |
| `--color-icon-inverse` | #FFFFFF | Icons on dark fills |
| `--color-border-subtle` | #DDE1E3 | Card, input and button borders, dividers |
| `--color-border-primary` | #CB4D16 | Brand borders |
| `--color-background-surface` | #FFFFFF | Cards, popovers, inputs |
| `--color-background-surface-subtle` | #EEF0F1 | Selected tabs, chips, tracks, placeholders |
| `--color-background-surface-tertiary` | #EBF0F6 | Blue-tinted info fills |
| `--color-background-layer` | #FFFFFF | Layers above the surface |
| `--color-background-layer-inverse-hover` | #3D4A52 | Dark fills (the credit bar), hover on dark buttons |
| `--color-background-overlay` | rgba(43,54,59,.5) | Scrims behind dialogs |

These tokens cover states the library exports don't name yet. They are prototype extensions; check them against the Turbo library before shipping:

| Token | Value | Use |
|---|---|---|
| `--color-text-disabled` | #8A979E | Disabled text and icons, placeholders, typing dots |
| `--color-text-link-hover` | #2F4E7E | Link hover |
| `--color-border-hover` | #B8C3C9 | Border on hover and focus-within |
| `--color-border-tertiary` | #CFDBED | Blue-tinted borders |
| `--color-background-surface-hover` | #F7F8F9 | Hover on rows, list items and ghost buttons |
| `--color-background-inverse` / `-hover` | #2B363B / #1B2326 | Tooltips, the send button, dark buttons |
| `--color-brand` / `--color-brand-hover` | #CB4D16 / #B44212 | Primary buttons, focus rings, the current item |
| `--color-brand-text` | #8A3410 | Text on brand tints |
| `--color-brand-tint` / `-tint-strong` | #FFF4EC / #FFEDE3 | Selected rows, the current item; tags, focus halos |
| `--color-brand-highlight` | #FBD9C6 | Text selection, the word being spoken |
| `--color-brand-border` / `-border-strong` | #F6CBB4 / #F3A983 | Borders on brand tints; the editing accent |
| `--color-danger`, `--color-success`, `--color-warning` (+ `-tint`, `-hover`) | | Errors, done states, warnings |

A few colours stay outside the tokens on purpose:

- the stand-in scene art and layout thumbnails;
- the video player's dark controls;
- the start-page headline gradient;
- the warm page gradients;
- the comment-mode outline;
- the brand-kit swatches, which are user content;
- the credit coin, which uses `--crown-a` / `--crown-b`.

## Type

Sailec, with Figtree as the stand-in when Sailec isn't installed. Weights: **400** regular, **500** medium, **700** bold (numbers in the credit details). There is no 600.

| Size / line height | Turbo style | Use |
|---|---|---|
| 11 / 16 | Caption | Badges, pills, the credit pill, thumbnail numbers and durations |
| 11 / 17.6 | Caption, paragraph | Multi-line captions; the credit pill and reset date |
| 12 / 16 | Label small (often 500) | Labels, meta, chips, tabs inside cards, hints |
| 12 / 19.2 | Paragraph small | Multi-line small text |
| 14 / 20 | Body, label (400 / 500) | Default UI text: buttons, inputs, menu items, chat |
| 14 / 22.4 | Paragraph | Multi-line reading text: the script, briefs, links in the chat |
| 16 / 24 | Heading small (500) | Popover and card titles |
| 20 / 28 | Heading | Question titles, the modal title on phones |
| 24 / 32 | Heading large | Modal titles |
| 32 / 42 | Display | The start-page headline |

Single-line UI uses the tight pairs (11/16, 12/16, 14/20); text that wraps over several lines uses the 1.6 pairs (11/17.6, 12/19.2, 14/22.4).

Every pair is a token in `:root`: `font-size: var(--font-size-body); line-height: var(--line-height-body);`. Use the tokens, not px, so the phone sizes below apply. The names are `caption`, `caption-para`, `label-sm`, `para-sm`, `body`, `para`, `heading-sm`, `heading`, `heading-lg` and `display`, plus two that look like Body on desktop but grow on phones: `input` (text fields) and `message` (chat messages). Fixed-size boxes stay in px: the stand-in scene art, the scene number on a thumbnail and the "+" on the new-option tile.

### Chat panel type (Versions 2, 3 and 4)
On desktop the chat panel uses two sizes only: Body (14/20) for messages, the input and links, and Label small (12/16) for everything smaller (progress rows, small buttons, the "AI can make mistakes" note). `tools/fork_v2.py` does this by pointing the panel's type tokens at those two, so new chat UI that uses a token follows automatically. Don't set a px size in the chat. Phones keep the mobile scale below.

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
| `input` | 14 / 20 | 16 / 24 | Text fields: 16px, so iOS doesn't zoom in when one gets focus |
| `heading-sm` | 16 / 24 | 17 / 24 | Headline: card and popover titles |
| `heading` | 20 / 28 | 20 / 28 | Title 3: question titles |
| `heading-lg` | 24 / 32 | 22 / 28 | Title 2: modal titles |
| `display` | 32 / 42 | 28 / 34 | Title 1: the start headline |

Weights stay 400 / 500 / 700. To keep the larger text fitting on a phone:

- footer buttons don't wrap their labels; on screens narrower than 390px the last button moves to a second row;
- long suggestion chips wrap inside the chip;
- in the original layout and Version 2, "Generate video" gets its own full-width row above the project tabs.

`tests/mobile-type.test.mjs` checks the sizes on a phone and on desktop, and checks that nothing runs off a 390px screen.

## Spacing

Padding, margin and gap use **2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48**. 2, 6 and 10 are for small insets inside components, as in the Turbo designs. 1px and 0.5px appear only as optical nudges, for example to centre an icon on a text line. Larger one-off values are allowed only to keep room for controls placed over a box: for example 56px on a script row for its edit button, or 76px on an option for its play and ⋯ buttons. The stand-in scene art is exempt.

Version 3 layout: 8px between the cards and the page edge or the left menu; `--v3-gap` (32px) between the cards and the player.

## Radius

**4** (icon buttons, badges, small chips), **8** (buttons, inputs, menus, popovers, thumbnails), **12** (cards, large inputs), **16** (Version 3 side cards), **full** (pills; 999px or 9999px).

A radius inside a bordered box is the outer radius minus the border, for example 11px inside a 12px card or 15px inside a 16px card. That is the only reason for an odd value.

## Shadow

| Token | Value | Use |
|---|---|---|
| `--shadow-turbo` | 0 0 24px rgba(184,205,220,.5) | Floating boxes: the prompt box, question cards, the composer, player panels and menus, the selection bar |
| `--shadow-4` | 0 0 4px rgba(0,0,0,.08), 0 2px 4px rgba(0,0,0,.12) | Cards that sit on the page surface (Version 3 side cards) |
| `--shadow-popover` | 0 6px 12px rgba(0,0,0,.12), 0 0 12px rgba(0,0,0,.08) | Menus and popovers from the Turbo menu design (the player's ⋯ menu, the credit details) |

## Motion

Easing `cubic-bezier(.65,0,.35,1)` for every transition that moves or resizes something. Durations: 0.45s for panels sliding in Version 3, 0.2–0.35s for popovers and small state changes, and 0.12s for tooltips.
