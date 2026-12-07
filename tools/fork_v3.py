# Version 3: builds version-3.html from script-right.html (Version 2). Run tools/fork_v2.py first.
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(root,'script-right.html')).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)

css = r"""/* ── Version 3: chat and script as cards on a surface; the player sits on the surface ── */
:root{--v3-surface:#FFF4E8;--v3-ease:cubic-bezier(.65,0,.35,1);--v3-dur:.45s;--v3-chatw:clamp(260px,20vw,300px);--v3-scriptw:var(--v3-chatw);--v3-gap:32px;}
.divider{display:none;}
.page:has(> .main.in-project){background:linear-gradient(180deg,#fff 0%,rgba(255,255,255,0) 40%),linear-gradient(90deg,#fff 0%,rgba(255,238,219,.5) 25%,rgba(255,238,219,.75) 50%,rgba(250,237,232,.5) 75%,#fff 100%) #fff;}
.page:has(> .main.in-project) .navbar,.page:has(> .main.in-project) .nav-main{background:transparent;}
.project{background:transparent;}
.project .p-top{display:none;}
.project .p-main{padding:16px;overflow:hidden;}
.project .p-chat{background:var(--color-background-surface);border:1px solid var(--color-border-subtle);border-radius:16px;box-shadow:none;overflow:clip;}
.project .p-composer-wrap{background:transparent;}
.project .p-work{position:relative;padding:0;flex-direction:column;min-width:0;}
.project .p-card{position:static;background:none;border:0;border-radius:0;box-shadow:none;overflow:visible;}
.project .p-scroll{background:none!important;container-type:normal!important;padding:4px var(--v3-gap) 24px!important;}
.project .p-scroll:has(> #paneVideo:not([hidden])){padding:4px var(--v3-gap) 16px!important;}

/* top bar: title, chat button, view switcher, Generate */
.v3-bar{display:none;}
.project .v3-bar{display:flex;align-items:center;gap:8px;flex:none;height:56px;padding:0 var(--v3-gap);min-width:0;}
.v3-bar #pTitle{flex:0 1 auto;min-width:0;max-width:none;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:500;color:var(--color-text-heading);}
.v3-ic{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:var(--color-icon-default);flex:none;position:relative;transition:background-color .2s ease,color .2s ease;}
.v3-ic:hover{background:var(--color-background-surface-subtle);color:var(--color-text-heading);}
.v3-ic svg{width:20px;height:20px;}
.v3-chatbtn{width:0;margin-left:-8px;opacity:0;visibility:hidden;overflow:hidden;transition:width var(--v3-dur) var(--v3-ease),margin var(--v3-dur) var(--v3-ease),opacity .3s var(--v3-ease),background-color .2s ease,visibility 0s linear var(--v3-dur);}
.v3-dot{position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:var(--color-brand);box-shadow:0 0 0 2px var(--v3-surface);}
.v3-dot[hidden]{display:none;}
.v3-sep{width:1px;height:20px;background:var(--color-border-subtle);flex:none;margin:0 4px;}
.v3-dd{position:relative;flex:none;}
.v3-pill{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px 0 16px;border:1px solid var(--color-border-subtle);border-radius:12px;background:var(--color-background-surface);font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:500;color:var(--color-text-body);transition:background-color .2s ease,border-color .2s ease;}
.v3-pill:hover{background:var(--color-background-surface-hover);}
.v3-pill[aria-expanded="true"]{border-color:var(--color-border-hover);}
.v3-pill > svg{width:16px;height:16px;color:var(--color-icon-default);transition:transform .25s var(--v3-ease);}
.v3-pill[aria-expanded="true"] > svg{transform:rotate(180deg);}
.v3-pill.single{pointer-events:none;padding-right:16px;}
.v3-pill.single > svg{display:none;}
.v3-pill .p-tab-l,.v3-mi .p-tab-l{display:inline-flex;align-items:center;gap:8px;}
.v3-menu{position:absolute;top:calc(100% + 6px);left:0;z-index:30;min-width:200px;padding:8px 0;background:var(--color-background-surface);border:1px solid var(--color-border-subtle);border-radius:12px;box-shadow:0 8px 24px rgba(43,54,59,.12),0 2px 4px rgba(0,0,0,.06);transform-origin:top left;}
.v3-menu:not([hidden]){animation:v3menu .2s var(--v3-ease);}
@keyframes v3menu{from{opacity:0;transform:translateY(-4px) scale(.98);}to{opacity:1;transform:none;}}
.v3-mi{display:flex;align-items:center;gap:8px;width:100%;height:40px;padding:0 16px;font-size:var(--font-size-body);line-height:var(--line-height-body);color:var(--color-text-body);text-align:left;}
.v3-mi:hover,.v3-mi:focus-visible{background:var(--color-background-surface-subtle);outline:none;}
.v3-mi .ck{margin-left:auto;width:16px;height:16px;color:var(--color-brand);visibility:hidden;}
.v3-mi[aria-checked="true"]{color:var(--color-text-heading);font-weight:500;}
.v3-mi[aria-checked="true"] .ck{visibility:visible;}
.v3-bar #pTabs{height:auto;padding:0;background:none;gap:8px;margin-left:auto;align-items:center;flex:none;z-index:auto;}
.v3-bar #pTabs::after{display:none;}
.v3-bar #pTabs .p-tab{display:none;}
.v3-bar .p-tabact{margin:0;align-self:center;}
.v3-scriptbtn{display:none;align-items:center;gap:6px;height:32px;padding:0 12px 0 10px;border:1px solid var(--color-border-subtle);border-radius:8px;background:var(--color-background-surface);font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:500;color:var(--color-text-body);flex:none;}
.v3-scriptbtn:hover{background:var(--color-background-surface-hover);}
.v3-scriptbtn svg{width:16px;height:16px;color:var(--color-icon-default);}
@keyframes v3in{from{opacity:0;transform:translateX(6px);}to{opacity:1;transform:none;}}

@media (min-width:901px){
  .project .p-chat{width:var(--v3-chatw);min-width:0;margin-right:0;align-items:flex-end;transition:width var(--v3-dur) var(--v3-ease),margin var(--v3-dur) var(--v3-ease),opacity .35s var(--v3-ease),visibility 0s;}
  .project .p-chat > *{width:calc(var(--v3-chatw) - 2px);}
  /* the script card spans the full height on the right, next to the bar */
  .project .p-work{--v3-sr:0px;}
  .project .p-work:has(#paneVideo:not([hidden])){--v3-sr:var(--v3-scriptw);}   /* same room on both sides of the player */
  .project .p-work > .v3-bar,.project .p-work > .p-card{margin-right:var(--v3-sr);transition:margin-right var(--v3-dur) var(--v3-ease);}
  .project #paneVideo:not([hidden]){grid-template-columns:minmax(0,1fr)!important;column-gap:0!important;}
  .project #paneVideo #vCard{position:absolute!important;top:0;right:0;bottom:0;left:auto;width:var(--v3-scriptw);margin:0!important;padding:12px 6px 0 12px;background:var(--color-background-surface)!important;border:1px solid var(--color-border-subtle)!important;border-radius:16px!important;box-shadow:var(--shadow-4)!important;z-index:3;transition:transform var(--v3-dur) var(--v3-ease),opacity .35s var(--v3-ease),visibility 0s;}
  .project #paneVideo #vCard .v10-script-head{padding:0 8px 10px 4px!important;}
  .project #paneVideo:not([hidden]){grid-template-rows:auto auto!important;align-content:center;row-gap:0!important;}
  .project #paneVideo .v7-sticky{grid-row:1;}
  .project #paneVideo .v7-scenes{grid-row:2;}
  .project #paneVideo .v7-sticky .vp{width:max(320px, min(100%, calc((100dvh - 214px) * 16 / 9)));}
}
/* smaller screens: one side card at a time. The chat folds away behind a button next to the title;
   opening it pushes the script card out, and the Script button brings it back */
@media (min-width:901px) and (max-width:1199px){
  .project:has(#paneVideo:not([hidden])) .v3-chatbtn{width:32px;margin-left:0;opacity:1;visibility:visible;transition:width var(--v3-dur) var(--v3-ease),margin var(--v3-dur) var(--v3-ease),opacity .3s var(--v3-ease),background-color .2s ease,visibility 0s;}
  .project.v3-chat-open .v3-chatbtn{background:var(--color-background-surface-subtle);color:var(--color-text-heading);}
  .project:has(#paneVideo:not([hidden])):not(.v3-chat-open) .p-chat{width:0;margin-right:0;opacity:0;visibility:hidden;transition:width var(--v3-dur) var(--v3-ease),margin var(--v3-dur) var(--v3-ease),opacity .3s var(--v3-ease),visibility 0s linear var(--v3-dur);}
  .project.v3-chat-open .p-work{--v3-sr:0px!important;}
  .project.v3-chat-open #paneVideo #vCard{transform:translateX(calc(100% + 16px));opacity:0;visibility:hidden;transition:transform var(--v3-dur) var(--v3-ease),opacity .3s var(--v3-ease),visibility 0s linear var(--v3-dur);}
  .project.v3-chat-open:has(#paneVideo:not([hidden])) .v3-scriptbtn{display:inline-flex;animation:v3in .35s var(--v3-ease) both;}
}
@media (max-width:900px){
  .project .p-main{padding:8px;gap:8px;overflow:visible;}
  .project .p-chat{width:auto;}
  .project .v3-bar{padding:0 4px;}
  .project .p-composer-wrap{background:var(--color-background-surface);border-radius:0 0 15px 15px;}   /* sticky under the chat: hide the messages behind it */
  .project .p-scroll,.project .p-scroll:has(> #paneVideo:not([hidden])){padding:4px 8px 24px!important;}
  .project #paneVideo #vCard{background:var(--color-background-surface)!important;border:1px solid var(--color-border-subtle)!important;border-radius:16px!important;box-shadow:var(--shadow-4)!important;padding:12px 8px 0 12px;}
  /* Storyboard view on a small screen: the chat opens as a sheet over the page */
  .project:has(#paneVideo:not([hidden])) .v3-chatbtn{width:32px;margin-left:0;opacity:1;visibility:visible;transition:width var(--v3-dur) var(--v3-ease),margin var(--v3-dur) var(--v3-ease),opacity .3s var(--v3-ease),visibility 0s;}
  .project:has(#paneVideo:not([hidden])) .p-chat{position:fixed;z-index:40;top:8px;bottom:8px;left:8px;width:min(360px,calc(100vw - 16px));margin:0;box-shadow:0 12px 40px rgba(43,54,59,.22);transform:translateX(calc(-100% - 16px));visibility:hidden;transition:transform var(--v3-dur) var(--v3-ease),visibility 0s linear var(--v3-dur);}
  .project.v3-chat-open:has(#paneVideo:not([hidden])) .p-chat{transform:none;visibility:visible;transition:transform var(--v3-dur) var(--v3-ease),visibility 0s;}
  .project:has(#paneVideo:not([hidden])) .p-stream{overflow-y:auto;}
  .project:has(#paneVideo:not([hidden])) .p-composer-wrap{position:static;}
  .project.v3-chat-open:has(#paneVideo:not([hidden])) .v3-scrim{display:block;}
}
.v3-scrim{display:none;position:fixed;inset:0;z-index:39;background:rgba(43,54,59,.24);animation:v3fade .3s var(--v3-ease);}
@keyframes v3fade{from{opacity:0;}to{opacity:1;}}
/* Generate video lives at the bottom of the script card and only shows when it can be used */
.v3-bar .p-tabact{display:none;}
.project #vCard > .p-tabact{flex:none;align-self:stretch;margin:auto -6px 0 -12px;padding:12px 16px 16px;border-top:0;position:relative;z-index:1;box-shadow:0 -2px 8px rgba(0,0,0,.06);background:var(--color-background-surface);border-radius:0 0 15px 15px;animation:v3up .35s var(--v3-ease) both;}
.project #vCard > .p-tabact .btn-sm{width:100%;height:40px;padding:0 16px;border-radius:8px;font-size:var(--font-size-body);line-height:var(--line-height-body);}
.project #vCard > .p-tabact:has(.btn-sm:disabled){display:none;}
/* under the chat box: an info icon for the AI disclaimer (tooltip) on the left, the credits pill on the right;
   the credit details open above the pill, inside the card */
.v3-chatfoot{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 0 0 4px;}
.v3-chatfoot .cr{position:static;}
.v3-info{position:relative;flex:none;width:24px;height:24px;display:inline-grid;place-items:center;border-radius:4px;color:var(--color-icon-default);cursor:help;transition:background-color .2s ease,color .2s ease;}
.v3-info:hover,.v3-info:focus-visible{background:var(--color-background-surface-subtle);color:var(--color-text-body);}
.v3-info svg{width:16px;height:16px;}
.v3-info .tip{top:auto;bottom:calc(100% + 6px);left:-4px;max-width:min(240px,calc(var(--v3-chatw) - 48px));transform:translateY(2px);}
.v3-info:hover .tip,.v3-info:focus .tip{opacity:1;transform:none;}
.project .p-chat .p-composer{position:relative;}
.project .p-composer .cr-pop{top:auto;bottom:calc(100% + 8px);left:-1px;right:-1px;width:auto;}   /* as wide as the chat box, just above it */
.project .p-composer .cr-pop:not([hidden]){animation-name:v3crUp;}
@keyframes v3crUp{from{opacity:0;transform:translateY(4px);}to{opacity:1;transform:none;}}
@keyframes v3up{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
@media (max-width:900px){.project #vCard > .p-tabact{position:sticky;bottom:8px;margin:8px -8px 0 -12px;border-radius:0 0 15px 15px;box-shadow:0 -8px 16px rgba(255,255,255,.9);}}
/* One inset for both side cards: every piece sits 16px from the card's left and right edges */
#paneVideo #vCard.p-card,.project #paneVideo #vCard{padding-left:0!important;padding-right:0!important;}
.project #paneVideo #vCard .v10-script-head{padding-left:16px!important;padding-right:16px!important;}
.project #paneVideo #vCard .v10-script-list{padding-left:16px;padding-right:16px;scrollbar-gutter:auto;}
#paneVideo #vCard .v10-row{padding-left:16px;padding-right:16px;}   /* the edit button sits on the time line, so the text needs no extra room on the right */
.project #vCard > .p-tabact{margin-left:0!important;margin-right:0!important;}
.project .p-chat .p-stream{padding-left:16px;padding-right:16px;}
.v3-chatfoot{padding:0;}
.project #paneVideo #vCard .v10-script-head .v10-dl{margin-right:0;}
/* lighter grey for the person's own messages */
.project .p-chat .p-bubble{background:var(--color-background-surface-hover);}
/* switching tabs: the layout jumps straight to its new size (the slide is kept for opening and closing the chat) */
.project.v3-snap .p-work > *,.project.v3-snap .p-chat,.project.v3-snap .v3-chatbtn,.project.v3-snap #vCard{transition:none!important;}
/* the card holding the panes stays inside the window, so a long brief scrolls inside it */
.project .p-work > .p-card{min-height:0;}
/* switching views: the new view fades in (the brief also rises a little) */
@keyframes v3fade{from{opacity:0;}to{opacity:1;}}
@keyframes v3rise{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
.project #paneVideo.v3-enter{animation:v3fade .35s var(--v3-ease) both;}
.project #paneBrief.v3-enter{animation:v3rise .4s var(--v3-ease) both;}
/* thumbnails never shrink below a readable size; on narrow players the strip scrolls instead */
@media (max-width:900px){
  .project #paneVideo .vthumb{flex:none;width:96px;min-width:96px;}
  .project #paneVideo .vthumbs{overflow-x:auto;overflow-y:hidden;gap:8px;padding:2px 2px 8px;scroll-padding-inline:2px;}
}
/* Credits: a usage ring next to the upload button. Hover shows the % used, click opens the balance */
.project .p-composer .cr{grid-area:cr;position:static;}
.project .p-composer .cr-btn{position:relative;width:32px;height:32px;padding:0;gap:0;background:transparent;box-shadow:none;border-radius:8px;color:var(--color-icon-default);}
.project .p-composer .cr-btn:hover,.project .p-composer .cr-btn[aria-expanded="true"]{background:var(--color-background-surface-subtle);box-shadow:none;}
.project .p-composer .cr-btn > :not(.v3-ring):not(.v3-crtip){display:none;}
.v3-ring{width:18px;height:18px;transform:rotate(-90deg);}
.v3-ring circle{fill:none;stroke-width:2.5;}
.v3-ring .bg{stroke:var(--color-border-subtle);}
.v3-ring .fg{stroke:var(--color-icon-default);stroke-linecap:round;transition:stroke-dasharray .4s var(--v3-ease);}
.project .p-composer .cr[data-level="low"] .v3-ring .fg{stroke:var(--color-brand);}
.v3-crtip{position:absolute;bottom:calc(100% + 6px);left:50%;display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:var(--color-background-layer-inverse-hover);color:#fff;font-size:var(--font-size-caption);line-height:var(--line-height-caption);font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;pointer-events:none;opacity:0;transform:translate(-50%,2px);transition:opacity .15s ease,transform .15s ease;}
.project .p-composer .cr-btn:hover .v3-crtip,.project .p-composer .cr-btn:focus-visible .v3-crtip{opacity:1;transform:translate(-50%,0);}
.project .p-composer .cr-btn[aria-expanded="true"] .v3-crtip{opacity:0;}
/* Credit balance menu, laid out like Claude's usage limits: a quiet title, one row with the reset date and % used, a thin bar */
.project .p-composer .cr-pop{padding:16px;display:flex;flex-direction:column;gap:8px;border-radius:12px;}
.project .p-composer .cr-pop .cr-t{min-height:0;padding:0 0 4px;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:400;color:var(--color-text-subtle);}
.v3-cr-row{display:flex;align-items:baseline;justify-content:space-between;gap:12px;font-size:var(--font-size-body);line-height:var(--line-height-body);font-weight:400;color:var(--color-text-heading);}
.v3-cr-meta{display:inline-flex;gap:8px;color:var(--color-text-subtle);white-space:nowrap;}
.v3-cr-pct{min-width:3ch;text-align:right;color:var(--color-text-body);font-variant-numeric:tabular-nums;}
.project .p-composer .cr-pop .cr-bar{height:4px;border-radius:9999px;background:var(--color-background-surface-subtle);}
.project .p-composer .cr-pop .cr-bar i{border-radius:9999px;background:var(--color-brand);transition:width .4s var(--v3-ease);}
.v3-cr-left{font-size:var(--font-size-caption-para);line-height:var(--line-height-caption-para);color:var(--color-text-subtle);font-variant-numeric:tabular-nums;}
/* both cards start their content 16px from the top */
.project .p-chat .p-stream{padding-top:16px;}
#paneVideo #vCard.p-card,.project #paneVideo #vCard{padding-top:16px!important;}
/* chat box laid out like Claude's: the text runs the full width, the upload and send buttons sit in a row below */
.project .p-chat .p-composer{display:grid;grid-template-columns:auto 1fr auto;grid-template-areas:"ctx ctx ctx ctx" "txt txt txt txt" "up cr . send";grid-template-columns:auto auto 1fr auto;align-items:center;gap:8px 4px;min-height:0;padding:12px;}
.project .p-chat .p-composer .p-ctx{grid-area:ctx;}
.project .p-chat .p-composer textarea{grid-area:txt;padding:0 4px;}
.project .p-chat .p-composer .up{grid-area:up;width:32px;height:32px;padding:8px;border-radius:8px;}
.project .p-chat .p-composer .send-btn,.project .p-chat .p-composer .p-submit{grid-area:send;}
/* Wide screens: the title bar lines up with the first thing inside each card (card top + 1px border + 16px) */
@media (min-width:901px){.project .v3-bar{height:36px;margin-top:17px;margin-bottom:3px;}}
/* Colour, not shadow, sets the boxes apart: light grey cards, a plain white chat box */
#paneVideo #vCard.p-card,.project #paneVideo #vCard{box-shadow:none!important;border-color:transparent!important;}
/* Wide screens: the script column sits on the page itself, set off from the video by one faint line */
@media (min-width:901px){
  .project #paneVideo #vCard{background:transparent!important;border:0!important;border-radius:0!important;overflow:visible!important;}
  /* the line sits halfway: 24px from the video, 24px from the script */
  .project #paneVideo #vCard::before{content:"";position:absolute;left:-8px;top:16px;bottom:0;border-left:1px solid var(--color-border-subtle);pointer-events:none;}   /* starts level with the Script tab */
  .project #vCard > .p-tabact{background:transparent;border-radius:0;box-shadow:0 -6px 8px -6px rgba(0,0,0,.08);}
}
.project .p-chat .p-composer{background:var(--color-background-surface);border:1px solid var(--color-border-subtle);box-shadow:var(--shadow-4);}
.project .p-chat .p-composer:focus-within{border-color:var(--color-border-hover);box-shadow:var(--shadow-4);}
</style></head>"""
rep('</style></head>', css)

