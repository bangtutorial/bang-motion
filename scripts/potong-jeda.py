"""Potong jeda panjang pada rekaman talking head (video + audio ikut terpotong bersama).

Kenapa ini dikerjakan DULU, sebelum grafis: kalau video dipotong belakangan, audio dan caption
ikut bergeser. Urutan yang benar:
    1) potong jeda di sini  -> sumber-potong.mp4
    2) transkrip dari BERKAS HASIL POTONG (waktunya sudah final)
    3) baru susun grafis di starter

Pakai:
    python potong-jeda.py rekaman.mp4 sumber-potong.mp4
    python potong-jeda.py rekaman.mp4 sumber-potong.mp4 --ambang -32 --min 0.45 --sisa 0.12 --lihat

Opsi:
    --ambang  batas dianggap senyap dalam dB (default -32; makin kecil makin ketat)
    --min     jeda minimal yang dipotong, detik (default 0.45)
    --sisa    napas yang disisakan di tiap sisi potongan, detik (default 0.12)
    --lihat   hanya tampilkan daftar potongan, tidak merender
    --buang   buang.json dari potong-ulang.py: rentang salah ucap yang DISETUJUI user ikut dibuang
              bersama jeda (satu kali render, video + audio)
    --tanpa-jeda  jangan potong jeda sama sekali; hanya rentang --buang yang dibuang
              (dipakai bila user ingin jedanya tetap — jeda sering disengaja)

Butuh ffmpeg + ffprobe di PATH. Hasilnya tetap satu berkas video berisi audio aslinya.
"""
import argparse, json, re, shutil, subprocess, sys

try:
    sys.stdout.reconfigure(encoding='utf-8')     # konsol Windows sering bukan UTF-8
except Exception:
    pass

def jalan(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', **kw)

def durasi(berkas):
    r = jalan(['ffprobe','-v','error','-show_entries','format=duration','-of','json',berkas])
    return float(json.loads(r.stdout)['format']['duration'])

def senyap(berkas, ambang, minimal):
    r = jalan(['ffmpeg','-hide_banner','-i',berkas,'-af',f'silencedetect=noise={ambang}dB:d={minimal}','-f','null','-'])
    teks = r.stderr
    mulai = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', teks)]
    akhir = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', teks)]
    return list(zip(mulai, akhir + [None]*(len(mulai)-len(akhir))))

def simpan(berkas, ambang, minimal, sisa, buang=(), tanpa_jeda=False):
    total = durasi(berkas)
    potong = []
    for a, b in ([] if tanpa_jeda else senyap(berkas, ambang, minimal)):
        b = total if b is None else b
        a, b = a + sisa, b - sisa
        if b - a > 0.05:
            potong.append((a, b))
    # rentang salah ucap yang disetujui user digabung dengan jeda, lalu yang bertumpuk dilebur
    potong = sorted(potong + [(max(0.0, float(a)), min(total, float(b))) for a, b in buang])
    lebur = []
    for a, b in potong:
        if lebur and a <= lebur[-1][1] + 0.02: lebur[-1] = (lebur[-1][0], max(lebur[-1][1], b))
        else: lebur.append((a, b))
    potong = lebur
    simpan_seg, t = [], 0.0
    for a, b in potong:
        if a - t > 0.08:
            simpan_seg.append((t, a))
        t = b
    if total - t > 0.08:
        simpan_seg.append((t, total))
    return simpan_seg, potong, total

def main():
    p = argparse.ArgumentParser()
    p.add_argument('masuk'); p.add_argument('keluar', nargs='?')
    p.add_argument('--ambang', type=float, default=-32); p.add_argument('--min', type=float, default=0.45)
    p.add_argument('--sisa', type=float, default=0.12); p.add_argument('--lihat', action='store_true')
    p.add_argument('--buang', default=None, help='buang.json dari potong-ulang.py')
    p.add_argument('--tanpa-jeda', action='store_true', help='jangan potong jeda; hanya rentang --buang')
    a = p.parse_args()
    if not shutil.which('ffmpeg'):
        sys.exit('ffmpeg tidak ditemukan di PATH.')
    buang = json.load(open(a.buang, encoding='utf-8'))['buang'] if a.buang else []
    seg, potong, total = simpan(a.masuk, a.ambang, a.min, a.sisa, buang, a.tanpa_jeda)
    if buang: print(f'{len(buang)} rentang salah ucap ikut dibuang (dari {a.buang})')
    hemat = sum(b - x for x, b in potong)
    print(f'durasi asli {total:.2f} dtk · {len(potong)} jeda dipotong · hemat {hemat:.2f} dtk '
          f'· durasi baru {total-hemat:.2f} dtk')
    for x, b in potong:
        print(f'  potong {x:7.2f} -> {b:7.2f}  ({b-x:.2f} dtk)')
    if a.lihat or not a.keluar:
        return
    if not seg:
        sys.exit('tidak ada yang bisa dipotong.')
    bagian = []
    for i, (x, b) in enumerate(seg):
        bagian.append(f'[0:v]trim=start={x}:end={b},setpts=PTS-STARTPTS[v{i}];'
                      f'[0:a]atrim=start={x}:end={b},asetpts=PTS-STARTPTS[a{i}]')
    # tiap rantai WAJIB dipisah ';' — tanpa itu ffmpeg membaca label keluaran segmen sebelumnya
    # sebagai masukan segmen berikutnya dan menolak seluruh grafik filter
    rantai = ';'.join(bagian) + ';' + ''.join(f'[v{i}][a{i}]' for i in range(len(seg))) + \
             f'concat=n={len(seg)}:v=1:a=1[v][a]'
    # fps keluaran dikunci sama dengan sumber: export nanti harus memakai fps yang sama persis
    fps = jalan(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=r_frame_rate',
                 '-of','csv=p=0',a.masuk]).stdout.strip() or '30'
    cmd = ['ffmpeg','-hide_banner','-loglevel','error','-y','-i',a.masuk,'-filter_complex',rantai,
           '-map','[v]','-map','[a]','-r',fps,'-fps_mode','cfr','-c:v','libx264','-crf','18','-preset','veryfast',
           '-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart', a.keluar]
    r = jalan(cmd)
    if r.returncode:
        sys.exit(r.stderr[-1500:])
    print(f'selesai -> {a.keluar} ({durasi(a.keluar):.2f} dtk)')
    print('Langkah berikutnya: transkrip DARI BERKAS INI, bukan dari rekaman mentah.')

if __name__ == '__main__':
    main()
