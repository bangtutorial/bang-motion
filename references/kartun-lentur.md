# Kartun lentur — tokoh, gerak, kamera, dan suara untuk kartun panggung

Panduan `assets/starter-explainer-panggung-lentur.html`: **bawaan untuk semua kartun panggung yang punya
tokoh**. Aturan umum gaya panggung (satu panggung per adegan, nol caption, palet cerah) tetap di
`kartun-panggung.md`; berkas ini mengatur apa yang membuatnya bergerak seperti animasi 2D buatan tangan.

| Kebutuhan | Starter |
|---|---|
| Kartun bertokoh, makhluk kecil, akting, lelucon | **`starter-explainer-panggung-lentur.html`** |
| Sama, tapi tokohnya dari generator gambar (bertekstur) | `starter-explainer-panggung-lentur-gambar.html`, lihat "Tokoh gambar" di bawah |
| Tokoh generator gambar + daftar shot dan depth of field | `starter-explainer-panggung-raster.html` + aturan gerak di bawah |
| Harus jadi After Effects lewat ekspor JSX | `starter-explainer-panggung.html` (SVG/GSAP; canvas tidak ikut terekspor) |

Isi starter: satu berkas Canvas 2D, tanpa pustaka, tanpa aset, ±60 fps. Bagian 1–6 dan 8 adalah mesin yang
dipakai ulang; **bagian 7 (cerita) diganti seluruhnya**. Jangan menyisakan taman, balon, atau dua tokoh demo
kecuali memang itu ceritanya. Tokoh, warna, benda, dan panggung diturunkan dari naskah.

## Kenapa kartun terlihat kaku, dan obatnya

| Penyebab kaku | Obat di mesin ini |
|---|---|
| Semua bagian mulai dan berhenti bersamaan | **Selisih waktu.** Mata mendahului kepala ±0,1 dtk, kepala mendahului badan 0,05–0,08 dtk, rambut dan kain menyusul lewat pegas |
| Gerak lurus dari A ke B lalu berhenti mati | Tiap kanal lewat **pegas** (`f` 2,4–6 Hz, `z` .4–.6): lewat sedikit, lalu tenang |
| Tidak ada ancang-ancang | Aksi besar didahului gerak berlawanan ±0,2 dtk: jongkok sebelum lompat, menarik napas sebelum bersin |
| Tubuh seperti papan | Squash & stretch yang menjaga volume: `sq` badan ±.05–.19, `hs` kepala ±.07–.12 |
| Tangan bergerak di garis lurus | Y berangkat lebih dulu, X menyusul 0,03 dtk, jadi jalurnya melengkung |
| Diam = beku | Napas, ayunan kecil, dan kedip tak teratur selalu jalan. Jangan matikan |
| Kejadian beruntun tanpa jeda | Sesudah kejadian besar **tahan 0,3–0,6 dtk**; tatapan datar ke penonton membuat leluconnya kena |

Aksi yang meledak punya perbandingan yang jelas: ancang-ancang lama, ledakan sangat cepat (0,05–0,07 dtk),
pulih sedang (0,3–0,4 dtk). Kalau ketiganya sama panjang, hasilnya lembek.

## Tokoh

```js
const ibu = tokoh('ibu', {
  x: 1200, lantai: 900, s: .74, benih: 8,                      // benih = napas & kedip yang berbeda tiap tokoh
  ukur: { kaki: 362, badan: 224, kepala: .9, bahu: .93 },       // anak: kaki 286, badan 196, kepala 1
  gaya: { model: 'hijab', kulit: '#E3AE80', baju: '#FFF1D6', lengan: 'panjang', bawah: 'rok' },
  awal: { yaw: -.4 },                                           // keadaan sebelum detik 0
  main: a => { a.toleh(.6, -.5).lambai(1, 1.0, 2.4).jalan(3, 4.6, 700).jempol(1, 5); },
});
ibu.gambar(t);      // di dalam layer(cam, 1, …)
```

