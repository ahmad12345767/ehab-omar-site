/* Home: the scroll-scrubbed 3D hero, the 2026 rail, the page deck and the voices slider. */
(() => {
  const d = document, W = window;
  const G = W.gsap, ST = W.ScrollTrigger;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);

  /* ================================================================ HERO */
  const hero = d.querySelector('.hero');
  if (hero) {
    const FRAMES = 144;
    const canvas = hero.querySelector('.hero__canvas');
    const poster = hero.querySelector('.hero__poster');
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(W.devicePixelRatio || 1, 2);
    const big = innerWidth * dpr > 1500;
    // phones get their own 9:16 render of the vortex; wide screens the 16:9 one
    const portrait = innerHeight / innerWidth > 1.15;
    let dir = portrait ? 'assets/hero/sm/' : big ? 'assets/hero/lg/' : 'assets/hero/md/';
    if (portrait && poster) poster.src = dir + 'f001.webp';
    const imgs = new Array(FRAMES);
    let want = 0, drawn = -1, loadedCount = 0, progress = 0;

    const src = i => `${dir}f${String(i + 1).padStart(3, '0')}.webp`;
    const ready = i => imgs[i] && imgs[i].complete && imgs[i].naturalWidth > 0;
    const nearest = i => {
      for (let r = 0; r < FRAMES; r++) {
        if (ready(i - r)) return i - r;
        if (ready(i + r)) return i + r;
      }
      return -1;
    };

    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const s = Math.min(dpr, 1.5);
      canvas.width = Math.round(w * s); canvas.height = Math.round(h * s);
      drawn = -1; draw();
    }
    function draw() {
      const k = nearest(want);
      if (k < 0 || k === drawn) return;
      const img = imgs[k];
      const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth, ih = img.naturalHeight;
      // landscape: zoom in a touch and push the vortex left, clear of the headline; portrait: keep it in the slice.
      // Either way the framing eases back to centre as the camera reaches the top-down view.
      const land = !portrait && cw / ch > 1.2;
      const sc = Math.max(cw / iw, ch / ih) * (land ? 1.08 : 1);
      const dw = iw * sc, dh = ih * sc;
      const f0 = portrait ? 0.5 : land ? 0.82 : 0.36;
      const fx = f0 + (0.5 - f0) * smooth(progress);
      const fy = land ? 0.95 - 0.45 * smooth(progress) : 0.5; // keep the glowing base in frame at the start
      const dx = (cw - dw) * fx, dy = (ch - dh) * fy;
      ctx.drawImage(img, dx, dy, dw, dh);
      drawn = k;
      if (poster && k > 0) poster.style.opacity = 0;
    }

    // load order: coarse frames first so scrubbing works early, then fill in
    // (phones load every other frame: 72 is plenty on a small screen)
    const order = [], seen = new Set();
    (portrait ? [48, 24, 12, 6, 2] : [48, 24, 12, 6, 3, 1]).forEach(step => { for (let i = 0; i < FRAMES; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); } });
    const last = portrait ? FRAMES - 2 : FRAMES - 1;
    if (!seen.has(last)) order.splice(1, 0, last);
    const loadLabel = hero.querySelector('[data-load]'), loader = hero.querySelector('.hero__loader');
    let q = 0;
    const next = () => {
      if (q >= order.length) return;
      const i = order[q++];
      const im = new Image();
      im.decoding = 'async';
      im.onerror = () => {
        // phone frames missing? fall back to the wide sequence rather than a blank hero
        if (portrait && dir.endsWith('sm/') && i === 0) {
          dir = 'assets/hero/md/'; if (poster) poster.src = dir + 'f001.webp';
          q = 0; loadedCount = 0; imgs.fill(undefined);
          for (let c = 0; c < 6; c++) next();
          return;
        }
        im.onload();
      };
      im.onload = () => {
        loadedCount++;
        if (loadLabel) loadLabel.textContent = String(Math.min(100, Math.round(loadedCount / order.length * 100))).padStart(3, '0');
        if (loadedCount >= order.length && loader) loader.classList.add('is-done');
        if (Math.abs(i - want) < 6 || drawn < 0) { drawn = -1; draw(); }
        next();
      };
      im.src = src(i);
      imgs[i] = im;
    };
    for (let c = 0; c < 6; c++) next();
    addEventListener('resize', size);
    size();

    /* --- year ruler */
    const ruler = hero.querySelector('[data-ruler]');
    const ticks = [];
    for (let y = 2010; y <= 2026; y++) {
      const t = d.createElement('div');
      t.className = 'ruler__tick';
      if ((y - 2010) % 4 === 0) t.innerHTML = `<span>${y}</span>`;
      ruler.appendChild(t); ticks.push(t);
    }
    const mark = hero.querySelector('[data-ruler-mark]');
    const roYear = hero.querySelector('[data-ro-year]'), roExam = hero.querySelector('[data-ro-exam]'), roForm = hero.querySelector('[data-ro-form]');
    const forms = ['804', '805', '806', '807', '471', '472', '571', '572'];
    const chapters = [...hero.querySelectorAll('.chapters li')];

    function onProgress(p) {
      progress = p;
      want = Math.round(p * (FRAMES - 1));
      requestAnimationFrame(draw);
      const year = 2010 + Math.round(p * 16);
      roYear.textContent = year;
      roExam.textContent = `${String(1 + Math.round(p * 444)).padStart(3, '0')} / 445`;
      roForm.textContent = 'N° ' + forms[Math.min(forms.length - 1, Math.floor(p * forms.length))];
      mark.style.transform = `translateY(${p * ruler.clientHeight}px)`;
      ticks.forEach((t, i) => t.classList.toggle('is-on', i <= year - 2010));
      chapters.forEach((li, i) => {
        const local = clamp((p - i / 4) * 4);
        li.querySelector('i').style.transform = `scaleX(${local})`;
        li.classList.toggle('is-on', p >= i / 4 - 0.001 && (p < (i + 1) / 4 || i === 3));
      });
    }

    if (G && ST) {
      ST.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: self => onProgress(self.progress) });
      const st = i => hero.querySelector(`[data-stage="${i}"]`);
      [2, 3, 4].forEach(i => G.set(st(i), { autoAlpha: 0 }));
      const tl = G.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .6 } });
      tl.to(st(1), { autoAlpha: 0, y: -60, duration: .08 }, .12)
        .to('.scroll-cue', { autoAlpha: 0, duration: .04 }, .04)
        .fromTo(st(2), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: .07 }, .24)
        .to(st(2), { autoAlpha: 0, y: -60, duration: .07 }, .45)
        .fromTo(st(3), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: .07 }, .53)
        .to(st(3), { autoAlpha: 0, y: -60, duration: .07 }, .72)
        .fromTo(st(4), { autoAlpha: 0, scale: .94 }, { autoAlpha: 1, scale: 1, duration: .08 }, .86)
        .to('.hero__shade', { opacity: .55, duration: .1 }, .8)
        .to({}, { duration: .06 }, .94);
    } else {
      addEventListener('scroll', () => {
        const r = hero.getBoundingClientRect();
        onProgress(clamp(-r.top / (r.height - innerHeight)));
      }, { passive: true });
    }
    onProgress(0);
  }

  /* =========================================================== 2026 RAIL */
  const rail = d.querySelector('[data-rail]');
  if (rail && W.EO) {
    const arrow = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 8h-13M6 3.2 1.5 8 6 12.8"/></svg>';
    const units = m => ['571', '572', '581', '582', '806', '807'].includes(m) ? 'خمس وحدات' : ['471', '472', '481', '482', '804', '805'].includes(m) ? 'أربع وحدات' : '';
    const cards = [];
    W.EO.subjects.forEach(sub => {
      if (sub.key !== 'bagrut' && sub.key !== 'arabic') return;
      sub.groups.forEach((g, gi) => {
        if (!/^2026/.test(g[0])) return;
        const session = g[0].replace(/^2026\s*-\s*/, '');
        g[1].forEach((it, ii) => {
          const [num, old] = it[0].split(/\s+/);
          cards.push({ sub, gi, ii, session, num, old: old ? old.replace(/[()]/g, '') : '', it, flag: !!W.EO.flag[`${sub.key}/${gi}/${ii}`] });
        });
      });
    });
    cards.sort((a, b) => b.flag - a.flag);
    const url = (c, tab) => `exam.html?s=${c.sub.key}&g=${c.gi}&i=${c.ii}&tab=${tab}`;
    rail.innerHTML = cards.map(c => `
      <article class="ticket${c.flag && c.sub.key === 'bagrut' ? ' ticket--feature' : ''}">
        <a class="ticket__top" href="${url(c, 'exam')}">
          <div class="ticket__meta"><span>${c.sub.key === 'arabic' ? 'بجروت عربية' : 'بجروت رياضيات'} · ${c.session}</span><span class="mono">2026</span></div>
          <div class="ticket__model">${c.num}<small>${c.sub.key === 'arabic' ? 'لغة عربية · نحو' : units(c.num)}${c.old ? ` · سابقاً ${c.old}` : ''}</small></div>
        </a>
        <div class="ticket__cut"></div>
        <div class="ticket__actions">
          ${c.it[1] ? `<a href="${url(c, 'exam')}">النموذج</a>` : '<a aria-disabled="true" style="opacity:.35;pointer-events:none">النموذج</a>'}
          ${c.it[2] ? `<a href="${url(c, 'sol')}">الحل</a>` : '<a aria-disabled="true" style="opacity:.35;pointer-events:none">الحل</a>'}
          ${c.it[3] ? `<a href="${url(c, 'final')}">الإجابات</a>` : '<a aria-disabled="true" style="opacity:.35;pointer-events:none">الإجابات</a>'}
        </div>
      </article>`).join('') + `
      <a class="ticket ticket--end" href="archive.html?s=bagrut">
        <span class="label">الأرشيف الكامل</span>
        <span class="display">283 امتحان بجروت<br>منذ 2010</span>
        <span class="circle-arrow" style="justify-self:center">${arrow}</span>
      </a>`;

    if (G && ST && !reduced) {
      const pin = d.querySelector('.rail-pin');
      const bar = d.querySelector('.rail-progress i');
      const mm = G.matchMedia();
      mm.add('(min-width: 721px)', () => {
        const dist = () => Math.max(0, rail.scrollWidth - innerWidth + 40);
        G.to(rail, {
          x: () => dist(), ease: 'none',
          scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .7, invalidateOnRefresh: true, onUpdate: s => bar && (bar.style.transform = `scaleX(${s.progress})`) }
        });
      });
      mm.add('(max-width: 720px)', () => {
        rail.parentElement.style.overflowX = 'auto';
        pin.style.height = 'auto'; pin.style.paddingBlock = '96px';
      });
    }
  }

  /* ============================================================ PAGE DECK */
  const deck = d.querySelector('[data-deck]');
  if (deck) {
    const pages = [...deck.querySelectorAll('.show__page')];
    const steps = [...d.querySelectorAll('.show__step')];
    let active = -1;
    const set = a => {
      if (a === active) return;
      active = a;
      steps.forEach((s, i) => s.classList.toggle('is-on', i === a));
      pages.forEach((p, i) => {
        const k = i - a;
        const t = k < 0
          ? { rotateX: 96, y: -40, z: 0, scale: 1, opacity: 0, zIndex: 10 + i }
          : { rotateX: 0, y: -k * 22, z: -k * 70, scale: 1 - k * .04, opacity: 1 - k * .18, zIndex: 10 - k };
        if (G) G.to(p, { ...t, rotateY: k > 0 ? -6 * k : 0, duration: 1.1, ease: 'expo.out', transformOrigin: '50% 0%' });
        else Object.assign(p.style, { opacity: t.opacity, zIndex: t.zIndex });
      });
    };
    set(0);
    if (ST && matchMedia('(min-width: 1101px)').matches) {
      steps.forEach((s, i) => ST.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: self => self.isActive && set(i) }));
    } else {
      let i = 0;
      setInterval(() => { i = (i + 1) % pages.length; set(i); }, 2800);
    }
  }

  /* =============================================================== VOICES */
  const voices = [...d.querySelectorAll('.voice')];
  if (voices.length) {
    const label = d.querySelector('[data-voice-i]'), bar = d.querySelector('[data-voice-bar]');
    let i = 0, timer = null, t0 = 0;
    const DUR = 7000;
    const show = n => {
      const prev = voices[i];
      i = (n + voices.length) % voices.length;
      const cur = voices[i];
      if (prev !== cur) {
        prev.classList.remove('is-on');
        if (G) G.fromTo(prev, { autoAlpha: 1 }, { autoAlpha: 0, y: -20, duration: .5, ease: 'power2.in' });
      }
      cur.classList.add('is-on');
      if (G) {
        G.fromTo(cur, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out', delay: .25 });
      }
      label.textContent = String(i + 1).padStart(2, '0');
      t0 = performance.now();
    };
    const tick = now => {
      const p = clamp((now - t0) / DUR);
      bar.style.transform = `scaleX(${p})`;
      if (p >= 1) show(i + 1);
      timer = requestAnimationFrame(tick);
    };
    d.querySelector('[data-voice-next]').addEventListener('click', () => show(i + 1));
    d.querySelector('[data-voice-prev]').addEventListener('click', () => show(i - 1));
    voices.forEach((v, k) => { if (k) { v.style.opacity = 0; v.style.visibility = 'hidden'; } });
    t0 = performance.now();
    if (!reduced) timer = requestAnimationFrame(tick);
  }
})();
