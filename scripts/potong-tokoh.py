"""POTONG LEMBAR TOKOH: lembar bagian tubuh dari generator gambar -> bahan siap pakai untuk
starter-explainer-panggung-lentur-gambar.html (cara membuat lembarnya: references/kartun-lentur.md, "Tokoh gambar").

  python potong-tokoh.py tokoh.json                      tulis tokoh-gambar.js + potongan/<tokoh>/*.png + periksa.jpg
  python potong-tokoh.py tanam index.html satu.html      gabungkan tokoh-gambar.js ke dalam satu berkas HTML

tokoh.json (lokasi lembar relatif terhadap berkas ini):
  { "anak":  { "dasar": "anak",   "badan": "anak-badan.png",  "lengan": ["anak-lengan.png", "anak-telapak.png"] },
    "kakak": { "dasar": "dewasa", "badan": "kakak-badan.png", "lengan": ["kakak-lengan.png", "kakak-telapak.png"],
               "kepala": "kerudung", "bawah": "rok", "lengan_baju": "panjang" } }

Pilihan per tokoh:
  dasar        "anak" | "dewasa": ukuran bawaan badan, lengan, sepatu
  kepala       "rambut" (kepala polos + rambut terpisah) | "kerudung" (kepala berhijab + kain bahu)
  bawah        "celana" (pinggul + satu kaki) | "rok"
  lengan_baju  "pendek" | "panjang"
  ukuran       { "rambut": 296, "rok": [308, 331] }  lebar, atau [lebar, tinggi], dalam satuan lokal tokoh
  urutan       nama potongan di lembar badan bila susunannya berbeda (dibaca baris atas lalu bawah, kiri ke kanan)
  telinga      [0.44, 0.79]  baris telinga (bagian dari tinggi kepala) bila deteksinya meleset
  samakan_baju true | false  samakan warna lengan baju ke badan (bawaan: true untuk lengan pendek)

Butuh numpy, opencv-python, pillow. Lembar: PNG atau WebP berlatar transparan. Contoh lengkap yang bisa langsung
dijalankan: assets/contoh-tokoh/lentur/tokoh.json."""
import sys, json, re, base64, io, pathlib
import numpy as np, cv2
from PIL import Image, ImageDraw

R = 1.9                                                     # piksel keluaran per satuan lokal tokoh
SEMUA = ['santai', 'genggam-b', 'buka', 'tunjuk-b', 'jempol', 'jepit-b', 'rebah']     # -b = punggung tangan
TELAPAK = ['genggam', 'tunjuk', 'jepit']
# lebar potongan dalam satuan lokal, dan tinggi relatif terhadap skala lebarnya
UKURAN = {'kepala': 245.8, 'rambut': 299, 'kerudung': 280}
DASAR = {'anak': {'badan': 163.5, 'pinggul': 197, 'kaki': 75.3, 'juntai': 197, 'rok': 259, 'sepatu-samping': 109.8, 'sepatu-depan': 78.3, 'lengan': 166.6, 'rasio-sepatu': .796},
         'dewasa': {'badan': 195.2, 'pinggul': 235, 'kaki': 86, 'juntai': 234.6, 'rok': 308.8, 'sepatu-samping': 123.4, 'sepatu-depan': 80.9, 'lengan': 181.2, 'rasio-sepatu': .904}}
RASIO = {'pinggul': .95, 'kaki': 1.163, 'juntai': .861, 'rok': .9015}
# angka `ukur` untuk tokoh() yang cocok dengan ukuran potongan di atas
UKUR = {'anak': {'kaki': 304, 'lengan': .95}, 'dewasa': {'kaki': 402, 'lengan': .93}}
UKUR_KEPALA = {'rambut': {'kepala': .633, 'mata': 67, 'leher': -9, 'ikutK': .66}, 'kerudung': {'kepala': .755, 'mata': 60, 'ikutK': .76}}
PANGGUL = {('anak', 'celana'): 1.16, ('dewasa', 'celana'): 1.38, ('anak', 'rok'): 1.18, ('dewasa', 'rok'): 1.4}

