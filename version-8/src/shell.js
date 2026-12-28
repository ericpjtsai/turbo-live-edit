/* The page around the project: sidebar, search, profile menu, uploads, audio previews (music, voices) */
const navbar = $('#navbar'), sideBtn = $('#toggleSidebar'), navSearch = $('#navSearch');
sideBtn.addEventListener('click', () => {
  const open = navbar.classList.toggle('expanded'), tip = open ? 'Close sidebar' : 'Open sidebar';
  sideBtn.setAttribute('aria-expanded', open); sideBtn.dataset.tip = sideBtn.title = tip; sideBtn.setAttribute('aria-label', tip);
});
// Search opens the sidebar; typing filters Previous chats
$('#searchBtn').addEventListener('click', () => { if (!navbar.classList.contains('expanded')) sideBtn.click(); setTimeout(() => navSearch.focus(), 0); });
navSearch.addEventListener('input', () => {
  const q = navSearch.value.trim().toLowerCase();
  document.querySelectorAll('#navRecent .nr-i').forEach((b) => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); });
});
const profBtn = $('#profileBtn'), profMenu = $('#profileMenu');
const setProf = (open) => { profMenu.classList.toggle('open', open); profBtn.setAttribute('aria-expanded', open); };
profBtn.addEventListener('click', (e) => { e.stopPropagation(); setProf(!profMenu.classList.contains('open')); });
document.addEventListener('click', (e) => { if (profMenu.classList.contains('open') && !profMenu.contains(e.target)) setProf(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && profMenu.classList.contains('open')) { setProf(false); profBtn.focus(); } });

// ── Uploads: the entry comes back at once; text formats are read in the background ──
const readUpload = (file) => {
  const entry = { name: file.name, read: 'reading' };
  if (!/\.(txt|md|markdown|csv|tsv|json|html?|xml|rtf|srt|vtt|log)$/i.test(file.name) && !/^text\//.test(file.type || '')) { entry.read = 'unsupported'; return entry; }
  entry.ready = file.text().then((t) => { entry.text = /\.html?$/i.test(file.name) ? t.replace(/<[^>]+>/g, ' ') : t; entry.read = 'ok'; }, () => { entry.read = 'failed'; });
  return entry;
};
const pickFiles = (onPick) => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true;
  inp.addEventListener('change', () => { const fl = [...inp.files].map(readUpload); if (fl.length) onPick(fl); });
  inp.click();
};

// ── Audio previews: a synthesized loop per music track (name shown, loop), the browser's speech for a character ──
const MUSIC = {
  'Upbeat corporate': { name: 'Formally Yours', bpm: 112, wave: 'triangle', notes: [60, 64, 67, 72, 67, 64, 62, 65, 69, 74, 69, 65] },
  'Calm focus': { name: 'Mosaic', bpm: 76, wave: 'sine', notes: [57, 60, 64, 67, 64, 60, 55, 59, 62, 67, 62, 59] },
  'Energetic pop': { name: 'Avocado Inferno', bpm: 128, wave: 'square', notes: [64, 64, 71, 69, 67, 67, 74, 72, 64, 67, 71, 76] },
};
let audio = null;
const stopAudio = () => {
  try { audio?.stop(); } catch (e) {} audio = null;
  try { speechSynthesis.cancel(); } catch (e) {}
  document.querySelectorAll('.is-playing').forEach((b) => { b.classList.remove('is-playing'); b.innerHTML = icon('play'); });
};
const playing = (btn) => { btn.classList.add('is-playing'); btn.innerHTML = icon('pause'); };
const toggleMusic = (key, btn) => {
  const was = btn.classList.contains('is-playing'); stopAudio(); if (was) return;
  const m = MUSIC[key] || MUSIC['Upbeat corporate'];
  let ctx; try { ctx = new AudioContext(); } catch (e) { toast('Audio preview isn’t available here'); return; }
  const gain = ctx.createGain(); gain.gain.value = 0.06; gain.connect(ctx.destination);
  const step = 60 / m.bpm / 2, t0 = ctx.currentTime + 0.05;
  for (let i = 0; i < 48; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * step;
    o.type = m.wave; o.frequency.value = 440 * 2 ** ((m.notes[i % m.notes.length] - 69) / 12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + step * 0.95);
    o.connect(g); g.connect(gain); o.start(t); o.stop(t + step);
  }
  const timer = setTimeout(stopAudio, 48 * step * 1000 + 200);
  audio = { stop: () => { clearTimeout(timer); ctx.close(); } }; playing(btn);
};
const toggleVoice = (name, role, btn) => {
  const was = btn.classList.contains('is-playing'); stopAudio(); if (was) return;
  if (!('speechSynthesis' in window)) { toast('Voice preview isn’t available in this browser'); return; }
  const u = new SpeechSynthesisUtterance(/^(Presenter|Narrator)$/.test(name) ? `Hi, I'll be your ${name.toLowerCase()} for ${S.title}.` : `Hi, I'm ${name.split(' ')[0]}. I'll be your ${role.toLowerCase()} for ${S.title}.`);
  u.onend = stopAudio;
  try { speechSynthesis.speak(u); } catch (e) { toast('Voice preview isn’t available here'); return; }
  playing(btn);
};
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('[data-charvoice],[data-music]'); if (!b || !S) return;
  setPlaying(false);
  if (b.dataset.charvoice) toggleVoice(b.dataset.charvoice, b.dataset.role.split(',')[0], b); else toggleMusic(S.answers.music, b);
});
