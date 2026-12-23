/* Chat stream UI: the conversation column on the left.
   Messages (pUser, pBot), work rows (workRow), result cards (pResult), the composer (pInput, pSend, pSendMsg)
   and the queue of scene edits waiting to be sent (addPending, renderPending, pendingSend).
   What a message means and the plan Turbo says back are in chat/video-chat.js; styles in chat/chat.css. */

const pStream = $('#pStream'), pInput = $('#pInput'), pSend = $('#pSend');

// ── Edit queue: 1) the pencil on a script row opens a draft for that scene in the composer, 2) Enter adds it to the
//    queue above the input, 3) Send sends every queued edit at once (each item can be edited or removed) ──
const PEND_MAX = 10;
const sceneNo = (i) => `Scene ${i + 1}`;
const PE_DEL = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4h11M6 4V2.5h4V4M4 4l.7 9.5h6.6L12 4M6.8 6.5v5M9.2 6.5v5"/></svg>';
const pPending = $('#pPending'), pEditBox = $('#pEditBox'), pSubmit = $('#pSubmit');
// Editing a scene happens in the chat panel: its thumbnail and name sit above an expanded input, under any queued edits
const openEditPop = (i) => {
  const v = V(); if (!v) return;
  v.pending = v.pending || [];
  const k = v.pending.findIndex(p => p.i === i);
  if (k < 0 && v.pending.length >= PEND_MAX) { toast(`Up to ${PEND_MAX} pending edits. Submit them first.`); return; }
  if (v.pendEdit == null && v.pendDraft == null) v.pendNote = pInput.value;
  v.pendEdit = k >= 0 ? k : null; v.pendDraft = k >= 0 ? null : i;
  pInput.value = k >= 0 ? v.pending[k].text : '';
  renderPending(); renderThumbs(); renderCard();
  pInput.focus({ preventScroll: true }); pInput.setSelectionRange(pInput.value.length, pInput.value.length);
};
const cancelDraft = () => { const v = V(); if (!v || (v.pendEdit == null && v.pendDraft == null)) return; v.pendEdit = null; v.pendDraft = null; pInput.value = v.pendNote || ''; v.pendNote = ''; renderPending(); renderThumbs(); renderCard(true); };
const pendingSend = async () => {
  const v = V(); if (!v?.pending?.length && v?.pendDraft == null) return;
  const text = pInput.value.trim();
  if (v.pendDraft != null) { if (!text) return; const i = v.pendDraft; v.pendDraft = null; pInput.value = v.pendNote || ''; v.pendNote = ''; addPending(i, text); pInput.focus(); return; }
  if (v.pendEdit != null) { if (!text) return; v.pending[v.pendEdit].text = text; v.pendEdit = null; pInput.value = v.pendNote || ''; v.pendNote = ''; renderPending(); renderThumbs(); renderCard(true); return; }
  if (v.finalizing) { toast('The final video is rendering. Please wait until it finishes.'); return; }
  const items = v.pending.slice();
  if (items.some(p => v.scenes[p.i].state !== 'idle')) { toast('Some of these scenes are still generating. Try again when they are ready.'); return; }
  v.pending = []; renderPending();   // the chat input is separate: whatever is typed there stays
  pUser(items.map(p => `${sceneNo(p.i)}: ${p.text}`).join('\n'));
  // CHAT: whole-video edits reach every scene they touch; then the plan is said back and runs after Confirm
  const all = items.map(p => ({ i: p.i, text: p.text }));
  // (the presenter is left to the plan, which flags the other scenes it appears in)
  const gks = [...new Set(items.map(p => globalKind(p.text)).filter(k => k && k !== 'the character'))];
  items.filter(p => gks.includes(globalKind(p.text))).forEach(g => globalScope([globalKind(g.text)]).forEach(i => { if (!all.some(x => x.i === i && x.text === g.text)) all.push({ i, text: g.text }); }));
  chatConfirm(all, { kind: gks.join(' and ') || undefined });
};

