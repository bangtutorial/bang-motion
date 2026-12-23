// convert.js — ubah rekaman sampler (static.json + frames_*.json) menjadi ae_data.jsx untuk ae_build.jsx.
//
//   node scripts/ae/convert.js path/ke/ae/out [--audio vo.wav]
//   -> path/ke/ae/ae_data.jsx  (var KDATA = {...}; semua non-ASCII di-escape)
//
// Pemetaan (lihat references/after-effects.md untuk alasannya):
//   <g>                  -> null layer (transform dari atribut), hierarki SVG dipertahankan
//   leaf statis          -> digabung satu shape layer per parent (grup per elemen)
//   leaf animasi         -> shape layer sendiri
//   fill url(#gradient)  -> shape layer di ruang comp (path dibakar lewat CTM) + efek Gradient Ramp;
//                           rect dengan >2 stop dipecah jadi pita per pasangan stop
//   <text>               -> text layer, parent ke null grupnya
//   teks HTML            -> text layer di comp utama per kata; posisi X dihitung ulang di AE
//   view                 -> precomp, opacity 0/100 (hold) + Gaussian Blur
//   overlay div          -> solid berwarna background-color (dekorasi CSS lain tidak dibawa)
// Opacity grup SVG dikalikan ke leaf. Keyframe hanya disimpan saat view-nya terlihat.
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const OUT = path.resolve(args.find(a => !a.startsWith('--')) || path.join('ae', 'out'));
const AUDIO = (args.indexOf('--audio') >= 0 ? args[args.indexOf('--audio') + 1] : null) || 'vo.wav';
const S = JSON.parse(fs.readFileSync(path.join(OUT, 'static.json'), 'utf8'));
const FPS = S.fps, DT = 1 / FPS;
const frames = [];
fs.readdirSync(OUT).filter(f => /^frames_\d+\.json$/.test(f)).sort().forEach(f => {
  JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')).forEach(fr => frames.push(fr));
});
console.log('items', S.items.length, 'frames', frames.length);

// ---------- 1. timeline per item ----------
const TL = S.items.map(() => ({}));
for (const fr of frames) for (const [i, k, v] of fr.ch) { (TL[i][k] = TL[i][k] || []).push([fr.t, v]); }
const valAt = (i, k, t) => { const a = TL[i][k]; if (!a) return undefined; let v = a[0][1]; for (const [tt, vv] of a) { if (tt <= t + 1e-6) v = vv; else break; } return v; };
const changeTimes = (i, keys) => { const s = new Set(); keys.forEach(k => (TL[i][k] || []).forEach(([t]) => s.add(t))); return [...s].sort((a, b) => a - b); };
const isStatic = (i, keys) => keys.every(k => !TL[i][k] || TL[i][k].length <= 1);

// ---------- util ----------
const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
const r2 = n => Math.round(n * 100) / 100;
const r3 = n => Math.round(n * 1000) / 1000;
function color(str) {
  if (!str || str === 'none' || str === 'transparent') return null;
  let m = /url\(["']?#([^"')]+)/.exec(str); if (m) return { url: m[1] };
  m = /rgba?\(([^)]+)\)/.exec(str);
  if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return { rgb: [p[0] / 255, p[1] / 255, p[2] / 255], a: p.length > 3 ? p[3] : 1 }; }
  m = /^#([0-9a-f]{3,8})$/i.exec(str.trim());
  if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); return { rgb: [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255], a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 }; }
  return { rgb: [1, 1, 1], a: 1 };
}
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const applyV = (m, x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
function parseTransform(str) {
  let m = I.slice(); if (!str || str === 'none') return m;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g; let x;
  while ((x = re.exec(str))) {
    const p = x[2].split(/[\s,]+/).filter(s => s !== '').map(parseFloat); let t;
    switch (x[1]) {
      case 'matrix': t = p; break;
      case 'translate': t = [1, 0, 0, 1, p[0] || 0, p[1] || 0]; break;
      case 'scale': t = [p[0], 0, 0, p.length > 1 ? p[1] : p[0], 0, 0]; break;
      case 'rotate': { const a = p[0] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); t = [c, s, -s, c, 0, 0]; if (p.length > 2) t = mul(mul([1, 0, 0, 1, p[1], p[2]], t), [1, 0, 0, 1, -p[1], -p[2]]); break; }
      case 'skewX': t = [1, 0, Math.tan(p[0] * Math.PI / 180), 1, 0, 0]; break;
      case 'skewY': t = [1, Math.tan(p[0] * Math.PI / 180), 0, 1, 0, 0]; break;
    }
    m = mul(m, t);
  }
  return m;
}
// matriks -> {pos, rot, scale} untuk anchor (0,0); urutan AE: T·R·S (tanpa skew)
function decompose(m) {
  const sx = Math.hypot(m[0], m[1]) || 1e-9;
  const rot = Math.atan2(m[1], m[0]);
  const sy = (m[0] * m[3] - m[1] * m[2]) / sx;
  return { pos: [r2(m[4]), r2(m[5])], rot: r3(rot * 180 / Math.PI), scale: [r3(sx * 100), r3(sy * 100)] };
}

