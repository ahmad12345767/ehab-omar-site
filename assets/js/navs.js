/* The trial top bars' switcher: a small button at the bottom of every page with a top bar.
   ‹ › moves between the five designs (and the original), remembered for the next page. */
(() => {
  const d = document, html = d.documentElement;
  if (!d.querySelector('.gnav')) return;
  const NAMES = ['الأصلي', 'كحلي', 'كبسولة', 'دفتر', 'برتقالي', 'طبقتان'];
  const box = d.createElement('div');
  box.className = 'navpick';
  box.setAttribute('aria-label', 'تجربة تصاميم الشريط العلوي');
  box.innerHTML = '<button type="button" data-d="-1" aria-label="التصميم السابق">‹</button><span></span><button type="button" data-d="1" aria-label="التصميم التالي">›</button>';
  const label = box.querySelector('span');
  const paint = () => {
    const n = +html.getAttribute('data-nav') || 0;
    label.innerHTML = n ? `<b>${n}/5</b>${NAMES[n]}` : `<b>—</b>${NAMES[0]}`;
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-d]');
    if (!b) return;
    const n = ((+html.getAttribute('data-nav') || 0) + +b.dataset.d + 6) % 6;
    html.setAttribute('data-nav', n);
    try { localStorage.setItem('eo-nav', n); } catch (err) {}
    paint();
    dispatchEvent(new Event('resize'));      // sticky bars below the nav follow its new height
  });
  d.body.appendChild(box);
  paint();
})();
