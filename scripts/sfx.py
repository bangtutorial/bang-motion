"""Efek suara (SFX) untuk video: disintesis sendiri, deterministik, tanpa berkas unduhan dan tanpa lisensi pihak lain.

Empat perintah:

  python sfx.py pustaka aset/sfx
      Tulis semua suara ke folder (untuk didengar dulu satu per satu).

  python sfx.py campur sfx.json sfx.wav
      Susun cue di sfx.json menjadi SATU trek SFX sepanjang video. Trek ini diputar di pratinjau HTML
      bersama audio rekaman (<audio id="sfx">), dan dipakai saat export MP4.

  python sfx.py campur sfx.json audio-akhir.wav --gabung sumber.mp4
      Sama, lalu dicampur dengan audio rekaman menjadi satu trek akhir untuk MP4.

  python sfx.py campur sfx.json sfx.wav --redam vo.mp3 [--gabung vo.mp3]
      Trek SFX otomatis turun 6 dB selama suara orang berbunyi, lalu kembali. Dengan --gabung, VO ikut dicampur.

  python sfx.py ukur sfx.json sfx.wav vo.wav
      Bandingkan keras SFX dengan suara orang (VO/rekaman) di detik tiap cue. Target: rata-rata
      8-12 dB di bawah ucapan. Atur "master" dulu (sekali geser untuk semua), baru "db" per cue.

  python sfx.py amplop vo.mp3 amplop.js
      Keras-pelannya VO per 1/60 detik, untuk membuka-tutup mulut tokoh yang berbicara (window.VO_ENV).

Format sfx.json (t = detik saat KEJADIAN VISUALNYA; tiap suara punya titik jangkar sendiri — whoosh
memuncak di t, benturan/pop/tik berbunyi tepat di t):

  {"durasi": 53.10, "master": 0,
   "cue": [
     {"t": 7.80, "suara": "bakar", "db": -10, "arah": 1},
     {"t": 5.98, "suara": "hantam", "db": -12},
     {"t": 8.30, "suara": "pop", "db": -16, "nada": 2},
     {"t": 43.32, "suara": "tik", "db": -26, "ulang": 12, "jarak": 0.06},
     [14.20, "tik", -20]
   ]}

  master: geser keras seluruh trek SFX (dB) setelah didengar bersama suara orang.
  db    : keras suara relatif (0 = puncak -3 dBFS). SFX duduk DI BAWAH suara orang: kebanyakan -16..-26.
  nada  : geser nada dalam semitone (variasi untuk suara yang berulang).
  arah  : 1 = bergerak kiri->kanan, -1 = kanan->kiri (whoosh, bakar). pan: posisi tetap -1..1.
  ulang/jarak : ulangi cue sebanyak n kali dengan jarak detik (penghitung, deretan item).
  dur   : panjang bunyi (dtk) untuk suara yang bisa diatur panjangnya. naik: 1 / -1 = siulan meluncur naik / turun.
  gema  : 0-1, seberapa banyak bunyi masuk ke gema ruang (di dalam benda, ruangan, gua). Luar ruang: 0.
  berkas: rekaman sendiri pengganti "suara", mis. {"t": 4.6, "berkas": "sfx/bersin.wav", "db": -9}. "jangkar" = detik
          di dalam berkas yang harus jatuh tepat di t (bawaan 0). Pakai ini untuk suara mulut manusia dan kayu bila ada
          rekamannya: semprot, hirup, lega, dan kayu buatan kode paling jauh dari aslinya.
  Di tingkat atas boleh ada "redam": "vo.mp3" (sama dengan --redam).

Suara umum: whoosh, whoosh-pendek, bakar (film burn/light leak), pop, hantam (judul besar), tik, ding,
bip, flatline, glitch (digantikan/rusak), swell (zoom halus), naik (riser, dur bisa diatur).
Suara kartun: plop, siul*, pegas* (boing), karet* (derit balon), desir (ayunan tangan), mendarat, langkah, genggam,
kayu, kaca, ketuk, hirup, semprot (bersin/semburan), lega (embusan), kunyah, teguk, tetes, desis*, cerek*, setrum*,
sirene*, gelembung*, air*. Suasana (pasang di -28..-36 dB): angin*, burung*, jangkrik*.   * = menerima "dur".
Butuh numpy; --gabung/--redam/ukur butuh ffmpeg di PATH (atau FFMPEG=<path>).
"""
import argparse, inspect, json, os, subprocess, sys, wave, zlib
import numpy as np

