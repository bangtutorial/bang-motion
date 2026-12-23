/* =========================================================
   PERIKSA & EXPORT untuk starter Canvas (starter-explainer-panggung-lentur.html).
   Jauh lebih cepat dari snap.mjs/export-frames.mjs karena frame dibaca langsung dari <canvas>, bukan tangkapan layar.

     node kanvas.mjs lembar   index.html lembar.jpg 4 480 0.5 1.2 2:4:0.25      lembar kontak: kolom, lebar, detik (a:b:langkah)
     node kanvas.mjs dekat    index.html dekat.jpg 6 anak:tangan:4.6:1 anak:kepala:5.6 kakak:kaki:15.9:-1
                                                                              potret dekat bagian tubuh, dirender 3x -> sambungan & jari
                                                                              tokoh:bagian:detik[:sisi[:radius]]  bagian: tangan kepala badan bahu siku pinggul kaki
     node kanvas.mjs lompatan index.html [ambang]                               cari sentakan antar-frame di seluruh video
     node kanvas.mjs cue      index.html sfx.json [vo]                          daftar bunyi (CUE) -> cue untuk sfx.py
     node kanvas.mjs mp4      index.html hasil.mp4 60 [audio.wav]               render semua frame (4 bagian sekaligus)

   Butuh Node + puppeteer (atau puppeteer-core + CHROME=<path chrome>). mp4 butuh ffmpeg di PATH (atau FFMPEG=<path>).
   PUPPETEER_DIR=<folder yang punya node_modules> bila puppeteer dipasang di tempat lain.
   Halaman harus punya window.OPENER = { W, H, DURATION, ready, seek, ukuran, kamera, layar, TOKOH, CUE }.
   ========================================================= */
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';

const [mode, html, ...arg] = process.argv.slice(2);
if (!['lembar', 'dekat', 'lompatan', 'cue', 'mp4'].includes(mode) || !html) { console.log('pakai: node kanvas.mjs lembar|dekat|lompatan|cue|mp4 <index.html> ...  (lihat kepala berkas)'); process.exit(1); }
const cari = () => { for (const d of [process.env.PUPPETEER_DIR, process.cwd(), import.meta.dirname].filter(Boolean)) for (const n of ['puppeteer', 'puppeteer-core']) try { return createRequire(path.join(d, 'x.js'))(n); } catch {} console.log('puppeteer tidak ditemukan: npm i puppeteer, atau set PUPPETEER_DIR'); process.exit(1); };
const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => fs.existsSync(p));
const pp = cari(), FF = process.env.FFMPEG || 'ffmpeg', galat = [];
async function buka(lebar) {
  const br = await pp.launch({ headless: true, ...(chrome ? { executablePath: chrome } : {}), args: ['--force-color-profile=srgb', '--allow-file-access-from-files'] }), pg = await br.newPage();
  pg.on('pageerror', e => galat.push(e.message)); pg.on('console', m => m.type() === 'error' && galat.push(m.text()));
  await pg.goto(pathToFileURL(path.resolve(html)).href + '?clean=1');
  try { await pg.waitForFunction('window.OPENER && window.OPENER.ready', { timeout: 30000 }); } catch (e) { console.log('halaman tidak siap:', galat.join('\n') || e.message); await br.close(); process.exit(1); }
  if (lebar) await pg.evaluate(w => OPENER.ukuran(Math.min(w, OPENER.W)), lebar); return { br, pg };
}
const simpan = (f, d) => fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
const tutup = async br => { await br.close(); if (galat.length) { console.log('GALAT', [...new Set(galat)].join('\n')); process.exitCode = 1; } };