// ---------- SVG path -> subpath {v,i,o,closed} ----------
function parsePath(d) {
  const subs = []; if (!d) return subs;
  const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
  let i = 0, cmd = '', cx = 0, cy = 0, sx = 0, sy = 0, cur = null, prevC = null;
  const n = () => parseFloat(tok[i++]);
  const start = (x, y) => { cur = { v: [[x, y]], i: [[0, 0]], o: [[0, 0]], closed: false }; subs.push(cur); sx = x; sy = y; };
  const lineTo = (x, y) => { if (!cur) start(cx, cy); cur.v.push([x, y]); cur.i.push([0, 0]); cur.o.push([0, 0]); };
  const cubicTo = (x1, y1, x2, y2, x, y) => { if (!cur) start(cx, cy); const k = cur.v.length - 1; cur.o[k] = [x1 - cur.v[k][0], y1 - cur.v[k][1]]; cur.v.push([x, y]); cur.i.push([x2 - x, y2 - y]); cur.o.push([0, 0]); prevC = [x2, y2]; };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase();
    switch (cmd.toUpperCase()) {
      case 'M': { let x = n(), y = n(); if (rel) { x += cx; y += cy; } start(x, y); cx = x; cy = y; cmd = rel ? 'l' : 'L'; break; }
      case 'L': { let x = n(), y = n(); if (rel) { x += cx; y += cy; } lineTo(x, y); cx = x; cy = y; break; }
      case 'H': { let x = n(); if (rel) x += cx; lineTo(x, cy); cx = x; break; }
      case 'V': { let y = n(); if (rel) y += cy; lineTo(cx, y); cy = y; break; }
      case 'C': { let x1 = n(), y1 = n(), x2 = n(), y2 = n(), x = n(), y = n(); if (rel) { x1 += cx; y1 += cy; x2 += cx; y2 += cy; x += cx; y += cy; } cubicTo(x1, y1, x2, y2, x, y); cx = x; cy = y; break; }
      case 'S': { let x2 = n(), y2 = n(), x = n(), y = n(); if (rel) { x2 += cx; y2 += cy; x += cx; y += cy; } const x1 = prevC ? 2 * cx - prevC[0] : cx, y1 = prevC ? 2 * cy - prevC[1] : cy; cubicTo(x1, y1, x2, y2, x, y); cx = x; cy = y; break; }
      case 'Q': { let qx = n(), qy = n(), x = n(), y = n(); if (rel) { qx += cx; qy += cy; x += cx; y += cy; } cubicTo(cx + 2 / 3 * (qx - cx), cy + 2 / 3 * (qy - cy), x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), x, y); cx = x; cy = y; break; }
      case 'T': { let x = n(), y = n(); if (rel) { x += cx; y += cy; } cubicTo(cx, cy, x, y, x, y); cx = x; cy = y; break; }
      case 'A': { n(); n(); n(); n(); n(); let x = n(), y = n(); if (rel) { x += cx; y += cy; } lineTo(x, y); cx = x; cy = y; break; }
      case 'Z': { if (cur) { cur.closed = true; cur = null; } cx = sx; cy = sy; break; }
      default: i++;
    }
    if (!/^[CSQcsq]$/.test(cmd)) prevC = null;
  }
  return subs;
}
const pointsPath = (pts, closed) => { const p = (pts || '').trim().split(/[\s,]+/).map(parseFloat); const v = []; for (let k = 0; k + 1 < p.length; k += 2) v.push([p[k], p[k + 1]]); return v.length ? [{ v, i: v.map(() => [0, 0]), o: v.map(() => [0, 0]), closed }] : []; };
const K = 0.5522847498;
const ellipsePath = (cx, cy, rx, ry) => [{ v: [[cx + rx, cy], [cx, cy + ry], [cx - rx, cy], [cx, cy - ry]], i: [[0, -ry * K], [rx * K, 0], [0, ry * K], [-rx * K, 0]], o: [[0, ry * K], [-rx * K, 0], [0, -ry * K], [rx * K, 0]], closed: true }];
const rectPath = (x, y, w, h) => [{ v: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], i: [[0, 0], [0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0], [0, 0]], closed: true }];
// Geometri ruang comp dijepit hanya bila ekstrem (AE tidak merender koordinat puluhan ribu px).
// Jangan dijepit ke tepi frame: pegangan Bezier tidak ikut dijepit sehingga kurva jadi baji.
const CLAMP = [-12000, 12000 + S.W, -12000, 12000 + S.H];
const clampPt = p => [Math.min(CLAMP[1], Math.max(CLAMP[0], p[0])), Math.min(CLAMP[3], Math.max(CLAMP[2], p[1]))];
const xformPath = (subs, m) => subs.map(s => ({ v: s.v.map(p => clampPt(apply(m, p[0], p[1])).map(r2)), i: s.i.map(p => applyV(m, p[0], p[1]).map(r2)), o: s.o.map(p => applyV(m, p[0], p[1]).map(r2)), closed: s.closed }));
const roundPath = subs => subs.map(s => ({ v: s.v.map(p => p.map(r2)), i: s.i.map(p => p.map(r2)), o: s.o.map(p => p.map(r2)), closed: s.closed }));
const scaleSubs = (subs, k) => k === 1 ? subs : subs.map(s => ({ v: s.v.map(p => [p[0] * k, p[1] * k]), i: s.i.map(p => [p[0] * k, p[1] * k]), o: s.o.map(p => [p[0] * k, p[1] * k]), closed: s.closed }));

