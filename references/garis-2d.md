# Garis 2D — benda digambar sebagai garis

Kulit (cara menggambar dunia), bukan kategori pekerjaan. Semua yang tampil adalah **garis**:
benda hanya kontur ditambah beberapa garis dalam, satu bagian saja yang diberi warna aksen,
latar nyaris kosong. Cocok untuk video kutipan/motivasi, explainer ringan, opener bertema, dan
bumper — mana pun yang butuh frame tenang, ruang kosong untuk kalimat, dan gambar yang cepat
dibaca. Paling sering dipakai 9:16, tapi bukan keharusan.

Bentuk frame yang khas: **satu benda** di tengah atau tengah-bawah, **teks pendek rata tengah**,
dan sekitar 70 % frame dibiarkan kosong. Yang membuatnya tidak terasa hampa bukan hiasan,
melainkan suasana tipis: partikel halus, satu titik cahaya, dan pantulan.

Starter: `assets/starter-garis2d.html` (SVG + GSAP, kontrol standar).

## Hukum 1 — bentuknya adalah BENDA YANG DIBICARAKAN

Kegagalan yang paling merusak: seluruh video berisi kotak, lingkaran, dan batang yang naik-turun,
apa pun isi naskahnya. Hasilnya terlihat seperti diagram abstrak, bukan video yang menjelaskan.

Aturannya sama seperti explainer: **tiap kalimat mendapat panggungnya sendiri, dan bendanya adalah
benda yang disebut atau disiratkan kalimat itu.** Bicara burung → burung. Bicara cangkir yang
terisi → cangkir. Bicara pintu yang tertutup → pintu. Gaya garis adalah cara menggambarnya, bukan
alasan menggambar kotak.

**Uji satu kata.** Sebelum menulis kode, buat daftar: kalimat → **satu kata benda konkret**. Kalau
jawabannya "kotak", "lingkaran", "batang", atau "ikon", bendanya belum dipilih — ulangi. Untuk
kalimat abstrak ("waktu berjalan", "kesempatan hilang"), pilih benda fisik yang mewakilinya (jam
pasir, kunci, perahu), bukan bentuk polos.

Bentuk geometris tetap dipakai, tetapi **sebagai bahan**: badan burung adalah bentuk membulat yang
digambar, bukan lingkaran yang berdiri sendiri.

## Hukum 2 — cara menggambar benda: kontur, garis dalam, penanda

Tiga lapis, tidak lebih:

1. **Kontur utama** — satu path tertutup yang membentuk siluet benda. Gambar di kotak lokal
   (mis. −100…100) lalu tempatkan dan skalakan di panggung, supaya ukuran gampang diatur.
2. **Garis dalam** — 1–3 garis yang menjelaskan bentuk (tutup, lipatan, permukaan air, pegangan).
   Lebih dari itu membuat benda ramai dan kehilangan gaya.
3. **Bagian penanda** — bagian kecil yang membuat benda **dikenali**: paruh, kaki, dan mata pada
   burung; gagang pada cangkir; jendela pada rumah; tangkai pada daun; gerigi pada kunci. Inilah
   yang paling sering dilupakan, dan tanpa itu semua benda terlihat seperti gumpalan.

Catatan menggambar:

- Kurva pakai `C`/`Q`; benda yang enak dibaca biasanya cukup 6–12 segmen.
- Bagian simetris digambar sekali lalu dicerminkan (`scale(-1,1)`).
- Benda yang saling menumpuk: yang di depan diberi isi **sewarna latar**, lalu konturnya digambar
  di atasnya — itu cukup untuk membuatnya menutupi benda di belakangnya.
- Detail sebanyak ilustrasi cetak bukan tujuan; yang dicari adalah bentuk yang langsung dikenali.

## Hukum 3 — warna adalah token, bukan angka di dalam kode

