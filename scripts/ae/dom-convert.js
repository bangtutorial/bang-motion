// dom-convert.js — ubah rekaman dom-sampler.js (static.json + frames_*.json) menjadi ae_data.jsx untuk dom_build.jsx.
//
//   node scripts/ae/dom-convert.js proyek/ae/out [--audio vo.wav] [--arial]
//
// Pemetaan:
//   #world (rantai kamera)      -> matriks kamera per frame (dom_build: kamera 3D atau null 2D)
//   <img>                       -> footage (path relatif proyek), skala natural dilipat ke matriks; multiply, drop-shadow, grayscale
//   kotak (bg/border/shadow)    -> shape layer Rect (fill, stroke, roundness) + Drop Shadow
//   teks                        -> text layer (point text untuk satu baris; box text untuk multi-baris), font dari FONT_MAP
//   svg leaf                    -> shape layer; transform atribut -> transform grup; clip svg -> mask
//   .paper                      -> grid (Repeater), .fade -> solid putih + mask ellipse feather
// Semua matriks dunia = produk rantai simpul; keyframe hanya di waktu perubahan (+ penahan 1 frame sebelumnya).
'use strict';
const fs = require('fs');
const path = require('path');
const args = process.argv.slice(2);
const OUT = path.resolve(args.find(a => !a.startsWith('--')) || path.join('ae', 'out'));
const AUDIO = (args.indexOf('--audio') >= 0 ? args[args.indexOf('--audio') + 1] : null) || 'vo.wav';
const ARIAL_ONLY = args.includes('--arial');
const S = JSON.parse(fs.readFileSync(path.join(OUT, 'static.json'), 'utf8'));
if (S.mode !== 'dom') throw new Error('rekaman bukan mode dom (pakai convert.js untuk sampler.js)');
const FPS = S.fps, DT = 1 / FPS;
const frames = [];
fs.readdirSync(OUT).filter(f => /^frames_\d+\.json$/.test(f)).sort().forEach(f => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8')).forEach(fr => frames.push(fr)));
console.log('nodes', S.nodes.length, 'items', S.items.length, 'frames', frames.length);

// ---------- timeline per simpul & per leaf ----------
const TN = S.nodes.map(() => ({})), TLf = S.items.map(() => ({}));
for (const fr of frames) {
  for (const [i, k, v] of fr.ch) (TN[i][k] = TN[i][k] || []).push([fr.t, v]);
  for (const [i, k, v] of (fr.lf || [])) (TLf[i][k] = TLf[i][k] || []).push([fr.t, v]);
}
const valOf = (T, k, t) => { const a = T[k]; if (!a) return undefined; let v = a[0][1]; for (const [tt, vv] of a) { if (tt <= t + 1e-6) v = vv; else break; } return v; };
const timesOf = (T, ks) => { const s = new Set(); (ks || Object.keys(T)).forEach(k => (T[k] || []).forEach(([t]) => s.add(t))); return s; };

// ---------- util ----------
const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
const r2 = n => Math.round(n * 100) / 100, r3 = n => Math.round(n * 1000) / 1000;
function color(str) {
  if (!str || str === 'none' || str === 'transparent') return null;
  let m = /rgba?\(([^)]+)\)/.exec(str);
  if (m) { const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return { rgb: [p[0] / 255, p[1] / 255, p[2] / 255].map(r3), a: p.length > 3 ? p[3] : 1 }; }
  m = /^#([0-9a-f]{3,8})$/i.exec(str.trim());
  if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h.slice(0, 6), 16); return { rgb: [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(r3), a: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 }; }
  return null;
}
const I = [1, 0, 0, 1, 0, 0];
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const apply = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const parseM = s => s ? s.split(',').map(parseFloat) : I.slice();
function decompose(m) {
  const sx = Math.hypot(m[0], m[1]) || 1e-9, rot = Math.atan2(m[1], m[0]), sy = (m[0] * m[3] - m[1] * m[2]) / sx;
  return { pos: [r2(m[4]), r2(m[5])], rot: r3(rot * 180 / Math.PI), scale: [r3(sx * 100), r3(sy * 100)] };
}
function parseSvgTransform(str) {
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
// SVG path -> subpath (disalin dari convert.js)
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
  return subs.map(s => ({ v: s.v.map(p => p.map(r2)), i: s.i.map(p => p.map(r2)), o: s.o.map(p => p.map(r2)), closed: s.closed }));
}
const K = 0.5522847498;
const ellipsePath = (cx, cy, rx, ry) => [{ v: [[cx + rx, cy], [cx, cy + ry], [cx - rx, cy], [cx, cy - ry]], i: [[0, -ry * K], [rx * K, 0], [0, ry * K], [-rx * K, 0]], o: [[0, ry * K], [-rx * K, 0], [0, -ry * K], [rx * K, 0]], closed: true }];
const pointsPath = (pts, closed) => { const p = (pts || '').trim().split(/[\s,]+/).map(parseFloat); const v = []; for (let k = 0; k + 1 < p.length; k += 2) v.push([p[k], p[k + 1]]); return v.length ? [{ v, i: v.map(() => [0, 0]), o: v.map(() => [0, 0]), closed }] : []; };

