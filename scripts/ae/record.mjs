#!/usr/bin/env node
/*
  record.mjs — rekam animasi (index.html) frame per frame secara headless untuk ekspor After Effects.

  Pakai:  node scripts/ae/record.mjs path/ke/index.html [--fps 30] [--out path/ke/ae/out]
  Butuh:  puppeteer (sama seperti snap.mjs / export-frames.mjs). Halaman harus mengekspos
          window.OPENER = { DURATION, ready, seek(t) } — starter bang-motion sudah begitu.
  Hasil:  <out>/static.json + <out>/frames_NNN.json, lalu jalankan convert.js.

  Headless = tidak ada throttling tab tersembunyi. Buka dengan ?clean=1 supaya tidak autoplay.
*/
import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const html = args.find(a => !a.startsWith('--'));
if (!html) { console.error('pakai: node record.mjs index.html [--fps 30] [--out dir]'); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const fps = parseInt(opt('--fps', '30'), 10);
const outDir = path.resolve(opt('--out', path.join(path.dirname(path.resolve(html)), 'ae', 'out')));
fs.mkdirSync(outDir, { recursive: true });

const samplerSrc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'sampler.js'), 'utf8');
const url = pathToFileURL(path.resolve(html)).href + '?clean=1';

const browser = await puppeteer.launch({ headless: true, args: ['--allow-file-access-from-files'] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.exposeFunction('__aeSave', (name, json) => { fs.writeFileSync(path.join(outDir, name + '.json'), json); return 'ok'; });
await page.goto(url, { waitUntil: 'networkidle0' });
await page.waitForFunction('window.OPENER && window.OPENER.ready', { timeout: 120000 });
await page.evaluate(samplerSrc);
const started = await page.evaluate(f => window.KSAMPLE({ fps: f, save: (name, obj) => window.__aeSave(name, JSON.stringify(obj)) }), fps);
console.log(started);

let lastPrint = 0;
while (true) {
  const st = await page.evaluate(() => window.KSTATUS);
  if (st.error) { console.error('sampler error:', st.error); process.exit(1); }
  if (st.done) break;
  if (Date.now() - lastPrint > 2000) { process.stdout.write(`\r  frame ${st.frame}/${st.total}`); lastPrint = Date.now(); }
  await new Promise(r => setTimeout(r, 300));
}
console.log(`\nselesai: ${outDir}`);
await browser.close();