js = r"""<script>
(()=>{const pv=document.getElementById('paneVideo'),pr=pv&&pv.closest('.project');if(!pr)return;
  const pb=document.getElementById('paneBrief');
  const enter=el=>{if(!el||el.hidden)return;el.classList.remove('v3-enter');void el.offsetWidth;el.classList.add('v3-enter');};
  [pv,pb].forEach(el=>el&&el.addEventListener('animationend',e=>{if(e.target===el)el.classList.remove('v3-enter');}));
  new MutationObserver(()=>{pr.classList.add('v3-snap');requestAnimationFrame(()=>requestAnimationFrame(()=>pr.classList.remove('v3-snap')));
      enter(pv.hidden?pb:pv);})
    .observe(pv,{attributes:true,attributeFilter:['hidden']});})();

/* Version 3 layout: top bar with the title, chat button and view switcher */
(() => {
  const $ = s => document.querySelector(s);
  const project = $('#project'), work = $('.p-work'), card = $('.p-card'), pTabs = $('#pTabs'), title = $('#pTitle'), pInput = $('#pInput'), stream = $('#pStream');
  if (!project || !work || !card || !pTabs || !title) return;
  const CHAT = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M3.25 5.75a2.5 2.5 0 0 1 2.5-2.5h8.5a2.5 2.5 0 0 1 2.5 2.5v5.5a2.5 2.5 0 0 1-2.5 2.5H9.5l-3.75 3v-3a2.5 2.5 0 0 1-2.5-2.5z"/></svg>';
  const CHEV = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg>';
  const CHECK = '<svg class="ck" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m3.5 8.5 3 3 6-7"/></svg>';
  const PANEL = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2.75" y="3.75" width="14.5" height="12.5" rx="2"/><path d="M12.25 3.75v12.5"/></svg>';
  const bar = document.createElement('div'); bar.className = 'v3-bar';
  bar.innerHTML = `<button type="button" class="v3-ic v3-chatbtn" aria-label="Show chat" title="Show chat" aria-expanded="false">${CHAT}<i class="v3-dot" hidden></i></button><span class="v3-sep" aria-hidden="true"></span><div class="v3-dd"><button type="button" class="v3-pill" aria-haspopup="menu" aria-expanded="false" aria-label="Switch view"><span class="v3-pill-l p-tab-l"></span>${CHEV}</button><div class="v3-menu" role="menu" aria-label="Views" hidden></div></div><button type="button" class="v3-scriptbtn" aria-label="Show script" title="Show script">${PANEL}<span>Script</span></button>`;
  bar.prepend(title);
  bar.insertBefore(pTabs, bar.querySelector('.v3-scriptbtn'));
  work.insertBefore(bar, card);

  // The credits move into the chat box; the AI disclaimer is removed
  const disc = $('.p-chat .p-disc'), credits = $('#credits');
  if (disc && credits) {
    disc.remove();   // no disclaimer under the chat box
    const comp = $('.p-chat .p-composer');
    if (comp) comp.appendChild(credits);
    const crBtn = credits.querySelector('#crBtn');
    crBtn.removeAttribute('title');
    crBtn.insertAdjacentHTML('beforeend', '<svg class="v3-ring" viewBox="0 0 20 20" aria-hidden="true"><circle class="bg" cx="10" cy="10" r="7.5"/><circle class="fg" cx="10" cy="10" r="7.5" pathLength="100" stroke-dasharray="0 100"/></svg><span class="v3-crtip" aria-hidden="true"></span>');
    const pop = credits.querySelector('#crPop');
    pop.innerHTML = '<h2 class="cr-t" id="crTitle">Turbo credit balance</h2>'
      + '<div class="v3-cr-row"><span>Credits used</span><span class="v3-cr-meta"><span data-cr="resets"></span><span class="v3-cr-pct" data-cr="percent"></span></span></div>'
      + '<div class="cr-bar" data-cr="bar" role="progressbar" aria-label="Credits used" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i style="width:0%"></i></div>'
      + '<div class="v3-cr-left"><span data-cr="available"></span> credits available</div>';
    const ring = crBtn.querySelector('.v3-ring .fg'), tip = crBtn.querySelector('.v3-crtip');
    const showUse = (b) => {
      b = b || (window.TurboCredits && TurboCredits.get()); if (!b) return;
      const used = b.total > 0 ? Math.max(0, Math.min(100, Math.round((1 - b.available / b.total) * 100))) : 0;
      ring.setAttribute('stroke-dasharray', `${used} 100`);
      const q = (k) => pop.querySelector(`[data-cr="${k}"]`);
      q('percent').textContent = `${used}%`;
      q('available').textContent = Math.max(0, Math.floor(b.available)).toLocaleString('en-US');
      const d = new Date(`${b.resetsOn}T00:00:00`); q('resets').textContent = isNaN(d) ? '' : `Resets ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
      q('bar').setAttribute('aria-valuenow', used); q('bar').firstElementChild.style.width = `${used}%`;
      tip.textContent = `${used}% used`;
      crBtn.setAttribute('aria-label', `Turbo credits: ${used}% used`);
    };
    window.addEventListener('turbo:credits', (e) => showUse(e.detail));
    showUse();
  }

  // Chat panel on smaller screens
  const narrow = matchMedia('(max-width:1199px)');
  const paneVideo = $('#paneVideo');
  const scrim = document.createElement('div'); scrim.className = 'v3-scrim'; scrim.setAttribute('aria-hidden', 'true'); project.appendChild(scrim);
  const chatBtn = bar.querySelector('.v3-chatbtn'), dot = bar.querySelector('.v3-dot');
  const isOpen = () => project.classList.contains('v3-chat-open');
  const collapsed = () => narrow.matches && !!paneVideo && !paneVideo.hidden && !isOpen();
  const setChat = (open) => {
    project.classList.toggle('v3-chat-open', open);
    chatBtn.setAttribute('aria-expanded', open);
    const l = open ? 'Hide chat' : 'Show chat'; chatBtn.title = l; chatBtn.setAttribute('aria-label', l);
    if (open) dot.hidden = true;
  };
  chatBtn.addEventListener('click', () => setChat(!isOpen()));
  bar.querySelector('.v3-scriptbtn').addEventListener('click', () => setChat(false));
  scrim.addEventListener('click', () => setChat(false));
  narrow.addEventListener('change', () => setChat(false));
  if (stream) new MutationObserver(ms => { if (collapsed() && ms.some(m => m.addedNodes.length)) dot.hidden = false; }).observe(stream, { childList: true });
  // anything that puts the cursor in the chat box (Edit scene, edit a queued change, music edit) opens the chat first
  if (pInput) { const focus0 = pInput.focus; pInput.focus = function (o) { if (collapsed()) setChat(true); return focus0.call(this, o); }; }

  // View switcher: a dropdown over the existing tabs
  const pill = bar.querySelector('.v3-pill'), pillL = bar.querySelector('.v3-pill-l'), menu = bar.querySelector('.v3-menu');
  const tabs = () => [...pTabs.querySelectorAll('.p-tab')];
  const labelOf = t => (t.querySelector('.p-tab-l') || t).innerHTML;
  const build = () => { menu.innerHTML = tabs().map((t, k) => `<button type="button" class="v3-mi" role="menuitemradio" aria-checked="${t.getAttribute('aria-selected') === 'true'}" data-v3tab="${k}"><span class="p-tab-l">${labelOf(t)}</span>${CHECK}</button>`).join(''); };
  const sync = () => {
    const ts = tabs(), cur = ts.find(t => t.getAttribute('aria-selected') === 'true') || ts[0];
    const html = cur ? labelOf(cur) : ''; if (pillL.innerHTML !== html) pillL.innerHTML = html;
    pill.classList.toggle('single', ts.length < 2);
    if (!menu.hidden) build();
  };
  const openMenu = (on) => {
    if (on && tabs().length < 2) return;
    menu.hidden = !on; pill.setAttribute('aria-expanded', on);
    if (on) { build(); (menu.querySelector('[aria-checked="true"]') || menu.firstElementChild)?.focus(); }
  };
  pill.addEventListener('click', () => openMenu(menu.hidden));
  pill.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(true); } });
  menu.addEventListener('click', e => {
    const b = e.target.closest('[data-v3tab]'); if (!b) return;
    const t = tabs()[+b.dataset.v3tab]; openMenu(false); pill.focus();
    if (t && t.getAttribute('aria-selected') !== 'true') t.click();
  });
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('.v3-mi')], i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus(); }
    if (e.key === 'Escape' || e.key === 'Tab') { openMenu(false); if (e.key === 'Escape') { e.stopPropagation(); pill.focus(); } }
  });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('.v3-dd')) openMenu(false); }, true);
  new MutationObserver(sync).observe(pTabs, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'hidden'] });
  sync();
})();
/* The chat card is narrow: when the chat box is empty and its placeholder doesn't fit on one line, show it on two
   (a textarea placeholder can't be cut short with an ellipsis) */
(() => {
  const ta = document.getElementById('pInput'); if (!ta) return;
  const ctx = document.createElement('canvas').getContext('2d');
  const fit = () => {
    if (ta.value) return;
    const cs = getComputedStyle(ta), lh = parseFloat(cs.lineHeight) || 20;
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const wide = ctx.measureText(ta.placeholder || '').width > ta.clientWidth;
    ta.style.height = wide ? `${2 * lh}px` : `${lh}px`;
  };
  const soon = () => requestAnimationFrame(fit);
  ta.addEventListener('input', soon);
  addEventListener('resize', soon);
  new MutationObserver(soon).observe(ta, { attributes: true, attributeFilter: ['placeholder'] });
  new ResizeObserver(soon).observe(ta.parentElement);
  document.fonts?.ready.then(soon);
  soon();
})();
</script>
</body>"""
rep('</body>', js)
rep("let act = pTabs.querySelector('.p-tabact'); if (!act) { act = document.createElement('div'); act.className = 'p-tabact'; }\n    pTabs.appendChild(act);",
    "let act = window.__v3Act || (window.__v3Act = Object.assign(document.createElement('div'), { className: 'p-tabact' }));\n    ($('#vCard') || pTabs).appendChild(act);   // Version 3: at the bottom of the script card")
rep("    renderMusic();\n    const list=$('#v10ScriptList');", "    renderMusic(); if (window.__v3Act) el.appendChild(window.__v3Act);\n    const list=$('#v10ScriptList');")
open(os.path.join(root,'version-3.html'),'w').write(s); print('ok v3')
