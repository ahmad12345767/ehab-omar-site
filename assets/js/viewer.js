/* Exam viewer: exam paper, per-question worked solutions, final answers. */
(() => {
  const d = document, W = window, G = W.gsap, C = W.EOCat;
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
  W.EOView = { sub, row, flag, qs: QS, current: { tab, q: null } };       // read by formulas.js
  if (!avail[tab]) tab = ['exam', 'sol', 'final'].find(t => avail[t]) || 'exam';
  let qi = Math.max(0, Math.min(+(P.get('q') || 0), Math.max(0, QS.length - 1)));
  const seenKey = `eo-seen-${sub.key}-${row.gi}-${row.ii}`;
  const seen = new Set(JSON.parse(localStorage.getItem(seenKey) || '[]'));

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
  const qlist = $('[data-qlist]'), qchips = $('[data-qchips]');
  if (QS.length) {
    qlist.innerHTML = QS.map((q, k) => `
      <button class="qbtn" type="button" data-q="${k}">
        <span class="qbtn__n">${k + 1}</span>
        <span class="qbtn__t"><b>${esc(q.t)}</b><small>${q.d ? `${q.n} ${q.n > 2 ? 'صفحات' : q.n === 2 ? 'صفحتان' : 'صفحة'}` : q.pdf ? 'الحل · PDF' : 'الحل'}</small></span>
        <span class="qbtn__done"></span>
      </button>`).join('');
    // chips are narrow: drop «(تم ازالته من المنهاج)» and «- ارشادات حل…» there; the list keeps the full title
    const short = t => t.replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+-\s+[اإ]رشادات.*$/, '');
    qchips.innerHTML = QS.map((q, k) => `<button type="button" data-q="${k}">${k + 1} · ${esc(short(q.t))}</button>`).join('');
    if (notes.length) qlist.insertAdjacentHTML('beforeend', notes.map(n => `<p class="qnote">${esc(n)}</p>`).join(''));
    d.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { qi = +b.dataset.q; setTab('sol', true); }));
  } else {
    $('[data-side-title]').textContent = 'عن هذا الامتحان';
    qlist.innerHTML = `
      <div class="vw-card" style="margin:0">
        <div><span>المجمّع</span><b>${sub.short}</b></div>
        <div><span>${row.g.year ? 'الموعد' : 'المجموعة'}</span><b>${sessionText}</b></div>
        <div><span>النموذج</span><b>${row.form.text ? row.label : row.form.num}</b></div>
        <div><span>الملفات</span><b>${[avail.exam && 'النموذج', avail.sol && 'الحل', avail.final && 'الإجابات'].filter(Boolean).join(' · ')}</b></div>
      </div>`;
    qchips.remove();
  }

  /* ------------------------------------------------------------- document */
  const doc = $('[data-doc]'), docin = $('[data-docin]'), thumbs = $('[data-thumbs]'), dl = $('[data-download]');
  const sheets = (part, label) => Array.from({ length: part.n }, (_, k) => `
    <figure class="sheet" style="aspect-ratio:1/${part.r}" data-sheet="${k}" id="p${k + 1}">
      <img src="assets/exams/${part.d}/p${pad(k + 1)}.webp" alt="${label}، صفحة ${k + 1}" decoding="async" loading="${k < 2 ? 'eager' : 'lazy'}">
      <span class="sheet__no">${pad(k + 1)} / ${pad(part.n)}</span>
    </figure>`).join('');
  const thumbHTML = part => `<h2>الصفحات · ${pad(part.n)}</h2>` + Array.from({ length: part.n }, (_, k) => `
    <button class="thumb" type="button" data-thumb="${k}"><span><img src="assets/exams/${part.d}/p${pad(k + 1)}.webp" alt="" loading="lazy"></span><small>${pad(k + 1)}</small></button>`).join('');

  let io = null;
  function wire(part) {
    docin.querySelectorAll('.sheet img').forEach(img => {
      const done = () => { img.classList.add('is-loaded'); img.parentElement.classList.add('is-loaded'); };
      img.complete && img.naturalWidth ? done() : img.addEventListener('load', done, { once: true });
    });
    thumbs.innerHTML = part ? thumbHTML(part) : '';
    d.querySelector('.vw-main').classList.toggle('no-thumbs', !part);
    thumbs.querySelectorAll('[data-thumb]').forEach(t => t.addEventListener('click', () => {
      const s = docin.querySelector(`[data-sheet="${t.dataset.thumb}"]`);
      s && doc.scrollTo({ top: s.offsetTop - 24, behavior: 'smooth' });
    }));
    io && io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const k = e.target.dataset.sheet;
      thumbs.querySelectorAll('.thumb').forEach(t => t.classList.toggle('is-on', t.dataset.thumb === k));
      const on = thumbs.querySelector('.thumb.is-on');
      on && on.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }), { root: doc, rootMargin: '-45% 0px -50% 0px' });
    docin.querySelectorAll('.sheet').forEach(s => io.observe(s));
  }

  function render() {
    let html = '', part = null, pdf = null;
    if (tab === 'exam') {
      pdf = row.exam && C.PDF(row.exam);
      if (flag) { part = flag.exam; html = title('النموذج الأصلي', pages(part.n)) + sheets(part, 'النموذج'); }
      else html = title('النموذج الأصلي', 'الملف الأصلي') + frame(pdf, 'النموذج الأصلي');
    } else if (tab === 'final') {
      pdf = row.fin && C.PDF(row.fin);
      if (flag) { part = flag.final; html = title('الإجابات النهائية', pages(part.n)) + sheets(part, 'الإجابات النهائية'); }
      else html = title('الإجابات النهائية', 'الملف الأصلي') + frame(pdf, 'الإجابات النهائية');
    } else if (QS.length) {
      const q = QS[qi];
      pdf = q.pdf && C.PDF(q.pdf);
      seen.add(qi); localStorage.setItem(seenKey, JSON.stringify([...seen]));
      const prev = QS[qi - 1], next = QS[qi + 1];
      let body;
      if (q.d) { part = q; body = sheets(q, `حل السؤال ${qi + 1}`); }
      else if (q.pdf) body = frame(pdf, `حل السؤال ${qi + 1}`);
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
    dl.style.display = pdf ? '' : 'none';
    if (pdf) dl.href = pdf;
    wire(part);
    docin.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { qi = +b.dataset.go; render(); }));
    docin.querySelectorAll('[data-tabgo]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tabgo)));
    d.querySelectorAll('[data-q]').forEach(b => {
      const k = +b.dataset.q;
      b.classList.toggle('is-on', tab === 'sol' && k === qi);
      b.classList.toggle('is-seen', seen.has(k));
    });
    const chip = qchips && qchips.querySelector('.is-on');
    chip && chip.scrollIntoView({ inline: 'center', block: 'nearest' });
    doc.scrollTop = 0;
    if (G) G.fromTo(docin.children, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out', stagger: .06 });
    const u = new URL(location.href);
    u.searchParams.set('tab', tab);
    tab === 'sol' && QS.length ? u.searchParams.set('q', qi) : u.searchParams.delete('q');
    history.replaceState(null, '', u);
    W.EOView.current = { tab, q: tab === 'sol' && QS.length ? QS[qi].t : null };
    d.dispatchEvent(new CustomEvent('eo:view', { detail: W.EOView.current }));
  }
  // a PDF inside the page; phones often show only its first page there, so it can also open on its own
  function frame(src, label) {
    return `<iframe class="vw-frame" src="${src}#view=FitH" title="${label}"></iframe>
      <a class="vw-open" href="${src}" target="_blank" rel="noopener">لا يظهر الملف كاملاً؟ افتحه وحده ${chev}</a>`;
  }
  function title(h, meta) { return `<div class="vw-sec"><h2>${h}</h2><span>${meta}</span></div>`; }
  function pages(n) { return n > 2 ? `${n} صفحات` : n === 2 ? 'صفحتان' : 'صفحة واحدة'; }
  function setTab(t, force) {
    if (!avail[t] || (t === tab && !force)) { if (t === tab && force) render(); return; }
    tab = t; movePill(); render();
  }

  /* ------------------------------------------------------------------ zoom */
  const Z = [.7, .85, 1, 1.2, 1.45, 1.75];
  let zi = 2;
  const zoom = dir => {
    zi = Math.max(0, Math.min(Z.length - 1, zi + dir));
    docin.style.setProperty('--zoom', Z[zi]);
    doc.classList.toggle('is-zoomed', Z[zi] > 1);
    $('[data-zoom-val]').textContent = Math.round(Z[zi] * 100) + '%';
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
    if (e.key === 'ArrowLeft' && tab === 'sol' && qi < n - 1) { qi++; render(); }
    else if (e.key === 'ArrowRight' && tab === 'sol' && qi > 0) { qi--; render(); }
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
