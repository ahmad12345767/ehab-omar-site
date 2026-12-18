/* Helpers over window.EO (the exam archive): labels, parsing, links. */
(() => {
  const EO = window.EO;
  if (!EO) return;
  const PDF = h => `https://ehabomar.co.il/uploads/uploads/${h}.pdf`;
  // where the viewer reads a PDF to draw its pages (assets/js/pdfview.js). A page may only read files from its
  // own site, so on the institute's own site (and on a computer running tools/serve.py, which passes
  // /uploads/uploads/ through to it) it reads them from /uploads/uploads/. Anywhere else (the GitHub preview) it
  // reads the copies of the exam papers kept in files/; a PDF with no copy there opens in the browser's PDF box.
  const HERE = /(^|\.)ehabomar\.co\.il$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  const COPIED = new Set(JSON.stringify(EO).match(/[0-9a-f]{32}/g));
  // the per-question solution PDFs (1.9 GB, over one GitHub Pages site's 1 GB) are kept in two more repositories
  // on the same github.io address, split by the file name's first two letters: 00–7c in part 1, the rest in part 2
  const GH = location.hostname === 'ahmad12345767.github.io';
  const SOL = h => GH ? `/ehab-omar-solutions-${h.slice(0, 2) <= '7c' ? 1 : 2}/${h}.pdf` : null;
  const SRC = h => HERE ? `/uploads/uploads/${h}.pdf` : COPIED.has(h) ? `files/${h}.pdf` : SOL(h);
  const DETAIL = id => `https://ehabomar.co.il/course/exam/id/${id}/question_id/first`;
  const FIVE = ['571', '572', '581', '582', '806', '807'];
  const FOUR = ['471', '472', '481', '482', '804', '805'];

  function parseGroup(sub, title) {
    if (sub.kind === 'year') {
      const m = title.match(/^(\d{4})\s*-\s*(.+)$/);
      return { year: m ? +m[1] : null, session: m ? m[2].trim() : title, title };
    }
    const m = title.match(/مجموعة\s*(\d+)\s*-\s*(.+)$/);
    return { set: m ? +m[1] : null, track: m ? m[2].trim() : title, title };
  }
  function parseForm(label) {
    const m = label.match(/^(\d{3,5})\s*\((\d{3})\)$/);
    if (m) return { num: m[1], old: m[2], text: false };
    if (/^\d{3,5}$/.test(label)) return { num: label, old: '', text: false };
    const dm = label.match(/^دبلوم\s*(\d{3})/);
    if (dm) return { num: dm[1], old: '', text: false, diploma: true };
    return { num: label, old: '', text: true };
  }
  function level(sub, form, g) {
    if (sub.key === 'arabic') return 'لغة عربية · نحو';
    if (sub.key === 'grade9') return 'الصف التاسع';
    if (sub.key === 'grade10') return g.track ? g.track.replace('عاشر', 'العاشر ·') : 'الصف العاشر';
    const n = form.old || form.num;
    const u = FIVE.includes(form.num) || FIVE.includes(n) ? 'خمس وحدات' : FOUR.includes(form.num) || FOUR.includes(n) ? 'أربع وحدات' : '';
    return (form.diploma ? 'دبلوم · ' : '') + u;
  }
  function all(subKey) {
    const sub = EO.subjects.find(s => s.key === subKey);
    const rows = [];
    sub.groups.forEach((g, gi) => {
      const pg = parseGroup(sub, g[0]);
      g[1].forEach((it, ii) => {
        const form = parseForm(it[0]);
        rows.push({ sub, gi, ii, g: pg, label: it[0], form, exam: it[1], det: it[2], fin: it[3], lvl: level(sub, form, pg), flag: EO.flag[`${sub.key}/${gi}/${ii}`] || null });
      });
    });
    return rows;
  }
  const url = (r, tab = 'exam') => `exam.html?s=${r.sub.key}&g=${r.gi}&i=${r.ii}${tab !== 'exam' ? '&tab=' + tab : ''}`;
  const subject = k => EO.subjects.find(s => s.key === k);
  /* Arabic counted nouns: 1 امتحان واحد · 2 امتحانان · 3–10 امتحانات · 11+ امتحاناً */
  const count = (n, [one, two, few, many]) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
  window.EOCat = { PDF, SRC, DETAIL, parseGroup, parseForm, level, all, url, subject, count };
})();

/* Exam cards + the "what do you need?" switch, shared by the archive and the hub. */
(() => {
  const C = window.EOCat;
  if (!C) return;
  const MODES = { exam: 'النموذج', sol: 'الحل المفصّل', final: 'الإجابات النهائية' };
  const OPEN = { exam: 'افتح النموذج', sol: 'افتح الحل المفصّل', final: 'افتح الإجابات' };
  C.MODES = MODES;
  C.avail = r => ({ exam: !!r.exam, sol: r.flag ? r.flag.qs.length > 0 : !!r.det, final: !!r.fin });
  C.getMode = () => {
    const m = new URLSearchParams(location.search).get('m') || localStorage.getItem('eo-mode') || 'sol';
    return MODES[m] ? m : 'sol';
  };
  C.card = (r, mode) => {
    const a = C.avail(r), ok = a[mode];
    const files = Object.keys(MODES).map(k => `<i class="${a[k] ? 'is-yes' : ''}${k === mode ? ' is-cur' : ''}">${k === 'exam' ? 'النموذج' : k === 'sol' ? 'الحل' : 'الإجابات'}</i>`).join('');
    const num = r.form.text ? `<b class="ecard__num ecard__num--txt">${r.label}</b>` : `<b class="ecard__num">${r.form.num}</b>`;
    return `<a class="ecard${r.flag ? ' is-flag' : ''}${ok ? '' : ' is-off'}" ${ok ? `href="${C.url(r, mode)}"` : 'aria-disabled="true"'}>
      <span class="ecard__top"><span>${r.lvl || ''}</span></span>
      ${num}${r.form.old ? `<span class="ecard__old">سابقاً ${r.form.old}</span>` : ''}
      <span class="ecard__files">${files}</span>
      <span class="ecard__go">${ok ? OPEN[mode] : 'غير متوفّر لهذا الامتحان'}</span>
    </a>`;
  };
  /* the segmented switch: a sliding pill, remembers the choice */
  C.modeSwitch = (root, mode, onChange) => {
    const pill = root.querySelector('.mode__pill'), btns = [...root.querySelectorAll('[data-m]')];
    const place = () => {
      const b = btns.find(x => x.dataset.m === mode);
      btns.forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', String(x === b)); });
      pill.style.left = b.offsetLeft + 'px'; pill.style.width = b.offsetWidth + 'px';
    };
    btns.forEach(b => b.addEventListener('click', () => {
      mode = b.dataset.m; localStorage.setItem('eo-mode', mode); place(); onChange(mode);
    }));
    addEventListener('resize', place);
    document.fonts && document.fonts.ready.then(place);
    place();
  };
})();
