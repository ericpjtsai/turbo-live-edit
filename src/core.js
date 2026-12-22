/* App shell and shared helpers: sidebar, profile menu, toast, uploads, people and voices, audio previews. Loaded first. */
const $ = (s) => document.querySelector(s);
const navbar = $('#navbar'), toggle = $('#toggleSidebar');
const toastEl = $('#toast');

let toastTimer;
const toast = (msg) => {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), Math.max(4000, msg.length * 70));
};

// Sidebar
toggle.addEventListener('click', () => {
  const open = navbar.classList.toggle('expanded');
  toggle.setAttribute('aria-expanded', open);
  toggle.dataset.tip = open ? 'Close sidebar' : 'Open sidebar'; toggle.title = toggle.dataset.tip; toggle.setAttribute('aria-label', toggle.dataset.tip);
});
// Collapsed search icon opens the sidebar and focuses "Search chat…"; typing filters Previous chats
const navSearch = $('#navSearch');
$('#searchBtn').addEventListener('click', () => { if (!navbar.classList.contains('expanded')) toggle.click(); setTimeout(() => navSearch.focus(), 0); });
navSearch.addEventListener('input', () => {
  const q = navSearch.value.trim().toLowerCase();
  document.querySelectorAll('#navRecent .nr-i').forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); });
});
// Profile menu: click the avatar (collapsed) or the email row (expanded); closes on outside click or Escape
const profBtn = $('#profileBtn'), profMenu = $('#profileMenu');
const setProf = (open) => { profMenu.classList.toggle('open', open); profBtn.setAttribute('aria-expanded', String(open)); };
profBtn.addEventListener('click', (e) => { e.stopPropagation(); setProf(!profMenu.classList.contains('open')); });
document.addEventListener('click', (e) => { if (profMenu.classList.contains('open') && !profMenu.contains(e.target)) setProf(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && profMenu.classList.contains('open')) { setProf(false); profBtn.focus(); } });

// ── Uploaded files: a file entry is returned at once; text formats are read in the background ──
const TEXT_EXT = /\.(txt|md|markdown|csv|tsv|json|html?|xml|rtf|srt|vtt|log)$/i;
const readUpload = (file, onRead) => {
  const entry = { name: file.name, read: 'reading' };
  if (!TEXT_EXT.test(file.name) && !/^text\//.test(file.type || '')) { entry.read = 'unsupported'; return entry; }
  entry.ready = Promise.resolve(file.text ? file.text() : '').then(t => {
    entry.text = /\.html?$/i.test(file.name) ? t.replace(/<[^>]+>/g, ' ') : t;
    entry.read = 'ok';
  }).catch(() => { entry.read = 'failed'; }).finally(() => onRead?.(entry));
  return entry;
};

// ── Shared helpers and state ──
const main = $('#main');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const typing = (el) => !!el?.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]');   // focus is in a text field

// People who can appear as avatars (illustrated placeholders)
const PEOPLE = {
  'Ethan Lee': { skin: '#E3B08A', hair: '#1E1915', shirt: '#F4F3EF', bg: '#F2D8C4', long: false, voice: { pitch: .9, rate: 1 } },
  'Maya Chen': { skin: '#F0C8A4', hair: '#2A1C17', shirt: '#E6DDF2', bg: '#D9E5F3', long: true, voice: { pitch: 1.2, rate: 1.02 } },
};
const castOf = (a) => a === 'Ethan & Maya' ? ['Ethan Lee', 'Maya Chen'] : PEOPLE[a] ? [a] : [];

const ICONS = {
  spark: '<svg viewBox="0 0 16 16"><path fill="#fff" d="M9.5 1.5l1.05 3.2a2 2 0 0 0 1.27 1.27L15 7l-3.18 1.05a2 2 0 0 0-1.27 1.27L9.5 12.5 8.45 9.32a2 2 0 0 0-1.27-1.27L4 7l3.18-1.03a2 2 0 0 0 1.27-1.27zM3.5 9.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5-1.5-.5 1.5-.5z"/></svg>',
  check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3 3 7-7"/></svg>',
  pencil: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M10.5 2.5l3 3-8 8H2.5v-3z"/></svg>',
  play: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.5v9l7.5-4.5z"/></svg>',
};
const STROKE = (d, w = 1.4) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;

let S = null; // project state: S.video holds the scenes, versions and edits (see src/video.js)

const PLAY_ICON = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 3.2v9.6L12.6 8z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx="1"/><rect x="9" y="3" width="3" height="10" rx="1"/></svg>';

// Named voices and tracks, like the ones Turbo assigns
const VOICES = {
  'Neutral and informative': ['Schedar', 'clear, even, mid-pitch'], 'Warm and human': ['Zephyr', 'warm, friendly, mid-pitch'],
  'Energetic': ['Fenrir', 'bright, upbeat, quick'], 'Serious and authoritative': ['Orus', 'low, calm, steady'], 'Playful and funny': ['Pulcherrima', 'dry, playful timing'],
};
const MUSIC_INFO = { 'Upbeat corporate': ['Formally Yours', 112], 'Calm focus': ['Mosaic', 76], 'Energetic pop': ['Avocado Inferno', 128] };

