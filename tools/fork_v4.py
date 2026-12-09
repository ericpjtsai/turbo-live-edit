# Version 4: builds version-4.html from script-right.html (Version 2) with the chat on the right.
#   python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py      (run all three after every change)
# Wide screens: [ player + thumbnails | script ] [ chat ]. Phones keep Version 2's stacked layout.
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(root,'script-right.html')).read()
css = r"""/* ── Version 4: Version 2 with the chat on the right of the work area ── */
@media (min-width:901px){
  .project .p-main{flex-direction:row-reverse;}
  .project .p-chat{padding-right:16px;box-sizing:content-box;}   /* room from the window's right edge, as the left nav gives Version 2's chat */
  .project .p-work{padding-right:16px;}
}
</style></head>"""
assert s.count("</style></head>")==1
s=s.replace("</style></head>", css)
open(os.path.join(root,'version-4.html'),'w').write(s); print('ok v4')
