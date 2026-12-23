# -*- coding: utf-8 -*-
"""
PALET DARI REKAMAN — turunkan warna caption & panel b-roll dari video user sendiri.

Kenapa ada: tanpa brand dari user, AI cenderung jatuh ke palet kebiasaannya sendiri,
sehingga semua video keluar dengan warna yang sama. Skrip ini membuat warnanya LAHIR
dari rekaman: terang/gelapnya ruangan, warna netral latarnya, dan warna menonjol yang
benar-benar ada di frame (baju, properti, dinding) — kulit wajah dikecualikan.

Pakai:
  python palet-dari-rekaman.py <video> [--frames 10]

Keluaran: laporan singkat + potongan :root siap tempel. Bila tidak ada warna yang
menonjol, skrip MENOLAK mengusulkan aksen — pilih dari topik lalu sebutkan ke user.
Butuh: ffmpeg/ffprobe di PATH, Pillow (pip install pillow).
"""
import sys, os, subprocess, tempfile, colorsys, json, argparse
sys.stdout.reconfigure(encoding='utf-8')
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('--frames', type=int, default=10)
a = ap.parse_args()

dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                     '-of', 'csv=p=0', a.video]).decode().strip())
tmp = tempfile.mkdtemp()
px = []; latar = []   # latar = sepertiga atas + pita tepi kiri/kanan: biasanya dinding/ruangan
for i in range(a.frames):
    t = dur * (i + .5) / a.frames
    out = os.path.join(tmp, f'f{i}.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.2f}', '-i', a.video, '-frames:v', '1',
                    '-vf', 'scale=120:-2', out], check=True)
    im = Image.open(out).convert('RGB'); w, h = im.size
    d = list(zip(*[iter(im.tobytes())] * 3)); px += d
    latar += [d[y * w + x] for y in range(h) for x in range(w) if y < h * .30 or x < w * .14 or x >= w * .86]

def lum(c):  # luminans relatif WCAG
    f = lambda v: (v / 255) / 12.92 if v / 255 <= .03928 else (((v / 255) + .055) / 1.055) ** 2.4
    r, g, b = c; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)
def kontras(c1, c2):
    l1, l2 = sorted([lum(c1), lum(c2)], reverse=True); return (l1 + .05) / (l2 + .05)
hx = lambda c: '#%02X%02X%02X' % tuple(int(round(v)) for v in c)
def hls2rgb(h, l, s): return tuple(v * 255 for v in colorsys.hls_to_rgb(h, l, s))

def kulit(h, s, v):  # rona kulit: jingga-kecoklatan dengan saturasi sedang
    return 0.0 <= h * 360 <= 50 and .15 <= s <= .68 and v >= .25
