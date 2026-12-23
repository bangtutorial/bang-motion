# Changelog

## 1.53.1 — 2026-12-24

**Kartun panggung bertokoh dibuat ulang supaya tidak kaku ("kartun lentur").**
- **Starter baru `starter-explainer-panggung-lentur.html`** (Canvas 2D, satu berkas, tanpa pustaka), sekarang bawaan untuk
  kartun panggung yang punya tokoh. Tokoh badan penuh lewat `tokoh()`: 6 model rambut termasuk hijab, 3 bawahan, proporsi
  bebas. Aksi siap pakai (`toleh`, `kaget`, `tunjuk`, `jalan`, `lompat`, `pegang`, `bicara`, …) menulis banyak kanal dengan
  selisih waktu, sehingga mata, kepala, badan, tangan, dan rambut tidak bergerak serempak.
- **Proporsi manusia:** panjang lengan diturunkan dari badan dan selalu lebih pendek dari kaki; lengan tidak bisa memanjang.
- **Tangan lima jari** di tujuh pose yang menyatu dengan lengan. Lengan baju keluar dari dalam bahu, hijab menutup bahu,
  siku dan pergelangan dibatasi, dan telapak tangan menghadap badan saat menggantung.
- **Kamera** yang mengikuti, berguncang, dan menukik masuk ke benda; **transisi** `tembus()` dan `tutup()` yang dibawa benda.
- **`scripts/sfx.py`**: 26 suara kartun, rekaman sendiri lewat `berkas`, `--redam` (SFX turun selama VO), `gema`, dan
  `amplop` untuk gerak mulut. Suara dan cue lama menghasilkan berkas yang sama persis.
- **`scripts/kanvas.mjs`**: lembar kontak, potret dekat tangan/wajah/kaki, pencari sentakan antar-frame, ekspor cue, render MP4.
- **Tokoh gambar sebagai pilihan** (`starter-explainer-panggung-lentur-gambar.html`): bagian tubuh dari lembar GPT Image 2.6,
  geraknya dari mesin yang sama. Gambar lengan dan kaki diiris lalu dilengkungkan, jadi siku, bahu, dan pergelangan tidak punya
  sambungan; ada gambar sisi telapak supaya tangan tidak terlihat terbalik; wajah tetap digambar kode. Tokoh vektor tetap bawaan dan
  hasilnya tidak berubah.
- **`scripts/potong-tokoh.py`**: memotong dan mengukur lembar tokoh (rambut atau hijab, celana atau rok, lengan pendek atau panjang),
  menulis `ukur` dan `gaya` tiap tokoh, dan menggabungkan semuanya ke satu HTML. Contoh lembar di `assets/contoh-tokoh/lentur/`.
- `kanvas.mjs dekat` merender 3× dan bisa memotret bahu, siku, dan pinggul.
- Panduan baru `references/kartun-lentur.md`; SKILL.md, README, `kartun-panggung.md`, dan `explainer.md` diarahkan ke sana.
  Starter SVG/GSAP tetap ada untuk ekspor After Effects, starter raster untuk video dengan daftar shot dan depth of field.

**Gaya garis 2D (line art) dihapus** karena tidak dipakai: `references/garis-2d.md`, `assets/starter-garis2d.html`, dan semua
rujukannya. Video motivasi/kutipan tetap bisa dibuat; gayanya dipilih di style brief.

**Overscan lapis depth of field.** Blur CSS menarik transparan dari luar `<svg>` seukuran frame sehingga keempat tepi video
memudar. Starter raster: keempat lapis (`#scene`, `#LY`, `#LF`, `#LN`) kini overscan 64 px; catatan di
`kartun-panggung.md` (Varian grammar shot + DoF).

## 1.53.0 — 2026-11-05

**Kartu angka milik channel sendiri + efek transisi di sebagian perpindahan (kartun panggung).**
- `kartu()` di starter berbentuk label harga krem yang tergantung di tali, jatuh lalu berayun (bandul teredam), dengan
  label kapital di atas perforasi titik-titik, angka berwarna aksen yang menghitung naik, dan sumber kecil. Warna bisa
  diatur (`paper`, `labelColor`, `numColor`). Aturannya: dari acuan mana pun ambil metodenya, bukan wujud, warna, atau
  hurufnya.
- `shot(..., {tr:'whip'})` = ayunan kamera dengan blur gerak horizontal (filter SVG, kuat sebanding kecepatan kamera, maks
  42 px); `wipe(at)` = panel miring dengan pita emas yang menutup, cut di bawahnya, lalu membuka. Dipakai di sebagian
  perpindahan saja, sisanya tetap cut.
- `kartun-panggung.md` dan checklist SKILL.md diperbarui; demo starter memakai ayunan kamera, wipe, dan kartu baru.

## 1.52.0 — 2026-11-05

**Grammar shot + depth of field + ritme di kartun panggung.** Ukuran shot berganti (wide/medium/MCU/CU/ECU/insert) dengan
sebagian shot tanpa wajah dan kartu angka. Framing ditahan satu kalimat (hook 2–4 dtk, isi 4–10 dtk, sampai 16 dtk)
sementara isi frame yang berubah; di dalam satu tempat framing berganti lewat gerak kamera dengan fokus yang ikut bergeser;
cut hanya saat kalimat dan subjek berganti, karena cut tiap ±1,5 dtk dengan blur yang melompat membuat pusing.

`kartun-panggung.md`: bagian baru "Varian: grammar shot + depth of field + ritme" (hukum yang dilonggarkan, ≥⅓ shot tanpa
wajah, tabel angka DoF per ukuran shot, aturan ritme dan target jumlah cut, API, detail uap/headroom/blur tokoh/tepi
frame). **Starter raster**: 4 lapis depth (`#LY/#LF/#LN` + `layerize()`), `shot()` dengan tahan → gerak `mv` → tahan, DoF
dan vignette berpasangan yang di-ramp (`dofT`, rack focus), kartu angka `kartu()` dengan exit memudar, pass cahaya
dilewati di lapis yang diblur ≥6 px; demo diubah jadi 4 shot / 2 cut. Butir checklist baru di SKILL.md.

## 1.51.0 — 2026-11-04

**Cek proporsi tokoh + varian tokoh raster bersendi di kartun panggung.** Mencegah kaki atau lengan
kepanjangan, pinggul kotak, sepatu kebesaran, siku bolong atau patah, dan sambungan cahaya yang belang.
`kartun-panggung.md`: varian tokoh
raster bersendi (lembar part generate, wajah kode yang di-ease, batas siku, tidak ada potongan lewat
sendinya, cakram tutup sendi, cahaya satu gradasi + rim per TUBUH lewat mask `<use>`), dan **Hukum 8**:
proporsi dicek dengan angka (kaki, pergelangan vs selangkangan, lengan atas:bawah, sepatu:kepala), ubah hanya
tokoh yang bermasalah, memendekkan dengan memampatkan pita tengah + skala seragam, `cekProporsi()` +
`?proporsi=1` wajib "ok" sebelum diserahkan. Butir baru di checklist SKILL.md.

Ditanam sebagai kode, bukan hanya catatan: **`assets/starter-explainer-panggung-raster.html`** (`puppet()` raster + IK, wajah kode, cahaya per tubuh `bodyLight`/`lightBodies`, tutup siku
`RIG.cap`, batas siku `waveO`/`bend`, `cekProporsi()`, ambient `AMB(t)` murni tanpa `repeat:-1`; pencahayaan per
potongan dihapus total) + contoh part `assets/contoh-tokoh/you/` + demo satu panggung (melambai, menunjuk, jalan,
panik), diuji di browser tanpa error dan proporsi "ok". **`scripts/pampat-pita.py`**: `profil`, `pampat` (pita
tengah + posisi baru titik sendi), `potong --bulat`, `tutup`.

**Cahaya latar = cahaya tokoh.** `stageLight()` (kolam radial dari lampu / gradasi arah matahari di atas
dinding-langit-tanah) + `lightObj()` (satu gradasi + rim per benda lewat mask `<use>`, pusat dihitung tiap frame
dari bbox + transform). Bentuk satu benda dikelompokkan dalam `<g>`; sumber cahaya tidak diterangi; arah cahaya =
sumber yang terlihat (demo starter: matahari dipindah ke sisi terang). Ditanam di starter raster, aturan di
`kartun-panggung.md`, butir checklist baru; biaya: 25 benda + 7 tokoh ≈ 16 ms/frame.

**Cahaya lembut di dalam siluet.** Rim + bayangan dalam dari siluet tajam dikurangi salinan hitam yang diblur
(`SOFT`, blur kecil: rimBlur .01 / shBlur .018 × tinggi tokoh; blur besar terasa seperti efek mimpi). Benda
latar tanpa bayangan dalam (`inner:false`; di rumah jadi pita kabur di kaki dinding). Performa: benda raksasa tanpa
blur, culling lapisan cahaya di luar kamera (`inView`), atribut ditulis hanya bila berubah → 60 fps (tanpa culling
33–62 ms/frame). Ditanam di starter raster.