SR = 48000
FF = os.environ.get('FFMPEG', 'ffmpeg')


def _rng(*kunci):
    return np.random.default_rng(zlib.crc32(repr(kunci).encode()))


def _t(dur):
    return np.arange(int(dur * SR)) / SR


def svf(x, fc, q=0.7, mode='bp'):
    """Filter state-variable (Chamberlin) dengan cutoff yang boleh berubah per sampel."""
    n = len(x)
    fc = np.broadcast_to(np.asarray(fc, float), (n,))
    f = 2 * np.sin(np.pi * np.clip(fc, 20, SR / 6.5) / SR)
    d = 1.0 / q
    lp = bp = 0.0
    out = np.empty(n)
    for i in range(n):
        hp = x[i] - lp - d * bp
        bp += f[i] * hp
        lp += f[i] * bp
        out[i] = bp if mode == 'bp' else lp if mode == 'lp' else hp
    return out


def _sweep(f0, f1, t, tau):
    """Sinus dengan frekuensi meluncur eksponensial f0 -> f1 (konstanta waktu tau)."""
    f = f1 + (f0 - f1) * np.exp(-t / tau)
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def _lonceng(n, puncak=.6):
    u = np.linspace(0, 1, n)
    p = u ** (np.log(.5) / np.log(puncak))
    return np.sin(np.pi * p) ** 2


def whoosh(g, dur=.7, f0=300, f1=3200, puncak=.6):
    n = int(dur * SR)
    b = _lonceng(n, puncak)
    z = g.standard_normal(n)
    fc = f0 * (f1 / f0) ** b
    x = svf(z, fc, 1.3, 'bp') + .35 * svf(z, fc * .45, .8, 'lp')
    return x * b ** 1.4, dur * puncak


def whoosh_pendek(g):
    return whoosh(g, .32, 700, 5200, .55)


def bakar(g):
    """Film burn / light leak: sapuan terang + kilau berdesis + dentum lembut di puncak (tempat potongan)."""
    x, jangkar = whoosh(g, .9, 240, 4200, .6)
    n = len(x)
    t = _t(.9)
    b = _lonceng(n, .6)
    kilau = svf(g.standard_normal(n), 7200, 3, 'bp') * b * (1 + .5 * np.sin(2 * np.pi * 17 * t))
    k = np.clip(t - jangkar, 0, None)
    dentum = (t >= jangkar) * _sweep(85, 48, k, .08) * np.exp(-k / .32)
    return x + .45 * kilau + 1.1 * dentum, jangkar


def pop(g):
    t = _t(.16)
    env = (1 - np.exp(-t / .0015)) * np.exp(-t / .035)
    klik = g.standard_normal(len(t)) * np.exp(-t / .002) * .25
    return _sweep(950, 330, t, .025) * env + klik, 0.0


def hantam(g):
    """Benturan untuk judul besar: sub yang turun + badan berdesis singkat + klik."""
    t = _t(1.0)
    sub = _sweep(95, 42, t, .09) * np.exp(-t / .3)
    badan = svf(g.standard_normal(len(t)), 900, .7, 'lp') * np.exp(-t / .05) * 1.4
    klik = g.standard_normal(len(t)) * np.exp(-t / .0025) * .3
    return sub + badan + klik, 0.0


def tik(g):
    t = _t(.045)
    return (svf(g.standard_normal(len(t)), 3600, 4, 'bp') * np.exp(-t / .006) * 2
            + np.sin(2 * np.pi * 2300 * t) * np.exp(-t / .004)), 0.0


def ding(g):
    t = _t(1.4)
    x = sum(a * np.sin(2 * np.pi * 1320 * r * t) * np.exp(-t / tau)
            for r, a, tau in [(1, 1, .9), (2.0, .4, .5), (3.01, .25, .32), (4.16, .15, .2)])
    return x * (1 - np.exp(-t / .003)), 0.0


def _nada(dur, hz, lepas):
    t = _t(dur)
    env = np.minimum(1, t / .005) * np.minimum(1, (dur - t) / lepas)
    return np.sin(2 * np.pi * hz * t) * env


def bip(g):
    return _nada(.13, 1000, .01), 0.0


def flatline(g):
    return _nada(1.1, 1000, .45), 0.0


