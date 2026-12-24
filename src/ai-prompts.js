/* Claude prompts and the JSON shape each answer must have. Loaded by the page (before src/ai.js) and by server.mjs. */
// Each task: build(ctx) → prompt text, schema → the JSON shape Claude must return.
const AI_PROMPTS = {
  editScene: {
    schema: { type: 'object', additionalProperties: false, required: ['reply', 'script', 'onscreen', 'imagePrompt', 'looks'], properties: { reply: { type: 'string' }, script: { type: 'string' }, onscreen: { type: 'string' }, imagePrompt: { type: 'string' }, looks: { type: 'array', items: { type: 'string', enum: ['darker', 'brighter', 'warmer', 'cooler', 'red', 'mono', 'vivid', 'muted', 'closer', 'wider', 'flip'] } } } },
    build: ({ n, total, dur, script, onscreen, imagePrompt, others, instruction, brief, language }) => `You edit one scene of a short video. Apply the user's change to this scene only; keep everything the change doesn't touch exactly as it is.
Scene ${n} of ${total} (${dur} sec)
Script: ${script}
On-screen text: ${onscreen}
Image prompt: ${imagePrompt}
Other scenes, for context only:
${others}
Change requested: ${instruction}
Rules: change the script or on-screen text only if the request is about words, and keep the script speakable in about ${dur} seconds. Always rewrite the image prompt so it describes the new picture. looks: picture adjustments the change implies, from this list only, or []: darker, brighter, warmer, cooler, red, mono, vivid, muted, closer, wider, flip. reply: one short sentence that starts with "Got it — " and says what you're changing in scene ${n}.
${brief}
Return JSON only: {"reply":"...","script":"...","onscreen":"...","imagePrompt":"...","looks":[]}. Write in ${language}.`,
  },
};
