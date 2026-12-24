# Characters

The storyboard view (the Video / Storyboard switch at the right of the tab row) has a **Characters and audio** card: the video's characters, then the music. `renderBoard` in `src/workspace.js` draws it. The character data comes from `charsOf(v)` in `src/script-editor.js`, between `// CHARACTERS:START` and `// CHARACTERS:END`.

The project brief shows the sample's presenter and music in the same card style. Those cards are fixed markup for the sample (`openDemo` in `src/main.js`) and don't read this data.

## Filling the characters

Set one of these before the storyboard view renders:

- `window.TURBO_CHARACTERS`: for every video on the page
- `v.characters`: for one video (`v` is the video state, `S.video`)

Each entry maps to a character in the storyboard's `## Characters` list:

| Field | Storyboard field | Shown as |
| --- | --- | --- |
| `id` | Character ID (`character_1`) | `data-character-id` on the picture slot |
| `name` | Name | Card title |
| `role` | Role | Line under the name |
| `voice` | TTS Voice | Not shown on this page yet; `charsOf` passes it through |
| `figure` | (generated) | Picture slot |

```js
window.TURBO_CHARACTERS = [
  { id: 'character_1', name: 'Marcus', role: 'Narrator', voice: 'Alnilam', figure: 'figures/marcus.png' },
];
```

## The picture slot

`<span class="cm-pic" data-slot="character-figure" data-character-id="…">` holds the character's **figure with the background removed** (transparent PNG or WebP, portrait, the whole upper body or more). The card scales it to 150% of the slot width and anchors it near the top, so the head and shoulders show on a light grey tile. Without a `figure`, the slot shows a placeholder silhouette.

Without any data, the card shows the sample's "Presenter" (Narrator, on screen) with the placeholder silhouette.

The play button says a short line with the character's name and role in the browser's speech voice (`toggleVoice` in `src/core.js`), a stand-in for the real TTS voice.