// keyframe: nilai lama satu frame sebelum tiap perubahan, buang tengah deretan sama
function keys(times, fn) {
  const T = [...times].sort((a, b) => a - b); const out = []; let prev = null;
  for (const t of T) { const v = fn(t); if (prev !== null && t - prev[0] > DT * 1.5) out.push([r3(Math.max(t - DT, prev[0])), prev[1]]); out.push([r3(t), v]); prev = [t, v]; }
  if (!out.length) out.push([0, fn(0)]);
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const compact = ks => { const o = []; for (let i = 0; i < ks.length; i++) { const p = i > 0 && same(ks[i - 1][1], ks[i][1]), n = i < ks.length - 1 && same(ks[i + 1][1], ks[i][1]); if (p && n) continue; o.push(ks[i]); } return o; };

// ---------- rantai -> keadaan dunia ----------
function chainTimes(chain) { const s = new Set([0]); chain.forEach(i => timesOf(TN[i]).forEach(t => s.add(t))); return s; }
function stateAt(chain, t) {
  let m = I.slice(), op = 1, vis = 1, blur = [0, 0], clip = null, off = [0, 0];   // off: translasi leaf -> simpul (untuk clip)
  for (let k = 0; k < chain.length; k++) {
    const i = chain[k], T = TN[i];
    const lm = parseM(valOf(T, 'm', t));
    m = mul(lm, m);
    op *= num(valOf(T, 'op', t) ?? '1');
    if (valOf(T, 'vis', t) === '0') vis = 0;
    const b = valOf(T, 'blur', t); if (b) { const p = b.split(',').map(parseFloat); blur = [Math.max(blur[0], p[0]), Math.max(blur[1], p[1])]; }
    const c = valOf(T, 'clip', t);
    if (c && !clip) { const p = c.split(',').map(parseFloat); const W = S.nodes[i].w, H = S.nodes[i].h; clip = [p[0] - off[0], p[1] - off[1], W - p[2] - off[0], H - p[3] - off[1]]; }   // x0,y0,x1,y1 di ruang leaf
    off = [off[0] + lm[4], off[1] + lm[5]];
  }
  return { m, op, vis, blur, clip };
}
const blurKeys = (times, chain) => compact(keys(times, t => { const s = stateAt(chain, t); return [r2(Math.max(s.blur[0], s.blur[1]) * 2.5), s.blur[0] > s.blur[1] * 1.5 ? 2 : (s.blur[1] > s.blur[0] * 1.5 ? 3 : 1)]; }));
// mask dalam RUANG LAYER: bila layer punya matriks tambahan `post` (teks: baseline; foto: skala natural + border),
// kotak clip dipetakan lewat inverse-nya — tanpa ini mask teks hanya menyisakan sepotong bawah huruf.
const clipKeys = (times, chain, post) => { const inv = c => post ? [(c[0] - post[4]) / post[0], (c[1] - post[5]) / post[3], (c[2] - post[4]) / post[0], (c[3] - post[5]) / post[3]] : c;
  const ks = compact(keys(times, t => { const c = stateAt(chain, t).clip; return c ? inv(c).map(r2) : null; })); return ks.some(k => k[1]) ? ks.map(k => [k[0], k[1] || [-99999, -99999, 99999, 99999]]) : null; };
const xfKeys = (times, chain, post) => compact(keys(times, t => decompose(post ? mul(stateAt(chain, t).m, post) : stateAt(chain, t).m)));
const opKeys = (times, chain, extra) => compact(keys(times, t => { const s = stateAt(chain, t); return r3(s.op * s.vis * (extra ? extra(t) : 1) * 100); }));

// ---------- font ----------
const FONT_MAP = {
  'Archivo|900': 'Archivo-Black', 'Archivo|900|i': 'Archivo-BlackItalic', 'Archivo|700': 'Archivo-Bold', 'Archivo Black|400': 'ArchivoBlack-Regular',
  'Caveat|600': 'Caveat-SemiBold', 'Caveat|700': 'Caveat-Bold', // Inter dari Google Fonts (2024+) berupa tiga ukuran optik: nama PostScript Inter18pt-/Inter24pt-/Inter28pt-*, bukan Inter-*
  'Inter|500': 'Inter28pt-Medium', 'Inter|600': 'Inter28pt-SemiBold', 'Inter|700': 'Inter28pt-Bold', 'Inter|800': 'Inter28pt-ExtraBold', 'Inter|900': 'Inter28pt-Black',
  'IBM Plex Mono|500': 'IBMPlexMono-Medium', 'IBM Plex Mono|400': 'IBMPlexMono', 'Plus Jakarta Sans|800': 'PlusJakartaSans-ExtraBold', 'Unbounded|900': 'Unbounded-Black',
  'Montserrat|800': 'Montserrat-ExtraBold', 'Poppins|700': 'Poppins-Bold', 'Bebas Neue|400': 'BebasNeue-Regular', 'Anton|400': 'Anton-Regular', 'Oswald|700': 'Oswald-Bold'
};
const fontPS = (ff, fw, fi) => {
  if (ARIAL_ONLY) return num(fw) >= 800 ? 'Arial-Black' : (fi ? 'Arial-BoldItalicMT' : 'Arial-BoldMT');
  return FONT_MAP[ff + '|' + fw + (fi ? '|i' : '')] || FONT_MAP[ff + '|' + fw] || FONT_MAP[ff + '|700'] || (num(fw) >= 700 ? 'Arial-BoldMT' : 'ArialMT');
};
const tracking = (ls, fs) => (ls === 'normal' || !ls) ? 0 : Math.round(num(ls) / fs * 1000);
// box-shadow / drop-shadow -> daftar bayangan AE
function shadows(spec) {
  if (!spec) return null; const out = []; const re = /rgba?\([^)]+\)\s*(-?[\d.]+)px\s+(-?[\d.]+)px(?:\s+(-?[\d.]+)px)?/g; let m;
  while ((m = re.exec(spec))) { const c = color(spec.slice(m.index)); const ox = num(m[1]), oy = num(m[2]), bl = num(m[3]); out.push({ rgb: c.rgb, op: r2(c.a * 100), dir: r2(Math.atan2(ox, -oy) * 180 / Math.PI), dist: r2(Math.hypot(ox, oy)), soft: r2(bl * 1.5) }); }
  return out.length ? out : null;
}

