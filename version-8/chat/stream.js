/* Chat UI: messages (pUser, pBot), work rows, result cards, the composer and the edit queue. Meaning: chat/logic.js */
const pStream = $('#pStream'), pInput = $('#pInput'), pSend = $('#pSend'), pEditBox = $('#pEditBox'), pPending = $('#pPending'), pDraft = $('#pDraft');
const scrollDown = () => requestAnimationFrame(() => { pStream.scrollTop = pStream.scrollHeight; });
const fileTile = (f) => `<div class="tile"><span class="th">${icon('doc')}</span><span class="tx"><b>${esc(f.name)}</b><small>Reference file</small></span></div>`;
const pUser = (text, files = []) => {
  const el = document.createElement('div'); el.className = 'p-user';
  el.innerHTML = (text ? '<div class="p-bubble"></div>' : '') + (files.length ? `<div class="p-uploads">${files.map(fileTile).join('')}</div>` : '');
  if (text) el.firstChild.textContent = text;
  pStream.append(el); scrollDown();
};
const pBot = (html) => { const el = document.createElement('div'); el.className = 'p-bot'; el.innerHTML = html; pStream.append(el); scrollDown(); return el; };
// A card that opens what was made (data-tabgo: a tab; data-goto also scrolls to the top)
const pResult = (o) => `<button class="p-result" ${o.attrs}><span class="pr-th">${o.img ? `<img src="${o.img}" alt="">` : icon(o.icon || 'note')}</span><span class="pr-tx"><b>${esc(o.title)}</b><small>${esc(o.meta || 'Ready to review')}</small></span><span class="pr-go" aria-hidden="true">${icon('arrow')}</span></button>`;
const previewCard = () => pResult({ icon: 'video', title: 'Preview', attrs: 'data-tabgo="video"' });
pStream.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tabgo],[data-goto]'); if (!b || !V()) return;
  showTab(b.dataset.tabgo || 'video'); if (b.dataset.goto) pScroll.scrollTop = 0;
});

// ── Work rows: spinner, "Title • 12s", a chevron for the steps. Plain replies just before fold into the steps when done ──
const workRow = (label) => {
  const el = document.createElement('div'), t0 = performance.now(), secs = () => `${Math.round((performance.now() - t0) / 1000)}s`;
  const steps = [], said = [];
  for (let m = pStream.lastElementChild; m?.classList.contains('p-bot') && !m.querySelector('button,a,input'); m = m.previousElementSibling) said.unshift(m);
  const draw = (busy, text) => {
    const open = el.querySelector('.pt-head')?.getAttribute('aria-expanded') === 'true', took = secs(), items = steps.join(''), btn = busy || items;
    el.className = `p-task ${busy ? 'busy' : 'done'}`; busy ? el.setAttribute('role', 'status') : el.removeAttribute('role');
    morph(el, (busy ? '<div class="pt-live"><span class="pt-ld" aria-hidden="true"><img src="assets/working.gif" alt=""></span>' : '')
      + `<${btn ? `button aria-expanded="${open}"` : 'div'} class="pt-head"><span>${esc(text)}</span>`
      + (busy || took !== '0s' ? `<span aria-hidden="true">•</span><span class="pt-n">${took}</span>` : '')   // an instant task shows no time
      + (btn ? `${icon('chev')}</button>` : '</div>') + (busy ? '</div>' : '') + (btn ? `<ul class="pt-steps"${open ? '' : ' hidden'}>${items}</ul>` : ''));
  };
  el.addEventListener('click', (e) => {
    const h = e.target.closest('button.pt-head'), ul = el.querySelector('.pt-steps'); if (!h || !ul.children.length) return;
    ul.hidden = !ul.hidden; h.setAttribute('aria-expanded', !ul.hidden);
  });
  draw(true, label); pStream.append(el); scrollDown(); syncBusy();
  const tick = setInterval(() => { if (el.isConnected) el.querySelector('.pt-n').textContent = secs(); }, 1000);
  const li = (x) => `<li>${esc(x)}</li>`;
  return {
    set: (text) => { steps.push(li(text)); draw(true, label); },
    note: (text) => { steps.push(li(text)); },
    done: (text) => {
      clearInterval(tick);
      steps.unshift(...said.filter((m) => m.isConnected).map((m) => { const x = m.textContent.trim(); m.remove(); return x; }).filter(Boolean).map(li));
      draw(false, text); syncBusy();
    },
  };
};
let phWas = null;
const syncBusy = () => {
  const on = !!pStream.querySelector('.p-task.busy'); if (on === pEditBox.classList.contains('is-gen')) return;
  pEditBox.classList.toggle('is-gen', on);
  if (on) { phWas = pInput.placeholder; pInput.placeholder = 'Generating...'; } else if (pInput.placeholder === 'Generating...') pInput.placeholder = phWas || 'What would you like to do next?';
};

