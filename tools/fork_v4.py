# Version 4: builds version-4.html from script-right.html (Version 2), with the chat back on the left.
#   python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py      (run all three after every change)
# Wide screens: [ chat ] [ player + thumbnails | script ], the same layout as Version 2.
# Version 4 only (patched here, so Versions 2 and 3 keep their version history):
#   · No version names anywhere. There is the video, and the video with edits that aren't in it yet.
#   · Generate video lives in a strip on top of the chat input, shown only when there is something to generate.
#   · The player has a strip at the top instead of the Draft tag: still frames before the first video,
#     "Script edited" on a scene changed since the video was generated. Unchanged scenes show no strip.
#   · Download stays on while edits are pending: it downloads the last generated video.
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(root,'script-right.html')).read()
def rep(a,b):
    global s
    assert s.count(a)==1, ('v4 patch not found once', a[:120], s.count(a))
    s=s.replace(a,b)

# ── The player strip: per scene, from what was last generated
rep("""      const notice = (() => { const t = vvTag(v, early ? '' : pendingSceneLabel(v, sc)); return t && t.word ? t : ''; })();""",
    """      const notice = early || v.finalizing ? '' : vsNote(v, i);   // Version 4: a strip, not a Draft tag""")
rep("""${notice?`<span class="vv-prev vv-prev-only vv-draft"><span class="vv-prev-b" tabindex="0" aria-describedby="vvpt${i}"><span class="vv-dt">Draft</span></span><span class="vv-prev-tip" id="vvpt${i}" role="tooltip">${esc(early ? '' : pendingSceneLabel(v, sc)) || 'Animation &amp; lip-sync not generated'}</span></span>`:''}""",
    """${notice?`<span class="vv-prev vv-prev-only vs-strip vs-${notice.k}" role="status"><span class="vs-ic" aria-hidden="true">${notice.k === 'edited' ? VV_PEN : VS_INFO}</span><span class="vs-t">${notice.t}</span></span>`:''}""")
rep("""    if (m.style.top !== t) m.style.top = t; if (m.style.left !== l) m.style.left = l; m.style.right = 'auto';""",
    """    if (m.style.top !== t) m.style.top = t; if (m.style.left !== l) m.style.left = l; m.style.right = 'auto'; { const w = vp.offsetWidth - 32 + 'px'; if (m.style.width !== w) m.style.width = w; }   /* Version 4: the strip spans the player */""")

# The strip follows the scene on screen only (Versions 2 and 3 fall back to any scene's tag)
rep("""    const src = vp.querySelector('.vp-l.on .vv-prev') || vp.querySelector('.vp-l .vv-prev');""",
    """    const onL = vp.querySelector('.vp-l.on'), src = onL ? onL.querySelector('.vv-prev') : vp.querySelector('.vp-l .vv-prev');""")
rep("""m._rm = setTimeout(() => { m._rm = 0; if (!document.querySelector('#vp .vp-l .vv-prev')) m.remove(); }, 400); return; }""",
    """m._rm = setTimeout(() => { m._rm = 0; const on = document.querySelector('#vp .vp-l.on'); if (!(on ? on.querySelector('.vv-prev') : document.querySelector('#vp .vp-l .vv-prev'))) m.remove(); }, 400); return; }""")

# ── The header keeps Download and Export only; Generate video moves to the strip above the chat input
rep("""    else if (st.k === 'ready') main = dl(true) + gen('This video is generated. You can generate again after you edit a scene.', true);
    else main = dl(false) + gen();""",
    """    else if (st.k === 'ready') main = dl(true);
    else main = dl(!!st.f);   // edits pending: Download and Export use the last generated video""")
rep("""    if (st.k === 'view') main = st.x?.file ? dl(true) + gen('This version is generated. You can generate again after you edit a scene.', true) : dl(false) + gen();""",
    """    if (st.k === 'view') main = dl(!!st.x?.file);""")
rep("""    else if (st.k === 'busy') main = dl(false) + '<button type="button" class="btn-sm vv-gen" disabled data-tip="Generating the video. You can make another after it finishes." aria-description="Generating the video">Generating…</button>';""",
    """    else if (st.k === 'busy') main = dl(false);""")
# Download with edits pending says what it downloads
rep("""aria-label="${noVid ? (st.k === 'busy' ? `Download video. ${noVid}` : 'Download video. Generate the video to enable download') : 'Download video'}" data-tip="${noVid ? (st.k === 'busy' ? `Download video · ${noVid}` : 'Generate the video to enable download') : 'Download video'}">${VV_DL}</button>`""",
    """aria-label="${noVid ? (st.k === 'busy' ? `Download video. ${noVid}` : 'Download video. Generate the video to enable download') : vsDlTip(v)}" data-tip="${noVid ? (st.k === 'busy' ? `Download video · ${noVid}` : 'Generate the video to enable download') : vsDlTip(v)}">${VV_DL}</button>`""")

# ── Helpers and the strip above the chat input
rep("""  const vvActs = (v, act, count) => {
    renderBoard();   // the storyboard tab follows edits
    vvPlaceActs(); vvMenu(v);""",
    """  // ── Version 4: what changed since the video was generated, per scene
  const VS_INFO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 7.25v3.5"/><circle cx="8" cy="5.1" r=".2" fill="currentColor"/></svg>';
  const vsLast = (v) => (v.vids || []).find(x => x.file) || (v.vids || []).slice(-1)[0] || null;   // the video people have now
  const vsEdited = (v) => { const x = vsLast(v); if (!x) return [];
    return v.scenes.map((sc, i) => { const { note, ...t } = verOf(sc); return JSON.stringify(t) !== JSON.stringify(x.snap[i]) ? i : -1; }).filter(i => i >= 0); };
  const vsNote = (v, i) => {
    if (!(v.vids || []).length) return '';   // before the first video, the loading screen says it (still frames first)
    return vsEdited(v).includes(i) ? { k: 'edited', t: 'Script edited. Generate the video to see this change.' } : '';
  };
  const vsDlTip = (v) => { const n = (v.vids || []).length ? vsEdited(v).length : 0;
    return n ? `Downloads your current video, without your ${n === 1 ? 'edit' : `${n} edits`}` : 'Download video'; };
  const vsGenSync = (v, count) => {
    const wrap = document.querySelector('.p-composer-wrap'), box = document.getElementById('pEditBox'); if (!wrap || !box) return;
    let el = document.getElementById('vsGen');
    if (!el) { el = document.createElement('div'); el.id = 'vsGen'; el.className = 'vs-gen'; el.setAttribute('role', 'status'); el.hidden = true; }
    if (el.nextElementSibling !== box) box.before(el);
    const st = vvState(v), ready = count === v.scenes.length;
    let msg = '';
    if (st && !S.demoBrief && !v.finalizing && st.k !== 'view' && ready) {
      if (!(v.vids || []).length) { if (!(v.finalReady && v.legacy)) msg = 'Your storyboard is ready.'; }
      else { const n = vsEdited(v).length; if (n) msg = `You’ve edited ${n === 1 ? '1 scene' : `${n} scenes`}.`; }
    }
    const h = msg ? `<span class="vs-gen-t">${msg}</span><button type="button" class="btn-sm vs-gen-b" data-genvideo>Generate video</button>` : '';
    if (el._h !== h) { if (h) el.innerHTML = h; el._h = h; }
    el.hidden = true; document.body.classList.remove('vs-gen-on');   // the strip above the chat input is off for now: Generate video is in the tab row
    // the same action at the right end of the tab row, always there on the Storyboard tab (off with a reason when there is nothing to generate)
    let hb = document.getElementById('vsHGen');
    if (!hb) { hb = document.createElement('button'); hb.type = 'button'; hb.id = 'vsHGen'; hb.className = 'btn-sm vv-gen vs-hgen'; }
    if (hb.parentNode !== pTabs) pTabs.appendChild(hb);
    const busy = st?.k === 'busy' || !!v.finalizing;
    const why = msg ? '' : busy ? 'Generating the video. You can make another after it finishes.'
      : !ready ? `Drafting scenes (${count} of ${v.scenes.length} ready). You can generate the video once all scenes are ready.`
      : 'This video is generated. You can generate again after you edit a scene.';
    const label = busy ? 'Generating…' : 'Generate video';
    if (hb.textContent !== label) hb.textContent = label;
    hb.disabled = !!why; if (why) { hb.dataset.tip = why; hb.setAttribute('aria-description', why); } else { delete hb.dataset.tip; hb.removeAttribute('aria-description'); }
    hb.hidden = true;   // Generate video now lives in an action card in the chat
    vsAskSync(v, msg);
    vsFoldSync(v);
  };
  // Generate video as a question in the chat. Asked when the storyboard is first ready, and again after each script edit;
  // after a video is generated nothing is asked until the script is edited again. "Keep editing" waits for the next edit.
  const vsAskSync = (v, msg) => {
    clearTimeout(vsAskSync._t);
    vsAskSync._t = setTimeout(() => {
      if (v !== V()) return;
      const live = pStream.querySelector('.p-ask[data-vsask]:not(.is-done)');
      if (S.demoBrief || !pTabs.querySelector('.p-tab[data-tab="video"]')) msg = '';   // only once the first storyboard is made
      if (!msg) { live?.closest('.p-bot')?.remove(); return; }   // generating or nothing to generate: an unanswered question goes away
      if (pStream.querySelector('.p-task.busy') || v.scenes.some(sc => sc.state !== 'idle')) { vsAskSync(v, msg); return; }   // after the work and its reply
      const sig = genSig(v), edited = msg.startsWith('You’ve');
      // after the first video, an edit asks to regenerate the storyboard first, then to update the video
      const stage = edited && v._sbSig !== sig ? 'sb' : 'vid', key = sig + '#' + stage;
      if (live) { if (live.dataset.key === key) return; live.closest('.p-bot')?.remove(); }   // edited since: ask again at the bottom
      else if (v._askSig === key) return;   // already answered for this script
      const again = !!live || !!v._askSig;
      const Q = stage === 'sb'
        ? ['Regenerate the storyboard?', `${msg} Regenerate the storyboard to include your edits, or keep editing.`, 'Regenerate storyboard', 'data-vsregen']
        : edited ? ['Update the video?', 'Your storyboard is updated. Generate the video again to include your edits, or keep editing.', 'Generate video', 'data-vsgen']
        : ['Generate the video?', again ? 'You’ve edited the script. Generate the video now, or keep editing.' : 'Your storyboard is ready. Generate the video now, or keep editing the script first.', 'Generate video', 'data-vsgen'];
      const card = pBot(`<div class="p-ask" data-vsask><div class="pa-tx"><p class="pa-q">${Q[0]}</p><p class="pa-s"></p></div><div class="pa-act"><button type="button" class="btn-line" data-vskeep>Keep editing</button><button type="button" class="btn-sm" ${Q[3]}>${Q[2]}</button></div></div>`);
      card.querySelector('.pa-s').textContent = Q[1]; card.querySelector('.p-ask').dataset.key = key;
      const close = () => { v._askSig = key; const a = card.querySelector('.p-ask'); a.classList.add('is-done'); a.querySelectorAll('button').forEach(b => { b.disabled = true; }); };
      card.querySelector('[data-vskeep]').addEventListener('click', () => { close(); pUser('Keep editing'); pInput.focus(); });
      card.querySelector('[data-vsgen]')?.addEventListener('click', close);
      card.querySelector('[data-vsregen]')?.addEventListener('click', () => { close(); vsRegenBoard(v); });
    }, 120);
  };
  // Regenerate the storyboard: the edited scenes rebuild (simulated), then the video question follows
  const vsRegenBoard = async (v) => {
    const idx = vsEdited(v); pUser('Regenerate storyboard'); stopVideo();
    const row = workRow('Regenerating your storyboard…'); row.set('Rewriting the edited scenes…');
    idx.forEach(i => { v.scenes[i].state = 'layout'; v.scenes[i]._layAt = performance.now(); }); renderThumbs(); renderPlayer(); renderCard(true);
    await wait(1400); if (!alive(v)) return; row.set('Laying out the scenes…');
    await wait(1200); if (!alive(v)) return;
    idx.forEach(i => { v.scenes[i].state = 'idle'; }); v._sbSig = genSig(v);
    row.done('Storyboard updated');
    pBot(`<p>Your storyboard is updated with your edits.</p>${pResult({ img: pThumb(v), title: 'Storyboard', meta: `${idx.length === 1 ? '1 scene' : `${idx.length} scenes`} updated · Just now`, attrs: 'data-tabgo="video"' })}`);
    renderThumbs(); renderPlayer(); renderCard(true);
  };
  // ── Video stage: after Generate video, the card folds down to its tab row and the video takes its place.
  //    The chevron at the right end of the tab row moves the card up (storyboard) and down (video) again.
  const VS_CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10l4-4 4 4"/></svg>';
  const vsWide = () => matchMedia('(min-width:901px)').matches;
  const vsFoldSync = (v) => {
    let fb = document.getElementById('vsFold');
    if (!fb) { fb = document.createElement('button'); fb.type = 'button'; fb.id = 'vsFold'; fb.className = 'vv-act vs-fold'; fb.innerHTML = VS_CHEV; }
    if (fb.parentNode !== pTabs || pTabs.lastElementChild !== fb) pTabs.appendChild(fb);
    const st = v && vvState(v), on = !!(v && v.vsStage);
    const label = on ? 'Show storyboard' : 'Show video only';
    if (fb.dataset.tip !== label) { fb.dataset.tip = label; fb.setAttribute('aria-label', label); }
    fb.setAttribute('aria-expanded', String(!on)); fb.classList.toggle('up', on);
    fb.hidden = !v || !st || !!S.demoBrief || !vsWide() || !((v.vids || []).length || st.k === 'busy' || v.finalizing || on);
    const want = on && !S.demoBrief && vsWide();
    if (!vsAnim && document.body.classList.contains('vs-stage') !== want) document.body.classList.toggle('vs-stage', want);
  };
  let vsAnim = false;
  const vsStageSet = (on) => {
    const v = V(); if (!v || vsAnim) return; on = !!on && vsWide();
    if (on === !!v.vsStage && document.body.classList.contains('vs-stage') === on) return;
    if (on) { v.view = null; showTab('video'); }
    const card = pTabs.closest('.p-card'), stick = () => document.querySelector('#paneVideo .v7-sticky');
    const ease = 'cubic-bezier(.4,0,.2,1)', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const done = () => { v.vsStage = on; vsAnim = false; vsFoldSync(v); requestAnimationFrame(() => dispatchEvent(new Event('resize'))); };
    if (still || !card) { done(); return; }
    vsAnim = true;
    // where the card's top ends up when it is down
    const top0 = card.getBoundingClientRect().top;
    let downTop;
    if (document.body.classList.contains('vs-stage')) downTop = pTabs.getBoundingClientRect().top;   // already down: measure as it is
    else { document.body.classList.add('vs-stage'); downTop = pTabs.getBoundingClientRect().top; document.body.classList.remove('vs-stage'); }
    const d = downTop - top0;
    if (on) {   // 1) the whole card slides down, 2) the video fades in where the card was
      // the video starts to show while the card is still on its way down, so there is no empty moment
      document.body.classList.add('vs-going');
      const dur = 560, an = card.animate([{ transform: 'none' }, { transform: `translateY(${d}px)` }], { duration: dur, easing: ease });
      setTimeout(() => {
        const m = new DOMMatrixReadOnly(getComputedStyle(card).transform), y = m.m42;   // where the card is now
        an.cancel(); v.vsStage = true; document.body.classList.add('vs-stage'); document.body.classList.remove('vs-going');
        const rest = dur * 0.4;
        pTabs.animate([{ transform: `translateY(${y - d}px)` }, { transform: 'none' }], { duration: rest, easing: 'ease-out' });
        stick()?.animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 360, easing: 'ease-out' });
        setTimeout(done, rest);
      }, dur * 0.6);
    } else {   // 1) the video fades out, 2) the whole card slides back up from where its top showed
      const s = stick(), go = () => {
        v.vsStage = false; document.body.classList.remove('vs-stage');
        card.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 560, easing: ease }).finished.then(done);
      };
      if (s) s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(a => { go(); requestAnimationFrame(() => s.getAnimations().forEach(x => x.cancel())); }); else go();
    }
  };
  pTabs.addEventListener('click', (e) => {   // while the card is down, a click anywhere on it brings it back up
    if (!document.body.classList.contains('vs-stage') || e.target.closest('#vsFold')) return;
    vsStageSet(false);
  }, true);
  document.addEventListener('click', (e) => { if (!e.target.closest?.('#vsFold')) return; const v = V(); if (v) vsStageSet(!v.vsStage); });
  addEventListener('resize', () => { const v = V(); if (v) vsFoldSync(v); });
  document.addEventListener('click', (e) => { if (!e.target.closest?.('#vsGen [data-genvideo], #vsHGen, [data-vsgen]')) return; const v = V(); if (!v || v.finalizing) return;
    v.view = null; showTab('video'); vsStageSet(true); generateVideo(); });
  const vvActs = (v, act, count) => {
    renderBoard();   // the storyboard tab follows edits
    vvPlaceActs(); vvMenu(v); vsGenSync(v, count);""")

