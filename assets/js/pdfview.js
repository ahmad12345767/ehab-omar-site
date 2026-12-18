/* Draws a PDF's pages as pictures for the exam viewer, so every exam looks and behaves like the sample exams:
   the pages sit in the page itself (one scroll, no box inside a box), zoom makes them bigger, and the column of
   small pages jumps to each one. pdf.js reads the file; each page becomes a JPEG the page shows like an image.
   Pages are drawn one at a time, the ones on screen first, and kept, so going back to a page is instant.

   window.EOPdf
     open(src)              → { doc, n, ratios }   the file, its page count, and each page's height ÷ width
     draw(src, k, w, prio, want) → picture URL of page k (from 0), w pixels wide; prio 0 = on screen, 1 = small
                              page on the side; want() says whether it is still needed when its turn comes
     text(src)              → each page's lines of text with how far down the page they sit (for EOTopics.split)
*/
(() => {
  const W = window;
  const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38';
  let libP = null;
  const lib = () => libP || (libP = import(`${CDN}/build/pdf.min.mjs`).then(m => { m.GlobalWorkerOptions.workerSrc = `${CDN}/build/pdf.worker.min.mjs`; return m; }));

  const docs = new Map(), texts = new Map(), pics = new Map();
  function open(src) {
    if (!docs.has(src)) {
      docs.set(src, lib()
        .then(m => m.getDocument({ url: src, disableRange: true, cMapUrl: `${CDN}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${CDN}/standard_fonts/`, verbosity: 0 }).promise)
        .then(async doc => {
          const ratios = [];
          for (let k = 1; k <= doc.numPages; k++) { const v = (await doc.getPage(k)).getViewport({ scale: 1 }); ratios.push(+(v.height / v.width).toFixed(4)); }
          return { doc, n: doc.numPages, ratios };
        })
        .catch(e => { docs.delete(src); throw e; }));
    }
    return docs.get(src);
  }

  /* ------------------------------------------------------------- drawing */
  const queue = [];
  let running = false;
  const keyOf = (src, k, prio) => `${src}#${k}${prio ? 's' : ''}`;
  function draw(src, k, w, prio = 0, want = null) {
    const have = pics.get(keyOf(src, k, prio));
    if (have && have.w >= w * .92) return Promise.resolve(have.url);
    return new Promise(ok => {
      queue.push({ src, k, w, prio, want, ok });
      queue.sort((a, b) => a.prio - b.prio);     // stable: in order of asking within each kind
      pump();
    });
  }
  async function pump() {
    if (running) return;
    running = true;
    while (queue.length) {
      const j = queue.shift();
      if (j.want && !j.want()) { j.ok(null); continue; }
      const have = pics.get(keyOf(j.src, j.k, j.prio));
      if (have && have.w >= j.w * .92) { j.ok(have.url); continue; }
      try { j.ok(await paint(j)); } catch { j.ok(null); }
    }
    running = false;
  }
  async function paint({ src, k, w, prio }) {
    const { doc } = await open(src);
    const page = await doc.getPage(k + 1);
    const vp = page.getViewport({ scale: w / page.getViewport({ scale: 1 }).width });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const ctx = c.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', prio ? .8 : .93));
    c.width = c.height = 0;                       // let the canvas go: phones allow only so much canvas memory
    const key = keyOf(src, k, prio), old = pics.get(key), url = URL.createObjectURL(blob);
    pics.set(key, { w: Math.round(vp.width), url });
    if (old) setTimeout(() => URL.revokeObjectURL(old.url), 4000);
    return url;
  }

  /* ---------------------------------------------------------------- text */
  function text(src) {
    if (!texts.has(src)) {
      texts.set(src, open(src).then(async ({ doc }) => {
        const out = [];
        for (let k = 1; k <= doc.numPages; k++) { const p = await doc.getPage(k); out.push(W.EOTopics.rowsOf((await p.getTextContent()).items, p.view)); }
        return out;
      }).catch(e => { texts.delete(src); throw e; }));
    }
    return texts.get(src);
  }

  W.EOPdf = { open, draw, text, lib };
})();