// ── Composer ──
const queued = () => { const v = V(); return !!v?.pending?.length && v.pendDraft == null && v.pendEdit == null; };
const drafting = () => { const v = V(); return v?.pendDraft != null || v?.pendEdit != null; };
const pRefresh = () => { pInput.style.height = 'auto'; pInput.style.height = `${Math.min(pInput.scrollHeight, 160)}px`; pSend.disabled = !pInput.value.trim() && !queued(); };
pInput.addEventListener('input', pRefresh);
pInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); pSendMsg(); }
  if (e.key === 'Escape' && drafting()) { e.preventDefault(); cancelDraft(); }
});
pSend.addEventListener('click', () => pSendMsg());
$('#pUpload').addEventListener('click', () => pickFiles(pSendMsg));
const pSendMsg = async (files = []) => {
  const text = pInput.value.trim(), take = () => { pInput.value = ''; pRefresh(); };
  if (!text && !files.length && !queued()) return;
  if (S.demoBrief) { take(); pUser(text, files); await wait(400); pBot('<p>Noted. I’ll use this when I make the preview. Click “Generate preview” when you’re ready.</p>'); return; }
  if (!files.length && queued()) { take(); const sent = sendQueue(); if (text) { pInput.value = text; sent ? pSendMsg() : pRefresh(); } return; }
  if (!files.length && drafting()) return sendQueue();
  if (!files.length && vvChat(text)) return take();
  take(); videoMessage(text, files);
};