# At the project brief (before Proceed) there is nothing to generate: the strip hides
rep("""if (S?.demoBrief) { vvActEl().remove(); document.querySelector('.vv-banner')?.classList.add('vv-off'); return; }""",
    """if (S?.demoBrief) { vvActEl().remove(); document.querySelector('.vv-banner')?.classList.add('vv-off'); const g = document.getElementById('vsGen'); if (g) { g.hidden = true; g._h = ''; } document.body.classList.remove('vs-gen-on'); return; }""")

rep("""    const v = S.video; v.demo = true; v.status = 'preview'; v.finalReady = false; S.demoBrief = true;""",
    """    const v = S.video; v.demo = true; v.status = 'preview'; v.finalReady = false; S.demoBrief = true;
    { const g = document.getElementById('vsGen'); if (g) { g.hidden = true; g._h = ''; } document.body.classList.remove('vs-gen-on'); }   // Version 4: no Generate strip before Proceed""")
rep("""    if (st && !S.demoBrief && !v.finalizing""", """    if (st && !S.demoBrief && pTabs.querySelector('[data-tab="video"]') && !v.finalizing""")

# ── Download and Export live in a ••• menu in the player's controls, not above the script
rep("""data-full aria-label="Full screen" title="Full screen">${FULL}</button>""",
    """data-full aria-label="Full screen" title="Full screen">${FULL}</button>${vsMenu(v)}""")
rep("""  const vvActs = (v, act, count) => {
    renderBoard();""",
    """  function vsMenu(v) {   // Version 4: the player's ••• menu (Download, Export to Vyond Studio)
    const st = vvState(v); if (!st) return '';
    const has = st.k === 'ready' || (st.k === 'view' && !!st.x?.file) || (st.k === 'preview' && !!st.f);
    const noVid = has ? '' : st.k === 'busy' ? 'The video is still generating' : 'Generate the video to enable download';
    const noExp = has ? (v.exporting ? 'Currently exporting video, try again later' : '') : st.k === 'busy' ? 'The video is still generating' : 'Generate the video to enable export';
    const dlTip = noVid || (st.k === 'preview' ? vsDlTip(v) : '');
    const tip = (id, x) => x ? `<span class="vm-tip" id="${id}" role="tooltip">${esc(x)}</span>` : '';
    return `<div class="vp-more"><button type="button" class="vp-btn sm" data-more aria-label="More options" aria-haspopup="true" aria-expanded="${!!v.menu}" title="More options">${MORE}</button>`
      + `<div class="vp-menu" role="menu" ${v.menu ? '' : 'hidden'}>`
      + `<button type="button" role="menuitem" data-vsdl ${noVid ? 'aria-disabled="true"' : ''} data-tip="${esc(noVid)}" ${dlTip ? 'aria-describedby="vsTipDl"' : ''}>Download${tip('vsTipDl', dlTip)}</button>`
      + `<button type="button" role="menuitem" data-vsexp ${noExp ? 'aria-disabled="true"' : ''} data-tip="${esc(noExp)}" ${noExp ? 'aria-describedby="vsTipEx"' : ''}>Export to Vyond Studio<span class="vm-beta">Beta</span>${tip('vsTipEx', noExp)}</button>`
      + `</div></div>`;
  }
  document.addEventListener('click', (e) => {
    const it = e.target.closest?.('#vp .vp-menu [data-vsdl], #vp .vp-menu [data-vsexp]'); if (!it) return;
    e.stopPropagation(); e.preventDefault(); const v = V(); if (!v) return;
    if (it.getAttribute('aria-disabled') === 'true') { if (it.dataset.tip) toast(it.dataset.tip); return; }
    v.menu = false; renderPlayer();
    const st = vvState(v), x = st?.x?.file ? st.x : st?.f;
    if (it.hasAttribute('data-vsdl')) { if (x) vvDownload(v, x); else downloadVideo(); return; }
    if (x) vvExport(v, x); else if (v.exporting) toast('Currently exporting video, try again later'); else if (v.legacy) offerRegenerate(); else exportVideo();
  }, true);
  const vvActs = (v, act, count) => {
    renderBoard();""")

# The loading screen says what comes next: still frames first, then the video adds motion and voice
rep("""<span class="aurora-message">${esc(msg)}</span></div></div>`;""",
    """<span class="aurora-message">${esc(msg)}</span>${(v.vids || []).length ? '' : '<span class="aurora-sub">You’ll see still frames first. Generate the video to add motion and voice.</span>'}</div></div>`;""")

# ── Before the first video the player steps through still frames like slides: ‹ 1 / 16 ›, no play or timeline
rep("""        <div class="vp-bar">
          <button type="button" class="vp-btn" data-play""",
    """        <div class="vp-bar${vsSlides(v) ? ' vs-slides' : ''}">${vsSlides(v) ? vsNav(v) : ''}
          <button type="button" class="vp-btn" data-play""")
rep("""  function vsMenu(v) {""",
    """  function vsSlides(v) { return !!v && !(v.vids || []).length && !(v.finalReady && v.legacy); }   // Version 4: no video yet
  function vsNav(v) {
    const n = v.scenes.length, i = Math.max(0, Math.min(n - 1, v.sel || 0));
    const ch = (d) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    return `<div class="vs-nav" role="group" aria-label="Scenes"><button type="button" class="vp-btn sm" data-vsstep="-1" aria-label="Previous scene" title="Previous scene" ${i ? '' : 'disabled'}>${ch('M10 3.5L5.5 8l4.5 4.5')}</button>`
      + `<span class="vs-count" aria-live="polite">${i + 1} / ${n}</span>`
      + `<button type="button" class="vp-btn sm" data-vsstep="1" aria-label="Next scene" title="Next scene" ${i < n - 1 ? '' : 'disabled'}>${ch('M6 3.5L10.5 8 6 12.5')}</button></div>`;
  }
  document.addEventListener('click', (e) => {   // still frames don't play: a click on the picture does nothing
    const t = e.target, v = V(); if (!v || !vsSlides(v) || !t.closest?.('#vp') || t.closest('.vp-bar, .vp-editbtn, .vp-segs, .v5-solo, .vp-cover')) return;
    e.stopPropagation();
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('#vp [data-vsstep]'); if (!b) return;
    e.stopPropagation(); e.preventDefault(); const v = V(); if (!v || b.disabled) return;
    const i = Math.max(0, Math.min(v.scenes.length - 1, (v.sel || 0) + +b.dataset.vsstep));
    setPlaying(false); v.solo = null; selectScene(i, { still: true }); renderPlayer();
    document.querySelector(`#vp [data-vsstep="${b.dataset.vsstep}"]`)?.focus();
  }, true);
  function vsMenu(v) {""")

# ── Video view / storyboard view: two tabs (Video · Storyboard) instead of a switch at the right end of the tab row
rep("""    pTabs.querySelectorAll('.p-tab').forEach(t => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', on); });""",
    """    { const eff = name; pTabs.querySelectorAll('.p-tab').forEach(t => { const on = t.dataset.tab === eff; t.setAttribute('aria-selected', on); }); }""")
rep("""    const t = e.target.closest('.p-tab'); if (t) { showTab(t.dataset.tab); return; }""",
    """    const t = e.target.closest('.p-tab'); if (t) {
      const k = t.dataset.tab, v = S?.video;
      if (v && (k === 'video' || k === 'board')) { const want = k === 'board' ? 'board' : null, ch = (v.view || null) !== want; v.view = want; showTab('video'); if (ch) { renderThumbs(); vvFade(want ? sbPane() : paneVideo); } return; }
      showTab(k); return; }""")
rep("""      if (n.previousElementSibling !== vt) vt.after(n);""",
    """      if (n.previousElementSibling !== vt) vt.after(n);
      pTabs.querySelector('.p-tab[data-tab="board"]')?.remove();   // Version 4: one Storyboard tab holds the player and the script""")

# ── One tab, called Storyboard: the player plus a panel that switches between Script and Characters and audio,
#    with the storyboard's Export menu on the right of those tabs
rep("""data-tab="video"><span class="p-tab-l">Video<span class="p-draft">""", """data-tab="video"><span class="p-tab-l">Storyboard<span class="p-draft">""")
rep("""    const tab='script';
    el.innerHTML=`<div class="v10-script-head">""", """    const tab=v.cardTab==='music'?'music':'script';
    el.innerHTML=`<div class="v10-script-head">""")
rep("""<div class="v10-tabs" role="tablist" aria-label="Script, characters and music"><button type="button" role="tab" class="v10-tab" data-cardtab="script" aria-selected="${tab==='script'}">Script</button><button type="button" role="tab" class="v10-tab" data-cardtab="music" aria-selected="${tab==='music'}">Characters and music</button></div><button type="button" ${tab==='script'?'':'hidden'} class="v10-dl has-tip" data-boardexport aria-label="Download storyboard"><span class="tip" role="tooltip">Download storyboard</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v7.5M4.75 7 8 10.25 11.25 7M3 13h10"/></svg></button></div>""",
    """<div class="v10-tabs" role="tablist" aria-label="Script, characters and audio"><button type="button" role="tab" class="v10-tab" data-cardtab="script" aria-selected="${tab==='script'}">Script</button><button type="button" role="tab" class="v10-tab" data-cardtab="music" aria-selected="${tab==='music'}">Characters and audio</button></div>${vsExpHTML(v)}</div>""")
rep("""aria-label="Characters and music" ${tab==='music'?'':'hidden'}></div>`;""", """aria-label="Characters and audio" ${tab==='music'?'':'hidden'}></div>`;""")
rep("""  function vsSlides(v) {""", """  function vsExpHTML(v) {   // Version 4: the storyboard's Export menu, at the right of the Script / Characters and audio tabs
    const st = vvState(v), has = !!st && (st.k === 'ready' || (st.k === 'view' && !!st.x?.file) || (st.k === 'preview' && !!st.f));
    const why = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video first') : v.exporting ? 'Currently exporting video, try again later' : '';
    return `<div class="vv-dl vs-exp"><button type="button" class="vv-act" data-vsexpbtn aria-haspopup="menu" aria-expanded="${!!v.vsExpOpen}" aria-label="Export storyboard" data-tip="Export storyboard">${VV_EXP}</button>`
      + `<div class="vv-dlmenu" role="menu" aria-label="Export" ${v.vsExpOpen ? '' : 'hidden'}>`
      + `<button type="button" role="menuitem" data-vvexpnow ${why ? `aria-disabled="true" title="${why}"` : ''}>${VV_EXP}<span>Export to Vyond Studio (Beta)</span></button>`
      + `<button type="button" role="menuitem" data-vvscript>${VV_GRID}<span>Export storyboard</span></button></div></div>`;
  }
  document.addEventListener('click', (e) => {   // opens and closes that menu; its items are handled with the rest of the export buttons
    const v = V(); if (!v) return;
    const b = e.target.closest?.('[data-vsexpbtn]');
    if (b) { e.stopPropagation(); v.vsExpOpen = !v.vsExpOpen; renderCard(true); if (v.vsExpOpen) document.querySelector('#vCard .vs-exp [role="menuitem"]')?.focus(); return; }
    if (v.vsExpOpen) { const off = e.target.closest?.('#vCard .vs-exp [aria-disabled="true"]'); if (off) { e.stopPropagation(); toast(off.title); }
      v.vsExpOpen = false; setTimeout(() => renderCard(true)); }
  }, true);
  function vsSlides(v) {""")

# ── The script panel also lists each scene's on-screen text, one bullet per line
rep("""`<p${scriptIn}>${esc(spokenOf(shown.script))}</p>`}</div></div></div>`;""",
    """`<p${scriptIn} class="vs-say">${esc(spokenOf(shown.script))}</p>${vsOst(shown)}`}</div></div></div>`;""")
rep("""  function vsSlides(v) {""", """  function vsOst(ver) {   // Version 4: on-screen text under the script
    const li = (ver?.onscreen || '').split(/\\s*[\\n|]\\s*/).filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('');
    return li ? `<ul class="vs-ost" aria-label="On-screen text">${li}</ul>` : '';
  }
  function vsSlides(v) {""")

# ── Script rows follow the latest design: flat rows split by lines, "1  0:00 – 0:10", the active row grey with an orange bar
rep("""<span class="v10-no">${i+1}</span>${['first','audio'].includes(sc.state)?'':`<span class="v10-sep" aria-hidden="true">|</span>${fmtT(startOf(v,i))}`}</button>""",
    """<span class="v10-no">${i+1}</span></button>""")   # no timestamps: scene number only

# ── While the script loads, placeholder rows fill the panel (one per scene) and match the row design
rep("""  const skelRows = () => Array.from({ length: 3 }, () => `<div class="v10-row v10-row-skel" aria-hidden="true"><div class="v10-text">""",
    """  const skelRows = () => Array.from({ length: Math.max(8, V()?.scenes?.length || 0) }, () => `<div class="v10-row v10-row-skel" aria-hidden="true"><div class="v10-meta"><span class="v10-skel vs-skel-h" style="--ld:${ldPhase()}"><i></i></span></div><div class="v10-text">""")

# ── When the script arrives, each row fades and rises in turn (a short stagger down the list) instead of popping in
rep("""      const active=v.sel===i, gen=sc.state!=='idle',""",
    """      const rowIn=scriptAge<700+i*60?` class="vs-in" style="animation-delay:${Math.round(i*60-scriptAge)}ms"`:'';
      const active=v.sel===i, gen=sc.state!=='idle',""")
rep("""style="margin:0;box-shadow:none"><div><div class="v10-meta">""", """style="margin:0;box-shadow:none"><div${rowIn}><div class="v10-meta">""")
rep("""`<p${scriptIn} class="vs-say">""", """`<p class="vs-say">""")

# ── While the video generates, the player shows the loading screen (with the current step), and no controls
rep("""<span class="aurora-message">${esc(msg)}</span>${(v.vids || []).length ? '' :""",
    """<span class="aurora-message">${esc(msg)}</span>${(v.vids || []).length || v.finalizing ? '' :""")
rep("""    if (building) {
      v._auroraMsg = AURORA_MSG[['first', 'audio', 'layout'].find(st => v.scenes.some(sc => sc.state === st))]; v._auroraOut = null;""",
    """    if (building || v.finalizing) {
      v._auroraMsg = v.finalizing ? (v.finalPhase || 'Generating your video') : AURORA_MSG[['first', 'audio', 'layout'].find(st => v.scenes.some(sc => sc.state === st))]; v._auroraOut = null;""")

# ── Chat copy: no version names
rep("""pBot('<p>'+vvSaid(vRec)+' Download it or export it to Vyond Studio with the Download and Export buttons at the top right. If you edit a scene, the player shows a Preview until you generate the video again.</p>""",
    """pBot('<p>Your video is ready. Download it or export it to Vyond Studio from the ••• menu in the player. If you edit a scene, generate the video again to update it.</p>""")

