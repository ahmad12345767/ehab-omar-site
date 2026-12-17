/* Site audit, run in the browser on the local preview: loads every page in an iframe at a given width and
   reports tight multi-line text, overlapping text, sideways overflow, clipped text and script errors.
   Usage in the console of any page on the site:  await (await import('/tools/audit.js')).run([1440, 375]) */
const PAGES = ['index.html', 'exams.html', 'archive.html?s=bagrut', 'archive.html?s=grade10', 'archive.html?s=grade9', 'archive.html?s=arabic',
  'exam.html?s=bagrut&g=0&i=0&tab=sol', 'exam.html?s=grade9&g=0&i=0', 'exam.html?s=arabic&g=1&i=0', 'exam.html?s=bagrut&g=2&i=3',
  'courses.html', 'about.html', 'materials.html', 'contact.html'];

const textEls = d => [...d.body.querySelectorAll('*')].filter(el => {
  if (['SCRIPT', 'STYLE', 'SVG', 'svg', 'PATH', 'IFRAME', 'CANVAS', 'NOSCRIPT'].includes(el.tagName)) return false;
  return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
});
const visible = (el, w) => {
  if (el.closest('.mnav, .hero, [hidden], .vw-toast, .hub-results')) return false;
  for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
    const cs = w.getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < .05) return false;
  }
  const r = el.getBoundingClientRect();
  if (r.width <= 2 || r.height <= 2) return false;
  // text cut away by a folded parent (an FAQ answer at height 0, the closed formula panel at width 0) is not on screen
  for (let e = el.parentElement; e && e !== el.ownerDocument.body; e = e.parentElement) {
    const cs = w.getComputedStyle(e);
    if (cs.overflow !== 'visible') {
      const p = e.getBoundingClientRect();
      if (Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top) < 2 || Math.min(r.right, p.right) - Math.max(r.left, p.left) < 2) return false;
    }
  }
  return true;
};

function audit(d, w, page, width) {
  const out = [];
  const vw = d.documentElement.clientWidth;
  if (d.documentElement.scrollWidth > vw + 1) out.push(`sideways overflow: page is ${d.documentElement.scrollWidth}px wide in ${vw}px`);
  const els = textEls(d).filter(el => visible(el, w));
  for (const el of els) {
    const cs = w.getComputedStyle(el), fs = parseFloat(cs.fontSize);
    const lh = cs.lineHeight === 'normal' ? fs * 1.2 : parseFloat(cs.lineHeight);
    const r = el.getBoundingClientRect();
    const name = (el.className && el.className.baseVal === undefined ? '.' + String(el.className).split(' ')[0] : '') || el.tagName.toLowerCase();
    const label = `${name} "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 28)}"`;
    if (fs >= 18 && lh / fs < 1.22 && r.height > lh * 1.6 && /[؀-ۿ]/.test(el.textContent)) out.push(`tight lines ${(lh / fs).toFixed(2)} at ${Math.round(fs)}px: ${label}`);
    if ((r.right > vw + 2 || r.left < -2) && !el.closest('.rail, .ecards, .vw-qchips, .fs__topics, .ztab__wrap, .ring, .tile__glyph, .ftr__word'))
      out.push(`sticks out of the screen (${Math.round(r.left)}..${Math.round(r.right)}): ${label}`);
    if (['hidden', 'clip'].includes(cs.overflowY) && el.scrollHeight > el.clientHeight + 3 && cs.textOverflow !== 'ellipsis' && !el.closest('.ring__line'))
      out.push(`text clipped vertically: ${label}`);
  }
  // overlapping text: leaf text boxes from different branches whose boxes intersect
  const boxes = els.map(el => ({ el, r: el.getBoundingClientRect() }));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
    const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 4 && y > 4 && x * y > 60) {
      const sticky = el => w.getComputedStyle(el.closest('.filters, .gnav, .rgroup__h') || el).position;
      if (sticky(a.el) === 'sticky' || sticky(b.el) === 'sticky') continue;   // content scrolling under a pinned bar
      out.push(`overlap: "${a.el.textContent.trim().slice(0, 20)}" × "${b.el.textContent.trim().slice(0, 20)}"`);
    }
  }
  return [...new Set(out)].map(m => `[${width}] ${page}: ${m}`);
}

export async function run(widths = [1440, 375]) {
  const all = [];
  for (const width of widths) for (const page of PAGES) {
    const f = document.createElement('iframe');
    f.style.cssText = `position:fixed;left:-6000px;top:0;width:${width}px;height:900px;border:0`;
    document.body.appendChild(f);
    const errs = [];
    f.src = '/' + page;
    await new Promise(r => { f.onload = r; setTimeout(r, 8000); });
    try { f.contentWindow.addEventListener('error', e => errs.push(e.message)); } catch (e) {}
    await new Promise(r => setTimeout(r, 2200));
    try {
      const w = f.contentWindow, d = f.contentDocument;
      d.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('is-in'));   // show everything that fades in on scroll
      await new Promise(r => setTimeout(r, 1200));
      all.push(...audit(d, w, page, width));
      errs.forEach(e => all.push(`[${width}] ${page}: script error ${e}`));
    } catch (e) { all.push(`[${width}] ${page}: could not audit (${e.message})`); }
    f.remove();
  }
  return all;
}

/* every internal link on every page must answer 200 */
export async function links() {
  const bad = new Set(), seen = new Set();
  for (const page of PAGES) {
    const html = await fetch('/' + page).then(r => r.text());
    const d = new DOMParser().parseFromString(html, 'text/html');
    for (const a of d.querySelectorAll('a[href], img[src], link[href], script[src]')) {
      const u = a.getAttribute('href') || a.getAttribute('src');
      if (!u || /^(https?:|mailto:|tel:|#|data:)/.test(u)) continue;
      const path = '/' + u.split('#')[0].split('?')[0];
      if (seen.has(path)) continue;
      seen.add(path);
      const r = await fetch(path, { method: 'HEAD' });
      if (!r.ok) bad.add(`${page} → ${u} (${r.status})`);
    }
  }
  return [...bad];
}

/* audit the page that is open now (no iframes, no timers): reveals everything first, transitions off */
export function here() {
  const st = document.createElement('style');
  st.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(st);
  document.querySelectorAll('[data-reveal]').forEach(e => e.classList.add('is-in'));
  const res = audit(document, window, location.pathname.slice(1) + location.search, innerWidth);
  st.remove();
  return res;
}