- `model`: `jabrik` `belah` `bob` `kuncir` `keriting` `hijab`. `bawah`: `pendek` `panjang` `rok`. `motif`: `polos` `garis` `saku`. `kacamata`: warna.
- Dua tokoh dalam satu video harus beda **siluet**, bukan cuma beda warna: tinggi, rambut, bentuk pakaian.
- Tiap warna punya pasangan gelapnya (`…G`) untuk bayangan. Bayangan selalu dari arah yang sama (kiri atas terang).
- Titik tubuh di dunia untuk benda, partikel, dan kamera: `mulut(t)`, `tangan(t, sisi)`, `kaki(t, sisi)`, `diKepala(t, x, y)`, `X(t)`, `H(t)`.

### Proporsi

Kepala boleh besar, tapi badan, lengan, dan kaki harus terbaca sebagai manusia. Lengan yang lebih panjang dari kaki adalah
kesalahan yang paling cepat terlihat aneh.

| Bagian | Ukuran |
|---|---|
| Kaki : badan | dewasa ±1,6 : 1, anak ±1,45 : 1 |
| Bahu → pergelangan | .88 × badan, dihitung mesin. Pergelangan jatuh di pinggul |
| Ujung jari saat menggantung | paha atas, tidak pernah sampai lutut |
| Lengan + tangan | selalu lebih pendek dari kaki; `ukur.kaki` yang terlalu kecil dinaikkan mesin |

Jadi cukup atur `kaki` dan `badan` (satuan lokal), lalu `kepala`, `bahu`, `lengan`, dan `tangan` sebagai pengali bila perlu.

### Aksi siap pakai (pakai ini dulu)

Satu aksi menulis ke banyak kanal dengan selisih waktu yang benar. Semua bisa dirangkai dan ditumpuk.

| Aksi | Untuk |
|---|---|
| `lihat(t, x, y)` `toleh(t, yaw, pitch)` | arah mata saja / mata → kepala → badan (−1..1) |
| `rasa(t, nama)` | `netral senang girang kaget cemas kesal mikir puas sedih tahan bersin bengong` |
| `angguk` `geleng` `kedip` | ya, tidak, kedip tambahan |
| `kaget(t, kuat, arah)` `lega(t)` `jongkok(t)` | reaksi seluruh badan |
| `tangan(sisi, t, [x, y], pose)` `lepas(sisi, t)` | gerak tangan bebas / kembali menggantung |
| `tunjuk(sisi, t, [x, y])` `jempol` `lambai(sisi, t0, t1)` `pikir` `dekap` `girang` | gestur jadi |
| `jalan(t0, t1, x)` `lompat(t, tinggi)` `angkat(t0, t1, fn)` | kaki menapak, melompat, mengambang |
| `bicara(t0, t1)` | mulut mengikuti VO; **hanya bila tokoh itu yang bicara**, bukan saat narator bicara |
| `pegang(sisi, t0, t1, fn)` | tangan menempel ke titik dunia `fn(t)` yang bergerak |
| `kunci(kanal, [t, nilai, durasi, ancang])` | akting khusus; tulis beberapa kanal dengan selisih, bukan satu |

Akting khusus (bersin di demo) disusun dari `kunci`: `pitch`, `hy`, `sq`, `lean`, `naik`, `mo`, `lid`, `brow`.
Kalau sebuah aksi akan dipakai lebih dari sekali, jadikan fungsi di `sutradara()`.

### Tangan, lengan, bahu

Bagian yang paling cepat membongkar kesan "buatan mesin". Aturannya sudah tertanam di mesin; jangan dilonggarkan.

- **Lima jari di semua pose**, tebal menirus, tiap jari kurva empat titik (pangkal, buku, ruas, ujung). Pose baru
  ditambah di `HP` dengan format yang sama, lalu diperiksa dari dekat.
- Lengan bawah, telapak, dan jari **satu siluet**. Tidak ada lingkaran sendi, tidak ada garis di pergelangan.
- **Lengan baju keluar dari dalam bahu.** Pangkalnya sewarna dan berada di dalam siluet badan, jadi tidak terlihat bulatan
  sendi. Satu lipatan tipis di ketiak sudah cukup. Manset dipotong dari bentuk lengan baju, tidak lebih lebar darinya.