rep('</style></head>', """
/* Version 4: the player strip (still frames / script edited) and the Generate strip on top of the chat input */
#paneVideo .vv-prev.vs-strip.vv-prev-out{display:flex;align-items:center;gap:8px;box-sizing:border-box;padding:6px 12px;border-radius:8px;background:var(--color-background-surface);box-shadow:0 1px 4px rgba(0,0,0,.18);color:var(--color-text-body);font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);pointer-events:none;}
#paneVideo .vs-strip .vs-ic{flex:none;display:grid;width:16px;height:16px;color:var(--color-icon-default);}
#paneVideo .vs-strip .vs-ic svg{width:16px;height:16px;}
#paneVideo .vs-strip .vs-t{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.v7-sticky:has(> .vs-strip) #vp .vp-editbtn{top:56px;}
.vs-gen{display:flex;align-items:center;gap:12px;margin:0;padding:12px 12px 12px 16px;border:1px solid var(--color-border-subtle);border-bottom:0;border-radius:16px 16px 0 0;background:var(--color-background-surface-subtle);color:var(--color-text-body);font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);box-shadow:0 0 4px rgba(0,0,0,.08),0 2px 4px rgba(0,0,0,.12);clip-path:inset(-8px -8px 0 -8px);}   /* one card with the chat input, like a notice on top of it */
body.vs-gen-on .p-composer-wrap > #pEditBox{margin-top:-8px!important;border-top-left-radius:0!important;border-top-right-radius:0!important;clip-path:inset(0 -8px -8px -8px);}   /* no gap: the line between them is the input's top border */
body.vs-gen-on .p-composer-wrap > #pEditBox .p-composer{border-top-left-radius:0!important;border-top-right-radius:0!important;}
.vs-gen[hidden]{display:none;}
.p-tabact:not(.sb-act){display:none!important;}   /* Download and Export are in the player; the storyboard keeps its Export */
#pTabs > .vv-tabview{order:8!important;margin:-8px 0 0 auto!important;height:36px;align-items:center;}
#pTabs > .vv-tabview .vv-seg-b{width:32px;height:20px;}   /* a compact 24px switch, centred on Generate video */
#pTabs > .vv-tabview .vv-seg-b svg{width:14px;height:14px;}
#pTabs > .vv-tabview::after{content:none;}   /* a short divider before Generate video */   /* the view switch: right end of the tab row, then a divider, then Generate */
#pTabs > .vs-hgen{order:9;margin:-8px 0 0 -12px;align-self:flex-start;height:36px;padding:0 12px;border-radius:8px;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:500;}   /* the main action, at the size of the earlier versions */
#pTabs > .vs-hgen:disabled{opacity:1;border:0;background:color-mix(in srgb, var(--color-brand) 30%, transparent);color:var(--color-icon-inverse);cursor:default;}
#pTabs:not(:has(> .vv-tabview:not([hidden]))) > .vs-hgen{margin-left:auto;}
#pTabs:has(.p-tab[data-tab="brief"][aria-selected="true"]) > .vs-hgen{display:none;}
@media (max-width:640px){#pTabs > .vs-hgen{margin-top:-4px;}}
#pTabs > .vs-fold{order:10;margin:-6px 0 0 -12px;align-self:flex-start;width:32px;height:32px;display:grid;place-items:center;border-radius:999px;}   /* move the card down (video only) and up again */
#vp:has(> .aurora-loading:not(.aurora-out)) :is(.vp-ui,.vp-editbtn,.vv-prev){visibility:hidden!important;}   /* no controls until the video has loaded */
body.vs-going #pTabs > :is(.vv-tabview,.vs-hgen){visibility:hidden;}   /* the card going down shows only its tabs */
#pTabs > .vs-fold svg{width:16px;height:16px;transform:rotate(180deg);transition:transform .3s ease;}
#pTabs > .vs-fold.up svg{transform:none;}
#pTabs > .vs-fold[hidden],#pTabs:has(.p-tab[data-tab="brief"][aria-selected="true"]) > .vs-fold{display:none;}
@media (min-width:901px){
  body.vs-stage .p-card{background:transparent;border-color:transparent;box-shadow:none;overflow:visible;}   /* the card folds to its tab row, at the bottom */
  body.vs-stage .p-card > #pScroll{order:1;background:transparent;padding:0 0 16px;overflow:hidden;container-type:size;}
  body.vs-stage .p-card > .vv-banner{display:none;}
  .p-work:has(.p-card){overflow:hidden;}   /* the card can slide below the screen edge */
  body.vs-stage .p-card > #pTabs{order:2;flex:none;height:72px;margin:0 0 -17px;cursor:pointer;background:var(--color-background-surface);border:1px solid var(--color-border-subtle);border-bottom:0;border-radius:16px 16px 0 0;box-shadow:var(--shadow-4);}   /* the card, moved down: only its top shows */
  body.vs-stage #pTabs > .vv-tabview,body.vs-stage #pTabs > .vs-hgen{display:none!important;}   /* no view switch or Generate while it is down */
  body.vs-stage #pTabs > .vs-fold{margin-left:auto;}
  body.vs-stage #paneVideo{display:flex!important;align-items:center;justify-content:center;width:100%;height:100%;}
  body.vs-stage #paneVideo > :not(.v7-sticky){display:none!important;}
  body.vs-stage #vp .vp-editbtn{display:none!important;}   /* no Edit on the generated video */   /* no scene strip, no script: the video only */
  body.vs-stage #paneVideo .v7-sticky{position:relative;display:block;width:min(100cqw,calc(100cqh * 16 / 9));height:auto;padding:0;}   /* as large as fits, at 16:9 */
  body.vs-stage #paneVideo .v7-sticky .vp{max-height:none!important;min-height:0;width:100%!important;height:auto!important;aspect-ratio:16/9;}
}
#paneVideo #vCard .v10-tabs{display:flex!important;}
#paneVideo #vCard > .v10-script-head{display:flex!important;align-items:center;justify-content:space-between;}
#vCard .vs-exp{position:relative;margin-left:auto;}
#vCard .vs-exp .vv-dlmenu{right:0;left:auto;}
#paneVideo #vCard #v10ScriptList{display:flex;flex-direction:column;gap:0!important;padding:0 4px 0 0!important;}
#paneVideo #vCard #v10ScriptList > .v10-row{position:relative;display:flex;flex-direction:column;gap:6px;margin:0!important;padding:16px 12px 16px 16px!important;border:0!important;border-bottom:1px solid var(--color-border-subtle)!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;}
#paneVideo #vCard #v10ScriptList > .v10-row > div{display:flex;flex-direction:column;gap:6px;}
#paneVideo #vCard #v10ScriptList .v10-meta{margin:0!important;min-height:0;}
#paneVideo #vCard #v10ScriptList .vs-skel-h{display:block;width:24px;}
#vThumbs .vt-dur{display:none!important;}   /* no timestamps on the scene thumbnails */
#paneVideo #vCard #v10ScriptList .vs-in{animation:vsRowIn .6s cubic-bezier(.2,.7,.2,1) both;}
@keyframes vsRowIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){#paneVideo #vCard #v10ScriptList .vs-in{animation:none;}}
#paneVideo #vCard #v10ScriptList .v10-row-skel{flex:none;}
#paneVideo #vCard #v10ScriptList > .v10-row.is-active{background:var(--color-background-surface-subtle)!important;}
#paneVideo #vCard #v10ScriptList > .v10-row.is-active::before{content:"";position:absolute;left:0;top:0;bottom:0;width:2px;background:var(--color-brand);}
#paneVideo #vCard #v10ScriptList .v10-time{display:flex;align-items:center;gap:10px;padding:0;background:none;border:0;font-size:var(--font-size-para-sm);line-height:var(--line-height-para-sm);color:var(--color-text-subtle);}
#paneVideo #vCard #v10ScriptList .v10-no{min-width:0;height:auto;padding:0;border-radius:4px;background:none!important;color:var(--color-text-subtle)!important;font-size:var(--font-size-para-sm);line-height:var(--line-height-para-sm);font-weight:400;}
#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-no{background:var(--color-background-surface)!important;color:var(--color-brand)!important;}   /* white on the grey selected row */
#paneVideo #vCard #v10ScriptList .v10-no,#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-no{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;box-sizing:border-box;padding:2px 4px 0;border-radius:4px;background:var(--color-background-surface-tertiary)!important;color:var(--color-text-subtle)!important;font-size:var(--font-size-caption);line-height:var(--line-height-caption);font-variant-numeric:tabular-nums;}   /* the thumbnails' chip shape, on light grey */
#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-no{background:var(--color-background-surface)!important;color:var(--color-brand)!important;}   /* white on the grey selected row */
#paneVideo #vCard #v10ScriptList .v10-row-skel > .v10-text > .v10-skel{display:flex;flex-direction:column;gap:8px;width:100%;}
#paneVideo #vCard #v10ScriptList .vs-skel-h,#paneVideo #vCard #v10ScriptList .vs-skel-h i{width:20px!important;height:20px!important;border-radius:4px;}
#paneVideo #vCard #v10ScriptList .vs-range{color:var(--color-text-subtle)!important;}
#paneVideo #vCard #v10ScriptList .v10-text p,#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-text p{margin:0;padding:0;font-size:var(--font-size-para);line-height:var(--line-height-para);color:var(--color-text-subtle);}
#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-text p{color:var(--color-text-heading);}
#paneVideo #vCard #v10ScriptList .v10-text p.vs-say,#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-text p.vs-say{position:relative;padding-left:20px;}   /* the spoken script, braced by large quote marks */
#paneVideo #vCard #v10ScriptList .v10-text p.vs-say::before{content:"“";position:absolute;left:0;top:0;font-family:Georgia,"Times New Roman",serif;font-size:var(--font-size-display);line-height:var(--line-height-display);font-weight:400;color:var(--color-text-disabled);}
#paneVideo #vCard #v10ScriptList .v10-text p.vs-say::after{content:"”";display:inline-block;height:0;margin-left:2px;font-family:Georgia,"Times New Roman",serif;font-size:var(--font-size-display);line-height:0;font-weight:400;color:var(--color-text-disabled);vertical-align:-14px;}
#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-text p.vs-say::before,#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-text p.vs-say::after{color:var(--color-brand);}   /* quote marks: light grey, orange on the selected scene */
#vCard .vs-ost{margin:12px 0 0;padding:0 0 0 20px;list-style:disc;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-body);}   /* on-screen text, no title */
#vCard .vs-exp > .vv-act{flex:none;width:32px;height:32px;padding:0;display:grid;place-items:center;border:0;border-radius:8px;background:transparent;color:var(--color-icon-default);cursor:pointer;}
#vCard .vs-exp > .vv-act svg{width:20px;height:20px;}
#vCard .vs-exp > .vv-act:hover,#vCard .vs-exp > .vv-act[aria-expanded="true"]{background:var(--color-background-surface-subtle);}
#vCard .vs-exp > .vv-act:focus-visible{outline:2px solid var(--color-brand);outline-offset:1px;}
#vp .vp-bar.vs-slides > :not(.vs-nav):not(.vp-sp){display:none;}   /* no full screen or ••• menu before the first video */   /* still frames: step through scenes like slides */
#vp .vp-ui:has(.vs-slides) .vp-segs{display:none;}
#vp .vp-bar.vs-slides{position:relative;}
#vp .vs-nav{display:flex;align-items:center;gap:4px;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);}   /* centred in the bar, like slides */
#vp .vs-nav .vp-btn:disabled{opacity:.4;cursor:default;}
#vp .vs-count{min-width:56px;text-align:center;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);font-variant-numeric:tabular-nums;}
.aurora-content .aurora-sub{margin-top:-8px;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}   /* Download and Export are in the player's ••• menu */
.vs-gen-t{flex:1;min-width:0;}
.vs-gen .vs-gen-b{flex:none;}
.vs-gen-b:hover{background:var(--color-brand-hover);}
body.vs-gen-on #pEditBox{position:relative;}
</style></head>""")

# ── Chat stream, after Canva's AI chat: each turn is "you → Turbo working → result"
#   · your messages are right-aligned tinted bubbles; Turbo's replies are plain text
#   · a task is one line (orb, title, current step) that folds to "✓ Done ›" with its steps and notes inside
#   · results are cards that open the tab; the brief's question is a card with options; tips move to the composer
rep("""  const workRow = (label) => {
    const el = document.createElement('div'); el.className = 'p-wrow busy'; el.setAttribute('role', 'status');
    el.innerHTML = `<span class="wr-ic">${SPARK}</span><span class="wr-t"></span><span aria-hidden="true">•</span><span class="wr-s">0s</span>`;
    el.querySelector('.wr-t').textContent = label;
    pStream.appendChild(el); pScrollDown(); pendBusy();
    const t0 = Date.now(), sec = el.querySelector('.wr-s');
    const iv = setInterval(() => { if (!el.isConnected) return clearInterval(iv); sec.textContent = `${Math.round((Date.now() - t0) / 1000)}s`; }, 250);
    return { set: (text) => { el.querySelector('.wr-t').textContent = text; }, done: (text) => { clearInterval(iv); el.classList.remove('busy'); el.classList.add('done'); el.querySelector('.wr-ic').innerHTML = CHECK; el.querySelector('.wr-t').textContent = text; sec.textContent = `${Math.max(1, Math.round((Date.now() - t0) / 1000))}s`; setTimeout(pendBusy); } };
  };""",
"""  const PT_CHEV = '<svg class="pt-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  const workRow = (label) => {   // Version 4: one task line: orb + title + current step, folding to "✓ Done ›" with the steps inside
    const el = document.createElement('div'); el.className = 'p-task busy'; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="pt-live"><span class="pt-ld" aria-hidden="true">${SPARK}</span><span class="pt-tx"><b class="pt-t"></b><small class="pt-s"></small></span></div>`;   // the original spinning spark
    el.querySelector('.pt-t').textContent = label;
    const steps = [], notes = [], said = [];
    // Turbo's plain replies just before the task ("Okay, working on it…") fold into it once the output is ready
    for (let m = pStream.lastElementChild; m && m.classList.contains('p-bot') && !m.querySelector('button,a,input'); m = m.previousElementSibling) said.unshift(m);
    pStream.appendChild(el); pScrollDown(); pendBusy();
    return {
      set: (text) => { if (el.classList.contains('busy')) { steps.push(text); el.querySelector('.pt-s').textContent = text; } },
      note: (text) => { notes.push(text); },
      done: (text) => {
        el.classList.remove('busy'); el.classList.add('done'); el.removeAttribute('role');
        const msgs = said.filter(m => m.isConnected).map(m => { const x = m.textContent.trim(); m.remove(); return x; }).filter(Boolean);
        const more = msgs.length + steps.length + notes.length > 0;
        el.innerHTML = (more ? `<button type="button" class="pt-head" aria-expanded="false">` : `<div class="pt-head">`) + `<span class="pt-ic">${CHECK}</span><span class="pt-d"></span>` + (more ? `${PT_CHEV}</button><ul class="pt-steps" hidden>${msgs.map(x => `<li class="pt-note">${esc(x)}</li>`).join('')}${steps.map(x => `<li><span class="pt-ic">${CHECK}</span><span>${esc(x)}</span></li>`).join('')}${notes.map(x => `<li class="pt-note">${esc(x)}</li>`).join('')}</ul>` : `</div>`);
        el.querySelector('.pt-d').textContent = text;
        const h = el.querySelector('button.pt-head'); if (h) h.addEventListener('click', () => { const ul = el.querySelector('.pt-steps'); ul.hidden = !ul.hidden; h.setAttribute('aria-expanded', String(!ul.hidden)); });
        setTimeout(pendBusy);
      } };
  };
  // A result in the chat: a card that opens what was made
  const pResult = (o) => `<button type="button" class="p-result" ${o.attrs}><span class="pr-th">${o.img ? `<img src="${o.img}" alt="">` : (o.icon || '')}</span><span class="pr-tx"><b>${esc(o.title)}</b><small>${esc(o.meta)}</small></span><span class="pr-go" aria-hidden="true">${ARROW}</span></button>`;
  const pThumb = (v) => { const a = v?.scenes?.[0]?.art || {}; return a.img || a.poster || ''; };""")
rep("pStream.querySelector('.p-wrow.busy')", "pStream.querySelector('.p-wrow.busy,.p-task.busy')")

# Storyboard: a titled task with its steps, then a result card
rep("""    const row=workRow('Preparing live preview…');""",
    """    const row=workRow('Building your storyboard…');row.set('Writing the script…');""")
rep("""    await wait(2200);if(!alive(v))return;
    v._scriptAt=performance.now();""",
    """    await wait(2200);if(!alive(v))return;row.set('Adding narration and visuals…');
    v._scriptAt=performance.now();""")
rep("""row.done('Live preview ready');pBot('<p>Your preview is ready. Each scene starts as a static preview. Edit any scene, then generate the final video when you’re happy with the storyboard.</p>');""",
    """row.done('Storyboard ready');pBot(`<p>Your storyboard is ready. Each scene starts as a still preview. Edit any scene, then generate the video when you’re happy with it.</p>${pResult({ img: pThumb(v), title: 'Storyboard', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-tabgo="video"' })}`);""")

# Video: one task, the "Simulated" note folded inside it, then a result card
rep("""const row=workRow('Generating avatar lip-sync…');""", """const row=workRow('Generating your video…');row.set('Generating avatar lip-sync…');""")
rep("""row.done('Video ready');Credits.refresh('generate');/* CREDITS: generating spends credits */pBot('<p>Your video is ready. Download it or export it to Vyond Studio from the ••• menu in the player. If you edit a scene, generate the video again to update it.</p><p>(Simulated: the original presenter motion and footage are shown; no new lip-sync or MP4 was generated.)</p>');""",
    """row.note('Simulated: the original presenter motion and footage are shown; no new lip-sync or MP4 was generated.');row.done('Video ready');Credits.refresh('generate');/* CREDITS: generating spends credits */pBot(`<p>Your video is ready. Download it or export it to Vyond Studio from the ••• menu in the player. If you edit a scene, generate the video again to update it.</p>${pResult({ img: pThumb(v), title: 'Video', meta: `${v.scenes.length} scenes · Just now`, attrs: 'data-goto="video"' })}`);""")

# The project brief: a result card instead of a text link
_old = """<div class="p-links"><button type="button" class="p-link" data-tabgo="brief">Check the project brief${ARROW}</button></div>"""
assert s.count(_old) >= 1
s = s.replace(_old, """${pResult({ icon: DOC, title: 'Project brief', meta: 'Ready to review', attrs: 'data-tabgo="brief"' })}""")

# The sample's brief step: a folded task, the question as a card, the tip moved into the composer
rep("""    pStream.insertAdjacentHTML('beforeend', `<div class="tasks closed"><button type="button" class="tasks-head" aria-expanded="false"><span>Tasks complete</span>${CHEV}</button><ul>${['Thinking...', 'Reviewing...', 'Putting a plan together...', 'Mapping out the tasks...', 'Generating content...', 'Completed'].map(t => `<li>${t}</li>`).join('')}</ul></div>`);
    const tasks = pStream.lastElementChild, head = tasks.querySelector('.tasks-head');
    head.addEventListener('click', () => { const c = tasks.classList.toggle('closed'); head.setAttribute('aria-expanded', !c); });""",
    """    { const r = workRow('Writing the project brief…'); ['Reviewing your request and source video', 'Putting a plan together', 'Writing the brief'].forEach(r.set); r.done('Project brief ready'); }""")
