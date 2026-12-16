/* Archive: one subject's exams, filterable by year/session/form or set/track/type. */
(() => {
  const d = document, W = window, C = W.EOCat, G = W.gsap;
  if (!C) return;
  const $ = s => d.querySelector(s);
  const P = new URLSearchParams(location.search);
  const sub = C.subject(P.get('s')) || C.subject('bagrut');
  const rows = C.all(sub.key);
  const isYear = sub.kind === 'year';
  const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 8h-13M6 3.2 1.5 8 6 12.8"/></svg>';
  const TITLES = {
    bagrut: 'بجروت<br><em>الرياضيات.</em>', grade10: 'رياضيات<br><em>الصف العاشر.</em>',
    grade9: 'رياضيات<br><em>الصف التاسع.</em>', arabic: 'بجروت<br><em>اللغة العربية.</em>'
  };

  /* ---------------------------------------------------------------- header */
  d.title = `${sub.short} — المجمّع — معهد إيهاب عمر`;
  $('[data-a-crumb]').textContent = sub.short;
  $('[data-a-title]').innerHTML = TITLES[sub.key];
  $('[data-a-blurb]').textContent = sub.blurb;
  $('[data-a-tabs]').innerHTML = W.EO.subjects.map(s => `<a href="archive.html?s=${s.key}"${s.key === sub.key ? ' aria-current="page"' : ''}>${s.short}</a>`).join('');
  const years = [...new Set(rows.map(r => r.g.year).filter(Boolean))];
  const meta = [
    [sub.total, 'امتحاناً في المجمّع'],
    [sub.detailed, 'بحلٍّ مفصّل'],
    [sub.groups.length, isYear ? 'موعداً' : 'مجموعة'],
  ];
  if (isYear) meta.push([`${Math.min(...years)}–${Math.max(...years)}`, 'السنوات']);
  $('[data-a-meta]').innerHTML = meta.map(([n, l]) => `<div><span class="num">${n}</span><span>${l}</span></div>`).join('');
  if (G) G.from('.phead h1, .phead .lede, .subj-tabs, .phead__meta', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .08, delay: .1 });

  /* --------------------------------------------------------------- filters */
  const fq = $('[data-f-q]'), fa = $('[data-f-a]'), fb = $('[data-f-b]'), forms = $('[data-f-forms]');
  const uniq = a => [...new Set(a)];
  const opt = (v, l) => `<option value="${v}">${l}</option>`;
  let aVals, bVals, chipVals;
  if (isYear) {
    aVals = uniq(rows.map(r => r.g.year)).sort((x, y) => y - x);
    bVals = uniq(rows.map(r => r.g.session));
    chipVals = uniq(rows.map(r => r.label));
    fa.innerHTML = opt('', 'كل السنوات') + aVals.map(v => opt(v, v)).join('');
    fb.innerHTML = opt('', 'كل المواعيد') + bVals.map(v => opt(v, v)).join('');
    fa.setAttribute('aria-label', 'السنة'); fb.setAttribute('aria-label', 'الموعد');
    $('[data-f-forms-lab]').textContent = 'FORM';
  } else {
    aVals = uniq(rows.map(r => r.g.set)).sort((x, y) => x - y);
    bVals = uniq(rows.map(r => r.g.track));
    chipVals = uniq(rows.map(r => r.label));
    fa.innerHTML = opt('', 'كل المجموعات') + aVals.map(v => opt(v, `مجموعة ${v}`)).join('');
    fb.innerHTML = opt('', 'كل المستويات') + bVals.map(v => opt(v, v)).join('');
    fa.setAttribute('aria-label', 'المجموعة'); fb.setAttribute('aria-label', 'المستوى');
    $('[data-f-forms-lab]').textContent = 'TYPE';
  }
  if (bVals.length < 2) $('[data-f-b-wrap]').style.display = 'none';
  if (chipVals.length < 2) $('[data-f-forms-row]').style.display = 'none';
  const chipLabel = v => { const f = C.parseForm(v); return f.text ? v : `<span class="mono">${f.num}</span>${f.old ? ` <small class="mono" style="opacity:.5">${f.old}</small>` : ''}${f.diploma ? ' دبلوم' : ''}`; };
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

  /* --------------------------------------------------------------- results */
  const cat = $('[data-cat]'), more = $('[data-more]');
  const PER = 10;
  let page = 1;
  more.addEventListener('click', () => { page++; draw(true); });

  function match(r) {
    if (state.a && String(isYear ? r.g.year : r.g.set) !== state.a) return false;
    if (state.b && (isYear ? r.g.session : r.g.track) !== state.b) return false;
    if (state.f && r.label !== state.f) return false;
    if (state.q) {
      const hay = [r.g.title, r.label, r.form.num, r.form.old, r.lvl, r.flag ? 'كامل' : ''].join(' ');
      return state.q.split(/\s+/).every(t => hay.includes(t));
    }
    return true;
  }
  function rowHTML(r) {
    const badge = r.flag ? '<span class="cat__badge">عرض كامل في العارض</span>'
      : r.det ? '<span class="cat__badge cat__badge--soft">حلّ مفصّل</span>'
      : '<span class="cat__badge cat__badge--soft">إجابات نهائية</span>';
    const form = r.form.text
      ? `<div class="cat__form cat__form--txt"><b>${r.label}</b></div>`
      : `<div class="cat__form"><b>${r.form.num}</b>${r.form.old ? `<small>(${r.form.old})</small>` : ''}</div>`;
    return `<div class="cat__row">
      ${form}
      <span class="cat__lvl">${r.lvl || '—'}</span>
      ${badge}
      <div class="cat__acts">
        <a class="${r.exam ? '' : 'is-off'}" href="${C.url(r, 'exam')}">النموذج</a>
        <a class="${r.flag && r.flag.qs.length ? 'is-main' : ''}${(r.flag ? r.flag.qs.length : r.det) ? '' : ' is-off'}" href="${C.url(r, 'sol')}">الحل المفصّل ${arrow}</a>
        <a class="${r.fin ? '' : 'is-off'}" href="${C.url(r, 'final')}">الإجابات</a>
      </div>
    </div>`;
  }
  function draw(append) {
    const hits = rows.filter(match);
    const groups = [];
    hits.forEach(r => {
      const last = groups[groups.length - 1];
      if (last && last.gi === r.gi) last.items.push(r); else groups.push({ gi: r.gi, g: r.g, items: [r] });
    });
    const shown = groups.slice(0, page * PER);
    $('[data-f-count]').innerHTML = `<b>${hits.length}</b> من ${rows.length} امتحاناً`;
    more.hidden = shown.length >= groups.length;
    const head = `<div class="cat__head"><span>${isYear ? 'النموذج' : 'الامتحان'}</span><span>المستوى</span><span>الحل</span><span style="text-align:left">الملفات</span></div>`;
    if (!hits.length) {
      cat.innerHTML = `<div class="cat__empty"><span class="h3">لا توجد نتائج لهذا البحث.</span><button class="btn btn--ink btn--sm btn--plain" type="button" onclick="document.querySelector('[data-f-reset]').click()">مسح الفلاتر</button></div>`;
      return;
    }
    const from = append ? (page - 1) * PER : 0;
    const html = shown.slice(from).map(gr => `
      <div class="cat__block">
        <div class="cat__group"><h3>${isYear ? `<span class="mono">${gr.g.year}</span>${gr.g.session}` : `<span class="mono">SET ${String(gr.g.set).padStart(2, '0')}</span>${gr.g.track}`}</h3><span class="mono">${gr.items.length} ${gr.items.length > 2 ? 'EXAMS' : gr.items.length === 2 ? 'EXAMS' : 'EXAM'}</span></div>
        ${gr.items.map(rowHTML).join('')}
      </div>`).join('');
    if (append) cat.insertAdjacentHTML('beforeend', html); else cat.innerHTML = head + html;
    if (G) G.from(append ? [...cat.querySelectorAll('.cat__block')].slice(from) : cat.querySelectorAll('.cat__block'), { y: 26, opacity: 0, duration: .9, ease: 'expo.out', stagger: .04 });
    const u = new URL(location.href);
    ['q', 'a', 'b', 'f'].forEach(k => state[k] ? u.searchParams.set(k, state[k]) : u.searchParams.delete(k));
    history.replaceState(null, '', u);
    W.ScrollTrigger && W.ScrollTrigger.refresh();
  }
  draw();
})();