## 1.50.0 — 2026-10-02

**Explainer peta satelit (gaya ketujuh).** Satu peta satelit yang disusuri kamera: bola dunia untuk skala
dunia, peta datar untuk regional, dan morf di antaranya saat kamera menukik. `references/peta-satelit.md`
berisi sumber dan ketajaman citra, kamera lintang-bujur, sorotan wilayah bercahaya, jalur laut dan busur
dagang dengan muatan berjalan, pin berkartu, nada satelit/sepia/redup, komposisi 9:16, dan jebakannya.
`assets/starter-explainer-peta.html` memuat mesin WebGL2 (jaring lintang-bujur, tekstur berlapis, topeng
indeks di shader). `scripts/peta-siapkan.py` mengunduh citra NASA Blue Marble (GIBS) dan batas Natural Earth,
membuat topeng wilayah, lalu membungkusnya jadi `aset/tekstur.js` supaya tetap jalan lewat `file://`.
`sfx.py ukur` membandingkan keras SFX dengan suara orang per cue.

## 1.49.0 — 2026-09-26

**Efek suara untuk edit talking head.** `scripts/sfx.py` menyintesis sendiri 12 suara (whoosh,
whoosh-pendek, bakar untuk film burn, pop, hantam, tik, ding, bip, flatline, glitch, swell, naik) —
deterministik, tanpa unduhan dan lisensi pihak lain. Cue ditulis di `sfx.json` pada detik kejadian
visualnya (tiap suara punya titik jangkar), dengan `db`, `nada`, `arah`/`pan`, dan `ulang`/`jarak`,
lalu dicampur menjadi `sfx.wav` untuk pratinjau atau digabung dengan audio rekaman untuk MP4.
Dokumen: bunyi mengikuti kejadian visual (bukan tiap kata), SFX ±8–12 dB di bawah suara orang dan
diukur per cue, ditawarkan di rancangan. Starter memutar trek SFX sinkron bersama rekaman.

## 1.48.0 — 2026-09-26

**Light leak / film burn sebagai kilasan singkat dari beberapa bidang cahaya yang bergantian.** Satu
lingkaran kabur, beberapa bidang yang muncul serentak, atau banyak bidang yang berlama-lama sama-sama
tidak terasa sebagai light leak. `bocor()` kini membuat 3–4 bidang (salah satunya coretan memanjang)
dengan zona masing-masing, tiap bidang ±0,3 detik dan masuk bergiliran; seluruh transisi ±0,6–0,8
detik dengan kilasan singkat yang menutup frame di puncak tempat potongan terjadi.

## 1.47.0 — 2026-09-26

**Sisipan motion graphic di atas rekaman** sebagai opsi ketiga di samping b-roll dan objek di belakang
orang: grafis kecil yang hidup di atas rekaman sementara wajah tetap terlihat. Letak dipilih dari frame
(di atas kepala, samping, bawah wajah, membingkai frame, atau di belakang orang). Satu sisipan bertahan
sepanjang satu gagasan dan keadaannya berubah tepat saat kata diucapkan (daftar dicentang, bar
bertambah, dua pilihan dibandingkan, tombol berubah status). Gaya dirancang untuk proyek, teks di
dalamnya bergaya judul.

## 1.46.0 — 2026-09-26

- **Judul dan label bukan subtitle**: gaya sendiri (huruf display berbeda, elemen pembeda), kapitalisasi
  judul sesuai kaidah bahasa kontennya, dan tampil minimal ±1,5–2 detik sebelum adegan berganti —
  dimunculkan lebih awal bila katanya jatuh menjelang akhir adegan.
- **Area aman portrait diperketat**: semua teks (termasuk label b-roll, label sumber, angka) berakhir di
  atas 75 % tinggi frame; bagian bawah untuk foto profil, nama akun, dan caption unggahan.

## 1.45.0 — 2026-09-26

**Jeda tidak dipotong otomatis.** Pemotongan jeda kini ditawarkan di rancangan bersama jumlah dan
totalnya; jeda yang disengaja (dramatis, sebelum kalimat penting, ritme pelan) dibiarkan. Opsi
`potong-jeda.py --tanpa-jeda` membuang salah ucap saja. Bila tidak ada yang dipotong, rekaman mentah
dipakai langsung dengan waktu per kata dari `ulang-transkrip.json`.

## 1.44.0 — 2026-09-26

- **Foto beranimasi dirakit dari objek terpisah**: latar kosong + objek utama dan efek sebagai gambar
  terpisah yang latarnya dihapus, lalu dianimasikan sesuai aksinya (berjalan, terbang, jatuh,
  digantikan). Gerak kamera hanya pelengkap. Pelaku yang disebut kalimat hadir sebagai objek.
- **Light leak / film burn memenuhi seluruh frame** dan potongan ke adegan berikutnya terjadi di
  puncaknya; `bocor()` di starter mengembalikan detik puncak.
- **Caption sans standar berwarna putih** (gelap hanya bila diminta), satu bayangan rapat bila di atas
  area terang.
- **Video portrait tanpa teks di samping kepala** kecuali di-reframe.

## 1.43.0 — 2026-09-26

**Bagian yang salah ucap dicari dengan MEMBACA transkrip, bukan pencocokan pola.** AI membaca seluruh
transkrip mentah dan menilai tiap potongan terhadap sebelum dan sesudahnya: kalimat terputus, salah
sebut lalu dikoreksi, pengulangan karena salah, kata yang tidak nyambung, ucapan di luar isi. Rekaman
yang runtut menghasilkan nol rekomendasi; kalau ragu, dibiarkan. Tiap rekomendasi menunjukkan bunyi
kalimat sesudah dipotong. `potong-ulang.py` kini berperan menyiapkan transkrip bernomor per potongan
(supaya pengulangan tidak dilebur Whisper); deteksinya hanya petunjuk. Opsi `--rentang` menulis
`buang.json` dari rentang yang disetujui user.

## 1.42.0 — 2026-09-26

**Potong bagian yang salah ucap, atas persetujuan user.** `scripts/potong-ulang.py` mentranskrip
rekaman mentah per potongan ucapan (dipecah di setiap jeda) — Whisper yang membaca rekaman utuh
melebur pengulangan sehingga kalimat yang terputus lalu diulang tidak terlihat. Kandidat bernomor
(diulang, awal gagal, pengisi, penanda, dan `periksa` untuk kata yang meregang) dikirim di rancangan;
user memilih buang semua, sebagian, atau biarkan utuh. Take terakhir disimpan secara bawaan.
`potong-jeda.py --buang` memotong pilihan itu bersama jeda dalam satu render.

## 1.41.0 — 2026-09-26

**Panjang b-roll ditentukan isi, bukan kuota.** Satu rentang b-roll menutup satu sampai banyak kalimat
utuh; tidak ada pola tetap wajah/b-roll. Bagian penjelasan, proses, dan cerita condong ke b-roll
panjang; kait pembuka, pendapat, titik balik, dan ajakan condong ke wajah. Patokan lama yang saling
bertentangan (satu kalimat per panel, 1,5–3 dtk, 2–4 per menit) dihapus; lantai ≥ 4 dtk per rentang
dan ≥ 3 dtk wajah di antaranya tetap.

**Foto beranimasi** sebagai jenis b-roll: rangkaian adegan foto penuh layar yang digerakkan dari dalam
(benda terpisah yang bergerak, perubahan keadaan, dorongan kamera, grafis di atasnya), disambung
estafet benda, masuk dari wajah lewat benda yang membesar. Hanya bila ada pembuat gambar; jumlah
gambar direncanakan di rancangan.

## 1.40.0 — 2026-09-23

**Zoom tidak lagi terasa "geser dulu baru zoom"** (kartun panggung dan rig kamera umum):
- `cam()` di `starter-explainer-panggung.html` menjadi zoom murni di sekitar titik tetap dengan skala
  logaritmik. Titik tetap dijepit ke area aman layar, ada `pan=true` untuk pindah subjek, dan `camSet()`
  untuk lompatan. Titik awal dilacak di JS supaya tetap deterministik.
- `techniques.md` §3b: `shotZoom()` untuk rig kamera umum; `shot()` linear dibatasi untuk pindah elemen.
- `kartun-panggung.md` Hukum 1: rumus, jebakan F di luar layar, dan kapan memakai pan. Butir checklist baru.

## 1.39.0 — 2026-09-23