// ── Audio previews: synthesized music loop + browser speech for characters ──
let audio = null;
const stopAudio = () => {
  if (audio) { try { audio.stop(); } catch (e) {} audio = null; }
  try { speechSynthesis.cancel(); } catch (e) {}
  document.querySelectorAll('.is-playing').forEach(b => { b.classList.remove('is-playing'); b.innerHTML = PLAY_ICON; });
};
const MUSIC = {
  'Upbeat corporate': { bpm: 112, wave: 'triangle', notes: [60, 64, 67, 72, 67, 64, 62, 65, 69, 74, 69, 65] },
  'Calm focus':       { bpm: 76,  wave: 'sine',     notes: [57, 60, 64, 67, 64, 60, 55, 59, 62, 67, 62, 59] },
  'Energetic pop':    { bpm: 128, wave: 'square',   notes: [64, 64, 71, 69, 67, 67, 74, 72, 64, 67, 71, 76] },
};
// Video soundtrack is one global, looping audio source, synchronized to the player clock.
let videoMusic = null, musicCtx = null;
const musicBuffers = new Map();
const stopVideoMusic = () => { if(typeof abcAudio!=="undefined") abcAudio.pause(); if(videoMusic){try{videoMusic.source.stop();videoMusic.source.disconnect();videoMusic.gain.disconnect();}catch(e){} videoMusic=null;} };
const musicGain = () => { const v=V(); if(videoMusic && v) videoMusic.gain.gain.setTargetAtTime(v.musicMuted?0:v.musicVol*.14,musicCtx.currentTime,.025); };
const syncVideoMusic = () => {
  stopVideoMusic(); const v=V(); if(v?.demo){syncAbcAudio(v,true);return;} if(!v?.playing || S.answers.music==='No music')return;
  try {
    musicCtx ||= new (window.AudioContext||window.webkitAudioContext)();
    const key=S.answers.music||'Upbeat corporate', m=MUSIC[key]||MUSIC['Upbeat corporate'];
    let buffer=musicBuffers.get(key);
    if(!buffer){const sr=musicCtx.sampleRate, step=60/m.bpm/2, length=Math.round(step*m.notes.length*sr);buffer=musicCtx.createBuffer(1,length,sr);const d=buffer.getChannelData(0);
      for(let j=0;j<length;j++){const t=j/sr,n=Math.min(m.notes.length-1,Math.floor(t/step)),u=t-n*step,f=440*2**((m.notes[n]-69)/12),env=Math.min(1,u/.018)*Math.exp(-4*u/step)*Math.min(1,(step-u)/.02),ph=2*Math.PI*f*u;d[j]=env*(.8*Math.sin(ph)+.15*Math.sin(ph*2)+.05*Math.sin(ph*3));}musicBuffers.set(key,buffer);}
    const source=musicCtx.createBufferSource(), gain=musicCtx.createGain(); source.buffer=buffer;source.loop=true;source.playbackRate.value=v.speed;source.connect(gain);gain.connect(musicCtx.destination);gain.gain.value=v.musicMuted?0:v.musicVol*.14;source.start(0,v.t%buffer.duration);videoMusic={source,gain};musicCtx.resume().catch(()=>{});
  }catch(e){console.warn('Background music unavailable',e);}
};
const toggleMusic = (name, btn) => {
  const was = btn.classList.contains('is-playing'); stopAudio(); if (was) return;
  const m = MUSIC[name] || MUSIC['Upbeat corporate'];
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { toast('Audio preview isn’t available here'); return; }
  const gain = ctx.createGain(); gain.gain.value = .06; gain.connect(ctx.destination);
  const step = 60 / m.bpm / 2, t0 = ctx.currentTime + .05;
  for (let i = 0; i < 48; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * step;
    o.type = m.wave; o.frequency.value = 440 * 2 ** ((m.notes[i % m.notes.length] - 69) / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + step * .95);
    o.connect(g); g.connect(gain); o.start(t); o.stop(t + step);
  }
  const timer = setTimeout(stopAudio, 48 * step * 1000 + 200);
  audio = { name, stop: () => { clearTimeout(timer); ctx.close(); } };
  btn.classList.add('is-playing'); btn.innerHTML = PAUSE_ICON;
};
const toggleVoice = (name, role, btn) => {
  const was = btn.classList.contains('is-playing'); stopAudio(); if (was) return;
  if (!('speechSynthesis' in window)) { toast('Voice preview isn’t available in this browser'); return; }
  const u = new SpeechSynthesisUtterance(/^(Presenter|Narrator)$/.test(name) ? `Hi, I'll be your ${name.toLowerCase()} for ${S.title}.` : `Hi, I'm ${name.split(' ')[0]}. I'll be your ${role.toLowerCase()} for ${S.title}.`);
  Object.assign(u, PEOPLE[name]?.voice || {});
  u.onend = stopAudio;
  try { speechSynthesis.speak(u); } catch (e) { toast('Voice preview isn’t available here'); return; }
  btn.classList.add('is-playing'); btn.innerHTML = PAUSE_ICON;
};

// ── Project view: the page's two columns (chat on the left, workspace on the right) ──
const project = $('#project');