- **Kain yang menutup bahu digambar di atas lengan** (hijab, selendang, tudung). Lengan yang menumpuk di atas kain terlihat
  seperti ditempel. Hanya tangan yang memang ke dada atau wajah yang muncul lagi di depan kain.
- Lengan = **dua ruas lurus dengan siku membulat**, bukan satu lengkungan mi. Siku jatuh ke luar-bawah; saat berjalan, ke
  belakang badan; saat tangan di dada atau wajah, siku tinggal di samping rusuk.
- **Arah telapak saat menggantung:** jempol di sisi badan, jari menekuk ke arah badan, punggung tangan di luar. Saat berjalan,
  jempol menghadap arah jalan. Jari yang menekuk ke luar terbaca sebagai tangan terbalik.
- **Tekuk pergelangan maksimal ±45°** dari arah lengan bawah. Lebih dari itu terbaca patah.
- **Lengan tidak memanjang seperti karet.** Target `tangan()` yang terlalu jauh ditahan di ujung jangkauan (±.99 panjang lengan).
  Hanya `pegang()` yang tetap menempel ke titiknya, jadi dekatkan tokohnya: jarak bahu ke titik ≤ badan × .98 × s.
- Mengangkat tangan = di **samping** kepala, `[±234, -156]`. Tangan tidak sampai ke puncak kepala. Target di depan wajah
  menutupi ekspresi; hindari kecuali memang maksudnya.
- Tangan di depan wajah otomatis diberi garis tepi supaya kulit tidak lebur dengan kulit.
- Benda yang dipegang digambar dari `tangan(t, sisi)`, jadi ikut semua gerak kecil. Benda yang lebih lambat dari tangan
  (balon, kain, tali) diberi pegas sendiri: `bake` dengan `add: t => tokoh.tangan(t, 1)[0]`.
- Koordinat 0,0 = tengah garis bahu. Kembali menggantung = `lepas()`, bukan angka: letaknya mengikuti panjang lengan.

### Kaki

- Telapak yang menapak **diam di dunia**; badan yang lewat di atasnya. Jangan menggeser tokoh tanpa langkah.
- Panjang langkah dihitung dari jarak dan waktu (±138 px pada skala 1). Kalau langkahnya terlihat menyeret, ubah
  waktunya, bukan jumlah langkahnya.
- Lompat: jongkok 0,28 dtk → melayang memanjang → memendek saat mendarat + debu + guncang kecil.
- Rok melebar mengikuti kaki yang melangkah, jadi tungkai tidak pernah menembus kain.

### Makhluk kecil

`makhluk({ warna, gelap, terang, bentuk, s }, keadaan, t, i)` untuk benda yang diberi nyawa: molekul, kuman, uang,
data, ide. `nyala` (lancip), `bulat`, `gempal`. Beri tiap kubu bentuk dan ukuran berbeda supaya perbandingannya terbaca
tanpa teks. Kaki kecilnya berlari sendiri saat `jalan: 1` dan `x` berubah.

**Personifikasi harus menjelaskan sebabnya**, bukan sekadar lucu. Demo: udara berat dan helium ringan di
jungkat-jungkit, sehingga penonton melihat *kenapa* balon naik.

## Kamera

```js
const kam = kamera([420, 575, 1.24],                    // awal: x, y, zoom
  [[2.9, 950, 556, 1.2, .7], [3.45, 930, 478, 1.72, 1]], // [t, x, y, zoom, durasi]
  { ikuti: [[0, 3.3, t => [anak.X(t), 575], { depan: .3, dx: 120, ky: 0 }]],
    guncang: [[4.57, 13, 7]], tukik: [7.95, 8.9, t => pusatBalon(t), { kuat: 3.3 }] });
```

