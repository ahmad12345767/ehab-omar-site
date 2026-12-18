# Handover guide: the new ehabomar.co.il front end

This guide is for the developer who will put the new front end online for معهد إيهاب عمر and look after it afterwards. It covers what the code is, what it depends on, how to install it, and how to add a new exam.

Preview: https://ahmad12345767.github.io/ehab-omar-site/

---

## 1. What this is

**A static front end: plain HTML, CSS and JavaScript.** There is no server code, no database and no framework, and nothing needs compiling to run it. Any web server or static host can serve the folder as it is.

It replaces the **public pages** of the current site:
- the home page
- the exam archive, with search and filters
- the exam viewer
- the courses, materials, about and contact pages

It does **not** replace the existing platform. Student accounts, the student login, course purchase and registration, the detailed solutions and the PDF files all stay where they are today. The new pages simply link to them.

| Page | File |
| --- | --- |
| Home | `index.html` |
| Archive hub (search across every exam) | `exams.html` |
| One archive (`?s=bagrut`, `grade10`, `grade9`, `arabic`) | `archive.html` |
| Exam viewer (exam, solution per question, final answers, formula sheet) | `exam.html?s=…&g=…&i=…` |
| Courses, materials, about, contact | `courses.html`, `materials.html`, `about.html`, `contact.html` |

Arabic, right to left. Light and dark theme. Built for phones first.

## 2. What it links to on the existing platform

These addresses on **ehabomar.co.il** must keep working. If any of them moves, update the code at the place given.

| What | Address | Set in |
| --- | --- | --- |
| Exam and answer PDFs | `/uploads/uploads/<file>.pdf` | `assets/js/catalog.js` (`PDF`) |
| Detailed solutions | `/course/exam/id/<id>/question_id/first` | `assets/js/catalog.js` (`DETAIL`) |
| Student login | `/learn/default/index` | `tools/build_pages.py` (header and footer) |
| Course pages, purchase, registration | `/course/index/id/<id>`, `/course/register`, `/course/courseRegister` | `src/courses.html`, `src/index.html` |
| Study materials (PDFs) | `/site/material/id/<id>` | `src/materials.html`, `assets/data/sheets.js` |
| Contact email | `contact@ehabomar.co.il` | `src/contact.html`, footer |

**The contact form** opens the student's email app with the message already written (`mailto:`), so it needs no server.

**Libraries load from the jsDelivr CDN:**
- GSAP and ScrollTrigger (animation)
- Lenis (smooth scrolling)
- three.js (the 3D compass on the home page only)
- KaTeX's stylesheet (the formula sheet)

## 3. Installing it

**The pages that go online are the files at the top level of the repository, plus the `assets/` folder:**
- `index.html`, `exams.html`, `archive.html`, `exam.html`, `courses.html`, `materials.html`, `about.html`, `contact.html`
- `assets/`
- `.nojekyll`, which only matters on GitHub Pages

`src/`, `tools/` and `data/` are only for editing. They don't need to be on the server.

**Option A: same domain, next to the platform (recommended).**
- Serve the new files for the public pages: `/`, `/index.html`, `/exams.html` and the rest.
- Keep the platform's own paths going to the platform: `/course/…`, `/learn/…`, `/uploads/…`, `/site/…`.
- The exam viewer reads the exam PDFs at `/uploads/uploads/…` on its own domain to draw their pages (see section 5). That is why this option is the recommended one: it needs nothing else.
- None of the new files' names clash with those paths.
- Add redirects from the old public addresses to the new pages (for example the old home, archive and contact URLs), so search results and saved links still land somewhere.

**Option B: a separate address.**
- Put the folder on any static host: Cloudflare Pages, Netlify or GitHub Pages, all free at this size.
- Point the domain, or a subdomain, at it.
- All the platform links are written as full `https://ehabomar.co.il/…` addresses, so they keep working from anywhere.
- A web page may only read files from its own address. So on a separate address the viewer shows the platform's PDFs in the browser's own PDF box, as the current site does, unless the platform lets that address read them: send the header `Access-Control-Allow-Origin: <the new address>` on `/uploads/uploads/*.pdf`, then make `SRC` in `assets/js/catalog.js` return the full `https://ehabomar.co.il/uploads/uploads/…` address for it.

**Checks after installing:**
- [ ] The home page shows the 3D compass and the ring of archives.
- [ ] Search on `exams.html` finds an exam, for example "571".
- [ ] `exam.html?s=bagrut&g=0&i=0` opens the sample exam, its solutions and the formula sheet.
- [ ] An older exam, for example `exam.html?s=bagrut&g=49&i=2`, opens page by page with the small pages on the side, and «+» makes its pages bigger.
- [ ] On «النموذج», picking a question in the list scrolls the paper to it.
- [ ] "دخول الطلاب" (student login) opens the student login.
- [ ] The sun / moon button switches the theme.