// ---------- 2. hierarki ----------
const items = S.items;
const els = items.map((it, i) => ({ ...it, idx: i })).filter(it => it.kind === 'el');
const byIdx = {}; els.forEach(e => byIdx[e.idx] = e);
const children = {}; els.forEach(e => { (children[e.parent] = children[e.parent] || []).push(e); });
const geomKeys = { rect: ['x', 'y', 'width', 'height', 'rx', 'ry'], circle: ['cx', 'cy', 'r'], ellipse: ['cx', 'cy', 'rx', 'ry'], path: ['d'], polyline: ['points'], polygon: ['points'], line: ['x1', 'y1', 'x2', 'y2'], text: ['x', 'y', 'text', 'fs'], g: [] };
const ancestors = e => { const a = []; let p = e.parent; while (p >= 0) { a.push(byIdx[p]); p = byIdx[p].parent; } return a; };
const localM = (e, t) => parseTransform(valAt(e.idx, 'transform', t));
const ctmAt = (e, t) => { let m = localM(e, t); for (const a of ancestors(e)) m = mul(localM(a, t), m); return m; };
const groupOpacityAt = (e, t) => { let o = 1; for (const a of ancestors(e)) o *= num(valAt(a.idx, 'opacity', t) ?? '1'); return o; };
const nameOf = e => e.id || (e.tag + '_' + e.idx);
const parentName = e => e.parent >= 0 ? nameOf(byIdx[e.parent]) : null;