rep("""    pBot('<p>💡Tip: Turbo does best when you enter all your edits in one go!</p>');
    const cta = pBot('<div class="p-cta"><span>Continue without edits?</span><button type="button" class="btn-sm" data-genboard aria-label="Proceed and generate the storyboard" title="Generates the storyboard from this brief">Proceed</button></div>');""",
    """    const cta = pBot('<div class="p-ask"><div class="pa-tx"><p class="pa-q">Generate the storyboard?</p><p class="pa-s">Generate it from this brief now, or keep editing the brief first.</p></div><div class="pa-act"><button type="button" class="btn-line" data-briefkeep>Keep editing</button><button type="button" class="btn-sm" data-genboard>Generate storyboard</button></div></div>');
    const askOff = (off) => { const a = cta.querySelector('.p-ask'); a.classList.toggle('is-done', off); a.querySelectorAll('button').forEach(x => { x.disabled = off; }); };
    cta.querySelector('[data-briefkeep]').addEventListener('click', () => {
      askOff(true); pUser('Keep editing'); pInput.focus();
      // once they've sent an edit to the brief, the same question comes back at the bottom
      const again = () => { if (!S.demoBrief || !cta.isConnected) return; askOff(false); pStream.appendChild(cta); pScrollDown(); };
      const kept = pStream.lastElementChild, mo = new MutationObserver(() => { if (![...pStream.children].some(c => c.classList.contains('p-user') && kept.compareDocumentPosition(c) & 4)) return; mo.disconnect(); setTimeout(again, 1500); });
      mo.observe(pStream, { childList: true });
    });""")
rep("""      pUser('Proceed');
      pBot('<p>Okay, working on the storyboard now.</p>');""",
    """      askOff(true); pInput.placeholder = 'What’s next?';
      pUser('Proceed');
      pBot('<p>Okay, working on the storyboard now.</p>');""")
rep("""    pInput.placeholder = 'What’s next?';
  };
  pStream.addEventListener('click', (e) => { const b = e.target.closest('[data-tabgo]');""",
    """    pInput.placeholder = 'Describe all your edits in one go…';   // the tip, where you type
  };
  pStream.addEventListener('click', (e) => { const b = e.target.closest('[data-tabgo]');""")

rep('</style></head>', """
/* Version 4 chat stream */
.p-user{align-items:flex-end;}
.p-user .p-bubble{align-self:flex-end;max-width:85%;padding:10px 16px;border-radius:16px 16px 4px 16px;background:var(--color-brand-tint);color:var(--color-text-heading);}
.p-task{display:flex;flex-direction:column;gap:6px;animation:rise .2s ease-out;}
.p-task .pt-live{display:flex;align-items:center;gap:10px;}
.p-task .pt-ld{flex:none;display:grid;place-items:center;width:20px;height:20px;color:var(--color-brand);}
.p-task .pt-ld svg{width:16px;height:16px;animation:spin 2.4s linear infinite;}
.p-task .pt-tx{display:flex;flex-direction:column;min-width:0;}
.p-task .pt-t{font-weight:400;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-body);}   /* the same type as the step line and the done line */
.p-task .pt-s{font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
.p-task .pt-s:empty{display:none;}
.p-task .pt-head{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:0;border:0;background:none;font:inherit;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
.p-task button.pt-head{cursor:pointer;}
.p-task button.pt-head:hover{color:var(--color-text-body);}
.p-task button.pt-head:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;border-radius:4px;}
.p-task .pt-ic{flex:none;display:grid;width:14px;height:14px;color:var(--color-success);}
.p-task .pt-ic svg{width:14px;height:14px;}
.p-task .pt-chev{width:12px;height:12px;transition:transform .15s;}
.p-task .pt-head[aria-expanded="true"] .pt-chev{transform:rotate(90deg);}
.p-task .pt-steps{list-style:none;margin:0;padding:0 0 0 6px;border-left:1px solid var(--color-border-subtle);margin-left:6px;display:grid;gap:6px;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
.p-task .pt-steps[hidden]{display:none;}
.p-task .pt-steps li{display:flex;align-items:center;gap:6px;padding-left:6px;}
.p-task .pt-steps .pt-ic{color:var(--color-text-subtle);}
.p-task .pt-steps .pt-note{display:block;color:var(--color-text-subtle);}
.p-wrow.done .wr-ic{color:var(--color-success);}
.p-result{display:flex;align-items:center;gap:12px;width:100%;max-width:320px;padding:8px 12px 8px 8px;border:1px solid var(--color-border-subtle);border-radius:12px;background:var(--color-background-surface);text-align:left;font:inherit;cursor:pointer;}
.p-result:hover{border-color:var(--color-border-hover);background:var(--color-background-surface-hover);}
.p-result:focus-visible{outline:2px solid var(--color-brand);outline-offset:2px;}
.p-result .pr-th{flex:none;display:grid;place-items:center;width:64px;height:36px;border-radius:8px;overflow:hidden;background:var(--color-background-surface-tertiary);color:var(--color-icon-default);}
.p-result .pr-th img{width:100%;height:100%;object-fit:cover;}
.p-result .pr-th svg{width:16px;height:16px;}
.p-result .pr-tx{flex:1;min-width:0;display:flex;flex-direction:column;}
.p-result .pr-tx b{font-weight:500;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-heading);}
.p-result .pr-tx small{font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
.p-result .pr-go{flex:none;display:grid;width:16px;height:16px;color:var(--color-icon-default);}
.p-result .pr-go svg{width:16px;height:16px;}
.p-ask{display:flex;flex-direction:column;gap:12px;padding:12px 16px;border:1px solid var(--color-border-subtle);border-radius:12px;background:var(--color-background-surface);}   /* an action card: question, one line of context, the button at the bottom right */
.p-ask .pa-tx{display:flex;flex-direction:column;gap:2px;}
.p-ask .pa-q{margin:0;font-weight:500;color:var(--color-text-heading);}
.p-ask .pa-s{margin:0;font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
.p-ask .pa-act{display:flex;justify-content:flex-end;gap:8px;}
.p-ask .pa-act .btn-sm{white-space:nowrap;}
@media (prefers-reduced-motion: reduce){.p-task .pt-ld svg{animation:none;}}
/* Only the Project brief / Storyboard card is a card: the header, left nav, chat and page around it are all white */
@media (min-width:901px){
  .p-main,.p-top,.navbar,.navbar .nav-main,.p-chat{background:var(--color-background-surface)!important;}
  .p-chat{border:0!important;border-radius:0!important;box-shadow:none!important;}
  body:not(.vs-stage) .p-work .p-card{border:1px solid var(--color-border-subtle)!important;border-radius:16px!important;overflow:hidden;background:var(--color-background-surface)!important;}
  body.vs-stage .p-work .p-card{border:0!important;border-radius:0!important;box-shadow:none!important;background:var(--color-background-surface)!important;}   /* the stage keeps its own folded card */
}
/* the chat uses two sizes: messages and titles at the message size, everything secondary at the small label size */
#pStream .p-ask .pa-q,#pStream .p-result .pr-tx b,#pStream .p-bubble{font-size:var(--font-size-message);line-height:var(--line-height-message);}
#pStream .p-ask .pa-s,#pStream .p-result .pr-tx small,#pStream .p-task,#pStream .p-task *,#pStream .btn-sm,#pStream .btn-line,#pStream .p-link,#pStream .tile small,#pStream .tile b,#pStream .p-wrow{font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);}
#pStream .p-ask .pa-act :is(.btn-sm,.btn-line){flex:none;height:28px;padding:0 12px;border-radius:8px;white-space:nowrap;}   /* labels stay on one line */
#pStream .p-ask .pa-act{flex-wrap:wrap;}   /* a narrow chat wraps the buttons instead of squeezing them */
/* the chat's plan and scope questions use the same action card: title, details, buttons at the bottom right (primary last) */
#pStream .p-bot:has(.v2-plan-actions .btn-sm){gap:12px;padding:12px 16px;border:1px solid var(--color-border-subtle);border-radius:12px;background:var(--color-background-surface);}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-body{gap:2px;}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-title,#pStream .p-bot:has(.v2-plan-actions .btn-sm) > p:first-child{margin:0;font-size:var(--font-size-message);line-height:var(--line-height-message);font-weight:500;color:var(--color-text-heading);}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-hot .ch-title{color:var(--color-warning);}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) :is(.ch-list,.ch-list li,> p:not(:first-child),.v2-plan-row){font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);color:var(--color-text-subtle);}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-list{margin:0;}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-list b{font-weight:500;color:var(--color-text-body);}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .v2-plan-actions{flex-direction:row-reverse;justify-content:flex-start;margin-top:0;}
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .v2-plan-actions :is(.btn-sm,.btn-line){flex:none;height:28px;padding:0 12px;border-radius:8px;white-space:nowrap;}
</style></head>""")

rep("""    if(!legacy) startAtBrief();
    pInput.placeholder = 'What’s next?';""", """    if(!legacy) startAtBrief(); else pInput.placeholder = 'What’s next?';""")
# ── Storyboard view after a video exists: the player keeps the still frames and the ‹ 1 / 15 › bar; the video stage plays the video
rep("""  function vsSlides(v) { return !!v && !(v.vids || []).length && !(v.finalReady && v.legacy); }   // Version 4: no video yet""",
    """  function vsSlides(v) { return !!v && ((!(v.vids || []).length && !(v.finalReady && v.legacy)) || (matchMedia('(min-width:901px)').matches && !v.vsStage && !v.finalizing)); }   // Version 4: no video yet, or the storyboard view (card up)""")
rep("""      const media = v.demo && !early && (v.finalReady||sc.assetReady) ?""",
    """      const media = !early && vsSlides(v) && ((v.vids || []).length || (v.finalReady && v.legacy)) ? `<img class="vp-media" src="${sc.art.img || sc.art.poster || ''}" alt="">` : v.demo && !early && (v.finalReady||sc.assetReady) ?""")
rep("""        an.cancel(); v.vsStage = true; document.body.classList.add('vs-stage'); document.body.classList.remove('vs-going');""",
    """        an.cancel(); v.vsStage = true; document.body.classList.add('vs-stage'); document.body.classList.remove('vs-going'); renderPlayer();   // the stage plays the video""")
rep("""        v.vsStage = false; document.body.classList.remove('vs-stage');
        card.animate(""",
    """        v.vsStage = false; document.body.classList.remove('vs-stage'); stopVideo(); renderPlayer();   // back to the storyboard's still frames
        card.animate(""")
rep("""      pUser('Proceed');
      pBot('<p>Okay, working on the storyboard now.</p>');
      addVideoTab(); beginPreview(V());""", """      pUser('Generate storyboard');
      pBot('<p>Okay, working on the storyboard now.</p>');
      addVideoTab(); beginPreview(V());""")
# Video view: no Script / Characters and audio tabs above the script (the script shows on its own; the Export button stays at the right)
s = s.replace('</style></head>', '#paneVideo #vCard .v10-script-head .v10-tabs { display: none !important; }\n.v10-script-head { justify-content: flex-end; }\n</style></head>', 1)
# Versions 4 and 5: no video stage. Generating the video doesn't slide the card down; the player in the storyboard
# shows the progress and then the finished video, and the fold button goes
_st = "    const v = V(); if (!v || vsAnim) return; on = !!on && vsWide();"
assert s.count(_st)==1
s = s.replace(_st, "    const v = V(); if (!v || vsAnim) return; on = false;   // Versions 4 and 5: the card never goes down")
_sl = "function vsSlides(v) { return !!v && ((!(v.vids || []).length && !(v.finalReady && v.legacy)) || (matchMedia('(min-width:901px)').matches && !v.vsStage && !v.finalizing)); }"
assert s.count(_sl)==1
s = s.replace(_sl, "function vsSlides(v) { return !!v && !(v.vids || []).length && !(v.finalReady && v.legacy) && !v.finalizing; }   // Versions 4 and 5: still frames only before the first video; then the player plays it")
s = s.replace('</style></head>', '#vsFold { display: none !important; }\n</style></head>', 1)
# Versions 4 and 5: the storyboard preview keeps the full video controls (play, timeline, audio, full screen); the 1 / 15 stepper goes, the thumbnails below already step through scenes
for _x in ["#vp .vp-bar.vs-slides > :not(.vs-nav):not(.vp-sp){display:none;}", "#vp .vp-ui:has(.vs-slides) .vp-segs{display:none;}"]:
    assert s.count(_x) == 1, _x
    s = s.replace(_x, '')
s = s.replace('</style></head>', '#vp .vp-bar.vs-slides .vs-nav { display: none; }\n</style></head>', 1)
s = s.replace('</style></head>', '#vCard .vs-ost { display: none !important; }   /* Version 4: no on-screen text under the script */\n'+'</style></head>', 1)
# Version 4: the brief card's main button reads "Generate preview" (the chat echoes it)
for _a, _b in [('data-genboard>Generate storyboard</button>', 'data-genboard>Generate preview</button>'), ("      pUser('Generate storyboard');", "      pUser('Generate preview');")]:
    assert s.count(_a) == 1, _a
    s = s.replace(_a, _b)