// ---------- kamera ----------
const camT = chainTimes(S.camChain);
const r4 = n => Math.round(n * 10000) / 10000;
const cam = compact(keys(camT, t => { const m = stateAt(S.camChain, t).m; return [r4(m[0]), r4(m[1]), r4(m[2]), r4(m[3]), r2(m[4]), r2(m[5])]; }));

// ---------- layer ----------
const layers = [];
for (let li = 0; li < S.items.length; li++) {
  const it = S.items[li], L = TLf[li];
  if (it.kind === 'grid') {
    const c = color(it.bg) || { rgb: [1, 1, 1], a: 1 }; const lm = /rgba?\([^)]+\)/.exec(it.image || ''); const lc = lm ? color(lm[0]) : { rgb: [0, 0, 0], a: .07 };
    const sz = (it.size || '120px 120px').split(/\s+/).map(parseFloat);
    const lwm = /rgba?\([^)]+\)\s*([\d.]+)px/.exec(it.image || ''); const lw = lwm ? Math.max(1, num(lwm[1])) : 1;   // tebal garis dari linear-gradient(warna Wpx, transparent Wpx)
    layers.push({ kind: 'grid', name: it.name, left: it.left, top: it.top, w: it.w, h: it.h, bg: c.rgb, line: lc.rgb, lineA: r2(lc.a * 100), lw, step: [sz[0] || 120, sz[1] || sz[0] || 120] });
    continue;
  }
  if (it.kind === 'fade') {
    const m = /radial-gradient\(\s*([\d.]+)%\s+([\d.]+)%\s+at\s+([\d.]+)%\s+([\d.]+)%\s*,\s*rgba?\([^)]+\)\s*([\d.]+)%\s*,\s*(rgba?\([^)]+\))\s*([\d.]+)%/.exec(it.image || '');
    if (!m) continue;
    const rx = num(m[1]) / 100 * it.w, ry = num(m[2]) / 100 * it.h, cx = num(m[3]) / 100 * it.w, cy = num(m[4]) / 100 * it.h, a = num(m[5]) / 100, b = num(m[7]) / 100;
    const col = color(m[6]) || { rgb: [1, 1, 1], a: .9 };
    layers.push({ kind: 'fade', name: it.name, w: it.w, h: it.h, cx: r2(cx), cy: r2(cy), rx: r2(rx * (a + b) / 2), ry: r2(ry * (a + b) / 2), fx: r2(rx * (b - a)), fy: r2(ry * (b - a)), color: col.rgb, opacity: r2(col.a * 100) });
    continue;
  }
  const times = chainTimes(it.chain); timesOf(L).forEach(t => times.add(t));
  if (it.kind === 'img') {
    const post = [it.w / (it.nw || it.w), 0, 0, it.h / (it.nh || it.h), it.x, it.y];
    layers.push({ kind: 'img', name: it.name, src: it.src, nw: it.nw, nh: it.nh, mul: it.mul, shadow: shadows(it.shadow), gray: r2(it.gray * 100),
      xf: xfKeys(times, it.chain, post), opacity: opKeys(times, it.chain), blur: blurKeys(times, it.chain), clip: clipKeys(times, it.chain, post) });
  } else if (it.kind === 'rect') {
    const bg = color(it.bg), bc = it.bw > 0 ? color(it.bc) : null;
    layers.push({ kind: 'rect', name: it.name, w: it.w, h: it.h, radius: it.radius, fill: bg && bg.a > 0 ? bg.rgb : null, fillA: bg ? r2(bg.a * 100) : 0,
      stroke: bc && bc.a > 0 ? bc.rgb : null, strokeA: bc ? r2(bc.a * 100) : 0, sw: it.bw, shadow: shadows(it.shadow),
      xf: xfKeys(times, it.chain), opacity: opKeys(times, it.chain), blur: blurKeys(times, it.chain), clip: clipKeys(times, it.chain) });
  } else if (it.kind === 'text') {
    const col = color(it.color) || { rgb: [0, 0, 0], a: 1 };
    const post = [1, 0, 0, 1, it.pad[0], it.pad[1] + (it.multi ? 0 : it.base)];
    const txt = compact(keys(timesOf(L, ['text']).size ? timesOf(L, ['text']) : new Set([0]), t => { let s = valOf(L, 'text', t); if (s === undefined) s = it.text0; if (it.upper) s = s.toUpperCase(); return s.replace(/\r?\n/g, '\r'); }));
    // Teks yang berganti > 40 kali (sandi acak, counter cepat): AE menulis keyframe Source Text ~0,5 dtk/keyframe
    // (979 keyframe = 8 menit beku). Ganti dengan expression: huruf acak deterministik per 0,1 dtk; karakter yang
    // sudah tidak berubah sejak waktu tertentu (teks terurai) dikunci ke huruf finalnya.
    let scramble = null;
    if (txt.length > 40) {
      const tpl = txt[txt.length - 1][1]; const lock = [];
      for (let ci = 0; ci < tpl.length; ci++) { let lt = 0; for (let k = 0; k < txt.length; k++) { const s = txt[k][1]; if ((s[ci] || ' ') !== (tpl[ci] || ' ')) lt = txt[k][0]; } lock.push(r2(lt)); }
      scramble = { tpl, lock, step: 0.1 };
    }
    layers.push({ kind: 'text', name: it.name, font: fontPS(it.ff, it.fw, it.fi), size: it.fs, tracking: tracking(it.ls, it.fs), leading: r2(it.lh), color: col.rgb,
      multi: it.multi, box: [Math.ceil(it.cw) + 4, Math.ceil(it.ch) + it.lh], align: it.align, text: scramble ? [txt[txt.length - 1]] : txt, scramble,
      xf: xfKeys(times, it.chain, post), opacity: opKeys(times, it.chain, () => col.a), blur: blurKeys(times, it.chain), clip: clipKeys(times, it.chain, post) });
  } else if (it.kind === 'svg') {
    const a = it.attrs; let subs = [], ellipse = null, rect = null;
    switch (it.tag) {
      case 'path': subs = parsePath(a.d); break;
      case 'circle': ellipse = [num(a.cx), num(a.cy), num(a.r), num(a.r)]; break;
      case 'ellipse': ellipse = [num(a.cx), num(a.cy), num(a.rx), num(a.ry)]; break;
      case 'rect': rect = [num(a.x), num(a.y), num(a.width), num(a.height), num(a.rx)]; break;
      case 'line': subs = [{ v: [[num(a.x1), num(a.y1)], [num(a.x2), num(a.y2)]], i: [[0, 0], [0, 0]], o: [[0, 0], [0, 0]], closed: false }]; break;
      case 'polyline': subs = pointsPath(a.points, false); break;
      case 'polygon': subs = pointsPath(a.points, true); break;
    }
    const fill = color(it.fill), stroke = color(it.stroke);
    const gT = new Set([0]); timesOf(L, ['tr']).forEach(t => gT.add(t));
    const gm = t => { let m = I.slice(); it.gtr.forEach(s => { m = mul(m, parseSvgTransform(s)); }); return mul(m, parseSvgTransform(valOf(L, 'tr', t) || '')); };
    layers.push({ kind: 'svg', name: it.name, path: subs, ellipse, rect, fill: fill && fill.a > 0 ? fill.rgb : null, fillA: fill ? r2(fill.a * 100) : 0,
      stroke: stroke && stroke.a > 0 ? stroke.rgb : null, strokeA: stroke ? r2(stroke.a * 100) : 0, sw: it.sw, dash: it.dash && it.dash !== 'none' && it.dash !== '0' ? it.dash : null, linecap: it.linecap, linejoin: it.linejoin,
      gxf: compact(keys(gT, t => decompose(gm(t)))),
      xf: xfKeys(times, it.chain), opacity: opKeys(times, it.chain, t => num(valOf(L, 'op', t) ?? '1')), blur: blurKeys(times, it.chain), clip: clipKeys(times, it.chain) });
  }
}
const bg = color(S.bg) || { rgb: [1, 1, 1] };
layers.forEach(l => { l.name = String(l.name).split(/\s+/).join(' ').slice(0, 60); });
const KDATA = { mode: 'dom', name: (S.title || 'Motion').replace(/[\\/:*?"<>|]/g, ' ').slice(0, 60), fps: FPS, dur: S.dur, W: S.W, H: S.H, bg: bg.rgb, cam, layers, audio: AUDIO };
const js = 'var KDATA = ' + JSON.stringify(KDATA).replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')) + ';\n';
const outFile = path.join(OUT, '..', 'ae_data.jsx');
fs.writeFileSync(outFile, js);
const fontsUsed = [...new Set(layers.filter(l => l.kind === 'text').map(l => l.font))].sort();
console.log('font PostScript yang harus terpasang di AE:', fontsUsed.join(', '));
let nk = 0; for (const l of layers) for (const k of ['xf', 'opacity', 'blur', 'clip', 'text', 'gxf']) if (Array.isArray(l[k])) nk += l[k].length;
let maxT = 0, maxTn = ''; for (const l of layers) if (l.kind === 'text' && l.text.length > maxT) { maxT = l.text.length; maxTn = l.name; }
console.log('written', outFile, (js.length / 1048576).toFixed(1), 'MB; layers', layers.length, '; ~keyframe entries', nk, '; cam keys', cam.length, '; text keys max', maxT, '(' + maxTn + ')', maxT > 40 ? '!! > 40: AE akan beku' : 'ok');
