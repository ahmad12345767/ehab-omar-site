# معهد إيهاب عمر: proposed website

A redesign concept for [ehabomar.co.il](https://ehabomar.co.il): the exam archive (Bagrut maths, grade 10, grade 9, Arabic Bagrut), the courses, and the institute. Arabic, right to left. Plain HTML, CSS and JavaScript, no build tools needed to view it.

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | Home: the compass hero (it draws a circle, the page dives inside it, the archive opens as a ring), the four archives, the viewer, 2026 exams, courses, numbers, voices, FAQ |
| `exams.html` | The archive hub, with search across all 445 exams |
| `archive.html?s=bagrut` | One archive (`bagrut`, `grade10`, `grade9`, `arabic`), filterable by year, session and form |
| `exam.html?s=bagrut&g=0&i=0` | The exam viewer: exam paper, worked solution per question, final answers, and the official formula sheet beside the exam (maths only) |
| `courses.html`, `about.html`, `materials.html`, `contact.html` | The rest of the current site, redesigned |

Every exam with a worked solution opens in the viewer question by question, with the institute's own question titles (copied from the current site, see below), and maths exams open the formula sheet at each question's topic. Every exam opens page by page, the pages sitting in the page itself (one scroll, real zoom, small pages on the side): four sample exams (Bagrut 571 summer B 2026, grade 10 set 1, grade 9 set 1, Arabic 20381 summer A 2026) from their own page images, the others from the original PDFs on ehabomar.co.il, drawn by pdf.js (`assets/js/pdfview.js`). That reading needs the site's own domain, or `tools/serve.py` locally; the GitHub preview reads copies of the exam papers kept in `files/` (`python3 tools/fetch_papers.py`), and the per-question solution PDFs from two more repositories on the same address, `ehab-omar-solutions-1` and `-2` (1.9 GB, split to stay under GitHub Pages' 1 GB per site). On «النموذج» the question list scrolls the paper to each question (found in the paper's text by `assets/js/topics.js`) and the formula sheet follows it; on «الحل المفصّل» it opens each solution.

## Editing

Pages are written in `src/` and assembled with shared header and footer:

```bash
python3 tools/build_pages.py
```

- `tools/audit.js` checks every page in the browser for tight lines, overlapping or clipped text, sideways overflow and broken links (see the comment at its top).
- `tools/build_data.py` builds `assets/data/exams.js` (the archive listing) from `data/exams.json`, one line per exam. `HANDOVER.md` explains how to add an exam.
- `tools/fetch_questions.py` copies every exam's question titles and solution files from the current site into `data/questions.json`; `build_data.py` turns it into `assets/data/questions.js`, so every exam's solutions open question by question in the viewer, with the formula sheet at each question's topic.
- `tools/fetch_topics.py` copies the platform's topic tags (every question's topic and sub-topic) into `data/topics.json`; `build_data.py` turns it into `assets/data/topics.js`, for the archive's «الموضوع» filter and the hub's «حسب الموضوع» section.
- `tools/compass_scene.py` is the Blender scene for the hero's drafting compass. The home page renders it live with WebGL (three.js, `assets/js/hero3d.js`): the model is exported to `assets/compass/compass.glb`, and its motion (fly in, stand up, one turn around the needle, lift away) is computed from the scroll position and eased every frame. The pencil line, the ink and the ring follow the same eased value, so they stay in sync. Re-export the model after changing it:

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b -P tools/compass_scene.py -- --frames "" --glb assets/compass/compass.glb
```

The same script can still render still frames in Cycles (`--frames 1-120`), for posters or social images.

### Formula sheet (ورقة القوانين)

In the exam viewer, maths exams get the Ministry's official formula sheet (4 or 5 units, chosen from the exam's level) beside the exam: a docked panel on desktop and tablet, a bottom sheet on phones. It opens at the section for the question on screen and follows the student from question to question. F shows and hides it.

- `tools/sheets/src.mjs` holds every formula of both sheets, in the same wording and order as the printed pages (ehabomar.co.il/site/material/id/3 and id/4). `tools/sheets/z.json` is the normal-distribution table, read from the PDF's text.
- `assets/js/formulas.js` is the panel; the question-title → section rules are at its top.
- After changing a formula, typeset the sheets again (KaTeX, once, at build time):

```bash
cd tools/sheets && npm install && node build.mjs
```

### Day and night

Every page has a dark theme. The sun / moon button sits in the header and in the exam viewer's toolbar (key D there); the new theme opens as a circle from the button. The choice is kept on the device (`localStorage` `eo-theme`); with none saved, the site follows the device's own setting.

- Colours are tokens in `assets/css/site.css` (`:root`); their night values and the few fixed-colour fixes are the NIGHT block at the end of `assets/css/pages.css`. Use the tokens (`--fill`, `--pill`, `--white`, `--hair`, `--on-text`…) rather than fixed colours, so new parts turn with the theme.
- At night the exam pages themselves turn dark (inverted, colours kept), and so does the map.
- `THEME_BOOT` in `tools/build_pages.py` sets the theme in `<head>` before the first paint, so there is no white flash; `assets/js/theme.js` wires the buttons.

Preview locally:

```bash
python3 tools/serve.py
```

then open http://localhost:8790. It passes `/uploads/uploads/` through to ehabomar.co.il (keeping copies in `_source/pdfcache/`), the way the site will sit on the institute's domain, so every exam opens page by page.

Libraries (from jsDelivr): GSAP + ScrollTrigger, Lenis, three.js (home page only). Type: the system font (SF Arabic / SF Pro on Apple devices), IBM Plex Sans Arabic elsewhere, STIX Two Text for the maths on the hero.
