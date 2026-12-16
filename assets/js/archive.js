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
  const fq = $('[data-f-q]'), fa = $('[data-f-a]'), fb = $('[data-f-b]'), forms = $('[data-f-forms]');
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
  if (chipVals.length < 2) $('[data-f-forms-row]').style.display = 'none';
  const chipLabel = v => { const f = C.parseForm(v); return f.text ? v : `${f.diploma ? 'دبلوم ' : ''}<span dir="ltr">${f.num}</span>${f.old ? `<small dir="ltr">${f.old}</small>` : ''}`; };
  forms.innerHTML = `<button class="chip is-on" type="button" data-chip="">الكل</button>` + chipVals.map(v => `<button class="chip" type="button" data-chip="${v}">${chipLabel(v)}</button>`).join('');

  const state = { q: P.get('q') || '', a: P.get('a') || '', b: P.get('b') || '', f: P.get('f') || '' };
  fq.value = state.q; fa.value = state.a; fb.value = state.b;
  const setChip = () => forms.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-on', c.dataset.chip === state.f));
  setChip();
  fq.addEventListener('input', () => { state.q = fq.value.trim(); page = 1; draw(); });
  fa.addEventListener('change', () => { state.a = fa.value; page = 1; draw(); });
  fb.addEventListener('change', () => { state.b = fb.value; page = 1; draw(); });
  forms.addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; state.f = c.dataset.chip; setChip(); page = 1; draw(); });
  $('[data-f-reset]').addEventListener('click', () => { Object.assign(state, { q: '', a: '', b: '', f: '' }); fq.value = fa.value = fb.value = ''; setChip(); page = 1; draw(); });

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
  const syncStick = () => d.documentElement.style.setProperty('--stick', (filters.getBoundingClientRect().height + (innerWidth > 734 ? 52 : 52)) + 'px');
  new ResizeObserver(syncStick).observe(filters); syncStick();

  function draw() {
    const hits = rows.filter(match);
    const groups = [];
    hits.forEach(r => { const last = groups[groups.length - 1]; if (last && last.gi === r.gi) last.items.push(r); else groups.push({ gi: r.gi, g: r.g, items: [r] }); });
    const shown = groups.slice(0, page * PER);
    $('[data-f-count]').innerHTML = `<b>${hits.length}</b> من ${rows.length}`;
    more.hidden = shown.length >= groups.length;
    if (!hits.length) { cat.innerHTML = `<div class="results__empty">لا توجد نتائج لهذا البحث.<button class="btn btn--dark" type="button" onclick="document.querySelector('[data-f-reset]').click()">مسح الفلاتر</button></div>`; return; }
    cat.innerHTML = shown.map(gr => `
      <section class="rgroup">
        <header class="rgroup__h">
          ${isYear
            ? `<span class="rgroup__year">${gr.g.year}</span><span class="rgroup__name">${gr.g.session}</span>`
            : `<span class="rgroup__year">${gr.g.set}</span><span class="rgroup__name">مجموعة · ${gr.g.track}</span>`}
          <span class="rgroup__count">${gr.items.length} ${gr.items.length > 2 ? 'امتحانات' : gr.items.length === 2 ? 'امتحانان' : 'امتحان'}</span>
        </header>
        <div class="ecards">${gr.items.map(r => C.card(r, mode)).join('')}</div>
      </section>`).join('');
    const u = new URL(location.href);
    ['q', 'a', 'b', 'f'].forEach(k => state[k] ? u.searchParams.set(k, state[k]) : u.searchParams.delete(k));
    u.searchParams.set('m', mode);
    history.replaceState(null, '', u);
    W.ScrollTrigger && W.ScrollTrigger.refresh();
  }
  draw();
})();