- Geser dan zoom dikunci ke satu titik tetap, lalu dihaluskan pegas. Berangkat dan berhentinya tidak pernah mendadak.
- **Kamera punya alasan.** Mendekat *sebelum* ekspresi penting, terlempar mundur saat ledakan, mengejar benda yang pergi.
- `ikuti` memandang ke depan (`depan` ±.25 dtk) dan memberi ruang di arah gerak (`dx`).
- `guncang` hanya di benturan: 5–9 px kecil, 13 px sedang, 22 px untuk puncak cerita. Satu puncak per video.
- Semua digambar di dalam `layer(cam, kedalaman, pusat, fn)`: langit .12, awan .3, bukit .42, pepohonan .62–.84,
  panggung 1, semak depan 1.34. Tanpa kedalaman, gerak kamera terlihat seperti gambar yang digeser.
- Zoom di panggung tetap 1,08 ke atas, sama seperti Hukum 1 di `kartun-panggung.md`.

## Transisi: dibawa benda, bukan potongan

| Cara | Kapan |
|---|---|
| `tukik` + `tembus(t, T, [warna benda, …])` | masuk **ke dalam** sesuatu: mulut, balon, layar, sel. Warna pertama harus sama dengan benda yang ditembus |
| `tutup(t, T, warna, arah)` | awan, air, asap, dedaunan menggulung menutup layar; panggung diganti tepat di `T` |
| mengikuti benda | kamera mengejar pulsa, paket, atau tetes sampai ke tempat berikutnya |

Cari benda di cerita yang wajar membawa penonton ke adegan berikutnya, baru pilih caranya. Kembali ke tempat awal
di akhir lebih kuat daripada adegan baru, asal ada akibat yang berubah.

## Suara

Urutan kerja: **VO → waktu aksi → gambar → SFX.** Tulis kejadian sebagai konstanta (`tLepas`, `tLompat`), pakai
konstanta yang sama untuk akting, kamera, dan `CUE`. Menggeser satu angka menggeser semuanya.

1. **VO.** Buat per kalimat (TTS apa pun), beri jeda 0,25–0,5 dtk, gabungkan jadi satu berkas, isi `<audio id="vo">`.
   Waktu tiap kata diambil dari Whisper; aksi utama jatuh di kata kuncinya atau 0,1 dtk sebelumnya.
   Tokoh yang berbicara: `python scripts/sfx.py amplop vo.mp3 amplop.js`, lalu tempel isinya sebelum bagian 4.
2. **CUE.** Daftar di akhir bagian 7. `t` = saat kejadian terlihat. `pan` dari posisi di layar. Langkah diambil dari
   `tokoh.langkah`, bukan ditulis tangan.
3. **Buat treknya:**

```
node scripts/kanvas.mjs cue index.html sfx.json
python scripts/sfx.py campur sfx.json audio/sfx.wav --redam audio/vo.mp3
python scripts/sfx.py ukur sfx.json audio/sfx.wav audio/vo.mp3
```

- Yang diberi suara: benturan, lompatan, benda muncul, tangan menangkap, transisi, reaksi lucu. Kira-kira 1–2 per detik.
  Kedip, napas, dan gerak tangan kecil dibiarkan senyap.
- Tingkat keras (`db`): puncak cerita −6..−9, benturan biasa −10..−14, aksi ringan −15..−20, langkah −17..−21, suasana −28..−36.
- **Suara tidak boleh menutup kata.** Bunyi tajam (kaca, klik, desis) di tengah kata membuat VO sulit dimengerti; geser
  ke sela kata atau ganti yang lebih lembut. Dengarkan lagi lewat Whisper: kalau transkripnya berubah, SFX-nya terlalu keras.
- `gema` .2–.5 di dalam benda atau ruangan, 0 di luar ruang. Ganti panggung = ganti suasana.
- Suara buatan kode yang paling jauh dari aslinya: `semprot`, `hirup`, `lega`, `kayu`. Kalau ada rekaman, pakai `"berkas"`.

## Periksa sebelum menyerahkan

