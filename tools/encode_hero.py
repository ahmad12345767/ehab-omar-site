"""Encodes the Blender renders into the web sequences the home page plays:
  _source/render/f###.png   (16:9) -> assets/hero/lg (1600 wide, large screens) and assets/hero/md (960 wide)
  _source/render_p/f###.png (9:16) -> assets/hero/sm (720 wide, phones)"""
import os, glob
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
JOBS = [('render', (('lg', 1600, 72), ('md', 960, 70))), ('render_p', (('sm', 720, 70),))]
ODD_ONLY = {'render_p'}  # phones play every other frame

for folder, outs in JOBS:
    src = sorted(glob.glob(f'{ROOT}/_source/{folder}/f*.png'))
    if folder in ODD_ONLY:
        src = [p for p in src if int(os.path.basename(p)[1:4]) % 2 == 1]
    tot = {d: 0 for d, _, _ in outs}
    for d, _, _ in outs:
        os.makedirs(f'{ROOT}/assets/hero/{d}', exist_ok=True)
    for p in src:
        name = os.path.basename(p).replace('.png', '.webp')
        im = None
        for d, w, q in outs:
            out = f'{ROOT}/assets/hero/{d}/{name}'
            if not (os.path.exists(out) and os.path.getmtime(out) > os.path.getmtime(p)):
                im = im or Image.open(p).convert('RGB')
                (im if im.width == w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)).save(out, 'WEBP', quality=q, method=6)
            tot[d] += os.path.getsize(out)
    print(folder, len(src), 'frames', {k: f'{v / 1e6:.1f} MB' for k, v in tot.items()})