halus = lambda v, n: np.convolve(np.pad(v, n, 'edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid')
LAB = lambda a: cv2.cvtColor(a[..., :3] / 255, cv2.COLOR_RGB2LAB)
heks = lambda c, k=(1, 1, 1): '#%02x%02x%02x' % tuple(int(v * q) for v, q in zip(c, k))


def bagian(f, nama):
    """Potongan terpisah di satu lembar, baris atas lalu bawah, kiri ke kanan."""
    im = Image.open(f)
    if im.mode != 'RGBA': sys.exit(f'{f}: latarnya tidak transparan. Buat ulang dengan latar transparan atau hapus latarnya dulu.')
    a = np.array(im).astype(np.float32); a[..., 3] = np.clip((a[..., 3] - 40) / 200, 0, 1) * 255      # bintik samar di latar dibuang
    k, lab, st, c = cv2.connectedComponentsWithStats((a[..., 3] > 60).astype('uint8'))
    q = [i for i in range(1, k) if st[i, 4] > a.shape[0] * a.shape[1] * .00108]
    if len(q) != len(nama):
        for i in q: print('  potongan di x %d y %d, %d x %d' % tuple(st[i, :4]))
        sys.exit(f'{f}: ditemukan {len(q)} potongan, seharusnya {len(nama)} ({", ".join(nama)}). Potongan yang bersentuhan terbaca satu.')
    satu = max(st[i, 1] for i in q) < min(st[i, 1] + st[i, 3] for i in q)                             # semua sebaris?
    q.sort(key=lambda i: (0 if satu else c[i][1] > a.shape[0] * .55, st[i, 0])); out = {}
    for n, i in zip(nama, q):
        x, y, w, h = st[i, :4]; p = 6; x0, y0 = max(0, x - p), max(0, y - p); b = a[y0:y + h + p, x0:x + w + p].copy()
        b[..., 3] *= cv2.dilate((lab[y0:y + h + p, x0:x + w + p] == i).astype('uint8'), np.ones((5, 5))); out[n] = b
    return out


def skala(b, u, uy=None):
    f, g = u * R, (uy or u) * R; p = b.copy(); p[..., :3] *= p[..., 3:] / 255
    s = cv2.resize(p, (round(b.shape[1] * f), round(b.shape[0] * g)), interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_CUBIC)
    s[..., 3] = np.clip(s[..., 3], 0, 255); s[..., :3] /= np.maximum(s[..., 3:], 1) / 255
    return np.clip(s, 0, 255)


def normal(b, acuan, sumbu, f=None):
    """Lembar yang jauh lebih kecil/besar disamakan dulu, supaya lebar pudar dan ambang piksel di bawah tetap cocok."""
    f = f or acuan / b.shape[sumbu]
    if .65 < f < 1.5: return b
    p = b.copy(); p[..., :3] *= p[..., 3:] / 255; s = cv2.resize(p, None, fx=f, fy=f, interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_CUBIC)
    s[..., 3] = np.clip(s[..., 3], 0, 255); s[..., :3] = np.clip(s[..., :3] / (np.maximum(s[..., 3:], 1) / 255), 0, 255); return s


def tepi(b):
    m = b[..., 3] > 128; ada = m.any(1)
    return np.where(ada, m.argmax(1), 0), np.where(ada, m.shape[1] - 1 - m[:, ::-1].argmax(1), 0)


def samakan(b, m, tujuan):
    """Geser warna daerah m (0-1) ke warna tujuan: lembar yang berbeda selalu sedikit beda warna."""
    L = LAB(b); t = LAB(np.float32(tujuan).reshape(1, 1, 3))[0, 0] - np.median(L[(m > .9) & (b[..., 3] > 250)], 0)
    b[..., :3] = np.clip(cv2.cvtColor((L + t * m[..., None]).astype(np.float32), cv2.COLOR_LAB2RGB), 0, 1) * 255; return b


def baris_telinga(k, r, H):
    """Telinga = baris yang menonjol keluar dari lengkung tengkorak."""
    y = np.arange(H); q = np.r_[int(.30 * H):int(.41 * H), int(.84 * H):int(.91 * H)]; t = np.r_[int(.36 * H):int(.88 * H)]; keluar = []
    for e, s in ((k, -1), (r, 1)):
        d = s * (e - np.polyval(np.polyfit(q, e[q], 3), y))[t]
        if d.max() > .03 * H: keluar.append(t[d > .008 * H])
    return (int(min(v[0] for v in keluar) - .035 * H), int(min(max(v[-1] for v in keluar) + .045 * H, .84 * H))) if keluar else None


class Tokoh:
    def __init__(s, nama, c, folder):
        s.nama, s.c, s.dir, s.bahan, s.gbr = nama, c, folder, {}, {}
        s.u = {**UKURAN, **DASAR[c.get('dasar', 'dewasa')], **c.get('ukuran', {})}
        s.kerudung, s.rok, s.pendek = c.get('kepala') == 'kerudung', c.get('bawah') == 'rok', c.get('lengan_baju', 'pendek') == 'pendek'
        urut = c.get('urutan') or (['kerudung', 'juntai', 'badan'] if s.kerudung else ['kepala', 'rambut', 'badan']) + (['rok'] if s.rok else ['pinggul', 'kaki']) + ['sepatu-samping', 'sepatu-depan']
        P = bagian(folder / c['badan'], urut); s.kepala_hijab(P) if s.kerudung else s.kepala_rambut(P)
        s.badan(P['badan']); s.bawah_rok(P['rok']) if s.rok else s.bawah_celana(P['pinggul'], P['kaki']); s.sepatu(P)
        for i, f in enumerate(c['lengan']):
            f = f if isinstance(f, dict) else {'lembar': f, 'urutan': SEMUA if i == 0 else TELAPAK}; s.lengan(folder / f['lembar'], f['urutan'])
        D, bw = c.get('dasar', 'dewasa'), 'rok' if s.rok else 'celana'; b = s.bahan['badan']
        tg = b['kelim'] / R / (.948 if s.kerudung else 1.035); k, r = tepi(np.array(s.gbr['badan'], np.float32)); y0, y1 = (int(b['kelim'] - u * tg * R) for u in (.75, .58))
        lb = float((r - k)[y0:y1].max()) / 2 / R                # setengah lebar dada: pangkal lengan harus berada DI DALAM badan, bukan di sampingnya
        s.ukur = {'kaki': UKUR[D]['kaki'], 'badan': round(tg), **UKUR[D], 'bahu': round(lb * (1.14 if s.kerudung else .866) / 98, 2), **({} if s.kerudung else {'bahuY': round(.055 * tg), 'rentang': 10}), **UKUR_KEPALA['kerudung' if s.kerudung else 'rambut'], 'panggul': PANGGUL[D, bw], **({} if s.rok else {'pinggul': .95})}
        s.gaya = {'gambar': nama, 'kulit': heks(s.kulit), 'kulitG': heks(s.kulit, (.855, .77, .67)), **({'model': 'hijab'} if s.kerudung else {}), **({'bawah': 'rok'} if s.rok else {}), 'sepatu': heks(s.kaus), 'sepatuG': heks(s.kaus, (.62, .62, .66))}
        kurang = [n for n in SEMUA + TELAPAK if 'lengan-' + n not in s.bahan]
        if kurang: print(f'  {nama}: pose tangan belum ada: {", ".join(kurang)}')

    def simpan(s, n, b, **k):
        i = Image.fromarray(b.round().astype('uint8')); d = s.dir / 'potongan' / s.nama; d.mkdir(parents=True, exist_ok=True); i.save(d / f'{n}.png')
        o = io.BytesIO(); i.save(o, 'WEBP', quality=93, method=4); s.gbr[n] = i
        s.bahan[n] = dict(w=b.shape[1], h=b.shape[0], **{a: round(float(v), 1) for a, v in k.items()}, src='data:image/webp;base64,' + base64.b64encode(o.getvalue()).decode())

    def besar(s, n, b):
        """(satuan per piksel mendatar, tegak) untuk potongan n; 12 = pinggiran kosong yang disisakan bagian()"""
        v = s.u[n]; w = (v[0] if isinstance(v, list) else v) / (b.shape[1] - 12)
        return w, (v[1] / (b.shape[0] - 12) if isinstance(v, list) else w * (s.u['rasio-sepatu'] if n == 'sepatu-depan' else RASIO.get(n, 1)))

    def kepala_rambut(s, P):
        kp = normal(P['kepala'], 470, 0); H, W = kp.shape[:2]; k, r = tepi(kp); m = np.zeros((H, W), bool); m[int(.256 * H):int(.704 * H), int(.223 * W):int(.742 * W)] = 1
        s.kulit = np.median(kp[m][:, :3], 0); dagu = H - 6; y = np.arange(H); X = np.arange(W)[None]; u, _ = s.besar('kepala', kp); muka = kp.copy()
        t = s.c.get('telinga'); t = tuple(int(v * H) for v in t) if t else baris_telinga(k, r, H)
        if t:                                               # telinga dipisah supaya bisa bergeser sendiri saat kepala menoleh
            a, b = t; g = int(.12 * H); q = np.r_[a - g:a, b:min(b + int(.081 * H), int(.9 * H))]; kiri, kanan = (np.polyval(np.polyfit(q, e[q], 3), y) for e in (k, r))
            jd = .017 * H * np.sin(np.pi * np.clip((y - a) / (b - a), 0, 1)); kiri, kanan = kiri + jd, kanan - jd; cx = (kiri[int(.638 * H)] + kanan[int(.638 * H)]) / 2; tl = (y > a) & (y < b)
            muka[..., 3] *= np.where(tl[:, None], np.clip(X - kiri[:, None], 0, 1) * np.clip(kanan[:, None] - X, 0, 1), 1)
            for n, mm in (('telinga-ki', np.clip((kiri[:, None] + 52 - X) / 26, 0, 1)), ('telinga-ka', np.clip((X - kanan[:, None] + 52) / 26, 0, 1))):
                e = kp.copy(); e[..., 3] *= mm * np.clip((y - a + 6) / 10, 0, 1)[:, None] * np.clip((b + 6 - y) / 10, 0, 1)[:, None]; s.simpan(n, skala(e, u), cx=cx * u * R, dagu=dagu * u * R)
        else: cx = (k[int(.638 * H)] + r[int(.638 * H)]) / 2
        print(f'  {s.nama}: telinga di baris', tuple(round(float(v) / H, 2) for v in t) if t else 'tidak ada'); s.simpan('kepala', skala(muka, u), cx=cx * u * R, dagu=dagu * u * R)
        rb = P['rambut']; u, uy = s.besar('rambut', rb); s.simpan('rambut', skala(rb, u, uy), cx=rb.shape[1] / 2 * u * R)

    def kepala_hijab(s, P):
        hj = normal(P['kerudung'], 529, 0); H, W = hj.shape[:2]; L = LAB(hj); pusat = L[int(.42 * H):int(.56 * H), int(.42 * W):int(.58 * W)].reshape(-1, 3)
        m = ((np.linalg.norm((L - np.median(pusat, 0)) * [.6, 1, 1], axis=2) < 24) & (hj[..., 3] > 200)).astype('uint8')                     # lubang wajah = kulit di tengah
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5))); _, lb, st, _ = cv2.connectedComponentsWithStats(m); i = 1 + st[1:, 4].argmax()
        m = cv2.morphologyEx((lb == i).astype('uint8'), cv2.MORPH_CLOSE, np.ones((15, 15))); x, y, w, h = st[i, :4]; print(f'  {s.nama}: lubang wajah {w} x {h} dari {W} x {H}')
        s.kulit = np.median(hj[cv2.erode(m, np.ones((61, 61))) > 0][:, :3], 0); isi = cv2.erode(m, np.ones((9, 9))).astype(np.float32); col = hj[..., :3] * isi[..., None]; pel, bob = col.copy(), isi.copy()
        for g in (9, 21, 51, 101):                          # kulit dilebarkan ke bawah kain: menoleh tidak pernah membuka celah
            c2, w2 = cv2.GaussianBlur(col, (0, 0), g / 2), cv2.GaussianBlur(isi, (0, 0), g / 2); kos = bob < .5; t = c2 / np.maximum(w2, 1e-4)[..., None]
            pel = np.where(kos[..., None] & (w2 > .02)[..., None], t, pel); bob = np.where(kos & (w2 > .02), 1, bob)
        plat = np.dstack([pel, cv2.GaussianBlur(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (45, 45))).astype(np.float32), (0, 0), 1.2) * 255])
        kain = hj.copy(); kain[..., 3] *= 1 - cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3))).astype(np.float32), (0, 0), 1); u, _ = s.besar('kerudung', hj)
        for n, b in (('wajah', plat), ('kerudung', kain)): s.simpan(n, skala(b, u), cx=(x + w / 2) * u * R, dagu=(y + h) * u * R)
        b = P['juntai']; u, uy = s.besar('juntai', b); s.simpan('juntai', skala(b, u, uy), cx=b.shape[1] / 2 * u * R)

    def badan(s, b):
        H = b.shape[0]; k, r = tepi(b); u, uy = s.besar('badan', b); a = s.c.get('baris_baju', .755); m = (np.abs(np.arange(H)[:, None] - a * H) < .072 * H) & (b[..., 3] > 250)
        s.baju = np.median(b[m][:, :3], 0); s.simpan('badan', skala(b, u, uy), cx=(k[-60] + r[-60]) / 2 * u * R, kelim=(H - 13) * uy * R)

    def bawah_celana(s, pg, kk):
        pg = normal(pg, 460, 1); u, uy = s.besar('pinggul', pg); tg = pg.shape[1] // 2; m = pg[..., 3] > 128; sel = next((i for i in range(60, pg.shape[0]) if not m[i, tg - 25:tg + 25].all()), pg.shape[0] - 26); pg = pg[:sel + 26]
        yy, xx = np.mgrid[:pg.shape[0], :pg.shape[1]]; dx = abs(xx - tg); pt = sel - 9 + 7 * (dx / 40) ** 2      # selangkangan dipotong melengkung
        a = pg[..., 3] > 128; lp, kn = np.where(a, xx, 9999).min(1), np.where(a, xx, -1).max(1); sm = np.clip(np.minimum(xx - lp[:, None], kn[:, None] - xx) / 16, 0, 1); lw = np.clip((yy - 80) / 40, 0, 1)
        wq = np.clip((dx - 34) / 9, 0, 1); pg[..., :3] *= (1 - .3 * np.clip(1 - (pt - yy) / 9, 0, 1) * (1 - np.clip((dx - 22) / 12, 0, 1)))[..., None]; cx = pg.shape[1] / 2 * u * R
        # belakang: tepi tegas, digambar sebelum kaki. depan: memudar ke paha, digambar sesudahnya
        pb = pg.copy(); pb[..., 3] *= np.clip(np.minimum(pt, sel - 2) - yy + .5, 0, 1) * np.clip((90 - dx) / 20, 0, 1); pb[..., :3] *= (1 - .3 * np.clip(1 - (np.minimum(pt, sel - 2) - yy) / 9, 0, 1) * np.clip((dx - 22) / 12, 0, 1))[..., None]; s.simpan('pinggul-belakang', skala(pb, u, uy), cx=cx)
        pg[..., 3] *= (np.clip(pt - yy + .5, 0, 1) * (1 - wq) + np.clip((sel - 2 - yy) / 26, 0, 1) * wq) * (1 - lw + lw * sm); s.simpan('pinggul', skala(pg, u, uy), cx=cx, selang=sel * uy * R)
        u, uy = s.besar('kaki', kk); H, W = kk.shape[:2]; s.simpan('kaki', skala(kk, u, uy), cx=W / 2 * u * R, panggul=.23 * W * uy * R, tumit=(H - 8) * uy * R)

    def bawah_rok(s, b): u, uy = s.besar('rok', b); s.simpan('rok', skala(b, u, uy), cx=b.shape[1] / 2 * u * R)

    def sepatu(s, P):
        b = P['sepatu-samping']; u, uy = s.besar('sepatu-samping', b); s.simpan('sepatu-samping', skala(b, u, uy), cx=.236 * b.shape[1] * u * R)      # mata kaki
        k, r = tepi(b); s.kaus = np.median(b[14:24, k[20] + 6:r[20] - 5, :3].reshape(-1, 3), 0)               # warna kaus kaki / tungkai di balik rok
        b = P['sepatu-depan']; u, uy = s.besar('sepatu-depan', b); s.simpan('sepatu-depan', skala(b, u, uy), cx=b.shape[1] / 2 * u * R)

    def lengan(s, f, nama):
        """Batas manset dan pergelangan diukur per lengan lalu diambil mediannya: semua lengan di satu lembar memang identik."""
        B = bagian(f, nama); z = 900 / float(np.median([b.shape[0] for b in B.values()])); B = {n: normal(b, 0, 0, z) for n, b in B.items()}; info = []   # satu faktor untuk selembar: ukuran tangan tetap sebanding
        for b in B.values():
            k, r = tepi(b); H = b.shape[0]; cx = (k + r) // 2; L = LAB(b); w = halus((r - k).astype(float), 4); y = int(H * (.62 if s.pendek else .66))
            q = int(H * .8); kl = np.median(L[y - 20:y + 20, cx[y] - 12:cx[y] + 13].reshape(-1, 3), 0) if s.pendek else np.median(L[q, cx[q] - 12:cx[q] + 13], 0)
            while y > 60 and np.linalg.norm(np.median(L[y, cx[y] - 14:cx[y] + 15], 0) - kl) < 14: y -= 1
            a = max(y + 14, int(H * .52)); info.append((y, a + int(w[a:int(H * .78)].argmin()), H))
        man, wr = (int(np.median([i[j] for i in info])) for j in (0, 1)); bahu = round(wr * .104); u = s.u['lengan'] / (wr - bahu); q = u * R
        geser = max(abs(i[j] - v) for i in info for j, v in ((0, man), (1, wr)))
        print(f'  {s.nama}: {f.name} manset {man}, pergelangan {wr}' + (f'  PERIKSA: antar lengan berbeda sampai {geser} px' if geser > 40 else ''))
        for n, b in B.items():
            k, r = tepi(b); H = b.shape[0]; L = LAB(b); b = samakan(b, (np.clip((np.arange(H) - man - 1) / 3, 0, 1)[:, None] * np.ones((1, b.shape[1]))).astype(np.float32), s.kulit)
            if s.c.get('samakan_baju', s.pendek):
                mb = np.zeros(b.shape[:2], np.float32); d = np.linalg.norm(L - np.median(L[60:120][b[60:120, :, 3] > 250], 0), axis=2); mb[:man] = np.clip((34 - d[:man]) / 12, 0, 1); b = samakan(b, mb, s.baju)
            g = halus(((k + r) / 2).astype(float), 10); g[wr:] = g[wr - 6]; g[:110] = g[110]; c0 = g[wr]; W = b.shape[1] + 80; o = np.zeros((H, W, 4), np.float32)     # sumbu lengan diluruskan
            for i in range(H): o[i] = cv2.warpAffine(b[i:i + 1], np.float32([[1, 0, 40 + c0 - g[i]], [0, 1, 0]]), (W, 1))
            s.simpan('lengan-' + n, skala(o, u), cx=(40 + c0) * q, bahu=bahu * q, manset=man * q, perg=wr * q)


