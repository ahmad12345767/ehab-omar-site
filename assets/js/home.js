/* Home: the compass hero (scroll story), the 2026 rail, the viewer device and the closing circle. */
(() => {
  const d = document, W = window, G = W.gsap, ST = W.ScrollTrigger;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ss = t => t * t * (3 - 2 * t);
  const eo = t => 1 - Math.pow(1 - t, 3);

  /* =================================================================== HERO */
  const hero = d.querySelector('#hero');
  if (hero) {
    const $ = s => hero.querySelector(s);
    const stage = $('.hero__stage'), paper = $('[data-paper]'), copy = $('[data-copy]'), hint = $('[data-hint]');
    const says = [...hero.querySelectorAll('[data-say]')];
    const bigOut = $('[data-big]'), bigIn = $('[data-big-in]');
    const lineSvg = $('[data-line]'), lineC = $('[data-line-c]'), ink = $('[data-ink]');
    const ring = $('[data-ring]');
    const arcs = [...hero.querySelectorAll('[data-arc]')], dots = [...hero.querySelectorAll('[data-dot]')], labs = [...hero.querySelectorAll('[data-lab]')];
    const ringCopy = $('[data-ring-copy]'), ringLines = [...hero.querySelectorAll('.ring__line > span')], ringGo = $('[data-ring-go]');

    /* the maths drawings: every stroke draws itself, one figure after another */
    let k = 0;
    hero.querySelectorAll('.hero__math [data-m]').forEach((g, gi) => {
      const parts = g.matches('text') ? [g] : [...g.querySelectorAll('path, circle, text')];
      parts.forEach(el => {
        if (el.tagName !== 'text' && !el.classList.contains('pt') && !el.classList.contains('sh')) el.setAttribute('pathLength', '1');
        el.style.animationDelay = (0.35 + gi * 0.22 + (k++ % 6) * 0.06) + 's';
      });
    });

    /* geometry: the circle sits in the middle of the stage */
    let vw = 0, vh = 0, cx = 0, cy = 0, r = 0, portrait = false;
    function layout() {
      vw = stage.clientWidth; vh = stage.clientHeight;
      portrait = vh / vw > 1.15;
      r = Math.min(0.30 * vh, 0.42 * vw);
      cx = vw / 2; cy = vh / 2;
      lineSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
      paper.style.transformOrigin = `${cx}px ${cy}px`;
      bigOut.style.transformOrigin = bigIn.style.transformOrigin = `${cx}px ${cy}px`;
      placeLabels();
    }

    /* the pencil's angle at any point of the scroll: the same path the 3D compass follows (hero3d.js) */
    const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    const thetaAt = p => { const f = 1 + 119 * seg(p, 0, .5); return f > 104 ? 360 : 360 * eio((f - 58) / 46); };

    /* ring labels sit just outside the ring: top, right, bottom, left (phones turn the side labels upright) */
    const MIDS = [-90, 0, 90, 180], RR = 372, GAP = 22, HALF = 45 - GAP / 2;
    const pt = (a, rad) => [500 + rad * Math.cos(a * Math.PI / 180), 500 + rad * Math.sin(a * Math.PI / 180)];
    const arcD = (a0, a1, rad) => {
      if (a1 - a0 < .3) return '';
      const [x0, y0] = pt(a0, rad), [x1, y1] = pt(a1, rad);
      return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${rad.toFixed(1)} ${rad.toFixed(1)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    };
    function placeLabels() {
      const narrow = vw < 735;
      const spec = narrow
        ? [[-90, 'translate(-50%,-100%)', 40], [0, 'translate(-50%,-50%) rotate(90deg)', 70], [90, 'translate(-50%,0)', 40], [180, 'translate(-50%,-50%) rotate(-90deg)', 70]]
        : [[-90, 'translate(-50%,-100%)', 30], [0, 'translate(0,-50%)', 34], [90, 'translate(-50%,0)', 30], [180, 'translate(-100%,-50%)', 34]];
      labs.forEach((l, i) => {
        const [a, tr, off] = spec[i];
        const [x, y] = pt(a, RR + off);
        l.style.left = x / 10 + '%'; l.style.top = y / 10 + '%'; l.style.transform = tr;
      });
    }

    /* drawing */
    let progress = 0, raf = 0;
    const requestRender = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(progress); }); };
    const vis = (el, o) => { el.style.opacity = o.toFixed(3); el.style.visibility = o > .001 ? 'visible' : 'hidden'; };

    function render(p) {
      navDark();

      /* 2 · words around it */
      vis(copy, 1 - seg(p, .015, .07));
      copy.style.translate = `0 ${(-40 * seg(p, .015, .07)).toFixed(1)}px`;
      vis(hint, 1 - seg(p, 0, .025));
      const s1 = seg(p, .085, .11) * (1 - seg(p, .17, .19));
      const s2 = seg(p, .235, .26) * (1 - seg(p, .41, .44));
      vis(says[0], s1); says[0].style.translate = `0 ${(24 * (1 - seg(p, .085, .11))).toFixed(1)}px`;
      vis(says[1], s2); says[1].style.translate = `0 ${(24 * (1 - seg(p, .235, .26))).toFixed(1)}px`;

      /* 3 · the pencil line follows the compass exactly */
      const drawT = clamp(thetaAt(p) / 360);

      /* 4 · ink fills the circle, then the camera dives through it */
      const fill = ss(seg(p, .47, .545));
      const dive = ss(seg(p, .58, .72));
      const Z = 1 + dive * 6;
      const rz = r * Z, L = 2 * Math.PI * rz;
      lineC.setAttribute('cx', cx.toFixed(1)); lineC.setAttribute('cy', cy.toFixed(1)); lineC.setAttribute('r', Math.max(rz, .1).toFixed(1));
      lineC.style.strokeDasharray = `${L.toFixed(1)} ${L.toFixed(1)}`;
      lineC.style.strokeDashoffset = (L * (1 - drawT)).toFixed(1);
      lineC.style.opacity = drawT > 0 ? (1 - seg(p, .66, .72)).toFixed(3) : 0;
      // drawn anticlockwise from 3 o'clock, like the pencil: mirror the circle vertically about its centre
      lineC.setAttribute('transform', `translate(0 ${(2 * cy).toFixed(1)}) scale(1 -1)`);
      const inkR = dive > 0 ? rz : Math.max(0, (r - 1.4) * fill);
      ink.style.clipPath = `circle(${inkR.toFixed(1)}px at ${cx.toFixed(1)}px ${cy.toFixed(1)}px)`;
      paper.style.transform = dive > 0 ? `scale(${Z.toFixed(4)})` : '';
      paper.style.opacity = (1 - dive * .6).toFixed(3);

      /* 5 · "445" sits across the edge: dark outside, white inside */
      const big = seg(p, .49, .545) * (1 - seg(p, .64, .7));
      vis(bigOut, big); vis(bigIn, big);
      const bs = (0.94 + 0.06 * seg(p, .49, .56)) * (1 + dive * 1.4);
      bigOut.style.transform = bigIn.style.transform = `scale(${bs.toFixed(4)})`;

      /* 6 · inside: the archive as a ring (four arcs arrive as a convoy, labels rise, the sentence comes forward) */
      const rp = seg(p, .69, .72);
      vis(ring, rp);
      if (rp > 0) {
        const u = seg(p, .71, .86), e = eo(u);
        const rot = 300 * (1 - e), rad = RR * (.92 + .08 * e + .02 * Math.sin(Math.PI * e));
        arcs.forEach((a, i) => {
          const a0 = MIDS[i] - HALF - rot - i * 14 * (1 - e);
          a.setAttribute('d', u > 0 ? arcD(a0, a0 + 2 * HALF * e, rad) : '');
        });
        labs.forEach((l, i) => {
          const Lb = ss(seg(p, .76 + i * .025, .82 + i * .025));
          l.firstElementChild.style.transform = `translateY(${(115 * (1 - Lb)).toFixed(1)}%)`;
          const [x, y] = pt(MIDS[i], RR - 34);
          dots[i].setAttribute('cx', x.toFixed(1)); dots[i].setAttribute('cy', y.toFixed(1)); dots[i].setAttribute('r', (5 * Lb).toFixed(2));
        });
        const c = seg(p, .78, .9);
        ringCopy.style.transform = `translateZ(${(-420 * (1 - eo(c))).toFixed(1)}px)`;
        ringCopy.style.opacity = eo(seg(c, 0, .4)).toFixed(3);
        ringLines.forEach((ln, i) => {
          const t = ss(seg(c, .08 + i * .12, .5 + i * .12));
          ln.style.transform = `translateY(${(100 * (1 - t)).toFixed(1)}%)`;
          ln.style.filter = `blur(${(5 * (1 - t)).toFixed(2)}px)`;
        });
        const g = ss(seg(c, .62, 1));
        ringGo.style.opacity = g.toFixed(3); ringGo.style.transform = `translateY(${(16 * (1 - g)).toFixed(1)}px)`;
      }
    }

    /* the nav turns dark while we are inside the circle */
    const navDark = () => {
      const b = stage.getBoundingClientRect();
      d.documentElement.classList.toggle('nav-dark', progress > .6 && b.bottom > 40 && b.top < 10);
    };
    addEventListener('scroll', navDark, { passive: true });

    /* the 3D compass (hero3d.js) runs its own eased loop and drives these layers from it;
       until it starts (or without WebGL) the layers follow the scroll directly */
    const HERO = W.EOHero = { target: 0, engine: false, renderDOM: render, layout: () => ({ vw, vh, r, cx, cy, portrait }) };
    const update = v => { progress = v; HERO.target = v; if (!HERO.engine) requestRender(); };
    layout();
    addEventListener('resize', () => { layout(); if (!HERO.engine) render(progress); });
    if (G && ST) {
      ST.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: self => update(self.progress) });
    } else {
      addEventListener('scroll', () => { const b = hero.getBoundingClientRect(); update(clamp(-b.top / (b.height - innerHeight))); }, { passive: true });
    }
    render(0);
  }

  /* =================================================================== 2026 CARDS */
  const latest = d.querySelector('[data-latest]');
  if (latest && W.EOCat) {
    const C2 = W.EOCat;
    const cards = [...C2.all('bagrut'), ...C2.all('arabic')].filter(x => x.g.year === 2026);
    cards.sort((a, b) => (b.flag ? 1 : 0) - (a.flag ? 1 : 0));
    latest.innerHTML = cards.map(x => {
      const feature = x.flag && x.sub.key === 'bagrut';
      const sol = x.flag ? x.flag.qs.length : x.det;
      return `<article class="xcard${feature ? ' xcard--feature' : ''}">
        <span class="xcard__meta">${x.sub.key === 'arabic' ? 'بجروت العربية' : 'بجروت الرياضيات'}</span>
        <span class="xcard__session">${x.g.session} ${x.g.year}</span>
        ${feature ? '<span class="xcard__flag">يفتح كاملاً في العارض</span>' : ''}
        <span class="xcard__num">${x.form.num}</span>
        <span class="xcard__lvl">${x.lvl || ''}${x.form.old ? ` · سابقاً ${x.form.old}` : ''}</span>
        <div class="xcard__acts">
          <a class="${x.exam ? '' : 'is-off'}" href="${C2.url(x, 'exam')}">النموذج</a>
          <a class="${sol ? '' : 'is-off'}${feature ? ' is-main' : ''}" href="${C2.url(x, 'sol')}">الحل</a>
          <a class="${x.fin ? '' : 'is-off'}" href="${C2.url(x, 'final')}">الإجابات</a>
        </div>
      </article>`;
    }).join('');
  }

  /* =================================================================== DEVICE + CTA CIRCLE */
  if (G && ST && !reduced) {
    const dev = d.querySelector('[data-device]');
    dev && G.fromTo(dev, { scale: .84, y: 30 }, { scale: 1, y: 0, ease: 'none', scrollTrigger: { trigger: dev, start: 'top 98%', end: 'top 35%', scrub: .6 } });
    const cc = d.querySelector('[data-cta-c]');
    if (cc) {
      const L = 2 * Math.PI * 280;
      cc.style.strokeDasharray = L; cc.style.strokeDashoffset = L;
      G.to(cc, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '[data-cta]', start: 'top 80%', end: 'center 45%', scrub: .6 } });
    }
  }
})();
