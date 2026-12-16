/* Exams hub: search across every archive, and the latest 2026 list. */
(() => {
  const d = document, W = window, C = W.EOCat;
  if (!C) return;
  const $ = s => d.querySelector(s);
  const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 8h-13M6 3.2 1.5 8 6 12.8"/></svg>';
  const all = W.EO.subjects.flatMap(s => C.all(s.key));

  /* ---------------------------------------------------------------- search */
  const q = $('[data-hub-q]'), out = $('[data-hub-results]'), go = $('[data-hub-go]');
  const hay = r => [r.sub.short, r.g.title, r.label, r.form.num, r.form.old, r.lvl].join(' ');
  function search() {
    const v = q.value.trim();
    if (!v) { out.hidden = true; go.href = 'archive.html?s=bagrut'; return; }
    const terms = v.split(/\s+/);
    const hits = all.filter(r => terms.every(t => hay(r).includes(t)));
    const best = hits[0] ? hits[0].sub.key : 'bagrut';
    go.href = `archive.html?s=${best}&q=${encodeURIComponent(v)}`;
    out.hidden = false;
    out.innerHTML = hits.length
      ? `<div class="hub-results__head"><span>${hits.length} نتيجة</span><a href="${go.href}">عرض الكل في المجمّع ${arrow}</a></div>` +
        hits.slice(0, 7).map(r => `
          <a class="hub-hit" href="${C.url(r, r.flag && r.flag.qs.length ? 'sol' : 'exam')}">
            <span class="hub-hit__f">${r.form.text ? '' : `<b>${r.form.num}</b>`}</span>
            <span class="hub-hit__t"><b>${r.form.text ? r.label : r.sub.short}</b><small>${r.g.title}${r.lvl ? ' · ' + r.lvl : ''}</small></span>
            ${r.flag ? '<span class="cat__badge">عرض كامل</span>' : ''}
            ${arrow}
          </a>`).join('')
      : '<div class="hub-results__head"><span>لا توجد نتائج. جرّب سنة أو رقم نموذج.</span></div>';
  }
  q.addEventListener('input', search);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') location.href = go.href; });
  d.querySelectorAll('.hub-search__hints button').forEach(b => b.addEventListener('click', () => { q.value = b.textContent; search(); q.focus(); }));
  d.addEventListener('click', e => { if (!e.target.closest('.hub-search')) out.hidden = true; });

  /* ---------------------------------------------------------------- latest */
  const latest = $('[data-latest]');
  const rows = C.all('bagrut').filter(r => r.g.year === 2026 && /صيف/.test(r.g.session));
  latest.innerHTML = `<div class="cat__head"><span>النموذج</span><span>الموعد</span><span>المستوى</span><span style="text-align:left">الملفات</span></div>` + rows.map(r => `
    <div class="cat__row">
      <div class="cat__form"><b>${r.form.num}</b></div>
      <span class="cat__lvl">${r.g.session} ${r.g.year}</span>
      ${r.flag ? '<span class="cat__badge">عرض كامل في العارض</span>' : `<span class="cat__lvl">${r.lvl}</span>`}
      <div class="cat__acts">
        <a href="${C.url(r, 'exam')}">النموذج</a>
        <a class="${r.flag ? 'is-main' : ''}" href="${C.url(r, 'sol')}">الحل المفصّل ${arrow}</a>
        <a href="${C.url(r, 'final')}">الإجابات</a>
      </div>
    </div>`).join('');
})();
