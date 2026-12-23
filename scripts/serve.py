"""Server statis tanpa cache, dengan dukungan HTTP Range.

http.server bawaan membiarkan browser menyimpan modul JS pakai heuristik,
jadi edit timeline/scene kadang tidak terlihat setelah reload biasa.
Cache-Control: no-store memaksa browser mengambil berkas segar setiap kali.

Range (206 Partial Content) WAJIB untuk proyek berisi video: tanpa itu browser
tidak bisa melompat ke bagian video yang belum ter-buffer, sehingga seek kembali
ke 0 dan snapshot/export menampilkan frame yang salah. http.server bawaan Python
tidak mendukung Range; server ini mendukungnya.

Pakai:  python tools/serve.py   (port 5178)
"""
import os, re, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5178
RANGE = re.compile(r'bytes=(\d*)-(\d*)$')

class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()

    def send_head(self):
        rng = self.headers.get('Range')
        path = self.translate_path(self.path)
        if not rng or not os.path.isfile(path):
            return super().send_head()
        m = RANGE.match(rng.strip())
        size = os.path.getsize(path)
        if not m or (m.group(1) == '' and m.group(2) == ''):
            self.send_error(416, 'Range tidak valid'); return None
        if m.group(1) == '':                      # bytes=-N : N byte terakhir
            awal = max(0, size - int(m.group(2))); akhir = size - 1
        else:
            awal = int(m.group(1)); akhir = int(m.group(2)) if m.group(2) else size - 1
        akhir = min(akhir, size - 1)
        if awal > akhir or awal >= size:
            self.send_response(416); self.send_header('Content-Range', f'bytes */{size}'); self.end_headers(); return None
        f = open(path, 'rb'); f.seek(awal)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(path))
        self.send_header('Content-Range', f'bytes {awal}-{akhir}/{size}')
        self.send_header('Content-Length', str(akhir - awal + 1))
        self.end_headers()
        self._sisa = akhir - awal + 1
        return f

    def copyfile(self, source, outputfile):
        sisa = getattr(self, '_sisa', None)
        if sisa is None:
            return super().copyfile(source, outputfile)
        try:
            while sisa > 0:
                buf = source.read(min(64 * 1024, sisa))
                if not buf: break
                outputfile.write(buf); sisa -= len(buf)
        except (ConnectionResetError, BrokenPipeError):
            pass                                  # browser memutus saat pindah posisi seek: normal
        finally:
            self._sisa = None

    def log_message(self, *args):
        pass  # senyap; log request tidak berguna di sini

if __name__ == '__main__':
    print(f'serving on http://127.0.0.1:{PORT} (no-store, range)')
    ThreadingHTTPServer(('127.0.0.1', PORT), NoCacheHandler).serve_forever()
