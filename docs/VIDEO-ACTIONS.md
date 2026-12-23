# Generate video, Download and Export

There are no versions and no Draft state. The project keeps one video, the last one generated, and every scene says whether it changed since then. Code: `src/video-actions.js`.

## The last generated video

- **Generate video** records each scene's take as it was at that moment (`madeRecord`, stored in `v.made`).
- A scene whose take differs from that record is **edited** (`vidEdited`). Before the first video, a scene is edited once an edit has been applied to it.
- The video on screen is **ready** when one has been generated, nothing is generating, and no scene is edited (`vidReady`).

## Buttons

They sit at the top of the script, in one row: orange **Generate video** on the left, the **Download** and **Export to Vyond Studio** icons on the right, and a line under the row. On Project brief and in storyboard view they're hidden.

| State | Generate video | Download, Export |
|---|---|---|
| Scenes still preparing | Off: "Drafting scenes (3 of 15 ready). You can generate the video once all scenes are ready." | Off: "Generate the video to enable download" (or export) |
| Preview ready, no video yet | On | Off, same tip |
| Generating | **Generating…**, off | Off: "The video is still generating" |
| Video generated, nothing changed | Off: "This video is generated. You can generate again after you edit a scene." | On |
| A scene edited after the video | On | On, for the last generated video |

- A press on an off icon shows its tip as a toast.
- Generate video with edits still queued in the chat asks you to send them first.
- In the prototype, Download saves the sample's source video and Export only answers in the chat (`downloadVideo`, `exportVideo` in `src/generate.js`). Connect the real render, download and export there.

## The player

- **Before the first video** the player shows still frames: `‹ 1 / 15 ›` replaces play, and a press on the picture does nothing. Scenes with a presenter carry the note "Lip-sync will be added after generating video."
- **After the first video** the player plays it. An edited scene keeps playing the last generated video, with the note **Edited** "Your changes will appear when you generate the video." The note's × folds it to an info icon; the icon opens it again.
- The script marks each edited scene **Edited** (**Updating…** while it re-renders).

## Storyboard view

The switch right of the Preview tab changes between video view and storyboard view. The storyboard has its own **Export** menu:

- **Export to Vyond Studio (Beta)**: needs a ready video. Otherwise it's off: "Generate the video first", or "The video is still generating".
- **Export storyboard**: always on. It downloads the storyboard as text.

## Chat

- "Generate video", "render video", "looks good", "proceed" or "go ahead" generate the video when it isn't ready.
- "Thanks", "great", "perfect" and similar get "Glad it works. Your video is ready." when it is, otherwise "Great. Hit Generate video when you’re ready."
