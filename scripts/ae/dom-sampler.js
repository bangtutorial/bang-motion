// dom-sampler.js — perekam per frame untuk explainer MODE KOLASE (rig #world berisi elemen DOM:
// cutout <img>, dokumen/label HTML, teks per kata, svg anotasi). Pasangan: dom-convert.js + dom_build.jsx.
// Beda dengan sampler.js (SVG di .view): di sini yang direkam adalah MATRIKS CSS tiap simpul
// (offset layout + transform-origin + transform), opacity, blur (filter url(#..)/blur()), clip-path inset,
// dan isi teks. Konverter menyusun rantai simpul -> matriks dunia per leaf.
//
// Dijalankan DI DALAM halaman (butuh window.OPENER = { W, H, DURATION, ready, seek(t) }):
//   KSAMPLE({ fps: 30 })            // data di-POST ke /save?name=... (server.js)
//   window.KSTATUS                   // pantau
window.KSAMPLE = function (opts) {
  opts = opts || {};
  const FPS = opts.fps || 30, CHUNK = opts.chunk || 120;
  const OP = window.OPENER;
  if (!OP || !OP.ready) return 'not ready';
  const stage = document.getElementById('stage');
  stage.style.transform = 'none'; stage.style.left = '0'; stage.style.top = '0';
  if (window.fit) removeEventListener('resize', window.fit);
  const world = document.querySelector(opts.worldSel || '#world');
  const DUR = OP.DURATION, N = Math.round(DUR * FPS) + 1;
  const cs = el => getComputedStyle(el);
  const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
  const r2 = n => Math.round(n * 100) / 100, r4 = n => Math.round(n * 10000) / 10000;

  // ---------- matriks ----------
  const I = [1, 0, 0, 1, 0, 0];
  const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  function cssM(str) {
    if (!str || str === 'none') return null;
    let m = /matrix3d\(([^)]+)\)/.exec(str);
    if (m) { const p = m[1].split(',').map(parseFloat); return [p[0], p[1], p[4], p[5], p[12], p[13]]; }
    m = /matrix\(([^)]+)\)/.exec(str);
    return m ? m[1].split(',').map(parseFloat) : null;
  }
  // posisi layout elemen relatif ke parentElement (transform tidak memengaruhi offsetLeft/Top)
  const boxW = e => e.offsetWidth !== undefined ? e.offsetWidth : e.clientWidth, boxH = e => e.offsetHeight !== undefined ? e.offsetHeight : e.clientHeight;
  function layoutPos(e) {
    const p = e.parentElement, op = e.offsetParent;
    if (!p) return [0, 0];
    if (e.offsetLeft === undefined) { const c = cs(e); return [num(c.left) + (p.clientLeft || 0), num(c.top) + (p.clientTop || 0)]; }   // <svg>: tidak punya offsetLeft; posisi absolut dari left/top
    if (op === p) return [e.offsetLeft + (p.clientLeft || 0), e.offsetTop + (p.clientTop || 0)];
    return [e.offsetLeft - p.offsetLeft, e.offsetTop - p.offsetTop];   // keduanya relatif offsetParent yang sama
  }
  function localM(e, c) {
    const [x, y] = layoutPos(e);
    const M = cssM(c.transform);
    if (!M) return [1, 0, 0, 1, x, y];
    const o = c.transformOrigin.split(' ').map(parseFloat);
    return mul([1, 0, 0, 1, x + o[0], y + o[1]], mul(M, [1, 0, 0, 1, -o[0], -o[1]]));
  }
  function blurOf(filter) {
    if (!filter || filter === 'none') return null;
    let m = /url\(["']?#([^"')]+)/.exec(filter);
    if (m) { const g = document.querySelector('#' + m[1] + ' feGaussianBlur'); if (!g) return null; const s = (g.getAttribute('stdDeviation') || '0').split(/[\s,]+/).map(parseFloat); return [s[0] || 0, s.length > 1 ? s[1] : s[0] || 0]; }
    m = /blur\(([\d.]+)px\)/.exec(filter);
    return m ? [num(m[1]), num(m[1])] : null;
  }
  function clipOf(c, w, h) {
    const m = /inset\(([^)]+)\)/.exec(c.clipPath || '');
    if (!m) return null;
    const p = m[1].split(/\s+/); while (p.length < 4) p.push(p[p.length - 1] || '0');
    const px = (v, ref) => /%$/.test(v) ? num(v) / 100 * ref : num(v);
    return [px(p[3], w), px(p[0], h), px(p[1], w), px(p[2], h)];   // kiri, atas, kanan, bawah (px)
  }

  // ---------- simpul (node) rantai transform ----------
  const nodes = [], nodeIdx = new Map();
  function node(e) {
    if (nodeIdx.has(e)) return nodeIdx.get(e);
    const i = nodes.length; nodeIdx.set(e, i);
    nodes.push({ el: e, name: e.id || (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')), w: boxW(e), h: boxH(e) });
    return i;
  }
  function chain(e, stop) { const a = []; while (e && e !== stop) { a.push(node(e)); e = e.parentElement; } return a; }   // leaf dulu

  // ---------- item leaf ----------
  const items = [], leafReaders = [];
  const shadowSpec = s => (s && s !== 'none') ? s : null;
  const canvas = document.createElement('canvas').getContext('2d');
  function metrics(ff, fw, fs) { canvas.font = fw + ' ' + fs + 'px ' + ff; const m = canvas.measureText('Hg'); return { asc: m.fontBoundingBoxAscent, desc: m.fontBoundingBoxDescent }; }
  function hasBox(c) {
    const bg = /rgba?\(([^)]+)\)/.exec(c.backgroundColor); const a = bg ? (bg[1].split(/[\s,\/]+/).length > 3 ? parseFloat(bg[1].split(/[\s,\/]+/)[3]) : 1) : 0;
    return a > 0 || num(c.borderTopWidth) > 0;
  }
  function regRect(el, c, nameSuffix) {
    items.push({ kind: 'rect', name: (el.id || el.className || el.tagName.toLowerCase()) + (nameSuffix || ''), chain: chain(el, world), w: el.offsetWidth, h: el.offsetHeight,
      bg: c.backgroundColor, bw: num(c.borderTopWidth), bc: c.borderTopColor, radius: num(c.borderTopLeftRadius), shadow: shadowSpec(c.boxShadow), inset: null });
    leafReaders.push(null);
  }
  function regText(el, c) {
    const ff = c.fontFamily.split(',')[0].replace(/["']/g, '').trim(), fs = num(c.fontSize);
    const m = metrics(c.fontFamily, c.fontWeight, fs);
    const lh = c.lineHeight === 'normal' ? fs * 1.2 : num(c.lineHeight);
    const pad = [num(c.borderLeftWidth) + num(c.paddingLeft), num(c.borderTopWidth) + num(c.paddingTop)];
    const raw = el.textContent;
    const multi = /pre/.test(c.whiteSpace) || raw.indexOf('\n') >= 0 || el.clientHeight > lh * 1.6;
    items.push({ kind: 'text', name: (el.id || el.className || el.tagName.toLowerCase()) + ':' + raw.trim().slice(0, 14), chain: chain(el, world),
      ff, fw: c.fontWeight, fi: c.fontStyle === 'italic', fs, color: c.color, ls: c.letterSpacing, lh, align: c.textAlign, upper: c.textTransform === 'uppercase',
      pad, cw: el.clientWidth - num(c.paddingLeft) - num(c.paddingRight), ch: el.clientHeight - num(c.paddingTop) - num(c.paddingBottom),
      multi, base: (lh - (m.asc + m.desc)) / 2 + m.asc, text0: raw });
    leafReaders.push(() => ({ text: el.textContent }));
  }
  function regImg(el, c) {
    const anc = e => { let a = []; let x = e; while (x && x !== world) { a.push(x); x = x.parentElement; } return a; };
    const A = anc(el);
    const mul_ = A.some(a => cs(a).mixBlendMode === 'multiply');
    let shadow = null; for (const a of A.slice(1)) { const f = cs(a).filter; if (/drop-shadow/.test(f)) { shadow = f; break; } }
    const gray = /grayscale\(([\d.]+)\)/.exec(c.filter);
    if (num(c.borderTopWidth) > 0) regRect(el, c, '_border');
    items.push({ kind: 'img', name: (el.parentElement && el.parentElement.id) || el.id || 'img', chain: chain(el, world), src: el.getAttribute('src'), nw: el.naturalWidth, nh: el.naturalHeight,
      x: el.clientLeft, y: el.clientTop, w: el.clientWidth, h: el.clientHeight, mul: mul_, shadow, gray: gray ? num(gray[1]) : 0 });
    leafReaders.push(null);
  }
  const GEOM = { rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], path: ['d'], polyline: ['points'], polygon: ['points'], line: ['x1', 'y1', 'x2', 'y2'] };
  function regSvg(svg) {
    const ch = chain(svg, world);
    const walkS = (g, extra) => {
      for (const el of g.children) {
        const tag = el.tagName.toLowerCase();
        if (tag === 'g') { walkS(el, extra.concat([el])); continue; }
        if (!GEOM[tag]) continue;
        const c = cs(el), attrs = {}; GEOM[tag].forEach(a => { const v = el.getAttribute(a); if (v !== null) attrs[a] = v; });
        items.push({ kind: 'svg', name: (svg.id || 'svg') + ':' + (el.id || tag + items.length), chain: ch, tag, attrs, fill: c.fill, stroke: c.stroke, sw: num(c.strokeWidth),
          dash: el.getAttribute('stroke-dasharray') || (c.strokeDasharray !== 'none' ? c.strokeDasharray : null), linecap: c.strokeLinecap, linejoin: c.strokeLinejoin, gtr: extra.map(g => g.getAttribute('transform') || '') });
        leafReaders.push(() => ({ tr: el.getAttribute('transform') || '', op: cs(el).opacity }));
      }
    };
    walkS(svg, []);
  }
  function walk(el) {
    const tag = el.tagName.toLowerCase();
    if (/^(script|style|audio|canvas)$/.test(tag)) return;
    const c = cs(el);
    if (tag === 'img') { regImg(el, c); return; }
    if (tag === 'svg') { regSvg(el); return; }
    const kids = [...el.childNodes];
    const hasElem = kids.some(n => n.nodeType === 1), hasText = kids.some(n => n.nodeType === 3 && n.textContent.trim());
    if (hasText && hasElem) kids.forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) { const s = document.createElement('span'); s.className = 'wdx'; el.insertBefore(s, n); s.appendChild(n); } });
    if (hasBox(c)) regRect(el, c);
    if (hasText && !hasElem) { regText(el, c); return; }
    [...el.children].forEach(walk);
  }
  // kertas grid, kamera, fade
  const paper = world.querySelector(opts.paperSel || '.paper');
  if (paper) { const c = cs(paper); items.push({ kind: 'grid', name: 'paper', left: paper.offsetLeft, top: paper.offsetTop, w: paper.offsetWidth, h: paper.offsetHeight, bg: c.backgroundColor, size: c.backgroundSize, image: c.backgroundImage }); leafReaders.push(null); }
  [...world.children].forEach(ch => { if (ch !== paper) walk(ch); });
  const camChain = chain(world, stage);
  [...stage.children].forEach(el => { if (el === world.parentElement || el === world) return; const c = cs(el); if (/radial-gradient/.test(c.backgroundImage) && el.offsetWidth > 0) { items.push({ kind: 'fade', name: el.className || 'fade', w: el.offsetWidth, h: el.offsetHeight, image: c.backgroundImage }); leafReaders.push(null); } });

  // ---------- pembaca simpul per frame ----------
  const nodeReaders = nodes.map(n => {
    const e = n.el;
    return () => { const c = cs(e); const m = localM(e, c), b = blurOf(c.filter), k = clipOf(c, boxW(e), boxH(e));
      return { m: [r4(m[0]), r4(m[1]), r4(m[2]), r4(m[3]), r2(m[4]), r2(m[5])].join(','), op: c.opacity, vis: (c.display === 'none' || c.visibility === 'hidden') ? '0' : '1', blur: b ? b.map(r2).join(',') : '', clip: k ? k.map(r2).join(',') : '' }; };
  });

  window.KSTATUS = { frame: 0, total: N, done: false, error: null };
  const save = opts.save || (async (name, obj) => (await fetch('/save?name=' + name, { method: 'POST', body: JSON.stringify(obj) })).text());
  const lastN = nodes.map(() => ({})), lastL = items.map(() => ({}));
  (async () => {
    try {
      await save('static', { mode: 'dom', fps: FPS, dur: DUR, frames: N, W: OP.W || stage.offsetWidth, H: OP.H || stage.offsetHeight, title: document.title, bg: cs(stage).backgroundColor,
        nodes: nodes.map(n => ({ name: n.name, w: n.w, h: n.h })), camChain, items });
      let chunk = [], chunkNo = 0;
      for (let f = 0; f < N; f++) {
        const t = Math.min(f === 0 ? 0.001 : f / FPS, DUR);
        OP.seek(t);
        const ch = [], lf = [];
        for (let i = 0; i < nodes.length; i++) { const o = nodeReaders[i](), l = lastN[i]; for (const k in o) if (l[k] !== o[k]) { l[k] = o[k]; ch.push([i, k, o[k]]); } }
        for (let i = 0; i < items.length; i++) { if (!leafReaders[i]) continue; const o = leafReaders[i](), l = lastL[i]; for (const k in o) if (l[k] !== o[k]) { l[k] = o[k]; lf.push([i, k, o[k]]); } }
        chunk.push({ f, t, ch, lf });
        window.KSTATUS.frame = f + 1;
        if (chunk.length >= CHUNK || f === N - 1) { await save('frames_' + String(chunkNo).padStart(3, '0'), chunk); chunk = []; chunkNo++; }
      }
      window.KSTATUS.done = true; window.KSTATUS.chunks = chunkNo;
    } catch (e) { window.KSTATUS.error = String(e && e.stack || e); }
  })();
  return 'started: ' + items.length + ' items, ' + nodes.length + ' nodes, ' + N + ' frames';
};
