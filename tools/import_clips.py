"""Download each preset's GIPHY clip as MP4 and convert it to a sharp 16:9 preview loop.

Usage: python3 tools/import_clips.py [preset ids…]   (no ids: all clips)
Writes presets/<id>.mp4 (muted H.264 loop, 480x270) and presets/<id>.jpg (poster),
and lists sources in presets/SOURCES.md. Then run tools/inline_media.py.
Needs ffmpeg and network access to media.giphy.com.
"""
import os, subprocess, sys, tempfile, urllib.request
from PIL import Image

W, H = 480, 270            # GIPHY's MP4 renditions are 480px wide; keep native resolution
MAX_SECONDS = 6
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

# preset id: (giphy id, fit 'crop' | 'pad' | an ffmpeg crop filter run first, poster position 0..1, credit)
CLIPS = {
    'studio':     ('Xc4tLeUWDpEcOQYlpk', 'crop', .5, 'Inside Edition'),
    'split':      ('KIfyMzGH8yEfoumtzb', 'crop', .8, 'see GIPHY page'),
    'explainer':  ('H1MfWxPjc4CtcPBRJi', 'crop', .6, 'The Explainer Studio'),
    'whiteboard': ('pylpD8AoQCf3CQ1oO2', 'pad',  .5, 'Julie Smith Schneider'),
    'characters': ('3oEjHHtieCdUkcuJLq', 'pad',  .7, '423 Motion, Inc.'),
    'motion':     ('xUOxf8p1vZTig3eQuI', 'pad',  .5, 'xponentialdesign'),
    'kinetic':    ('htITitxXWeVTwKL5y3', 'crop', .5, 'see GIPHY page'),
    'social':     ('gPVlUPIgcniAYeGEDy', 'crop=288:162:96:172', .8, 'MOTCHA'),   # below the logo, on the phone
    # Scenes used by the six use-case presets
    'keyvisual':  ('UKubhTGTqVKrs321IQ', 'pad',  .3, 'see GIPHY page'),
    'growth':     ('RCtKcMeeIlIFskmH7C', 'crop', .75, 'The Explainer Studio'),
    'workplace':  ('gHPOb1fEVWu5GHL2tk', 'pad',  .6, 'GiveGab'),
    'captioned':  ('7cQ2vdlA1U62WCvJej', 'crop', .5, 'Holler Studios'),
    'host':       ('2vKiBkAyVn31vKBnWO', 'crop', .5, 'BDHCollective'),
    'flatlay':    ('dRgsTxsmjKL32IW6Sd', 'crop', .5, 'The Explainer Studio'),
}

def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout

def main():
    dest = os.path.join(ROOT, 'presets'); os.makedirs(dest, exist_ok=True)
    lines = ['# Preset preview sources', '',
             'Clips from GIPHY (MP4 renditions), converted to 480×270 muted loops for the prototype.',
             'Check each creator\'s terms before using them beyond internal prototyping.', '']
    tmp = tempfile.mkdtemp()
    only = set(sys.argv[1:])
    for pid, (gid, fit, posterpos, credit) in CLIPS.items():
        lines.append(f'- **{pid}**: https://giphy.com/gifs/{gid} (by {credit})')
        if only and pid not in only: continue
        src = os.path.join(tmp, f'{pid}.mp4')
        urllib.request.urlretrieve(f'https://media.giphy.com/media/{gid}/giphy.mp4', src)
        dur = float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src).strip())
        if fit.startswith('crop='):   # a hand-picked region, then the normal fill
            vf = f'{fit},scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}'
        elif fit == 'crop':
            vf = f'scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}'
        else:  # pad with the clip's own background colour
            probe = os.path.join(tmp, f'{pid}_probe.png')
            run('ffmpeg', '-v', 'error', '-i', src, '-frames:v', '1', probe, '-y')
            r, g, b = Image.open(probe).convert('RGB').getpixel((3, 3))
            vf = f'scale=-2:{H}:flags=lanczos,pad={W}:{H}:(ow-iw)/2:0:color=0x{r:02x}{g:02x}{b:02x}'
        out = os.path.join(dest, f'{pid}.mp4')
        run('ffmpeg', '-v', 'error', '-i', src, '-t', str(min(dur, MAX_SECONDS)), '-an', '-vf', vf + ',format=yuv420p',
            '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-profile:v', 'main', '-movflags', '+faststart', out, '-y')
        run('ffmpeg', '-v', 'error', '-ss', str(min(dur, MAX_SECONDS) * posterpos), '-i', out, '-frames:v', '1',
            '-q:v', '3', os.path.join(dest, f'{pid}.jpg'), '-y')
        for old in ('gif', 'png'):
            p = os.path.join(dest, f'{pid}.{old}')
            if os.path.exists(p): os.remove(p)
        print(f'{pid:11} {os.path.getsize(out) // 1024:4} KB video  {os.path.getsize(os.path.join(dest, pid + ".jpg")) // 1024:3} KB poster')
    open(os.path.join(dest, 'SOURCES.md'), 'w').write('\n'.join(lines) + '\n')

if __name__ == '__main__':
    main()
