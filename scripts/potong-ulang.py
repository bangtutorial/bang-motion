# -*- coding: utf-8 -*-
"""
POTONG ULANG — siapkan transkrip rekaman mentah untuk DIBACA, lalu potong bagian yang disetujui user.

Penilaian "bagian mana yang tidak nyambung" dilakukan AI dengan MEMBACA seluruh transkrip (lihat
edit-talking-head.md langkah 2). Skrip ini hanya menyiapkan transkrip yang lengkap dan bernomor,
memberi beberapa petunjuk mekanis untuk diperiksa, dan menulis rentang yang disetujui user.

Kenapa transkripnya dibuat di sini, bukan dengan perintah whisper biasa: Whisper yang membaca
rekaman utuh cenderung MELEBUR pengulangan. Kalimat yang terputus lalu dimulai lagi dari awal
("Jadi yang pertama... Jadi yang pertama harus kamu siapkan...") tercatat sekali saja, dan kata
sesudahnya meregang beberapa detik. Karena itu audio dipecah di setiap jeda dan tiap potongan
ucapan ditranskrip sendiri — awal yang gagal punya teksnya sendiri dan bisa dikenali.

Langkah 1 — siapkan transkrip (tidak ada yang dipotong):
  python potong-ulang.py rekaman-mentah.mp4
      -> ulang-transkrip.txt  (transkrip BERNOMOR per potongan ucapan dengan waktu — ini yang dibaca)
      -> ulang-transkrip.json (format Whisper, waktu per kata — untuk menentukan rentang potong)
      -> ulang-kandidat.json  (petunjuk mekanis; BUKAN rekomendasi, periksa sambil membaca)

Langkah 2 — setelah USER memilih rekomendasi yang dibuang:
  python potong-ulang.py rekaman-mentah.mp4 --rentang "12.35-14.10,31.80-32.45"
  python potong-ulang.py rekaman-mentah.mp4 --pakai 1,3      (bila memakai nomor petunjuk mekanis)
      -> buang.json  lalu:  python potong-jeda.py rekaman-mentah.mp4 sumber-potong.mp4 --buang buang.json

Jenis petunjuk mekanis:
  diulang    kalimat yang sama diucapkan lagi -> take terakhir yang disimpan
  awal-gagal kalimat terputus lalu dimulai lagi dari awal
  pengisi    "eh", "em", "hmm" yang berdiri sendiri
  penanda    ucapan seperti "ulang", "salah", "sekali lagi" beserta kalimat yang diulang
  periksa    kata yang durasinya tidak wajar (kemungkinan ada ucapan yang tertelan) — tidak
             pernah ikut --pakai semua; hanya untuk diperiksa user

Opsi: --model medium (default) | small | large-v3, --bahasa id, --ambang -32, --jeda 0.3
Butuh: ffmpeg, openai-whisper (pip install -U openai-whisper), numpy.
"""
import sys, re, json, argparse, subprocess
from difflib import SequenceMatcher
sys.stdout.reconfigure(encoding='utf-8')

ap = argparse.ArgumentParser()
ap.add_argument('masuk')
ap.add_argument('--model', default='medium'); ap.add_argument('--bahasa', default='id')
ap.add_argument('--ambang', type=float, default=-32); ap.add_argument('--jeda', type=float, default=0.3)
ap.add_argument('--pakai', default=None, help='nomor petunjuk dipisah koma, atau "semua"')
ap.add_argument('--rentang', default=None, help='rentang detik yang disetujui user: "a-b,c-d"')
ap.add_argument('--awalan', default='ulang', help='awalan nama berkas keluaran')
a = ap.parse_args()
F_TR, F_KD = f'{a.awalan}-transkrip.json', f'{a.awalan}-kandidat.json'

# ------------------------------------------------------------------ langkah 2: terapkan pilihan user
if a.rentang:
    rentang = sorted([[float(x) for x in r.split('-')] for r in a.rentang.split(',') if r.strip()])
    json.dump({'buang': rentang}, open('buang.json', 'w', encoding='utf-8'), indent=1)
    print(f'{len(rentang)} rentang ditulis ke buang.json -> python potong-jeda.py {a.masuk} sumber-potong.mp4 --buang buang.json')
    sys.exit(0)
