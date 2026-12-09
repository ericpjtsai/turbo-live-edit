# Version 4: builds version-4.html from version-3.html (Version 3) with the chat on the right.
#   python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py      (run all three after every change)
# Wide screens:  [ player + thumbnails | script ] [ chat ]   — the work reads first, the chat is the assistant at the side.
# 901–1199px:    the chat folds behind the chat button, now at the right end of the bar; opening it pushes the script out.
# Phones:        the chat is a sheet that slides in from the right.
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(root,'version-3.html')).read()
css = r"""/* ── Version 4: the chat card moves to the right of the work area ── */
@media (min-width:901px){
  .project .p-main{flex-direction:row-reverse;}
  .project .p-chat{align-items:flex-start;}   /* folds towards the right edge */
  .project .p-work .p-scroll,.project .p-work .v3-bar{padding-left:16px!important;}   /* the work starts near the left edge */
  .project .p-work .v3-bar{padding-left:16px;}
  .project .v3-bar #pTabs{order:0;} .project .v3-scriptbtn{order:1;} .project .v3-sep{order:2;} .project .v3-chatbtn{order:3;}   /* chat button at the right end, above the chat */
}
@media (min-width:901px) and (max-width:1199px){
  .project:has(#paneVideo:not([hidden])):not(.v3-chat-open) .p-chat{margin-left:0;}
}
@media (max-width:900px){
  .project .v3-bar #pTabs{order:0;} .project .v3-scriptbtn{order:1;} .project .v3-sep{order:2;} .project .v3-chatbtn{order:3;}
  .project:has(#paneVideo:not([hidden])) .p-chat{left:auto;right:8px;transform:translateX(calc(100% + 16px));}
  .project.v3-chat-open:has(#paneVideo:not([hidden])) .p-chat{transform:none;}
}
</style></head>"""
assert s.count("</style></head>")==1
s=s.replace("</style></head>", css)
open(os.path.join(root,'version-4.html'),'w').write(s); print('ok v4')
