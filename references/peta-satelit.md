# Peta satelit — explainer yang bergerak di atas peta dunia

Gaya ketujuh explainer. Dunianya **satu peta satelit** yang disusuri kamera dari awal sampai akhir: untuk
skala dunia peta melengkung menjadi **bola dunia**, untuk skala negara/provinsi bola membuka lagi menjadi
**peta datar**. Wilayah yang disebut menyala, jalur tergambar, muatan berlayar, pin berkartu muncul tepat
saat namanya diucapkan.

Cocok untuk: geografi, rute dan perjalanan, perdagangan/komoditas (ekspor-impor, sentra produksi), sejarah
penjelajahan, perbandingan antarnegara, isu wilayah. Kurang cocok untuk detail tingkat kota (citra tidak
cukup tajam — pakai gaya jurnalisme foto) dan untuk topik yang tidak punya "tempat".

Starter: `assets/starter-explainer-peta.html`. Data: `scripts/peta-siapkan.py`.

## Yang membuatnya terbaca sebagai video peta

1. **Satu peta, tanpa potongan.** Babak berganti karena kamera terbang (mundur → bergeser → mendekat),
   bola dunia berputar, atau peta melengkung/membuka — bukan cut atau fade antar-section.
2. **Wilayah yang disebut menyala** — isi warna tembus + pendar di luar tepi + garis tepi terang — tepat
   saat namanya diucapkan. Wilayah konteks boleh menyala redup.
3. **Jalur yang tergambar maju** dengan kepala bercahaya. Dua jenis: jalur laut (putus-putus, menempel di
   permukaan, lewat titik bantu di laut) untuk perjalanan nyata; busur dagang (lingkaran besar yang
   melengkung naik) untuk arus barang/data/orang.
4. **Muatan berjalan di ujung jalur**: potongan gambar benda (kapal, karung, bibit, kontainer) yang
   menghadap arah geraknya. Ini tanda tangan gerak yang paling kuat di gaya ini.
5. **Pin berkartu**: titik + cincin berdenyut + tangkai + kartu (nama + sub-label, ikon opsional). Untuk
   wilayah luas pakai label area tanpa titik.
6. **Benda nyata di atas peta** (potongan gambar realistis, latar dihapus) dan instrumen data yang
   menempel pada dunia: angka besar, blok tahun yang berputar seperti odometer, diagram bagian, grid
   sepuluh benda untuk proporsi, bar.
7. **Nada peta mengikuti babak**: satelit untuk masa kini, sepia arsip untuk sejarah (dipicu peristiwa
   yang terlihat — stempel tahun jatuh + sapuan cahaya), redup saat teks/angka sedang dibaca.

Warna sorotan, kartu, dan huruf **lahir dari topik** lewat style brief (satu warna utama untuk subjek, satu
warna kedua untuk pembanding) — bukan dari video referensi. Token di starter sengaja netral.

## Data peta: dari mana dan seberapa tajam

`scripts/peta-siapkan.py` mengunduh dan menyiapkan semuanya. **Minta izin user sebelum menjalankannya** —
sebutkan sumber dan perkiraan ukurannya (`--rencana` mencetak rencana unduhan tanpa mengunduh).

```
python scripts/peta-siapkan.py aset --negara IDN,JPN --provinsi IDN --detail "90,-16,146,10@100" --rencana
python scripts/peta-siapkan.py aset --negara IDN,JPN --provinsi IDN --detail "90,-16,146,10@100"
python scripts/peta-siapkan.py aset --negara IDN --provinsi IDN --detail "90,-16,146,10@100" --detail "99.5,-7,107.5,0@240"
```

| Sumber | Isi | Lisensi |
|---|---|---|
| NASA GIBS (WMS) `BlueMarble_ShadedRelief_Bathymetry` | darat satelit + kedalaman laut berbayang (laut dangkal terang, palung gelap) — bawaan | domain publik |
| NASA GIBS `BlueMarble_NextGeneration` | darat satelit, laut gelap polos | domain publik |
| Natural Earth negara 1:50 jt / 1:10 jt | batas negara untuk topeng dunia / wilayah detail | domain publik |
| Natural Earth provinsi 1:10 jt (±41 MB) | provinsi/negara bagian, hanya bila `--provinsi` | domain publik |