def glitch(g):
    n = int(.22 * SR)
    x = np.zeros(n)
    i = 0
    while i < n:
        m = int(SR * g.uniform(.012, .032))
        jenis = g.integers(3)
        if jenis == 0:
            hz = g.uniform(180, 1500)
            x[i:i + m] = np.sign(np.sin(2 * np.pi * hz * np.arange(m) / SR))[:n - i] * .6
        elif jenis == 1:
            z = np.repeat(g.standard_normal(m // 8 + 1), 8)[:m]
            x[i:i + m] = (np.round(z * 3) / 3)[:n - i] * .7
        i += m + int(SR * g.uniform(0, .012))
    t = _t(.22)
    return x * np.exp(-t / .12), 0.0


def swell(g):
    """Desir rendah yang naik — pendamping zoom halus, nyaris tak terdengar sebagai 'efek'."""
    t = _t(.6)
    u = t / .6
    x = svf(g.standard_normal(len(t)), 120 + 1000 * u ** 2, .8, 'lp')
    return x * u ** 1.5 * np.minimum(1, (.6 - t) / .1), 0.0


def naik(g, dur=1.2):
    t = _t(dur)
    u = t / dur
    x = svf(g.standard_normal(len(t)), 400 * (5000 / 400) ** u, 1.5, 'bp')
    nada = np.sin(2 * np.pi * np.cumsum(220 * 4 ** u) / SR) * .3
    return (x + nada) * u ** 2 * np.minimum(1, (dur - t) / .08), 0.0


# ---------------------------------------------------------------- suara kartun
def saring(x, bawah=None, atas=None, orde=2):
    """Penyaring cepat lewat FFT (lengkung Butterworth): buang di bawah `bawah` Hz dan di atas `atas` Hz."""
    n = len(x) + 4096
    f = np.fft.rfftfreq(n, 1 / SR) + 1e-6
    h = np.ones(len(f))
    if bawah:
        h /= np.sqrt(1 + (bawah / f) ** (2 * orde))
    if atas:
        h /= np.sqrt(1 + (f / atas) ** (2 * orde))
    return np.fft.irfft(np.fft.rfft(x, n) * h, n)[:len(x)]


def _lekuk(t, *titik):
    """Selubung dari titik (detik, nilai)."""
    a = np.array(titik, float)
    return np.interp(t, a[:, 0], a[:, 1])


def _osc(f):
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def _satu(x):
    return x / (np.abs(x).max() + 1e-9)


def _modal(t, daftar):
    """Benda padat yang dipukul: beberapa ragam (Hz, kuat, detik luruh)."""
    return sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in daftar) * (1 - np.exp(-t / .0006))


def plop(g):
    t = _t(.13)
    return _osc(360 + 900 * (t / .13) ** 1.6) * np.exp(-t / .032) * (1 - np.exp(-t / .002)), 0.0


def siul(g, dur=.8, naik=1):
    """Siulan geser: benda terlempar / melayang naik (naik=1) atau jatuh (naik=-1)."""
    t = _t(dur)
    u = t / dur
    f = 620 * (1900 / 620) ** (u if naik > 0 else 1 - u) * (1 + .018 * np.sin(2 * np.pi * 6.5 * t) * np.minimum(1, t / .2))
    x = _osc(f) + .16 * _osc(f * 2) + .05 * _osc(f * 3) + .04 * _satu(saring(g.standard_normal(len(t)), 900, 5000))
    return x * _lekuk(t, (0, 0), (.03, 1), (dur * .8, .8), (dur, 0)), 0.0


def pegas(g, dur=.7):
    t = _t(dur)
    p = 150 * (1 + .55 * t / dur) * (1 + .5 * np.exp(-t * 5) * np.sin(2 * np.pi * 15 * t * (1 + .4 * t)))
    return (_osc(p) + .55 * _osc(p * 2.01) + .3 * _osc(p * 3.02) + .16 * _osc(p * 5.1)) * np.exp(-t * 3.7 / dur) * (1 - np.exp(-t * 400)) * np.minimum(1, (dur - t) / .02), 0.0


def karet(g, dur=.34):
    """Derit karet/balon: gesek-lepas yang nadanya merayap naik dan bergetar."""
    t = _t(dur)
    goyang = _satu(saring(g.standard_normal(len(t)), None, 45))
    ph = np.cumsum(_lekuk(t, (0, 620), (dur * .6, 1150), (dur, 1035)) * (1 + .05 * goyang)) / SR
    gesek = np.tanh(3 * np.sin(2 * np.pi * ph)) + .4 * np.sin(4 * np.pi * ph)
    getar = .45 + .55 * np.abs(np.sin(np.pi * np.cumsum(55 * (1 + .4 * goyang)) / SR)) ** .6
    x = (_satu(svf(gesek, 2100, 1.4, 'bp')) + .25 * _satu(gesek)) * getar * _lekuk(t, (0, 0), (.015, 1), (dur * .75, .8), (dur, 0))
    return x + .06 * saring(g.standard_normal(len(t)), 2000, 8000) * getar * np.minimum(1, (dur - t) / .02), 0.0


def desir(g):
    return whoosh(g, .26, 800, 3400, .5)


def _kerikil(g, dur, n, bawah=1300, atas=6000):
    y = np.zeros(int((dur + .02) * SR))
    for _ in range(n):
        w = g.uniform(.002, .008)
        u = _t(w)
        i = int(g.beta(1.1, 2.6) * dur * SR)
        y[i:i + len(u)] += g.standard_normal(len(u)) * np.exp(-u / w * 4) * g.pareto(2.4) ** .7
    return _satu(saring(y, bawah, atas))


def mendarat(g):
    t = _t(.4)
    x = _sweep(90, 45, t, .04) * np.exp(-t / .08) + 1.1 * _satu(saring(g.standard_normal(len(t)), 60, 900, 1)) * np.exp(-t / .05)
    k = _kerikil(g, .2, 60)
    x[:len(k)] += .35 * k
    return x * np.minimum(1, (.4 - t) / .05), 0.0


def langkah(g):
    t = _t(.16)
    x = .8 * _sweep(150, 70, t, .02) * np.exp(-t / .03) + .5 * _satu(saring(g.standard_normal(len(t)), 200, 1100)) * np.exp(-t / .02)
    k = _kerikil(g, .09, 22)
    x[:len(k)] += .45 * k
    return x, 0.0


def genggam(g):
    """Tepukan telapak saat tangan menangkap sesuatu: tiga sentuhan yang hampir bersamaan."""
    t = _t(.2)
    e = sum((t >= o) * np.exp(-np.maximum(0, t - o) / .012) * a for o, a in ((0, .6), (.004, .6), (.008, 1)))
    return _satu(saring(g.standard_normal(len(t)), 1000, 6000)) * e + .15 * _sweep(260, 120, t, .015) * np.exp(-t / .03), 0.0


def kayu(g):
    t = _t(.3)
    return _modal(t, [(410, 1, .05), (790, .6, .035), (1340, .4, .022), (2150, .22, .012)]) + .25 * g.standard_normal(len(t)) * np.exp(-t / .002), 0.0


def kaca(g):
    t = _t(.7)
    return _modal(t, [(2130, 1, .16), (3560, .6, .11), (5290, .35, .07), (7240, .2, .04)]) + .2 * g.standard_normal(len(t)) * np.exp(-t / .0015), 0.0


def ketuk(g):
    t = _t(.09)
    return _modal(t, [(680, 1, .014), (1480, .5, .008)]) + .3 * _satu(saring(g.standard_normal(len(t)), 900, 5000)) * np.exp(-t / .005), 0.0


def _napas(g, dur, f, titik):
    """Desis berformant, warna suara mulut. f: [(Hz awal, Hz akhir, kuat)]."""
    t = _t(dur)
    z = g.standard_normal(len(t))
    x = sum(a * _satu(svf(z, np.linspace(p, q, len(t)), 3.2, 'bp')) for p, q, a in f) + .2 * _satu(saring(z, 3000, 9000))
    return x * _lekuk(t, *titik)


def hirup(g):
    """Tarikan napas pendek sebelum bersin/berteriak."""
    return _napas(g, .34, [(620, 980, 1), (1500, 2100, .8), (2700, 3300, .5)], [(0, 0), (.22, 1), (.3, .7), (.34, 0)]), 0.0


def semprot(g):
    """Semburan bersin: 'HA' bersuara sangat pendek lalu 'tsyuu' berdesis."""
    dur = .5
    t = _t(dur)
    p = 250 * np.exp(-t / .22)
    ph = np.cumsum(p) / SR
    vok = sum(np.sin(2 * np.pi * ph * k) / k for k in range(1, 12))
    vok = _satu(svf(vok, 950 - 500 * np.minimum(1, t / .2), 3, 'bp') + .3 * vok) * _lekuk(t, (0, 0), (.008, 1), (.07, .6), (.24, .14), (dur, 0))
    z = _napas(g, dur, [(3300, 1500, 1), (5200, 2600, .7)], [(0, 0), (.012, 1), (.13, .75), (.3, .25), (dur, 0)])
    return .8 * vok + z, 0.0


def lega(g):
    return _napas(g, .95, [(450, 390, 1), (1000, 860, .6), (2300, 2000, .5)], [(0, 0), (.16, 1), (.4, .7), (.95, 0)]), 0.0


def kunyah(g):
    """Kres: ratusan retakan kecil acak."""
    y = np.zeros(int(.4 * SR))
    for _ in range(120):
        q, w = g.beta(1.1, 2.4) * .34, g.uniform(.002, .009)
        u = _t(w)
        i = int(q * SR)
        y[i:i + len(u)] += (.6 * g.standard_normal(len(u)) * np.exp(-u / w * 4) + np.sin(2 * np.pi * g.uniform(900, 3800) * u) * np.exp(-u / w * 5)) * g.pareto(2.2) ** .8 * np.exp(-q * 5)
    return np.tanh(_satu(saring(y, 400, 7000)) * 2.2), 0.0


def teguk(g):
    t = _t(.19)
    p = _lekuk(t, (0, 310), (.05, 170), (.1, 230), (.19, 430))
    return (_osc(p) + .4 * _osc(p * 2)) * _lekuk(t, (0, 0), (.02, 1), (.07, .45), (.11, .95), (.19, 0)), 0.0


def _letup(g, dur, laju, f0, f1):
    """Gelembung-gelembung kecil: tiap letup nadanya naik."""
    y = np.zeros(int(dur * SR))
    q = 0.0
    while True:
        q += g.exponential(1 / laju)
        if q > dur - .1:
            return _satu(y)
        w = g.uniform(.03, .085)
        u = _t(w)
        f = np.exp(g.uniform(np.log(f0), np.log(f1)))
        i = int(q * SR)
        y[i:i + len(u)] += _osc(f * (1 + 1.1 * u / w)) * np.exp(-u / w * 4) * (1 - np.exp(-u * 900)) * g.uniform(.3, 1)


def gelembung(g, dur=1.2):
    return _letup(g, max(.2, dur), 18, 220, 850), 0.0


def tetes(g):
    t = _t(.12)
    return _osc(900 * (1 + 1.3 * t / .12)) * np.exp(-t / .02) * (1 - np.exp(-t * 1500)), 0.0


def desis(g, dur=1.0):
    t = _t(dur)
    return saring(g.standard_normal(len(t)), 2200, 11000) * (1 - np.exp(-t / .012)) * np.exp(-t * 2.8 / dur) * np.minimum(1, (dur - t) / .03), 0.0


def cerek(g, dur=1.4):
    """Cerek mendidih: desis bernada yang meninggi. Untuk tahan marah/pedas."""
    t = _t(dur)
    p = _lekuk(t, (0, 2400), (dur * .45, 2930), (dur, 2900))
    z = g.standard_normal(len(t))
    x = .6 * _satu(svf(z, p, 10, 'bp')) + .36 * _satu(svf(z[::-1], p * 1.31, 10, 'bp')) + .5 * _osc(p * (1 + .006 * _satu(saring(z, None, 60)))) + .08 * _satu(saring(z, 3000, 11000))
    return x * np.minimum(1, (t / dur) ** 1.6 * 1.2) * np.minimum(1, (dur - t) / .05), 0.0


def setrum(g, dur=1.2):
    t = _t(dur)
    ph = np.cumsum(95 + 210 * (t / dur) ** 1.4) / SR
    putus = np.repeat(g.random(int(dur * 90) + 2), int(SR / 90) + 1)[:len(t)]
    putus = saring(.35 + .65 * (putus > .35), None, 300)
    x = _satu(svf((2 * (ph % 1) - 1) * putus, np.linspace(700, 3600, len(t)), 2.8, 'bp')) + .25 * _satu(saring(g.standard_normal(len(t)), 3500)) * putus
    return x * _lekuk(t, (0, 0), (.02, 1), (dur * .5, .75), (dur - .08, 1), (dur, 0)), 0.0


def sirene(g, dur=2.0):
    t = _t(dur)
    f = saring(np.where((t * 2.86) % 1 < .5, 740., 560.) - 650, None, 40, 1) + 650
    return saring(np.tanh(2.2 * _osc(f)) + .3 * _osc(f * 2), 300, 2600) * _lekuk(t, (0, 0), (.03, 1), (dur - .15, 1), (dur, 0)), 0.0


def air(g, dur=2.0):
    """Siraman/banjir: deru berlapis + buih."""
    t = _t(dur)
    e = _lekuk(t, (0, 0), (dur * .05, .55), (dur * .38, 1), (dur * .58, .75), (dur * .97, .1), (dur, 0))
    a, b = g.standard_normal(len(t)), g.standard_normal(len(t))
    x = saring(a, 60, 420) * 2.2 + saring(a, 350, 2600) * .9 * (1 + .3 * np.sin(2 * np.pi * 1.7 * t)) + saring(b, 2500, 9500) * .33
    return _satu(x * e) + .5 * _letup(g, max(.3, dur), 55, 220, 1300)[:len(t)] * e, 0.0


def _suasana(t, dur):
    return np.minimum(1, np.minimum(t / min(.5, dur / 4), (dur - t) / min(.6, dur / 4)))


def angin(g, dur=6.0):
    """Angin: dua desir beresonansi yang nadanya naik-turun pelan."""
    t = _t(dur)
    z = g.standard_normal(len(t))
    m, n = (_satu(saring(g.standard_normal(len(t)), None, c)) for c in (.7, .5))
    x = _satu(svf(z, 560 * 2 ** (.8 * m), 6, 'bp')) + .5 * _satu(svf(z[::-1], 1180 * 2 ** (.7 * n), 8, 'bp')) + .03 * _satu(saring(z, 1500, 6000))
    return x * (.6 + .4 * m) * _suasana(t, dur), 0.0


def burung(g, dur=6.0):
    """Kicau jarang: beberapa cicit pendek per kelompok, tinggi-rendahnya acak-tetap."""
    t = _t(dur)
    y = np.zeros(len(t))
    q = g.uniform(.1, .5)
    while q < dur - .7:
        f, w = g.uniform(2900, 4600), g.uniform(.05, .09)
        for k in range(g.integers(2, 6)):
            u = _t(w)
            i = int((q + k * w * 1.7) * SR)
            if i + len(u) < len(y):
                y[i:i + len(u)] += _osc(f * (1 + .22 * np.sin(np.pi * u / w * g.uniform(.8, 1.6)))) * np.sin(np.pi * u / w) ** 1.5 * g.uniform(.4, 1)
        q += g.uniform(.7, 1.9)
    return y * _suasana(t, dur), 0.0


def jangkrik(g, dur=6.0):
    t = _t(dur)
    x = 0
    for f, r, o in ((4350, 2.1, 0), (4720, 1.7, .33)):
        q = (t * r + o) % 1
        x = x + np.sin(2 * np.pi * f * t) * (q < .34) * np.maximum(0, np.sin(2 * np.pi * 27 * t)) ** 2 * np.sin(np.pi * np.minimum(1, q / .34))
    return x * _suasana(t, dur), 0.0


KARTUN = (plop, siul, pegas, karet, desir, mendarat, langkah, genggam, kayu, kaca, ketuk, hirup, semprot, lega, kunyah, teguk,
          tetes, desis, cerek, setrum, sirene, gelembung, air, angin, burung, jangkrik)
SUASANA = {'angin', 'burung', 'jangkrik', 'gelembung'}
SUARA = {'whoosh': whoosh, 'whoosh-pendek': whoosh_pendek, 'bakar': bakar, 'pop': pop, 'hantam': hantam,
         'tik': tik, 'ding': ding, 'bip': bip, 'flatline': flatline, 'glitch': glitch, 'swell': swell, 'naik': naik,
         **{f.__name__: f for f in KARTUN}}


def buat(nama, g, **kw):
    if nama not in SUARA:
        sys.exit(f'suara tidak dikenal: {nama}. Pilihan: {", ".join(SUARA)}')
    x, jangkar = SUARA[nama](g, **kw)
    x = x / (np.abs(x).max() + 1e-9) * .708          # puncak -3 dBFS
    return x, jangkar


def geser_nada(x, st):
    if not st:
        return x
    k = 2 ** (st / 12)
    return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)