**Rig tokoh kartun panggung diperbaiki** (`starter-explainer-panggung.html`,
`kartun-panggung.md` Hukum 4):
- **Kepala tidak lagi terpisah dari leher:** sendi kepala -160 → -142, jadi dagu vektor menumpuk ke leher.
  Offset kepala raster disesuaikan (`-cy*hs-4`) supaya dagunya tetap di tempat lama.
- **Rambut tidak lagi turun / botak:** siluet rambut lebih tinggi dan lebih lebar daripada kulit kepala.
- **Tangan tidak lagi masuk ke badan:** bahu ±50 → ±63.
- Tabel "tiga cacat rig" + butir checklist baru untuk memeriksanya di close-up.

## 1.38.0 — 2026-09-22

**Kepadatan, bentuk caption, dan ritme edit talking head.**
- **Kepadatan versi pertama:** tabel jumlah per menit (teks penekanan 6–10, objek di belakang orang
  3–5 sebagai bawaan bila kamera diam, b-roll 2–4, zoom 4–7, light leak 1–3, caption tiga bentuk)
  dihitung di rancangan dan sebelum menyerahkan, supaya versi pertama tidak tipis.
- **Caption bervariasi bentuk** (satu baris / bertumpuk / frasa besar) dipilih dari makna frasa, dan
  ukurannya lebih besar dari subtitle biasa.
- **Aksen tidak sekeluarga rona dengan dinding**; `palet-dari-rekaman.py` membuang kandidat serona
  dinding, dan jalur "aksen dari topik" berlaku juga bila warna rekaman serona dinding.
- **Kalimat perbandingan** memakai dua benda konkret dengan penanda berlawanan, bukan adegan motion
  graphic kecil; **kelompok foto penghias** di belakang orang sebagai pola yang sah.
- **Jangan bolak-balik wajah/b-roll:** b-roll ≥ 4 dtk, wajah di antara dua b-roll ≥ 3 dtk; kalimat
  pengantar butir daftar masuk ke b-roll butirnya; gagasan yang tidak dapat jendela cukup tidak dipotong.
- **Light leak** dipakai pada pergantian bagian (1–3 per menit) — lapisan cahaya, bukan blur; helper
  `bocor()` di starter.
- Setelah HTML jadi, `serve.py` dijalankan di port bebas dan pratinjau dibuka tanpa diminta.

## 1.37.0 — 2026-09-22

**Zoom halus menggantikan cut zoom.** Penekanan pada rekaman kini berupa perpindahan ukuran shot
0,4–0,6 detik dengan ease in-out, dimulai di jeda awal kalimat yang ditekankan lalu diam sepanjang
kalimat itu. Potongan seketika terasa seperti glitch; cut zoom tetap tersedia bila user memintanya.
- Diuji per frame: zoom pendek dengan ease pada lapisan video mulus (skala tanpa loncatan, video maju
  tepat satu frame per frame). Getar datang dari napas/goyang kamera, zoom yang merayap berdetik-detik,
  atau video yang tidak benar-benar ter-seek — bukan dari zoom pendek.
- Starter: `zoomHalus()` (fromTo eksplisit, `force3D:false`) dan `setZoom()`.

**`scripts/serve.py` mendukung HTTP Range.** Tanpa Range, browser tidak bisa melompat ke bagian video
yang belum ter-buffer, sehingga seek kembali ke 0 dan snapshot/export menampilkan video yang diam.
Dokumen export kini mewajibkan `file://` atau server dengan Range.

## 1.36.0 — 2026-09-22

**Cut zoom memilih kalimat, bukan kata.** Potongan ke shot dekat jatuh di jeda awal kalimat yang
ditekankan dan ditahan sepanjang kalimat itu, lalu kembali lebar di jeda sebelum kalimat berikutnya.
Memotong tepat di kata penekanan membuat shot dekat hanya hidup dua-tiga kata dan membelah kalimat
menjadi dua ukuran shot. Dua kalimat berturut-turut yang ditekankan berganti ukuran dekat; kalimat
yang sangat panjang boleh dibagi di jeda napas.

## 1.35.0 — 2026-09-22

**Perbaikan dari uji di agen lain.**
- **Frame potongan bersih:** blur tidak dipakai di mode talking head — tidak pada cut zoom, caption,
  atau teks penekanan. Caption yang masuk dengan motion blur tepat di frame cut zoom membuat
  potongannya terlihat seperti glitch; blur berarah di `techniques.md` §2 hanya untuk tipografi
  kinetik yang menjadi subjek.
- **Kamera di dalam b-roll wajib hidup:** larangan zoom berjalan hanya untuk lapisan video; panel
  memakai dorongan pelan, pindah ukuran shot ke elemen yang disebut, geser, atau paralaks. Contoh di
  starter tidak lagi mematikan kamera panel.
- **Caption tanpa glow dan stroke** kecuali user minta: tidak ada pendar/halo, garis tepi, atau bayangan
  berlapis. Keterbacaan dari warna yang kontras dengan area di bawahnya dan posisi di area tenang.
- **Rekaman landscape:** caption bawah ±60 % lebar, teks penekanan di samping kepala bila ada dinding
  kosong (termasuk subjek di tengah), dan layar terbagi sebagai jenis b-roll.

## 1.34.0 — 2026-09-22

**Objek di belakang orang.** Gambar atau teks diletakkan di antara dinding dan orangnya: video utama →
objek → potongan orang ber-alpha → caption, tiga lapisan pertama di dalam satu rig kamera.
- `scripts/pisah-subjek.py`: potongan orang dari rentang tertentu lewat Robust Video Matting (GPL-3.0,
  dipasang user via torch hub, tidak dibundel), dengan pemanasan frame dan pratinjau tepi; keluaran
  WebM VP9 ber-alpha yang mulai tepat di detik rentangnya.
- Aturan: objek bersinggungan dengan siluet, kamera harus diam, objek disamakan dengan ruangan, masuk
  dari balik badan tapi tidak terlihat sebelum detik masuknya, tulisan besar menggantikan frasa caption
  yang sama, 2–4 momen per menit.
- Starter: lapisan `#belakang`, `subjek()` dan `objek()`; `clip()` punya toleransi sinkron per klip.

## 1.33.0 — 2026-09-22

**Posisi caption dipilih dari frame.** Menu bawah / tengah (di bawah wajah) / samping kepala,
diputuskan dari peta ruang kosong dan diperiksa di beberapa detik karena orang bergerak.

**Jenis b-roll dipilih per kalimat, tidak harus motion graphic.** Menu: motion graphic (untuk yang
harus dijelaskan), teks saja (untuk yang harus dirasakan), foto tunggal atau bertahap, footage video,
dan bukti sumber. Foto/footage harus cocok spesifik dengan kalimatnya dan diperlakukan seragam;
b-roll teks saja menggantikan caption, tidak ditumpuk. Sumber footage: user, MCP video, atau stok
berlisensi.

**Pasangan huruf caption dipilih dari jenis konten.** Tidak ada pasangan bawaan; satu keluarga huruf
untuk kedua tingkat yang dibedakan warna atau berat sama sahnya dengan dua keluarga berbeda.

## 1.32.0 — 2026-09-22

**B-roll talking head tidak lagi condong ke gaya garis.** Dokumen mode ini sebelumnya hanya menyebut
kulit garis sebagai perkakas b-roll, dan starter hanya punya alat stroke, sehingga AI memakainya
sebagai bawaan. Kini ada menu "Gaya render b-roll" yang menautkan gaya yang sudah ada di skill
(flat, clay, glossy, isometrik, jurnalisme, katalog, kartun, sketsa, garis) dengan aturan: dipilih
dari tema, satu keluarga gaya per video, gaya berisi memakai bidang terisi, dan alasannya ditulis
di rancangan.

## 1.31.1 — 2026-09-22

**Perlakuan kata kunci caption tidak lagi mengarah ke satu gaya.** Menu dipilih dari tema — blok
persegi di belakang kata, kontras jenis huruf, warna isi/gradien, garis tepi, ukuran-berat, atau
kapital — dengan alasan tertulis di rancangan. Starter tidak lagi memakai gradien sebagai bawaan.
Larangan kotak latar berlaku untuk seluruh baris caption; blok di belakang satu kata kunci adalah
penanda kata dan tetap boleh.
- Caption tanpa outline kecuali diminta; keterbacaan dari warna yang kontras + bayangan lembut.
- Caption bawah dan teks penekanan (mis. di samping kepala) memakai satu gaya yang sama.

## 1.31.0 — 2026-09-22

**Edit talking head punya dua gerbang.**
- Rancangan dulu: setelah transkrip dan peta ketukan, berhenti dan kirim rancangan ke user —
  transkrip lengkap per kalimat (kata meragukan ditandai), perlakuan tiap kalimat, palet dan asalnya,
  sumber data. Lanjut hanya setelah disetujui; koreksi transkrip masuk ke `WORDS` lebih dulu.