if (mode === 'lembar') {
  const [out, kol, lebar, ...L] = arg, ts = L.flatMap(x => { const [a, b, s] = x.split(':').map(Number); if (b === undefined) return [a]; const r = []; for (let t = a; t <= b + 1e-6; t += s || .25) r.push(+t.toFixed(3)); return r; }), { br, pg } = await buka(Math.max(960, +lebar));
  simpan(out, await pg.evaluate((ts, K, w) => { const c = document.getElementById('c'), h = Math.round(w * OPENER.H / OPENER.W), S = document.createElement('canvas'); S.width = K * w; S.height = Math.ceil(ts.length / K) * h; const s = S.getContext('2d'); s.imageSmoothingQuality = 'high'; ts.forEach((t, i) => { OPENER.seek(t); const x = i % K * w, y = Math.floor(i / K) * h; s.drawImage(c, x, y, w, h); s.fillStyle = '#000A'; s.fillRect(x, y, 60, 22); s.fillStyle = '#FFF'; s.font = '15px sans-serif'; s.fillText(t.toFixed(2), x + 6, y + 16); }); return S.toDataURL('image/jpeg', .9); }, ts, +kol, +lebar));
  console.log(out, ts.length, 'frame'); await tutup(br);
} else if (mode === 'dekat') {
  const [out, kol, ...L] = arg, { br, pg } = await buka(9999);
  simpan(out, await pg.evaluate((L, K) => { const N = 400, c = document.getElementById('c'); OPENER.ukuran(OPENER.W * 3); const S = document.createElement('canvas'); S.width = K * N; S.height = Math.ceil(L.length / K) * N; const s = S.getContext('2d'); s.imageSmoothingQuality = 'high';
    L.forEach((x, i) => { const [n, bagian, t0, sisi = 1, r0] = x.split(':'), t = +t0, T = OPENER.TOKOH[n], RD = { tangan: 135, kaki: 190, badan: 470, kepala: 270, bahu: 95, siku: 115, pinggul: 120 }; if (!T) throw Error('tokoh tidak ada: ' + n); if (!RD[bagian]) throw Error('bagian tidak ada: ' + bagian + ' (' + Object.keys(RD).join(', ') + ')'); OPENER.seek(t); const cam = OPENER.kamera(t), w = bagian === 'tangan' ? T.tangan(t, +sisi) : bagian === 'kaki' ? T.kaki(t, +sisi) : { badan: [T.X(t), T.lantai - (T.H(t) + T.U.kaki + 60) * T.s], bahu: [T.X(t) + sisi * 80 * T.s, T.lantai - (T.H(t) + T.U.kaki + T.U.badan * .75) * T.s], siku: [T.X(t) + sisi * 108 * T.s, T.lantai - (T.H(t) + T.U.kaki + T.U.badan * .45) * T.s], pinggul: [T.X(t), T.lantai - (T.H(t) + T.U.kaki) * T.s] }[bagian] || T.diKepala(t, 0, 0), h = +(r0 || RD[bagian]) * T.s * cam.z, p = OPENER.layar(cam, w), k = c.width / OPENER.W, X = i % K * N, Y = Math.floor(i / K) * N;
      s.drawImage(c, (p[0] - h) * k, (p[1] - h) * k, 2 * h * k, 2 * h * k, X, Y, N, N); s.fillStyle = '#000A'; s.fillRect(X, Y, 190, 24); s.fillStyle = '#FFF'; s.font = '15px sans-serif'; s.fillText(x, X + 6, Y + 17); }); return S.toDataURL('image/jpeg', .92); }, L, +kol));
  console.log(out, L.length, 'potret'); await tutup(br);
} else if (mode === 'cue') {
  const [out, vo] = arg, { br, pg } = await buka(), d = await pg.evaluate(() => ({ durasi: OPENER.DURATION, cue: OPENER.CUE })); d.cue = d.cue.filter(c => c.t < d.durasi).map(c => ({ ...c, t: +c.t.toFixed(3) })).sort((a, b) => a.t - b.t);
  fs.writeFileSync(out, JSON.stringify({ durasi: d.durasi, master: 0, ...(vo ? { redam: vo } : {}), cue: d.cue }, null, 1)); console.log(out, d.cue.length, 'cue'); await tutup(br);
} else if (mode === 'lompatan') {
  /* beda rata-rata piksel antar-frame yang melonjak satu frame saja = sentakan (cut yang disengaja juga muncul di sini) */
  const amb = +(arg[0] || 2), J = 4, dur = await (async () => { const { br, pg } = await buka(320), d = await pg.evaluate(() => OPENER.DURATION); await br.close(); return d; })(), n = Math.round(dur * 60), V = Array(n).fill(0);
  await Promise.all([...Array(J).keys()].map(async j => { const { br, pg } = await buka(320), a = Math.floor(n * j / J), b = Math.floor(n * (j + 1) / J);
    const v = await pg.evaluate((a, b) => { const c = document.getElementById('c'), S = document.createElement('canvas'); S.width = 160; S.height = Math.round(160 * OPENER.H / OPENER.W); const s = S.getContext('2d', { willReadFrequently: true }), r = []; let p = null; for (let i = Math.max(0, a - 1); i < b; i++) { OPENER.seek(i / 60); s.drawImage(c, 0, 0, S.width, S.height); const d = s.getImageData(0, 0, S.width, S.height).data; let q = 0; if (p) { for (let k = 0; k < d.length; k += 4) q += Math.abs(d[k] - p[k]) + Math.abs(d[k + 1] - p[k + 1]) + Math.abs(d[k + 2] - p[k + 2]); q /= d.length * .75; } p = d; if (i >= a) r.push(q); } return r; }, a, b); v.forEach((x, i) => { V[a + i] = x; }); await br.close(); }));
  const L = V.map((x, i) => [i / 60, x, Math.max(V[i - 1] || 0, V[i + 1] || 0)]).filter(([, x, y]) => x > 3 && x > amb * y); console.log(`${n} frame; sentakan:`, L.length ? L.map(([t, x, y]) => `${t.toFixed(2)} dtk (${x.toFixed(1)} vs ${y.toFixed(1)})`).join(', ') : 'tidak ada'); if (galat.length) console.log('GALAT', [...new Set(galat)].join('\n'));
} else {
  const [out, fps0, audio] = arg, fps = +fps0 || 60, J = +(process.env.BAGIAN || 4), bag = i => `${out}.${i}.mp4`; let dur;
  await Promise.all([...Array(J).keys()].map(async j => { const { br, pg } = await buka(9999); dur = await pg.evaluate(() => OPENER.DURATION); const n = Math.round(dur * fps), a = Math.round(n * j / J), b = Math.round(n * (j + 1) / J);
    const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-threads', '4', bag(j)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = a; i < b; i++) { const d = await pg.evaluate(t => { OPENER.seek(t); return document.getElementById('c').toDataURL('image/jpeg', .95); }, i / fps); if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close(); }));
  const daftar = out + '.txt'; fs.writeFileSync(daftar, [...Array(J).keys()].map(i => `file '${path.basename(bag(i))}'`).join('\n'));
  await new Promise(r => spawn(FF, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', daftar, ...(audio ? ['-i', audio, '-c:a', 'aac', '-b:a', '192k'] : []), '-c:v', 'copy', '-t', String(dur), '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', r));
  [...Array(J).keys()].forEach(i => fs.unlinkSync(bag(i))); fs.unlinkSync(daftar); console.log(out, Math.round(dur * fps), 'frame', dur, 'dtk', galat.length ? 'GALAT ' + [...new Set(galat)].join('\n') : '');
}
