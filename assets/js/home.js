/* Home: the compass hero (scroll story), the 2026 rail, the viewer device and the closing circle. */
(() => {
  const d = document, W = window, G = W.gsap, ST = W.ScrollTrigger;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ss = t => t * t * (3 - 2 * t);
  const eo = t => 1 - Math.pow(1 - t, 3);
  const pad3 = n => String(n).padStart(3, '0');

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
    const canvas = $('[data-compass]'), ctx = canvas.getContext('2d');

    /* the maths drawings: every stroke draws itself, one figure after another */
    let k = 0;
    hero.querySelectorAll('.hero__math [data-m]').forEach((g, gi) => {
      const parts = g.matches('text') ? [g] : [...g.querySelectorAll('path, circle, text')];
      parts.forEach(el => {
        if (el.tagName !== 'text' && !el.classList.contains('pt') && !el.classList.contains('sh')) el.setAttribute('pathLength', '1');
        el.style.animationDelay = (0.35 + gi * 0.22 + (k++ % 6) * 0.06) + 's';
      });
    });

    /* compass frames */
    const N = 120, imgs = new Array(N);
    let track = { cx: .5, cy: .5, rx: .16898, ry: .30041, draw: [58, 104], theta: [] };
    fetch('assets/compass/track.json').then(r => r.json()).then(j => { track = j; layout(); render(); }).catch(() => {});
    const ready = i => imgs[i] && imgs[i].complete && imgs[i].naturalWidth > 0;
    const nearest = i => { for (let r = 0; r < N; r++) { if (ready(i - r)) return i - r; if (ready(i + r)) return i + r; } return -1; };
    const order = [], seen = new Set();
    [30, 15, 8, 4, 2, 1].forEach(st => { for (let i = 0; i < N; i += st) if (!seen.has(i)) { seen.add(i); order.push(i); } });
    let q = 0;
    const next = () => {
      if (q >= order.length) return;
      const i = order[q++], im = new Image();
      im.decoding = 'async';
      im.onload = im.onerror = () => { if (Math.abs(i - frame) < 4) { drawn = -1; requestRender(); } next(); };
      im.src = `assets/compass/f${pad3(i + 1)}.webp`;
      imgs[i] = im;
    };
    for (let c = 0; c < 6; c++) next();

    /* geometry */
    let vw = 0, vh = 0, s = 1, fx = 0, fy = 0, fw = 0, fh = 0, cx = 0, cy = 0, r = 0, dpr = 1, portrait = false;
    function layout() {
      vw = stage.clientWidth; vh = stage.clientHeight;
      portrait = vh / vw > 1.15;
      s = Math.min(vh / 900, (0.84 * vw) / (2 * track.ry * 900));
      fw = 1600 * s; fh = 900 * s; fx = (vw - fw) / 2; fy = (vh - fh) / 2;
      cx = fx + track.cx * fw; cy = fy + track.cy * fh; r = track.ry * fh;
      dpr = Math.min(W.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
      lineSvg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
      paper.style.transformOrigin = `${cx}px ${cy}px`;
      bigOut.style.transformOrigin = bigIn.style.transformOrigin = `${cx}px ${cy}px`;
      placeLabels();
      drawn = -1;
    }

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
    let progress = 0, frame = 0, drawn = -1, lastOy = 0, raf = 0;
    const requestRender = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };
    const vis = (el, o) => { el.style.opacity = o.toFixed(3); el.style.visibility = o > .001 ? 'visible' : 'hidden'; };

    function drawCompass(i, oy) {
      if (i >= N - 1) { if (drawn !== -2) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); drawn = -2; } return; }
      const k2 = nearest(i);
      if (k2 < 0 || (k2 === drawn && oy === lastOy)) return;
      drawn = k2; lastOy = oy;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.drawImage(imgs[k2], fx, fy + oy, fw, fh);
      if (portrait) {
        // on phones the frame ends inside the screen: feather its top and bottom so the soft shadow never shows an edge
        const y0 = fy + oy, f = .14, g = ctx.createLinearGradient(0, y0, 0, y0 + fh);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(f, '#000'); g.addColorStop(1 - f, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = g; ctx.fillRect(0, y0, vw, fh);
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    function render() {
      const p = progress;
      navDark && navDark();
      /* 1 · compass: the first half of the scroll plays the 120 frames */
      frame = Math.round(seg(p, 0, .5) * (N - 1));
      const oy = portrait ? Math.round((1 - ss(seg(frame, 0, 40))) * 0.34 * vh) : 0;
      drawCompass(frame, oy);

      /* 2 · words around it */
      vis(copy, 1 - seg(p, .015, .07));
      copy.style.translate = `0 ${(-40 * seg(p, .015, .07)).toFixed(1)}px`;
      vis(hint, 1 - seg(p, 0, .025));
      const s1 = seg(p, .085, .11) * (1 - seg(p, .17, .19));
      const s2 = seg(p, .235, .26) * (1 - seg(p, .41, .44));
      vis(says[0], s1); says[0].style.translate = `0 ${(24 * (1 - seg(p, .085, .11))).toFixed(1)}px`;
      vis(says[1], s2); says[1].style.translate = `0 ${(24 * (1 - seg(p, .235, .26))).toFixed(1)}px`;

      /* 3 · the pencil line follows the compass exactly (angle exported from Blender) */
      const th = track.theta.length ? track.theta[Math.min(frame, track.theta.length - 1)] : 0;
      const drawT = clamp(th / 360);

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
          const t = ss(seg(c, .08 + i * .16, .5 + i * .16));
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

    layout();
    addEventListener('resize', () => { layout(); render(); });
    if (G && ST) {
      ST.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: self => { progress = self.progress; requestRender(); } });
    } else {
      addEventListener('scroll', () => { const b = hero.getBoundingClientRect(); progress = clamp(-b.top / (b.height - innerHeight)); requestRender(); }, { passive: true });
    }
    render();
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