const DOC = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 1h5.2L13 4.8V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1zm5 1.2V5h2.8z"/></svg>';
// Open the system file picker; hands back [{name}] for the chosen files
const pickFiles = (onPick, accept = '') => {
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; if (accept) inp.accept = accept;
  inp.addEventListener('change', () => { const fl = [...inp.files].map(f => ({ name: f.name })); if (fl.length) onPick(fl); });
  inp.click();
};
const pScrollDown = () => requestAnimationFrame(() => { pStream.scrollTop = pStream.scrollHeight; });

const fileTile = (f) => `
  <div class="tile" tabindex="-1">
    <span class="th">${DOC}</span><span class="tx"><b>${esc(f.name)}</b><small>Reference file</small></span>
  </div>`;

const pUser = (text, files = []) => {
  const el = document.createElement('div'); el.className = 'p-user';
  el.innerHTML = (text ? `<div class="p-bubble"></div>` : '') + (files.length ? `<div class="p-uploads">${files.map(f => fileTile(f)).join('')}</div>` : '');
  if (text) el.querySelector('.p-bubble').textContent = text;
  pStream.appendChild(el); pScrollDown();
};
const pBot = (html) => { const el = document.createElement('div'); el.className = 'p-bot'; el.innerHTML = html; pStream.appendChild(el); pScrollDown(); return el; };