Tiga warna saja: **latar**, **garis**, **aksen**. Semuanya ditulis sekali sebagai token di `:root`
dan diambil dari tema/brand — bila grafisnya menyertai rekaman, turunkan dari rekamannya
(`scripts/palet-dari-rekaman.py`), dan jangan kembali ke palet proyek sebelumnya. Menulis kode warna
langsung di path membuat gaya tidak bisa diganti dan membuat semua proyek berakhir mirip.

- Satu aksen, dan hanya satu bagian yang memakainya per panggung (sayap, isi cangkir, penanda di
  jalur). Aksen yang tersebar ke mana-mana menghapus fokus.
- Warna aksen diturunkan dari tema proyek ini, **bukan disalin** dari contoh visual apa pun yang
  ditunjukkan user.
- Garis boleh punya dua tingkat: garis utama dan garis redup untuk bagian pendukung.

## Hukum 4 — satu kalimat, satu panggung

Tiap kalimat inti punya panggung dan bendanya sendiri; pergantian memakai cut. Pemeriksaan:
**jumlah benda utama yang berbeda ≥ jumlah kalimat inti.** Satu benda boleh bertahan dua kalimat
berturut-turut hanya bila selama itu ia **berubah** (terbuka, terisi, patah, tumbuh), bukan sekadar
bergeser atau membesar.

## Hukum 5 — gerak lahir dari garisnya sendiri

| Kalimat mengatakan | Gerak yang dipakai |
|---|---|
| sesuatu muncul / dijelaskan | konturnya **digambar** (`stroke-dashoffset` 1 → 0), berurutan |
| sesuatu terisi / bertambah | isi naik dari bawah lewat clip yang tingginya di-tween |
| sesuatu berkurang / bocor | isi turun, atau bagian jatuh lepas dari bendanya |
| bagian benda bekerja | bagian itu berputar **pada sendinya** (sayap, pintu, tuas, jarum) |
| perjalanan / proses | penanda meluncur sepanjang jalur benda (`getPointAtLength`) |
| berpindah / menjauh | seluruh benda bergeser dan mengecil, bukan fade |

