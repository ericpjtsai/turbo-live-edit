# Characters and music tab (Versions 2 and 3)

The side panel's second tab lists the video's characters, then (below a line) the background music.
The code is in `tools/fork_v2.py`, between `// CHARACTERS:START` and `// CHARACTERS:END` in the generated pages.

## Filling the characters

Set one of these before the page renders the tab:

- `window.TURBO_CHARACTERS` — for every video on the page
- `v.characters` — for one video (`v` is the video state, `S.video`)

Each entry maps to a character in the storyboard's `## Characters` list:

| Field | Storyboard field | Shown as |
| --- | --- | --- |
| `id` | Character ID (`character_1`) | `data-character-id` on the picture slot |
| `name` | Name | Card title |
| `role` | Role | Line under the name |
| `voice` | TTS Voice | "Voice: …" after the role |
| `figure` | — (generated) | Picture slot |

```js
window.TURBO_CHARACTERS = [
  { id: 'character_1', name: 'Marcus', role: 'Narrator', voice: 'Alnilam', figure: 'figures/marcus.png' },
];
```

## The picture slot

`<span class="cm-pic" data-slot="character-figure" data-character-id="…">` holds the character's **figure with the background removed** (transparent PNG or WebP, portrait, the whole upper body or more). The card scales it to 150% of the slot width and anchors it near the top, so the head and shoulders show on a light grey tile. Without a `figure`, the slot shows a placeholder silhouette.

Without any data, the tab falls back to: the sample video's "Presenter", the avatars picked in the brief, or an off-screen narrator.

The play button reads a short line in the character's voice (browser speech for now).