- HTML dulu: hasil pertama pratinjau HTML; MP4 hanya bila user meminta.

**Cek alat di awal percakapan** (Python, ffmpeg, Whisper, Pillow, Node+puppeteer) beserta perintah
pasangnya, dan jalur pengganti bila user tidak mau memasang.

**Caption tanpa kotak latar** kecuali user meminta. Keterbacaan dari bayangan berlapis dan garis tepi;
kata kunci bergradien memakai `drop-shadow`.

## 1.30.1 — 2026-09-22

**Perbaikan dari uji rekaman landscape.**
- `potong-jeda.py`: rantai filter antarsegmen tidak dipisah `;`, sehingga ffmpeg menolak seluruh
  grafik begitu ada lebih dari satu potongan. Keluaran kini juga dikunci ke fps sumber (CFR).
- `palet-dari-rekaman.py`: pakaian berwarna redup (sage, abu kebiruan) sebelumnya tersaring dan aksen
  jatuh ke cokelat rak. Aksen kini dibobot luas area dengan ambang saturasi rendah; rona hangat redup
  (kulit, kayu, krem) dan warna yang mirip dinding tidak dijadikan aksen.

## 1.30.0 — 2026-09-21

**Warna lahir dari rekaman, bukan dari kebiasaan.** Starter talking head memang netral, tetapi tanpa
brand AI kembali ke palet kebiasaannya sendiri, sehingga video yang berbeda keluar dengan warna sama.
- `scripts/palet-dari-rekaman.py`: mengukur terang ruangan dari latar (sepertiga atas + pita tepi,
  bukan seluruh frame — baju gelap tidak ikut menyeret), mengambil netral latar sebagai dasar panel,
  dan mencari aksen dari benda yang terlihat di frame dengan kulit dikecualikan. Kontras aksen dijaga
  ≥ 3:1 terhadap panel tanpa mengubah rona. Bila tidak ada warna menonjol, skrip menolak mengusulkan.
- Urutan sumber warna: brand → rekaman → topik dengan alasan tertulis; asalnya disebutkan ke user.
- Caption dan panel b-roll memakai rona aksen yang sama; warna proyek sebelumnya bukan titik awal.
- Sisa aturan lama di starter dibersihkan (tag sudut di brief, sisipan 0,8–1,6 dtk, punch-in per frasa).

## 1.29.0 — 2026-09-21

**Terang panel b-roll disamakan dengan terang rekaman.** Rekaman terang yang dipotong ke panel gelap
membuat layar berkedip tiap potongan; mata penonton menyesuaikan dua kali per b-roll.
- Palet panel **dipisah** dari palet caption: caption hidup di atas rekaman, panel di atas latarnya
  sendiri. Dua kelompok token di `:root`, dan token caption tidak dipakai di dalam panel.
- Susunan peran untuk panel: latar, tinta (angka besar & garis bentuk), tinta samar (rangka & bagian
  yang sudah habis), dan aksen — aksen **hanya** untuk bagian yang sedang dibicarakan.
- Perbandingan terang diperiksa lewat potret wajah vs potret panel, bukan ditebak dari kode warna.

**Daftar tanda "rasa slide" pada panel, semuanya dilarang:** label di sudut atas, penomoran bab,
garis pembingkai, baris kaki yang tetap di dasar frame, dan judul panel yang mengulang ucapan.
- Penggantinya: grafiknya sendiri yang jadi judul — angka sebesar sepertiga tinggi frame, label
  pendek menempel pada bentuk yang dijelaskan, dan kata penting ditandai sapuan aksen di bawah kata.
- Keterangan sumber tetap boleh, tapi menempel di bawah kartu tangkapan layar seperti keterangan
  foto, bukan melayang di dasar frame.
- Starter: token panel + `.serat`, `.lbl`, `.num`, `.tandai`; `broll()` menyisipkan lapisan serat.

## 1.28.0 — 2026-09-21

**Cut zoom: penekanan lewat potongan, bukan gerakan.** Ukuran shot pada rekaman berpindah seketika di
kata penekanan lalu diam — satu frame lebar, frame berikutnya sudah dekat.
- Yang dilarang ternyata bukan perubahan ukuran shot-nya, melainkan **zoom yang berjalan**: skala yang
  di-set sekali lalu diam tidak pernah bergetar, karena lapisan video tidak diskalakan ulang tiap frame.
- Angkanya: 1,08–1,18; kalimat pendek yang jadi pukulan boleh paling dekat; di bawah 1,05 tidak terbaca
  sebagai potongan. Titik putar di wajah (50 % lebar, 30–35 % tinggi), bukan di tengah frame.
- Kembali ke shot lebar di batas kalimat berikutnya, dan jangan dipasang di setiap kalimat — kalau
  semua dekat, tidak ada lagi yang terasa ditekankan.
- `cutZoom()` ditambahkan ke starter; `dolly()` turun jadi alat yang dihindari pada lapisan video.

## 1.27.1 — 2026-09-21

- B-roll bukti: kartu tangkapan layar **tidak digulir** bila isinya sudah muat — menggulir ke atas
  menyembunyikan judul dan nama situsnya, padahal itu yang membuat sumbernya dipercaya. Ganti dengan
  dorongan skala halus.
- Posisi sorot pada tangkapan layar **diukur dari gambarnya** (kepadatan piksel gelap per baris),
  bukan ditebak; tebakan hampir selalu meleset satu baris.

## 1.27.0 — 2026-09-21

**Caption dua tingkat boleh beda jenis huruf.** Kata biasa sans, kata kunci serif (atau sebaliknya):
kontras jenis huruf membuat kata kunci menonjol tanpa harus diperbesar berlebihan, dan hasilnya terasa
dirancang. Dicatat juga angkanya: satu pasangan huruf per video, serif perlu 10–20 % lebih besar agar
terlihat setara, dan hindari dua huruf yang sama-sama mencolok.

## 1.26.0 — 2026-09-21

**Edit talking head: area aman, b-roll bukti, dan pembuka.**
- **Area aman media sosial hanya untuk teks.** Caption diberi ruang 20 % kiri/kanan/bawah karena
  tepi kanan dipakai ikon aplikasi dan tepi bawah dipakai nama akun serta caption; blok teks berhenti
  di atas garis 80 % tinggi frame. **B-roll dan grafik tetap boleh lebar penuh** — gambar yang
  tertutup sedikit masih terbaca, teks yang tertutup langsung hilang maknanya.
- **B-roll bukti: tangkapan layar sumber aslinya.** Untuk kalimat yang mengutip data/survei/berita,
  cari halamannya lalu potret dengan peramban tanpa tampilan. Jangan memotong judulnya saja — isi
  halaman ikut ditampilkan walau tidak terbaca penuh, digulirkan pelan, baris yang memuat angkanya
  disorot, dan diberi label sumber. Batasnya dicatat (jangan halaman berlogin, jangan materi brand
  sebagai hiasan, hormati penolakan user).
- **Buka dengan wajah, jangan langsung b-roll**: satu sampai dua kalimat pertama di wajah supaya
  penonton tahu siapa yang bicara.
- Checklist bertambah tiga baris.

## 1.25.0 — 2026-09-21

**Ritme b-roll pada edit talking head.**
- **Jendela b-roll dipatok ke batas kalimat.** Memulai atau menghentikan b-roll di tengah kalimat
  membuat penonton mendengar separuh gagasan di atas grafik dan separuh di atas wajah — terasa
  seperti potongan yang salah. Satu panel menutup satu kalimat utuh (atau dua kalimat yang memang
  satu gagasan); potongan masuk-keluar jatuh di jeda antar kalimat.
- **Gerak berhenti sebelum potongan.** Gerak terakhir selesai ≈ 20 % sebelum ujung panel (minimal
  0,4 dtk), lalu keadaan akhirnya ditahan — itulah waktu penonton mencerna. Gerak di dalam panel
  dipatok ke kata yang sedang diucapkan, bukan dibagi rata.
- **Caption mati selama b-roll** supaya grafiknya tidak tertutup; sebagai gantinya panel diberi
  label pendek. `broll()` mencatat rentangnya dan `caption()` melewati frasa yang jatuh di dalamnya,
  jadi caption harus dipanggil TERAKHIR.
- Kata kunci caption: satu per frasa yang tampil. Penandaan otomatis (hanya angka) terlalu jarang
  dan membuat highlight terasa muncul sesekali tanpa pola.

## 1.24.0 — 2026-09-21

**Edit talking head: b-roll motion graphic jadi utama, rekaman tidak digerakkan.**
- **B-roll dibuat sendiri sebagai motion graphic** memakai perkakas skill ini (angka naik, bar
  terpotong, kotak terisi, diagram alur). Gambar — hasil generate atau milik user — turun jadi
  pilihan kedua: hanya bila bendanya perlu terlihat nyata atau user memintanya. Alasannya teknis:
  grafis buatan sendiri bisa bergerak mengikuti kalimat; gambar diam tidak.
