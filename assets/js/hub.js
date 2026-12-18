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
      ? `<div class="hub-results__head"><span>${EOCat.count(hits.length, ['نتيجة واحدة', 'نتيجتان', 'نتائج', 'نتيجة'])}</span><a href="${href}">عرض الكل<i class="chev-l"></i></a></div>` +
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

  /* questions by topic: the institute's tags, by subject and family; each opens the archive on that topic */
  const tpick = $('[data-tpick]'), tseg = $('[data-tpick-seg]');
  const subs = W.EO.subjects.filter(s => W.EOT && W.EOT[s.key] && W.EOT[s.key].length);
  let tsub = subs[0] && subs[0].key;
  const drawTopics = () => {
    tseg.innerHTML = subs.map(s => `<a href="#topics" data-tsub="${s.key}"${s.key === tsub ? ' aria-current="page"' : ''}>${s.short}</a>`).join('');
    const dets = new Set(C.all(tsub).map(r => String(r.det)));
    const topics = W.EOT[tsub].map(t => ({ ...t, n: t.hits.filter(h => dets.has(String(h[0]))).length })).filter(t => t.n);
    const fams = [...new Set(topics.map(t => t.f))];
    tpick.innerHTML = fams.map(f => `<div class="tfam"><h3>${f}</h3><div class="tfam__list">${topics.filter(t => t.f === f).map(t =>
      `<a class="tlink" href="archive.html?s=${tsub}&t=${encodeURIComponent(t.t)}">${t.t}<small>${t.n}</small></a>`).join('')}</div></div>`).join('');
  };
  if (tpick && subs.length) {
    tseg.addEventListener('click', e => { const a = e.target.closest('[data-tsub]'); if (!a) return; e.preventDefault(); tsub = a.dataset.tsub; drawTopics(); });
    drawTopics();
  }

  /* latest: summer 2026, as cards that open whatever the switch says */
  const latest = $('[data-latest]');
  const rows = C.all('bagrut').filter(r => r.g.year === 2026 && /صيف/.test(r.g.session));
  let mode = C.getMode();
  const draw = () => { latest.innerHTML = rows.map(r => C.card(r, mode)).join(''); };
  C.modeSwitch(d.querySelector('[data-mode]'), mode, m => { mode = m; draw(); });
  draw();
})();
