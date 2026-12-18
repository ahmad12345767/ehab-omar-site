/* Archive: one subject's exams, filterable by year/session/form or set/track/type. */
(() => {
  const d = document, W = window, C = W.EOCat;
  if (!C) return;
  const $ = s => d.querySelector(s);
  const P = new URLSearchParams(location.search);
  const sub = C.subject(P.get('s')) || C.subject('bagrut');
  const rows = C.all(sub.key);
  const isYear = sub.kind === 'year';
  const TITLES = { bagrut: 'بجروت الرياضيات.', grade10: 'رياضيات الصف العاشر.', grade9: 'رياضيات الصف التاسع.', arabic: 'بجروت اللغة العربية.' };

  /* header */
  d.title = `${sub.short} — المجمّع — معهد إيهاب عمر`;
  $('[data-a-crumb]').textContent = sub.short;
  $('[data-a-title]').textContent = TITLES[sub.key];
  $('[data-a-blurb]').textContent = sub.blurb;
  $('[data-a-tabs]').innerHTML = W.EO.subjects.map(s => `<a href="archive.html?s=${s.key}"${s.key === sub.key ? ' aria-current="page"' : ''}>${s.short}</a>`).join('');
  const years = [...new Set(rows.map(r => r.g.year).filter(Boolean))];
  const meta = [[sub.total, 'امتحاناً'], [sub.detailed, 'بحلّ مفصّل'], [sub.groups.length, isYear ? 'موعداً' : 'مجموعة']];
  if (isYear) meta.push([`${Math.min(...years)}–${Math.max(...years)}`, 'السنوات']);
  $('[data-a-meta]').innerHTML = meta.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('');

  /* filters */
  const fq = $('[data-f-q]'), fa = $('[data-f-a]'), fb = $('[data-f-b]'), fc = $('[data-f-c]'), reset = $('[data-f-reset]');
  const uniq = a => [...new Set(a)];
  const opt = (v, l) => `<option value="${v}">${l}</option>`;
  let aVals, bVals;
  const chipVals = uniq(rows.map(r => r.label));
  if (isYear) {
    aVals = uniq(rows.map(r => r.g.year)).sort((x, y) => y - x);
    bVals = uniq(rows.map(r => r.g.session));
    fa.innerHTML = opt('', 'كل السنوات') + aVals.map(v => opt(v, v)).join('');
    fb.innerHTML = opt('', 'كل المواعيد') + bVals.map(v => opt(v, v)).join('');
  } else {
    aVals = uniq(rows.map(r => r.g.set)).sort((x, y) => x - y);
    bVals = uniq(rows.map(r => r.g.track));
    fa.innerHTML = opt('', 'كل المجموعات') + aVals.map(v => opt(v, `مجموعة ${v}`)).join('');
    fb.innerHTML = opt('', 'كل المستويات') + bVals.map(v => opt(v, v)).join('');
    fa.setAttribute('aria-label', 'المجموعة'); fb.setAttribute('aria-label', 'المستوى');
  }
  if (bVals.length < 2) $('[data-f-b-wrap]').style.display = 'none';
  if (chipVals.length < 2) $('[data-f-c-wrap]').style.display = 'none';
  const formLabel = v => { const f = C.parseForm(v); return f.text ? v : `${f.diploma ? 'دبلوم ' : ''}${f.num}${f.old ? ` (${f.old})` : ''}`; };
  fc.innerHTML = opt('', isYear ? 'كل النماذج' : 'كل الامتحانات') + chipVals.map(v => opt(v, formLabel(v))).join('');

  /* topics: the institute's own tags, question by question (assets/data/topics.js). Picking one lists its
     questions, year by year; a sub-topic narrows them further. */
  const TOPICS = (W.EOT && W.EOT[sub.key]) || [];
  const ft = $('[data-f-t]'), fs = $('[data-f-s]');
  const byDet = new Map(rows.filter(r => r.det).map(r => [String(r.det), r]));
  TOPICS.forEach(t => { t.n = t.hits.filter(h => byDet.has(String(h[0]))).length; });
  const fams = [...new Set(TOPICS.map(t => t.f))];
  ft.innerHTML = opt('', 'كل المواضيع') + fams.map(f => `<optgroup label="${f}">${TOPICS.map((t, i) => t.f === f && t.n ? opt(i, `${t.t} (${t.n})`) : '').join('')}</optgroup>`).join('');
  if (!TOPICS.length) $('[data-f-t-wrap]').style.display = 'none';
  const topicIndex = name => { const i = TOPICS.findIndex(t => t.t === name); return i < 0 ? '' : String(i); };

  const state = { q: P.get('q') || '', a: P.get('a') || '', b: P.get('b') || '', f: P.get('f') || '', t: topicIndex(P.get('t') || ''), st: P.get('st') || '' };
  fq.value = state.q; fa.value = state.a; fb.value = state.b; fc.value = state.f; ft.value = state.t;
  function paintSubs() {
    const t = TOPICS[state.t];
    fs.hidden = !(t && t.subs.length);
    if (fs.hidden) return;
    const n = si => t.hits.filter(h => byDet.has(String(h[0])) && h[2] === si).length;
    fs.innerHTML = `<span class="tsubs__label">${t.t}:</span>`
      + [['', 'كل الأسئلة', t.n], ...t.subs.map((x, si) => [String(si), x, n(si)])].map(([v, l, k]) =>
        `<button type="button" class="chip${state.st === v ? ' is-on' : ''}" data-st="${v}">${l}<small>${k}</small></button>`).join('');
  }
  fs.addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; state.st = b.dataset.st; paintSubs(); onFilter(); });
  ft.addEventListener('change', () => { state.t = ft.value; state.st = ''; paintSubs(); onFilter(); });
  paintSubs();
  const onFilter = () => { page = 1; draw(); };
  fq.addEventListener('input', () => { state.q = fq.value.trim(); onFilter(); });
  fa.addEventListener('change', () => { state.a = fa.value; onFilter(); });
  fb.addEventListener('change', () => { state.b = fb.value; onFilter(); });
  fc.addEventListener('change', () => { state.f = fc.value; onFilter(); });
  reset.addEventListener('click', () => { Object.assign(state, { q: '', a: '', b: '', f: '', t: '', st: '' }); fq.value = fa.value = fb.value = fc.value = ft.value = ''; paintSubs(); onFilter(); });

  /* results */
  const cat = $('[data-cat]'), more = $('[data-more]');
  const PER = 10;
  let page = 1;
  more.addEventListener('click', () => { page++; draw(); });
  const match = r => {
    if (state.a && String(isYear ? r.g.year : r.g.set) !== state.a) return false;
    if (state.b && (isYear ? r.g.session : r.g.track) !== state.b) return false;
    if (state.f && r.label !== state.f) return false;
    if (state.q) { const hay = [r.g.title, r.label, r.form.num, r.form.old, r.lvl].join(' '); return state.q.split(/\s+/).every(t => hay.includes(t)); }
    return true;
  };
  /* what do you need? (exam / worked solution / final answers): chosen once, every card opens that */
  let mode = C.getMode();
  C.modeSwitch(d.querySelector('[data-mode]'), mode, m => { mode = m; draw(); });

  /* the year headers stick under the filter bar: keep the offset in step with its height */
  const filters = d.querySelector('.filters');
  const syncStick = () => d.documentElement.style.setProperty('--stick', (filters.getBoundingClientRect().height + (d.querySelector('.gnav') ? d.querySelector('.gnav').offsetHeight : 52)) + 'px');
  new ResizeObserver(syncStick).observe(filters); syncStick();

  /* one question of the chosen topic: opens that question in whatever the switch says */
  const GO = { exam: 'انتقل إليه في النموذج', sol: 'افتح حلّه المفصّل', final: 'الإجابات النهائية' };
  const qcard = (r, q, si, t) => {
    const a = C.avail(r), ok = a[mode];
    const href = ok ? C.url(r, mode) + (mode === 'final' ? '' : `&q=${q - 1}`) : '';
    const what = [r.form.text ? '' : r.lvl, si >= 0 ? t.subs[si] : ''].filter(Boolean).join(' · ');
    return `<a class="qcard${ok ? '' : ' is-off'}" ${ok ? `href="${href}"` : 'aria-disabled="true"'}>
      <span class="qcard__q"><small>سؤال</small>${q}</span>
      <span class="qcard__t"><b>${r.form.text ? r.label : r.form.num}${r.form.old ? `<i>سابقاً ${r.form.old}</i>` : ''}</b><small>${what || r.g.title}</small></span>
      <span class="qcard__go">${ok ? GO[mode] : 'غير متوفّر'}</span>
    </a>`;
  };
  function topicHits() {
    const t = TOPICS[state.t], at = new Map();
    t.hits.forEach(([det, q, si]) => {
      if (state.st !== '' && String(si) !== state.st) return;
      const k = String(det);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push([q, si]);
    });
    return rows.filter(r => r.det && at.has(String(r.det)) && match(r)).flatMap(r => at.get(String(r.det)).map(([q, si]) => ({ r, q, si })));
  }

  function draw() {
    if (state.t !== '' && TOPICS[state.t]) return drawTopic();
    const hits = rows.filter(match);
    const groups = [];
    hits.forEach(r => { const last = groups[groups.length - 1]; if (last && last.gi === r.gi) last.items.push(r); else groups.push({ gi: r.gi, g: r.g, items: [r] }); });
    const shown = groups.slice(0, page * PER);
    $('[data-f-count]').innerHTML = `<b>${hits.length}</b> من ${rows.length}`;
    reset.hidden = !(state.q || state.a || state.b || state.f);
    more.hidden = shown.length >= groups.length;
    if (!hits.length) { cat.innerHTML = `<div class="results__empty">لا توجد نتائج لهذا البحث.<button class="btn btn--dark" type="button" onclick="document.querySelector('[data-f-reset]').click()">مسح الفلاتر</button></div>`; reset.hidden = false; return; }
    cat.innerHTML = shown.map(gr => `
      <section class="rgroup">
        <header class="rgroup__h">
          ${isYear
            ? `<span class="rgroup__year">${gr.g.year}</span><span class="rgroup__name">${gr.g.session}</span>`
            : `<span class="rgroup__year">${gr.g.set}</span><span class="rgroup__name">مجموعة · ${gr.g.track}</span>`}
          <span class="rgroup__count">${C.count(gr.items.length, ['امتحان واحد', 'امتحانان', 'امتحانات', 'امتحاناً'])}</span>
        </header>
        <div class="ecards">${gr.items.map(r => C.card(r, mode)).join('')}</div>
      </section>`).join('');
    done();
  }
  function drawTopic() {
    const t = TOPICS[state.t], hits = topicHits();
    const groups = [];
    hits.forEach(h => { const last = groups[groups.length - 1]; if (last && last.gi === h.r.gi) last.items.push(h); else groups.push({ gi: h.r.gi, g: h.r.g, items: [h] }); });
    const shown = groups.slice(0, page * PER * 3);
    $('[data-f-count]').innerHTML = `<b>${hits.length}</b> ${hits.length === 1 ? 'سؤال' : hits.length === 2 ? 'سؤالان' : hits.length <= 10 ? 'أسئلة' : 'سؤالاً'}`;
    reset.hidden = false;
    more.hidden = shown.length >= groups.length;
    if (!hits.length) { cat.innerHTML = `<div class="results__empty">لا توجد أسئلة في «${t.t}» بهذه الفلاتر.<button class="btn btn--dark" type="button" onclick="document.querySelector('[data-f-reset]').click()">مسح الفلاتر</button></div>`; done(); return; }
    cat.innerHTML = `<div class="trows">${shown.map(gr => `
      <section class="trow">
        <header class="trow__h">
          ${isYear ? `<b>${gr.g.year}</b><span>${gr.g.session}</span>` : `<b>${gr.g.set}</b><span>مجموعة · ${gr.g.track}</span>`}
        </header>
        <div class="trow__qs">${gr.items.map(h => qcard(h.r, h.q, h.si, t)).join('')}</div>
      </section>`).join('')}</div>`;
    done();
  }
  function done() {
    const u = new URL(location.href);
    ['q', 'a', 'b', 'f', 'st'].forEach(k => state[k] ? u.searchParams.set(k, state[k]) : u.searchParams.delete(k));
    state.t !== '' && TOPICS[state.t] ? u.searchParams.set('t', TOPICS[state.t].t) : u.searchParams.delete('t');
    u.searchParams.set('m', mode);
    history.replaceState(null, '', u);
    W.ScrollTrigger && W.ScrollTrigger.refresh();
    W.EOMarkStuck && W.EOMarkStuck();
  }
  /* a year header slims down once it pins, so the exams keep the room */
  let raf = 0;
  const markStuck = () => {
    raf = 0;
    cat.querySelectorAll('.rgroup__h').forEach(h => {
      const top = parseFloat(getComputedStyle(h).top) || 0;
      h.classList.toggle('is-stuck', h.parentElement.getBoundingClientRect().top < top - 2);
    });
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(markStuck); }, { passive: true });
  W.EOMarkStuck = markStuck;

  draw();
  markStuck();
})();