Tulis kreditnya di layar (mis. di kartu penutup): "Peta: NASA Blue Marble, Natural Earth".

**Ketajaman menentukan zoom yang boleh dipakai:**

| Lapisan | Ketajaman | Untuk |
|---|---|---|
| dunia 8192 × 4096 | ±23 px/derajat | bola dunia, benua, kawasan |
| detail 100 px/derajat | ±1,1 km/px | negara, pulau besar, kepulauan |
| detail 240 px/derajat | ±460 m/px (batas citra ±500 m) | provinsi, selat, teluk |
| kota | — | tidak cukup tajam; pakai foto/gaya jurnalisme |

Batasan: maks. 2 lapisan detail; kotak detail tidak boleh melewati garis 180°; tiap sisi ≤ 8192 px; maks.
63 wilayah terindeks (nilai piksel topeng = indeks × 4). Nama provinsi mengikuti Natural Earth (mis.
"Jakarta Raya", "Yogyakarta") — salin dari daftar yang dicetak skrip. Kode negara = ADM0_A3 (ISO-3).

**Kenapa `tekstur.js`:** WebGL menolak gambar lokal yang dibuka lewat `file://` (dianggap lintas-asal).
`<script src>` lokal dan data URI diizinkan, jadi citra + topeng dibungkus base64 di `aset/tekstur.js`
(±5–8 MB) dan `index.html` tetap bisa diklik dua kali.

## Mesin (sudah ada di starter)

- **Jaring lintang-bujur 1° × 1° di WebGL2.** Vertex shader menghitung dua proyeksi dan mencampurnya
  dengan `uG`: datar `x = cx + R·Δλ`, `y = cy − R·(φ − φ0)`; bola ortografis `X = cosφ·sinΔλ`,
  `Y = cosφ0·sinφ − sinφ0·cosφ·cosΔλ`, sisi belakang (`Z < 0`) dibuang, kedalaman mencegah tumpang tindih
  saat morf. Di tengah morf peta tampak "melengkung" — momen yang paling disukai di gaya ini.
- **Tekstur berlapis**: dunia + detail dengan tepi dilembutkan, mipmap + anisotropi, `REPEAT` di bujur
  (bola bisa berputar melewati garis 180°).
- **Sorotan di shader**: topeng indeks dibaca `NEAREST` tanpa konversi warna; 4 sampel untuk isi, 2 cincin
  × 12 sampel (7 px dan 17 px di layar, lewat turunan `dFdx/dFdy`) untuk pendar luar dan garis tepi dalam.
  Warna per indeks, kuat per indeks dari jadwal. Topeng terhalus yang menutupi titik itu yang dipakai.
- **Nada**: pengangkat kontras + saturasi, sepia, redup, sapuan cahaya diagonal, gelap tepi bola + kabut
  atmosfer, halo CSS di belakang bola.
- **HUD diproyeksikan dengan rumus yang sama** (`proj()` di JS = vertex shader), jadi pin, jalur, dan
  muatan menempel tepat di peta dan memudar sendiri saat masuk ke balik bola (`visZ`).
- Kinerja: ≤ 10 ms/frame di GPU pada 1080 × 1920; `snap.mjs` memakai GPU, jadi verifikasi tetap cepat.

## Kamera

Keyframe `[t, bujur, lintang, R, bola, y_pusat, ease, lengkung]` — fungsi murni dari waktu.

- **R**: untuk bola = jari-jari di layar (px); untuk peta datar = `Z(px per derajat)`.
- **Bujur tidak dibungkus**: 114 → −68 berputar ke barat, 262 → 475 berputar ke timur. Dengan ini bola bisa
  dipilih berputar ke arah mana pun.