// Messages typed in the project chat
const pRefresh = () => { pInput.style.height = 'auto'; pInput.style.height = Math.min(pInput.scrollHeight, 160) + 'px'; pSend.disabled = !pInput.value.trim() && !(S?.video?.pending?.length && S.video.pendDraft == null && S.video.pendEdit == null); const pv = S?.video?.pending; if (pv?.length || S?.video?.pendDraft != null) pSubmit.disabled = (S.video.pendEdit != null || S.video.pendDraft != null) ? !pInput.value.trim() : false; };
pInput.addEventListener('input', pRefresh);
pInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); pSendMsg(); } });
pSend.addEventListener('click', () => pSendMsg());
$('#pUpload').addEventListener('click', () => pickFiles(pSendMsg));
const pSendMsg = async (fileList = []) => {
  const text = pInput.value.trim();
  if (!text && !fileList.length && !(S.video && V()?.pending?.length && V()?.pendDraft == null && V()?.pendEdit == null)) return;   // Send with only edits queued
  if (S.demoBrief) { pInput.value = ''; pRefresh(); pUser(text, fileList); await wait(400); pBot('<p>Noted. I’ll use this when I make the preview. Click “Generate preview” when you’re ready.</p>'); return; }
  if (!fileList.length && S.video && V()?.pending?.length && V()?.pendDraft == null && V()?.pendEdit == null) {   // Send carries the queued edits; a typed message follows them
    pInput.value = ''; pRefresh(); await pendingSend(); if (!text) return; pInput.value = text; return pSendMsg(); }
  if (!fileList.length && S.video && (V()?.pendDraft != null || V()?.pendEdit != null)) { pendingSend(); return; }   // only while writing an edit; otherwise the message goes to the agent
  pInput.value = ''; pRefresh(); videoMessage(text, fileList);
};
const addPending = (i, text) => {
  const v = V(); if (!v) return; v.pending = v.pending || [];
  const had = v.pending.find(p => p.i === i);
  if (had) had.text = text; else v.pending.push({ i, text });
  v.pending.sort((a, b) => a.i - b.i);
  renderPending(); renderThumbs(); renderCard();
};
const pDraft = $('#pDraft');
pDraft.closest('.p-editbox')?.querySelector('.p-composer')?.prepend(pDraft);   // the scene chip sits inside the text area (library Text area: text or chips)
// Focus via keyboard (Tab) vs mouse: the library styles them differently, and text fields always match :focus-visible
addEventListener('keydown', e => { if (e.key === 'Tab') document.documentElement.dataset.input = 'kb'; }, true);
addEventListener('pointerdown', () => { document.documentElement.dataset.input = 'mouse'; }, true);
pDraft.addEventListener('click', e => { if (e.target.closest('[data-pdclose]')) { cancelDraft(); pInput.focus(); } });
const PE_PEN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z"/></svg>';
const renderPending = () => { const h0 = pEditBox.offsetHeight, hadDraft = !pDraft.hidden; renderPending0();
  const h1 = pEditBox.offsetHeight;
  if (h0 && h1 && Math.abs(h1 - h0) > 2 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    pEditBox._an?.cancel(); pEditBox.classList.add('is-resizing');
    const an = pEditBox.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 180, easing: 'cubic-bezier(.2,0,0,1)' });
    pEditBox._an = an; an.onfinish = an.oncancel = () => { if (pEditBox._an === an) pEditBox.classList.remove('is-resizing'); };
  }
  if (!hadDraft && !pDraft.hidden) pDraft.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.65,0,.35,1)' });
};
const renderPending0 = () => {
  { const v0 = V(), queued = !!v0?.pending?.length, drafting = v0?.pendDraft != null || v0?.pendEdit != null;
    document.body.classList.toggle('edits-queued', queued); document.body.classList.toggle('edit-drafting', drafting); }
  const v = V(), list = v?.pending || [], dr = v?.pendDraft ?? (v?.pendEdit != null ? list[v.pendEdit]?.i : null), on = list.length > 0 || dr != null;
  pEditBox.classList.toggle('has-pending', on); pEditBox.classList.toggle('drafting', dr != null); pEditBox.classList.toggle('existing', dr != null && v?.pendDraft == null); pPending.hidden = !list.length || dr != null; pSubmit.hidden = dr == null;
  pDraft.hidden = dr == null;   // the scene being written or changed shows as a chip in the text area
  if (dr != null) pDraft.innerHTML = `<span class="pd-t">${sceneNo(dr)}</span><button type="button" class="pd-x" data-pdclose aria-label="Cancel edit" title="Cancel">${XS}</button>`;
  if (!on) { if (v) v.pendEdit = null; pInput.placeholder = 'What would you like to do next?'; pPending.innerHTML = ''; pRefresh(); return; }
  const ed = v.pendEdit;
  pPending.innerHTML = `<div class="pe-list">` + list.map((p, k) => `<div class="pe-item" role="listitem"><span class="pe-n" aria-label="${sceneNo(p.i)}">${p.i + 1}</span><p class="pe-t">${esc(p.text)}</p><span class="pe-acts"><button type="button" data-pedit="${k}" aria-label="Edit ${sceneNo(p.i)} change" title="Edit">${PE_PEN}</button><button type="button" data-pdel="${k}" aria-label="Remove ${sceneNo(p.i)} change" title="Remove">${PE_DEL}</button></span></div>`).join('') + `</div>`;
  pSubmit.textContent = v.pendDraft != null ? 'Add to edits' : ed != null ? 'Done' : `Submit ${list.length > 1 ? `${list.length} edits` : 'edit'}`; pSubmit.removeAttribute('aria-label'); pSubmit.removeAttribute('title');
  pInput.placeholder = dr != null ? 'Describe what to change in this scene…' : 'What would you like to do next?';
  pRefresh();
};
pPending.addEventListener('click', e => {
  const v = V(); if (!v) return;
  const ed = e.target.closest('[data-pedit]'), del = e.target.closest('[data-pdel]');
  // Any click on an item (except delete) shows its scene: storyboard scrolled to the top, that scene selected
  const item = e.target.closest('.pe-item');
  if (item && !del) {
    const k0 = ed ? +ed.dataset.pedit : [...pPending.querySelectorAll('.pe-item')].indexOf(item), sc0 = v.pending[k0]?.i;
    if (sc0 != null) { showTab('video'); setPlaying(false); selectScene(sc0, { still: true }); renderPlayer(); pScroll?.scrollTo({ top: 0, behavior: 'smooth' }); }
  }
  if (ed) { const k = +ed.dataset.pedit; if (v.pendEdit == null && v.pendDraft == null) v.pendNote = pInput.value; v.pendDraft = null; v.pendEdit = k; pInput.value = v.pending[k].text; renderPending(); pInput.focus(); return; }
  if (del) { v.pending.splice(+del.dataset.pdel, 1); renderPending(); renderThumbs(); renderCard(); }
});
pInput.addEventListener('keydown', e => { const v = V(); if (e.key === 'Escape' && (v?.pendEdit != null || v?.pendDraft != null)) { e.preventDefault(); cancelDraft(); } });
{ const ARROW_IC = pSend.innerHTML, ENTER_IC = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 4.5v5a2 2 0 0 1-2 2h-9"/><path d="M8 8l-3.5 3.5L8 15"/></svg>';
  // Writing a scene edit: an enter arrow adds it to the edits; the send arrow is kept for sending
  new MutationObserver(() => { const d = pEditBox.classList.contains('drafting'), l = d ? 'Save edit' : 'Send'; if (pSend.getAttribute('aria-label') !== l) { pSend.setAttribute('aria-label', l); pSend.title = ''; pSend.dataset.tip = l; pSend.innerHTML = d ? ENTER_IC : ARROW_IC; } }).observe(pEditBox, { attributes: true, attributeFilter: ['class'] }); } pPending.setAttribute('aria-label', 'Edits to send');