# Version 4: the Storyboard tab is called Video
_a = 'data-tab="video"><span class="p-tab-l">Storyboard<span'
assert s.count(_a) == 1, _a
s = s.replace(_a, 'data-tab="video"><span class="p-tab-l">Video<span')
# Version 4: a "Clips" label beside the Video tab until the first video is generated (the old Draft badge, restyled)
_a = '<span class="p-tab-l">Video<span class="p-draft">Draft</span>'
assert s.count(_a) == 1, _a
s = s.replace(_a, '<span class="p-tab-l">Preview<span class="p-draft">Previewing clips</span>')   # the tab is called Preview
s = s.replace('</style></head>', """#pTabs .p-tab .p-draft:not([hidden]) { display: inline-flex !important; height: auto; margin-left: 0; padding: 0 6px; border: 0; border-radius: 4px; background: var(--color-background-surface-tertiary); color: var(--color-text-subtle); font-size: var(--font-size-caption); line-height: var(--line-height-caption); font-weight: 400; }
</style></head>""", 1)
_v4fill = '/* Version 4: result cards (Storyboard, Video) use a light fill instead of a border; action questions stay outlined */\n.p-result { border-color: transparent !important; background: color-mix(in srgb, var(--color-background-surface-subtle) 60%, var(--color-background-surface)) !important; }\n.p-ask { background: transparent !important; }   /* action questions keep the line border, with no fill */\n.p-result:hover { background: var(--color-background-surface-subtle) !important; }\n'
s = s.replace('</style></head>', _v4fill + '</style></head>', 1)
# Version 4: the player's Edit button reads Edit scene
assert s.count('title="Edit scene">${WAND}<span>Edit</span></button>')==1
s = s.replace('title="Edit scene">${WAND}<span>Edit</span></button>', 'title="Edit scene">${WAND}<span>Edit scene</span></button>')
# Versions 4 and 5: every result card (Project brief, Storyboard, Video) is the same plain row: the text-to-video icon, the name in body text, the arrow; no thumbnail, no subtitle
_T2V = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5.25391 3.10352C4.83969 3.10352 4.50391 3.4393 4.50391 3.85352V19.8535C4.50391 20.2677 4.83969 20.6035 5.25391 20.6035H11.2539C11.6681 20.6035 12.0039 20.9393 12.0039 21.3535C12.0039 21.7677 11.6681 22.1035 11.2539 22.1035H5.25391C4.01127 22.1035 3.00391 21.0962 3.00391 19.8535V3.85352C3.00391 2.61087 4.01127 1.60352 5.25391 1.60352H15.5715C16.2204 1.60352 16.8376 1.8836 17.2648 2.37188L19.9455 5.43548C20.3044 5.84564 20.5022 6.37212 20.5022 6.91712V12.8535C20.5022 13.2677 20.1664 13.6035 19.7522 13.6035C19.338 13.6035 19.0022 13.2677 19.0022 12.8535V6.91712C19.0022 6.73545 18.9363 6.55996 18.8166 6.42324L16.136 3.35964C15.9936 3.19688 15.7878 3.10352 15.5715 3.10352H5.25391Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/><path d="M20.0226 16.9897C20.3938 16.9464 20.6771 16.6363 20.686 16.2625C20.6949 15.8887 20.4271 15.5654 20.0582 15.5047L20.0548 15.5041L20.0378 15.5011C20.022 15.4983 19.9974 15.4939 19.9651 15.4878C19.9004 15.4756 19.8049 15.4566 19.6861 15.4305C19.4478 15.3781 19.1201 15.2978 18.7627 15.1865C18.0118 14.9527 17.2662 14.6228 16.8666 14.2232C16.4669 13.8235 16.137 13.078 15.9033 12.3271C15.792 11.9696 15.7117 11.6419 15.6593 11.4036C15.6331 11.2849 15.6142 11.1893 15.6019 11.1247C15.5958 11.0923 15.5914 11.0678 15.5886 11.052L15.5857 11.0349L15.5851 11.0316C15.5851 11.0316 15.5851 11.0316 15.5851 11.0316C15.5253 10.6695 15.2121 10.4035 14.8451 10.4035C14.4779 10.4035 14.1648 10.6693 14.1051 11.0316L14.1045 11.0349L14.1015 11.052C14.0987 11.0678 14.0943 11.0923 14.0882 11.1247C14.076 11.1893 14.057 11.2849 14.0309 11.4036C13.9785 11.6419 13.8982 11.9696 13.7869 12.3271C13.5531 13.078 13.2232 13.8235 12.8236 14.2232C12.4239 14.6228 11.6784 14.9527 10.9275 15.1865C10.57 15.2978 10.2423 15.3781 10.004 15.4305C9.88526 15.4566 9.78974 15.4756 9.72505 15.4878C9.69274 15.4939 9.66819 15.4983 9.65238 15.5011L9.63535 15.5041L9.63218 15.5046C9.26052 15.566 8.99152 15.8937 9.00434 16.2702C9.01717 16.6468 9.30745 16.9554 9.68256 16.9913L9.68596 16.9916L9.70362 16.9935C9.72006 16.9952 9.74561 16.9981 9.77929 17.0022C9.84669 17.0104 9.94625 17.0234 10.07 17.0424C10.3184 17.0807 10.6593 17.1422 11.0301 17.2353C11.8136 17.4318 12.571 17.7313 12.9647 18.125C13.3585 18.5187 13.6579 19.2762 13.8545 20.0596C13.9475 20.4305 14.0091 20.7714 14.0473 21.0198C14.0663 21.1435 14.0794 21.2431 14.0876 21.3105C14.0917 21.3441 14.0945 21.3697 14.0963 21.3861L14.0981 21.4038L14.0985 21.4069C14.1349 21.7873 14.4516 22.08 14.8337 22.0858C15.2159 22.0915 15.5413 21.809 15.5892 21.4298L15.5896 21.4265L15.592 21.409C15.5942 21.3927 15.5979 21.3673 15.603 21.3339C15.6132 21.2669 15.6293 21.1678 15.6523 21.0447C15.6983 20.7974 15.771 20.4577 15.8768 20.0876C16.0993 19.3094 16.4289 18.544 16.8547 18.1366C17.2643 17.7447 18.0046 17.4457 18.7471 17.2459C19.1007 17.1508 19.4237 17.0861 19.6583 17.0453C19.7752 17.0249 19.869 17.0107 19.9324 17.0017C19.964 16.9972 19.988 16.9941 20.0034 16.9921L20.0198 16.99L20.0226 16.9897ZM14.8911 18.4217C15.1226 17.9208 15.4246 17.4289 15.8178 17.0527C16.2023 16.6849 16.6954 16.4056 17.1912 16.1939C16.6872 15.9627 16.1866 15.6646 15.8059 15.2838C15.3967 14.8746 15.0829 14.327 14.8451 13.7854C14.6073 14.327 14.2935 14.8746 13.8842 15.2838C13.5223 15.6458 13.0521 15.9331 12.5736 16.1592C13.1026 16.3753 13.6288 16.6677 14.0254 17.0643C14.3984 17.4373 14.6792 17.9249 14.8911 18.4217Z" fill-rule="evenodd" clip-rule="evenodd" fill="currentColor"/></svg>'
_a = "<span class=\"pr-th\">${o.img ? `<img src=\"${o.img}\" alt=\"\">` : (o.icon || '')}</span><span class=\"pr-tx\"><b>${esc(o.title)}</b><small>${esc(o.meta)}</small></span>"
assert s.count(_a)==1, _a
s = s.replace(_a, "<span class=\"pr-th\">" + _T2V + "</span><span class=\"pr-tx\"><b>${esc(o.title)}</b></span>")
s = s.replace('</style></head>', """.p-result { gap: 10px; padding: 10px 12px; }
.p-result .pr-th { width: 16px; height: 16px; border-radius: 0; background: none; color: var(--color-icon-default); }
.p-result .pr-th svg { width: 16px; height: 16px; }
.p-result .pr-tx b { font-weight: 400; font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-body); }
</style></head>""", 1)
# Versions 4 and 5: the Previewing clips label goes as soon as Generate video is clicked
for _a, _b in [("dr.hidden = !!(v.finalReady || v.vids?.length);", "dr.hidden = !!(v.finalReady || v.finalizing || v.vids?.length);"),
               ("pUser('Generate video');stopVideo();v.finalizing=true;", "pUser('Generate video');stopVideo();v.finalizing=true;{ const dr = pTabs.querySelector('.p-draft'); if (dr) dr.hidden = true; }")]:
    assert s.count(_a)==1, _a
    s = s.replace(_a, _b)
# Versions 4 and 5: the Generate video button shows its credit price beside it (window.TURBO_VIDEO_COST(v) can supply the real price)
_GCOIN = '<svg class="pa-coin" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M15 8A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z" fill="url(#gcCoinA)"/><path fill="#fff" fill-rule="evenodd" clip-rule="evenodd" d="M8.03634 4.02254C7.94296 3.97897 7.83242 3.99979 7.76097 4.0744C7.68952 4.14901 7.67284 4.26103 7.71942 4.35348C8.12109 5.20777 8.1522 6.18401 7.82007 7.05341C7.71354 7.33229 7.42413 7.52405 7.1427 7.42446C6.55851 7.21773 5.78357 6.82821 5.44214 7.34536C5.12751 7.82191 4.96722 8.39777 5.0056 8.99174C5.00596 10.6533 6.34315 12 7.99254 12C9.63255 11.9777 10.9567 10.6438 10.9788 8.99174C11.1756 6.86689 9.98585 4.85775 8.03634 4.02254Z"/><path fill="#EF8E38" d="M8.01672 1.87036C10.1073 1.87042 11.9683 2.84955 13.1691 4.37329C11.8125 3.12778 10.0035 2.36747 8.01672 2.36743C6.03116 2.36743 4.22268 3.12628 2.86633 4.37036C4.06724 2.84826 5.92743 1.87036 8.01672 1.87036Z"/><defs><linearGradient id="gcCoinA" x1="8" y1=".667" x2="8" y2="15" gradientUnits="userSpaceOnUse"><stop stop-color="#FFBC48"/><stop offset="1" stop-color="#DF5F27"/></linearGradient></defs></svg>'
_a = """<button type="button" class="btn-sm" ${Q[3]}>${Q[2]}</button></div></div>`);"""
assert s.count(_a)==1, _a
s = s.replace(_a, """<button type="button" class="btn-sm" ${Q[3]}>${Q[2]}${Q[3] === 'data-vsgen' ? `<span class="pa-cost" aria-label="uses ${(window.TURBO_VIDEO_COST?.(v) ?? v.scenes.length * 100).toLocaleString('en-US')} credits">""" + _GCOIN + """${(window.TURBO_VIDEO_COST?.(v) ?? v.scenes.length * 100).toLocaleString('en-US')}</span>` : ''}</button></div></div>`);""")
s = s.replace('</style></head>', """#pStream .p-ask .pa-act { justify-content: flex-start; }   /* action buttons sit on the left */
#pStream .p-ask .pa-act .btn-sm[data-vsgen] { display: inline-flex; align-items: center; gap: 8px; }
.p-ask .pa-cost { display: inline-flex; align-items: center; gap: 4px; padding-left: 8px; border-left: 1px solid color-mix(in srgb, currentColor 35%, transparent); white-space: nowrap; }
.p-ask .pa-coin { width: 16px; height: 16px; flex: none; }
.p-ask .pa-cost { display: none !important; }   /* price hidden for now: delete this line to show it */
</style></head>""", 1)
# Versions 4 and 5: no ••• menu on the player; the Export menu above the script has its two items instead (Download, Export to Vyond Studio · Beta)
_a = 'title="Full screen">${FULL}</button>${vsMenu(v)}'
assert s.count(_a)==1
s = s.replace(_a, 'title="Full screen">${FULL}</button>')
_a = """      + `<button type="button" role="menuitem" data-vvexpnow ${why ? `aria-disabled="true" title="${why}"` : ''}>${VV_EXP}<span>Export to Vyond Studio (Beta)</span></button>`
      + `<button type="button" role="menuitem" data-vvscript>${VV_GRID}<span>Export storyboard</span></button></div></div>`;"""
assert s.count(_a)==1, 'vsExp items'
s = s.replace(_a, """      + `<button type="button" role="menuitem" data-vsdl ${!has ? `aria-disabled="true" title="${st?.k === 'busy' ? 'The video is still generating' : 'Generate the video to enable download'}"` : ''}>Download</button>`
      + `<button type="button" role="menuitem" data-vsexp ${why ? `aria-disabled="true" title="${why === 'Generate the video first' ? 'Generate the video to enable export' : why}"` : ''}>Export to Vyond Studio<span class="vm-beta">Beta</span></button></div></div>`;""")
_a = "const it = e.target.closest?.('#vp .vp-menu [data-vsdl], #vp .vp-menu [data-vsexp]'); if (!it) return;"
assert s.count(_a)==1
s = s.replace(_a, "const it = e.target.closest?.('#vp .vp-menu [data-vsdl], #vp .vp-menu [data-vsexp], #vCard .vs-exp [data-vsdl], #vCard .vs-exp [data-vsexp]'); if (!it) return;")
s = s.replace('aria-label="Export storyboard" data-tip="Export storyboard">${VV_EXP}</button>`\n      + `<div class="vv-dlmenu" role="menu" aria-label="Export" ${v.vsExpOpen', 'aria-label="Download and export" data-tip="Download and export">${VV_EXP}</button>`\n      + `<div class="vv-dlmenu" role="menu" aria-label="Download and export" ${v.vsExpOpen', 1)
s = s.replace('</style></head>', """#vCard .vs-exp .vv-dlmenu { min-width: 240px; padding: 4px 0; }
#vCard .vs-exp .vv-dlmenu [role="menuitem"] { height: 44px; padding: 0 16px; border-radius: 0; }
#vCard .vs-exp .vv-dlmenu [role="menuitem"] + [role="menuitem"] { border-top: 1px solid var(--color-border-subtle); }
#vCard .vs-exp .vm-beta { display: inline-flex; align-items: center; height: 20px; margin-left: auto; padding: 0 6px; border-radius: 4px; background: var(--color-background-surface-tertiary); color: var(--color-text-heading); font-size: var(--font-size-caption); line-height: var(--line-height-caption); }
#vCard .vs-exp [aria-disabled="true"] .vm-beta { opacity: .6; }
</style></head>""", 1)
# Versions 4 and 5: the storyboard's result card is called Video, like its tab
assert s.count("pResult({ img: pThumb(v), title: 'Storyboard'")==2
s = s.replace("pResult({ img: pThumb(v), title: 'Storyboard'", "pResult({ img: pThumb(v), title: 'Video'")
# Versions 4 and 5: the plan card (Needs your attention, Plan, Confirm) on one spacing: 12px between sections, 4px title to list, one list indent, buttons on the left
s = s.replace('</style></head>', """#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-body { gap: 12px; }
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-sec { display: grid; gap: 4px; }
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-list { margin: 0; padding-left: 16px; gap: 4px; }
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-hot .ch-title { gap: 6px; }
#pStream .p-bot:has(.v2-plan-actions .btn-sm) .v2-plan-actions { justify-content: flex-end; margin-top: 4px; }   /* row-reverse: Cancel, Confirm, from the left */
</style></head>""", 1)
# Versions 4 and 5: the chat's two Generate questions talk about clips, then the full video
for _a, _b in [('<p class="pa-q">Generate the storyboard?</p>', '<p class="pa-q">Generate preview</p>'),
               ("'Your storyboard is ready. Generate the video now, or keep editing the script first.'", "'Your video clips are ready. Generate the full video now, or keep editing the script first.'")]:
    assert s.count(_a)==1, _a
    s = s.replace(_a, _b)
# Versions 4 and 5: once a video exists, an edit asks "Regenerate video"
_a = "or keep editing the script first.', 'Generate video', 'data-vsgen'];"
assert s.count(_a)==1, _a
s = s.replace(_a, _a + "\n      if (Q[3] === 'data-vsgen' && ((v.vids || []).length || v.finalReady)) { Q[0] = 'Regenerate video'; Q[1] = 'Your edits aren’t in the video yet. Regenerate it to include them, or keep editing.'; Q[2] = 'Regenerate video'; }")
_a = "pUser('Generate video');stopVideo();v.finalizing=true;"
assert s.count(_a)==1
s = s.replace(_a, "pUser((v.vids || []).length || v.finalReady ? 'Regenerate video' : 'Generate video');stopVideo();v.finalizing=true;")
# Versions 4 and 5: the plan's bullets are one weight (no bold verb or scenes)
s = s.replace('</style></head>', """#pStream .p-bot:has(.v2-plan-actions .btn-sm) .ch-list b { font-weight: 400; color: inherit; }
</style></head>""", 1)
# Versions 4 and 5: Confirm edits the script first; the video is regenerated only when the user clicks Regenerate video
_a = "const stage = edited && v._sbSig !== sig ? 'sb' : 'vid', key"
assert s.count(_a)==1
s = s.replace(_a, "const stage = 'vid', key")   # no "Regenerate the storyboard?" step: an edit goes straight to the Regenerate video question
_a = "Download it or export it to Vyond Studio from the ••• menu in the player. If you edit a scene, generate the video again to update it."
assert s.count(_a)==1
s = s.replace(_a, "Download it or export it to Vyond Studio from the Export menu. To change it, describe your edit here, then regenerate the video.")
# Versions 4 and 5: before the first video, the player says what the clip is missing (e.g. "Lip-sync will be added in the final video.")
# as the earlier Preview note: info icon, the text and a close button; it folds to its icon after 3 seconds and the icon opens it again
_a = "    if (!(v.vids || []).length) return '';   // before the first video, the loading screen says it (still frames first)"
assert s.count(_a)==1
s = s.replace(_a, "    if (!(v.vids || []).length) { if (v.finalReady && v.legacy) return ''; const l = pendingSceneLabel(v, v.scenes[i]); return /lip-sync not generated$/i.test(l) ? { k: 'lip', t: 'Lip-sync will be added in the final video.' } : ''; }   // only scenes with a presenter   // before the first video: what the clip is missing")
_a = """${notice?`<span class="vv-prev vv-prev-only vs-strip vs-${notice.k}" role="status">"""
assert s.count(_a)==1
s = s.replace(_a, """${notice && notice.k === 'lip' ? `<span class="vv-prev vv-prev-only vv-note${v.noticeOff?' off':''}" role="note"><button type="button" class="ni" data-opennotice aria-label="${esc(notice.t)}" ${v.noticeOff?'':'tabindex="-1"'}>${INFO_IC}</button><span class="nt">${esc(notice.t)}</span><button type="button" class="nx" data-closenotice aria-label="Collapse" ${v.noticeOff?'tabindex="-1"':''}>${XS}</button></span>` : ''}${notice && notice.k !== 'lip'?`<span class="vv-prev vv-prev-only vs-strip vs-${notice.k}" role="status">""")
_a = "{ const w = vp.offsetWidth - 32 + 'px'; if (m.style.width !== w) m.style.width = w; }"
assert s.count(_a)==1
s = s.replace(_a, "{ const w = m.classList.contains('vs-strip') ? vp.offsetWidth - 32 + 'px' : ''; if (m.style.width !== w) m.style.width = w; }")
_a = "    vvTagPos();\n    if (vvTagW.ro?.el"
assert s.count(_a)==1
s = s.replace(_a, """    { const v = V(); if (v && m.classList.contains('vv-note') && !v._noteAuto && !v.noticeOff) { v._noteAuto = 1; setTimeout(() => {   // the note folds to its icon on its own after 3s, once per video
      if (V() !== v || v.noticeOff) return; v.noticeOff = true;
      document.querySelectorAll('.vv-note').forEach(n => { n.classList.add('off'); n.querySelector('.ni').tabIndex = 0; n.querySelector('.nx').tabIndex = -1; });
    }, 3000); } }
""" + _a)
# Versions 4 and 5: no "Previewing clips" label beside the Preview tab
s = s.replace('</style></head>', '#pTabs .p-tab .p-draft, #pTabs .p-tab .p-draft:not([hidden]) { display: none !important; }\n</style></head>', 1)
# Versions 4 and 5: Generate video is a button again, at the top of the script beside Download and export; the chat asks nothing
for _a, _b in [
    ("    if (hb.parentNode !== pTabs) pTabs.appendChild(hb);",
     "    const head = document.querySelector('#vCard .v10-script-head');\n    if (head) { const ex = head.querySelector('.vs-exp'); if (hb.parentNode !== head || hb.nextElementSibling !== ex) head.insertBefore(hb, ex); } else if (hb.parentNode !== pTabs) pTabs.appendChild(hb);"),
    ("    const label = busy ? 'Generating…' : 'Generate video';",
     "    const label = busy ? 'Generating…' : (v.vids || []).length || (v.finalReady && !v.legacy) ? 'Regenerate video' : 'Generate video';"),
    ("    hb.hidden = true;   // Generate video now lives in an action card in the chat\n    vsAskSync(v, msg);",
     "    hb.hidden = !head;   // Versions 4 and 5: the button sits at the top of the script\n    vsAskSync(v, '');   // no Generate video question in the chat"),
]:
    assert s.count(_a)==1, _a
    s = s.replace(_a, _b)