- Zoom diinterpolasi di skala log; **lengkung** (angka ke-8) membuat kamera mundur di tengah penerbangan
  jauh. Napas kecil (±0,6 %) sudah tertanam, dan tiap babak diberi key "tahan" yang sedikit bergeser
  supaya kamera tidak pernah diam total.

Patokan 9:16 (1080 × 1920):

| Skala | Mode | R |
|---|---|---|
| dunia, rute antarbenua | bola | 420–560 px (y pusat 960; turunkan ke 1000–1350 bila ada judul di atas) |
| kawasan (Asia Tenggara, Eropa) | bola zoom (R 1100–1300) atau datar | datar 18–30 px/° |
| negara, kepulauan | datar | 20–80 px/° |
| provinsi, kota pelabuhan | datar | 140–180 px/° |

- **Skala dunia → bola, skala regional → datar.** Morf terjadi *selama* zoom (bola membuka sambil kamera
  menukik), bukan berdiri sendiri. Di peta datar jangan pernah terlihat tepi peta atau kutub.
- **Negara yang berjauhan di bola**: putar bola berurutan dan nyalakan tiap negara saat lewat di depan.
  Detik lewatnya dihitung dari fungsi kamera (`camAt(t).lon`), bukan ditebak.
- **Rute panjang**: kamera mengikuti muatan sambil bola berputar, lalu mendekat saat tiba.

## Sorotan wilayah

```js
sorot('IDN', [[3.6,0],[4.1,.85],[7.0,.85],[7.6,0]]);         // negara + semua provinsinya
sorot('Bali', [[5.2,0],[5.6,.95],[7.0,.35]], KEDUA);           // satu provinsi, warna kedua
```

- Menyala tepat di kata yang menyebutnya (±0,1 dtk sebelum). Subjek 0,85–1; konteks 0,15–0,3; padam saat
  babaknya selesai.
- Satu warna utama untuk subjek, satu warna kedua untuk "yang lain/pembanding". Paling banyak ±5 wilayah
  menyala bersamaan.
- Saat menyorot satu provinsi di dalam negara yang sedang menyala, turunkan provinsi lain ke 0,15–0,2 —
  pendar akan muncul di batasnya dan terbaca sebagai sorotan.

## Jalur dan muatan

- `jalurLaut([[lon,lat], …])` — spline di permukaan bola lewat titik bantu. **Pilih titik bantu di laut**
  (cek di peta: jalur yang memotong daratan langsung terlihat salah); untuk pelayaran sejarah ikuti rute
  yang masuk akal (mis. memutari tanjung, lewat selat). Gambar putus-putus.
- `busur(a, b)` — lingkaran besar dengan lengkung naik sebanding jaraknya; garis utuh.
- Kemunculan lewat `maju` (progres 0→1) dan `tampak` (opasitas), keduanya keyframe.
- Muatan: `muatan(html, ikutJalur(J, maju), {hadap})` — `hadap: 1` untuk gambar yang menghadap kiri,
  `-1` untuk yang menghadap kanan, `0` untuk benda yang tidak perlu berbalik.
- Garis terang diberi lapis bawah gelap supaya tetap terbaca di peta terang (sepia) maupun gelap.

## Pin, label, kartu

- Ukuran minimum ponsel: nama 42 px, sub-label 31 px, label area 40 px.
- **Sisi kartu (`sisi`) dan panjang tangkai (`stem`) dipilih per pin** supaya kartu tidak menutup pin lain,
  benda (muatan, potongan gambar), atau keluar dari frame. Pin dekat tepi kanan → kartu ke kiri. Dua
  negara bertetangga → satu kartu ke kiri, satu ke kanan dengan tangkai yang berbeda tinggi.
- Pin yang akan terbawa ke tepi bola saat bola berputar dikeluarkan **sebelum** putaran (kartu yang
  terpotong tepi frame terlihat ceroboh).
- Banyak titik di kawasan kecil (kota-kota satu benua) → sebar pilihan kotanya atau zoom lebih dekat.
- Elemen yang harus tetap terlihat di atas efek layar (air, asap) diletakkan di lapisan atas:
  `jangkar(..., {lapis: layar})`.

