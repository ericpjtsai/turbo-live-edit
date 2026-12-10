# Version 4: builds version-4.html from script-right.html (Version 2), with the chat back on the left.
#   python3 tools/fork_v2.py && python3 tools/fork_v3.py && python3 tools/fork_v4.py      (run all three after every change)
# Wide screens: [ chat ] [ player + thumbnails | script ], the same layout as Version 2.
import os
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s=open(os.path.join(root,'script-right.html')).read()
open(os.path.join(root,'version-4.html'),'w').write(s); print('ok v4')
