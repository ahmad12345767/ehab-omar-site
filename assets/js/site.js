/* Shared behaviour: smooth scroll, header, menu, cursor, reveals, counters, accordion. */
(() => {
  const d = document, html = d.documentElement, W = window;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  html.classList.remove('no-js');
  if (reduced) html.classList.add('reduced');
  const G = W.gsap, ST = W.ScrollTrigger;
  if (G && ST) G.registerPlugin(ST);

  /* ---------------------------------------------------- smooth scrolling */
  let lenis = null;
  if (W.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true, wheelMultiplier: .95 });
    if (G && ST) {
      lenis.on('scroll', ST.update);
      G.ticker.add(t => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  W.EOScroll = {
    to(target, opts = {}) { lenis ? lenis.scrollTo(target, { offset: -90, duration: 1.4, ...opts }) : (typeof target === 'number' ? scrollTo({ top: target, behavior: 'smooth' }) : d.querySelector(target)?.scrollIntoView({ behavior: 'smooth' })); },
    stop() { lenis && lenis.stop(); }, start() { lenis && lenis.start(); }, lenis
  };
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const t = d.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    W.EOScroll.to(t);
  });

  /* ---------------------------------------------------------- header */
  const hdr = d.querySelector('.hdr');
  const topbar = d.querySelector('.topbar');
  let lastY = 0, ticking = false;
  function headerTick() {
    ticking = false;
    if (!hdr) return;
    const y = W.scrollY;
    const tb = topbar ? topbar.offsetHeight : 0;
    hdr.classList.toggle('is-offset', y < tb);
    const menuOpen = d.querySelector('.menu.is-open');
    if (!menuOpen) hdr.classList.toggle('is-hidden', y > 240 && y > lastY + 2 && !hdr.matches(':hover'));
    if (y < lastY - 2 || y < 240) hdr.classList.remove('is-hidden');
    lastY = y;
    // which section sits under the header?
    const probeY = (hdr.classList.contains('is-offset') ? tb : 0) + 40;
    const els = d.elementsFromPoint(innerWidth * 0.12, probeY);
    for (const el of els) {
      if (hdr.contains(el) || el.closest('.cursor,.grain,.peek')) continue;
      const sec = el.closest('[data-theme]');
      if (sec) { hdr.dataset.on = sec.dataset.theme; break; }
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(headerTick); } }, { passive: true });
  addEventListener('load', headerTick);
  headerTick();

  /* ------------------------------------------------------------ menu */
  const menu = d.querySelector('.menu');
  const setMenu = open => {
    if (!menu) return;
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    open ? W.EOScroll.stop() : W.EOScroll.start();
    if (open && G) G.fromTo(menu.querySelectorAll('.menu__links a'), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .05, delay: .25 });
  };
  d.querySelectorAll('[data-menu-open]').forEach(b => b.addEventListener('click', () => setMenu(true)));
  d.querySelectorAll('[data-menu-close]').forEach(b => b.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ---------------------------------------------------------- cursor */
  const cur = d.querySelector('.cursor');
  if (cur && fine && !reduced) {
    const dot = cur.querySelector('.cursor__dot'), ring = cur.querySelector('.cursor__ring'), lab = cur.querySelector('.cursor__label');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; }, { passive: true });
    (function loop() {
      rx += (mx - rx) * .18; ry += (my - ry) * .18;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      lab.style.left = rx + 'px'; lab.style.top = ry + 'px';
      requestAnimationFrame(loop);
    })();
    d.addEventListener('mouseover', e => {
      const t = e.target.closest('a,button,[data-cursor],input,select,label');
      const label = e.target.closest('[data-cursor]')?.dataset.cursor || '';
      cur.classList.toggle('is-link', !!t && !label);
      cur.classList.toggle('has-label', !!label);
      lab.textContent = label;
    });
  } else if (cur) cur.remove();

  /* ------------------------------------------------- magnetic buttons */
  if (fine && !reduced) d.querySelectorAll('[data-magnetic]').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .28}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });

  /* ------------------------------------------------------ split words */
  function splitWords(el) {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(d.createTextNode(part)); return; }
            const o = d.createElement('span'); o.className = 'split-word';
            const i = d.createElement('span'); i.textContent = part;
            o.appendChild(i); frag.appendChild(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && !n.classList.contains('split-word')) walk(n);
      });
    };
    walk(el);
    return el.querySelectorAll('.split-word > span');
  }
  W.EOSplit = splitWords;

  if (G && ST && !reduced) {
    d.querySelectorAll('[data-split]').forEach(el => {
      const words = splitWords(el);
      const now = el.hasAttribute('data-split-now');
      G.set(words, { yPercent: 112 });
      G.to(words, {
        yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: .045, delay: +(el.dataset.delay || 0),
        scrollTrigger: now ? null : { trigger: el, start: 'top 88%', once: true }
      });
    });
    d.querySelectorAll('[data-reveal]').forEach(el => {
      G.to(el, {
        opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', delay: +(el.dataset.delay || 0),
        scrollTrigger: el.hasAttribute('data-reveal-now') ? null : { trigger: el, start: 'top 90%', once: true }
      });
    });
    d.querySelectorAll('[data-parallax]').forEach(el => {
      G.fromTo(el, { yPercent: -(+el.dataset.parallax || 10) }, { yPercent: +el.dataset.parallax || 10, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  } else {
    d.querySelectorAll('[data-reveal]').forEach(el => { el.style.opacity = 1; el.style.transform = 'none'; });
  }

  /* ---------------------------------------------- scrubbed word light */
  d.querySelectorAll('[data-scrub-words]').forEach(el => {
    const words = [];
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = d.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) return frag.appendChild(d.createTextNode(p));
          const s = d.createElement('span'); s.className = 'w' + (node.classList && node.classList.contains('ember') ? ' ember' : ''); s.textContent = p;
          words.push(s); frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(el);
    if (!ST || reduced) { words.forEach(w => w.classList.add('is-lit')); return; }
    ST.create({
      trigger: el, start: 'top 78%', end: 'bottom 52%', scrub: true,
      onUpdate: self => { const n = Math.round(self.progress * words.length); words.forEach((w, i) => w.classList.toggle('is-lit', i < n)); }
    });
  });

  /* --------------------------------------------------------- counters */
  const fmt = (v, el) => el.dataset.format === 'k' ? Math.round(v).toLocaleString('en-US') : String(Math.round(v)).padStart(+(el.dataset.pad || 0), '0');
  d.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count;
    if (!G || !ST || reduced) { el.textContent = fmt(to, el); return; }
    const o = { v: 0 };
    el.textContent = fmt(0, el);
    G.to(o, { v: to, duration: 2.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true }, onUpdate: () => { el.textContent = fmt(o.v, el); } });
  });

  /* -------------------------------------------------------- accordion */
  d.querySelectorAll('.acc__item').forEach(item => {
    const q = item.querySelector('.acc__q'), a = item.querySelector('.acc__a');
    q.setAttribute('aria-expanded', 'false');
    q.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      item.parentElement.querySelectorAll('.acc__item.is-open').forEach(o => {
        if (o !== item) { o.classList.remove('is-open'); o.querySelector('.acc__a').style.height = '0px'; o.querySelector('.acc__q').setAttribute('aria-expanded', 'false'); }
      });
      item.classList.toggle('is-open', open);
      q.setAttribute('aria-expanded', String(open));
      a.style.height = open ? a.scrollHeight + 'px' : '0px';
      setTimeout(() => ST && ST.refresh(), 650);
    });
  });

  /* ----------------------------------------------- hover peek images */
  const peekEls = d.querySelectorAll('[data-peek]');
  if (peekEls.length && fine) {
    const peek = d.createElement('div'); peek.className = 'peek'; peek.innerHTML = '<img alt="">';
    d.body.appendChild(peek);
    const img = peek.querySelector('img');
    let px = 0, py = 0, tx = 0, ty = 0;
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function loop() { px += (tx - px) * .14; py += (ty - py) * .14; peek.style.left = px + 'px'; peek.style.top = py + 'px'; requestAnimationFrame(loop); })();
    peekEls.forEach(el => {
      el.addEventListener('mouseenter', () => { img.src = el.dataset.peek; peek.classList.add('is-on'); });
      el.addEventListener('mouseleave', () => peek.classList.remove('is-on'));
    });
  }

  /* refresh triggers once fonts and images settle */
  if (ST) {
    d.fonts && d.fonts.ready.then(() => ST.refresh());
    addEventListener('load', () => ST.refresh());
  }
})();