Satu gerak utama per panggung, lalu tahan. Fade masuk-keluar tetap dilarang sebagai gerak utama
(SKILL.md, larangan struktural #1). Sendi diputar dengan menulis `transform` sendiri — jangan
memakai `transformOrigin` GSAP pada SVG, karena porosnya ikut bergeser saat isinya berubah.

## Hukum 6 — kamera dan ukuran shot

- Kamera 2D: rig `#world` yang digeser dan diskalakan; ukuran shot tetap mengikuti
  `techniques.md` §3b (wide ↔ medium ↔ close-up), satu gerak per panggung.
- Ketebalan garis dikunci dengan `vector-effect: non-scaling-stroke`, jadi kamera boleh mendekat
  tanpa garis ikut menggemuk — ini yang menjaga gaya tetap konsisten.
- Benda harus **mengisi frame**. Benda kecil di tengah layar kosong terlihat seperti ikon.

## Hukum 7 — suasana tipis, bukan hiasan

Frame gelap yang benar-benar kosong terasa mati; frame yang diisi hiasan terasa murahan. Yang
dipakai hanya lapisan tipis berikut, dan tidak semuanya sekaligus:

| Lapisan | Gunanya | Angka awal yang terbukti |
|---|---|---|
| Partikel halus | udara/debu/gelembung, membuat gelap terasa dalam | 20–40 buah, jari-jari 3–13 px, diburamkan ±7, opacity 0,15–0,6, melayang pelan 7–17 dtk |
| Permukaan | garis mendatar tipis sebagai air/tanah/kabut | 5–8 garis, makin ke bawah makin redup, panjang tidak seragam |
| Titik cahaya | satu-satunya yang "menyala" | bola kecil + pijar lembut; menempel pada bendanya, bukan berdiri sendiri |
| Sorot | arah dan waktu (pagi, harapan, sorotan) | kerucut bergradien, bukaan 8–16°, opacity ≤ 0,55, ikut bergerak bersama bendanya |
| Pantulan | benda berdiri di atas sesuatu | **salinan hidup** benda yang dicerminkan (bukan gambar kedua), opacity 0,2–0,3, memudar 300–400 px |
| Gema | mengisi frame tanpa meramaikan | benda yang sama, skala 4–6, opacity 0,05–0,09, diam di belakang |
| Kilas balik warna | satu ketukan ritme | latar dan garis bertukar 0,08–0,15 dtk, maksimal sekali dua kali sepanjang video |

Pantulan dan sorot **harus menempel pada bendanya**: kalau bendanya bergerak dan pantulannya
tinggal, frame langsung terlihat salah.

## Hukum 8 — teks: pendek, rata tengah, satu napas

- Rata tengah, satu baris (dua bila terpaksa), muncul dan hilang mengikuti kalimatnya.
- Ukuran ±2,5 % lebar frame (mis. 44–52 px pada lebar 1920; 34–44 px pada lebar 1080).
- Bukan paragraf, bukan daftar, bukan subtitle penuh. Kalau kalimatnya panjang, potong jadi dua
  panggung — bukan dua baris kecil.
- Teks punya ruangnya sendiri di sepertiga atas atau bawah; jangan menempel di kontur benda.

## Hukum 9 — latar kosong

Tanpa lantai, tanpa grid, tanpa hiasan yang tidak diminta kalimatnya. Elemen latar (garis tanah,
jalur, tepi) hanya ditambahkan bila kalimatnya membutuhkan, tipis dan diredupkan.

Teks kalimat ditaruh di lapisan layar di atas gambar, dengan ruangnya sendiri — jangan menempel di
kontur benda.

## Jebakan

| Gejala | Sebab | Perbaikan |
|---|---|---|
| Semua adegan berisi kotak/lingkaran/batang | bentuk tidak diturunkan dari naskah | Hukum 1: uji satu kata benda |
| Benda tidak dikenali sebagai apa pun | bagian penanda tidak digambar | tambahkan paruh/gagang/jendela/tangkai |
| Benda terlihat ramai | terlalu banyak garis dalam | sisakan 1–3 garis dalam |
| Garis menggemuk saat kamera mendekat | stroke ikut diskalakan | `vector-effect: non-scaling-stroke` |
| Animasi "digambar" tidak jalan | `stroke-dashoffset` tanpa `pathLength` | set `pathLength:1` |
| Isi menutupi konturnya | urutan gambar terbalik | isi dulu, kontur setelahnya |
| Benda kecil di tengah layar kosong | ukuran shot tidak diatur | dekatkan sampai benda mengisi frame |
| Warna tidak bisa diganti | warna ditulis langsung di path | pindahkan ke token `:root` |
| Video terasa berhenti | satu benda dipakai untuk semua kalimat | Hukum 4 |
| Pantulan/sorot tertinggal saat benda bergerak | keduanya dibuat sebagai benda terpisah | pakai salinan hidup & tempelkan di grup bendanya |
| Frame terasa ramai | partikel terlalu banyak/terang, sorot terlalu lebar, gema terlalu jelas | ikuti angka di Hukum 7 |
| Kilas balik warna jadi mengganggu | dipakai berulang-ulang | maksimal sekali dua kali, 0,08–0,15 dtk |
| Teks menyita frame | kalimat panjang dipaksa satu panggung | potong jadi dua panggung |

## Verifikasi

Potret 6–10 detik kunci (`scripts/snap.mjs`) lalu nilai dengan mata: **bisakah tiap benda disebut
namanya tanpa membaca teksnya?** bendanya berganti tiap kalimat? hanya satu bagian yang beraksen?
bendanya mengisi frame? ada hiasan latar yang tidak diminta kalimatnya? Satu saja kena, perbaiki
sebelum ditunjukkan ke user.
