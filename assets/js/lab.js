/* The formula-sheet lab (lab.html): upload an exam PDF, read its text with pdf.js, split it into
   questions and name each one (assets/js/topics.js), then show which section of the official
   formula sheet would open for it. Everything runs in the browser; the file never leaves it. */
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
const libP = import(PDFJS).then(m => { m.GlobalWorkerOptions.workerSrc = WORKER; return m; });

const d = document, $ = s => d.querySelector(s);
const E = window.EOTopics, S = window.EOSheets;
const el = { drop: $('[data-drop]'), file: $('[data-file]'), status: $('[data-status]'), res: $('[data-res]'), name: $('[data-name]'),
  stats: $('[data-stats]'), qs: $('[data-qs]'), sheet: $('[data-sheet]'), page: $('[data-page]'), score: $('[data-score]') };
const CONF = { high: 'واثق', mid: 'متوسّط', low: 'غير متأكّد' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ms = v => `<bdi dir="ltr">${v < 10 ? v.toFixed(1) : Math.round(v)} ms</bdi>`;

let doc = null, found = null, unit = 'five', marks = {}, sel = 0, timing = {};

/* ------------------------------------------------------------- input */
el.file.addEventListener('change', () => el.file.files[0] && run(el.file.files[0]));
['dragenter', 'dragover'].forEach(t => el.drop.addEventListener(t, e => { e.preventDefault(); el.drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach(t => el.drop.addEventListener(t, e => { e.preventDefault(); el.drop.classList.remove('is-over'); }));
el.drop.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) run(f); });
d.querySelectorAll('[data-unit]').forEach(b => b.addEventListener('click', () => { unit = b.dataset.unit; classifyAll(); render(); }));

function status(msg, kind = '') {
  el.status.hidden = !msg;
  el.status.className = 'lab-status' + (kind ? ' lab-status--' + kind : '');
  el.status.innerHTML = msg || '';
}

/* -------------------------------------------------------------- read */
async function run(file) {
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return status('هذا ليس ملف PDF.', 'err');
  el.res.hidden = true;
  status('<span class="lab-spin"></span> يقرأ الملف…');
  const lib = await libP.catch(() => null);
  if (!lib) return status('تعذّر تحميل قارئ PDF. تأكّد من الاتصال بالإنترنت وحاول مجدداً.', 'err');

  const t0 = performance.now();
  try { doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), verbosity: 0 }).promise; }
  catch (e) { return status('تعذّر فتح هذا الملف. ربّما هو تالف أو محميّ بكلمة سر.', 'err'); }
  const pages = [];
  for (let p = 1; p <= doc.numPages; p++) pages.push(E.linesOf((await (await doc.getPage(p)).getTextContent()).items));
  const t1 = performance.now();

  const u = E.unitOf(pages);
  unit = u.unit || 'five';
  found = E.split(pages);
  found.form = u.form; found.unitAuto = !!u.unit;
  found.empty = pages.filter(ls => ls.join('').replace(/www\.ehabomar\.co\.il|\s/g, '').length < 60).length;
  found.chars = pages.reduce((n, ls) => n + ls.join('').length, 0);
  const t2 = performance.now();
  classifyAll();
  const t3 = performance.now();
  timing = { read: t1 - t0, split: t2 - t1, sort: t3 - t2, total: t3 - t0 };
  marks = {}; sel = 0;
  el.name.textContent = file.name.replace(/\.pdf$/i, '');

  if (found.chars < 200) { status('لا يوجد نصّ في هذا الملف: صفحاته صور (ممسوحة ضوئياً)، فلا يمكن قراءة أسئلته. جرّب نموذج الوزارة الأصلي.', 'err'); return; }
  if (!found.qs.length) { status('قُرئ النص، لكن لم نجد أرقام أسئلة (مثل «.1» أو «1 .»). هل هذا نموذج امتحان؟', 'err'); return; }
  status(found.empty ? `انتبه: ${found.empty} من ${doc.numPages} صفحات بلا نصّ (صور)، فأسئلتها لا تُقرأ.` : '', found.empty ? 'warn' : '');
  render();
}

function classifyAll() {
  if (!found) return;
  const secs = S[unit].sections.map(s => s.id);
  found.qs.forEach(q => { q.r = E.classify(q, secs); });
}