hsv = lambda c: colorsys.rgb_to_hsv(*[x / 255 for x in c])
# ---- 1) terang RUANGAN (dari latar, bukan seluruh frame: baju gelap menyeret median) ----
lt = [c for c in latar if not kulit(*hsv(c))] or latar
L = sorted(lum(c) for c in lt); med = L[len(L) // 2]
terang = med > .30
# ---- 2) netral latar (saturasi rendah) -> warna dasar panel ----
netral = [c for c in lt if hsv(c)[1] < .25]
if netral:
    nr = [sum(c[k] for c in netral) / len(netral) for k in range(3)]
else:
    nr = [128, 128, 128]
nh, nl, ns = colorsys.rgb_to_hls(*[v / 255 for v in nr])
panel = hls2rgb(nh, .93 if terang else .09, min(ns, .22))
tinta = hls2rgb(nh, .10 if terang else .94, min(ns, .12))
tinta2 = hls2rgb(nh, .55, min(ns, .10))

# ---- 3) warna menonjol, TANPA kulit ----
# Pakaian sering berwarna REDUP (sage, abu kebiruan, mauve). Jadi ambang saturasi dibuat rendah
# dan bobotnya LUAS AREA, bukan saturasi — warna redup yang memenuhi frame mengalahkan titik kecil
# yang mencolok. Bayangan gelap (v rendah) dibuang supaya kayu/rak gelap tidak terbaca sebagai aksen.
# Rona HANGAT redup (0-50°: kulit, kayu, krem, cokelat) tidak dijadikan aksen kecuali benar-benar
# jenuh (benda oranye/merah sungguhan): keluarga warna ini ada di hampir setiap rekaman, dan
# memakainya membuat semua video jatuh ke palet yang sama. Warna yang mirip dinding juga dibuang.
dekat = lambda c, d: sum((c[j] - d[j]) ** 2 for j in range(3)) ** .5
bins = {}
for c in px:
    h, s, v = colorsys.rgb_to_hsv(*[x / 255 for x in c])
    if s < .10 or v < .15: continue
    if h * 360 <= 50 and s < .68: continue
    if dekat(c, nr) < 40: continue
    # rona sekeluarga dengan DINDING dibuang: teks paling sering tampil di atas dinding, dan aksen
    # yang serona dinding tidak terbaca walau kontras terangnya cukup
    if ns >= .02 and min(abs(h - nh), 1 - abs(h - nh)) * 360 < 60: continue
    k = int(h * 360 // 30)
    b = bins.setdefault(k, [0, [0, 0, 0]]); b[0] += 1; b[1] = [b[1][j] + c[j] for j in range(3)]
total = len(px)
kandidat = []; lemah = []
for k, (w, acc) in sorted(bins.items(), key=lambda kv: -kv[1][0]):
    share = w / total; rgb = [v / w for v in acc]
    if share >= .02: kandidat.append((share, rgb))
    elif share >= .003: lemah.append((share, rgb))

def layakkan(rgb):  # jaga kontras aksen >= 3:1 terhadap panel, rona tetap
    h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in rgb]); s = min(max(s * 1.6, .38), .75)   # tetap berkarakter redup bila aslinya redup
    for _ in range(40):
        c = hls2rgb(h, l, s)
        if kontras(c, panel) >= 3: return c, hls2rgb(h, min(l + (.16 if terang else .12), .85), s)
        l += -.02 if terang else .02
        l = min(max(l, .12), .88)
    return hls2rgb(h, l, s), hls2rgb(h, min(l + .15, .85), s)

print(f'Rekaman     : {os.path.basename(a.video)}  ({dur:.1f} dtk, {a.frames} frame sampel)')
print(f'Terang      : {"TERANG" if terang else "GELAP"} (luminans median {med:.2f}) -> panel b-roll {"terang" if terang else "gelap"}')
print(f'Netral latar: {hx(nr)} -> panel {hx(panel)}, tinta {hx(tinta)}, tinta samar {hx(tinta2)}')
if lemah:
    print('Warna kecil di frame (lemah, pakai hanya bila cocok dengan topik): ' +
          ', '.join(hx(c) for _, c in lemah[:4]))
if not kandidat:
    print('Aksen       : TIDAK ADA warna menonjol di rekaman (selain kulit).')
    print('              Pilih aksen dari TOPIK, catat alasannya di brief, dan sebutkan ke user.')
    print('              Jangan kembali ke palet kebiasaan.')
    sys.exit(0)
print('Kandidat aksen (dari benda di frame, kulit dikecualikan):')
for share, rgb in kandidat[:3]:
    h = colorsys.rgb_to_hls(*[v / 255 for v in rgb])[0] * 360
    print(f'  {hx(rgb)}  rona {h:5.0f}°  bobot {share*100:4.1f}%')
aksen, aksen2 = layakkan(kandidat[0][1])
print()
print('/* diturunkan dari rekaman — tempel ke :root lalu SEBUTKAN asal warnanya ke user */')
print(f'--panel:{hx(panel)};--panelTinta:{hx(tinta)};--panelTinta2:{hx(tinta2)};--panelAksen:{hx(aksen)};')
print(f'--aksen:{hx(aksen2)};--aksen2:{hx(aksen)};   /* gradien kata kunci caption, rona sama dengan panel */')
print(json.dumps({'terang': terang, 'panel': hx(panel), 'tinta': hx(tinta), 'tinta2': hx(tinta2),
                  'aksen': hx(aksen), 'aksen2': hx(aksen2),
                  'kandidat': [hx(c) for _, c in kandidat[:3]]}, ensure_ascii=False))