# the script redraws its head: keep the button in it (and compare the old head without it, so an unchanged head is kept)
for _a, _b in [
    ("    let hb = document.getElementById('vsHGen');", "    let hb = window.__vsHGen || document.getElementById('vsHGen');"),
    ("hb.className = 'btn-sm vv-gen vs-hgen'; }", "hb.className = 'btn-sm vv-gen vs-hgen'; } window.__vsHGen = hb;"),
    ("oldHH=oldHead?.outerHTML,", "oldHH=(() => { const hb = window.__vsHGen; if (!oldHead || hb?.parentNode !== oldHead) return oldHead?.outerHTML; const n = hb.nextSibling; hb.remove(); const h = oldHead.outerHTML; oldHead.insertBefore(hb, n); return h; })(),"),
    ("if (oldAct && !oldAct.isConnected) el.appendChild(oldAct); }", "if (oldAct && !oldAct.isConnected) el.appendChild(oldAct); const hb = window.__vsHGen, hd = el.querySelector(':scope > .v10-script-head'); if (hb && hd) { if (hb.parentNode !== hd) hd.insertBefore(hb, hd.querySelector('.vs-exp')); hb.hidden = false; } }"),
]:
    assert s.count(_a)==1, _a
    s = s.replace(_a, _b)
s = s.replace('</style></head>', """#paneVideo #vCard > .v10-script-head { gap: 8px; justify-content: flex-start !important; }
#vCard .v10-script-head > .vs-hgen { order: 0; margin: 0; align-self: center; height: 32px; padding: 0 12px; border-radius: 8px; font-size: var(--font-size-body); line-height: var(--line-height-body); font-weight: 500; }
#vCard .v10-script-head > .vs-hgen:disabled { opacity: 1; border: 0; background: color-mix(in srgb, var(--color-brand) 30%, transparent); color: var(--color-icon-inverse); cursor: default; }
#vCard .v10-script-head > .vs-exp { order: 1; margin-left: auto !important; }   /* Generate video on the left, Download and Export on the right */
</style></head>""", 1)
# Versions 4 and 5: Download and Export are two buttons, not one menu
_a = s[s.index("    return `<div class=\"vv-dl vs-exp\"><button type=\"button\" class=\"vv-act\" data-vsexpbtn"):]
_a = _a[:_a.index("</button></div></div>`;\n") + len("</button></div></div>`;\n")]
assert s.count(_a)==1
s = s.replace(_a, """    const dlWhy = !has ? (st?.k === 'busy' ? 'The video is still generating' : 'Generate the video to enable download') : '';
    const exWhy = why === 'Generate the video first' ? 'Generate the video to enable export' : why;
    return `<div class="vv-dl vs-exp vs-two"><button type="button" class="vv-act" data-vsdl aria-label="Download" data-tip="${esc(dlWhy || 'Download')}" ${dlWhy ? 'aria-disabled="true"' : ''}>${VV_DL}</button>`
      + `<button type="button" class="vv-act" data-vsexp aria-label="Export to Vyond Studio" data-tip="${esc(exWhy || 'Export to Vyond Studio')}" ${exWhy ? 'aria-disabled="true"' : ''}>${VV_EXP}</button></div>`;
""")
s = s.replace('</style></head>', '#vCard .vs-exp.vs-two { display: flex; gap: 4px; }\n#vCard .vs-exp.vs-two .vv-act[aria-disabled="true"] { opacity: .4; cursor: default; }\n</style></head>', 1)
# Versions 4 and 5: no "Script edited" strip on the player
_a = "    return vsEdited(v).includes(i) ? { k: 'edited', t: 'Script edited. Generate the video to see this change.' } : '';"
assert s.count(_a)==1
s = s.replace(_a, "    return '';   // the Regenerate video button says the video is out of date")
# Versions 4 and 5: after an edit the chat shows only the Video card (no "Scene N is updated", Check link or Undo)
_i = s.index("    const m = pBot(`<p>${sceneName(i)} is updated.")
_j = s.index("    });\n  };\n", _i) + len("    });\n")
s = s[:_i] + "    pBot(pResult({ title: 'Video', attrs: 'data-tabgo=\"video\"' }));   // Versions 4 and 5: just the Video card\n" + s[_j:]
_i = s.index("    const m = pBot(`<p>${all ? 'All scenes updated.'")
_j = s.index("    };\n  };\n", _i) + len("    };\n")
s = s[:_i] + "    pBot(pResult({ title: 'Video', attrs: 'data-tabgo=\"video\"' }));   // Versions 4 and 5: just the Video card\n" + s[_j:]
_a = "    const all = n === v.scenes.length;\n    pBot(pResult"
assert s.count(_a)==1
s = s.replace(_a, "    pBot(pResult")
# Versions 4 and 5: the button always reads Generate video (Generating… while it runs), and the chat echoes the same
for _a, _b in [("    const label = busy ? 'Generating…' : (v.vids || []).length || (v.finalReady && !v.legacy) ? 'Regenerate video' : 'Generate video';", "    const label = busy ? 'Generating…' : 'Generate video';"),
               ("pUser((v.vids || []).length || v.finalReady ? 'Regenerate video' : 'Generate video');", "pUser('Generate video');")]:
    assert s.count(_a)==1, _a
    s = s.replace(_a, _b)
# Versions 4 and 5: the selected script row has no orange bar; a small "Script" title sits between the buttons and the script
s = s.replace('</style></head>', """#vCard .v10-row.is-active::before { display: none !important; }
#paneVideo #vCard > .v10-script-head { flex-wrap: wrap; row-gap: 16px; }
#paneVideo #vCard > .v10-script-head::after { content: 'Script'; order: 2; flex: 0 0 100%; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-subtle); }
</style></head>""", 1)
# Versions 4 and 5: the chat's result cards that open the Preview tab are called Preview
assert s.count("title: 'Video'") == 5, s.count("title: 'Video'")
s = s.replace("title: 'Video'", "title: 'Preview'")
# Versions 4 and 5: the lip-sync note opens and folds smoothly. The pill animates its real width (not a far-off max-width),
# the text stays on one line and is clipped by the moving edge, and fades out first when folding, in last when opening
s = s.replace('</style></head>', """#paneVideo .vv-prev.vv-note{interpolate-size:allow-keywords;width:auto;max-width:min(var(--vv-note-max, 480px), 480px);transition:width .36s cubic-bezier(.3,0,0,1),padding .36s cubic-bezier(.3,0,0,1)!important;}
#paneVideo .vv-prev.vv-note.off{width:30px;max-width:min(var(--vv-note-max, 480px), 480px);padding:0;}
#paneVideo .vv-prev.vv-note:not(.off){height:30px;}
#paneVideo .vv-note .nt,#paneVideo .vv-note:not(.off) .nt{white-space:nowrap;padding:0;text-overflow:clip;transition:opacity .22s .14s ease;}
#paneVideo .vv-note .nx{transition:opacity .22s .14s ease;}
#paneVideo .vv-note.off .nt,#paneVideo .vv-note.off .nx{opacity:0;transition:opacity .14s ease;}
@media (prefers-reduced-motion: reduce){#paneVideo .vv-prev.vv-note,#paneVideo .vv-note .nt,#paneVideo .vv-note .nx{transition:none!important;}}
</style></head>""", 1)
# the note's open/fold flips tab stops only: don't rebuild the copy beside the player for that, or its text pops in without fading
_a = "if (m._h !== h) { m.innerHTML = h; m._h = h; }"
assert s.count(_a)==1
s = s.replace(_a, "{ const k = h.replace(/ tabindex=\"-?\\d+\"/g, ''); if (m._h !== k) { m.innerHTML = h; m._h = k; } }")
# Versions 4 and 5: the chat says it is working on the preview, not the storyboard
assert s.count('Okay, working on the storyboard now.') == 3
s = s.replace('Okay, working on the storyboard now.', 'Okay, working on the preview now.')
# Versions 4 and 5: the script reads as plain text, without quotation marks
s = s.replace('</style></head>', '#vCard .vs-say::before, #vCard .vs-say::after { content: none !important; display: none !important; }\n#paneVideo #vCard #v10ScriptList .v10-text p.vs-say { padding-left: 0 !important; }\n</style></head>', 1)
# Versions 4 and 5: the chat never says "storyboard"; it talks about the preview
for _a, _b in [
    ("Noted. I’ll use this when I write the storyboard. Click “Proceed” when you’re ready for the storyboard.", "Noted. I’ll use this when I make the preview. Click “Proceed” when you’re ready for the preview."),
    ("Okay, working on the preview now. Here’s a storyboard for your video, which should give you a good impression of the overall runtime.", "Okay, working on the preview now. It should give you a good impression of the overall runtime."),
    ("<p>Your storyboard is ready. Each scene starts as a still preview.", "<p>Your preview is ready. Each scene starts as a still frame."),
    ("<p>Your storyboard is updated with your edits.</p>", "<p>Your preview is updated with your edits.</p>"),
    ("pUser('Regenerate storyboard')", "pUser('Regenerate preview')"),
    ("row.done('Storyboard ready')", "row.done('Preview ready')"),
    ("row.done('Storyboard updated')", "row.done('Preview updated')"),
    ("row.done(`${sceneName(i)} updated in the storyboard`)", "row.done(`${sceneName(i)} updated`)"),
    ("workRow('Building your storyboard…')", "workRow('Building your preview…')"),
    ("workRow('Regenerating your storyboard…')", "workRow('Regenerating your preview…')"),
]:
    assert s.count(_a) >= 1, _a
    s = s.replace(_a, _b)
# ── Iris's Figma UI (Turbo live player, Dec 17), Version 4 only: Eric's interaction flow stays as it is ──
_s_eric_v4 = s
def _irep(a, b):
    global s
    assert s.count(a) == 1, ('iris ui patch not found once', a[:100], s.count(a))
    s = s.replace(a, b)
# Script rows: scene number, then the scene's start–end time; "Editing in chat" instead of "Editing"
_irep("""<span class="v10-no">${i+1}</span></button>""",
      """<span class="v10-no">${i+1}</span>${['first','audio'].includes(sc.state)?'':`<span class="v10-range">${fmtT(startOf(v,i))} – ${fmtT(startOf(v,i)+(sc.dur||0))}</span>`}</button>""")
_irep("""'<span class="lbl-tag lbl-editing">Editing</span>'""", """'<span class="lbl-tag lbl-editing">Editing in chat</span>'""")
# Thumbnails: a "more scenes" button at the right end of the strip
_irep("""<div class="v7-scenes"><div class="vthumbs" id="vThumbs" role="list" aria-label="Scenes"></div></div>""",
      """<div class="v7-scenes"><div class="vthumbs" id="vThumbs" role="list" aria-label="Scenes"></div><button type="button" class="vt-next" aria-label="Show more scenes" hidden><svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>""")
# The tab reads just "Video"; the player says "Storyboard preview" until the first video is generated
_irep("""<span class="p-tab-l">Preview<span class="p-draft">Previewing clips</span>""", """<span class="p-tab-l">Video<span class="p-draft">Storyboard preview</span>""")
s = s.replace('</style></head>', """/* ── Iris's Figma UI (Dec 17) ── */
/* Script rows: number and start–end time in Label M, no number chip, no quote marks */
#paneVideo #vCard #v10ScriptList .v10-time{display:inline-flex;align-items:center;gap:10px;padding:0;border:0;background:none;}
#paneVideo #vCard #v10ScriptList .v10-no,#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-no{min-width:0!important;height:auto!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;font-size:var(--font-size-para-sm)!important;line-height:var(--line-height-para-sm)!important;font-weight:400!important;}
#paneVideo #vCard #v10ScriptList .v10-range{font-size:var(--font-size-para-sm);line-height:var(--line-height-para-sm);color:var(--color-text-subtle);font-variant-numeric:tabular-nums;}
#paneVideo #vCard #v10ScriptList .v10-text p.vs-say,#paneVideo #vCard #v10ScriptList .v10-row.is-active .v10-text p.vs-say{padding-left:0!important;}
#paneVideo #vCard #v10ScriptList .v10-text p.vs-say::before,#paneVideo #vCard #v10ScriptList .v10-text p.vs-say::after{content:none!important;display:none!important;}
/* Editing: a quiet grey note after the time; orange stays for the selected scene only */
#paneVideo #vCard #v10ScriptList .v10-meta .lbl-editing{margin-left:0!important;height:auto!important;padding:0!important;border-radius:0!important;background:none!important;color:var(--color-text-subtle)!important;font-size:var(--font-size-para-sm)!important;line-height:var(--line-height-para-sm)!important;}
#paneVideo #vCard #v10ScriptList .v10-meta .v10-actions{margin-left:auto!important;}
#paneVideo #vCard #v10ScriptList .v10-editic,#paneVideo #vCard #v10ScriptList .v10-editic.on{color:var(--color-text-subtle)!important;}
#paneVideo #vCard #v10ScriptList > .v10-row:not(.is-active):not(.v10-row-skel):hover{background:var(--color-background-surface-subtle)!important;}
/* Thumbnails: the selected scene's number is orange, like its script row */
#paneVideo .vthumb.sel .vt-num{background:var(--color-brand)!important;color:var(--color-text-inverse,#fff)!important;}
/* Thumbnail strip: fades out on the right with a round "more" button while there are more scenes */
#paneVideo .v7-scenes{position:relative;}
#paneVideo .v7-scenes:has(.vt-next:not([hidden]))::after{content:"";position:absolute;top:8px;right:-6px;bottom:0;width:64px;pointer-events:none;background:linear-gradient(to right,color-mix(in srgb,var(--color-background-surface) 0%,transparent),var(--color-background-surface) 70%);}
#paneVideo .vt-next{position:absolute;right:4px;top:calc(50% + 4px);transform:translateY(-50%);z-index:2;display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:1px solid var(--color-border-subtle);border-radius:50%;background:var(--color-background-surface);color:var(--color-text-body);box-shadow:0 2px 6px rgba(43,54,59,.08);cursor:pointer;}
#paneVideo .vt-next[hidden]{display:none;}
#paneVideo .v7-scenes:not(:has(.vthumb img)) .vt-next,#paneVideo .v7-scenes:not(:has(.vthumb img))::after{display:none!important;}   /* not while the thumbnails are still loading */
#paneVideo .vt-next:hover{background:var(--color-background-surface-hover);}
/* The tab is just "Video"; "Storyboard preview" sits on the player instead */
#pTabs .p-tab .p-draft,#pTabs .p-tab .p-draft:not([hidden]):not(.iris){display:none!important;}
body.is-preview #vp::before{content:"Storyboard preview";position:absolute;left:16px;top:21px;z-index:7;padding:2px 8px;border-radius:4px;background:rgba(43,54,59,.8);color:var(--color-text-inverse,#fff);font-size:var(--font-size-label-sm);line-height:var(--line-height-label-sm);pointer-events:none;}
/* Selected script row keeps its orange bar on the left; no "Script" heading above the rows */
#paneVideo #vCard #v10ScriptList > .v10-row.is-active{box-shadow:inset 2px 0 0 var(--color-brand)!important;}
#paneVideo #vCard > .v10-script-head::after{content:none!important;display:none!important;}
/* The lip-sync note sits to the right of the "Storyboard preview" label instead of on top of it */
body.is-preview #paneVideo .vv-prev.vv-note{margin-left:132px!important;}
/* Your messages: grey bubbles on the right, never wider than 240px */
.p-user .p-bubble{max-width:min(240px,85%)!important;border-radius:12px!important;background:var(--color-background-surface-subtle)!important;color:var(--color-text-body)!important;}
/* Wide screens: the script column is 360–480px wide; the player takes the rest (up to 1600px) */
@media (min-width:901px){ @container (min-width:961px){
  #paneVideo:not([hidden]){grid-template-columns:minmax(0,1fr) clamp(360px,21vw,480px)!important;}
  #paneVideo .v7-sticky .vp,#paneVideo .v7-scenes{width:max(320px, min(100%, calc((100dvh - 250px) * 16 / 9), 1600px))!important;}
} }
</style></head>""", 1)
s = s.replace('</body>', """<script>(() => {   // Iris's Figma UI: the strip's "more" button and the player's Storyboard preview label
  const strip = () => document.getElementById('vThumbs'), btn = () => document.querySelector('#paneVideo .vt-next');
  const sync = () => { const t = strip(), b = btn(); if (!t || !b) return; const end = t.scrollLeft + t.clientWidth >= t.scrollWidth - 4; if (b.hidden !== end) b.hidden = end; };
  document.addEventListener('click', e => { const b = e.target.closest('#paneVideo .vt-next'); if (!b) return; const t = strip(); t?.scrollBy({ left: Math.max(160, t.clientWidth * 0.8), behavior: 'smooth' }); });
  document.addEventListener('scroll', e => { if (e.target?.id === 'vThumbs') sync(); }, true);
  const preview = () => { const d = document.querySelector('#pTabs .p-draft'); document.body.classList.toggle('is-preview', !!d && !d.hidden && !!document.querySelector('#pTabs [data-tab="video"]')); };
  new MutationObserver(() => { sync(); preview(); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  addEventListener('resize', sync); sync(); preview();
})();</script>
</body>""", 1)
open(os.path.join(root,'version-4.html'),'w').write(s); print('ok v4')
s = _s_eric_v4   # Version 5 is built from Eric's Version 4, without Iris's Figma UI
# Version 5: Version 4 with the other page layout: a grey page, top row and left nav, and the chat as the only white card (the editing area sits flat on the grey)
v4css = s[s.index('/* Only the Project brief / Storyboard card is a card'):s.index('/* the chat uses two sizes')]
v5css = """/* Version 5: the page, top row and left nav are grey; only the chat is a white card, and the editing area sits flat on the grey */
@media (min-width:901px){
  :root{--v5-page:color-mix(in srgb, var(--color-background-surface-subtle) 65%, var(--color-background-surface));}   /* a lighter page grey, like Synthesia's */
  .p-main,.p-top,.navbar,.navbar .nav-main{background:var(--v5-page)!important;}
  .p-chat{margin:8px 0 16px 16px;border:1px solid var(--color-border-subtle);border-radius:16px;overflow:hidden;background:var(--color-background-surface);}
  .p-work .p-card{border:0!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;}
  body:not(.vs-stage) .p-work .p-card :is(#pTabs,#pScroll){background:transparent!important;}
  .p-work .v7-sticky,.p-work #vp{background:var(--v5-page)!important;}   /* no white band around the video: it sits on the grey page */
}
"""
assert s.count(v4css)==1
s5 = s.replace(v4css, v5css)
# Version 5: aspect ratio, length and language are rows in the Video overview table instead of chips above it
_m = """      <div class="demo-brief-meta"><span>16:9 aspect ratio</span><span>2 min 15 sec</span><span>English</span></div>
      ${section('Video overview',row('Objective',"""