```
node scripts/kanvas.mjs lembar   index.html lembar.jpg 4 640 0:19:1.2
node scripts/kanvas.mjs dekat    index.html tangan.jpg 6 anak:tangan:4.6:1 anak:kepala:5.6 ibu:kaki:15.9:-1
node scripts/kanvas.mjs lompatan index.html
node scripts/kanvas.mjs mp4      index.html hasil.mp4 60 audio/campuran.wav
```

1. **Badan penuh saat berdiri diam** (`tokoh:badan:detik`): lengan + tangan lebih pendek dari kaki, tidak ada bulatan di bahu, jempol di sisi badan.
2. **Tangan dari dekat di setiap pose**, termasuk 2–3 frame di tengah pergantian pose. Lembar kontak kecil menyembunyikan jari yang rusak.
3. **Wajah** tidak tertutup tangan, benda, atau partikel pada saat ekspresinya penting.
4. **Kaki** satu siklus jalan penuh (6 potret berjarak 0,1 dtk): ada kaki yang menapak di setiap potret.
5. **Bahu, siku, pinggul** (`tokoh:bahu:detik:sisi`): lengan keluar dari dalam badan. Wajib untuk tokoh gambar, di setiap tokoh baru.
6. `lompatan`: yang boleh muncul hanya benturan yang disengaja. Sentakan di pergantian panggung berarti warna atau penutupnya belum pas.
7. **Bisukan suaranya, tonton sekali.** Sebab-akibatnya harus tetap terbaca.
8. Putar `?debug=1` di 0,25× untuk melihat apakah mata benar-benar mendahului kepala.

## Kegagalan yang umum

- **Menulis satu kanal per aksi** (`kunci('yaw', …)` saja). Kepala berputar seperti boneka. Pakai `toleh`.
- **Semua tokoh bereaksi di frame yang sama.** Beri selisih 0,1–0,2 dtk; yang paling dekat dengan kejadian lebih dulu.
- **Aksi ditumpuk terlalu rapat** di kanal yang sama: pegas belum sampai sudah ditarik lagi, hasilnya gemetar. Sela minimal 0,15 dtk.
- **`pegang()` ke titik yang terlalu jauh.** Lengan terpaksa memanjang. Dekatkan tokohnya atau condongkan badannya (`lean`).
- **Partikel lahir di titik yang ikut bergerak**: semburannya melengkung mengikuti kepala. Kunci titik lahirnya di satu waktu.
- **Garis percik di atas wajah.** Percik dipasang di titik benturan, bukan di sekeliling kepala.
- **`Math.random()` atau `Date.now()` di dalam gambar.** Hasil render jadi berbeda tiap frame. Pakai `hash(i)` dan `wob(t, i)`.

## Tokoh gambar: bagian tubuh dari generator gambar

Pilihan di samping tokoh vektor, **bukan bawaan**. Mesin, aksi, kamera, dan cara menulis ceritanya sama persis; yang berganti
hanya gambarnya. Mulai dari `assets/starter-explainer-panggung-lentur-gambar.html` (salin bersama
`assets/contoh-tokoh/lentur/tokoh-gambar.js`, lalu sesuaikan `src`-nya).

| | Tokoh vektor (bawaan) | Tokoh gambar |
|---|---|---|
| Rupa | datar, bersih, menyatu dengan panggung kode | bertekstur: rambut, kain, sepatu berdetail |
| Tokoh baru | beberapa baris `gaya` | 1 gambar acuan + 3 lembar per tokoh, lalu dipotong dan dicek |
| Ganti baju/warna | satu nilai warna | buat ulang lembarnya |
| Pilih bila | banyak tokoh, figuran, waktu pendek | satu sampai tiga tokoh utama yang sering tampil dekat |

Jangan mencampur keduanya dalam satu panggung. Panggung datar di belakang tokoh bertekstur juga terlihat tidak sekelas: beri
panggungnya butir dan bayangan lembut, atau pakai latar gambar dengan gaya lukis yang sama.

### 1. Buat lembarnya

Butuh generator gambar yang bisa menerima gambar acuan dan menghasilkan **latar transparan** (GPT Image 2.6: `quality high`,
`2k`, `3:2`, `background transparent`). Beri tahu user perkiraan biayanya sebelum mulai. Urutannya:

