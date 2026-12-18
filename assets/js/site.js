/* Shared behaviour: smooth scroll, menu, reveals, counters, FAQ, card rails. */
(() => {
  const d = document, W = window, html = d.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) html.classList.add('reduced');
  const G = W.gsap, ST = W.ScrollTrigger;
  if (G && ST) G.registerPlugin(ST);

  /* smooth scrolling (gentle, like the inspirations) */
  let lenis = null;
  if (W.Lenis && !reduced && !d.body.classList.contains('app')) {
    lenis = new Lenis({ duration: 1.1, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    if (G && ST) { lenis.on('scroll', ST.update); G.ticker.add(t => lenis.raf(t * 1000)); G.ticker.lagSmoothing(0); }
    else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }
  W.EO = W.EO || {};
  W.EOScroll = {
    lenis,
    to(t, o = {}) { lenis ? lenis.scrollTo(t, { offset: -((d.querySelector('.gnav') || {}).offsetHeight || 52) - 8, duration: 1.2, ...o }) : (typeof t === 'number' ? scrollTo({ top: t, behavior: 'smooth' }) : d.querySelector(t)?.scrollIntoView({ behavior: 'smooth' })); }
  };
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const t = d.querySelector(a.getAttribute('href'));
    if (t) { e.preventDefault(); W.EOScroll.to(t); }
  });

  /* mobile menu */
  const menuBtn = d.querySelector('[data-menu]');
  menuBtn && menuBtn.addEventListener('click', () => {
    const open = !html.classList.contains('is-menu');
    html.classList.toggle('is-menu', open);
    open ? lenis && lenis.stop() : lenis && lenis.start();
  });
  d.querySelectorAll('.mnav a').forEach(a => a.addEventListener('click', () => { html.classList.remove('is-menu'); lenis && lenis.start(); }));

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    setTimeout(() => el.classList.add('is-in'), +(el.dataset.delay || 0) * 1000);
    io.unobserve(el);
  }), { rootMargin: '0px 0px -8% 0px' });
  d.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

  /* counters */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1600;
    cio.unobserve(el);
    if (reduced) { el.textContent = to.toLocaleString('en-US'); return; }
    const step = now => {
      const p = Math.min(1, (now - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 4)));
      el.textContent = v.toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  d.querySelectorAll('[data-count]').forEach(el => cio.observe(el));

  /* FAQ */
  d.querySelectorAll('.faq__item').forEach(item => {
    const q = item.querySelector('.faq__q'), a = item.querySelector('.faq__a');
    q.setAttribute('aria-expanded', 'false');
    q.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      item.parentElement.querySelectorAll('.faq__item.is-open').forEach(o => { if (o !== item) { o.classList.remove('is-open'); o.querySelector('.faq__a').style.height = '0px'; o.querySelector('.faq__q').setAttribute('aria-expanded', 'false'); } });
      item.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
      a.style.height = open ? a.scrollHeight + 'px' : '0px';
      setTimeout(() => ST && ST.refresh(), 500);
    });
  });

  /* card rails: arrow buttons (RTL: "next" scrolls toward the left) */
  d.querySelectorAll('[data-rail]').forEach(rail => {
    const ctrl = rail.parentElement.querySelector('.rail-ctrl');
    if (!ctrl) return;
    const [prev, next] = ctrl.querySelectorAll('button');
    const step = () => (rail.firstElementChild ? rail.firstElementChild.getBoundingClientRect().width + 20 : 300);
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth, x = Math.abs(rail.scrollLeft);
      prev.disabled = x < 4; next.disabled = x > max - 4;
    };
    prev.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
    next.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
    rail.addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    setTimeout(sync, 300);
  });

  if (ST) { d.fonts && d.fonts.ready.then(() => ST.refresh()); addEventListener('load', () => ST.refresh()); }
})();