assert s5.count(_m)==1
s5 = s5.replace(_m, """      ${section('Video overview',row('Aspect ratio','<p>16:9</p>')+row('Length','<p>2 min 15 sec</p>')+row('Language','<p>English</p>')+row('Objective',""")
# Version 5: the brief is one table with no section titles, laid out in cells so the width is used:
# short facts share a row, Objective and Scenario sit side by side, the style image sits beside its text, the scenes run in two columns
_a = s5.index("      ${section('Video overview',")
_b = s5.index('      <div class="sec demo-brief-review">')
s5 = s5[:_a] + """      <h2 class="v5-title">Project brief</h2>
      <div class="sec v5-brief">
        <div class="v5-r">${cell('Aspect ratio','<p>16:9</p>')}${cell('Length','<p>2 min 15 sec</p>')}${cell('Language','<p>English</p>')}${cell('Background music',`<p>${esc(DEMO.music)}</p><small>Separate music stem unavailable</small>`)}</div>
        <div class="v5-r">${cell('Objective','<p>Explain ABC Company payroll, worker classifications, compensation, benefits, leave and recordkeeping to employees.</p><span class="demo-brief-chip">Employee training</span>')}${cell('Scenario','<p>A presenter explains payroll and total rewards, intercut with animated charts and workplace footage.</p><span class="demo-brief-chip">On-screen presenter</span>')}</div>
        <div class="v5-r">${cell('Style','<div class="v5-style"><img class="demo-brief-style" src="'+SCENE_ART(DEMO.scenes[0].art)+'" alt="Presenter and graphics style"><div class="v5-style-tx"><p>Dark navy backgrounds, white typography, orange accents, presenter and office footage.</p><div class="palette">'+['#0B2635','#254455','#E65916','#F5F7F8'].map(c=>`<span style="background:${c}"></span>`).join('')+'</div><small>Palette sampled from the source video</small></div></div>')}</div>
        <div class="v5-r">${cell('Narrative flow',`<ol class="beats v5-beats" style="--rows:${Math.ceil(DEMO.scenes.length/2)}">${DEMO.scenes.map(sc=>`<li><b>${esc(sc.title)}</b><small>${esc(sc.script)}</small></li>`).join('')}</ol>`)}</div>
        <div class="v5-r">${cell('References','<p>ABC Company Payroll and Total Rewards Explainer (1).mp4</p><small>Source video</small>')}${cell('Branding','<p>ABC Company</p><small>Visual palette sampled from the source video</small>')}${cell('Voiceover','<p>Original English soundtrack</p><small>Presenter motion appears only after final generation</small>')}</div>
      </div>
""" + s5[_b:]
_c = "    paneBrief.classList.add('readonly');\n    paneBrief.innerHTML = `"
assert s5.count(_c)==1
s5 = s5.replace(_c, "    paneBrief.classList.add('readonly');\n    const cell = (k, v) => `<div class=\"v5-c\"><span class=\"v5-k\">${k}</span><div class=\"v5-v\">${v}</div></div>`;\n    paneBrief.innerHTML = `")
s5 = s5.replace('</style></head>', """/* Version 5: the brief as one wide table of cells */
/* the table fills the panel up to a max width */
@media (min-width:901px){ #paneBrief:not([hidden]){ width:100%!important; max-width:none!important; } }
#paneBrief > .sec { width: 100%; max-width: 1200px; }
#paneBrief > .v5-title { width: 100%; max-width: 1200px; margin: 0 auto; font-size: var(--font-size-heading); line-height: var(--line-height-heading); font-weight: 500; color: var(--color-text-heading); }   /* the title sits on top of the table */

#paneBrief .v5-brief { padding: 0; }
.v5-r { display: flex; border-top: 1px solid var(--color-border-subtle); }
.v5-r:first-child { border-top: 0; }
.v5-c { flex: 1 1 0; min-width: 0; padding: 16px; display: flex; flex-direction: column; gap: 8px; }
.v5-c + .v5-c { border-left: 1px solid var(--color-border-subtle); }
.v5-k { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-subtle); }
.v5-v { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-heading); }
.v5-v p { margin: 0; }
.v5-v > small { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-subtle); }
.v5-v .demo-brief-chip { margin-top: 4px; }
.v5-style { display: flex; gap: 16px; align-items: flex-start; width: 100%; }
.v5-style .demo-brief-style { width: 320px; flex: none; }
.v5-style-tx { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.v5-style-tx small { font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-subtle); }
.v5-beats { display: grid; grid-template-columns: 1fr 1fr; column-gap: 32px; row-gap: 16px; width: 100%; }
/* numbered scenes, read down the first column then the second */
.v5-beats { grid-template-rows: repeat(var(--rows), auto); grid-auto-flow: column; counter-reset: scene; }
.v5-beats li { counter-increment: scene; padding-left: 28px; }
.v5-beats li::before { content: counter(scene); width: auto; height: auto; border-radius: 0; background: none; left: 0; top: 0; min-width: 20px; font-size: var(--font-size-body); line-height: var(--line-height-body); font-variant-numeric: tabular-nums; color: var(--color-text-subtle); }
@container (max-width: 760px) { .v5-r { flex-direction: column; } .v5-c + .v5-c { border-left: 0; border-top: 1px solid var(--color-border-subtle); } .v5-style { flex-direction: column; } .v5-style .demo-brief-style { width: 100%; } .v5-beats { grid-template-columns: 1fr; grid-auto-flow: row; grid-template-rows: none; } }
@media (max-width: 900px) { .v5-r { flex-direction: column; } .v5-c + .v5-c { border-left: 0; border-top: 1px solid var(--color-border-subtle); } .v5-style { flex-direction: column; } .v5-style .demo-brief-style { width: 100%; } .v5-beats { grid-template-columns: 1fr; grid-auto-flow: row; grid-template-rows: none; } }
</style></head>""", 1)
# Version 5: the "Things to review" note moves from the brief into the chat, as the message before the Generate storyboard question
_r0 = s5.index('      <div class="sec demo-brief-review">'); _r1 = s5.index('</p></div></div>`;', _r0) + len('</p></div></div>')
s5 = s5[:_r0].rstrip(' ').rstrip('\n') + s5[_r1:]
_q = "pBot('<p>There were a few things we would like to clarify with you before proceeding, please review and make the necessary changes before proceeding.</p>');"
assert s5.count(_q)==1
s5 = s5.replace(_q, "pBot('<p>One thing to review before the storyboard: presenter motion is deferred to final generation. The script is reconstructed from the source video’s scene summaries, so it isn’t a verified word-for-word transcript. The original video audio is kept.</p>');")
# Version 5: with only the Project brief tab, the tab row is hidden (counted in script, since other controls live in the row too)
s5 = s5.replace('</style></head>', '#pTabs.one-tab { display: none !important; }\n</style></head>', 1)
s5 = s5.replace('</body>', """<script>(() => { const t = document.getElementById('pTabs'); if (!t) return; const f = () => t.classList.toggle('one-tab', t.querySelectorAll('.p-tab').length < 2); new MutationObserver(f).observe(t, { childList: true, subtree: true }); f(); })();</script>
</body>""", 1) if s5.count('</body>')==1 else s5
assert 'one-tab' in s5.split('</style></head>')[1]
# Version 5: once there is a project brief, its tabs sit in the top row beside the video title, as pill tabs (the chosen one is a white card)
s5 = s5.replace('</style></head>', """.p-top .p-title { flex: 0 1 auto; }
.p-work #paneVideo #vp { justify-self: start; margin-left: 0; }   /* the player starts at the left edge, under the header tabs */
.p-work .p-card > #pScroll { padding-left: 20px !important; }   /* brief and video start at the same left edge */
.h-tabs { display: flex; align-items: center; gap: 4px; }
.p-top > .cr { margin-left: auto; }   /* credits stay at the far right with or without the tabs */
.h-tabs[hidden] { display: none; }
.h-tab { display: inline-flex; align-items: center; gap: 8px; height: 32px; padding: 0 12px; border: 1px solid transparent; border-radius: 10px; background: none; font: inherit; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-subtle); cursor: pointer; white-space: nowrap; }
.h-tab svg { width: 16px; height: 16px; flex: none; }
.h-tab { background: color-mix(in srgb, var(--color-background-surface) 55%, transparent); }   /* unselected tabs get a light wash on the grey */
.h-tab:hover { color: var(--color-text-heading); background: var(--color-background-surface-hover); }
.h-tab[aria-selected="true"] { background: var(--color-background-surface); border-color: var(--color-border-subtle); color: var(--color-text-heading); box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.h-tab:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 2px; }
/* the tabs moved up, so the panel's own tab row only keeps the storyboard's view controls */
body:not(.vs-stage) #pTabs > .p-tab { display: none !important; }
/* while the card is down under the video, its own tabs come back on the card and the top row hides its copy */
body.vs-stage .h-tabs { display: none !important; }
body:not(.vs-stage) #pTabs { display: none !important; }   /* the tabs and the view switch are all in the top row now */
.h-tab.has-view { padding: 0 4px; }
.h-tab.has-view .h-view { margin-left: 0; }
.h-view { display: inline-flex; gap: 8px; margin-left: 4px; }
.h-view-b { min-width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; gap: 0; font: inherit; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); white-space: nowrap; transition: gap .35s ease, padding .35s ease; border: 0; border-radius: 6px; background: none; color: var(--color-text-subtle); cursor: pointer; padding: 0; }
.h-view-b svg { width: 16px; height: 16px; }
.h-view-n { max-width: 0; overflow: hidden; opacity: 0; transition: max-width .18s ease, opacity .18s ease; }
.h-view-b { gap: 8px; padding: 0 8px 0 4px; }   /* both views always show their names */   /* icon first, then the name */
.h-view-i { display: inline-flex; align-items: center; border-radius: 6px; }
.h-tab[aria-selected="true"] .h-view-i.on { background: var(--color-background-surface-subtle); }
.h-tab[aria-selected="true"] .h-view-i.on .h-view-b.on { background: none; }
.h-view-i.on .h-view-b.on { padding-right: 2px; }
/* the ⋯ shows only while the chosen view is hovered or focused, or its menu is open */
.h-view-i .h-more { width: 0; opacity: 0; overflow: hidden; transition: width .35s ease, opacity .35s ease, background .15s, color .15s; }
.h-view-i.on .h-more, .h-view-i .h-more[aria-expanded="true"] { width: 24px; opacity: 1; }   /* the chosen view always shows its ⋯ */
.h-pv { margin-left: -2px; padding: 0 6px; border-radius: 4px; background: var(--color-background-surface-tertiary); font-size: var(--font-size-caption); line-height: var(--line-height-caption); color: var(--color-text-subtle); }   /* before the first video */
.h-more { width: 24px; height: 24px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 6px; background: none; color: var(--color-text-subtle); cursor: pointer; }
.h-more svg { width: 16px; height: 16px; }
.h-more:hover, .h-more[aria-expanded="true"] { color: var(--color-text-heading); background: var(--color-border-subtle); }
/* the export buttons moved into the ⋯ menus, so their rows above the script and the storyboard go (the buttons stay in the page for the menus to use) */
#paneBoard .sb-top { display: none !important; }
/* above the script, its row keeps only a "Script" title (the export button there moved into the ⋯ menu) */
#paneVideo #vCard .v10-script-head > :not(.v5-sh) { display: none !important; }
#paneVideo #vCard .v10-script-head > .v5-sh { display: flex !important; align-items: center; justify-content: space-between; gap: 12px; width: 100%; }
.v5-sh-t { font-size: var(--font-size-heading-sm); line-height: var(--line-height-heading-sm); font-weight: 500; color: var(--color-text-heading); }
/* on-screen text under each scene's script: hidden unless the toggle is on */
body:not(.v5-ost-on) #vCard .vs-ost { display: none !important; }
.v5-ost { display: inline-flex; align-items: center; gap: 8px; padding: 0; border: 0; background: none; font: inherit; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); color: var(--color-text-subtle); cursor: pointer; }
.v5-ost:hover { color: var(--color-text-heading); }
.v5-sw { position: relative; width: 28px; height: 16px; border-radius: 999px; background: var(--color-border-subtle); transition: background .15s; flex: none; }
.v5-sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--color-background-surface); box-shadow: 0 1px 2px rgba(0,0,0,.2); transition: transform .15s; }
.v5-ost[aria-checked="true"] .v5-sw { background: var(--color-brand); }
.v5-ost[aria-checked="true"] .v5-sw::after { transform: translateX(12px); }
.v5-ost:focus-visible { outline: 2px solid var(--color-brand); outline-offset: 2px; border-radius: 4px; }
.h-menu { position: fixed; z-index: 1000; min-width: 240px; padding: 6px; display: flex; flex-direction: column; gap: 2px; background: var(--color-background-surface); border: 1px solid var(--color-border-subtle); border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,.12); }
.h-menu [role="menuitem"] { display: flex; align-items: center; gap: 10px; height: 36px; padding: 0 10px; border: 0; border-radius: 8px; background: none; font: inherit; font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-heading); text-align: left; cursor: pointer; white-space: nowrap; }
.h-menu [role="menuitem"] svg { width: 18px; height: 18px; flex: none; }
.h-menu [role="menuitem"]:hover, .h-menu [role="menuitem"]:focus-visible { background: var(--color-background-surface-hover); outline: none; }
.h-menu [role="menuitem"][aria-disabled="true"] { color: var(--color-text-disabled); cursor: default; }
.h-menu [role="menuitem"][aria-disabled="true"]:hover { background: none; }
.h-view-n { max-width: 80px !important; opacity: 1 !important; }   /* the chosen view always shows its name */
@media (prefers-reduced-motion: reduce) { .h-view-b, .h-view-n, .h-more { transition: none; } }
.h-view-b:hover { color: var(--color-text-heading); background: var(--color-background-surface-subtle); }
.h-tab[aria-selected="true"] .h-view-b.on { background: var(--color-background-surface-subtle); color: var(--color-text-heading); }
</style></head>""", 1)
_h = '<header class="p-top"><div class="p-title" id="pTitle"></div>'
assert s5.count(_h)==1
s5 = s5.replace(_h, _h + '<div class="h-tabs" id="hTabs" role="tablist" aria-label="Project" hidden></div>')
s5 = s5.replace('</body>', """<script>(() => {
  const src = document.getElementById('pTabs'), dst = document.getElementById('hTabs'); if (!src || !dst) return;
  const ICON = { brief: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M1.75 2.75C1.75 2.33579 2.08579 2 2.5 2H15.7333C16.1475 2 16.4833 2.33579 16.4833 2.75C16.4833 3.16421 16.1475 3.5 15.7333 3.5H2.5C2.08579 3.5 1.75 3.16421 1.75 2.75Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M1.75 7.28333C1.75 6.86911 2.08579 6.53333 2.5 6.53333H15.7333C16.1475 6.53333 16.4833 6.86911 16.4833 7.28333C16.4833 7.69754 16.1475 8.03333 15.7333 8.03333H2.5C2.08579 8.03333 1.75 7.69754 1.75 7.28333Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M1.75 11.8167C1.75 11.4024 2.08579 11.0667 2.5 11.0667H11.2C11.6142 11.0667 11.95 11.4024 11.95 11.8167C11.95 12.2309 11.6142 12.5667 11.2 12.5667H2.5C2.08579 12.5667 1.75 12.2309 1.75 11.8167Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M20.5483 11.2017C20.2795 10.9328 19.8435 10.9328 19.5746 11.2017L18.8058 11.9705L19.7826 12.9411L20.5483 12.1754C20.8172 11.9065 20.8172 11.4705 20.5483 11.2017ZM18.722 14.0017L17.7451 13.0312L11.6324 19.1439L11.4243 20.3257L12.6061 20.1176L18.722 14.0017ZM18.514 10.141C19.3686 9.28633 20.7543 9.28633 21.609 10.141C22.4637 10.9957 22.4637 12.3814 21.609 13.236L13.4995 21.3455C13.3906 21.4544 13.2509 21.5271 13.0992 21.5538L10.6301 21.9886C10.3891 22.0311 10.1427 21.9533 9.96967 21.7803C9.79669 21.6073 9.71894 21.3609 9.76136 21.1199L10.1962 18.6508C10.2229 18.4991 10.2956 18.3594 10.4045 18.2505L18.514 10.141Z"/></svg>',
    video: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>' };
  // the storyboard's view switch (video view / grid view) rides inside the Storyboard tab
  const VIDEO_VIEW = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M16.0596 1.7627C16.6181 1.82306 17.137 2.0914 17.5107 2.51855L20.1914 5.58203C20.5503 5.99216 20.748 6.51852 20.748 7.06348V13C20.748 13.4142 20.4123 13.75 19.998 13.75C19.5839 13.7499 19.248 13.4141 19.248 13V7.06348C19.248 6.88185 19.1821 6.70602 19.0625 6.56934L16.3818 3.50586C16.2573 3.36366 16.0844 3.27404 15.8984 3.25391L15.8174 3.25H5.5C5.08579 3.25 4.75 3.58579 4.75 4V20C4.75 20.4142 5.08579 20.75 5.5 20.75H11.5C11.9142 20.75 12.25 21.0858 12.25 21.5C12.25 21.9142 11.9142 22.25 11.5 22.25H5.5C4.25736 22.25 3.25 21.2426 3.25 20V4C3.25 2.75736 4.25736 1.75 5.5 1.75H15.8174L16.0596 1.7627Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M17.5 13C17.5 13 17.8673 15.2306 18.8184 16.1816C19.7694 17.1327 22 17.5 22 17.5C22 17.5 19.799 17.7553 18.8184 18.6934C17.7932 19.6742 17.5 22 17.5 22C17.5 22 17.2774 19.6641 16.3066 18.6934C15.3359 17.7226 13 17.5 13 17.5C13 17.5 15.2306 17.1327 16.1816 16.1816C17.1327 15.2306 17.5 13 17.5 13Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M8.62402 7.35156C8.85519 7.21753 9.14005 7.2161 9.37207 7.34863L15.3721 10.7803C15.6036 10.9127 15.7477 11.1581 15.75 11.4248C15.7523 11.6915 15.6129 11.9398 15.3838 12.0762L9.38379 15.6445C9.152 15.7824 8.86333 15.7857 8.62891 15.6523C8.39452 15.519 8.25 15.2697 8.25 15V8C8.25 7.7326 8.39272 7.48574 8.62402 7.35156ZM9.75 13.6807L13.5117 11.4434L9.75 9.29199V13.6807Z"/></svg>';
  const BOARD_VIEW = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M9.07715 4.80031C9.07715 4.38609 9.41293 4.05031 9.82715 4.05031H21.7486C22.1629 4.05031 22.4986 4.38609 22.4986 4.80031C22.4986 5.21452 22.1629 5.55031 21.7486 5.55031H9.82715C9.41293 5.55031 9.07715 5.21452 9.07715 4.80031Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.16469 3.59229C3.07374 3.59229 3 3.66602 3 3.75698V5.84248C3 5.93344 3.07374 6.00717 3.16469 6.00717H5.25019C5.34115 6.00717 5.41489 5.93344 5.41489 5.84248V3.75698C5.41489 3.66602 5.34115 3.59229 5.25019 3.59229H3.16469ZM1.5 3.75698C1.5 2.83759 2.24531 2.09229 3.16469 2.09229H5.25019C6.16958 2.09229 6.91489 2.83759 6.91489 3.75698V5.84248C6.91489 6.76186 6.16958 7.50717 5.25019 7.50717H3.16469C2.24531 7.50717 1.5 6.76186 1.5 5.84248V3.75698Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.07715 12.0004C9.07715 11.5862 9.41293 11.2504 9.82715 11.2504H21.7486C22.1629 11.2504 22.4986 11.5862 22.4986 12.0004C22.4986 12.4146 22.1629 12.7504 21.7486 12.7504H9.82715C9.41293 12.7504 9.07715 12.4146 9.07715 12.0004Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.16469 10.7924C3.07374 10.7924 3 10.8661 3 10.9571V13.0426C3 13.1335 3.07374 13.2072 3.16469 13.2072H5.25019C5.34115 13.2072 5.41489 13.1335 5.41489 13.0426V10.9571C5.41489 10.8661 5.34115 10.7924 5.25019 10.7924H3.16469ZM1.5 10.9571C1.5 10.0377 2.24531 9.29236 3.16469 9.29236H5.25019C6.16958 9.29236 6.91489 10.0377 6.91489 10.9571V13.0426C6.91489 13.9619 6.16958 14.7072 5.25019 14.7072H3.16469C2.24531 14.7072 1.5 13.9619 1.5 13.0426V10.9571Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.07715 19.1994C9.07715 18.7852 9.41293 18.4494 9.82715 18.4494H21.7486C22.1629 18.4494 22.4986 18.7852 22.4986 19.1994C22.4986 19.6136 22.1629 19.9494 21.7486 19.9494H9.82715C9.41293 19.9494 9.07715 19.6136 9.07715 19.1994Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M3.16469 17.9926C3.07374 17.9926 3 18.0663 3 18.1572V20.2427C3 20.3337 3.07374 20.4074 3.16469 20.4074H5.25019C5.34115 20.4074 5.41489 20.3337 5.41489 20.2427V18.1572C5.41489 18.0663 5.34115 17.9926 5.25019 17.9926H3.16469ZM1.5 18.1572C1.5 17.2379 2.24531 16.4926 3.16469 16.4926H5.25019C6.16958 16.4926 6.91489 17.2379 6.91489 18.1572V20.2427C6.91489 21.1621 6.16958 21.9074 5.25019 21.9074H3.16469C2.24531 21.9074 1.5 21.1621 1.5 20.2427V18.1572Z"/></svg>';
  const NAME = { video: 'Video', board: 'Storyboard' };   // the view buttons' names, shown on hover before a click
  const sync = () => {
    const tabs = [...src.querySelectorAll('.p-tab')];
    dst.hidden = !tabs.length;
    const seg = [...src.querySelectorAll('.vv-tabview [data-sbview]')];   // both views: Video and Storyboard
    const html = tabs.map(t => {
      const k = t.dataset.tab, on = t.getAttribute('aria-selected') === 'true', label = ((t.querySelector('.p-tab-l') || t).firstChild?.textContent || t.textContent).trim();
      const sw = k === 'video' && seg.length ? `<span class="h-view" role="group" aria-label="View">${seg.map(b => { const vk = b.dataset.sbview, son = b.classList.contains('on');
        return `<span class="h-view-i${son ? ' on' : ''}"><button type="button" class="h-view-b${son ? ' on' : ''}" data-hview="${vk}" aria-pressed="${son}" aria-label="${NAME[vk]}">${vk === 'video' ? VIDEO_VIEW : vk === 'board' ? BOARD_VIEW : b.innerHTML}<span class="h-view-n">${NAME[vk]}</span>${vk === 'video' && !window.TURBO_V5?.hasVideo?.() ? '<span class="h-pv">Previewing clips</span>' : ''}</button>${son ? `<button type="button" class="h-more" data-hmore="${vk}" aria-haspopup="menu" aria-expanded="${menuFor === vk}" aria-label="${NAME[vk]} options" title="Options">${DOTS}</button>` : ''}</span>`; }).join('')}</span>` : '';
      return `<div class="h-tab${sw ? ' has-view' : ''}" role="tab" tabindex="0" aria-selected="${on}" data-htab="${k}">${sw || `${ICON[k] || ICON.video}<span>${label}</span>`}</div>`;
    }).join('');
    if (dst._h !== html) { dst.innerHTML = html; dst._h = html; }   // compare with what was written, not the browser's copy, so the row is only redrawn when it changes (no flicker while the video loads)
  };
  // the ⋯ menu of the chosen view: Video has Export video to Vyond Studio and Download video, Storyboard has Export storyboard.
  // Each item stands in for the app's own button, so its icon, its on/off rule and its message when off stay the same.
  const DOTS = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.25"/><circle cx="8" cy="8" r="1.25"/><circle cx="12.5" cy="8" r="1.25"/></svg>';
  let menuFor = null, menu = null;
  const ITEMS = { video: [['.vv-act[data-vvexpnow]', 'Export video to Vyond Studio'], ['.vv-act[data-vvdlnow]', 'Download video']], board: [['[data-vvscript]', 'Export storyboard', () => BOARD_VIEW]] };
  const closeMenu = () => { menuFor = null; menu?.remove(); menu = null; sync(); };
  const openMenu = (k, anchor) => {
    menu?.remove(); menuFor = k;
    menu = document.createElement('div'); menu.className = 'h-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', `${NAME[k]} options`);
    menu.innerHTML = ITEMS[k].map(([sel, label, ic], n) => { const o = document.querySelector(sel), off = !o || o.getAttribute('aria-disabled') === 'true';
      const why = !o ? 'Not available yet' : off ? ((o.dataset.tip || '').split(' · ').pop() || o.title || '') : '';
      return `<button type="button" role="menuitem" data-hitem="${n}" ${off ? `aria-disabled="true" title="${why}"` : ''}>${ic ? ic() : (o?.innerHTML || '')}<span>${label}</span></button>`; }).join('');
    document.body.appendChild(menu);
    const r = anchor.getBoundingClientRect(); menu.style.top = `${r.bottom + 6}px`; menu.style.left = `${Math.max(8, Math.min(r.left, innerWidth - menu.offsetWidth - 8))}px`;
    menu.addEventListener('click', (e) => { const b = e.target.closest('[data-hitem]'); if (!b) return; const o = document.querySelector(ITEMS[k][+b.dataset.hitem][0]); closeMenu(); o?.click(); });   // the app's own button decides: it acts, or says why it can't
    menu.querySelector('[role="menuitem"]')?.focus(); sync();
  };
  document.addEventListener('click', (e) => { if (menu && !menu.contains(e.target) && !e.target.closest('[data-hmore]')) closeMenu(); }, true);
  document.addEventListener('keydown', (e) => { if (menu && e.key === 'Escape') { const k = menuFor; closeMenu(); dst.querySelector(`[data-hmore="${k}"]`)?.focus(); } });
  dst.addEventListener('click', (e) => {
    const m = e.target.closest('[data-hmore]'); if (m) { e.stopPropagation(); if (menuFor === m.dataset.hmore) closeMenu(); else openMenu(m.dataset.hmore, m); return; }
    const v = e.target.closest('[data-hview]');
    if (v) { const tab = src.querySelector('.p-tab[data-tab="video"]'); if (tab?.getAttribute('aria-selected') !== 'true') tab?.click(); src.querySelector(`.vv-tabview [data-sbview="${v.dataset.hview}"]`)?.click(); return; }
    const b = e.target.closest('[data-htab]'); if (b) src.querySelector(`.p-tab[data-tab="${b.dataset.htab}"]`)?.click();
  });
  dst.addEventListener('keydown', (e) => { const b = e.target.closest('[data-htab]'); if (b && e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } });
  new MutationObserver(sync).observe(src, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected', 'class'], characterData: true });
  sync(); setInterval(sync, 800);
  // the tabs start at the same left edge as the page content (video player / brief) below; a long title is cut short to make room
  const align = () => { if (dst.hidden || !dst.offsetParent) return; const sc = document.getElementById('pScroll'), ti = document.getElementById('pTitle'); if (!sc) return;
    const target = sc.getBoundingClientRect().left + parseFloat(getComputedStyle(sc).paddingLeft);
    if (ti) { ti.style.maxWidth = ''; const room = target - ti.getBoundingClientRect().left - 12; if (ti.getBoundingClientRect().right > target - 12) ti.style.maxWidth = Math.max(0, room) + 'px'; }
    dst.style.marginLeft = '0px'; dst.style.marginLeft = Math.max(0, target - dst.getBoundingClientRect().left) + 'px'; };
  addEventListener('resize', align); new ResizeObserver(align).observe(document.body); setInterval(align, 800); align();
  // the script's title row: "Script" and an On-screen text switch (off by default). The app redraws the row, so it's put back when missing.
  const ostRow = () => { const on = document.body.classList.contains('v5-ost-on');
    return `<span class="v5-sh-t">Script</span><button type="button" class="v5-ost" role="switch" aria-checked="${on}" data-v5ost><span>On-screen text</span><span class="v5-sw" aria-hidden="true"></span></button>`; };
  const ostPut = () => document.querySelectorAll('#vCard .v10-script-head').forEach(h => { if (h.querySelector(':scope > .v5-sh')) return; const d = document.createElement('div'); d.className = 'v5-sh'; d.innerHTML = ostRow(); h.prepend(d); });
  new MutationObserver(ostPut).observe(document.body, { childList: true, subtree: true }); ostPut();
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-v5ost]'); if (!b) return; const on = document.body.classList.toggle('v5-ost-on'); document.querySelectorAll('[data-v5ost]').forEach(x => x.setAttribute('aria-checked', on)); });   // also picks up the first video, which changes no tab
})();</script>
</body>""", 1)
# Version 5: the top-row tabs can ask whether a video has been generated yet (for the Preview label on Video)
_s = '  let S = null; // conversation state'
assert s5.count(_s)==1
s5 = s5.replace(_s, _s + "\n  window.TURBO_V5 = { hasVideo: () => !!(S?.video?.vids || []).length || !!S?.video?.finalizing };")
assert s5.count('#vCard .vs-ost { display: none !important; }   /* Version 4: no on-screen text under the script */\n')==1
s5 = s5.replace('#vCard .vs-ost { display: none !important; }   /* Version 4: no on-screen text under the script */\n', '')   # Version 5 keeps its On-screen text switch
# Version 5: the Storyboard view laid out like the Project brief: a "Storyboard" title, then one table of cells
# (Characters | Music, then one row per scene: picture | Script | On-screen text) with no grey section headers
s5 = s5.replace('</style></head>', """@media (min-width:901px){ #paneBoard:not([hidden]){ width:100%!important; max-width:1200px!important; } }
#paneBoard { gap: 0 !important; }
#paneBoard::before { content: 'Storyboard'; margin-bottom: 24px; font-size: var(--font-size-heading); line-height: var(--line-height-heading); font-weight: 500; color: var(--color-text-heading); }
#paneBoard .sb-card { padding: 0 !important; border: 1px solid var(--color-border-subtle) !important; background: var(--color-background-surface) !important; overflow: hidden; }
#paneBoard .sb-cast { border-radius: 12px 12px 0 0 !important; }
#paneBoard .sb-story { margin-top: -1px !important; border-radius: 0 0 12px 12px !important; }
#paneBoard .sb-card > .sec-h { display: none !important; }
/* Characters | Music: two cells, label above the value */
#paneBoard .sb-cast.fold .sb-rows, #paneBoard .sb-rows { display: flex !important; flex-direction: row; padding: 0; }
#paneBoard .sb-r { flex: 1 1 0; min-width: 0; flex-direction: column; align-items: stretch; gap: 8px; padding: 16px; border-top: 0; }
#paneBoard .sb-r + .sb-r { border-left: 1px solid var(--color-border-subtle); }
#paneBoard .sb-k, #paneBoard .sb-lbl { width: auto !important; margin: 0; font-size: var(--font-size-label-sm); line-height: var(--line-height-label-sm); font-weight: 500; color: var(--color-text-subtle); }
/* one row per scene: picture | Script | On-screen text */
#paneBoard .sb-list { display: flex; flex-direction: column; gap: 0 !important; padding: 0 !important; }
#paneBoard .sb-list .sec.sb-scene { display: flex; gap: 0; align-items: stretch; margin: 0; padding: 0 !important; border: 0 !important; border-top: 1px solid var(--color-border-subtle) !important; border-radius: 0 !important; box-shadow: none !important; background: none !important; }
#paneBoard .sb-scene .sb-pic { flex: none; align-self: flex-start; margin: 16px; }
#paneBoard .sb-body { flex: 1 1 0; min-width: 0; display: flex; flex-direction: row; gap: 0; }
#paneBoard .sb-grp { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 8px; padding: 16px; border-left: 1px solid var(--color-border-subtle); }
#paneBoard .sb-scene .sb-v { font-size: var(--font-size-body); line-height: var(--line-height-body); color: var(--color-text-heading); }
#paneBoard .sb-ost-list { margin: 0; padding-left: 20px; }
@media (max-width: 900px) { #paneBoard .sb-rows, #paneBoard .sec.sb-scene, #paneBoard .sb-body { flex-direction: column; } #paneBoard .sb-r + .sb-r, #paneBoard .sb-grp { border-left: 0; border-top: 1px solid var(--color-border-subtle); } #paneBoard .sb-scene .sb-pic { width: auto; } }
</style></head>""", 1)
open(os.path.join(root,'version-5.html'),'w').write(s5); print('ok v5')

