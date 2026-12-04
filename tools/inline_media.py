"""Embed presets/*.jpg + *.mp4 and scenes/*.jpg into index.html as data URIs so the prototype is one self-contained file.
Re-run after replacing any preset clip or scene picture:  python3 tools/inline_media.py
"""
import base64, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
html_path = os.path.join(ROOT, 'index.html')
KINDS = {'.jpg': ('poster', 'image/jpeg'), '.png': ('poster', 'image/png'), '.mp4': ('video', 'video/mp4')}

def collect(folder):
    media = {}
    for f in sorted(os.listdir(os.path.join(ROOT, folder))):
        pid, ext = os.path.splitext(f)
        kind = KINDS.get(ext)
        if not kind: continue
        data = base64.b64encode(open(os.path.join(ROOT, folder, f), 'rb').read()).decode()
        media.setdefault(pid, {})[kind[0]] = f'data:{kind[1]};base64,{data}'
    return media

html = open(html_path).read()
for marker, folder, var in [('PRESET-MEDIA', 'presets', 'PRESET_MEDIA'), ('SCENE-MEDIA', 'scenes', 'SCENE_MEDIA')]:
    media = collect(folder)
    block = f'<script>window.{var} = {json.dumps(media)};</script>'
    html, n = re.subn(rf'(<!-- {marker}:START[^>]*-->).*?(<!-- {marker}:END -->)', lambda m: m.group(1) + '\n' + block + '\n' + m.group(2), html, flags=re.S)
    if not n: raise SystemExit(f'index.html has no {marker} markers')
    print(f'{folder}: embedded', len(media), 'items,', len(block) // 1024, 'KB')
open(html_path, 'w').write(html)
