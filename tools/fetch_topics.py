"""Copies the institute's topic tags from its current site, for the demo's topic finder.

The current exams page (https://ehabomar.co.il/course/exams/subject_id/<n>) has «اختر الموضوع» and
«اختر الموضوع الثانوي»: every question is tagged with a topic, and some with a sub-topic. The tags live in
the platform's database, so this asks the page's own two requests for them:
  POST /course/getSubTopics   topic=<id>                     → the topic's sub-topics
  POST /course/filterExams    topic=<id>&subTopic=<id>&…     → every question with that tag (exam id, Q number)
and writes data/topics.json:
  { "<subject id>": [ {"t": topic, "subs": [sub-topic, …], "hits": [[exam id, question number, sub index or -1], …]}, … ] }

Replies are saved in _source/topics/, so a second run only asks for what is missing. In the real handover
this file is not needed: the platform has the same tags in its own database (see HANDOVER.md).

Run:  python3 tools/fetch_topics.py"""
import html, json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CACHE = os.path.join(ROOT, '_source', 'topics')
OUT = os.path.join(ROOT, 'data', 'topics.json')
SITE = 'https://ehabomar.co.il'
SUBJECTS = [1, 2, 3, 4]
PAUSE = 0.4
os.makedirs(CACHE, exist_ok=True)


def fetch(path, data=None, name=None):
    file = os.path.join(CACHE, name) if name else None
    if file and os.path.exists(file) and os.path.getsize(file) > 50:
        return open(file, encoding='utf-8').read()
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    for attempt in range(4):
        try:
            req = urllib.request.Request(SITE + path, data=body, headers={'User-Agent': 'Mozilla/5.0 (Macintosh)', 'X-Requested-With': 'XMLHttpRequest'})
            text = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'replace')
            if file:
                open(file, 'w', encoding='utf-8').write(text)
            time.sleep(PAUSE)
            return text
        except Exception as e:
            print(f'  retry {path} {data}: {e}', flush=True)
            time.sleep(3 * (attempt + 1))
    raise SystemExit(f'could not fetch {path} {data}')


def options(block):
    return [(int(v), html.unescape(t).strip()) for v, t in re.findall(r'<option value="(\d+)"[^>]*>([^<]*)<', block) if int(v)]


def hits(subject, topic, sub=0):
    reply = json.loads(fetch('/course/filterExams', {'year': 0, 'period': 0, 'level': 0, 'topic': topic, 'subTopic': sub, 'search': '', 'subject_id': subject},
                             f'filter-{subject}-{topic}-{sub}.json'))
    page = (reply.get('data') or {}).get('examsHtml') or ''
    out = []
    for item in page.split('exam_group_item hover-s')[1:]:
        q = re.search(r'<span>\s*Q\s*(\d+)\s*</span>', item)
        det = re.search(r'/course/exam/id/(\d+)/question_id/\d+', item)
        pdf = re.search(r'/uploads/uploads/([0-9a-f]{32})\.pdf', item)
        if q:
            out.append({'det': det and det.group(1), 'q': int(q.group(1)), 'pdf': pdf and pdf.group(1)})
    return out


result = {}
for subject in SUBJECTS:
    page = fetch(f'/course/exams/subject_id/{subject}', None, f'subject-{subject}.html')
    i = page.find('id="exams-filter-topic"')
    topics = options(page[i:page.find('</select>', i)]) if i > 0 else []
    rows = []
    for tid, name in topics:
        reply = json.loads(fetch('/course/getSubTopics', {'topic': tid}, f'subs-{tid}.json'))
        subs = options((reply.get('data') or {}).get('subTopicHtml') or '')
        found = {}
        for h in hits(subject, tid):
            found[(h['det'], h['q'], h['pdf'])] = -1
        for si, (sid, _) in enumerate(subs):
            for h in hits(subject, tid, sid):
                found[(h['det'], h['q'], h['pdf'])] = si
        rows.append({'t': name, 'subs': [s for _, s in subs], 'hits': [[d, q, si, p] for (d, q, p), si in found.items()]})
        print(f'subject {subject} · {name}: {len(found)} questions, {len(subs)} sub-topics', flush=True)
    result[str(subject)] = rows

json.dump(result, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('wrote', OUT)