def periksa(T, f):
    """Semua potongan dengan garis sendi: merah = sumbu, biru = bahu/manset/pergelangan, dagu, kelim."""
    S = Image.new('RGB', (2000, 560 * len(T) * 2), '#8fa3ad'); d = ImageDraw.Draw(S); y = 0
    for t in T:
        for L in ([n for n in t.gbr if not n.startswith('lengan')], [n for n in t.gbr if n.startswith('lengan')]):
            z = min(1, 1980 / sum(t.gbr[n].width + 10 for n in L), 520 / max(t.gbr[n].height for n in L)); x = 10
            for n in L:
                i = t.gbr[n]; i = i.resize((max(1, round(i.width * z)), max(1, round(i.height * z)))); S.paste(i, (x, y + 22), i); m = t.bahan[n]; d.line([(x + m['cx'] * z, y + 22), (x + m['cx'] * z, y + 22 + i.height)], '#e02020')
                for a in ('bahu', 'manset', 'perg', 'dagu', 'kelim', 'panggul', 'tumit', 'selang'):
                    if a in m: d.line([(x, y + 22 + m[a] * z), (x + i.width, y + 22 + m[a] * z)], '#2050ff')
                d.text((x, y + 6), f'{t.nama} {n}', '#fff'); x += i.width + round(10 * z)
            y += 560
    S.save(f, quality=88)