1. **Acuan** (1:1, latar polos): semua tokoh berdiri tegak menghadap depan, lengan menggantung. Tulis proporsinya di prompt:
   *arms clearly shorter than legs, wrists at hip height, thumbs toward the body, five well-formed fingers, no outlines*.
   Minta user menyetujui rupa tokohnya di tahap ini; sesudahnya setiap perubahan berarti membuat ulang semua lembar.
2. **Lembar badan** per tokoh, acuan = gambar 1.
3. **Lembar lengan** per tokoh: tujuh lengan lurus, hanya tangannya yang berbeda. Acuan = `contoh-tokoh/lentur/anak-lengan.webp`
   (untuk susunan dan pose) + gambar 1 (untuk baju dan kulit).
4. **Lembar telapak** per tokoh: tiga lengan yang sama dilihat dari sisi telapak. Acuan = lembar 3 tokoh itu.

Kerangka prompt lembar badan (ganti yang di dalam `<…>`):

```text
Cut-out animation puppet PART SHEET of <the character> of the reference image. Same painting style, colours, texture, lighting
and proportions. Transparent background. Exactly seven separate isolated pieces, all seen straight from the front, upright, not
touching each other, wide empty gaps, no labels, no text, no shadows.
Top row, left to right: 1) HEAD: bare bald head with both ears, COMPLETELY BLANK FACE (no eyes, eyebrows, nose, mouth, blush),
no hair, no neck. 2) HAIR: only the hairpiece as a wig, front view, same width as the head; nothing below the fringe.
3) TORSO: <shirt> body plus a short skin-coloured neck stub. NO arms, NO sleeves: smooth rounded shoulders, no armholes.
Bottom row: 4) HIPS: only the waist-and-hip part of <the trousers>, ending just below the crotch. 5) LEG: ONE full straight
vertical leg, <trouser leg, knee, sock>, rounded top end, no shoe. 6) SHOE: exact side view, toe pointing right.
7) The same shoe in front view.
```

Berhijab: potongan 1–3 menjadi `HEAD wrapped in the hijab, blank face, fabric ends under the chin`, `SHAWL: only the draped part over
shoulders and chest`, `TORSO` tanpa leher. Ber-rok: potongan 4–5 menjadi satu `SKIRT`, sepatunya dengan kaus kaki pendek.

Kerangka prompt lembar lengan:

```text
Cut-out animation puppet ARM SHEET. Exactly SEVEN separate full arms in one horizontal row, evenly spaced, nothing touching,
transparent background, no text. Every arm hangs perfectly straight and vertical, shoulder at the top, elbow not bent, and is
IDENTICAL from shoulder to wrist: <sleeve>, then bare arm. Even soft lighting. Only the HAND differs, five well-formed fingers,
same hand size, THUMB ALWAYS ON THE LEFT:
1) relaxed hanging hand seen from its back  2) closed fist from the back of the hand  3) open hand, fingers spread, palm facing the
viewer  4) index finger pointing straight down, back of the hand  5) thumbs-up fist, thumb straight to the left  6) thumb and index
tips touching in a small ring, back of the hand  7) flat hand, four fingers together bent slightly to the left, back of the hand
```

Lembar telapak: `Exactly THREE arms … seen from the PALM SIDE, fingertips tucked into the palm, never the knuckles: 1) gripping fist
2) pointing hand 3) pinching hand`. Tanpa lembar ini telapak terlihat terbalik setiap kali lengan menyilang ke sisi lain.

**Periksa tiap lembar sebelum lanjut:** jumlah potongan pas, tidak ada yang bersentuhan, lima jari di setiap tangan, semua jempol
di kiri, muka benar-benar polos. Yang gagal dibuat ulang; menambal di kode selalu lebih lama.

### 2. Potong

```bash
python scripts/potong-tokoh.py tokoh.json          # -> tokoh-gambar.js, potongan/, periksa.jpg
```

`tokoh.json` (contoh jadi: `assets/contoh-tokoh/lentur/tokoh.json`; pilihan lengkap di kepala skrip):

