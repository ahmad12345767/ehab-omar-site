/* Day and night.
   The switch sits in the header of every page and in the exam viewer's toolbar (key D there).
   A choice is remembered on this device; with none saved the site follows the device's own setting, live.
   The small script in <head> (tools/build_pages.py, THEME_BOOT) sets the theme before the first paint;
   this file wires the buttons and draws the change as a circle opening from the button. */
(() => {
  const d = document, html = d.documentElement, KEY = 'eo-theme';
  const sys = matchMedia('(prefers-color-scheme: dark)');
  const meta = d.querySelector('meta[name="theme-color"]');
  const saved = () => { try { const t = localStorage.getItem(KEY); return t === 'dark' || t === 'light' ? t : null; } catch (e) { return null; } };
  const store = t => { try { localStorage.setItem(KEY, t); } catch (e) {} };
  const now = () => (html.dataset.theme === 'dark' ? 'dark' : 'light');

  function apply(t, quiet) {
    html.dataset.theme = t;
    meta && meta.setAttribute('content', t === 'dark' ? '#000000' : '#fbfbfd');
    d.querySelectorAll('[data-theme-btn]').forEach(b => {
      const dark = t === 'dark', key = b.classList.contains('tool') ? ' (D)' : '';
      b.setAttribute('aria-pressed', String(dark));
      b.title = (dark ? 'الوضع النهاري' : 'الوضع الليلي') + key;
    });
    if (!quiet) d.dispatchEvent(new CustomEvent('eo:theme', { detail: t }));
  }

  /* the new theme opens as a circle from the button (the compass's circle, once more) */
  function toggle(from) {
    const next = now() === 'dark' ? 'light' : 'dark';
    store(next);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!d.startViewTransition || still) { apply(next); return; }
    const r = from && from.getBoundingClientRect();
    const x = r && r.width ? r.left + r.width / 2 : innerWidth / 2, y = r && r.width ? r.top + r.height / 2 : 0;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = d.startViewTransition(() => apply(next));
    vt.ready.then(() => html.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end.toFixed(0)}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.16, 1, .3, 1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => {});
  }

  apply(now(), true);
  d.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-theme-btn]');
    if (b) toggle(b);
  });

  /* the exam viewer: D switches, like its other keys */
  if (d.body.classList.contains('app')) {
    addEventListener('keydown', e => {
      if (e.code !== 'KeyD' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      e.preventDefault();
      toggle(d.querySelector('.vw-tools [data-theme-btn]'));
    });
  }

  /* no choice saved: follow the device as it changes (e.g. at sunset); another tab's choice follows here too */
  sys.addEventListener('change', e => { if (!saved()) apply(e.matches ? 'dark' : 'light'); });
  addEventListener('storage', e => { if (e.key === KEY) apply(saved() || (sys.matches ? 'dark' : 'light')); });
})();
