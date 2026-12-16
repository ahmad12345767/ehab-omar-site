/* Helpers over window.EO (the exam archive): labels, parsing, links. */
(() => {
  const EO = window.EO;
  if (!EO) return;
  const PDF = h => `https://ehabomar.co.il/uploads/uploads/${h}.pdf`;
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
  window.EOCat = { PDF, DETAIL, parseGroup, parseForm, level, all, url, subject };
})();
