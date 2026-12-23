// server.js — jalur cadangan bila puppeteer tidak ada: serve folder animasi + terima POST rekaman
// dari sampler.js yang dijalankan manual di browser (DevTools console atau alat agen).
//
//   node scripts/ae/server.js path/ke/folder-animasi [--port 8765]
//   lalu buka http://localhost:8765/index.html?clean=1, di console:
//     const s = await (await fetch('/sampler.js')).text(); (0, eval)(s); KSAMPLE({ fps: 30 });
//     window.KSTATUS   // pantau; hasil di <folder>/ae/out/
//
// Catatan: bila tab browser tersembunyi, jangan pakai yield timer (default sudah tanpa yield).
const http = require('http');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const ROOT = path.resolve(args.find(a => !a.startsWith('--')) || '.');
const port = parseInt((args[args.indexOf('--port') + 1]) || '8765', 10) || 8765;
const OUT = path.join(ROOT, 'ae', 'out');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/save') {
    const name = (url.searchParams.get('name') || 'data').replace(/[^a-z0-9_-]/gi, '_');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => { fs.writeFileSync(path.join(OUT, name + '.json'), Buffer.concat(chunks)); res.writeHead(200); res.end('ok ' + name); });
    return;
  }
  let file = /^\/(sampler|dom-sampler)\.js$/.test(url.pathname) ? path.join(__dirname, url.pathname.slice(1)) : path.join(ROOT, (url.pathname === '/' ? '/index.html' : url.pathname).replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log('serve ' + ROOT + ' di http://localhost:' + port + '/index.html?clean=1'));
