/* Exam viewer: the exam paper, each question's worked solution, and the final answers.
   Every file sits in the page as pages: the four sample exams from their own page images (assets/exams/), every
   other exam from the institute's PDFs, drawn by assets/js/pdfview.js. So the page scrolls as one, zoom makes the
   pages bigger, and the small pages on the side jump to each page.
   The question list works on two tabs: on «النموذج» a question takes you to where it starts in the exam paper
   (and as you scroll, the question on screen lights up); on «الحل المفصّل» it opens that question's solution.
   Either way the formula sheet (formulas.js) opens at that question's topic. */
(() => {
  const d = document, W = window, G = W.gsap, C = W.EOCat, PV = W.EOPdf, E = W.EOTopics;
  const $ = s => d.querySelector(s);
  const pad = n => String(n).padStart(2, '0');
  const P = new URLSearchParams(location.search);
  const sKey = P.get('s') || 'bagrut';
  const sub = C.subject(sKey) || C.subject('bagrut');
  const rows = C.all(sub.key);
  let row = rows.find(r => r.gi === +(P.get('g') || 0) && r.ii === +(P.get('i') || 0)) || rows[0];
  const flag = row.flag;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* the questions: the four sample exams carry their own page images (flag); every other exam has its
     question titles and solution files from the institute's site (assets/data/questions.js, window.EOQ) */
  const eoq = !flag && row.det && W.EOQ && W.EOQ[row.det];
  // an entry with no file is a note from the institute («بقية الأسئلة تجدونها في نموذج 581…», «قريباً…»)
  const remote = eoq ? eoq.filter(r => r[1] || r[2]).map(([t, pdf, img], k) => ({ t: t || `السؤال ${k + 1}`, pdf, img: img || [] })) : null;
  const notes = eoq ? eoq.filter(r => !r[1] && !r[2]).map(r => r[0]).filter(Boolean) : [];
  const QS = flag ? flag.qs : remote || [];
  const hasSol = QS.length > 0 || !!row.det;
  const avail = { exam: !!row.exam, sol: hasSol, final: !!row.fin };
  let tab = P.get('tab') || 'exam';
  if (!avail[tab]) tab = ['exam', 'sol', 'final'].find(t => avail[t]) || 'exam';
  const clampQ = k => Math.max(0, Math.min(k, Math.max(0, QS.length - 1)));
  let qi = clampQ(+(P.get('q') || 0));                 // the solution open on «الحل المفصّل»
  let xq = null;                                        // the question on screen on «النموذج» (null: the cover)
  let goTo = P.has('q') && tab === 'exam' ? qi : null;  // where «النموذج» should open
  W.EOView = { sub, row, flag, qs: QS, current: { tab, q: tab === 'sol' && QS.length ? QS[qi].t : null } };   // read by formulas.js
  const seenKey = `eo-seen-${sub.key}-${row.gi}-${row.ii}`;
  const seen = new Set(JSON.parse(localStorage.getItem(seenKey) || '[]'));
  if (!flag && PV) PV.lib().catch(() => {});            // start fetching pdf.js while the page sets up

  /* ---------------------------------------------------------------- titles */
  const sessionText = row.g.year ? `${row.g.session} ${row.g.year}` : row.g.title;
  const formText = row.form.text ? row.label : `نموذج ${row.form.num}${row.form.old ? ` (${row.form.old})` : ''}`;
  d.title = `${sub.short} · ${formText} · ${sessionText} — معهد إيهاب عمر`;
  $('[data-title]').innerHTML = `<span class="vw-title__sub">${sub.short} · </span>${row.form.text ? row.label : 'نموذج'}${row.form.text ? '' : `<span class="num">${row.form.num}</span>`}`;
  const chev = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg>';
  $('[data-crumbs]').innerHTML = `<a class="crumb--far" href="exams.html">المجمّع</a><i class="crumb--far">${chev}</i><a href="archive.html?s=${sub.key}">${sub.short}</a>${chev}<span>${sessionText}</span>${chev}<span>${row.lvl || formText}</span>`;
  $('[data-close]').href = `archive.html?s=${sub.key}`;

  /* ------------------------------------------------------------------ tabs */
  const seg = $('[data-seg]'), pill = seg.querySelector('.seg__pill');
  const tabBtns = [...seg.querySelectorAll('[data-tab]')];
  tabBtns.forEach(b => { if (!avail[b.dataset.tab]) b.disabled = true; b.addEventListener('click', () => setTab(b.dataset.tab)); });
  function movePill() {
    const b = seg.querySelector(`[data-tab="${tab}"]`);
    tabBtns.forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-selected', String(x === b)); });
    pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px';
  }
  addEventListener('resize', movePill);

  /* -------------------------------------------------------------- side list */
  const qlist = $('[data-qlist]'), qchips = $('[data-qchips]'), sideTitle = $('[data-side-title]');
  const pagesTxt = n => n > 2 ? `${n} صفحات` : n === 2 ? 'صفحتان' : 'صفحة واحدة';
  if (QS.length) {
    qlist.innerHTML = `<p class="qhint" data-qhint></p>` + QS.map((q, k) => `
      <button class="qbtn" type="button" data-q="${k}">
        <span class="qbtn__n">${k + 1}</span>
        <span class="qbtn__t"><b>${esc(q.t)}</b><small data-cap></small></span>
        <span class="qbtn__done"></span>
      </button>`).join('');
    // chips are narrow: drop «(تم ازالته من المنهاج)» and «- ارشادات حل…» there; the list keeps the full title
    const short = t => t.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+-\s+[اإ]رشادات.*$/, '');
    qchips.innerHTML = QS.map((q, k) => `<button type="button" data-q="${k}">${k + 1} · ${esc(short(q.t))}</button>`).join('');
    if (notes.length) qlist.insertAdjacentHTML('beforeend', notes.map(n => `<p class="qnote">${esc(n)}</p>`).join(''));
    d.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => pick(+b.dataset.q)));
  } else {
    sideTitle.textContent = 'عن هذا الامتحان';
    qlist.innerHTML = `
      <div class="vw-card" style="margin:0">
        <div><span>المجمّع</span><b>${sub.short}</b></div>
        <div><span>${row.g.year ? 'الموعد' : 'المجموعة'}</span><b>${sessionText}</b></div>
        <div><span>النموذج</span><b>${row.form.text ? row.label : row.form.num}</b></div>
        <div><span>الملفات</span><b>${[avail.exam && 'النموذج', avail.sol && 'الحل', avail.final && 'الإجابات'].filter(Boolean).join(' · ')}</b></div>
      </div>`;
    qchips.remove();
  }
  // can a file be drawn as pages here? (on the institute's own site, and on a computer running tools/serve.py;
  // elsewhere a page may not read their PDFs, so the browser's own PDF box shows them instead)
  const drawable = h => !!(PV && h && C.SRC(h));
  const paperDrawn = !!flag || drawable(row.exam);
  const hasSheet = ['bagrut', 'grade10'].includes(sub.key);        // the maths exams' formula sheet (formulas.js)
  // a question picked from the list: on the exam paper, go to it there (where the paper sits in the browser's
  // PDF box, it still becomes the current question, so the formula sheet opens at its topic); on the other
  // tabs, open its solution
  function pick(k) {
    if (tab === 'exam' && paperDrawn) goExam(k);
    else if (tab === 'exam' && hasSheet) {
      xq = k; paintList(); announce();
      if (!mainEl.classList.contains('has-fs')) toast(`ورقة القوانين جاهزة للسؤال ${k + 1}`);
    }
    else { qi = k; setTab('sol', true); }
  }
  // the list says what a question does on this tab, and which question is the current one
  function paintList() {
    if (!QS.length) return;
    sideTitle.textContent = tab === 'exam' ? 'أسئلة النموذج' : tab === 'sol' ? 'الحلول المفصّلة' : 'الأسئلة';
    $('[data-qhint]').textContent = tab === 'exam' && paperDrawn ? 'اختر سؤالاً لتنتقل إليه في النموذج.'
      : tab === 'exam' && hasSheet ? 'اختر سؤالاً لتفتح ورقة القوانين عند موضوعه.' : 'اختر سؤالاً لتفتح حلّه المفصّل.';
    const on = tab === 'exam' ? xq : tab === 'sol' ? qi : null;
    qlist.querySelectorAll('[data-q]').forEach(b => {
      const k = +b.dataset.q, q = QS[k], at = examAt && examAt[k];
      b.querySelector('[data-cap]').textContent = tab === 'exam'
        ? (at ? `في النموذج · صفحة ${at.p + 1}` : 'في النموذج')
        : (q.d ? pagesTxt(q.n) : 'الحل المفصّل');
    });
    d.querySelectorAll('[data-q]').forEach(b => {
      const k = +b.dataset.q;
      b.classList.toggle('is-on', k === on);
      b.classList.toggle('is-seen', seen.has(k));
    });
    const chip = qchips && qchips.isConnected && qchips.querySelector('.is-on');
    chip && chip.scrollIntoView({ inline: 'center', block: 'nearest' });
  }
  // tell the formula sheet (and the address bar) which question is the current one
  function announce() {
    const k = tab === 'exam' ? xq : tab === 'sol' && QS.length ? qi : null;
    W.EOView.current = { tab, q: k == null || !QS[k] ? null : QS[k].t };
    const u = new URL(location.href);
    u.searchParams.set('tab', tab);
    k == null ? u.searchParams.delete('q') : u.searchParams.set('q', k);
    history.replaceState(null, '', u);
    d.dispatchEvent(new CustomEvent('eo:view', { detail: W.EOView.current }));
  }

  /* ------------------------------------------------------------- document */
  const doc = $('[data-doc]'), docin = $('[data-docin]'), thumbs = $('[data-thumbs]'), dl = $('[data-download]');
  const mainEl = $('.vw-main');
  const sheets = (part, label) => Array.from({ length: part.n }, (_, k) => `
    <figure class="sheet" style="aspect-ratio:1/${part.r}" data-sheet="${k}">
      <img src="assets/exams/${part.d}/p${pad(k + 1)}.webp" alt="${label}، صفحة ${k + 1}" decoding="async" loading="${k < 2 ? 'eager' : 'lazy'}">
      <span class="sheet__no">${pad(k + 1)} / ${pad(part.n)}</span>
    </figure>`).join('');
  // a PDF: a waiting page now, its pages once pdf.js has read it (mountPdf)
  const pdfBlock = (h, label) => `
    <div class="vw-pdf" data-pdf="${h}" data-label="${label}">
      <figure class="sheet sheet--wait" style="aspect-ratio:1/1.414"><span class="vw-wait">يُحمَّل الملف…</span></figure>
    </div>`;
  // the small pages on the side: the sample exams' own images, or a PDF's pages drawn small
  const thumbHTML = t => `<h2>الصفحات · ${pad(t.n)}</h2>` + Array.from({ length: t.n }, (_, k) => `
    <button class="thumb" type="button" data-thumb="${k}"><span${t.ratios ? ` style="aspect-ratio:1/${t.ratios[k]}"` : ''}><img alt="" ${t.img ? `src="${t.img(k)}" loading="lazy"` : ''}></span><small>${pad(k + 1)}</small></button>`).join('');
  // how far down the scrolling document an element sits (offsets, so the pages' entrance animation doesn't count)
  const topOf = el => { let t = 0; for (let e = el; e && e !== doc; e = e.offsetParent) t += e.offsetTop; return t; };

  let io = null;
  function wire(t) {
    docin.querySelectorAll('.sheet img[src]').forEach(img => {
      const done = () => { img.classList.add('is-loaded'); img.parentElement.classList.add('is-loaded'); };
      img.complete && img.naturalWidth ? done() : img.addEventListener('load', done, { once: true });
    });
    thumbs.innerHTML = t && t.n ? thumbHTML(t) : '';
    mainEl.classList.toggle('no-thumbs', !t);
    thumbs.querySelectorAll('[data-thumb]').forEach(b => b.addEventListener('click', () => {
      const s = docin.querySelector(`[data-sheet="${b.dataset.thumb}"]`);
      s && doc.scrollTo({ top: topOf(s) - 24, behavior: 'smooth' });
    }));
    io && io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const k = e.target.dataset.sheet;
      thumbs.querySelectorAll('.thumb').forEach(b => b.classList.toggle('is-on', b.dataset.thumb === k));
      // keep the lit small page in view in its own column (only that column scrolls)
      const on = thumbs.querySelector('.thumb.is-on');
      if (!on) return;
      const r = on.getBoundingClientRect(), box = thumbs.getBoundingClientRect();
      if (r.top < box.top + 40 || r.bottom > box.bottom - 20)
        thumbs.scrollTo({ top: thumbs.scrollTop + r.top - box.top - box.height / 2 + r.height / 2, behavior: 'smooth' });
    }), { root: doc, rootMargin: '-45% 0px -50% 0px' });
    docin.querySelectorAll('.sheet[data-sheet]').forEach(s => io.observe(s));
  }

  /* ----------------------------------------------------- PDFs as pages */
  let near = null;                    // draws the pages within a screen of the one being read
  // drawn at the screen's full sharpness (phones are 3×), and sharper still while you pinch in on a page;
  // a phone allows a picture of about 16 million pixels, so the biggest stay under 12 million
  const pinch = () => (W.visualViewport ? Math.max(1, W.visualViewport.scale) : 1);
  const pageW = (ratio = 1.414, zoomed = false) => Math.round(Math.min(
    docin.clientWidth * Math.min(W.devicePixelRatio || 1, 3) * (zoomed ? Math.min(pinch(), 4) : 1),
    zoomed ? Math.sqrt(12e6 / ratio) : 2600));
  const ratioOf = img => { const f = img.closest('.sheet'); return f ? f.offsetHeight / Math.max(1, f.offsetWidth) : 1.414; };
  function drawSheet(src, img, zoomed = false) {
    const k = +img.closest('[data-sheet]').dataset.sheet, w = pageW(ratioOf(img), zoomed);
    if (+img.dataset.w >= w * .92) return;
    PV.draw(src, k, w, 0, () => img.isConnected && img.closest('.sheet').classList.contains('is-near')).then(url => {
      if (!url || !img.isConnected) return;
      img.src = url; img.dataset.w = w;
      const done = () => { img.classList.add('is-loaded'); img.parentElement.classList.add('is-loaded'); };
      img.complete ? done() : img.addEventListener('load', done, { once: true });
    });
  }
  async function mountPdf(box, my) {
    const h = box.dataset.pdf, label = box.dataset.label, src = PV && C.SRC(h);
    let info = null;
    try { if (src) info = await PV.open(src); } catch { info = null; }
    if (my !== seq) return null;
    if (!info) {                       // the file can't be read from here: the browser's own PDF box, as before
      box.outerHTML = frame(C.PDF(h), label);
      wire(null);
      return null;
    }
    box.outerHTML = info.ratios.map((r, k) => `
      <figure class="sheet" style="aspect-ratio:1/${r}" data-sheet="${k}">
        <img alt="${label}، صفحة ${k + 1}">
        <span class="sheet__no">${pad(k + 1)} / ${pad(info.n)}</span>
      </figure>`).join('');
    const meta = docin.querySelector('[data-meta]');
    if (meta && !meta.textContent) meta.textContent = pagesTxt(info.n);
    wire({ n: info.n, ratios: info.ratios });
    near && near.disconnect();
    near = new IntersectionObserver(es => es.forEach(e => {
      e.target.classList.toggle('is-near', e.isIntersecting);
      if (e.isIntersecting) drawSheet(src, e.target.querySelector('img'));
    }), { root: doc, rootMargin: '100% 0px' });
    docin.querySelectorAll('.sheet[data-sheet]').forEach(s => near.observe(s));
    thumbs.querySelectorAll('.thumb img').forEach((img, k) => PV.draw(src, k, 220, 1, () => img.isConnected).then(url => {
      if (url && img.isConnected) { img.src = url; img.classList.add('is-loaded'); }
    }));
    return { src, n: info.n };
  }
  // zoom, a wider window or the formula sheet closing make the pages wider: draw the ones in view again, sharper
  let sharpT = 0;
  function sharpen() {
    clearTimeout(sharpT);
    sharpT = setTimeout(() => {
      const src = docin.dataset.src;
      if (!src) return;
      // the page in the middle of the screen first, then outwards
      const mid = doc.scrollTop + doc.clientHeight / 2, gap = s => Math.abs(topOf(s) + s.offsetHeight / 2 - mid);
      [...docin.querySelectorAll('.sheet.is-near')].sort((a, b) => gap(a) - gap(b)).forEach(s => drawSheet(src, s.querySelector('img')));
    }, 450);
  }
  addEventListener('resize', sharpen);
  // pinching in on a phone: once the fingers stop, the pages under them are drawn again at that size
  let pinchT = 0;
  W.visualViewport && W.visualViewport.addEventListener('resize', () => {
    clearTimeout(pinchT);
    pinchT = setTimeout(() => {
      const src = docin.dataset.src;
      if (!src || pinch() <= 1.05) return;
      const vv = W.visualViewport;
      docin.querySelectorAll('.sheet[data-sheet]').forEach(s => {
        const r = s.getBoundingClientRect();
        if (r.bottom > vv.offsetTop && r.top < vv.offsetTop + vv.height) drawSheet(src, s.querySelector('img'), true);
      });
    }, 300);
  });
  // …and keep your place while they do: the spot on the page at the top of the screen stays there
  let anchor = null;
  function noteAnchor() {
    const y = doc.scrollTop + 60;
    let s = null;
    docin.querySelectorAll('.sheet[data-sheet]').forEach(x => { if (topOf(x) <= y) s = x; });
    anchor = s ? { k: s.dataset.sheet, f: (y - topOf(s)) / s.offsetHeight } : null;
  }
  function holdAnchor() {
    const s = anchor && docin.querySelector(`.sheet[data-sheet="${anchor.k}"]`);
    if (s) doc.scrollTo({ top: topOf(s) + anchor.f * s.offsetHeight - 60, behavior: 'instant' });
  }
  // (while the width is still changing, the scrolling is ours: the place is noted again once it settles)
  let lastW = 0, anchorRaf = 0, sizedAt = 0;
  doc.addEventListener('scroll', () => {
    if (!anchorRaf) anchorRaf = requestAnimationFrame(() => { anchorRaf = 0; if (performance.now() - sizedAt > 250) noteAnchor(); });
  }, { passive: true });
  new ResizeObserver(() => {
    if (docin.clientWidth === lastW) return;
    lastW = docin.clientWidth; sizedAt = performance.now();
    holdAnchor(); sharpen();
  }).observe(docin);

  /* ------------------------------------------ the exam paper's questions */
  // where each question starts in the exam paper: { p: page (from 0), y: how far down that page (0–1) }, by
  // question (from 0). The sample exams carry theirs; for the rest, pdf.js reads the paper's text and
  // EOTopics.split finds the numbers «1.», «2.»… (or «1 )», «2 )»… in the institute's own exams).
  let examAt = null, examReady = Promise.resolve(null);
  function findQuestions(src) {
    if (!src || !E) return Promise.resolve(null);
    return PV.text(src).then(pages => {
      const at = [];
      E.split(pages).qs.forEach(q => { if (q.n <= QS.length && q.y != null) at[q.n - 1] = { p: q.page - 1, y: q.y }; });
      return at.length ? at : null;
    }).catch(() => null);
  }
  const qTop = at => {
    const s = docin.querySelector(`[data-sheet="${at.p}"]`);
    return s ? topOf(s) + at.y * s.offsetHeight - 40 : null;
  };
  // a question picked on the exam paper: it becomes the current one at once (so the formula sheet follows),
  // then the paper scrolls to it
  let pinned = false;
  async function goExam(k, instant) {
    xq = k; pinned = true;
    paintList(); announce();
    const at = await examReady;
    if (tab !== 'exam' || xq !== k) return;
    const top = at && at[k] ? qTop(at[k]) : null;
    if (top == null) { toast(`لم نجد بداية السؤال ${k + 1} في الملف، لكنّ ورقة القوانين جاهزة له`); return; }
    doc.scrollTo({ top: Math.max(0, top), behavior: instant ? 'instant' : 'smooth' });
  }
  // reading on: the question whose start has passed the upper third of the screen is the current one
  let spyRaf = 0;
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(ev => doc.addEventListener(ev, () => { pinned = false; }, { passive: true }));
  addEventListener('keydown', e => { if (/Arrow(Up|Down)|Page|Home|End|^ $/.test(e.key)) pinned = false; });
  doc.addEventListener('scroll', () => {
    if (tab !== 'exam' || !examAt || pinned || spyRaf) return;
    spyRaf = requestAnimationFrame(() => {
      spyRaf = 0;
      const atEnd = doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4;
      const line = atEnd ? doc.scrollTop + doc.clientHeight - 80 : doc.scrollTop + doc.clientHeight * .3;
      let cur = null;
      examAt.forEach((at, k) => { const t = at && qTop(at); if (t != null && t + 40 <= line) cur = k; });
      if (cur !== xq) { xq = cur; paintList(); announce(); }
    });
  }, { passive: true });

  /* --------------------------------------------------------------- render */
  let seq = 0;
  function render() {
    const my = ++seq;
    let html = '', part = null, pdf = null, file = null;
    if (tab === 'exam') {
      pdf = row.exam;
      if (flag) { part = flag.exam; html = title('النموذج الأصلي', pagesTxt(part.n)) + sheets(part, 'النموذج'); }
      else if (drawable(row.exam)) { file = row.exam; html = title('النموذج الأصلي', '') + pdfBlock(row.exam, 'النموذج الأصلي'); }
      else html = title('النموذج الأصلي', 'الملف الأصلي') + frame(C.PDF(row.exam), 'النموذج الأصلي');
    } else if (tab === 'final') {
      pdf = row.fin;
      if (flag) { part = flag.final; html = title('الإجابات النهائية', pagesTxt(part.n)) + sheets(part, 'الإجابات النهائية'); }
      else if (drawable(row.fin)) { file = row.fin; html = title('الإجابات النهائية', '') + pdfBlock(row.fin, 'الإجابات النهائية'); }
      else html = title('الإجابات النهائية', 'الملف الأصلي') + frame(C.PDF(row.fin), 'الإجابات النهائية');
    } else if (QS.length) {
      const q = QS[qi];
      pdf = q.pdf || null;
      seen.add(qi); localStorage.setItem(seenKey, JSON.stringify([...seen]));
      const prev = QS[qi - 1], next = QS[qi + 1];
      let body;
      if (q.d) { part = q; body = sheets(q, `حل السؤال ${qi + 1}`); }
      else if (q.pdf && drawable(q.pdf)) { file = q.pdf; body = pdfBlock(q.pdf, `حل السؤال ${qi + 1}`); }
      else if (q.pdf) body = frame(C.PDF(q.pdf), `حل السؤال ${qi + 1}`);
      else body = q.img.map((src, k) => `<figure class="sheet is-loaded"><img class="is-loaded" src="${src}" alt="حل السؤال ${qi + 1}، صورة ${k + 1}" loading="lazy"></figure>`).join('');
      html = title(`<span class="k">${qi + 1}.</span>${esc(q.t)}`, `السؤال ${qi + 1} من ${QS.length}`) + body + `
        <div class="vw-next">
          <button type="button" data-go="${qi - 1}" ${prev ? '' : 'hidden'}><small>السؤال السابق</small><b>${prev ? `${qi} · ${esc(prev.t)}` : ''}</b></button>
          ${next ? `<button type="button" class="is-end" data-go="${qi + 1}"><small>السؤال التالي</small><b>${qi + 2} · ${esc(next.t)}</b></button>`
                 : (avail.final ? `<button type="button" class="is-end" data-tabgo="final"><small>أنهيت الأسئلة</small><b>قارن بالإجابات النهائية</b></button>` : '<span></span>')}
        </div>`;
    } else {
      html = title('الحل المفصّل', '') + `
        <div class="vw-note">
          <span class="eyebrow" style="margin:0">الحلول المفصّلة</span>
          <h3>الحل المفصّل لهذا الامتحان متوفّر سؤالاً سؤالاً.</h3>
          <p>حلول هذا الامتحان تُفتح من الموقع الحالي للمعهد.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn" href="${C.DETAIL(row.det)}" target="_blank" rel="noopener">افتح الحل المفصّل</a>
            <a class="more" href="exam.html?s=bagrut&g=0&i=0&tab=sol">شاهد مثالاً كاملاً</a>
          </div>
        </div>`;
    }
    docin.innerHTML = html;
    anchor = null;
    docin.dataset.src = file && PV ? (C.SRC(file) || '') : '';
    dl.style.display = pdf ? '' : 'none';
    if (pdf) dl.href = C.PDF(pdf);
    // the small pages: the sample exams' images now; a PDF's once it is read (a waiting column meanwhile, so
    // the page does not jump sideways when they arrive)
    wire(part ? { n: part.n, img: k => `assets/exams/${part.d}/p${pad(k + 1)}.webp` } : file ? { n: 0 } : null);
    const box = docin.querySelector('[data-pdf]');
    const mounted = box ? mountPdf(box, my) : Promise.resolve(null);
    docin.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { qi = +b.dataset.go; render(); }));
    docin.querySelectorAll('[data-tabgo]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tabgo)));
    doc.scrollTo({ top: 0, behavior: 'instant' });
    if (G) G.fromTo(docin.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .06 });

    if (tab === 'exam') {
      examAt = null; pinned = false;
      examReady = flag
        ? Promise.resolve(flag.exam.qpos ? flag.exam.qpos.map(a => a && { p: a[0], y: a[1] }) : null)
        : mounted.then(m => m && QS.length ? findQuestions(m.src) : null);
      examReady.then(at => { if (my === seq) { examAt = at; paintList(); } });
      const k = goTo; goTo = null;
      xq = null;
      if (k != null && QS.length) { if (paperDrawn) goExam(k, true); else xq = k; }
    }
    paintList(); announce();
  }
  // a PDF inside the page; phones often show only its first page there, so it can also open on its own
  // a phone or tablet shows only the first page of a PDF inside a page, and a pinch there leaves the site: so on
  // touch screens a file that can't be drawn here opens in the browser's own reader, full size and sharp
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  function frame(src, label) {
    if (TOUCH) return `<div class="vw-openpdf">
        <span class="vw-openpdf__ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg></span>
        <h3>${label}</h3>
        <p>يفتح الملف كاملاً في قارئ المتصفّح، بدقّته الأصلية: مرّر بين الصفحات وكبّر بإصبعين كما تشاء، ثم ارجع إلى هنا.</p>
        <a class="btn" href="${src}" target="_blank" rel="noopener">افتح الملف</a>
      </div>`;
    return `<iframe class="vw-frame" src="${src}#view=FitH" title="${label}"></iframe>
      <a class="vw-open" href="${src}" target="_blank" rel="noopener">لا يظهر الملف كاملاً؟ افتحه وحده ${chev}</a>`;
  }
  function title(h, meta) { return `<div class="vw-sec"><h2>${h}</h2><span data-meta>${meta}</span></div>`; }
  // moving between the exam paper and the solutions keeps your place: the solution of the question you were
  // reading in the paper, or the paper at the question whose solution you were reading
  function setTab(t, force) {
    if (!avail[t]) return;
    if (t === tab && !force) return;
    if (t !== tab) {
      if (t === 'sol' && tab === 'exam' && xq != null) qi = xq;
      if (t === 'exam') goTo = tab === 'sol' && QS.length ? qi : xq;
    }
    tab = t; movePill(); render();
  }

  /* ----------------------------------------------- fold the header away */
  // phones and tablets: the small arrow under the question chips hides them and the tabs, and brings them back
  const fold = $('[data-fold]'), vw = d.querySelector('.vw');
  const setFold = on => {
    vw.classList.toggle('is-folded', on);
    fold.setAttribute('aria-expanded', String(!on));
    fold.setAttribute('aria-label', on ? 'إظهار الأسئلة والتبويبات' : 'إخفاء الأسئلة والتبويبات');
    fold.title = fold.getAttribute('aria-label');
    try { localStorage.setItem('eo-fold', on ? '1' : ''); } catch (e) {}
    if (!on) requestAnimationFrame(() => { movePill(); paintList(); });
  };
  if (fold) {
    fold.addEventListener('click', () => setFold(!vw.classList.contains('is-folded')));
    try { if (localStorage.getItem('eo-fold') === '1') setFold(true); } catch (e) {}
  }

  /* ------------------------------------------------------------------ zoom */
  const Z = [.7, .85, 1, 1.2, 1.45, 1.75];
  let zi = 2;
  const zoom = dir => {
    zi = Math.max(0, Math.min(Z.length - 1, zi + dir));
    docin.style.setProperty('--zoom', Z[zi]);
    doc.classList.toggle('is-zoomed', Z[zi] > 1);
    $('[data-zoom-val]').textContent = Math.round(Z[zi] * 100) + '%';
    sharpen();
  };
  d.querySelectorAll('[data-zoom]').forEach(b => b.addEventListener('click', () => zoom(+b.dataset.zoom)));

  /* ----------------------------------------------------------------- timer */
  const tBtn = $('[data-timer]'), tOut = $('[data-timer-t]');
  let running = false, acc = 0, start = 0, raf = 0;
  const fmt = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return `${h ? h + ':' : ''}${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
  const loop = () => { tOut.textContent = fmt(acc + performance.now() - start); raf = requestAnimationFrame(loop); };
  tBtn.addEventListener('click', () => {
    running = !running;
    tBtn.classList.toggle('is-on', running);
    if (running) { tBtn.classList.add('has-time'); start = performance.now(); loop(); toast('بدأ وضع الامتحان. بالتوفيق!'); }
    else { acc += performance.now() - start; cancelAnimationFrame(raf); toast(`توقّف المؤقّت عند ${fmt(acc)}`); }
  });

  /* ----------------------------------------------------------------- share */
  const toastEl = $('[data-toast]');
  let tt = 0;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('is-on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('is-on'), 2400); }
  $('[data-share]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); toast('تم نسخ رابط هذا السؤال'); }
    catch { toast(location.href); }
  });

  /* -------------------------------------------------------------- keyboard */
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea')) return;
    const n = QS.length;
    const fwd = e.key === 'ArrowLeft', back = e.key === 'ArrowRight';
    if ((fwd || back) && tab === 'exam' && n && paperDrawn) {
      const k = xq == null ? (fwd ? 0 : null) : xq + (fwd ? 1 : -1);
      if (k != null && k >= 0 && k < n) goExam(k);
    }
    else if (fwd && tab === 'sol' && qi < n - 1) { qi++; render(); }
    else if (back && tab === 'sol' && qi > 0) { qi--; render(); }
    else if (e.key === '1') setTab('exam');
    else if (e.key === '2') setTab('sol');
    else if (e.key === '3') setTab('final');
    else if (e.key === '+' || e.key === '=') zoom(1);
    else if (e.key === '-') zoom(-1);
  });

  movePill();
  render();
  d.fonts && d.fonts.ready.then(movePill);
})();