- **Rekaman tidak digerakkan lagi secara bawaan.** Menskalakan `<video>` di browser menghasilkan
  loncatan kecil yang terbaca sebagai getar (lapisan video disusun terpisah dari halaman), padahal
  gambar dan SVG mulus. Ritme dibangun dari potongan ke b-roll, bukan dari zoom. Bila zoom memang
  diminta: kerjakan di sumbernya dengan ffmpeg, atau gambar video ke canvas.
- Getar/napas kamera dilarang di atas lapisan video — hanya untuk lapisan grafis.
- Panduan menyusun panel motion graphic: satu gagasan per panel, sediakan pita untuk caption
  (sekitar 70–75 % tinggi frame), periksa tabrakan lewat potret, label pendek saja.
- Checklist bertambah tiga baris.

## 1.23.0 — 2026-09-21

**Edit talking head: empat perbaikan.**
- **Tanpa label sudut / penomoran.** Tag brand yang menetap dan penanda "01/STEP 1" dibuang dari
  starter — di editing video itu tidak dipakai dan hasilnya terasa seperti presentasi.
- **Gerak kamera pelan dan menerus** (`dolly()`), bukan punch mendadak, dan **tanpa blur**. Whip
  turun pangkat jadi alat yang jarang dipakai, hanya untuk potongan keras yang disengaja.
- **Grafis besar dijadikan b-roll**, bukan ditempel di atas rekaman: `broll()` dengan pembungkus
  yang bergerak pelan, scrim otomatis supaya caption tetap terbaca di gambar terang, dan `tanda()`
  yang ikut bergerak bersama gambarnya. Ditambah aturan: sepanjang video harus ada bagian yang
  tidak menampilkan wajah, dan posisi penanda diukur dari gambarnya.
- **Gaya caption dipilih per proyek** (font, ukuran, gradien / blok sorot / outline) — bukan satu
  gaya untuk semua video. Struktur dua tingkatnya yang tetap.
- Catatan b-roll hasil generate: satu resep gaya dipakai untuk semua gambar dalam satu video.
- `snap.mjs` & `export-frames.mjs` menunggu `load`, bukan `networkidle0` — halaman dengan font web
  atau CDN sebelumnya gagal dipotret sampai waktu habis.

## 1.22.0 — 2026-09-21

**Mode baru: edit talking head.** Rekaman orang bicara dipakai sebagai lapisan dasar, lalu dihidupkan
dengan grafis — caption per kata, punch-in tiap kalimat, sisipan, chip, dan b-roll.
- `references/edit-talking-head.md`: urutan kerja yang tidak boleh dibalik (periksa sumber → potong
  jeda → transkrip dari berkas hasil potong → peta ketukan → susun grafis), bahasa edit berangka,
  cara menempatkan grafis tanpa alat pemisah subjek, aturan sumber gambar, dan export beserta audio.
- `assets/starter-talking-head.html`: video dasar terikat timeline lewat `clip()` (scrub & export
  tetap presisi), `punch()`, `whip()`, `napas()`, `caption()` dua tingkat per kata, `sisip()`,
  `chip()`, `garis()`, `tag()`. Warna tetap token `:root`.
- `scripts/potong-jeda.py`: memotong jeda pada video dan audio sekaligus — dijalankan lebih dulu,
  supaya caption dan grafis tidak bergeser.
- `scripts/kata-dari-transkrip.py`: JSON Whisper (word timestamps) atau SRT → `WORDS` per kata,
  menandai angka/uang otomatis, plus daftar titik awal frasa sebagai kandidat punch-in.
- Batas yang wajib disebutkan ke user dicatat: tidak ada pemisahan subjek otomatis, tidak ada
  pelacakan wajah, transkrip bisa salah pada nama/istilah, dan ongkos export rekaman panjang.
- **Perbaikan `scripts/export-frames.mjs`:** ukuran frame diambil dari halaman (`OPENER.W/H`),
  sebelumnya dipatok 1920x1080 sehingga proyek 9:16 keluar terpotong jadi mendatar.
- Skrip Python skill memaksa keluaran UTF-8 (konsol Windows sering bukan UTF-8).

## 1.21.0 — 2026-09-21

**Garis 2D: suasana dan teks.** Kulit garis 2D dilengkapi lapisan tipis yang membuat frame gelap
terasa dalam tanpa jadi ramai, plus aturan teks.
- Perkakas baru di starter: `partikel()` (debu/gelembung melayang, deterministik), `permukaan()`
  (garis mendatar tipis), `pijar()` (satu titik cahaya), `sorot()` (kerucut bergradien),
  `pantulan()` (**salinan hidup** benda, jadi ikut bergerak), `gema()` (benda yang sama dibuat besar
  dan samar di belakang), `balik()` (satu ketukan tukar warna), dan `lingkaran()` yang bisa digambar.
- Angka awal untuk tiap lapisan dicatat (jumlah partikel, bukaan sorot, opacity pantulan, skala gema,
  durasi kilas balik) supaya tidak berlebihan.
- Teks dirumuskan: pendek, rata tengah, satu baris, ±2,5 % lebar frame, muncul-hilang mengikuti
  kalimat. Kalimat panjang dipotong jadi dua panggung, bukan dua baris kecil.
- Bentuk frame yang khas ditulis: satu benda, teks pendek, ±70 % frame dibiarkan kosong.
- Catatan rasio: kulit ini paling sering dipakai 9:16, tapi bukan keharusan.

## 1.20.0 — 2026-09-21

**Kulit baru: garis 2D (line art)** — `references/garis-2d.md` + `assets/starter-garis2d.html`.
Semua yang tampil adalah garis: benda hanya kontur, beberapa garis dalam, dan satu bagian beraksen,
di atas latar polos.
- Hukum pertama: **bentuknya adalah benda yang dibicarakan kalimat itu**, dengan uji satu kata benda
  konkret sebelum menulis kode. Kotak/lingkaran/batang polos ditolak; bentuk geometris hanya bahan.
- Cara menggambar benda dirumuskan tiga lapis: kontur utama, 1–3 garis dalam, dan **bagian penanda**
  (paruh, gagang, jendela, tangkai) — bagian itu yang membuat benda dikenali.
- **Warna tidak di-hardcode**: hanya tiga token (latar, garis, aksen) di `:root`, diambil dari tema.
  Satu aksen, dan hanya satu bagian yang memakainya per panggung.
- Gerak diturunkan dari kalimat: kontur digambar (`stroke-dashoffset`), bagian berputar pada sendinya,
  isi naik lewat clip, penanda meluncur di jalur, benda bergeser-mengecil. Bukan fade.
- Satu kalimat = satu panggung, benda berganti tiap kalimat (checklist SKILL.md).
- Ketebalan garis dikunci `vector-effect: non-scaling-stroke` supaya kamera boleh mendekat.

## 1.19.0 — 2026-09-15

**Ukuran shot — kamera ke elemen** (`references/techniques.md` §3b).
- "Zoom in-out" dirumuskan sebagai pergantian ukuran shot (wide ↔ medium close-up ↔ close-up) ke
  elemen yang sedang bercerita, bukan napas kamera beberapa persen yang hampir tak terlihat.
- Cara memilih target dan waktu, dua tempo gerak (perpindahan shot dan push pelan saat menahan),
  masuk langsung di close-up pada titik cut, penutup yang tidak membeku.
- Rig `CAM {s, fx, fy}` dengan skala dihitung dari ukuran elemen dan klem tepi dunia; label di
  lapisan layar; kamera lokal per babak; pemeriksaan di puncak tiap shot.
- SKILL.md (poin adegan hidup, checklist hold), `anti-ppt.md`, pengingat di §4b, rujukan di
  `explainer.md`.

## 1.18.0 — 2026-09-15

**Video sebagai layer footage** — klip video kini bisa dipakai seperti footage di After Effects.
- Semua starter membawa helper `clip(el, {at, in, out, rate, hold})`: isi video mengikuti jam
  timeline (sinkron saat diputar, seek tepat saat scrub/pause), `OPENER.seekFrame(t)` menunggu
  frame klip siap, `OPENER.clipsReady()` untuk menunggu klip termuat.
- `scripts/export-frames.mjs` dan `scripts/snap.mjs` menunggu klip termuat dan memakai
  `seekFrame`, sehingga frame video di hasil ekspor presisi.
- `techniques.md` §9b: kapan memakai video, sumber (file user, generate lewat MCP dengan cek
  biaya, stok; label ilustrasi pada konteks faktual), format dan perintah encode, pola pemakaian
  (di dalam perangkat, wadah, belahan layar, layar penuh berlapis, potong/kecepatan/freeze),
  API helper, jaga-jaga performa.
