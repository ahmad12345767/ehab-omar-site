/* Reads a Bagrut exam's own text and finds its questions and what each is about.
   Used by the test page (lab.html). No pdf.js in here: it takes the text lines of each page
   (right to left, top to bottom), so the same rules run in the browser and in tests.

   1. Clean the text: Arabic presentation forms, diacritics, Arabic-Indic digits, and the letters some
      exam fonts write out of order around lam («االحتمال» → «الاحتمال», «املعادلة» → «المعادلة»).
   2. Split into questions: a question starts at a line that begins with its number («.3» or «٣ .»).
      The cover's instructions are numbered too, so the longest run 1, 2, 3… wins.
   3. Score each question against the topics below: words in its text, plus a bonus for the chapter
      it sits in («الفصل الثاني: الهندسة وحساب المثلّثات…»). The best topic names it and picks the
      section of the formula sheet. */
(() => {
  /* ------------------------------------------------------------ cleaning */
  const N = s => s.normalize('NFKC')
    .replace(/[ً-ٰٟـ]/g, '')            // diacritics, tatweel
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0)
    // lam ligatures written backwards: ا + (1–2 letters) + ل  →  ال + those letters in the right order
    .replace(/(^|[\s(«"'،:؛.,\-–—/]|[وبفك])ا([اجحخم]{1,2})ل/g, (m, pre, mid) => pre + 'ال' + [...mid].reverse().join(''))
    .replace(/\s+/g, ' ');
  // the form words are compared in: without alef, so a lam-alef written either way round
  // («ثالثه» / «ثلاثه», «االحتمال» / «الاحتمال») reads the same
  const K = s => N(s).replace(/ا/g, '');

  /* --------------------------------------------------------------- topics
     id: what the question is called · sec: the formula sheet's section · w: [word, weight] */
  const T = [
    { id: 'short', t: 'أسئلة قصيرة', sec: null, w: [['اجيبوا عن اثنين من اربعه البنود', 20], ['اجب عن اثنين من اربعه البنود', 20], ['البنود "ا - د"', 8], ['من البنود الاربعه', 20], ['من البنود الثلاثه', 20]] },
    { id: 'induction', t: 'استقراء رياضي', sec: 'seq', w: [['استقراء', 6], ['بالاستقراء', 6]] },
    { id: 'seq', t: 'متواليات', sec: 'seq', w: [['متواليه', 4], ['متواليات', 4], ['حسابيه', 2], ['هندسيه', 2], ['حدود', 1], ['الحد', 1], ['القاسم', 3], ['الفرق', 1], ['مجموع', 1], ['الدستور', 2]] },
    { id: 'word', t: 'مسألة كلامية', sec: 'algebra', w: [['سرعه', 2], ['ساعه', 1], ['ساعات', 1], ['دقيقه', 1], ['دقايق', 1], ['سافر', 2], ['راكب', 2], ['سياره', 1], ['قطار', 2], ['شيكل', 2], ['سعر', 2], ['ثمن', 2], ['عمال', 2], ['عامل', 1], ['خزان', 2], ['انبوب', 2], ['كم/ساعه', 3], ['مسار', 1], ['التقي', 1], ['التقيا', 2], ['تكلفه', 2], ['المال', 1], ['اسابيع', 1], ['اسبوع', 1], ['اجره', 2], ['ربح', 2]] },
    { id: 'growth', t: 'تزايد وتضاؤل', sec: 'growth', w: [['تزايد', 2], ['تضاول', 2], ['اضمحلال', 3], ['نسبه مئويه', 2], ['%', 1], ['سنويا', 2], ['كل سنه', 2], ['فايده', 2], ['بنك', 2], ['يتضاعف', 2], ['بكتيريا', 3]] },
    { id: 'prob', t: 'احتمال', sec: 'prob', w: [['احتمال', 4], ['الاحتمال', 1], ['عشوايي', 2], ['كرات', 1], ['علبه', 1], ['نقود', 2], ['نرد', 2], ['مكعب لعب', 3], ['مستقل', 1], ['برنولي', 4], ['شجره', 1], ['رمي', 1], ['يرمي', 1], ['تجربه', 1], ['اخرج', 1], ['يخرج', 1], ['نسبه', 0.5]] },
    { id: 'normal', t: 'توزيع طبيعي', sec: 'normal', w: [['توزيع طبيعي', 6], ['يتوزع طبيعيا', 6], ['موزعه طبيعيا', 6], ['طبيعيا', 2], ['طبيعي', 1], ['انحراف معياري', 2], ['الانحراف المعياري', 2], ['منحني غاوس', 4]] },
    { id: 'stats', t: 'إحصاء', sec: 'stats', w: [['احصاء', 3], ['معدل', 1], ['وسيط', 2], ['منوال', 2], ['تكرار', 2], ['انحراف معياري', 2], ['ارتباط', 3], ['انحدار', 4], ['مخطط', 1], ['المتغير', 2], ['خطيه', 1.5], ['معامل', 2], ['العلاقه', 1]] },
    { id: 'geo', t: 'هندسة مستوية', sec: 'trig', w: [['برهن', 1.5], ['برهنوا', 1.5], ['مثلث', 1], ['متساوي الساقين', 2], ['متساوي الاضلاع', 1], ['دايره', 1], ['وتر', 2], ['مماس', 1], ['قطر', 1], ['زاويه محيطيه', 3], ['زاويه مركزيه', 3], ['متوازي اضلاع', 2], ['متوازي الاضلاع', 2], ['معين ', 2], ['المعين', 2], ['مستطيل', 1], ['مربع', 1], ['شبه المنحرف', 3], ['متشابه', 2], ['تشابه', 2], ['منصف', 2], ['متطابق', 2], ['رباعي', 2], ['قوس', 2], ['الضلع', 1], ['اضلاع', 1], ['القطعه', 1], ['نقطه التقاء', 1]] },
    { id: 'trig', t: 'حساب مثلثات', sec: 'trig', w: [['sin', 2], ['cos', 2], ['tan', 2], ['جيب التمام', 3], ['قانون الجيوب', 4], ['تحصر', 1.5], ['نصف قطر', 1], ['بدلاله', 2], ['عبروا بدلاله', 3], ['عبروا عن', 1.5], ['عبر عن', 1.5], ['مساحه المثلث', 1], ['α', 1], ['β', 1], ['زاويه', 1]] },
    { id: 'trig3d', t: 'حساب مثلثات في الفراغ', sec: 'solids', w: [['هرم', 3], ['منشور', 3], ['صندوق', 3], ['مكعب', 1.5], ['اسطوانه', 3], ['مخروط', 3], ['قاعده', 1], ['ارتفاع', 1], ['اوجه', 2], ['الوجه', 1], ['الفراغ', 1]] },
    { id: 'analytic', t: 'هندسة تحليلية', sec: 'analytic', w: [['قطع ناقص', 4], ['القطع الناقص', 4], ['قطعا ناقصا', 4], ['قطع مكافي', 4], ['قطع زايد', 4], ['محل هندسي', 4], ['المحل الهندسي', 4], ['بوره', 3], ['دليل', 2], ['ميل', 2], ['معادله المستقيم', 3], ['معادله الدايره', 3], ['مركز الدايره', 1.5], ['مركزها', 1], ['المحور', 1], ['المحاور', 1], ['احداثيات', 1], ['مستقيم', 1], ['نقطه تقاطع', 1]] },
    { id: 'vectors', t: 'متجهات', sec: 'vectors', w: [['متجه', 4], ['متجهات', 4], ['المتجهات', 4], ['المستوي', 2], ['مستوي', 1], ['ناظم', 3], ['ضرب قياسي', 3], ['ضرب عددي', 3], ['اسقاط', 2], ['تمثيل وسيطي', 3], ['تمثيل بارامتري', 3], ['معادله المستوي', 4], ['الفراغ', 1], ['رووس', 1]] },
    { id: 'complex', t: 'أعداد مركبة', sec: 'complex', w: [['عدد مركب', 5], ['مركب', 3], ['مركبه', 3], ['المركبه', 3], ['cis', 4], ['دي موافر', 5], ['الصوره القطبيه', 4], ['مرافق', 3], ['جذور', 1], ['بارامتر مركب', 3]] },
    { id: 'func', t: 'تقصّي دالة', sec: 'diff', w: [['داله', 2], ['الداله', 1], ['دوال', 2], ['مشتقه', 2], ['المشتقه', 2], ["f'", 2], ['مجال التعريف', 2], ['مجال تعريف', 2], ['خط تقارب', 3], ['خطوط تقارب', 3], ['خطوط التقارب', 3], ['نقاط قصوي', 2], ['النقاط القصوي', 2], ['صاعده', 2], ['هابطه', 2], ['تقعر', 3], ['انعطاف', 3], ['رسم بياني', 1], ['الرسم البياني', 1], ['تقاطع', 0.5], ['f(x)', 2]] },
    { id: 'extreme', t: 'قيم قصوى', sec: 'diff', w: [['ما يمكن', 5], ['اكبر ما', 3], ['اصغر ما', 3], ['قيمه قصوي', 3], ['قيم قصوي', 3], ['اكبر', 1], ['اصغر', 1], ['اعظم', 2]] },
    { id: 'integral', t: 'تكامل ومساحات', sec: 'int', w: [['تكامل', 4], ['داله اصليه', 4], ['الداله الاصليه', 4], ['المساحه المحصوره', 4], ['المنطقه المحصوره', 4], ['محصوره', 2], ['حجم الجسم', 4], ['دوران', 3], ['الدوراني', 4], ['∫', 2]] },
    { id: 'logs', t: 'لوغاريتمات', sec: 'logs', w: [['لوغاريتم', 3], ['لوغريتم', 3], ['log', 2]] },
    { id: 'algebra', t: 'جبر', sec: 'algebra', w: [['متباينه', 2], ['معادله', 0.5], ['حلول', 0.5]] },
  ].map(t => ({ ...t, w: t.w.map(([s, n]) => [/^[a-z'()∫%α-ω]+$/i.test(s) ? s.toLowerCase() : K(s), n, s.trim()]) }));
  const BY = Object.fromEntries(T.map(t => [t.id, t]));
  // the keywords are written as the cleaned text reads (ه for ة, ي for ئ…); show them as they are spelled
  const SPELL = { 'دايره': 'دائرة', 'عشوايي': 'عشوائي', 'دقايق': 'دقائق', 'فايده': 'فائدة', 'قطع مكافي': 'قطع مكافئ', 'قطع زايد': 'قطع زائد',
    'تضاول': 'تضاؤل', 'بوره': 'بؤرة', 'رووس': 'رؤوس', 'مستوي': 'مستوى', 'المستوي': 'المستوى', 'معادله المستوي': 'معادلة المستوى',
    'نقاط قصوي': 'نقاط قصوى', 'النقاط القصوي': 'النقاط القصوى', 'قيمه قصوي': 'قيمة قصوى', 'قيم قصوي': 'قيم قصوى', 'منحني غاوس': 'منحنى غاوس',
    'الوجه': 'الوجه', 'شبه المنحرف': 'شبه المنحرف', 'نسبه مئويه': 'نسبة مئوية', 'معادله الدايره': 'معادلة الدائرة', 'مركز الدايره': 'مركز الدائرة' };
  const spell = w => SPELL[w] || w.replace(/(\S)ه(?=\s|$)/g, '$1ة');

  // chapter titles → the topics they hold (bonus)
  const CHAPTER = [
    ['قصيره', ['short'], 4], ['الاستقراء', ['induction', 'seq'], 3], ['المتواليات', ['seq', 'induction'], 3],
    ['الاحتمال', ['prob'], 3], ['الجبر', ['word', 'seq', 'growth', 'algebra', 'prob'], 1.5],
    ['الهندسه|المثلثات', ['geo', 'trig'], 3], ['المستوي', ['geo', 'trig'], 1], ['الفراغ', ['trig3d', 'vectors'], 2],
    ['التحليليه', ['analytic'], 3], ['المتجهات', ['vectors'], 3], ['المركبه', ['complex'], 3],
    ['التفاضل|التكامل|دوال|الدوال|للبولينومات', ['func', 'extreme', 'integral'], 3], ['النمو|التزايد|التضاول', ['growth'], 3],
    ['الاحصاء', ['stats', 'normal'], 3],
  ].map(([w, ids, n]) => [new RegExp(w.split('|').map(K).join('|')), ids, n]);

  /* ----------------------------------------------------------- splitting */
  const MARK = [/^\s*\.\s*(\d{1,2})(?=\s|$)/, /^\s*(\d{1,2})\s*\.(?!\d)/];
  const PAREN = /^\s*(\d{1,2})\s*\)\s*\S/;
  const JUNK = /يتبع في صفحه|^\s*-\s*\d+\s*-|ملحق|تتمه/;
  const hebrewOnly = s => /[֐-׿]/.test(s) && !/[؀-ۿ]/.test(s);

  function split(pages) {
    const lines = [];
    // a line is its text, or { s, y } from rowsOf (y: how far down the page it sits, 0 at the top, 1 at the bottom)
    pages.forEach((ls, p) => ls.forEach(row => {
      const raw = typeof row === 'string' ? row : row.s, s = N(raw);
      if (!s.trim() || hebrewOnly(s)) return;
      lines.push({ p, s, y: row.y, raw: raw.normalize('NFKC').replace(/\s+/g, ' ').trim() });
    }));
    // candidates: lines that start with a number and a dot (the ministry's exams), or a number and a bracket
    // («1 ) حلوا…», the institute's own exams); the longest run 1, 2, 3… of either kind wins
    const runOf = marks => {
      const cand = [];
      lines.forEach((l, i) => { for (const re of marks) { const m = l.s.match(re); if (m) { cand.push({ i, n: +m[1] }); break; } } });
      // a later run wins a tie: the cover's instructions come first
      let best = [];
      cand.forEach((c, k) => {
        if (c.n !== 1) return;
        const run = [c];
        for (let j = k + 1; j < cand.length; j++) if (cand[j].n === run.length + 1) run.push(cand[j]);
        if (run.length >= best.length) best = run;
      });
      return best;
    };
    const dot = runOf(MARK), par = runOf([PAREN]);
    const best = par.length > dot.length || (par.length && par.length === dot.length && par[0].i > dot[0].i) ? par : dot;
    if (best.length < 1) return { lines, qs: [] };
    // chapters: «الفصل …:» lines
    const chap = [];
    lines.forEach((l, i) => { const m = l.s.match(/الفصل [^:–\-]{0,20}[:–\-]\s*(.+)$/); if (m && !/מ|פרק/.test(l.s)) chap.push({ i, t: m[1] + ' ' + ((lines[i + 1] && lines[i + 1].s.length < 40) ? lines[i + 1].s : ''), shown: l.raw.replace(/^.*?الفصل\s*\S+\s*[:–\-]\s*/, '') }); });
    const qs = best.map((c, k) => {
      const end = k + 1 < best.length ? best[k + 1].i : lines.length;
      const body = lines.slice(c.i, end).filter(l => !JUNK.test(l.s));
      const ch = chap.filter(h => h.i < c.i).pop();
      const text = body.map(l => l.s).join(' ');
      return { n: c.n, page: lines[c.i].p + 1, y: lines[c.i].y, text, key: K(text), raw: body.map(l => l.raw).join(' '), chapter: ch ? ch.t.trim() : '', chapterShown: ch ? ch.shown : '' };
    });
    return { lines, qs };
  }

  /* ------------------------------------------------------------- scoring */
  const count = (hay, needle) => { let n = 0, i = 0; while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; } return n; };

  function score(q) {
    const text = ' ' + q.key + ' ', low = ' ' + q.text.toLowerCase() + ' ';
    const s = T.map(t => {
      let v = 0; const hits = [];
      for (const [w, n, shown] of t.w) {
        const c = count(/^[a-z'()∫%α-ω]+$/.test(w) ? low : text, w);
        if (c) { v += n * Math.min(c, 3); hits.push([spell(shown), c]); }
      }
      return { t, v, hits };
    });
    const bonus = {};
    const ck = K(q.chapter);
    for (const [re, ids, n] of CHAPTER) if (re.test(ck)) ids.forEach(id => { bonus[id] = (bonus[id] || 0) + n; });
    // inside a known chapter, topics from other chapters count for less
    const inChapter = Object.keys(bonus).some(id => bonus[id] >= 3);
    s.forEach(x => {
      if (x.v > 0 || bonus[x.t.id] >= 3) x.v += bonus[x.t.id] || 0;
      if (inChapter && !bonus[x.t.id] && x.t.id !== 'short' && x.v < 15) x.v *= 0.6;
    });
    s.sort((a, b) => b.v - a.v);
    return s;
  }

  // a function question's kind, from what its formula shows
  function funcKind(q) {
    const low = q.text.toLowerCase();
    if (/\bln\b/.test(low) || /لوغريتم|لوغرتم/.test(q.key)) return 'دالة لوغاريتمية';
    if (/\be\s*\^?\s*[\dx(-]|اسيه/.test(low) && /\be\b/.test(low)) return 'دالة أسّية';
    if (/\b(sin|cos|tan)\b/.test(low)) return 'دالة مثلثية';
    if (/√|جذر/.test(low)) return 'دالة جذرية';
    if (/تقارب/.test(low)) return 'دالة نسبية';
    return 'تقصّي دالة';
  }

  function classify(q, unitSections) {
    const s = score(q);
    let top = s[0], second = s.find(x => x !== top && x.t.sec !== top.t.sec) || { v: 0 };
    // short questions: named «أسئلة قصيرة», the sheet opens at the strongest other topic
    let title = top.t.t, sec = top.t.sec, base = top;
    if (top.t.id === 'short') { base = s.find(x => x.t.id !== 'short' && x.v > 0) || top; sec = base.t.sec; second = { v: 0 }; }
    if (top.t.id === 'func') title = funcKind(q);
    if ((top.t.id === 'geo' || top.t.id === 'trig') && /لهندسه|لمثلثت/.test(K(q.chapter))) {
      const proof = count(q.key, K('برهن')), express = count(q.key, K('بدلاله')) + count(q.text.toLowerCase(), 'sin') + count(q.text.toLowerCase(), 'cos');
      title = express > proof ? BY.trig.t : proof ? BY.geo.t : title;
    }
    if (top.v === 0) { title = 'غير معروف'; sec = null; }
    // the sheet may not have that section (4 vs 5 units): fall back like formulas.js does
    const ALIAS = { solids: 'shapes', shapes: 'solids', stats: 'normal', normal: 'stats', growth: 'logs' };
    if (sec && unitSections && !unitSections.includes(sec)) sec = unitSections.includes(ALIAS[sec]) ? ALIAS[sec] : null;
    const conf = top.v === 0 ? 'low' : (top.v >= 12 && top.v >= second.v * 1.3) || (top.v >= 8 && top.v >= second.v * 1.6) ? 'high' : (top.v >= 5 && top.v >= second.v * 1.1) ? 'mid' : 'low';
    return { title, sec, conf, score: +top.v.toFixed(1), hits: (base === top ? top : base).hits.sort((a, b) => b[1] - a[1]).slice(0, 5).map(h => h[0]), runnerUp: second.t ? second.t.t : '' };
  }

  // 4 or 5 units, from the cover
  function unitOf(pages) {
    const first = N((pages[0] || []).join(' ') + ' ' + (pages[1] || []).join(' '));
    const m = first.match(/\b0?35(\d{3})\b/) || first.match(/نموذج\s*(\d{3})\b/);
    if (m) {
      const f = m[1];
      if (['571', '572', '581', '582', '806', '807'].includes(f)) return { unit: 'five', form: f };
      if (['471', '472', '481', '482', '804', '805'].includes(f)) return { unit: 'four', form: f };
      return { unit: null, form: f };
    }
    if (/5 وحدات|خمس وحدات/.test(first)) return { unit: 'five', form: '' };
    if (/4 وحدات|اربع وحدات/.test(first)) return { unit: 'four', form: '' };
    return { unit: null, form: '' };
  }

  /* pdf.js text items of one page → lines, right to left, top to bottom */
  // a page's text items grouped into lines, top to bottom, each right to left. With the page's view box
  // ([x0, y0, x1, y1] from pdf.js) each line also says how far down the page its top is (0–1).
  function rowsOf(items, view) {
    const rows = [];
    for (const it of items) {
      if (!it.str || !it.str.trim()) continue;
      const y = it.transform[5], h = Math.abs(it.transform[3]) || 10;
      let r = rows.find(r => Math.abs(r.y - y) < Math.min(r.h, h) * 0.45);
      if (!r) rows.push(r = { y, h, top: y + h, items: [] });
      r.items.push(it);
      r.top = Math.max(r.top, y + h);
    }
    rows.sort((a, b) => b.y - a.y);
    return rows.map(r => ({
      s: r.items.sort((a, b) => (b.transform[4] + b.width) - (a.transform[4] + a.width)).map(i => i.str).join(' '),
      y: view ? Math.max(0, Math.min(1, (view[3] - r.top) / (view[3] - view[1]))) : undefined,
    }));
  }
  const linesOf = items => rowsOf(items).map(r => r.s);

  window.EOTopics = { N, K, split, classify, unitOf, linesOf, rowsOf, topics: T, BY };
})();
