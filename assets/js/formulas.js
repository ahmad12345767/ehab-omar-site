/* Formula sheet (ورقة القوانين) beside the exam.
   Desktop and tablet: a panel docked next to the exam, which narrows to make room (nothing is covered).
   Phone: a bottom sheet over the lower half; the exam keeps scrolling above it.
   It opens at the formulas for the question on screen, follows the student from question to question,
   and remembers whether it was open, its width, and its unit (4 or 5). F shows and hides it, Esc hides it. */
(() => {
  const d = document, W = window, V = W.EOView;
  if (!V || !['bagrut', 'grade10'].includes(V.sub.key)) return;      // only the maths exams have an official sheet

  const ver = (d.currentScript && d.currentScript.src.split('?v=')[1]) || '';
  const KATEX = 'https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css';
  const $ = (s, r = d) => r.querySelector(s);
  const main = $('.vw-main'), btn = $('[data-fs-btn]');
  const store = Object.assign({ open: false, w: 0, unit: '', seen: false, h: 'half' }, JSON.parse(localStorage.getItem('eo-fs') || '{}'));
  const save = () => localStorage.setItem('eo-fs', JSON.stringify(store));
  const phone = () => matchMedia('(max-width: 734px)').matches;

  // which sheet this exam uses: its level decides; otherwise the student's last choice
  const lvl = V.row.lvl || '';
  const auto = /خمس|5 وحدات/.test(lvl) ? 'five' : /أربع|4 وحدات/.test(lvl) ? 'four' : '';
  let unit = auto || store.unit || 'five';

  /* question title → section of the sheet: the first rule that matches and exists in this sheet.
     Titles are the institute's own («دوال لوغاريثميّة», «إحتمال», «هندسة مدمجة»…); they are compared without
     diacritics and with one alef, so spellings like «إحتمال» / «احتمال» / «احتمال» with a vowel mark all match.
     Order matters: functions before plain trigonometry («دوال مثلثية» is a function), space before the plane. */
  const RULES = [
    [/متوالي|استقراء/, 'seq'], [/احتمال|برنولي|بينومي/, 'prob'], [/توزيع طبيعي/, 'normal'], [/احصاء|انحراف|انحدار|مقاييس المركز/, 'stats'],
    [/متجه/, 'vectors'], [/مركب/, 'complex'], [/تكامل|مساحات/, 'int'],
    [/فراغ|اجسام/, 'solids'], [/هندسه تحليل|تحليليه|تحليله|قطع|محل هندسي/, 'analytic'],
    [/داله|دوال|بحث دال|بحث دو|بولينوم|اشتقاق|مشتق|قصوى|قصوي|تفاضل|التحليل الرياضي/, 'diff'],
    [/مثلث|هندسه/, 'trig'],
    [/لوغاريتم|لوغريثم|لوغاريثم/, 'logs'], [/قوي/, 'powers'], [/تزايد|تضاول|تناقص|نمو(?!ذج)/, 'growth'],
    [/كلامي|حركه|بيع|شراء|معادل|متباين|جبر|عوامل|هيئه|تعويض|بارامتر|بارمتر|تربيعي/, 'algebra'],
  ];
  const ALIAS = { solids: 'shapes', shapes: 'solids' };
  const plain = t => t.replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و');
  let qTitle = V.current ? V.current.q : null, now = null, lastJump = null;
  const topicOf = t => {
    if (!t || !W.EOSheets) return null;
    const ids = W.EOSheets[unit].sections.map(s => s.id);
    t = plain(t);
    for (const [re, id] of RULES) if (re.test(t)) return ids.includes(id) ? id : ids.includes(ALIAS[id]) ? ALIAS[id] : null;
    return null;
  };

  /* ------------------------------------------------------------------ panel */
  const panel = d.createElement('aside');
  panel.className = 'fs';
  panel.setAttribute('aria-label', 'ورقة القوانين');
  panel.innerHTML = `
    <div class="fs__in">
      <div class="fs__edge" data-fs-edge title="اسحب لتغيير العرض"></div>
      <header class="fs__head" data-fs-head>
        <span class="fs__grab" aria-hidden="true"></span>
        <div class="fs__ttl"><b>ورقة القوانين</b><small>اللائحة الرسميّة · المنهاج الجديد</small></div>
        <div class="fs__units" role="tablist" aria-label="المستوى">
          <button type="button" role="tab" data-unit="five">5 وحدات</button>
          <button type="button" role="tab" data-unit="four">4 وحدات</button>
        </div>
        <button class="tool" type="button" data-fs-close aria-label="إخفاء ورقة القوانين" title="إخفاء (F)">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>
        </button>
      </header>
      <nav class="fs__topics" data-fs-topics aria-label="المواضيع"></nav>
      <div class="fs__body" data-fs-body tabindex="-1">
        <div class="fs__wait"><span></span><span></span><span></span></div>
      </div>
    </div>`;
  main.appendChild(panel);
  const body = $('[data-fs-body]', panel), topics = $('[data-fs-topics]', panel);

  btn.hidden = false;
  if (!store.seen) btn.classList.add('is-new');
  const card = $('.vw-side .vw-card');
  card && card.insertAdjacentHTML('beforeend', '<div><span>ورقة القوانين</span><span><span class="kbd">F</span></span></div>');

  /* ------------------------------------------------------------- loading */
  let ready = null;
  function load() {
    if (ready) return ready;
    const css = d.createElement('link');
    css.rel = 'stylesheet'; css.href = KATEX;
    d.head.appendChild(css);
    ready = new Promise((ok, fail) => {
      const s = d.createElement('script');
      s.src = `assets/data/sheets.js${ver ? '?v=' + ver : ''}`;
      s.onload = ok; s.onerror = fail;
      d.head.appendChild(s);
    }).then(() => new Promise(ok => css.sheet ? ok() : css.addEventListener('load', ok, { once: true })));
    return ready;
  }

  function fill() {
    const S = W.EOSheets[unit];
    panel.querySelectorAll('[data-unit]').forEach(b => { b.classList.toggle('is-on', b.dataset.unit === unit); b.setAttribute('aria-selected', String(b.dataset.unit === unit)); });
    topics.innerHTML = S.sections.map(s => `<button type="button" data-go="${s.id}">${s.chip}</button>`).join('');
    body.innerHTML = S.sections.map(s => s.html).join('') + `
      <footer class="fs__foot">
        <p>${S.title}. مطابقة للّائحة الرسميّة التي تُوزَّع في امتحان البجروت.</p>
        <a class="more" href="${S.pdf}" target="_blank" rel="noopener">النسخة الأصليّة PDF</a>
      </footer>`;
    topics.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => jump(b.dataset.go, true)));
    wireZ();
    mark();
    fit();
  }

  /* --------------------------------------------- where the student is */
  function mark() {
    now = topicOf(qTitle);
    body.querySelectorAll('.fs-sec').forEach(s => s.classList.toggle('is-now', s.dataset.sec === now));
    topics.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('is-now', b.dataset.go === now));
  }
  // instant: the sheet was just filled, so it opens already at the topic instead of gliding down from the top
  function jump(id, flash, instant) {
    const s = body.querySelector(`[data-sec="${id}"]`);
    if (!s) return;
    lastJump = id;
    body.scrollTo({ top: s.offsetTop - 8, behavior: panel.classList.contains('is-open') && !instant ? 'smooth' : 'auto' });
    if (flash) { s.classList.remove('is-flash'); void s.offsetWidth; s.classList.add('is-flash'); }
  }
  // the chip of the section being read lights up
  let spyRaf = 0;
  body.addEventListener('scroll', () => {
    if (spyRaf) return;
    spyRaf = requestAnimationFrame(() => {
      spyRaf = 0;
      let cur = null;
      body.querySelectorAll('.fs-sec').forEach(s => { if (s.offsetTop - 40 <= body.scrollTop) cur = s.dataset.sec; });
      cur = cur || (body.querySelector('.fs-sec') || {}).dataset?.sec;
      topics.querySelectorAll('[data-go]').forEach(b => {
        const on = b.dataset.go === cur;
        if (on && !b.classList.contains('is-on')) topics.scrollTo({ left: b.offsetLeft - topics.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
        b.classList.toggle('is-on', on);
      });
      store.top = body.scrollTop;
    });
  }, { passive: true });

  // the viewer tells us which question is on screen
  d.addEventListener('eo:view', e => {
    qTitle = e.detail.q;
    if (!W.EOSheets) return;
    mark();
    if (panel.classList.contains('is-open') && now && now !== lastJump) jump(now, true);
  });

  /* ------------------------------------------- long formulas fit the width */
  // a short formula that does not fit its card takes the whole row; one that still does not fit is set a little
  // smaller (never below 66%), and only then may it break after an equals sign
  function fit() {
    requestAnimationFrame(() => {
      const ms = [...body.querySelectorAll('.fx__m')];
      body.classList.add('is-measuring');
      ms.forEach(m => { m.style.fontSize = ''; m.parentElement.classList.remove('is-wide'); });
      ms.forEach(m => { if (m.scrollWidth > m.clientWidth + 1 && m.parentElement.classList.contains('fx--g')) m.parentElement.classList.add('is-wide'); });
      ms.forEach(m => { const k = m.clientWidth / m.scrollWidth; if (k < 1) m.style.fontSize = Math.max(.66, k * .98).toFixed(3) + 'em'; });
      body.classList.remove('is-measuring');
    });
  }
  let fitT = 0;
  new ResizeObserver(() => { clearTimeout(fitT); fitT = setTimeout(fit, 120); }).observe(body);

  /* -------------------------------------------------- normal table lookup */
  function wireZ() {
    const inp = $('[data-z-in]', body), out = $('[data-z-out]', body);
    if (!inp) return;
    const tbl = $('.ztab table', body), wrap = $('.ztab__wrap', body);
    inp.addEventListener('input', () => {
      tbl.querySelectorAll('.is-row, .is-col, .is-hit').forEach(x => x.classList.remove('is-row', 'is-col', 'is-hit'));
      const v = parseFloat(inp.value.replace(',', '.').replace('−', '-'));
      out.textContent = '';
      if (!isFinite(v)) return;
      const z = Math.max(-3.09, Math.min(3.09, Math.round(v * 100) / 100));
      const neg = z < 0 || Object.is(z, -0) || /^\s*-/.test(inp.value);
      const a = Math.abs(z), row = (neg ? '-' : '') + (Math.floor(a * 10 + 1e-9) / 10).toFixed(1), col = Math.round(a * 100) % 10;
      const tr = tbl.querySelector(`tr[data-z="${row}"]`);
      if (!tr) return;
      tr.classList.add('is-row');
      tbl.querySelectorAll(`[data-c="${col}"]`).forEach(c => c.classList.add('is-col'));
      const cell = tr.querySelector(`[data-c="${col}"]`);
      cell.classList.add('is-hit');
      out.textContent = `P(z < ${(neg ? '-' : '') + a.toFixed(2)}) = ${cell.textContent}`;
      // bring the cell to the middle of the table's own scroll box (and the box into view), whatever the text direction
      const wr = wrap.getBoundingClientRect(), cr = cell.getBoundingClientRect();
      wrap.scrollBy({ top: cr.top - wr.top - wr.height / 2 + cr.height / 2, left: cr.left - wr.left - wr.width / 2 + cr.width / 2, behavior: 'smooth' });
    });
  }

  /* ----------------------------------------------------------- open/close */
  function setOpen(open, user) {
    store.open = open;
    if (user) save();
    panel.classList.toggle('is-open', open);
    main.classList.toggle('has-fs', open);
    btn.classList.toggle('is-on', open);
    btn.setAttribute('aria-pressed', String(open));
    if (phone()) sizeSheet(store.h);
    if (!open) return;
    if (!store.seen) { store.seen = true; btn.classList.remove('is-new'); save(); }
    load().then(() => {
      const fresh = !body.querySelector('.fs-sec');
      if (fresh) fill();
      mark();
      if (now) { if (now !== lastJump) jump(now, true, fresh); }
      else if (store.top && !lastJump) body.scrollTop = store.top;
    }).catch(() => { body.innerHTML = '<p class="fs__err">تعذّر تحميل ورقة القوانين. تحقّق من الاتصال وحاول مرّة أخرى.</p>'; ready = null; });
  }
  btn.addEventListener('click', () => setOpen(!panel.classList.contains('is-open'), true));
  $('[data-fs-close]', panel).addEventListener('click', () => setOpen(false, true));
  panel.querySelectorAll('[data-unit]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.unit === unit) return;
    unit = b.dataset.unit;
    if (!auto) { store.unit = unit; save(); }
    lastJump = null;
    fill();
    now ? jump(now, false, true) : body.scrollTo({ top: 0 });
  }));
  addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyF') { e.preventDefault(); setOpen(!panel.classList.contains('is-open'), true); }
    else if (e.key === 'Escape' && panel.classList.contains('is-open')) setOpen(false, true);
  });

  /* ------------------------------------------- desktop: drag to set width */
  const edge = $('[data-fs-edge]', panel);
  const maxW = () => Math.max(360, Math.min(760, innerWidth - (innerWidth > 1068 ? 290 : 0) - 380));
  const setW = w => { store.w = Math.round(Math.max(340, Math.min(maxW(), w))); main.style.setProperty('--fs-w', store.w + 'px'); };
  if (store.w) setW(store.w);
  edge.addEventListener('pointerdown', e => {
    if (phone()) return;
    e.preventDefault();
    edge.setPointerCapture(e.pointerId);
    main.classList.add('is-sizing');
    const left = panel.getBoundingClientRect().left;
    const move = ev => setW(ev.clientX - left);
    const up = () => { main.classList.remove('is-sizing'); edge.removeEventListener('pointermove', move); save(); fit(); };
    edge.addEventListener('pointermove', move);
    edge.addEventListener('pointerup', up, { once: true });
    edge.addEventListener('pointercancel', up, { once: true });
  });
  addEventListener('resize', () => { if (store.w) setW(store.w); if (phone()) sizeSheet(store.h); });

  /* ------------------------------------ phone: a sheet you drag up or down */
  function sizeSheet(h) {
    store.h = h;
    const px = typeof h === 'number' ? h : innerHeight * (h === 'full' ? .86 : .5);
    d.documentElement.style.setProperty('--fs-h', Math.round(px) + 'px');
  }
  const head = $('[data-fs-head]', panel);
  head.addEventListener('pointerdown', e => {
    if (!phone() || e.target.closest('button')) return;
    const y0 = e.clientY, h0 = panel.getBoundingClientRect().height;
    let moved = false;
    head.setPointerCapture(e.pointerId);
    panel.classList.add('is-dragging');
    const move = ev => { const dy = ev.clientY - y0; if (Math.abs(dy) > 4) moved = true; sizeSheet(Math.max(80, Math.min(innerHeight * .92, h0 - dy))); };
    const up = ev => {
      head.removeEventListener('pointermove', move);
      panel.classList.remove('is-dragging');
      const h = h0 - (ev.clientY - y0), H = innerHeight;
      if (!moved) sizeSheet(store.h === 'full' ? 'half' : 'full');           // a tap on the bar: half ⇄ full
      else if (h < H * .28) { sizeSheet('half'); setOpen(false, true); }      // pulled down: hide
      else sizeSheet(h > H * .68 ? 'full' : 'half');
      save(); fit();
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up, { once: true });
    head.addEventListener('pointercancel', up, { once: true });
  });

  sizeSheet(store.h === 'full' ? 'full' : 'half');
  if (store.open) setOpen(true);
})();
