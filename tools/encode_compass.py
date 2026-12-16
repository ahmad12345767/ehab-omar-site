"""Encodes the Blender compass render (_source/compass/c###.png, RGBA) into assets/compass/f###.webp with alpha."""
import os, glob
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
src = sorted(glob.glob(f'{ROOT}/_source/compass/c*.png'))
os.makedirs(f'{ROOT}/assets/compass', exist_ok=True)
tot = 0
for p in src:
    out = f"{ROOT}/assets/compass/f{os.path.basename(p)[1:4]}.webp"
    if not (os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(p)):
        Image.open(p).convert('RGBA').save(out, 'WEBP', quality=80, alpha_quality=80, method=6)
    tot += os.path.getsize(out)
print(len(src), 'frames', f'{tot / 1e6:.1f} MB')
