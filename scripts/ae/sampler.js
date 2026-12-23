// sampler.js — perekam keadaan per frame untuk ekspor After Effects.
// Dijalankan DI DALAM halaman motion graphic (butuh window.OPENER = { DURATION, ready, seek(t) }).
//
// Yang direkam tiap 1/fps detik (delta: hanya nilai yang berubah):
//   - elemen SVG di tiap `.view` (atribut geometri + fill/stroke/opacity dari computed style,
//     jadi var(--token) CSS ikut terbaca)
//   - stop warna gradient (<linearGradient>/<radialGradient> di defs)
//   - geometri <clipPath> di defs (statis)
//   - visibilitas (`.off`) dan filter tiap view
//   - unit teks HTML di #ui: per kata bila ada span kata, kalau tidak per kontainer
//     (layout, font, transform, opacity, isi teks — counter ikut terekam)
//   - overlay: anak langsung #stage selain view/#ui (opacity, transform, filter, background-color)
//
// Pemanggilan (lihat record.mjs untuk versi headless):
//   KSAMPLE({ fps: 30, save: async (name, obj) => {...} })
// Tanpa opts.save, data di-POST ke /save?name=... (lihat server.js).
window.KSAMPLE = function (opts) {
  opts = opts || {};
  const FPS = opts.fps || 30;
  const CHUNK = opts.chunk || 120;
  const viewSel = opts.viewSel || '#stage .view';
  const textSel = opts.textSel || '#ui .t, #ui > div';
  const wordSel = opts.wordSel || '.wd';
  const OP = window.OPENER;
  if (!OP || !OP.ready) return 'not ready';

  const stage = document.getElementById('stage');
  // Lepas scaling fit() supaya semua ukuran dalam piksel desain.
  stage.style.transform = 'none'; stage.style.left = '0'; stage.style.top = '0';
  if (window.fit) removeEventListener('resize', window.fit);

  const DUR = OP.DURATION;
  const N = Math.round(DUR * FPS) + 1;
  const cs = el => getComputedStyle(el);
  const items = [];
  const readers = [];

  // ---------- elemen SVG ----------
  const GEOM = {
    rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'],
    path: ['d'], polyline: ['points'], polygon: ['points'], line: ['x1', 'y1', 'x2', 'y2'],
    text: ['x', 'y', 'text-anchor'], g: []
  };
  const viewEls = [...document.querySelectorAll(viewSel)].filter(v => v.id);
  const VIEWS = viewEls.map(v => v.id);
  function regEl(el, view, parentIdx) {
    const tag = el.tagName.toLowerCase();
    const st = { kind: 'el', tag, view, parent: parentIdx, id: el.id || null, cls: el.getAttribute('class') || null,
      clip: el.getAttribute('clip-path') || null, vfx: el.getAttribute('vector-effect') || null,
      linecap: el.getAttribute('stroke-linecap') || null, linejoin: el.getAttribute('stroke-linejoin') || null,
      dasharray: el.getAttribute('stroke-dasharray') || null };
    items.push(st);
    const geom = GEOM[tag] || [];
    const hasFill = tag !== 'g';
    const hasStroke = el.hasAttribute('stroke') || (el.getAttribute('style') || '').indexOf('stroke') >= 0;
    const isText = tag === 'text';
    readers.push(() => {
      const o = {};
      for (const a of geom) { const v = el.getAttribute(a); if (v !== null) o[a] = v; }
      const tr = el.getAttribute('transform'); if (tr) o.transform = tr;
      const c = cs(el);
      o.opacity = c.opacity;
      if (hasFill) o.fill = c.fill;
      if (hasStroke) { o.stroke = c.stroke; o.sw = c.strokeWidth; if (st.dasharray) o.dashoffset = c.strokeDashoffset; }
      if (isText) { o.text = el.textContent; o.fs = c.fontSize; o.fw = c.fontWeight; o.ls = c.letterSpacing; o.ff = c.fontFamily; }
      return o;
    });
    return items.length - 1;
  }
  function walk(node, view, parentIdx) {
    for (const ch of node.children) {
      const tag = ch.tagName.toLowerCase();
      if (tag === 'defs') continue;
      const idx = regEl(ch, view, parentIdx);
      if (tag === 'g') walk(ch, view, idx);
    }
  }
  viewEls.forEach(v => { const svg = v.querySelector('svg'); if (svg) walk(svg, v.id, -1); });

  // ---------- gradient & clipPath ----------
  document.querySelectorAll('#stage svg defs linearGradient, #stage svg defs radialGradient').forEach(gr => {
    const attrs = {}; for (const a of gr.attributes) attrs[a.name] = a.value;
    const stops = [...gr.querySelectorAll('stop')];
    items.push({ kind: 'grad', id: gr.id, type: gr.tagName.toLowerCase(), attrs, offsets: stops.map(s => s.getAttribute('offset') || '0') });
    readers.push(() => { const o = {}; stops.forEach((s, i) => { const c = cs(s); o['c' + i] = c.stopColor; o['o' + i] = c.stopOpacity; }); return o; });
  });
  const clips = {};
  document.querySelectorAll('#stage svg defs clipPath').forEach(cp => {
    clips[cp.id] = [...cp.children].map(ch => { const a = {}; for (const at of ch.attributes) a[at.name] = at.value; return { tag: ch.tagName.toLowerCase(), attrs: a }; });
  });

  // ---------- view ----------
  viewEls.forEach(div => {
    items.push({ kind: 'view', id: div.id });
    readers.push(() => ({ off: div.classList.contains('off') ? '1' : '0', filter: cs(div).filter }));
  });

  // ---------- teks HTML ----------
  const canvas = document.createElement('canvas').getContext('2d');
  const metricCache = {};
  function metrics(ff, fw, fs) {
    const key = ff + '|' + fw + '|' + fs;
    if (!metricCache[key]) { canvas.font = fw + ' ' + fs + 'px ' + ff; const m = canvas.measureText('Hg'); metricCache[key] = { asc: m.fontBoundingBoxAscent, desc: m.fontBoundingBoxDescent }; }
    return metricCache[key];
  }
  const seen = new Set();
  document.querySelectorAll(textSel).forEach(t => {
    if (seen.has(t) || !t.id) return; seen.add(t);
    let spans = [...t.querySelectorAll(wordSel)];
    if (!spans.length) {
      if (!t.textContent.trim()) return;
      const s = document.createElement('span'); s.className = 'wdx'; s.textContent = t.textContent; t.textContent = ''; t.appendChild(s); spans = [s];
    }
    const ct0 = cs(t);
    spans.forEach(sp => {
      const c = cs(sp);
      const ff = c.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const fs = parseFloat(c.fontSize);
      const m = metrics(c.fontFamily, c.fontWeight, fs);
      const x = t.offsetLeft + sp.offsetLeft, y = t.offsetTop + sp.offsetTop;
      items.push({ kind: 'unit', container: t.id, contLeft: t.offsetLeft, contW: t.offsetWidth, contAlign: ct0.textAlign,
        ff, fw: c.fontWeight, fs, color: c.color, ls: c.letterSpacing, align: c.textAlign, shadow: c.textShadow,
        x, y, w: sp.offsetWidth, h: sp.offsetHeight, baseline: y + m.asc, asc: m.asc, desc: m.desc, text0: sp.textContent });
      readers.push(() => {
        const ct = cs(t), cp = cs(sp);
        return { op: String(parseFloat(ct.opacity) * parseFloat(cp.opacity)), vis: ct.visibility === 'hidden' || ct.display === 'none' ? '0' : '1',
          tC: ct.transform, tS: cp.transform, filter: ct.filter, text: sp.textContent };
      });
    });
  });

  // ---------- overlay: anak langsung #stage selain view / #ui / svg / audio ----------
  const viewSet = new Set(viewEls);
  [...stage.children].forEach(el => {
    if (viewSet.has(el) || el.id === 'ui' || el.id === 'dbg' || /^(svg|audio|script|canvas)$/i.test(el.tagName) || !el.id) return;
    items.push({ kind: 'overlay', id: el.id, left: el.offsetLeft, top: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, bg0: cs(el).backgroundColor });
    readers.push(() => { const c = cs(el); return { opacity: c.opacity, transform: c.transform, filter: c.filter, bg: c.backgroundColor }; });
  });

  // ---------- loop ----------
  window.KSTATUS = { frame: 0, total: N, done: false, error: null };
  const last = items.map(() => ({}));
  const save = opts.save || (async (name, obj) => (await fetch('/save?name=' + name, { method: 'POST', body: JSON.stringify(obj) })).text());
  (async () => {
    try {
      await save('static', { fps: FPS, dur: DUR, frames: N, W: OP.W || stage.offsetWidth, H: OP.H || stage.offsetHeight,
        title: document.title, bg: cs(stage).backgroundColor, views: VIEWS, clips, items });
      let chunk = [], chunkNo = 0;
      for (let f = 0; f < N; f++) {
        // Frame 0 diambil di 1 ms, bukan tepat 0: GSAP tidak menerapkan tl.set() berdurasi nol di t=0
        // saat timeline diseek mundur ke 0, sehingga frame pertama memakai state sebelum set.
        const t = Math.min(f === 0 ? 0.001 : f / FPS, DUR);
        OP.seek(t);
        const changes = [];
        for (let i = 0; i < items.length; i++) {
          const o = readers[i](), l = last[i];
          for (const k in o) { if (l[k] !== o[k]) { l[k] = o[k]; changes.push([i, k, o[k]]); } }
        }
        chunk.push({ f, t, ch: changes });
        window.KSTATUS.frame = f + 1;
        if (chunk.length >= CHUNK || f === N - 1) { await save('frames_' + String(chunkNo).padStart(3, '0'), chunk); chunk = []; chunkNo++; }
        // Tab tersembunyi men-throttle setTimeout (sampai 1x/menit); fetch tidak. Default tanpa yield.
        if (opts.yield && f % 10 === 0) await new Promise(r => setTimeout(r, 0));
      }
      window.KSTATUS.done = true; window.KSTATUS.chunks = chunkNo;
    } catch (e) { window.KSTATUS.error = String(e && e.stack || e); }
  })();
  return 'started: ' + items.length + ' items, ' + N + ' frames';
};