## 4. Adding a new exam

You need Python 3, which macOS and Linux already have.

**1. Upload the PDFs to the platform as usual.** Note the file name each one gets under `/uploads/uploads/` (the part before `.pdf`), and the id of its detailed-solution page if there is one.

**2. Add one line to `data/exams.json`.** Find the subject and the session. If the session is new, add a new group at the **top** of that subject, since the newest goes first. Example:

```json
{"group": "2027 - شتاء", "exams": [
  {"form": "571", "exam_pdf": "<exam file name>", "solution_id": 812, "answers_pdf": "<answers file name>"}
]},
```

| Field | Meaning | If missing |
| --- | --- | --- |
| `form` | The questionnaire number, e.g. `"571"`, or `"804 (481)"` for new and old numbers. For grade 9 and 10, the exam's name, e.g. `"شهري فصل أول"`. | required |
| `exam_pdf` | File name of the exam PDF | `null`: the exam is shown as unavailable |
| `solution_id` | The id in `/course/exam/id/<id>/…` | `null`: no "detailed solution" button |
| `answers_pdf` | File name of the final-answers PDF | `null`: no "final answers" button |

Group names must keep their format, because the filters read them:
- **Bagrut and Arabic:** `YYYY - <session>`, e.g. `2027 - صيف موعد أ`.
- **Grade 9 and 10:** `مجموعة N - <track>`, e.g. `مجموعة 3 - عاشر 5 وحدات`.

**3. Rebuild and upload:**

```bash
python3 tools/fetch_questions.py 812   # its question titles and solution files, by solution_id (see section 5)
python3 tools/fetch_topics.py       # its topic tags (see section 5)
python3 tools/build_data.py     # rewrites assets/data/exams.js, questions.js and topics.js
python3 tools/build_pages.py    # rewrites the pages, so browsers fetch the new list
```

Then upload `assets/data/exams.js`, `assets/data/questions.js`, `assets/data/topics.js` and the top-level `.html` files. That's all: the archive, the search, the filters and the "2026 exams" section on the home page all read from that one list.

**Good to know:**
- **Exam addresses use positions.** `exam.html?s=bagrut&g=0&i=0` means subject, group number, exam number. Adding a group at the top shifts the numbers of older exams by one, so a bookmarked viewer link may then open a different exam. Links from the archive and the search are always right.
- **A few totals are typed in by hand:** "445 امتحاناً" (445 exams), "283", "56 موعداً" (56 sessions) and similar. They're in `src/index.html` and `src/exams.html`. Update them now and then, then run `build_pages.py`.
- **The home page's "2026 exams" section is set to one year.** When the next year's exams arrive, change `2026` in two places: `x.g.year === 2026` in `assets/js/home.js`, and the heading "امتحانات 2026." in `src/index.html`.

## 5. Questions and the formula sheet

### Every exam's questions come from the platform

In the viewer, every exam with a worked solution lists its questions on the right, with the institute's own titles («سؤال 2 - متّجهات» → «متّجهات»). Each question opens its own solution file. These are the same titles and files behind the numbered circles on the platform's solution pages.

**In this demo,** they were copied from the live site once:

```bash
python3 tools/fetch_questions.py    # reads every solution page, slowly; writes data/questions.json
python3 tools/build_data.py         # writes assets/data/questions.js for the viewer
```

`assets/data/questions.js` sets `window.EOQ`, keyed by the exam's `solution_id`, one entry per question:

```js
window.EOQ = { "783": [["هندسة تحليليّة", "7d7c2005…"], ["متّجهات", "3ea27ec5…"], …] };
//                    [title,             solution PDF file name (as in /uploads/uploads/<name>.pdf)]
```

**After installation, serve this from the platform's own database instead,** for example as a small script the page loads, or an export run after exams are added. New exams then get their questions in the viewer with no extra work: the titles the team already types on the platform are the ones shown. `assets/js/viewer.js` reads `window.EOQ`; nothing else needs to change. Until then, re-running the two commands above also refreshes it.

### Questions by topic