## Elemen pendukung yang terbukti

- **Blok tahun (stempel)**: kolom digit yang bergulir seperti odometer (`carry` pada pergantian puluhan);
  jatuhnya memicu nada sepia; menepi ke pojok (skala ±0,55) saat ruang tengah dibutuhkan; keluar saat
  eranya berakhir.
- **Bencana/peristiwa di lokasi** (banjir, kebakaran): lapisan SVG yang bentuknya fungsi dari waktu
  (gelombang = jumlah sinus), dua lapis + buih + riak, tepi miring bila datangnya dari satu arah.
- **Proporsi**: grid sepuluh benda yang sama, lalu sebagian berbalik menjadi benda lain (lebih terasa
  daripada persen). Pecahan dibangun dari elemen sendiri — glyph pecahan di font terlalu kecil.
- **Kota/negara konsumen**: benda kecil (cangkir, kotak, ikon produk) muncul di lokasi-lokasi itu.

## Komposisi 9:16

- Judul di sepertiga atas, sebaiknya di atas area laut (gelap) atau dengan bayangan; kartu gelap tembus.
- Bila ada judul di atas, turunkan bola (y pusat 1000–1350). Semua teks berakhir di atas 75 % tinggi.
- Kartu tidak melewati x ≈ 1000 (tepi kanan dipakai ikon aplikasi).

## Suara

VO + SFX (`scripts/sfx.py`): whoosh untuk penerbangan dan putaran bola, pop untuk pin/label/benda, hantam
untuk judul dan stempel, tik untuk penghitung dan deretan, ding untuk sorotan penting, swell untuk zoom.
Ukur dengan `python scripts/sfx.py ukur sfx.json sfx.wav vo.wav` — target rata-rata 8–12 dB di bawah VO.

## Verifikasi

Potret dengan `snap.mjs` di: tiap titik tengah penerbangan, tiap morf, tiap pin muncul, tiap jalur selesai,
dan babak sepia. Periksa: kartu saling tutup, kartu terpotong tepi, teks terbaca di peta terang, wilayah
yang menyala benar (indeks), jalur tidak memotong daratan. Chrome tidak bisa membuka `file://` dengan path
yang sangat panjang — kerjakan di folder dengan path pendek.

## Jebakan

| Gejala | Sebab | Obat |
|---|---|---|
| Peta kosong saat dibuka lewat klik dua kali | WebGL menolak gambar lokal di `file://` | citra + topeng lewat `aset/tekstur.js` (data URI) |
| Wilayah yang menyala salah/acak | nilai topeng berubah karena konversi warna/filter | `UNPACK_COLORSPACE_CONVERSION_WEBGL = NONE`, `NEAREST`, indeks × 4 |
| Tepi sorotan berkedip/bocor | turunan dihitung setelah `discard` | hitung `dFdx/dFdy` dan sampel tekstur sebelum `discard` |
| Sepia terlihat cokelat berlumpur | ujung gelap sepia terlalu gelap | laut cokelat sedang, darat krem (ujung gelap diangkat) |
| Jalur hilang di peta terang | garis terang di atas latar terang | lapis bawah gelap di bawah garis |
| Kartu menutupi benda/pin lain | sisi/tangkai bawaan | atur `sisi` dan `stem` per pin |
| Benda tertutup efek layar | jangkar di lapisan HUD, efek di atasnya | `lapis: layar` |
| Kartu terpotong tepi saat bola berputar | pin masih tampil saat diputar ke tepi | keluarkan pin sebelum putaran |
| Ikon kota saling tumpuk | terlalu rapat untuk zoom itu | sebar kota atau zoom lebih dekat |
| Tepi peta/kutub terlihat | zoom datar terlalu jauh | skala dunia pakai bola |
| Citra kota buram | batas resolusi citra (±500 m) | gaya jurnalisme foto untuk tingkat kota |
| Lapisan detail tidak muncul | kotak melewati garis 180° | pecah atau geser kotaknya |
