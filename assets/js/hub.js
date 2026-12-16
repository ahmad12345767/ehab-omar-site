/* Exams hub: search across every archive, and the latest summer 2026 list. */
(() => {
  const d = document, W = window, C = W.EOCat;
  if (!C) return;
  const $ = s => d.querySelector(s);
  const all = W.EO.subjects.flatMap(s => C.all(s.key));

  /* search */
  const q = $('[data-hub-q]'), out = $('[data-hub-results]');
  const hay = r => [r.sub.short, r.g.title, r.label, r.form.num, r.form.old, r.lvl].join(' ');
  let href = 'archive.html?s=bagrut';
  function search() {
    const v = q.value.trim();
    if (!v) { out.hidden = true; return; }
    const hits = all.filter(r => v.split(/\s+/).every(t => hay(r).includes(t)));
    href = `archive.html?s=${hits[0] ? hits[0].sub.key : 'bagrut'}&q=${encodeURIComponent(v)}`;
    out.hidden = false;
    out.innerHTML = hits.length
      ? `<div class="hub-results__head"><span>${hits.length} نتيجة</span><a href="${href}">عرض الكل ‹</a></div>` +
        hits.slice(0, 7).map(r => `<a class="hub-hit" href="${C.url(r, r.flag && r.flag.qs.length ? 'sol' : 'exam')}">
          <span class="hub-hit__f">${r.form.text ? '' : r.form.num}</span>
          <span class="hub-hit__t"><b>${r.form.text ? r.label : r.sub.short}</b><small>${r.g.title}${r.lvl ? ' · ' + r.lvl : ''}</small></span>
          ${r.flag ? '<span class="badge">كامل</span>' : '<span></span>'}</a>`).join('')
      : '<div class="hub-results__head"><span>لا توجد نتائج. جرّب سنة أو رقم نموذج.</span></div>';
  }
  q.addEventListener('input', search);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') location.href = href; });
  d.querySelectorAll('.hub-hints button').forEach(b => b.addEventListener('click', () => { q.value = b.textContent; search(); q.focus(); }));
  d.addEventListener('click', e => { if (!e.target.closest('.hub-search')) out.hidden = true; });

  /* latest */
  const latest = $('[data-latest]');
  const rows = C.all('bagrut').filter(r => r.g.year === 2026 && /صيف/.test(r.g.session));
  latest.innerHTML = rows.map(r => `<div class="erow">
      <div class="erow__form"><b>${r.form.num}</b></div>
      <span class="erow__lvl">${r.g.session} ${r.g.year} · ${r.lvl}</span>
      ${r.flag ? '<span class="badge">يفتح كاملاً في العارض</span>' : '<span class="badge badge--soft">حلّ مفصّل</span>'}
      <div class="erow__acts">
        <a href="${C.url(r, 'exam')}">النموذج</a>
        <a class="${r.flag ? 'is-main' : ''}" href="${C.url(r, 'sol')}">الحل المفصّل</a>
        <a href="${C.url(r, 'final')}">الإجابات</a>
      </div></div>`).join('');
})();