The platform tags every question with a topic («بحث دوال مثلثية») and sometimes a sub-topic («مثلثية مع تكامل»), for its «اختر الموضوع» filter. The new design uses the same tags in two places:
- **The archive** (`archive.html`) has a «الموضوع» filter. Choosing a topic lists its questions session by session («2024 · صيف موعد أ: 571 سؤال 7، 806 سؤال 7…»), with the sub-topics as buttons under the filters. Year, session and form filters still apply. Each question opens what the «ماذا تحتاج؟» switch says: its worked solution, the exam paper scrolled to that question, or the final answers.
- **The hub** (`exams.html`) has a «حسب الموضوع» section: every topic of each subject, grouped (functions, geometry, algebra and probability), each opening the archive on that topic.

**In this demo,** the tags were copied from the live site once:

```bash
python3 tools/fetch_topics.py    # asks the exams page's own topic filter for every topic and sub-topic; writes data/topics.json
python3 tools/build_data.py      # writes assets/data/topics.js
```

`assets/data/topics.js` sets `window.EOT`, keyed by subject: `{ "bagrut": [{ "t": topic, "f": group, "subs": [sub-topics], "hits": [[solution_id, question number, sub-topic index or -1], …] }, …] }`. **After installation, serve it from the platform's database instead,** like `window.EOQ` above, so a newly tagged question shows up by itself.

### The four sample exams

Four exams have their pages turned into images, so they open without a PDF frame. This looks best on phones, where a PDF inside a page often shows only its first page:
- Bagrut 571, summer B 2026
- Grade 10, set 1
- Grade 9, set 1
- Arabic 20381, summer A 2026

Their pages are in `assets/exams/<name>/p01.webp, p02.webp…`. Their sizes are in `assets/exams/manifest.json`, and they're listed in `FLAG` in `tools/build_data.py` with their question titles typed in.

### Every other exam: its PDFs drawn as pages

Every other exam looks and works the same way: the viewer reads its PDF with pdf.js and draws each page into the page (`assets/js/pdfview.js`). So there is no PDF box inside the page with its own scroll bar: the whole page scrolls, «+» and «−» make the pages bigger, and the small pages on the side jump to each page. Pages are drawn as they come into view, sharper again after zooming, and kept, so going back to a page is instant. At night they turn dark like the sample pages.

