#!/usr/bin/env python3
"""Alat proporsi untuk part tokoh raster bersendi (kartun panggung, references/kartun-panggung.md Hukum 8).

Memendekkan part dengan MEMAMPATKAN PITA TENGAH (ujung: manset, keliman, tangan, sepatu tetap utuh, lebar tetap),
bukan skala-y seluruh potongan (tangan/keliman ikut gepeng, kaki jadi pendek-gemuk).

Perintah:
  profil  <part.png> [--tiap 20]
      Lebar alpha per baris -> cari pergelangan (lebar tersempit sebelum tangan melebar), keliman, sendi.
  pampat  <part.png> <keluar.png> --pita A B (--k 0.8 | --kurangi PX) [--titik y1 y2 ...]
      Pampatkan baris A..B. --titik mencetak posisi baru titik-titik (anchor, *End, pergelangan) untuk RIG.
  potong  <part.png> <keluar.png> --y Y [--bulat]
      Buang bagian di bawah baris Y (tonjolan yang lewat dari sendi = terbaca "tangan berlebih"); --bulat membuat
      ujung setengah elips selebar baris Y supaya tertutup rapi oleh pangkal potongan berikutnya.
  tutup   <part.png> <x> <y>
      Warna rata-rata + lebar alpha di baris y -> RIG[...].cap = [warna, lebar] untuk cakram tutup siku/lutut.

Contoh (lengan bawah ayah: pergelangan 340, sendi 58; perlu pendek 15%):
  python scripts/pampat-pita.py profil karakter/dad_forearm.png
  python scripts/pampat-pita.py pampat karakter/dad_forearm.png karakter/dad_forearm_p.png --pita 80 320 --k .84 --titik 58 340
"""
import argparse
import sys

import numpy as np
from PIL import Image


def alpha(im):
    return np.array(im.convert('RGBA'))[:, :, 3] > 40


def cmd_profil(a):
    m = alpha(Image.open(a.part))
    w = m.sum(1)
    nz = np.where(w > 0)[0]
    print(f'{a.part}: {m.shape[1]}x{m.shape[0]}  isi baris {nz[0]}..{nz[-1]}')
    print(' '.join(f'{y}:{int(w[y])}' for y in range(0, m.shape[0], a.tiap)))


def pampat(im, a_, b_, k):
    w, h = im.size
    nm = max(1, round((b_ - a_) * k))
    out = Image.new('RGBA', (w, h - (b_ - a_) + nm), (0, 0, 0, 0))
    out.paste(im.crop((0, 0, w, a_)), (0, 0))
    out.paste(im.crop((0, a_, w, b_)).resize((w, nm), Image.LANCZOS), (0, a_))
    out.paste(im.crop((0, b_, w, h)), (0, a_ + nm))
    peta = lambda y: y if y <= a_ else (a_ + (y - a_) * k if y < b_ else y - (b_ - a_) + nm)
    return out, peta


def cmd_pampat(a):
    im = Image.open(a.part).convert('RGBA')
    A, B = a.pita
    if a.k is None and a.kurangi is None:
        sys.exit('isi --k atau --kurangi')
    k = a.k if a.k is not None else (B - A - a.kurangi) / (B - A)
    out, peta = pampat(im, A, B, k)
    out.save(a.keluar)
    print(f'{a.keluar}: {out.width}x{out.height} (dari {im.height}, k={k:.3f})')
    for y in a.titik or []:
        print(f'  titik {y} -> {peta(y):.1f}')


def cmd_potong(a):
    im = Image.open(a.part).convert('RGBA')
    w, _ = im.size
    Y = a.y
    if a.bulat:
        m = alpha(im)
        c = np.where(m[Y])[0]
        if not len(c):
            sys.exit(f'baris {Y} kosong')
        cx, rx = (c[0] + c[-1]) / 2, (c[-1] - c[0]) / 2 + 1
        ry = max(8, int(rx * .9))
        im = im.crop((0, 0, w, Y + ry))
        arr = np.array(im)
        yy, xx = np.mgrid[0:arr.shape[0], 0:w]
        keep = np.where(yy >= Y, ((xx - cx) / rx) ** 2 + ((yy - Y) / ry) ** 2 <= 1, True)
        arr[:, :, 3] = (arr[:, :, 3] * keep).astype(np.uint8)
        im = Image.fromarray(arr)
        print(f'ujung bulat: pusat ({cx:.0f},{Y}), rx {rx:.0f}, ry {ry} -> pasang *End di y~{Y}')
    else:
        im = im.crop((0, 0, w, Y))
    im.save(a.keluar)
    print(f'{a.keluar}: {im.width}x{im.height}')


def cmd_tutup(a):
    im = Image.open(a.part).convert('RGBA')
    arr = np.array(im).astype(float)
    x, y = int(a.x), int(a.y)
    p = arr[max(0, y - 3):y + 4, max(0, x - 3):x + 4].reshape(-1, 4)
    p = p[p[:, 3] > 200]
    if not len(p):
        sys.exit('titik itu transparan; pilih titik di dalam potongan, sedikit di bawah sendi')
    c = p[:, :3].mean(0)
    lebar = int(alpha(im)[y].sum())
    print(f"cap:['#{int(c[0]):02X}{int(c[1]):02X}{int(c[2]):02X}',{lebar}]")


ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sub = ap.add_subparsers(dest='cmd', required=True)
s = sub.add_parser('profil'); s.add_argument('part'); s.add_argument('--tiap', type=int, default=20); s.set_defaults(f=cmd_profil)
s = sub.add_parser('pampat'); s.add_argument('part'); s.add_argument('keluar'); s.add_argument('--pita', type=int, nargs=2, required=True)
s.add_argument('--k', type=float); s.add_argument('--kurangi', type=float); s.add_argument('--titik', type=float, nargs='*'); s.set_defaults(f=cmd_pampat)
s = sub.add_parser('potong'); s.add_argument('part'); s.add_argument('keluar'); s.add_argument('--y', type=int, required=True)
s.add_argument('--bulat', action='store_true'); s.set_defaults(f=cmd_potong)
s = sub.add_parser('tutup'); s.add_argument('part'); s.add_argument('x', type=float); s.add_argument('y', type=float); s.set_defaults(f=cmd_tutup)
a = ap.parse_args()
a.f(a)