// ── Edit queue (README.md, "Chat"): pending [{ i, text }], pendDraft (scene), pendEdit (item), pendNote (typed before) ──
const PEND_MAX = 10;
const sceneNo = (i) => `Scene ${i + 1}`;
const openDraft = (v, k, i) => {   // k: a queued item, or i: a new scene
  if (!drafting()) v.pendNote = pInput.value;
  v.pendEdit = k; v.pendDraft = k == null ? i : null; pInput.value = k == null ? '' : v.pending[k].text;
  renderPending(); render(); pInput.focus({ preventScroll: true }); pInput.setSelectionRange(pInput.value.length, pInput.value.length);
};
const openSceneEdit = (i) => {
  const v = V(); if (!v) return; v.pending ||= [];
  const k = v.pending.findIndex((p) => p.i === i);
  if (k < 0 && v.pending.length >= PEND_MAX) return toast(`Up to ${PEND_MAX} pending edits. Send them first.`);
  openDraft(v, k < 0 ? null : k, i);
};
const closeDraft = (v) => { v.pendEdit = v.pendDraft = null; pInput.value = v.pendNote || ''; v.pendNote = ''; };
const cancelDraft = () => { const v = V(); if (!drafting()) return; closeDraft(v); renderPending(); render(); };
const sendQueue = () => {
  const v = V(), text = pInput.value.trim();
  if (drafting()) {   // a draft joins the queue (or updates its item)
    if (!text) return;
    if (v.pendEdit != null) v.pending[v.pendEdit].text = text;
    else { const had = v.pending.find((p) => p.i === v.pendDraft); if (had) had.text = text; else v.pending.push({ i: v.pendDraft, text }); v.pending.sort((a, b) => a.i - b.i); }
    closeDraft(v); renderPending(); render(); pInput.focus(); return;
  }
  if (v.finalizing) return toast('The final video is rendering. Please wait until it finishes.');
  const items = v.pending.slice();
  if (items.some((p) => v.scenes[p.i].state !== 'idle')) return toast('Some of these scenes are still generating. Try again when they are ready.');
  v.pending = []; renderPending(); render();
  pUser(items.map((p) => `${sceneNo(p.i)}: ${p.text}`).join('\n'));
  // whole-video edits reach every scene they touch (not the presenter: the plan warns about it)
  const all = items.map(({ i, text }) => ({ i, text })), kinds = [...new Set(items.map((p) => globalKind(p.text)).filter((k) => k && k !== 'the character'))];
  items.filter((p) => kinds.includes(globalKind(p.text))).forEach((g) => globalScope([globalKind(g.text)]).forEach((i) => { if (!all.some((x) => x.i === i && x.text === g.text)) all.push({ i, text: g.text }); }));
  chatConfirm(all, { kind: kinds.join(' and ') || undefined, only: all.length > items.length ? [...new Set(items.map((p) => p.i))] : null });
  return true;
};
const renderPending = () => {
  const v = V(), list = v?.pending || [], dr = v?.pendDraft ?? (v?.pendEdit != null ? list[v.pendEdit]?.i : null), h0 = pEditBox.offsetHeight, chipWas = !pDraft.hidden;
  pEditBox.classList.toggle('has-pending', list.length > 0 || dr != null); pEditBox.classList.toggle('drafting', dr != null);
  pPending.hidden = !list.length || dr != null; pDraft.hidden = dr == null;
  if (dr != null) pDraft.innerHTML = `<span class="pd-t">${sceneNo(dr)}</span><button class="pd-x" data-pdclose aria-label="Cancel edit" title="Cancel">${icon('close')}</button>`;
  morph(pPending, list.map((p, k) => `<div class="pe-item" role="listitem"><span class="num" aria-label="${sceneNo(p.i)}">${p.i + 1}</span><p class="pe-t">${esc(p.text)}</p><span class="pe-acts"><button data-pedit="${k}" aria-label="Edit ${sceneNo(p.i)} change" title="Edit">${icon('pen')}</button><button data-pdel="${k}" aria-label="Remove ${sceneNo(p.i)} change" title="Remove">${icon('trash')}</button></span></div>`).join(''));
  pInput.placeholder = dr != null ? 'Describe what to change in this scene…' : 'What would you like to do next?';
  const tip = dr != null ? 'Save edit' : 'Send';
  if (pSend.dataset.tip !== tip) { pSend.dataset.tip = tip; pSend.setAttribute('aria-label', tip); pSend.innerHTML = icon(dr != null ? 'enter' : 'send'); }
  pRefresh();
  const h1 = pEditBox.offsetHeight;   // the box resizes smoothly; a new chip rises in
  if (reducedMotion()) return;
  if (h0 && Math.abs(h1 - h0) > 2) pEditBox.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 180, easing: 'cubic-bezier(.2,0,0,1)' });
  if (!chipWas && dr != null) pDraft.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.65,0,.35,1)' });
};
pDraft.addEventListener('click', (e) => { if (e.target.closest('[data-pdclose]')) { cancelDraft(); pInput.focus(); } });
pPending.addEventListener('click', (e) => {
  const v = V(), item = e.target.closest('.pe-item'), ed = e.target.closest('[data-pedit]'), del = e.target.closest('[data-pdel]'); if (!v || !item) return;
  if (del) { v.pending.splice(+del.dataset.pdel, 1); renderPending(); render(); return; }
  const k = [...pPending.children].indexOf(item);   // a click on an item shows its scene
  showTab('video'); setPlaying(false); selectScene(v.pending[k].i, { still: true }); pScroll.scrollTo({ top: 0, behavior: 'smooth' });
  if (ed) openDraft(v, k);
});

// ── A message typed after the preview exists ──
const videoMessage = async (text, files) => {
  const v = V(), n = v.scenes.length, list = scenesIn(text, n), reply = async (html) => { await wait(350); pBot(html); };
  pUser(text, files);
  if (files.length) { S.files.push(...files); await reply(`<p>Added ${esc(files.length === 1 ? files[0].name : `${files.length} files`)} as a reference. Tell me which scene should use it.</p>`); if (!text) return; }
  if (v.finalizing) return pBot('<p>The final video is rendering. Please wait until it finishes.</p>');
  if (!v.finalReady && /^(generate video|render video|render final video|looks good|proceed|go ahead)$/i.test(text)) return generateVideo();
  if (!list.length && /\b(music|track|song|soundtrack)\b/i.test(text)) return changeMusic(text);
  const gk = globalKind(text); if (gk && !list.length) { await wait(350); return confirmGlobal(text, gk, list); }
  if (!list.length && /^(thanks|thank you|great|perfect|looks good|love it|nice|ok(ay)?)\b/i.test(text)) return reply(v.finalReady ? '<p>Glad it works. Your video is ready.</p>' : '<p>Great. Hit Generate video when you’re ready.</p>');
  if (!list.length && v.status === 'ready' && /\b(re-?generate|generate)\b.*\b(again|video|whole)\b|\bre-?generate\b/i.test(text)) return generateVideo();
  if (!list.length) { await wait(350); return askWhich(text); }
  applyTo(list, text);
};