def tulis(path, st):
    st = np.clip(st, -1, 1)
    if st.ndim == 1:
        st = np.stack([st, st], 1)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())


def batasi(x, ambang=.85):
    """Pembatas lunak: hanya bagian di atas ambang yang dilengkungkan."""
    a = np.abs(x)
    atas = a > ambang
    y = x.copy()
    y[atas] = np.sign(x[atas]) * (ambang + (1 - ambang) * np.tanh((a[atas] - ambang) / (1 - ambang)))
    return y


def campur(cfg):
    N = int(cfg['durasi'] * SR) + 1
    out, basah = np.zeros((N, 2)), np.zeros((N, 2))
    for c in cfg['cue']:
        if isinstance(c, list):
            c = dict(zip(['t', 'suara', 'db'], c))
        for k in range(int(c.get('ulang', 1))):
            t = c['t'] + k * c.get('jarak', 0)
            c.setdefault('suara', 'berkas')
            bisa = inspect.signature(SUARA[c['suara']]).parameters if c['suara'] in SUARA else {}
            kw = {n: c[n] for n in ('dur', 'naik') if n in c and n in bisa}
            if c.get('berkas'):
                x, jangkar = audio_dari(c['berkas']).mean(1), c.get('jangkar', 0)
                x = x / (np.abs(x).max() + 1e-9) * .708
            else:
                x, jangkar = buat(c['suara'], _rng(c['suara'], round(t, 3)), **kw)
            x = geser_nada(x, c.get('nada', 0) + (k % 3 - 1) * c.get('acak_nada', 0))
            x = x * 10 ** (c.get('db', -18) / 20)
            if 'arah' in c:
                pan = np.linspace(-.6, .6, len(x)) * c['arah']
            else:
                pan = np.full(len(x), float(c.get('pan', 0)))
            sudut = (pan + 1) * np.pi / 4
            i0 = int(round((t - jangkar) * SR))
            a, b = max(0, i0), min(N, i0 + len(x))
            if b <= a:
                continue
            s = slice(a - i0, b - i0)
            out[a:b, 0] += x[s] * np.cos(sudut[s])
            out[a:b, 1] += x[s] * np.sin(sudut[s])
            if c.get('gema'):
                basah[a:b] += np.stack([x[s] * np.cos(sudut[s]), x[s] * np.sin(sudut[s])], 1) * c['gema']
    if basah.any():
        out += gema(basah)
    out = out * np.sqrt(2) * 10 ** (cfg.get('master', 0) / 20)
    return out * redam(cfg['redam'], N)[:, None] if cfg.get('redam') else out


