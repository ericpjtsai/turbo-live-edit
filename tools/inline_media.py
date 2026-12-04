"""Embed presets/*.jpg + *.mp4 into index.html as data URIs so the prototype is one self-contained file.
Re-run after replacing any preset GIF/PNG:  python3 tools/inline_media.py
"""
import base64, json, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
html_path = os.path.join(ROOT, 'index.html')
media = {}
for f in sorted(os.listdir(os.path.join(ROOT, 'presets'))):
    pid, ext = os.path.splitext(f)
    kind = {'.jpg': ('poster', 'image/jpeg'), '.png': ('poster', 'image/png'), '.mp4': ('video', 'video/mp4')}.get(ext)
    if not kind: continue
    data = base64.b64encode(open(os.path.join(ROOT, 'presets', f), 'rb').read()).decode()
    media.setdefault(pid, {})[kind[0]] = f'data:{kind[1]};base64,{data}'
block = f'<script>window.PRESET_MEDIA = {json.dumps(media)};</script>'
html = open(html_path).read()
html = re.sub(r'(<!-- PRESET-MEDIA:START[^>]*-->).*?(<!-- PRESET-MEDIA:END -->)', lambda m: m.group(1) + '\n' + block + '\n' + m.group(2), html, flags=re.S)
open(html_path, 'w').write(html)
print('embedded', len(media), 'presets,', len(block) // 1024, 'KB')