if a.pakai is not None:
    kand = json.load(open(F_KD, encoding='utf-8'))
    pilih = [k for k in kand if k['jenis'] != 'periksa'] if a.pakai.strip().lower() == 'semua' else \
            [k for k in kand if str(k['no']) in {x.strip() for x in a.pakai.split(',')}]
    rentang = sorted([k['buang'] for k in pilih])
    json.dump({'buang': rentang, 'nomor': [k['no'] for k in pilih]}, open('buang.json', 'w', encoding='utf-8'), indent=1)
    print(f'{len(rentang)} rentang ditulis ke buang.json -> python potong-jeda.py {a.masuk} sumber-potong.mp4 --buang buang.json')
    sys.exit(0)

# ------------------------------------------------------------------ langkah 1: transkrip per potongan
import numpy as np, whisper
def durasi(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
tot = durasi(a.masuk)
err = subprocess.run(['ffmpeg', '-hide_banner', '-i', a.masuk, '-af', f'silencedetect=noise={a.ambang}dB:d={a.jeda}',
                      '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
s0 = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', err)]
s1 = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
senyap = list(zip(s0, s1 + [tot] * (len(s0) - len(s1))))
bicara, t = [], 0.0
for x, y in senyap:
    if x - t > 0.15: bicara.append([t, x])
    t = y
if tot - t > 0.15: bicara.append([t, tot])
gabung = []                                   # potongan sangat pendek digabung ke tetangganya
for r in bicara:
    if gabung and (r[1] - r[0] < 0.35 or r[0] - gabung[-1][1] < 0.12): gabung[-1][1] = r[1]
    else: gabung.append(r)

model = whisper.load_model(a.model)
audio = whisper.load_audio(a.masuk); SR = 16000
unit = []
for i, (x, y) in enumerate(gabung):
    x0, y0 = max(0, x - 0.1), min(tot, y + 0.1)
    potong = audio[int(x0 * SR):int(y0 * SR)]
    if len(potong) < SR * 0.2: continue
    r = model.transcribe(potong, language=a.bahasa, word_timestamps=True, condition_on_previous_text=False,
                         fp16=False, temperature=0)
    kata = [{'word': w['word'], 'start': round(w['start'] + x0, 3), 'end': round(w['end'] + x0, 3)}
            for s in r['segments'] for w in s.get('words', [])]
    teks = ''.join(w['word'] for w in kata).strip()
    if teks: unit.append({'mulai': kata[0]['start'], 'akhir': kata[-1]['end'], 'teks': teks, 'words': kata})
json.dump({'segments': [{'start': u['mulai'], 'end': u['akhir'], 'text': u['teks'], 'words': u['words']} for u in unit]},
          open(F_TR, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# ------------------------------------------------------------------ deteksi kandidat
norm = lambda s: re.sub(r'[^\w%]+', ' ', s.lower()).split()
PENGISI = {'eh', 'em', 'emm', 'hmm', 'ehm', 'uh', 'um', 'erm', 'anu'}
# hanya ucapan "di luar isi" yang jelas dan berdiri sendiri; kata seperti "salah" atau "maaf" sering bagian dari isi
PENANDA = [r'^(eh )?ulang(i)?( ya| lagi)?$', r'^salah salah$', r'^(eh )?salah( ya)?$', r'\bsekali lagi\b', r'^cut$',
           r'^potong( aja)?$', r'^bentar( ya)?$', r'\bdari awal( ya)?$', r'\btadi sampai mana\b']
kand = []
def tambah(jenis, buang, dibuang, disimpan, alasan):
    kand.append({'jenis': jenis, 'buang': [round(max(0, buang[0]), 2), round(buang[1], 2)],
                 'dibuang': dibuang, 'disimpan': disimpan, 'alasan': alasan})
dipakai = set()
for i, u in enumerate(unit):
    tu = norm(u['teks'])
    if not tu or i in dipakai: continue
    # penanda: potongan pendek berisi kata penanda -> buang penanda + potongan sebelumnya yang diulang
    if len(tu) <= 3 and any(re.search(p, ' '.join(tu)) for p in PENANDA):
        awal = unit[i - 1]['mulai'] if i > 0 else u['mulai']
        nxt = unit[i + 1]['mulai'] if i + 1 < len(unit) else u['akhir']
        tambah('penanda', (awal - .05, nxt - .05), (unit[i - 1]['teks'] + ' ' if i > 0 else '') + u['teks'],
               unit[i + 1]['teks'] if i + 1 < len(unit) else '', 'ada ucapan penanda pengulangan')
        dipakai.update({i - 1, i}); continue
    # pengisi yang berdiri sendiri
    if all(w in PENGISI for w in tu):
        nxt = unit[i + 1]['mulai'] if i + 1 < len(unit) else u['akhir']
        tambah('pengisi', (u['mulai'] - .03, min(u['akhir'] + .03, nxt - .03)), u['teks'], '', 'kata pengisi')
        dipakai.add(i); continue
    # pengulangan: awal potongan ini muncul lagi di awal salah satu dari dua potongan berikutnya
    for j in range(i + 1, min(i + 3, len(unit))):
        tj = norm(unit[j]['teks'])
        if unit[j]['mulai'] - u['akhir'] > 12 or not tj: break
        n = min(len(tu), len(tj), 6)
        if n < 2: continue
        mirip = SequenceMatcher(None, tu[:n], tj[:n]).ratio()
        if mirip >= .75:
            # yang dibuang: dari awal potongan i sampai tepat sebelum potongan j (termasuk potongan di antaranya);
            # yang disimpan ditampilkan sepanjang yang dibuang supaya user bisa membandingkan kalimat lengkapnya
            antara = ' '.join(unit[k]['teks'] for k in range(i, j))
            simpan = ' '.join(unit[k]['teks'] for k in range(j, min(len(unit), j + (j - i))))
            jenis = 'awal-gagal' if len(norm(antara)) < .8 * len(norm(simpan)) else 'diulang'
            tambah(jenis, (u['mulai'] - .05, unit[j]['mulai'] - .05), antara, simpan,
                   f'awal kalimat sama ({int(mirip * 100)} %) dengan yang diucapkan sesudahnya; take terakhir disimpan')
            dipakai.update(range(i, j)); break
    # pengulangan di dalam satu potongan (tanpa jeda di antaranya): n-gram >= 3 kata berturut-turut
    ws = u['words']; tw = [norm(w['word'])[0] if norm(w['word']) else '' for w in ws]
    for n in (5, 4, 3):
        ketemu = False
        for k in range(len(tw) - 2 * n + 1):
            for m in range(k + n, min(k + n + 4, len(tw) - n + 1)):
                if tw[k:k + n] == tw[m:m + n] and all(tw[k:k + n]):
                    tambah('diulang', (ws[k]['start'] - .03, ws[m]['start'] - .03),
                           ''.join(w['word'] for w in ws[k:m]).strip(), ''.join(w['word'] for w in ws[m:m + n]).strip() + ' …',
                           f'{n} kata diucapkan dua kali berturut-turut')
                    ketemu = True; break
            if ketemu: break
        if ketemu: break
    # kata yang meregang tidak wajar: kemungkinan ada ucapan yang tertelan transkrip
    for w in ws[:-1]:
        if w['end'] - w['start'] > 1.2 and len(norm(w['word'])[0] if norm(w['word']) else '') <= 12:
            tambah('periksa', (w['start'], w['end']), w['word'].strip(), '', f'kata "{w["word"].strip()}" tercatat '
                   f'{w["end"] - w["start"]:.1f} dtk — mungkin ada ucapan yang tidak tertranskrip; dengarkan bagian ini')

kand.sort(key=lambda k: k['buang'][0])
for n, k in enumerate(kand, 1): k['no'] = n
json.dump(kand, open(F_KD, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

mmss = lambda t: f'{int(t // 60):02d}:{t % 60:05.2f}'
baris = [f"[{n}] {mmss(u['mulai'])}–{mmss(u['akhir'])}  {u['teks']}" for n, u in enumerate(unit, 1)]
open(F_TR.replace('.json', '.txt'), 'w', encoding='utf-8').write('\n'.join(baris) + '\n')
print(f'TRANSKRIP MENTAH — {len(unit)} potongan ucapan (baca semuanya; waktu per kata di {F_TR})\n')
print('\n'.join(baris))
print()
if not kand:
    print('Petunjuk mekanis: tidak ada.'); sys.exit(0)
print(f'PETUNJUK MEKANIS — bahan pemeriksaan, bukan rekomendasi ({F_KD}):\n')
for k in kand:
    print(f"[{k['no']}] {k['jenis']:10s} {k['buang'][0]:6.2f}-{k['buang'][1]:6.2f}  buang: \"{k['dibuang']}\"")
    if k['disimpan']: print(f"{'':19s}simpan: \"{k['disimpan']}\"")
    print(f"{'':19s}{k['alasan']}")