pPending.setAttribute('role', 'list');
pSubmit.addEventListener('click', () => pendingSend());
// While Turbo is working the composer says Generating… and shows a stop square (Figma chat composer, state=generating).
// The prototype can't stop a task, so the square is a status, not a button you can press.
{ const stop = document.createElement('span'); stop.className = 'p-stop'; stop.setAttribute('aria-hidden', 'true'); stop.innerHTML = '<span></span>'; pSend.after(stop);
  let ph = null;
  const sync = () => { const on = !!pStream.querySelector('.p-task.busy'); if (on === pEditBox.classList.contains('is-gen')) return; pEditBox.classList.toggle('is-gen', on);
    if (on) { ph = pInput.placeholder; pInput.placeholder = 'Generating...'; } else { if (pInput.placeholder === 'Generating...') pInput.placeholder = ph || 'What would you like to do next?'; ph = null; } };
  new MutationObserver(sync).observe(pStream, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] }); }

// ── Chat rows: the live "working on it" row and links back to the pane ──
const PT_CHEV = '<svg class="pt-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6"/></svg>';   // points down; turns up when open
const workRow = (label) => {   // one task line: orb + title + current step, folding to "✓ Done ›" with the steps inside
  const el = document.createElement('div'); el.className = 'p-task busy'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="pt-live"><span class="pt-ld" aria-hidden="true">${SPARK}</span><span class="pt-tx"><b class="pt-t"></b><span class="pt-sec" aria-hidden="true"> • <span class="pt-n">0s</span></span>${PT_CHEV}<small class="pt-s"></small></span></div>`;   // the spinning spark, the title and the seconds so far
  const t0 = performance.now(), tick = setInterval(() => { if (!el.isConnected || !el.classList.contains('busy')) { clearInterval(tick); return; } el.querySelector('.pt-n').textContent = `${Math.round((performance.now() - t0) / 1000)}s`; }, 1000);
  el.querySelector('.pt-t').textContent = label;
  const steps = [], notes = [], said = [];
  // Turbo's plain replies just before the task ("Okay, working on it…") fold into it once the output is ready
  for (let m = pStream.lastElementChild; m && m.classList.contains('p-bot') && !m.querySelector('button,a,input'); m = m.previousElementSibling) said.unshift(m);
  pStream.appendChild(el); pScrollDown();
  return {
    set: (text) => { if (el.classList.contains('busy')) { steps.push(text); el.querySelector('.pt-s').textContent = text; } },
    note: (text) => { notes.push(text); },
    done: (text) => {
      clearInterval(tick); el.classList.remove('busy'); el.classList.add('done'); el.removeAttribute('role');
      const msgs = said.filter(m => m.isConnected).map(m => { const x = m.textContent.trim(); m.remove(); return x; }).filter(Boolean);
      const more = msgs.length + steps.length + notes.length > 0;
      el.innerHTML = (more ? `<button type="button" class="pt-head" aria-expanded="false">` : `<div class="pt-head">`) + `<span class="pt-ic">${CHECK}</span><span class="pt-d"></span>` + (more ? `${PT_CHEV}</button><ul class="pt-steps" hidden>${msgs.map(x => `<li class="pt-note">${esc(x)}</li>`).join('')}${steps.map(x => `<li><span class="pt-ic">${CHECK}</span><span>${esc(x)}</span></li>`).join('')}${notes.map(x => `<li class="pt-note">${esc(x)}</li>`).join('')}</ul>` : `</div>`);
      el.querySelector('.pt-d').textContent = text;
      const h = el.querySelector('button.pt-head'); if (h) h.addEventListener('click', () => { const ul = el.querySelector('.pt-steps'); ul.hidden = !ul.hidden; h.setAttribute('aria-expanded', String(!ul.hidden)); });
    } };
};
// A result in the chat: a card that opens what was made
const pResult = (o) => `<button type="button" class="p-result" ${o.attrs}><span class="pr-th"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5.25391 3.10352C4.83969 3.10352 4.50391 3.4393 4.50391 3.85352V19.8535C4.50391 20.2677 4.83969 20.6035 5.25391 20.6035H11.2539C11.6681 20.6035 12.0039 20.9393 12.0039 21.3535C12.0039 21.7677 11.6681 22.1035 11.2539 22.1035H5.25391C4.01127 22.1035 3.00391 21.0962 3.00391 19.8535V3.85352C3.00391 2.61087 4.01127 1.60352 5.25391 1.60352H15.5715C16.2204 1.60352 16.8376 1.8836 17.2648 2.37188L19.9455 5.43548C20.3044 5.84564 20.5022 6.37212 20.5022 6.91712V12.8535C20.5022 13.2677 20.1664 13.6035 19.7522 13.6035C19.338 13.6035 19.0022 13.2677 19.0022 12.8535V6.91712C19.0022 6.73545 18.9363 6.55996 18.8166 6.42324L16.136 3.35964C15.9936 3.19688 15.7878 3.10352 15.5715 3.10352H5.25391Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/><path d="M20.0226 16.9897C20.3938 16.9464 20.6771 16.6363 20.686 16.2625C20.6949 15.8887 20.4271 15.5654 20.0582 15.5047L20.0548 15.5041L20.0378 15.5011C20.022 15.4983 19.9974 15.4939 19.9651 15.4878C19.9004 15.4756 19.8049 15.4566 19.6861 15.4305C19.4478 15.3781 19.1201 15.2978 18.7627 15.1865C18.0118 14.9527 17.2662 14.6228 16.8666 14.2232C16.4669 13.8235 16.137 13.078 15.9033 12.3271C15.792 11.9696 15.7117 11.6419 15.6593 11.4036C15.6331 11.2849 15.6142 11.1893 15.6019 11.1247C15.5958 11.0923 15.5914 11.0678 15.5886 11.052L15.5857 11.0349L15.5851 11.0316C15.5851 11.0316 15.5851 11.0316 15.5851 11.0316C15.5253 10.6695 15.2121 10.4035 14.8451 10.4035C14.4779 10.4035 14.1648 10.6693 14.1051 11.0316L14.1045 11.0349L14.1015 11.052C14.0987 11.0678 14.0943 11.0923 14.0882 11.1247C14.076 11.1893 14.057 11.2849 14.0309 11.4036C13.9785 11.6419 13.8982 11.9696 13.7869 12.3271C13.5531 13.078 13.2232 13.8235 12.8236 14.2232C12.4239 14.6228 11.6784 14.9527 10.9275 15.1865C10.57 15.2978 10.2423 15.3781 10.004 15.4305C9.88526 15.4566 9.78974 15.4756 9.72505 15.4878C9.69274 15.4939 9.66819 15.4983 9.65238 15.5011L9.63535 15.5041L9.63218 15.5046C9.26052 15.566 8.99152 15.8937 9.00434 16.2702C9.01717 16.6468 9.30745 16.9554 9.68256 16.9913L9.68596 16.9916L9.70362 16.9935C9.72006 16.9952 9.74561 16.9981 9.77929 17.0022C9.84669 17.0104 9.94625 17.0234 10.07 17.0424C10.3184 17.0807 10.6593 17.1422 11.0301 17.2353C11.8136 17.4318 12.571 17.7313 12.9647 18.125C13.3585 18.5187 13.6579 19.2762 13.8545 20.0596C13.9475 20.4305 14.0091 20.7714 14.0473 21.0198C14.0663 21.1435 14.0794 21.2431 14.0876 21.3105C14.0917 21.3441 14.0945 21.3697 14.0963 21.3861L14.0981 21.4038L14.0985 21.4069C14.1349 21.7873 14.4516 22.08 14.8337 22.0858C15.2159 22.0915 15.5413 21.809 15.5892 21.4298L15.5896 21.4265L15.592 21.409C15.5942 21.3927 15.5979 21.3673 15.603 21.3339C15.6132 21.2669 15.6293 21.1678 15.6523 21.0447C15.6983 20.7974 15.771 20.4577 15.8768 20.0876C16.0993 19.3094 16.4289 18.544 16.8547 18.1366C17.2643 17.7447 18.0046 17.4457 18.7471 17.2459C19.1007 17.1508 19.4237 17.0861 19.6583 17.0453C19.7752 17.0249 19.869 17.0107 19.9324 17.0017C19.964 16.9972 19.988 16.9941 20.0034 16.9921L20.0198 16.99L20.0226 16.9897ZM14.8911 18.4217C15.1226 17.9208 15.4246 17.4289 15.8178 17.0527C16.2023 16.6849 16.6954 16.4056 17.1912 16.1939C16.6872 15.9627 16.1866 15.6646 15.8059 15.2838C15.3967 14.8746 15.0829 14.327 14.8451 13.7854C14.6073 14.327 14.2935 14.8746 13.8842 15.2838C13.5223 15.6458 13.0521 15.9331 12.5736 16.1592C13.1026 16.3753 13.6288 16.6677 14.0254 17.0643C14.3984 17.4373 14.6792 17.9249 14.8911 18.4217Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg></span><span class="pr-tx"><b>${esc(o.title)}</b></span><span class="pr-go" aria-hidden="true">${ARROW}</span></button>`;
const pThumb = (v) => v?.scenes?.[0]?.art?.img || '';
pStream.addEventListener('click', (e) => {
  if (!e.target.closest('[data-goto]') || !V()) return;
  showTab('video'); pScroll.scrollTop = 0;
});
// Messages typed while the Video tab is active
const videoMessage = async (text, fileList) => {
  const v = V();
  pUser(text, fileList);
  if (fileList.length) { S.files.push(...fileList); await wait(350); pBot(`<p>Added ${esc(fileList.length === 1 ? fileList[0].name : fileList.length + ' files')} as a reference. Tell me which scene should use it.</p>`); if (!text) return; }
  if (v.finalizing) { pBot('<p>The final video is rendering. Please wait until it finishes.</p>'); return; }
  if (!vidReady(v) && /^(generate video|render video|render final video|looks good|proceed|go ahead)$/i.test(text.trim())) { generateVideo(); return; }
  const list = scenesIn(text, v.scenes.length);
  if (!list.length && /\b(music|track|song|soundtrack)\b/i.test(text)) { await changeMusic(text); return; }
  const gk = globalKind(text); if (gk && !scenesIn(text, v.scenes.length).length) { await wait(350); confirmGlobal(text, gk, list); return; }
  if (!list.length && /^(thanks|thank you|great|perfect|looks good|love it|nice|ok(ay)?)\b/i.test(text)) { await wait(350); pBot(vidReady(v) ? '<p>Glad it works. Your video is ready.</p>' : '<p>Great. Hit Generate video when you’re ready.</p>'); return; }
  if (!list.length && v.made && /\b(re-?generate|generate)\b.*\b(again|video|whole)\b|\bre-?generate\b/i.test(text)) { generateVideo(); return; }
  if (!list.length) { await wait(350); askWhich(text); return; }
  applyTo(list, text);
};