pdf.js may only read files from the page's own site, so this works on ehabomar.co.il (option A above) and on a computer running `python3 tools/serve.py` (section 6). On the GitHub preview it reads copies of the exam papers kept in `files/` (made by `python3 tools/fetch_papers.py`; they need not be installed on the institute's site). The per-question solution PDFs (about 1.9 GB, over one GitHub Pages site's 1 GB limit) are split across two more repositories on the same github.io address, `ehab-omar-solutions-1` (file names 00–7c) and `ehab-omar-solutions-2` (the rest), so the preview draws them too. None of these copies need installing on the institute's site.

**Sharpness and phones.** Pages are drawn at the screen's full sharpness (3× on iPhones), and when someone pinches in on a phone, the page under their fingers is drawn again at that size (up to about 12 million pixels, the most a phone allows for one picture). On phones and tablets, a small arrow under the question chips folds the tabs and the chips away, so the paper gets the room; it remembers the choice. A file that can't be drawn (not on the same site) opens on touch screens with one button, in the browser's own reader, instead of a PDF box: phones show only a PDF's first page inside a page.

### Two question lists: the exam paper and the solutions

The question list on the right changes with the tab:
- **On «النموذج» (the exam paper)**, a question takes you to where it starts in the paper. As you scroll, the question on screen lights up. Either way it becomes the current question, so the formula sheet opens at its topic while the student is still reading the question, before any solution.
- **On «الحل المفصّل» (the solutions)**, a question opens its solution.
- **Switching tabs keeps your place.** Going to the solutions opens the solution of the question you were reading, and going back opens the paper at it.

**How it finds where each question starts.** For the sample exams the places are typed into `QPOS` in `tools/build_data.py`. For every other exam, the viewer reads the paper's text with pdf.js and `EOTopics.split` in `assets/js/topics.js` looks for the question numbers: «1.» or «.1» in the ministry's exams, «1 )» in the institute's own grade 9 and 10 exams. The longest run 1, 2, 3… wins, so numbered instructions on the cover don't count. Question N in the paper is question N in the list. Tested on 68 exams (Bagrut 2010–2026, grades 9 and 10): it found every question each paper holds (some 571 papers hold only question 1; the institute's note sends the rest to 581). A scanned paper (pictures with no text) gives nothing to read; there, picking a question still opens the formula sheet at its topic.

### The formula sheet follows the title

Nothing reads the exam to guess its topics: the title decides. `RULES` near the top of `assets/js/formulas.js` match words in the title to a section of the official sheet. The first rule that matches wins. Titles are compared without diacritics and with one alef, so the platform's spellings («إحتمال», «احتمال» with a vowel mark, «دوال لوغاريثميّة», «دوال لوغرثمية») all work:

| Words in the title | Opens at |
| --- | --- |
| `متوالي`, `استقراء` | sequences |
| `احتمال` | probability |
| `توزيع طبيعي` · `احصاء`, `انحدار` | normal distribution · statistics (4 units) |
| `متجه` · `مركب` · `تكامل` | vectors · complex numbers · integrals |
| `فراغ` | solids in space (before plane trigonometry, so «حساب مثلثات في الفراغ» lands here) |
| `هندسة تحليلية`, `قطع`, `محل هندسي` | analytic geometry |
| `دالة`, `دوال`, `بحث دالة`, `بولينوم`, `قصوى` | derivatives (before trigonometry, so «دوال مثلثية» lands here) |
| `مثلث`, `هندسة` | trigonometry and geometry |
| `كلامية`, `حركة`, `معادلة`, `متباينة` | algebra |

With the institute's titles as of December 2026, **97% of maths questions open at a section**. The rest are «أسئلة قصيرة» (short questions mix topics, so the sheet opens at its top) and notes such as «بقية الأسئلة تجدونها في نموذج 581…», which the viewer shows under the question list rather than as a question. To link a new kind of title, add a rule to `RULES`, for example `[/اسيه/, 'growth']` (written as the compared form: ة → ه, no diacritics).

### Naming questions automatically (test page)

`lab.html` is a test page, linked from nowhere. Upload an official exam PDF and it does three things:
1. reads the PDF's text in the browser with pdf.js;
2. splits it into questions by their numbers («.3» or «٣ .»);
3. names each question and picks its formula-sheet section, from the words in the question and the chapter it sits in («الفصل الثاني: الهندسة وحساب المثلّثات…»).

The rules are in `assets/js/topics.js`. It can suggest the titles for step 3 below, but check them by eye. It can't read scanned exams (pages that are only pictures).

### To give another exam this treatment
1. **Render the pages.** Render each page of the exam PDF, the final-answers PDF and every question's solution PDF to WebP, 1400 px wide, one folder each under `assets/exams/`. Name the files `p01.webp`, `p02.webp`, and so on.
2. **Register the folders.** Add each folder to `assets/exams/manifest.json` (its page count, width and height), and to `data/flagship-pdfs.txt` (folder name and PDF file name).
3. **Add the exam to `FLAG`.** Its key is `(subject, solution_id)` from `data/exams.json`. List the questions in order, with their titles.
4. **Update the count.** Change the `assert` count at the end of `build_data.py`.
5. **Rebuild.** Run `python3 tools/build_data.py`, then `python3 tools/build_pages.py`.

This is optional: every exam already opens page by page. Images only make an exam load a little faster and work away from the institute's site too.

## 6. Editing the pages

- **Page content** is in `src/*.html`. The header, footer and `<head>` are shared and written once, in `tools/build_pages.py`.
- **After editing,** run `python3 tools/build_pages.py`. It writes the top-level `.html` files and stamps a new `?v=` on the scripts, so browsers don't keep old copies.
- **Styles** are in `assets/css/site.css` (colours, type, header and footer) and `assets/css/pages.css` (everything else). Its last block, `NIGHT`, holds the dark theme. Use the colour tokens (`--text`, `--bg`, `--fill`, `--white`…) rather than fixed colours, so new parts follow the theme.
- **Scripts** are in `assets/js/`, one file per job:
  - `catalog.js`: the exam list helpers and the platform links
  - `archive.js` and `hub.js`: the archive and search
  - `viewer.js`: the exam viewer
  - `pdfview.js`: draws a PDF's pages for the viewer (pdf.js)
  - `topics.js`: reads an exam's questions from its text (where each starts; the test page's naming)
  - `formulas.js`: the formula sheet
  - `theme.js`: day and night
  - `hero3d.js`: the 3D compass
  - `home.js` and `site.js`: the home page and the shared parts
- **To preview locally,** run `python3 tools/serve.py` in the repository folder and open http://localhost:8790. It serves the site the way it will sit on ehabomar.co.il, passing `/uploads/uploads/` through to the platform, so every exam opens page by page. (A plain `python3 -m http.server` works too, but then exams other than the four samples show the browser's PDF box.)
- **`tools/audit.js`** checks every page in a browser for overlapping, clipped or overflowing text and for broken links. How to run it is in its first lines.

`README.md` has more detail on the compass, the formula sheet and the dark theme.

## 7. Scope of the handover

The code is delivered as-is, together with this guide. After the bug-fix period agreed in the proposal, the following are done by the client's own developer:
- installing it
- connecting it to the domain and the platform
- adding exams
- any further changes
