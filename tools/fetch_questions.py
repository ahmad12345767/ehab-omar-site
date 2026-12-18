"""Copies each exam's question list from the institute's current site, for the demo.

For every exam with a worked solution (solution_id in data/exams.json) it reads
  https://ehabomar.co.il/course/exam/id/<id>/question_id/first      → the question circles and their titles
  https://ehabomar.co.il/course/exam/id/<id>/question_id/<question>  → that question's solution file(s)
and writes data/questions.json:  { "<id>": [ {"t": title, "pdf": [file names], "img": [image URLs]}, … ], … }

Pages are saved in _source/details/ as they arrive, so a second run only fetches what is missing.
It waits between requests to stay gentle on their server. In the real handover this file is not
needed: the platform has the same titles and files in its own database (see HANDOVER.md).

Run:  python3 tools/fetch_questions.py            (all exams)
      python3 tools/fetch_questions.py 783 784    (only these ids)"""
import json, os, re, sys, time, html, urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CACHE = os.path.join(ROOT, '_source', 'details')
OUT = os.path.join(ROOT, 'data', 'questions.json')
BASE = 'https://ehabomar.co.il/course/exam/id/{}/question_id/{}'
PAUSE = 0.5
os.makedirs(CACHE, exist_ok=True)


def get(det, q):
    path = os.path.join(CACHE, f'{det}-{q}.html')
    if os.path.exists(path) and os.path.getsize(path) > 1000:
        return open(path, encoding='utf-8').read()
    for attempt in range(4):
        try:
            req = urllib.request.Request(BASE.format(det, q), headers={'User-Agent': 'Mozilla/5.0 (Macintosh)'})
            text = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'replace')
            open(path, 'w', encoding='utf-8').write(text)
            time.sleep(PAUSE)
            return text
        except Exception as e:
            print(f'  retry {det}/{q}: {e}', flush=True)
            time.sleep(3 * (attempt + 1))
    return ''


def attr(tag, name):
    m = re.search(rf'\b{name}="([^"]*)"', tag)
    return html.unescape(m.group(1)) if m else ''


def nav(page):
    """The question circles: [(question id, title, is current)]"""
    out = []
    for tag in re.findall(r'<a\b[^>]*question_id/\d+[^>]*>', page):
        qid = re.search(r'question_id/(\d+)', tag).group(1)
        if any(q == qid for q, _, _ in out):
            continue
        out.append((qid, attr(tag, 'title'), 'current_question' in attr(tag, 'class')))
    return out


def files(page):
    """The solution file(s) on a question page: PDFs and images inside the answer area."""
    i = page.find('quiz-ans-content')
    part = page[i:i + 20000] if i >= 0 else ''
    end = part.find('</section>')                      # the answer area ends here (a course banner follows)
    part = part[:end] if end > 0 else part
    pdfs = list(dict.fromkeys(re.findall(r'uploads/uploads/([0-9a-f]{32})\.pdf', part)))
    imgs = list(dict.fromkeys(u for u in re.findall(r'<img\b(?![^>]*banner)[^>]*src="([^"]+)"', part) if '/uploads/' in u))
    h3 = re.search(r'exam_question_title[^>]*>(.*?)</h3>', part, re.S)
    return pdfs, imgs, html.unescape(re.sub(r'<[^>]+>', '', h3.group(1))).strip() if h3 else ''


def clean(title):
    """«سؤال 2 - متّجهات:» → «متّجهات»"""
    t = re.sub(r'^\s*\d+\s*\.\s*', '', title)
    t = re.sub(r'^\s*سؤال\s*\d+\s*[-–—:]?\s*', '', t)
    return t.strip(' :-–—‏‎')


def exam(det):
    first = get(det, 'first')
    circles = nav(first)
    qs = []
    if not circles:                      # one question only, or no circles: take the page itself
        pdfs, imgs, h3 = files(first)
        if pdfs or imgs:
            qs.append({'t': clean(h3), 'pdf': pdfs, 'img': imgs})
    for k, (qid, title, current) in enumerate(circles):
        page = first if (current or k == 0 and not any(c for _, _, c in circles)) else get(det, qid)
        pdfs, imgs, h3 = files(page)
        qs.append({'t': clean(title) or clean(h3), 'pdf': pdfs, 'img': imgs})
    return qs


def main():
    listing = json.load(open(os.path.join(ROOT, 'data', 'exams.json'), encoding='utf-8'))
    ids = [str(e['solution_id']) for sub in listing.values() for g in sub for e in g['exams'] if e['solution_id']]
    ids = list(dict.fromkeys(ids))
    if len(sys.argv) > 1:
        ids = [i for i in sys.argv[1:]]
    data = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {}
    with ThreadPoolExecutor(3) as pool:                  # three at a time: gentle, and about an hour becomes twenty minutes
        jobs = {pool.submit(exam, det): det for det in ids}
        for n, job in enumerate(as_completed(jobs), 1):
            det = jobs[job]
            qs = data[det] = job.result()
            print(f'{n}/{len(ids)}  {det}: {len(qs)} questions  ' + ' | '.join(q['t'] for q in qs), flush=True)
            if n % 10 == 0:
                json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print('done', len(data), 'exams', sum(len(v) for v in data.values()), 'questions')


if __name__ == '__main__':
    main()