def gema(x, dur=.9):
    """Gema ruang kecil (respons dihitung, bukan rekaman)."""
    m = len(x) + int(dur * SR)
    y = np.zeros_like(x)
    for k in (0, 1):
        t = _t(dur)
        h = saring(_rng('gema', k).standard_normal(len(t)) * np.exp(-t * 7.5), 250, 5200)
        h /= np.sqrt((h ** 2).sum())
        y[:, k] = np.fft.irfft(np.fft.rfft(x[:, k], m) * np.fft.rfft(h, m), m)[:len(x)] * .9
    return y


def redam(vo, N, turun=6):
    """Kurva penurun: SFX turun `turun` dB selama VO berbunyi, bergerak halus supaya tak terdengar memompa."""
    v = audio_dari(vo, N).mean(1)
    w = int(.02 * SR)
    r = np.sqrt(np.convolve(v ** 2, np.ones(w) / w, 'same')) + 1e-9
    k = np.clip((20 * np.log10(r) + 42) / 14, 0, 1)
    n = int(.12 * SR)
    langkah_ = k[:len(k) // 480 * 480].reshape(-1, 480).max(1)                 # puncak per 10 ms
    langkah_ = np.array([langkah_[max(0, i - 8):i + 7].max() for i in range(len(langkah_))])   # tahan antar suku kata
    k = np.interp(np.arange(N), np.arange(len(langkah_)) * 480 + 240, langkah_)
    k = np.convolve(k, np.hanning(n) / np.hanning(n).sum(), 'same')
    return 10 ** (-turun * k / 20)


def audio_dari(sumber, N=None):
    raw = subprocess.run([FF, '-v', 'error', '-i', sumber, '-vn', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<f4').reshape(-1, 2).astype(float)
    if N is None:
        return a
    if len(a) < N:
        a = np.vstack([a, np.zeros((N - len(a), 2))])
    return a[:N]


def ukur(cue, trek, suara):
    """Keras (RMS) SFX vs suara orang di jendela +-0,12 dtk sekitar tiap cue."""
    def mono(f):
        raw = subprocess.run([FF, '-v', 'error', '-i', f, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                             capture_output=True, check=True).stdout
        return np.frombuffer(raw, '<f4').astype(float)
    v, s = mono(suara), mono(trek)
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9) if len(x) else -120
    print(f'suara orang saat bicara: {db(v[np.abs(v) > .02]):.1f} dB')
    beda = []
    for c in json.load(open(cue, encoding='utf-8'))['cue']:
        if isinstance(c, list):
            c = dict(zip(['t', 'suara', 'db'], c))
        if c.setdefault('suara', 'berkas') in ('swell', 'naik') or c['suara'] in SUASANA:      # suara yang naik pelan tidak terukur adil di jendela pendek
            continue
        i = int(c['t'] * SR); w = slice(max(0, i - int(.12 * SR)), i + int(.12 * SR))
        ds, dv = db(s[w]), db(v[w])
        tanda = ''
        if dv > -40:
            beda.append(dv - ds)
            tanda = '  <- terlalu keras' if dv - ds < 5 else ('  <- tenggelam' if dv - ds > 18 else '')
        print(f"{c['t']:7.2f} {c['suara']:14s} sfx {ds:6.1f}  suara {dv:6.1f}{tanda}")
    if beda:
        m = float(np.mean(beda))
        saran = '' if 8 <= m <= 12 else f'  -> geser "master" sekitar {m - 10:+.0f} dB'
        print(f'selisih rata-rata saat bicara: {m:.1f} dB (target 8-12){saran}')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('pustaka'); p.add_argument('folder')
    c = sub.add_parser('campur'); c.add_argument('cue'); c.add_argument('keluar')
    c.add_argument('--gabung', help='rekaman sumber; audionya dicampur dengan SFX menjadi trek akhir')
    c.add_argument('--redam', help='berkas VO; SFX otomatis turun selama VO berbunyi')
    u = sub.add_parser('ukur'); u.add_argument('cue'); u.add_argument('trek'); u.add_argument('suara')
    e = sub.add_parser('amplop'); e.add_argument('vo'); e.add_argument('keluar')
    a = ap.parse_args()
    if a.cmd == 'amplop':
        v = np.abs(audio_dari(a.vo).mean(1))
        r = np.array([np.sqrt((v[max(0, i - 600):i + 600] ** 2).mean()) for i in range(0, len(v), SR // 60)])
        r = np.clip(r / (np.percentile(r[r > .01], 92) + 1e-9), 0, 1) ** .8 if (r > .01).any() else r * 0
        open(a.keluar, 'w').write('const VO_A = "' + ''.join(chr(48 + int(q * 40)) for q in r).replace(chr(92), '[')
                                  + '";\nwindow.VO_ENV = t => (VO_A.charCodeAt(Math.max(0, Math.min(VO_A.length - 1, Math.round(t * 60)))) - 48) / 40;\n')
        print(f'{a.keluar}: {len(r) / 60:.2f} dtk')
        return
    if a.cmd == 'ukur':
        ukur(a.cue, a.trek, a.suara)
        return
    if a.cmd == 'pustaka':
        os.makedirs(a.folder, exist_ok=True)
        for nama in SUARA:
            x, _ = buat(nama, _rng(nama, 0))
            tulis(os.path.join(a.folder, nama + '.wav'), x)
        print(f'{len(SUARA)} suara ditulis ke {a.folder}')
        return
    cfg = json.load(open(a.cue, encoding='utf-8'))
    if a.redam:
        cfg['redam'] = a.redam
    sfx = campur(cfg)
    if a.gabung:
        sfx = sfx + audio_dari(a.gabung, len(sfx))
    tulis(a.keluar, batasi(sfx))
    jumlah = sum(int((x.get('ulang', 1) if isinstance(x, dict) else 1)) for x in cfg['cue'])
    print(f'{a.keluar}: {jumlah} bunyi, {cfg["durasi"]:.2f} dtk, puncak {20*np.log10(np.abs(sfx).max()+1e-9):.1f} dBFS')


if __name__ == '__main__':
    main()