def main(a):
    if len(a) == 3 and a[0] == 'tanam':
        p = pathlib.Path(a[1]); h = p.read_text(encoding='utf-8'); m = re.search(r'<script src="([^"]*tokoh-gambar\.js)"></script>', h)
        if not m: sys.exit('baris <script src="…tokoh-gambar.js"> tidak ditemukan')
        js = (p.parent / m[1]).read_text(encoding='utf-8'); pathlib.Path(a[2]).write_text(h[:m.start()] + '<script>\n' + js + '</script>' + h[m.end():], encoding='utf-8'); print(a[2]); return
    if len(a) != 1: sys.exit(__doc__)
    f = pathlib.Path(a[0]); C = json.loads(f.read_text(encoding='utf-8')); T = [Tokoh(n, c, f.parent) for n, c in C.items()]; J = lambda o: json.dumps(o, separators=(',', ':'))
    isi = ',\n'.join(f'{J(t.nama)}:{{\n' + ',\n'.join(f'{J(n)}:{J(m)}' for n, m in t.bahan.items()) + '}' for t in T)
    (f.parent / 'tokoh-gambar.js').write_text(f'/* dibuat scripts/potong-tokoh.py: bagian tubuh tertanam, {R} piksel per satuan lokal. Jangan diedit. */\nconst RP = {R}, TOKOH_GAMBAR = {J({t.nama: dict(ukur=t.ukur, gaya=t.gaya) for t in T})}, BAHAN = {{\n{isi}}};\n', encoding='utf-8')
    periksa(T, f.parent / 'periksa.jpg'); print('tokoh-gambar.js', (f.parent / 'tokoh-gambar.js').stat().st_size // 1024, 'KB · lihat periksa.jpg')


if __name__ == '__main__': main(sys.argv[1:])