```json
{ "budi": { "dasar": "anak",   "badan": "budi-badan.png", "lengan": ["budi-lengan.png", "budi-telapak.png"] },
  "sari": { "dasar": "dewasa", "badan": "sari-badan.png", "lengan": ["sari-lengan.png", "sari-telapak.png"],
            "kepala": "kerudung", "bawah": "rok", "lengan_baju": "panjang" } }
```

Skripnya mengukur dagu, telinga, manset, pergelangan, dan lebar dada, meluruskan sumbu lengan, menyamakan warna kulit antar-lembar,
lalu menulis `TOKOH_GAMBAR` (isi `ukur` dan `gaya`) dan `BAHAN` (gambar tertanam). Buka `periksa.jpg`: garis merah = sumbu, garis
biru = sendi. Garis pergelangan harus jatuh di bagian lengan yang paling ramping, dan garis manset di ujung lengan baju.

### 3. Pakai

```js
const budi = tokoh('budi', { x: 600, lantai: 900, s: .735, benih: 3, ...TOKOH_GAMBAR.budi, main: a => { a.lambai(1, .5, 2); } });
// menyetel satu angka saja: ukur: { ...TOKOH_GAMBAR.budi.ukur, mata: 62 }
```

Yang biasanya perlu disetel: `mata` (jarak mata dari tengah), `leher` (negatif = kepala turun), `bahuY` (bahu naik/turun), `s`.
Untuk diserahkan sebagai satu berkas: `python scripts/potong-tokoh.py tanam index.html satu.html`.

### Aturan yang membuat sambungannya hilang

- **Lengan dan kaki dilengkungkan, bukan diputar per potong.** Gambarnya diiris melintang tipis-tipis lalu tiap irisan diletakkan di
  garis tengah yang melengkung. Tidak ada lengan atas/lengan bawah terpisah, jadi tidak ada sambungan siku yang harus ditutup.
- **Tumpang tindih irisan dihitung dari arah irisan berikutnya**, dan penuh hanya di sisi luar belokan. Di sisi dalam ia mencuat.
- **Pergelangan** menekuk di rentang ±30 px, tidak di satu baris. Terlalu tajam: garis tengahnya berbalik dan lengannya robek.
- **Pangkal lengan berada di dalam badan**, lalu potongan bahu digambar lagi di atasnya dengan tepi memudar. Kalau lengan baju
  terlihat berdiri di samping badan, `bahu` terlalu besar.
- **Urutan lapis:** pangkal lengan → kepala → lengan bawah dan tangan. Kalau seluruh lengan di depan kepala, kerah menutupi dagu.
- **Wajah tetap digambar kode** di atas kepala polos, supaya ekspresi, kedip, dan lirikan berubah halus.
- **Jari tidak bisa berubah bentuk sedikit demi sedikit.** Gambar tangan diganti di tengah gerak dengan sedikit pipih, jadi ganti pose
  bersamaan dengan gerak lengan, jangan saat tangan diam.

### Batasnya

- Rambut harus muat di satu potongan depan. Rambut panjang yang jatuh di belakang badan belum didukung; pakai tokoh vektor.
- Tokoh berhijab dengan lengan lurus ke atas: lengan bajunya memudar di tepi kerudung. Pilih `lambai` atau tangan setinggi bahu.
- Wajah hanya menoleh sebatas `yaw` ±1, tidak ada tampak samping penuh.
- Sama seperti versi vektor, Canvas tidak ikut diekspor lewat JSX.

`starter-explainer-panggung-raster.html` (SVG, part terpisah per sendi) tetap ada untuk video yang butuh daftar shot, depth of field, dan
cahaya per tubuh; aturan gerak di berkas ini berlaku juga di sana.

## Rasio 9:16

Ubah `W` dan `H` di bagian 1 menjadi 1080 × 1920, lalu susun ulang panggung dan posisi tokoh (`lantai` ±1500, `s` ±.95).
Jangan memotong komposisi 16:9. Isi penting di dalam 1080 × 1420 bagian tengah.
