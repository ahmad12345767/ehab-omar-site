# معهد إيهاب عمر: proposed website

A redesign concept for [ehabomar.co.il](https://ehabomar.co.il): the exam archive (Bagrut maths, grade 10, grade 9, Arabic Bagrut), the courses, and the institute. Arabic, right to left. Plain HTML, CSS and JavaScript, no build tools needed to view it.

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | Home: the compass hero (it draws a circle, the page dives inside it, the archive opens as a ring), the four archives, the viewer, 2026 exams, courses, numbers, voices, FAQ |
| `exams.html` | The archive hub, with search across all 445 exams |
| `archive.html?s=bagrut` | One archive (`bagrut`, `grade10`, `grade9`, `arabic`), filterable by year, session and form |
| `exam.html?s=bagrut&g=0&i=0` | The exam viewer: exam paper, worked solution per question, final answers |
| `courses.html`, `about.html`, `materials.html`, `contact.html` | The rest of the current site, redesigned |

Four sample exams open fully inside the viewer (Bagrut 571 summer B 2026, grade 10 set 1, grade 9 set 1, Arabic 20381 summer A 2026). Every other exam in the archive opens its original PDF from ehabomar.co.il.

## Editing

Pages are written in `src/` and assembled with shared header and footer:

```bash
python3 tools/build_pages.py
```

- `tools/build_data.py` builds `assets/data/exams.js` (the archive listing) from `_source/exams-raw.json`.
- `tools/compass_scene.py` is the Blender scene for the hero: a chrome drafting compass that flies in, stands up, spins once around its needle and draws the circle, rendered with a transparent background (only the compass and its soft shadow). It also writes `assets/compass/track.json`, the pencil angle for every frame, so the circle drawn on the page follows the pencil exactly. Encode the frames with `tools/encode_compass.py`:

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b -P tools/compass_scene.py -- --out _source/compass --frames 1-120 --samples 48
python3 tools/encode_compass.py
```

Preview locally:

```bash
python3 -m http.server 8790
```

then open http://localhost:8790.

Libraries (from jsDelivr): GSAP + ScrollTrigger, Lenis. Type: the system font (SF Arabic / SF Pro on Apple devices), IBM Plex Sans Arabic elsewhere, STIX Two Text for the maths on the hero.