/* ------------------------------------------------------------ render */
function render() {
  el.res.hidden = false;
  d.querySelectorAll('[data-unit]').forEach(b => b.classList.toggle('is-on', b.dataset.unit === unit));
  const n = found.qs.length;
  el.stats.innerHTML = [
    `<b>${n}</b> ${n === 1 ? 'سؤال' : n === 2 ? 'سؤالان' : n <= 10 ? 'أسئلة' : 'سؤالاً'}`,
    `<b>${doc.numPages}</b> صفحات`,
    found.form ? `نموذج <b>${found.form}</b>` : '',
    `قراءة النص <b>${ms(timing.read)}</b>`,
    `تحديد المواضيع <b>${ms(timing.split + timing.sort)}</b>`,
    `المجموع <b>${(timing.total / 1000).toFixed(2)}</b> ثانية`,
  ].filter(Boolean).map(s => `<span>${s}</span>`).join('');

  const chip = id => { const s = id && S[unit].sections.find(x => x.id === id); return s ? s.chip : 'من أوّل الورقة'; };
  el.qs.innerHTML = found.qs.map((q, i) => {
    const r = q.r, snip = q.raw.replace(/^\s*[.\d١-٩]+\s*\.?\s*/, '').slice(0, 170);
    return `<li class="lab-q${i === sel ? ' is-sel' : ''}${marks[i] === 1 ? ' is-ok' : marks[i] === 0 ? ' is-bad' : ''}" data-i="${i}" tabindex="0">
      <span class="lab-q__n">${q.n}</span>
      <div class="lab-q__b">
        <h3>${esc(r.title)}</h3>
        <div class="lab-q__meta">
          <span class="lab-chip">القوانين: ${esc(chip(r.sec))}</span>
          <span class="lab-conf lab-conf--${r.conf}">${CONF[r.conf]}</span>
          <span class="lab-q__p">صفحة ${q.page}</span>
        </div>
        ${r.hits.length ? `<p class="lab-q__why">لأنّ فيه: ${r.hits.map(esc).join(' · ')}${q.chapterShown ? ` <span>· الفصل: ${esc(q.chapterShown.slice(0, 56))}</span>` : ''}</p>` : '<p class="lab-q__why">لا نصّ كافٍ لهذا السؤال (ربّما هو صورة).</p>'}
        <p class="lab-q__txt">${esc(snip)}${q.raw.length > 170 ? '…' : ''}</p>
      </div>
      <div class="lab-q__ok" role="group" aria-label="هل التسمية صحيحة؟">
        <button type="button" data-ok="1" aria-pressed="${marks[i] === 1}" title="صحيح">✓</button>
        <button type="button" data-ok="0" aria-pressed="${marks[i] === 0}" title="خطأ">✗</button>
      </div>
    </li>`;
  }).join('');
  score();
  show(sel);
}

function score() {
  const v = Object.values(marks), ok = v.filter(x => x === 1).length;
  el.score.innerHTML = v.length
    ? `علّمتَ <b>${v.length}</b> من ${found.qs.length} · صحيح <b class="ok">${ok}</b> · خطأ <b class="bad">${v.length - ok}</b>`
    : 'علّم كل تسمية بـ ✓ أو ✗ لتعرف دقّتها في هذا الامتحان.';
}

el.qs.addEventListener('click', e => {
  const li = e.target.closest('.lab-q'); if (!li) return;
  const i = +li.dataset.i, ok = e.target.closest('[data-ok]');
  if (ok) {
    const v = +ok.dataset.ok;
    marks[i] = marks[i] === v ? undefined : v;
    if (marks[i] === undefined) delete marks[i];
    li.classList.toggle('is-ok', marks[i] === 1); li.classList.toggle('is-bad', marks[i] === 0);
    li.querySelectorAll('[data-ok]').forEach(b => b.setAttribute('aria-pressed', String(marks[i] === +b.dataset.ok)));
    score();
    return;
  }
  sel = i;
  el.qs.querySelectorAll('.lab-q').forEach(x => x.classList.toggle('is-sel', +x.dataset.i === i));
  show(i);
  if (matchMedia('(max-width: 900px)').matches) el.sheet.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
el.qs.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.lab-q')) e.target.click(); });

/* the sheet section and the page, for the chosen question */
let pageJob = 0;
async function show(i) {
  const q = found.qs[i]; if (!q) return;
  const sec = q.r.sec && S[unit].sections.find(s => s.id === q.r.sec);
  el.sheet.innerHTML = sec ? sec.html : '<p class="lab-none">لا قسم محدّد لهذا السؤال: تفتح الورقة من أوّلها.</p>';
  const node = el.sheet.querySelector('.fs-sec'); if (node) node.classList.add('is-now');
  const job = ++pageJob;
  const page = await doc.getPage(q.page);
  if (job !== pageJob) return;
  const w = el.page.clientWidth || 360, v1 = page.getViewport({ scale: 1 }), scale = w / v1.width, dpr = Math.min(devicePixelRatio || 1, 2);
  const vp = page.getViewport({ scale: scale * dpr });
  const c = d.createElement('canvas'); c.width = vp.width; c.height = vp.height; c.style.width = '100%';
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  if (job === pageJob) el.page.replaceChildren(c);
}