- Rujukan di `opener-konsep.md` (foto dalam opener → video pelengkap), `explainer.md` (sumber
  gambar), `anti-ppt.md` (video autoplay yang tidak terikat timeline), checklist SKILL.md.
- Diuji dengan klip ber-timecode: seek di 9 titik tepat 0 dtk selisih, hold frame akhir benar,
  selisih putar real-time ±1 frame, frame ekspor cocok dengan detik timeline.
- Tanpa file peluncur `.cmd`/`.bat` untuk autoplay suara: halaman menahan di frame awal dan
  mulai bersama suara pada gestur pertama (`explainer.md`, checklist SKILL.md).

## 1.17.0 — 2026-09-14

**Palet dan bentuk selalu dari brand user.**
- `opener-konsep.md`: Hukum kerangka #7 menegaskan palet, bentuk flat, dan properti diturunkan
  dari brand user; konsep 17 menurunkan bentuk wadah dari geometri logo dan aksen dari palet
  brand (atau alasan tertulis); checklist.
- SKILL.md: baris palet style brief wajib menyebut sumber tiap warna; checklist opener.

## 1.16.0 — 2026-09-14

**Contoh konsep bukan naskah.**
- `opener-konsep.md` Hukum kerangka #7: ambil prinsip dan bahasa gerak; pembuka/penutup tidak
  disalin; momen khas ✦ maksimal satu dan wajib ditransformasi; sidik jari beda ≥ 3 dari 5
  elemen dengan contoh sidik jari konsep yang sama.
- Judul urutan babak menjadi "Contoh urutan"; konsep 17 mendapat ringkasan "Bahasa gerak gaya
  ini"; checklist bertambah.
- SKILL.md Hukum #3 poin 3: urutan adegan dan momen unik referensi tidak diambil; "pakai style
  X" = kulit dan bahasa gerak, bukan adegan.

## 1.15.0 — 2026-09-14

**Foto dalam opener: sumber aset, persiapan, animasi** (`references/opener-konsep.md`).
- Sumber foto ditanyakan ke user sebelum membangun: foto user (prioritas), generate lewat
  MCP Higgsfield bila disetujui, atau stok berlisensi; tanpa foto → konsep/gaya render lain.
- Daftar shot per babak di style brief; alur generate (satu blok gaya, persona konsisten,
  wajah fiktif, logo/teks brand ditambahkan di kode, `remove_background`, tunjukkan dulu).
- Persiapan (resolusi cadangan, bbox alpha, cek halo, grade warna seragam, bayangan kontak)
  dan cara menganimasikan (pop + overshoot, parallax berlapis, wadah memotong foto dan orang
  keluar bingkai, menembus bentuk brand, montase di ketukan; Ken Burns saja ditolak).
- SKILL.md: baris style brief "aset foto", checklist opener berfoto. `plugin.json` dan
  `marketplace.json` ikut versi skill.

## 1.14.0 — 2026-09-14

**Judul dan klaim tidak lagi otomatis bertitik.**
- Penyebab: aturan "tanda baca selalu elemen terpisah = ketukan kalimat", contoh markup dan
  placeholder starter yang bertitik, dan rundown starter yang selalu memanggil `popDot`.
