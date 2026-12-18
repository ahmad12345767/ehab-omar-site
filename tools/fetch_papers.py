#!/usr/bin/env python3
"""Copy every exam paper PDF listed in assets/data/exams.js into files/, for the GitHub preview.

A page may only read PDFs from its own site, so the preview (on github.io) draws the exam papers from these
copies. On ehabomar.co.il the viewer reads /uploads/uploads/ instead, so files/ need not be installed there.
Run it after tools/build_data.py adds exams. The per-question solution PDFs (about 1.9 GB, over GitHub Pages'
1 GB per site) live in two more repositories, ehab-omar-solutions-1 (file names 00–7c) and -2 (the rest).
"""
import concurrent.futures, pathlib, re, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'files'
want = set(re.findall(r'[0-9a-f]{32}', (ROOT / 'assets/data/exams.js').read_text()))
OUT.mkdir(exist_ok=True)

def get(h):
    f = OUT / f'{h}.pdf'
    if f.exists() and f.stat().st_size:
        return 0
    data = urllib.request.urlopen(f'https://ehabomar.co.il/uploads/uploads/{h}.pdf', timeout=60).read()
    assert data[:4] == b'%PDF', h
    f.write_bytes(data)
    return 1

with concurrent.futures.ThreadPoolExecutor(12) as pool:
    new = sum(pool.map(get, sorted(want)))
gone = [f for f in OUT.glob('*.pdf') if f.stem not in want]
for f in gone:
    f.unlink()
print(f'{len(want)} papers in files/: {new} downloaded, {len(gone)} no longer listed removed')