function localGeom(e, t) {
  const g = k => valAt(e.idx, k, t);
  switch (e.tag) {
    case 'rect': return { subs: rectPath(num(g('x')), num(g('y')), num(g('width')), num(g('height'))), rect: [num(g('x')), num(g('y')), num(g('width')), num(g('height')), num(g('rx'))] };
    case 'circle': { const r = num(g('r')); return { subs: ellipsePath(num(g('cx')), num(g('cy')), r, r), ellipse: [num(g('cx')), num(g('cy')), r, r] }; }
    case 'ellipse': return { subs: ellipsePath(num(g('cx')), num(g('cy')), num(g('rx')), num(g('ry'))), ellipse: [num(g('cx')), num(g('cy')), num(g('rx')), num(g('ry'))] };
    case 'path': return { subs: parsePath(g('d')) };
    case 'polyline': return { subs: pointsPath(g('points'), false) };
    case 'polygon': return { subs: pointsPath(g('points'), true) };
    case 'line': return { subs: [{ v: [[num(g('x1')), num(g('y1'))], [num(g('x2')), num(g('y2'))]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], closed: false }] };
  }
  return { subs: [] };
}
function bboxOf(e, t) {
  const subs = localGeom(e, t).subs; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  subs.forEach(s => s.v.forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }));
  if (x0 > x1) return { x: 0, y: 0, w: 1, h: 1 };
  return { x: x0, y: y0, w: x1 - x0 || 1, h: y1 - y0 || 1 };
}
// Grup dengan koordinat anak raksasa (bintang di +-40000): null diskalakan 1/10, geometri anak dibagi 10.
const GROUP_DIV = {};
els.filter(e => e.tag === 'g').forEach(g => {
  let mx = 0;
  (children[g.idx] || []).forEach(c => {
    if (c.tag === 'g') return;
    const f = color(valAt(c.idx, 'fill', 0)); if (f && f.url) return;   // leaf gradient dibakar di ruang comp, tidak ikut hitung
    localGeom(c, 0).subs.forEach(s => s.v.forEach(p => { mx = Math.max(mx, Math.abs(p[0]), Math.abs(p[1])); }));
  });
  if (mx > 15000) GROUP_DIV[nameOf(g)] = 10;
});
const coordScaleOf = e => ancestors(e).reduce((k, a) => k / (GROUP_DIV[nameOf(a)] || 1), 1);
// clipPath: ambil dari elemen sendiri atau leluhur; geometri dalam ruang user elemen yang memakainya
function clipSpec(e) {
  const holder = [e].concat(ancestors(e)).find(a => a.clip);
  if (!holder) return null;
  const m = /url\(["']?#([^"')]+)/.exec(holder.clip); const def = m && S.clips && S.clips[m[1]];
  if (!def || !def.length) return null;
  const c = def[0], a = c.attrs;
  if (c.tag === 'circle') return { ellipse: [num(a.cx), num(a.cy), num(a.r), num(a.r)] };
  if (c.tag === 'ellipse') return { ellipse: [num(a.cx), num(a.cy), num(a.rx), num(a.ry)] };
  if (c.tag === 'rect') return { rect: [num(a.x), num(a.y), num(a.width), num(a.height)] };
  return null;
}
function leafTimes(e, keys) {
  const s = new Set(changeTimes(e.idx, keys));
  ancestors(e).forEach(a => changeTimes(a.idx, ['opacity']).forEach(t => s.add(t)));
  return [...s].sort((a, b) => a - b);
}
// Interval terlihat view yang sedang diproses; keyframe di luar interval dibuang.
let CUR_INTERVALS = null;
const inView = t => !CUR_INTERVALS || CUR_INTERVALS.some(([a, b]) => t >= a - DT * 1.5 && t <= b + DT * 1.5);
// keyframe "nilai lama" satu frame sebelum tiap perubahan -> tidak ada interpolasi panjang
function keys(times, fn) {
  if (CUR_INTERVALS) { const s = new Set(times); CUR_INTERVALS.forEach(([a, b]) => { s.add(r3(a)); s.add(r3(b)); }); times = [...s].sort((a, b) => a - b); }
  const out = []; let prev = null;
  for (const t of times) {
    const v = fn(t);
    if (!inView(t)) { prev = [t, v]; continue; }
    if (prev !== null && t - prev[0] > DT * 1.5) out.push([r3(Math.max(t - DT, prev[0])), prev[1]]);
    out.push([r3(t), v]); prev = [t, v];
  }
  if (!out.length && prev) out.push([0, fn(times[0])]);
  return out;
}
function visibleIntervals(viewIdx) {
  const ks = TL[viewIdx].off || [[0, '0']]; const iv = []; let open = null;
  for (const [t, v] of ks) { if (v === '0' && open === null) open = t; if (v === '1' && open !== null) { iv.push([open, t]); open = null; } }
  if (open !== null) iv.push([open, S.dur]);
  return iv;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Buang keyframe di TENGAH deretan nilai sama; yang terakhir sebelum perubahan harus tetap ada.
const compact = ks => { const o = []; for (let i = 0; i < ks.length; i++) { const p = i > 0 && same(ks[i - 1][1], ks[i][1]), n = i < ks.length - 1 && same(ks[i + 1][1], ks[i][1]); if (p && n) continue; o.push(ks[i]); } return o; };

// ---------- 3. layer per view ----------
const grads = {}; items.forEach((it, i) => { if (it.kind === 'grad') grads[it.id] = { ...it, idx: i }; });
function gradientSpec(g, e, t, m) {
  const stops = g.offsets.map((_, k) => ({ off: num(g.offsets[k]), c: color(valAt(g.idx, 'c' + k, t)) || { rgb: [0, 0, 0], a: 1 }, o: num(valAt(g.idx, 'o' + k, t) ?? '1') }));
  const first = stops[0], last = stops[stops.length - 1];
  const bboxUnits = (g.attrs.gradientUnits || 'objectBoundingBox') === 'objectBoundingBox';
  const bb = bboxUnits ? bboxOf(e, t) : null;
  const P = (x, y) => bboxUnits ? apply(m, bb.x + x * bb.w, bb.y + y * bb.h) : apply(m, x, y);
  if (g.type === 'lineargradient') {
    const x1 = num(g.attrs.x1 ?? 0), y1 = num(g.attrs.y1 ?? 0), x2 = num(g.attrs.x2 ?? (bboxUnits ? 1 : 0)), y2 = num(g.attrs.y2 ?? 0);
    return { shape: 1, start: P(x1, y1).map(r2), end: P(x2, y2).map(r2), c0: first.c.rgb, c1: last.c.rgb, a0: first.c.a * first.o, a1: last.c.a * last.o };
  }
  const cx = num(g.attrs.cx ?? .5), cy = num(g.attrs.cy ?? .5), r = num(g.attrs.r ?? .5);
  return { shape: 2, start: P(cx, cy).map(r2), end: P(cx + r, cy).map(r2), c0: first.c.rgb, c1: last.c.rgb, a0: first.c.a * first.o, a1: last.c.a * last.o };
}
function padSubs(subs, n) { const o = subs.slice(); while (o.length < n) o.push({ v: [[0, 0], [0, 0]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], closed: false }); return o; }
function styleAt(e, t) { return { fill: color(valAt(e.idx, 'fill', t)), stroke: color(valAt(e.idx, 'stroke', t)), sw: num(valAt(e.idx, 'sw', t) ?? '1'), op: num(valAt(e.idx, 'opacity', t) ?? '1') }; }

// Peta font web -> nama PostScript AE. Tambah entri sesuai font proyek; fallback Arial.
const FONT_MAP = {
  'Plus Jakarta Sans|800': 'PlusJakartaSans-ExtraBold', 'Plus Jakarta Sans|700': 'PlusJakartaSans-Bold', 'Unbounded|900': 'Unbounded-Black',
  'Inter|700': 'Inter-Bold', 'Inter|800': 'Inter-ExtraBold', 'Inter|900': 'Inter-Black', 'Montserrat|700': 'Montserrat-Bold', 'Montserrat|800': 'Montserrat-ExtraBold', 'Montserrat|900': 'Montserrat-Black',
  'Poppins|700': 'Poppins-Bold', 'Poppins|800': 'Poppins-ExtraBold', 'Bebas Neue|400': 'BebasNeue-Regular', 'Anton|400': 'Anton-Regular', 'Oswald|700': 'Oswald-Bold'
};
const ARIAL_ONLY = args.includes('--arial');
const fontPS = (ff, fw) => ARIAL_ONLY ? (num(fw) >= 800 ? 'Arial-Black' : 'Arial-BoldMT') : (FONT_MAP[ff + '|' + fw] || FONT_MAP[ff + '|700'] || (num(fw) >= 700 ? 'Arial-BoldMT' : 'ArialMT'));
const tracking = (ls, fs) => (ls === 'normal' || !ls) ? 0 : Math.round(num(ls) / fs * 1000);

const views = [];
for (const v of S.views) {
  const vi = items.findIndex(it => it.kind === 'view' && it.id === v);
  CUR_INTERVALS = visibleIntervals(vi);
  const layers = [];
  const roots = els.filter(e => e.view === v && e.parent === -1);
  function emitLeaf(e) {
    const st0 = styleAt(e, 0);
    const clip = clipSpec(e);
    if (e.tag === 'text') {
      const times = leafTimes(e, ['x', 'y', 'text', 'fill', 'opacity', 'transform', 'fs']);
      const tsk = coordScaleOf(e);   // ikut skala grup GROUP_DIV bila ada
      layers.push({ kind: 'text', name: nameOf(e), parentName: parentName(e), font: fontPS((valAt(e.idx, 'ff', 0) || '').split(',')[0].replace(/["']/g, '').trim(), valAt(e.idx, 'fw', 0)),
        size: r2(num(valAt(e.idx, 'fs', 0)) * tsk), tracking: tracking(valAt(e.idx, 'ls', 0), num(valAt(e.idx, 'fs', 0))), anchor: valAt(e.idx, 'text-anchor', 0) || 'start',
        color: (st0.fill && st0.fill.rgb) || [1, 1, 1],
        text: compact(keys(changeTimes(e.idx, ['text']), t => valAt(e.idx, 'text', t))),
        pos: compact(keys(changeTimes(e.idx, ['x', 'y']), t => [r2(num(valAt(e.idx, 'x', t)) * tsk), r2(num(valAt(e.idx, 'y', t)) * tsk)])),
        xf: compact(keys(changeTimes(e.idx, ['transform']), t => decompose(localM(e, t)))),
        opacity: compact(keys(times, t => r3(styleAt(e, t).op * groupOpacityAt(e, t) * (st0.fill ? st0.fill.a : 1) * 100))) });
      return;
    }
    const gk = geomKeys[e.tag] || [];
    const gradId = st0.fill && st0.fill.url;
    if (gradId && grads[gradId]) {
      const g = grads[gradId];
      const times = new Set(leafTimes(e, gk.concat(['opacity'])));
      ancestors(e).forEach(a => changeTimes(a.idx, ['transform']).forEach(t => times.add(t)));
      changeTimes(e.idx, ['transform']).forEach(t => times.add(t));
      changeTimes(g.idx, Object.keys(TL[g.idx])).forEach(t => times.add(t));
      const T = [...times].sort((a, b) => a - b);
      const userSpace = (g.attrs.gradientUnits || 'objectBoundingBox') === 'userSpaceOnUse';
      const x1 = num(g.attrs.x1 ?? 0), y1 = num(g.attrs.y1 ?? 0), x2 = num(g.attrs.x2 ?? 0), y2 = num(g.attrs.y2 ?? 0);
      const axisAligned = g.type === 'lineargradient' && userSpace && (x1 === x2 || y1 === y2);
      if (e.tag === 'rect' && axisAligned) {
        // Rect + gradient linear searah sumbu (langit, laut): SOLID seukuran comp + Gradient Ramp + mask pita
        // per pasangan stop, semua dalam koordinat comp per frame. Solid+Ramp = pemakaian kanonik AE:
        // mulus (tanpa strip), ringan (satu raster per pita), dan tidak bergantung buffer shape layer.
        const n = g.offsets.length, vertical = x1 === x2;
        const offs = g.offsets.map(num);
        const at = o => vertical ? y1 + o * (y2 - y1) : x1 + o * (x2 - x1);
        const stopC = (si, t) => { const c = color(valAt(g.idx, 'c' + si, t)) || { rgb: [0, 0, 0], a: 1 }; return { rgb: c.rgb, a: c.a * num(valAt(g.idx, 'o' + si, t) ?? '1') }; };
        const M = 200;   // margin di luar frame
        const bandRectAt = (k, t) => {
          const R = localGeom(e, t).rect, m = ctmAt(e, t);
          const a = at(offs[k]), b = at(offs[k + 1]);
          let lo = Math.min(a, b), hi = Math.max(a, b);
          const edgeLo = vertical ? R[1] : R[0], edgeHi = vertical ? R[1] + R[3] : R[0] + R[2];
          if (k === 0) lo = Math.min(lo, edgeLo); if (k === n - 2) hi = Math.max(hi, edgeHi);
          lo = Math.max(lo, edgeLo); hi = Math.min(hi, edgeHi);
          // pita dalam koordinat comp (transform uniform + translasi: tetap axis-aligned)
          const p0 = apply(m, vertical ? R[0] : lo, vertical ? lo : R[1]), p1 = apply(m, vertical ? R[0] + R[2] : hi, vertical ? hi : R[1] + R[3]);
          const X0 = Math.max(-M, Math.min(p0[0], p1[0])), X1 = Math.min(S.W + M, Math.max(p0[0], p1[0]));
          const Y0 = Math.max(-M, Math.min(p0[1], p1[1])), Y1 = Math.min(S.H + M, Math.max(p0[1], p1[1]));
          const pa = apply(m, vertical ? x1 : a, vertical ? a : y1), pb = apply(m, vertical ? x1 : b, vertical ? b : y1);
          return { rect: [r2(X0), r2(Y0), r2(Math.max(0, X1 - X0)), r2(Math.max(0, Y1 - Y0))], pa: pa.map(r2), pb: pb.map(r2) };
        };
        for (let k = 0; k < n - 1; k++) {
          layers.push({ kind: 'gsolid', name: nameOf(e) + '_band' + k,
            mask: compact(keys(T, t => bandRectAt(k, t).rect)),
            ramp: compact(keys(T, t => { const b = bandRectAt(k, t), A = stopC(k, t), B = stopC(k + 1, t); return { shape: 1, start: b.pa, end: b.pb, c0: A.rgb.map(r3), c1: B.rgb.map(r3) }; })),
            opacity: compact(keys(T, t => { const A = stopC(k, t), B = stopC(k + 1, t); return r3(styleAt(e, t).op * groupOpacityAt(e, t) * Math.max(A.a, B.a) * 100); })) });
        }
        return;
      }
      const nSub = Math.max(...T.map(t => localGeom(e, t).subs.length), 1);
      const lastAlpha = (() => { const li = g.offsets.length - 1; const c = color(valAt(g.idx, 'c' + li, 0)) || { a: 1 }; return c.a * num(valAt(g.idx, 'o' + li, 0) ?? '1'); })();
      if (g.type === 'radialgradient' && lastAlpha < 0.05) {
        // GLOW (warna -> transparan): Gradient Ramp tidak punya alpha. Solid besar + mask ellipse
        // ber-feather (tanpa blur: blur dipotong buffer layer dan sangat lambat).
        layers.push({ kind: 'glow', name: nameOf(e), color: gradientSpec(g, e, 0, ctmAt(e, 0)).c0.map(r3),
          circle: compact(keys(T, t => { const s = gradientSpec(g, e, t, ctmAt(e, t)); const r = Math.hypot(s.end[0] - s.start[0], s.end[1] - s.start[1]); return [r2(s.start[0]), r2(s.start[1]), r2(r)]; })),
          opacity: compact(keys(T, t => { const s = gradientSpec(g, e, t, ctmAt(e, t)); return r3(styleAt(e, t).op * groupOpacityAt(e, t) * s.a0 * 100); })) });
        return;
      }
      layers.push({ kind: 'gshape', name: nameOf(e), clip, parentName: parentName(e), tag: e.tag,
        path: compact(keys(T, t => padSubs(xformPath(localGeom(e, t).subs, ctmAt(e, t)), nSub))),
        ramp: compact(keys(T, t => { const s = gradientSpec(g, e, t, ctmAt(e, t)); return { shape: s.shape, start: s.start, end: s.end, c0: s.c0.map(r3), c1: s.c1.map(r3) }; })),
        opacity: compact(keys(T, t => { const s = gradientSpec(g, e, t, ctmAt(e, t)); return r3(styleAt(e, t).op * groupOpacityAt(e, t) * Math.max(s.a0, s.a1) * 100); })) });
      return;
    }
    const styleKeys = ['fill', 'stroke', 'sw', 'opacity', 'dashoffset'];
    const staticLeaf = isStatic(e.idx, gk.concat(styleKeys, ['transform'])) && ancestors(e).every(a => isStatic(a.idx, ['opacity']));
    const nonScaling = e.vfx === 'non-scaling-stroke';
    const times = leafTimes(e, gk.concat(styleKeys));
    const csk = coordScaleOf(e);
    const lay = { kind: 'shape', name: nameOf(e), parentName: parentName(e), tag: e.tag, static: staticLeaf, clip,
      linecap: e.linecap, linejoin: e.linejoin, dash: e.dasharray && e.dasharray !== '0' ? e.dasharray : null,
      xf: compact(keys(changeTimes(e.idx, ['transform']), t => decompose(localM(e, t)))),
      fill: st0.fill && !st0.fill.url ? compact(keys(changeTimes(e.idx, ['fill']), t => { const c = color(valAt(e.idx, 'fill', t)); return c && c.rgb ? c.rgb.map(r3) : [0, 0, 0]; })) : null,
      fillOp: st0.fill && !st0.fill.url ? compact(keys(changeTimes(e.idx, ['fill']), t => { const c = color(valAt(e.idx, 'fill', t)); return c && c.rgb ? r3(c.a * 100) : 0; })) : null,
      stroke: st0.stroke ? compact(keys(changeTimes(e.idx, ['stroke']), t => { const c = color(valAt(e.idx, 'stroke', t)); return c && c.rgb ? c.rgb.map(r3) : [0, 0, 0]; })) : null,
      strokeOp: st0.stroke ? compact(keys(changeTimes(e.idx, ['stroke']), t => { const c = color(valAt(e.idx, 'stroke', t)); return c && c.rgb ? r3(c.a * 100) : 0; })) : null,
      sw: st0.stroke ? (nonScaling
        ? compact(keys([...new Set(changeTimes(e.idx, ['sw']).concat(...ancestors(e).map(a => changeTimes(a.idx, ['transform']))))].sort((a, b) => a - b), t => { const m = ctmAt(e, t); const s = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1; return r3(num(valAt(e.idx, 'sw', t)) / s); }))
        : compact(keys(changeTimes(e.idx, ['sw']), t => r3(num(valAt(e.idx, 'sw', t)) * csk)))) : null,
      opacity: compact(keys(times, t => r3(styleAt(e, t).op * groupOpacityAt(e, t) * 100))) };
    if (e.tag === 'circle' || e.tag === 'ellipse') lay.ellipse = compact(keys(changeTimes(e.idx, gk), t => localGeom(e, t).ellipse.map(v => r2(v * csk))));
    else if (e.tag === 'rect') lay.rect = compact(keys(changeTimes(e.idx, gk), t => localGeom(e, t).rect.map(v => r2(v * csk))));
    else { const T = changeTimes(e.idx, gk); const nSub = Math.max(...T.map(t => localGeom(e, t).subs.length), 1); lay.path = compact(keys(T, t => padSubs(roundPath(scaleSubs(localGeom(e, t).subs, csk)), nSub))); }
    if (lay.dash && TL[e.idx].dashoffset) {   // draw-on lewat dashoffset -> Trim Paths End
      const L = num(lay.dash.split(/[\s,]+/)[0]);
      lay.trim = compact(keys(changeTimes(e.idx, ['dashoffset']), t => r3((1 - num(valAt(e.idx, 'dashoffset', t)) / L) * 100)));
      lay.dash = null;
    }
    layers.push(lay);
  }
  function emitGroup(e) {
    // geometri anak dibagi D (coordScaleOf), jadi null-nya diskalakan x D (mis. 1000 %) agar netral
    const us = GROUP_DIV[nameOf(e)] || 1;
    layers.push({ kind: 'null', name: nameOf(e), parentName: parentName(e), xf: compact(keys(changeTimes(e.idx, ['transform']), t => { const d = decompose(localM(e, t)); if (us !== 1) d.scale = d.scale.map(s => r3(s * us)); return d; })) });
    (children[e.idx] || []).forEach(c => c.tag === 'g' ? emitGroup(c) : emitLeaf(c));
  }
  roots.forEach(r => r.tag === 'g' ? emitGroup(r) : emitLeaf(r));
  // gabungkan leaf statis bersaudara jadi satu layer
  const merged = []; let bucket = null;
  for (const l of layers) {
    if (l.kind === 'shape' && l.static && !l.trim) {
      if (bucket && bucket.parentName === l.parentName) { bucket.groups.push(l); continue; }
      bucket = { kind: 'shapes', name: (l.parentName || v) + '_static_' + merged.length, parentName: l.parentName, groups: [l] };
      merged.push(bucket); continue;
    }
    bucket = null; merged.push(l);
  }
  const vis = compact(keys(changeTimes(vi, ['off']), t => valAt(vi, 'off', t) === '1' ? 0 : 100));
  const blur = compact(keys(changeTimes(vi, ['filter']), t => { const m = /blur\(([\d.]+)px\)/.exec(valAt(vi, 'filter', t) || ''); return m ? r2(num(m[1]) * 2.5) : 0; }));
  views.push({ id: v, layers: merged, visible: vis, blur });
  console.log('view', v, 'layers', merged.length, 'from', layers.length, 'divisor', Object.keys(GROUP_DIV).join(',') || '-');
}
CUR_INTERVALS = null;

// ---------- 4. teks HTML & overlay ----------
const parseCssMatrix = s => { const m = /matrix\(([^)]+)\)/.exec(s || ''); return m ? m[1].split(',').map(parseFloat) : I.slice(); };
const units = [];
items.forEach((u, i) => {
  if (u.kind !== 'unit') return;
  const sib = items.filter(it => it.kind === 'unit' && it.container === u.container);
  const y0 = Math.min(...sib.map(s => s.y)), y1 = Math.max(...sib.map(s => s.y + s.h));
  const cC = [u.contLeft + u.contW / 2, (y0 + y1) / 2];
  const sC = [u.x + u.w / 2, u.y + u.h / 2];
  const right = u.align === 'right';
  units.push({ kind: 'htext', name: u.container + ':' + u.text0.slice(0, 12), font: fontPS(u.ff, u.fw), size: u.fs, tracking: tracking(u.ls, u.fs),
    color: (color(u.color) || { rgb: [1, 1, 1] }).rgb, right, w: u.w, h: u.h, asc: u.asc,
    container: u.container, centered: u.contAlign === 'center', contLeft: r2(u.contLeft), gap: r2(0.26 * u.fs),
    rest: sC.map(r2), anchorLocal: [right ? -u.w / 2 : u.w / 2, u.h / 2 - u.asc],
    text: compact(keys(changeTimes(i, ['text']), t => valAt(i, 'text', t))),
    xf: compact(keys(changeTimes(i, ['tC', 'tS']), t => {
      const Mc = parseCssMatrix(valAt(i, 'tC', t)), Ms = parseCssMatrix(valAt(i, 'tS', t));
      const about = (M, c) => mul(mul([1, 0, 0, 1, c[0], c[1]], M), [1, 0, 0, 1, -c[0], -c[1]]);
      const M = mul(about(Mc, cC), about(Ms, sC));
      const d = decompose(M); const p = apply(M, sC[0], sC[1]);
      return { pos: [r2(p[0] - sC[0]), r2(p[1] - sC[1])], rot: d.rot, scale: d.scale };
    })),
    opacity: compact(keys(changeTimes(i, ['op', 'vis']), t => r3(num(valAt(i, 'op', t)) * (valAt(i, 'vis', t) === '0' ? 0 : 1) * 100))),
    blur: compact(keys(changeTimes(i, ['filter']), t => { const m = /blur\(([\d.]+)px\)/.exec(valAt(i, 'filter', t) || ''); return m ? r2(num(m[1]) * 2.5) : 0; })) });
});
const overlays = [];
items.forEach((o, i) => {
  if (o.kind !== 'overlay') return;
  const bg = color(o.bg0) || { rgb: [0, 0, 0], a: 0 };
  overlays.push({ id: o.id, left: o.left, top: o.top, w: o.w, h: o.h, bg: bg.rgb || [0, 0, 0], bgA: bg.rgb ? bg.a : 0,
    opacity: compact(keys(changeTimes(i, ['opacity', 'bg']), t => { const c = color(valAt(i, 'bg', t)) || bg; return r3(num(valAt(i, 'opacity', t) ?? '1') * (c.rgb ? c.a : 0) * 100); })),
    xf: compact(keys(changeTimes(i, ['transform']), t => decompose(parseCssMatrix(valAt(i, 'transform', t))))),
    blur: compact(keys(changeTimes(i, ['filter']), t => { const m = /blur\(([\d.]+)px\)/.exec(valAt(i, 'filter', t) || ''); return m ? r2(num(m[1]) * 2.5) : 0; })) });
});

const bg = color(S.bg) || { rgb: [0, 0, 0] };
const KDATA = { name: (S.title || 'Motion').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60), fps: FPS, dur: S.dur, W: S.W, H: S.H, bg: bg.rgb, views, units, overlays, audio: AUDIO };
const js = 'var KDATA = ' + JSON.stringify(KDATA).replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + ';\n';
const outFile = path.join(OUT, '..', 'ae_data.jsx');
fs.writeFileSync(outFile, js);
let nk = 0; JSON.stringify(KDATA, (k, v) => { if (Array.isArray(v) && v.length && Array.isArray(v[0]) && typeof v[0][0] === 'number' && v[0].length === 2) nk += v.length; return v; });
console.log('written', outFile, (js.length / 1048576).toFixed(1), 'MB; units', units.length, '; overlays', overlays.length, '; ~keyframe entries', nk);
