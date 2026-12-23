"""Transkrip berwaktu -> daftar WORDS untuk caption per kata + titik potong kalimat.

Masukan yang didukung:
  * JSON Whisper dengan word timestamps
        whisper sumber-potong.mp4 --model small --word_timestamps True --output_format json
  * SRT / VTT biasa (waktunya per baris, bukan per kata — caption tetap jalan, hanya kurang presisi)

Pakai:
    python kata-dari-transkrip.py audio.json > kata.js
    python kata-dari-transkrip.py audio.json --kunci "gratis,dua,hasil" --jeda 0.55

Keluaran:
    const WORDS=[{t:0.42,w:'kalimat'},{t:0.71,w:'naik',k:true},...];
    // frasa: 0.42 · 1.90 · 3.35   <- titik awal frasa = kandidat punch-in kamera

Penandaan kata kunci:
  * otomatis: angka, uang, persen, dan satuan
  * manual  : --kunci "kata1,kata2" (dipisah koma, tidak peka huruf besar/kecil)
  * sisanya dibiarkan biasa — pilih sendiri kata mana yang pantas dibesarkan; satu frasa
    sebaiknya punya paling banyak SATU kata kunci.
"""
import argparse, json, re, sys

# konsol Windows sering bukan UTF-8: paksa keluaran UTF-8 supaya tidak rusak saat dialihkan ke berkas
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ANGKA = re.compile(r'[\d]|%|rp|usd|\$|juta|ribu|miliar|persen|jam|hari|bulan|tahun', re.I)

def dari_json(path):
    d = json.load(open(path, encoding='utf-8'))
    kata = []
    for seg in d.get('segments', []):
        for w in seg.get('words', []) or []:
            teks = (w.get('word') or w.get('text') or '').strip()
            if teks:
                kata.append((float(w['start']), teks))
    if not kata:                       # tanpa word timestamps: pakai segmen
        for seg in d.get('segments', []):
            teks = seg.get('text', '').strip()
            if not teks:
                continue
            kata_seg = teks.split()
            a, b = float(seg['start']), float(seg['end'])
            for i, t in enumerate(kata_seg):
                kata.append((a + (b - a) * i / max(1, len(kata_seg)), t))
    return kata

def dari_srt(path):
    isi = open(path, encoding='utf-8').read()
    blok = re.findall(r'(\d+:\d+:[\d,.]+)\s*-->\s*(\d+:\d+:[\d,.]+)\s*\n(.+?)(?:\n\n|\Z)', isi, re.S)
    def detik(s):
        h, m, d = s.replace(',', '.').split(':')
        return int(h) * 3600 + int(m) * 60 + float(d)
    kata = []
    for a, b, teks in blok:
        a, b = detik(a), detik(b)
        ks = ' '.join(teks.split()).split()
        for i, t in enumerate(ks):
            kata.append((a + (b - a) * i / max(1, len(ks)), t))
    return kata

def main():
    p = argparse.ArgumentParser()
    p.add_argument('transkrip'); p.add_argument('--kunci', default='')
    p.add_argument('--jeda', type=float, default=0.55, help='jeda yang dianggap batas frasa (detik)')
    p.add_argument('--geser', type=float, default=0.0, help='geser semua waktu (detik), bila perlu')
    a = p.parse_args()
    kata = dari_json(a.transkrip) if a.transkrip.lower().endswith('.json') else dari_srt(a.transkrip)
    if not kata:
        sys.exit('transkrip kosong / format tidak dikenali.')
    kunci = {k.strip().lower() for k in a.kunci.split(',') if k.strip()}
    baris, frasa, sebelum = [], [], None
    for t, w in kata:
        t = round(t + a.geser, 2)
        bersih = w.strip(' .,!?;:"’“”')
        is_kunci = bersih.lower() in kunci or bool(ANGKA.search(bersih))
        if sebelum is None or t - sebelum > a.jeda:
            frasa.append(t)
        sebelum = t
        baris.append("{t:%.2f,w:%s%s}" % (t, json.dumps(bersih, ensure_ascii=False), ',k:true' if is_kunci else ''))
    print('const WORDS=[' + ','.join(baris) + '];')
    print('// frasa (kandidat punch-in kamera): ' + ' | '.join(f'{t:.2f}' for t in frasa))
    print(f'// {len(baris)} kata | {len(frasa)} frasa | kata kunci: '
          f'{sum(1 for b in baris if "k:true" in b)}')

if __name__ == '__main__':
    main()