- Kini default tanpa titik untuk judul, klaim, dan frase pendek; `?` untuk pertanyaan
  sungguhan, titik hanya untuk gaya dua kalimat pendek yang disengaja dan konsisten
  (SKILL.md Hukum #4 + checklist, `techniques.md` §1 aturan 5, `anti-ppt.md`, starter).

**Demo UI tidak statis: kamera boleh mengikuti klik.**
- `techniques.md` §4b: jatah zoom ±1 per video khusus zoom transisi; kamera demo UI tidak
  dihitung.
- `techniques.md` §8: resep "Kamera mengikuti interaksi UI" (dekati sebelum klik → klik
  terbaca → mundur/geser ke hasil; pilih 1–3 klik penting per babak) + helper `camTo` /
  `camWide`.
- `opener-konsep.md` bagian animasi UI, `anti-ppt.md`, dan checklist SKILL.md ikut
  disesuaikan.

## 1.13.0 — 2026-09-14

**Konsep opener 19: tur produk berselang klaim** (`references/opener-konsep.md`).
- UI asli dipakai seperti tur dan berhenti berkala di klaim dua ketukan di medan warna brand;
  urutan babak, layout (dua skala UI, belahan layar, diagram kartu), warna (tiga keadaan
  latar yang dipicu UI), dan ritme (berselang UI ↔ klaim, satu hentakan di pembuka).
- Menu gerak UI: kartu diangkat keluar, UI meledak menjadi diagram, fokus kedalaman, layar
  terbelah UI / klaim.
- Menu transisi (zoom hentak lalu kembali, UI meredup → kartu terangkat, belahan menutup
  menjadi zoom, klaim meredup → UI larut masuk), fitur, pembuka (objek di celah kata),
  penutup (wordmark mengecil dari buram), dan contoh sidik jari bertambah.

## 1.12.0 — 2026-09-14

**Grainy gradient + menu gaya render objek** (`references/techniques.md`).
- §7d: grainy gradient — ciri gaya (gradien di bentuk, palet berjauhan, butiran monokrom di
  seluruh frame), resep SVG `feTurbulence` + overlay, butiran hidup deterministik dari `t`,
  varian shader WebGL, tile noise untuk preview, dan jaga-jaga encode (`-crf 10–12
  -tune grain`, cek banding di MP4).
- §7e baru: menu gaya render objek (flat, flat + titik, clay, glossy, kaca, isometrik,
  realistis, garis neon, ilustrasi karakter) dengan cara membuatnya di web; satu keluarga
  per video atau pergantian yang dijadikan momen.
- SKILL.md: arah gaya "Grainy gradient", baris style brief "gaya render objek", checklist
  butiran di MP4.

**Konsep opener 18: menembus bentuk bergradien** (`references/opener-konsep.md`).
- Satu bentuk brand diulang berlapis dan bercahaya; bola cahaya memandu kamera menembus
  lapisan sampai portal dan logo. Urutan babak, layout, warna, ritme.
- Menu transisi (menembus lubang bentuk, gema bentuk logo, bola pemandu, flat menjadi 3D,
  titik tetap latar berganti, mask bentuk logo, ubin berbalik, panel vertikal, kuas menulis
  logo, objek jatuh ke podium), fitur, pembuka, penutup, sidik jari, dan checklist bertambah.

## 1.11.0 — 2026-09-14

**Latar tidak pernah statis; warna latar boleh berganti kapan dibutuhkan.**
- SKILL.md Hukum #5 ditulis ulang: selalu ada gerak latar, dan pergantian warna latar tidak
  lagi dibatasi "hanya bila mood segmen berubah" — boleh untuk ritme brand warna-warni atau
  sebagai akibat aksi di layar, asal punya pemicu terlihat. Style brief mencatat pemicunya;
  checklist bertambah.
- `techniques.md` §7b (kapan berganti), §7c (baris 1 tidak lagi "latar diam"; baris 12 medan
  warna palet bergantian), §7d (flat sah untuk flat pop berfoto); `anti-ppt.md` baris baru.

**Konsep opener 17: pop flat berfoto** (`references/opener-konsep.md`, arah gaya baru di
SKILL.md).
- Foto orang potongan + bentuk flat dari logo + medan warna brand bergantian cepat.
- Urutan babak, layout (dua skala teks, orang 60–100 % tinggi), warna, ritme (±1,2 dtk per
  shot, montase di ketukan), jaga-jaga aset.
- Menu transisi (pil jadi wadah foto, push ke bidang warna, aksi UI mengganti latar, UI masuk
  ponsel, benda ke lensa, wadah meletupkan isi, kartu foto memenuhi frame, ikon menjadi
  medan, medan warna bergantian, penanda tetap dunia berganti), fitur, pembuka, penutup,
  dan contoh sidik jari bertambah.

## 1.10.1 — 2026-09-14

**Animasi UI: yang wajib hanya babak UI hidup** (`references/opener-konsep.md`).
- Kursor persona (kursor + avatar) kini satu variasi opsional; pemicu aksi boleh kursor
  biasa, jari, atau UI yang bereaksi sendiri. Rujukan di `anti-ppt.md` dan
  `techniques.md` §8 ikut disesuaikan.
- Isi bagian animasi UI ditandai sebagai perbendaharaan, bukan resep;
  angka layout dan proporsi warna adalah titik tolak, latar dan palet tetap dari brand.

## 1.10.0 — 2026-09-14

**Sorotan kata jadi opsional.** Opener tidak lagi otomatis memberi garis bawah/pill pada
satu kata di setiap kalimat.
- SKILL.md Hukum #4, style brief (baris "penekanan teks"), dan checklist; `techniques.md`
  §1 (menu penekanan kini punya varian `tanpa`, aturan 2 ditulis ulang, pengecualian
  per konsep tidak diperlukan lagi); `anti-ppt.md`; komentar `starter-opener.html`
  (`mark()` hanya bila brief memakai sorotan).
- Kalimat tetap wajib punya penekanan: kata per kata redup → penuh, ukuran/bobot, jeda,
  atau objek di samping kata.

**Animasi UI untuk app & SaaS + konsep opener 16: ekosistem UI hidup**
(`references/opener-konsep.md`).
- Opener app/SaaS wajib punya minimal satu babak UI hidup (dirakit, dipakai, menghasilkan),
  bukan screenshot diam — tercatat di checklist SKILL.md, `anti-ppt.md`, dan rujukan
  `techniques.md` §8.
- Panduan membangun UI untuk animasi (komponen disederhanakan, satu layar satu tugas,
  panel tanpa bingkai, kursor persona, data hidup), urutan babak konsep 16, menu gerak UI
  (14 gerak), layout, warna terukur, ritme, dan jaga-jaga logo pihak ketiga.
- Menu transisi (lencana menyusut, panel mekar, jendela jadi karusel, sisi ikon 3D sebagai
  wipe, perangkat mendorong kalimat, ikon flip, benda keluar ke sudut), fitur, pembuka,
  penutup, dan contoh sidik jari bertambah.

## 1.9.0 — 2026-09-14

**Konsep opener 15: klaim → cara → hasil** (`references/opener-konsep.md`).
- Pengumuman fitur yang tenang: siklus klaim pendek → UI asli dipakai kursor → hasil
  mekar dari UI, diulang per fitur, ditutup klaim kualitas, alamat, dan nama produk.
- Panduan layout (satu sumbu tengah, baris teks ±8 % tinggi frame, UI tanpa bingkai
  perangkat di-zoom ±80 % lebar, kartu hasil 75–90 % frame), warna (±80 % putih hangat,
  ±15 % abu, ±5 % warna yang hanya datang dari hasil karya produk), dan ritme (tanpa cut,
  klaim 1–2,5 dtk, cara 2–6 dtk, hasil 4–6 dtk).
- Menu transisi: wadah mekar/menyusut, hasil menjauh jadi kalimat, zoom ke potongan UI,
  meredup lalu berganti, hapus-ketik. Menu fitur, pembuka, penutup, dan contoh sidik jari
  bertambah.
- Pengecualian tercatat: klaim konsep ini boleh tanpa bentuk sorotan, dan seluruh teksnya
  memakai font UI produk (SKILL.md style brief + checklist, `techniques.md` §1).

## 1.8.0 — 2026-09-14

**Konsep opener 14: pamer sistem brand** (`references/opener-konsep.md`).
- Untuk peluncuran/rebranding/komunitas: logo, simbol, maskot, stiker, tipografi, dan
  palet diperkenalkan sebagai satu keluarga dalam babak-babak pendek tanpa cut, ditutup
  loop ke frame pembuka.
- Panduan layout (satu sumbu tengah, objek ±25–35 % tinggi frame, teks ±6 % per baris,
  stiker di sudut objek), warna (latar netral ±55 % luas, warna brand penuh hanya di dua
  babak penanda bab, sisanya menempel di objek), dan ritme (babak 2,5–4 dtk, dua puncak).
- Menu transisi bertambah: medan warna bertingkat + logo berbalik warna, menembus simbol,
  parade mendorong, putar tipis → kartu warna membuka, halaman naik bertumpuk, titik
  tumbuh. Menu fitur, pembuka, penutup, dan contoh sidik jari ikut bertambah.
- `techniques.md`: medan warna palet yang menjadi latar babak berikut dibolehkan maks dua
  kali (berbeda dari balok dekoratif yang lewat); manifesto pamer sistem brand boleh tanpa
  bentuk sorotan bila muncul per kata.

## 1.7.0 — 2026-09-14

**Menu konsep opener diperluas dan lebih mudah diturunkan dari brand**
(`references/opener-konsep.md`).
- Konsep 13 "estafet benda": satu benda pahlawan melewati babak-babak layanan sampai
  tiba; panduan menurunkannya dari brand (peta perjalanan layanan, benda pahlawan, aktor
  dari dunia brand, properti kategori produk, warna brand sebagai benang merah, brand
  diegetik tanpa end card wajib, ritme babak).
- Menu baru "transisi yang dibawa benda": benda adegan baru menjadi wipe, keluar dari
  layar, match cut bentuk + ganti gaya render, tarik mundur menyingkap tujuan, tangan
  penjemput; dirujuk dari `techniques.md` §4c.
- Menu fitur (layar yang terbangun lalu dipakai, dikumpulkan tangan), pembuka (dunia
  abu-abu satu subjek berwarna, aktor tak terduga), penutup (penerimaan), contoh sidik
  jari, dan checklist "isi diturunkan dari brand".

## 1.6.0 — 2026-09-14

**Opener tidak lagi keluar sebagai template** (`references/opener-konsep.md`,
`assets/starter-opener.html`). Kerangka opener kini dipilih dari menu konsep dan wajib
berbeda dari opener sebelumnya — bukan hanya kulitnya.
- `opener-konsep.md`: tiga kandidat konsep sebelum rundown, menu 12 konsep, menu
  menyajikan fitur, pembuka, penutup, sidik jari struktur yang wajib berbeda dari
  opener sebelumnya, komponen kanonik paling banyak dua.
- SKILL.md: larangan struktural #8 (kerangka template); style brief memuat konsep +
  sidik jari; Hukum #3 poin 4 mencakup kerangka; rundown lahir dari konsep; checklist
  baru; "tiga tile ikon" bukan lagi aturan; resep = perkakas, bukan daftar belanja.
- `anti-ppt.md`, `techniques.md`, `architecture.md`, `roadmap.md`: perbaikan tunggal
  (tiga tile, input, push-through antar segmen) diubah menjadi opsi; baris penolakan
  baru "kesannya template"; antipola "satu jawaban benar per penolakan".
- Starter dinamai per kategori: `starter.html` → `starter-opener.html` (tanpa urutan
  adegan contoh; delapan pintu teks masuk + lima keluar; push-through, light leak, ganti
  latar tersedia tapi tidak dipanggil; peraga `?demo=1`), `starter-kartun-panggung.html`
  → `starter-explainer-panggung.html` (kartun panggung = mode explainer, gaya 6).

## 1.5.0 — 2026-09-13

**Jalur ketiga After Effects: langsung lewat bridge/MCP Higgsfield, tanpa JSX**
(`references/ae-bridge-higgsfield.md`, `scripts/ae/bridge/`). Angka acuan:
explainer kartun panggung 103 dtk (10 panggung, 20 karakter bersendi, 96 aset) yang
seluruhnya dikirim sebagai perintah bridge selesai dalam ±67 menit, ±100 panggilan tool AE.
- Batas bridge yang terukur: hanya rectangle/ellipse, tanpa impor SVG, tanpa simpan/
  render, `apply_gradient`/`get_layer_info`/`export_*` tidak boleh di dalam `ae_batch`,
  `ae_reorder_layers` gagal (urutan tumpuk = urutan pembuatan), Lottie hanya untuk
  kerangka (payload besar & converter membuang gradient/gambar).
- Jebakan yang terdokumentasi: null baru lahir di (960,540) — nol-kan
  sebelum parenting; parent ke CAM berkeyframe membakar transform ke anak; keyframe
  layer ber-parent dalam ruang induk; batch parsial.
- Arsitektur: null `CAM` per panggung (rumus Position/Scale), precomp `ip/op/st` dari
  jeda VO, comp dipakai ulang untuk penutup dengan hold ganda, aksen geser 96 px pada
  layer precomp master + scale 111 % menutup tepi.
- `aset-svg.py`: ilustrasi dari kode → SVG + manifest (pos, anchor 2×, scale 50) →
  `svg2png.cjs` (puppeteer). `rig-tokoh.py`: ±90 op per karakter, pola buat → sendi →
  parent; tabel angka expression idle/jalan/lompat/lempar/kaget/tidur/api.
- Relay contact sheet bila r2.dev diblokir (impor ke media Higgsfield → unduh salinan).
- SKILL.md: deskripsi, bagian "Jalur ketiga", baris "Isi paket", satu poin checklist.

## 1.4.0 — 2026-09-12

**Gaya keenam explainer: kartun panggung** (`references/kartun-panggung.md`,
`assets/starter-kartun-panggung.html`, `scripts/kepala-ekspresi.py`).
- Satu panggung per adegan seukuran frame; kamera hanya di dalam panggung, zoom
  1,08–1,95 — **tidak pernah wide**. Satu peta besar yang dijelajahi kamera
  (zoom 0,2–0,7) dihindari: semua bergerak tapi jadi miniatur.
- Kontinu di dalam panggung, cut di antaranya; transisi beraksen hanya pada
  perpindahan tempat: 0,28 dtk keluar + 0,42 dtk masuk, geser 96/72 px, blur ≤10,
  tanpa scale bump. Larangan struktural #1 & #7 di SKILL.md disesuaikan.
- Rig sendi (pelvis → paha → betis → kaki; torso → bahu → siku → tangan; kepala)
  dengan angka idle/kedip/jalan/lompat/menimba, bayangan kaki ikut bergerak.
- **Transform manual per sendi** (`J()`): `transformOrigin` GSAP pada SVG relatif ke
  bounding box (kepala/tangan/baling-baling lepas dari porosnya) dan tween `x/y`
  GSAP menimpa `translate` grup (tiang & awan lenyap).
- Kepala raster dari satu generate + ekspresi & kedip dibuat lokal; tubuh vektor.
- Nol caption; teks hanya diegetik. Palet flat cerah tanpa kertas/grain
  (kertas krem = kulit kartun kolase, di sini terlihat vintage).
- `continuous-cartoon.md` dilebur ke `kartun-panggung.md`.

## 1.3.0-codex.2 — 2026-09-10

- Pola satu timeline untuk build AE: global timing, trimming, opacity baked dan preview tanpa motion blur.
- Dimensi tangent berdasarkan propertyValueType; bedakan verifikasi lokal dari render host.
- Precomp/kamera 3D menjadi pilihan sesuai kebutuhan, bukan default wajib.
- Revisi file pada path yang sama tanpa menumpuk versi.


## 1.3.0-codex.1 — 2026-09-10

- Penjelasan kesinambungan narasi, beat visual, shot dan pilihan kamera/transisi.
- Panduan karakter minimalis, rig potongan, penjagaan identitas dan pembersihan lokal.
- Mode adaptasi AE-native yang mempertahankan cerita/timing sambil meningkatkan representasi dan kontrol.
- Aturan opener yang terlalu kaku dipersempit agar tidak memaksa explainer menjadi pergantian kartu.


## 1.2.0 — 2026-09-10

**Explainer: satu adegan = 3–5 elemen yang menumpuk** (`references/explainer.md`).
Satu gambar per segmen terasa seperti slideshow.
- Akresi per frasa VO: elemen lama tetap, elemen baru menumpuk; bukti (dokumen ketik + stempel,
  kliping, kartu sumber, blok tanggal) bukan hiasan; pengulangan jadi grid untuk skala; foto →
  dokumen; elemen yang bergerak sendiri (sandi terurai, jarum jam, angka); kamera look kecil
  menyambut elemen baru, bukan cut.
- Starter katalog putih: CSS `.doc/.stamp/.stampblk/.pnote/.grid/.cut.card`, helper `slam`,
  `block`, `multiply`, `fly({rot})`; properti fotoreal di latar putih ditumpuk
  `mix-blend-mode:multiply` tanpa hapus latar.
- Larangan struktural #2/#3 diperjelas: satu gambar per adegan = slideshow; dokumen/stempel
  dengan ≤ 3 baris dihitung objek, bukan tingkat teks.
- Catatan 9:16 untuk mode kolase: `.safe` membungkus `#world`, jarak area, ukuran kertas.
- **Ekspor AE mode DOM/kolase** (`scripts/ae/dom-sampler.js`, `dom-convert.js`, `dom_build.jsx`): rekam
  matriks CSS per simpul → footage cutout (multiply, Drop Shadow, Tint), rect/teks/box-text dari HTML,
  svg anotasi dengan mask draw-on, grid Repeater, kamera 3D. Diuji di AE 2026.
- Aturan keras script AE: teks yang berganti > 40 kali jadi expression (keyframe Source Text membuat
  AE beku 10 menit); konverter mencetak font yang harus dipasang dan keyframe teks terbanyak.

## 1.1.0 — 2026-09-10

**Ekspor ke After Effects** (`references/after-effects.md`, `scripts/ae/`). Diuji di AE 2026
pada explainer ±80 dtk (6 view, ~1.000 elemen SVG, teks per kata, VO).
- Pendekatan *bake*: `record.mjs` (puppeteer, headless) atau `server.js` + `sampler.js` (manual)
  merekam keadaan tiap elemen per 1/30 dtk lewat `OPENER.seek`; `convert.js` memetakan ke layer
  dan keyframe; `ae_build.jsx` membangun comp utama, precomp per view, null per grup, shape layer,
  text layer per kata, gradient lewat Gradient Ramp, audio di 0 s, layer dipotong ke rentang tampil.
- Dua belas jebakan terdokumentasi, antara lain: `layer.parent = x` mengompensasi transform
  (pakai `setParentWithJump`); keyframe penahan sebelum perubahan tidak boleh dibuang; koordinat
  >15.000 px tidak dirender (jepit ke frame, skalakan grup 1/10); file data harus ASCII (Latin-1);
  nilai persen dijepit 0..100; font web tidak terpasang → susun ulang kata di AE dari
  `sourceRectAtTime`; tab tersembunyi men-throttle timer.
- Aturan desain agar proyek baru portabel ke AE: dekorasi sebagai SVG (bukan div CSS),
  gradient ≤ 2 stop kecuali rect axis-aligned, koordinat dunia < 15.000 px, tanpa WebGL.
- Deskripsi skill memuat pemicu "versi After Effects / .aep / jsx".

## 1.0.0 — 2026-09-06 (prarilis, dalam pengembangan)

Skill motion graphic umum untuk agen AI apa pun (format Agent Skills terbuka): opener/promo, bumper/ident, intro/outro, kinetic typography, title/lower third, explainer. Diuji "dingin" (sesi baru tanpa memori) dan dengan agen lain.

**Prinsip & aturan**
- Hukum #1 anti-slide, Hukum #2 deterministik, Hukum #3 gaya lahir dari tema (style brief wajib, tabel delapan arah gaya, referensi hanya menyumbang ritme, proyek berbeda harus berbeda di ≥ 3 dari palet/font/latar/gerak — termasuk bentuk sorotan dan ornamen), Hukum #4 teks hidup & latar tunduk.
- Larangan struktural yang bisa diperiksa dari kode (bukan section yang di-fade, ada benang merah visual, ≤ 2 tingkat teks, gerak tiap detik, transisi bervariasi, starter yang benar).
- Transisi dari menu (`techniques.md` §4c) dengan minimal satu berkedalaman 3D; balok/persegi datar menyapu ditolak. Permukaan latar dari menu §7d (gradien/cahaya/tekstur ≥ 2 lapis), flat ditolak. Hukum #3 poin 6 "Bebas berekspresi".
- Gerak latar dipilih dari menu (`techniques.md` §7c), bukan otomatis "benda melintas ke samping"; aliran horizontal hanya untuk tema kecepatan/aliran dan tidak dua proyek berturut.
- Latar tidak default gelap: dari tema (gradien terang, warna lembut, blok warna, kertas, foto, atau gelap); pergantian latar diputuskan per segmen di style brief, bila ada terjadi di balik cut/wipe.
- Tipografi: sentence case bobot 500–600, satu kata sorotan per kalimat dengan bentuk yang dipilih per proyek (pill/garis bawah/marker/kotak/warna/coret; ornamen tidak default), tanda baca pop terpisah, ukuran/arah/posisi bergantian; kontras latar terukur (kantong teks, luminance, batas partikel, uji grayscale).
- Sudut pandang wajib berganti (katalog instrumen: speedometer, peta simulasi, profil ketinggian, balapan peta, interior, tampak depan) + kamera bernapas.
- Default deliverable: 16:9, tanpa caption, tanpa player, autoplay + loop; `?debug=1` panel scrub, `?clean=1` export.
- Explainer: satu pertanyaan sebelum mulai (gaya, rasio, durasi, suara), pagar durasi ≤ 90 dtk, penyerahan memuat naskah VO + ajakan merekam, retime ke audio.

**Isi paket**
- Starter opener (arsitektur, bukan gaya: token abu-abu placeholder, semua warna WebGL dari token CSS, blok STYLE BRIEF, contoh pergantian latar gelap → terang) dan lima starter explainer (kartun kolase, jurnalisme visual, katalog putih, sketsa vintage, aksi kontinu).
- `scripts/snap.mjs` (verifikasi frame kunci), `scripts/export-frames.mjs` (MP4 bila diminta), `scripts/vo-pauses.html` (deteksi jeda VO tanpa ffmpeg), `scripts/serve.py` (opsional).
- Jebakan terdokumentasi: `tl.pause(t)` menekan callback; `visibility` anak SVG menembus induk; transform SVG via atribut; panggung dipusatkan dengan translate; latar WebGL dengan warna hardcode membawa kulit produk lama.
