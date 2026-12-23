# Kartun panggung — explainer kartun edukasi flat, satu panggung per adegan

Gaya keenam explainer. Angka acuannya dari dua jenis video: cerita kartun ±40 dtk
dengan satu tokoh di lima lingkungan, dan explainer ±80 dtk (7 panggung, 2 tokoh,
tanpa caption). Kegagalan yang umum dicatat di bawah karena model mudah yakin
hasilnya sudah benar.

> **Ada tokohnya? Baca [kartun-lentur.md](kartun-lentur.md) lebih dulu** dan mulai dari
> `starter-explainer-panggung-lentur.html`. Hukum 1–3, 6, dan 7 di bawah tetap berlaku. Hukum 4, 5, dan 8
> khusus starter SVG/GSAP dan raster (tokoh dari generator gambar kini punya jalur yang lebih halus sambungannya:
> "Tokoh gambar" di `kartun-lentur.md`); di starter lentur sendi, proporsi, dan transform sudah diurus mesinnya,
> dan pergantian panggung lebih baik dibawa benda daripada cut.

**Definisi.** Tiap adegan adalah *panggung* sendiri seukuran frame (1920×1080 +
overscan), digambar vektor, hidup penuh (≥10 benda bergerak), punya kamera sendiri.
Kamera hanya bergerak **di dalam** panggung (zoom 1,08–1,95, tidak pernah wide).
Antar panggung: **cut**, atau geser 96 px / 72 px dengan blur ≤10 px. VO membawa
kalimat; gambar membawa makna; **tidak ada caption**.

Bedakan dari mode lain di skill ini:

| | Kartun kolase (`starter-explainer-kartun`) | Kartun panggung (`starter-explainer-panggung*`) |
|---|---|---|
| Dunia | satu kertas besar berisi cutout diam | banyak panggung, tiap panggung satu frame |
| Gerak utama | kamera menyusuri aset diam | isi panggung beraksi; kamera menemani |
| Pergantian adegan | push-through kamera | cut / geser 96 px |
| Latar | kertas krem + grain + noda | flat cerah, tanpa tekstur |
| Teks | kalimat + pill highlighter | nol caption; label diegetik saja |
| Aset | ilustrasi generate → cutout | vektor digambar + kepala raster bersendi |

## Hukum 1 — Satu panggung per adegan, kamera tidak pernah wide

Contoh rencana kamera: 1,95 → 1,08 · 1,65 → 1,14 → 1,18 · 1,90 → 1,12 → 1,36 ·
1,45 → 1,57 → 1,17. **Tidak ada satu pun di bawah 1,08.** Karakter di close-up
mengisi ~55–65 % tinggi frame, di wide masih ~35 %.

Kegagalan yang umum: dunia dibangun sebagai satu peta raksasa (20.000 px) yang
dijelajahi kamera dengan zoom 0,2–0,7. Semua bergerak, tapi separuh video jadi
miniatur — rumah sebesar ibu jari, tanah kosong 60 % layar. Itu tetap terasa
"slide dengan gambar kecil di tengah". Perbaikannya bukan tambal sulam: dunia
harus dipecah jadi panggung-panggung seukuran frame.

Pola kamera per panggung: **tahan 0,45–0,7 dtk → satu gerak per beat VO → tahan.**
Gerak yang sah: push-in ke objek (1,12 → 1,45), tilt ke atap / ke bawah tanah
dalam panggung yang sengaja dibuat lebih tinggi dari frame, mengikuti subjek
(lompatan: tinggi kamera mengikuti busur, framing longgar di udara). Zoom
diinterpolasi logaritmik supaya terasa rata.

**Zoom = satu gerak, bukan geser + zoom.** Bila kamera di-tween `x/y` dan `z` secara
linear terpisah, tidak ada lompatan posisi, tetapi gambar terlihat bergeser dulu baru
membesar: di awal gerak, pergeseran sudah jelas sementara pembesaran 10–20 % belum terasa.
Perbaikan yang terbukti (`cam()` di starter):

- **Zoom ke subjek** = skala murni di sekitar **titik tetap F**, yaitu titik dunia yang
  posisinya di layar tidak berubah: `F = (x0·z0 − x1·z1)/(z0 − z1)`,
  `x(t) = F − (F − x0)·z0/z(t)`, dengan `z(t)` logaritmik. Semua titik bergerak lurus menjauh
  dari F dengan kurva yang sama, jadi geser dan zoom terkunci.
- Bila F jatuh **di luar layar** (tujuan terlalu jauh di samping), gerak tetap terbaca
  sebagai geser. Jepit F ke area aman (≈220–1700 × 180–900 px) dan terima subjek berakhir
  sedikit di luar tengah. Periksa snapshot akhir gerak: subjek harus tetap dalam frame.
- **Pindah subjek** (kalender → ruangan, tokoh → monster, tilt turun ke barisan orang,
  mundur ke komposisi lain) memang geser: pakai `pan=true`. Kalau dipaksa jadi zoom
  titik-tetap, subjeknya keluar frame. Porsinya kecil: kira-kira 4 dari 26 gerak adalah pan.
- Titik awal tiap gerak dilacak di JS (`sc._c`, `camSet()` untuk lompatan di balik cut
  atau kedip), bukan dibaca GSAP saat render, supaya scrub dan export tetap deterministik.
  Konsekuensinya, panggilan `cam()` per panggung harus ditulis berurutan menurut waktu.

## Hukum 2 — Kontinu di dalam panggung, cut di antaranya

Kalimat VO berganti ≠ panggung berganti. Selama hubungan ruang/sebab-akibatnya
masih membantu penonton, tetap di panggung yang sama dan ubah **aksinya**:
dinding terangkat memperlihatkan rak, jarum meter naik, lampu hijau menyala,
tanaman tumbuh berurutan. Pindah panggung hanya saat lokasi, skala, atau cara
menjelaskan memang berganti. Acuan: ±40 dtk = 5 panggung; ±80 dtk = 7.

Transisi beraksen hanya pada perpindahan tempat yang sungguh-sungguh (2 dari 6
pergantian), sisanya cut langsung. Angka yang terbukti:

```
keluar  0,28 dtk  offset = -d · q²        (q = 0→1)
cut
masuk   0,42 dtk  offset = +d · (1-q)³
d = 96 px horizontal atau 72 px vertikal, blur ≤ 10 px pada kontainer,
TANPA scale bump, TANPA garis-garis sapuan tambahan.
```

Offset diterapkan ke rig kamera panggung, bukan dengan menggeser frame yang
sudah di-crop. Jangan terbang lintas dunia 3 detik (naik ke langit, menyelam ke
bawah tanah, zoom keluar) — itu pola "tahan → pan jauh sambil zoom → cut → ulangi"
yang melelahkan.

Cut antar panggung **bukan** pelanggaran "Larangan struktural #1" di SKILL.md
selama tiap panggung hidup (isinya beraksi). Yang dilarang adalah gambar diam
yang di-fade.

## Hukum 3 — Tiap panggung ≥10 benda yang bergerak

Bukan hiasan: tiap benda menjelaskan tempat, kegiatan, atau hubungan. Contoh
yang terbukti: kipas berputar (`t·100°`), jarum meter bergoyang, lampu status
berdenyut, tetes air merambat **mengikuti jalur pipa** (parametrik
`getPointAtLength`, bukan dash-offset), riak sungai bergeser, asap/uap naik
dengan opacity berkeyframe, debu tertiup, burung melintas, jemuran bergoyang,
daun pohon bernapas, ayam berjalan dengan kaki bergerak, lampu rak menyala
berurutan lalu berkedip acak-deterministik, tanaman tumbuh lalu layu, retakan
menjalar (stroke-dashoffset), lapisan tanah menumpuk, muka air turun.

Partikel: **satu tween gerak + satu tween opacity berkeyframe**
(`keyframes:{opacity:[0,.9,.9,0]}`), keduanya `repeat:-1`. Dua tween opacity
tak-hingga pada elemen yang sama saling menimpa — uapnya tidak pernah muncul.

## Hukum 4 — Rig sendi, bukan gambar utuh

Gambar utuh tidak punya sendi. Hierarki yang terbukti (koordinat lokal, kaki di y=0):

```
root (pelvis di 0,-214)
├─ thigh_L/R  translate(±26,-214)   paha 118 → lutut di +102
│  └─ shin     translate(0,102)     betis 108 → mata kaki di +96
│     └─ foot  translate(0,96)
└─ torso       translate(0,-214)    badan -152..+8, leher -178..-138
   ├─ arm_R    translate(63,-128)   lengan atas 98 → siku +78    (digambar SEBELUM badan)
   │  └─ fore  translate(0,78)      lengan bawah 90 → pergelangan +74
   │     └─ hand translate(0,74)
   ├─ arm_L    (sama, -63; digambar SESUDAH badan)
   └─ head     translate(0,-142)    dagu vektor (≈-20 lokal) menumpuk 16–18 px ke leher
```

**Tiga cacat rig yang umum — cek di close-up sebelum menyerahkan:**

| Cacat | Penyebab | Angka yang benar |
|---|---|---|
| Kepala "melayang", terpisah dari leher | sendi kepala di -160 → dagu vektor (≈-20) jatuh di -180, persis di atas leher (-178); celah terlihat begitu kepala miring | sendi kepala -142 (dagu ≈-162, di dalam leher -178..-138). Kepala raster: offset dagu `-cy*hs-4` supaya tetap di -146 |
| Rambut "turun", kepala tampak botak | puncak rambut (≈-159) lebih rendah dari puncak kulit kepala (≈-165), dan lebarnya hampir sama | rambut puncak ≈-173 (kontrol kurva -200) dan ±80 (kulit ±74); konde naik ke -196 |
| Tangan "masuk ke dalam badan" | bahu ±50 dengan lengan selebar 34 → 2/3 lengan menumpuk di torso (±66) | bahu ±63 → lengan menonjol ±13 px di sisi badan. Pose turunan (pegang cangkir `Larm -30 / Lfore -100`, tangan di kepala `±150 / ±49`) tetap pas |

Bila bahu digeser, selimut/benda yang menutup tokoh berbaring harus lebih tinggi: lengan kini
menonjol ±80 px dari garis badan.

Idle yang membuat tokoh hidup tanpa "melakukan" apa-apa:
badan `±1,1° / 1,7 dtk`, kepala `±1,7° / 2,3 dtk`, lengan `±1–1,5° / 1,9 dtk`,
**kedip tiap ≈3,5 dtk selama 0,13 dtk** (offset per tokoh supaya tidak serempak).
Jalan: `step = sin(t·8)`; paha `step·15°`, betis `max(0,step)·18°`, badan
naik-turun `|step|·3–4 px`, **bayangan elips di kaki ikut bergeser**. Lompat: paha,
betis, lengan, bayangan (mengecil di udara) semua fungsi satu kurva `jump(t)`.
Aksi kecil di tiap kalimat: menunjuk (lengan atas 6° → -72° dalam 0,7 dtk),
melambai, menimba (lengan -62°/-10° yoyo 0,42 dtk + engkol `+=180°`), mengipas
wajah (lengan bawah -40° ↔ -70°, 0,35 dtk).

Ekspresi = tukar gambar kepala (senang / cemas / kaget), bukan morph. Kedip =
gambar kepala kedua dengan mata tertutup, opacity 0 → 1 → 0.

Bayangan kaki: elips `rx ≈ 72·skala, ry 16, opacity .13`, digambar **sebelum**
tokoh, ikut bergerak saat jalan.

## Hukum 5 — Transform ditulis manual; GSAP tidak boleh menyentuh sendi

Dua jebakan yang paling sering terjadi:

1. **`transformOrigin` GSAP pada SVG relatif ke bounding box**, dan bbox grup
   berubah saat anaknya bergerak. Akibatnya bahu, leher, poros kipas, kaki ayam
   — semuanya berputar di titik yang bergeser: kepala terlihat lepas, baling-baling
   melayang keluar dari porosnya, kaki tertinggal di belakang badan.
2. **Tween `x`/`y` GSAP pada grup yang sudah punya `translate(...)` menimpa
   translate itu** (nilai absolut, bukan tambahan). Tiang listrik lenyap, awan
   tidak pernah pindah.

Solusi (pola null-per-sendi): tiap sendi punya proxy `{tx,ty,x,y,r,sx,sy}` dan
atribut `transform` ditulis sendiri —

```js
function J(el,tx=0,ty=0){const j={el,tx,ty,x:0,y:0,r:0,sx:1,sy:1,
  apply(){el.setAttribute('transform',
    `translate(${j.tx+j.x},${j.ty+j.y}) rotate(${j.r}) scale(${j.sx},${j.sy})`);}};
  j.apply();return j;}
tl.to(j,{r:-62,duration:.42,onUpdate:j.apply},at);     // sumbu putar = titik asal lokal
```

Aturan turunannya: grup **penempatan** (`translate`) dan grup **yang
dianimasikan** selalu dua elemen berbeda. GSAP boleh langsung menyentuh
`opacity`, `attr`, dan `x/y` pada elemen **tanpa** transform (rect/circle
dengan `x/cx`), atau `scaleX/scaleY` pada elemen tunggal (bbox-nya tetap).

## Hukum 6 — Nol caption, teks hanya diegetik

Tidak ada satu pun kalimat di layar. Teks yang ada adalah bagian
dunia: papan "AIRLOCK", tabung "O2", plat "PUSAT DATA", papan "DIJUAL". Kalimat
VO tidak ditulis ulang di layar — kalau penonton butuh membaca, gambarnya yang
belum menjelaskan. Kalimat sorotan + pill highlighter milik mode kolase, bukan
mode ini.

## Hukum 7 — Palet cerah flat; bukan kertas, bukan grain

Kertas krem + grain + noda air adalah kulit *kartun kolase* — di mode ini
terlihat vintage dan salah. Yang terbukti: langit gradien pucat
(`#BFDDE3 → #F6EFDD` atau `#EDB095 → #F8D8AD`), tanah `#D88560`/`#E6D5AC`, krem
`#FFF3DC`, navy `#345867`, teal `#237C80`, mint `#8DD3C3`, emas `#F4BC52`, koral
`#E0714F`. Flat fill, tanpa outline, tanpa tekstur, tanpa vignette. Bayangan hanya
elips kontak di tanah dan sisi gelap bangunan 0,86–0,9× warna dasar. Pilih palet
dari tema tetap berlaku (Hukum #3 SKILL.md) — yang dikunci di sini hanya
**tanpa tekstur**.

## Karakter: kepala raster + tubuh vektor

Pipeline yang terbukti (identitas boleh dari foto user, boleh anonim):

1. **Generate hanya KEPALA** (satu gambar, latar transparan). Prompt yang
   berhasil (tanpa menyebut merek apa pun):
   > ONE isolated front-facing cartoon HEAD, centered, generous margin. No body,
   > no neck below the jaw, no shoulders, no text. VERY MINIMAL flat 2D
   > educational-cartoon style: broad softly rounded head, simple small ears,
   > hair as ONE solid silhouette (no strands, no highlights), eyes ONLY TWO
   > SMALL SOLID BLACK DOTS (no sclera, iris, highlights, eyelids), two tiny
   > eyebrow strokes, nose omitted, mouth a tiny curved smile line. Flat fills,
   > ~3 colors, no gradients, no outlines, no shading. A clean silhouette for a
   > cutout animation puppet.
   Tambahkan ciri identitas (warna kulit, model rambut, kacamata, hijab polos
   satu warna) sebagai kalimat terpisah.
2. **Ekspresi & kedip dibuat lokal** — `scripts/kepala-ekspresi.py`: deteksi dua
   pupil (komponen gelap hampir persegi di tengah wajah) dan mulut (komponen
   lebar-tipis di bawahnya), lalu gambar ulang: kedip = elips kulit + garis
   lengkung; cemas = mulut cekung; kaget = lingkaran. Menghasilkan
   `<nama>-{senang,cemas,kaget}[-kedip].png` + `kepala-meta.json` (bbox, pupil,
   warna kulit). Tidak ada generate ulang untuk ekspresi.
3. **Tubuh digambar vektor** dengan hierarki Hukum 4; kepala ditempel di sendi
   leher dengan `<image>` yang dagunya (bawah bbox) di y -4 relatif sendi kepala
   -142 (= torso -146, menumpuk ke leher -178..-138). Lebar kepala ≈ 150 px pada badan selebar 130 px.
4. Semua variasi kostum (baju, celana, gaun) lewat warna & path tubuh; kepala
   yang sama dipakai ulang. Master yang disetujui dibekukan.

Tanpa akses generate: `character()` di starter punya kepala vektor sederhana
(lingkaran kulit, siluet rambut, dua titik mata, garis mulut) — cukup untuk
gaya ini.

## Varian: tokoh raster bersendi (semua part dari generator gambar)

Dipakai bila user minta tokoh lebih bervariasi daripada tubuh vektor (satu keluarga
lengkap dengan hewan peliharaan cukup ±3 lembar part). Hierarki sendi Hukum 4 tetap; yang berubah hanya isinya.

**Tidak butuh daftar shot, depth of field, atau cahaya per tubuh? Pakai "Tokoh gambar" di
[kartun-lentur.md](kartun-lentur.md):** lengan dan kakinya dilengkungkan, jadi tidak ada sambungan sendi yang
harus ditutup. Selain itu, **mulai dari `assets/starter-explainer-panggung-raster.html`** (bukan starter panggung
vektor). Mesin yang sudah teruji tertanam di sana: `puppet()` raster, wajah kode,
CAHAYA PER TUBUH (`bodyLight`/`lightBodies`), tutup siku (`RIG.cap`), batas siku (`waveO`,
`bend`), IK dua tulang, `cekProporsi()` + `?proporsi=1`, ambient sebagai fungsi murni `AMB(t)`
(tanpa tween `repeat:-1`). Contoh part lengkap di `assets/contoh-tokoh/you/` (salin ke proyek
bersama starter). Yang diganti: `KV`, `PI_`, `RIG` (titik sendi diukur di gambar), `LIGHTS`,
panggung dan timeline demo. Jangan menambahkan gradasi per potongan kembali.

- **Lembar part** di latar magenta, satu potong per sel: kepala POLOS (tanpa mata/alis/
  mulut, tanpa leher di bawah dagu), badan tanpa lengan/kepala, lengan atas (berlengan
  baju), lengan bawah, 4–5 bentuk tangan, paha, betis, sepatu tampak samping. Tokoh
  latar yang tidak menggerakkan kaki boleh satu potong badan+kaki utuh. Lembar ke-2 dst.
  memakai lembar pertama sebagai referensi gaya. Potong dengan alat ekstraksi part, cek
  0 piksel magenta di tepi.
- **Wajah tetap kode** di atas kepala polos: ekspresi = campuran parameter kontinu
  (buka mata, kelopak, squint, tinggi alis, alis dalam, lebar/lengkung/buka/bulat mulut)
  yang di-ease, alis mendahului 0,1 dtk, kedip tak beraturan tapi deterministik + kedip
  sebelum perubahan besar, mata melirik ke yang ditanggapi. Alis cemas = ujung DALAM naik.
- **Siku/lutut punya batas.** Dalam satu gestur sudut relatif siku tetap di SATU sisi
  posisi lurus (tidak pernah berayun melewati lurus — itu terbaca "patah"), maks. ±150°.
  Melambai: lengan atas ±125°, siku menekuk ke arah kepala dan lengan bawah hanya berayun
  di rentang tekuk 25–65°, tekukan di-ease masuk setelah lengan naik dan keluar sebelum turun.
  IK dua tulang memilih solusi siku keluar dari badan.
- **Tidak ada potongan yang lewat dari sendinya.** Titik sendi = pusat ujung bulat potongan;
  bagian potongan di bawah sendi maks. ½ lebarnya. Lengan atas yang menonjol 80 px
  di bawah siku terbaca sebagai tangan berlebih.
- **Tutup sendi:** cakram berwarna pangkal lengan bawah (sampel warnanya dari gambar) di
  titik siku, di belakang lengan bawah dan di atas lengan atas, jari-jari ≈ 0,46 × lebar
  pangkal lengan bawah — siku yang ditekuk tidak pernah bolong.
- **Cahaya per TUBUH, bukan per potongan.** Gradasi terang→bayangan yang dipasang di tiap
  potongan membuat sambungan belang, seperti tangan palsu. Satu gradasi + satu rim per
  tokoh, digambar di atas siluet seluruh tokoh: mask alpha berisi `<use href="#tokoh">`,
  rect bergradasi (userSpaceOnUse, arah ke lampu/matahari dari pusat tokoh) di-mask
  olehnya; rim = mask `<use>` putih dikurangi `<use>` hitam yang digeser menjauhi cahaya.
  Cahaya layar/lampu kedua = gradasi kedua di mask yang sama. Bayangan kontak tetap di tanah.
- **Latar diterangi cahaya yang SAMA dengan tokoh.** Tanpa ini tokoh terlihat
  "ditempel" di atas latar yang datar. Dua lapis:
  1. `stageLight(p, L, before)`: satu lapisan cahaya panggung di atas dinding/langit/bukit/tanah,
     di bawah benda. Lampu (malam) = kolam radial hangat di sekitar lampu yang meredup menjadi
     bayangan menjauhinya; matahari (siang) = gradasi arah, terang di sisi matahari.
  2. `lightObj(<g benda>, L)`: satu gradasi + rim per BENDA (rumah, pohon, papan, kulkas, rak,
     tirai, meja, tumpukan uang, mobil…), teknik yang sama dengan tokoh. Pusatnya dihitung tiap
     frame dari bbox + transform, jadi benda yang bergerak/bernapas ikut. **Bentuk-bentuk satu
     benda dikelompokkan dulu dalam satu `<g>`** (lampu/rak/kulkas yang digambar sebagai rect lepas
     tidak bisa diterangi sebagai satu benda). Sumber cahaya sendiri (lampu, matahari, layar
     menyala) TIDAK diberi `lightObj`.
  - **Arah cahaya = sumber yang terlihat di panggung.** Matahari di kanan atas sementara tokoh
    terang di kiri = salah; pindahkan mataharinya atau balik `LIGHTS[...].vx`. Uji: potret dan
    lihat sisi terang tokoh, pohon, rumah, dan tanah menghadap ke sumber yang sama.
  Biaya: 25 benda + 7 tokoh ≈ 16 ms/frame termasuk paint, tetap 60 fps.
- **Cahaya LEMBUT di dalam siluet, tepi tetap tegas.** Rim dan bayangan
  dalam dibuat dari siluet putih TAJAM dikurangi salinan hitam yang DIBLUR (`feGaussianBlur` pada
  `SourceAlpha`) dan digeser: menjauhi cahaya → kilau tepi di sisi terang; mendekati cahaya → bayangan dalam
  di sisi seberang. Angka yang dipakai (`SOFT`, × tinggi tokoh): rimOff .016, rimBlur .01, shOff .03,
  shBlur .018, shK .6, gradK .85. **Blur besar (rimBlur .028 / shBlur .05) terasa seperti efek mimpi.**
  - **Benda latar TANPA bayangan dalam** (`lightObj(..., {inner:false})`, default): di rumah, bayangan dalam
    jatuh sebagai pita gelap kabur di kaki dinding dan rumahnya terlihat aneh. Benda cukup gradasi + kilau tepi
    lembut; bayangan dalam hanya untuk tokoh.
  - Performa: blur mahal sebanding luasnya. Benda > `SOFT.maxObj` (900 px, mis. meja selebar panggung) tanpa
    blur; lapisan cahaya benda/tokoh di luar bidang kamera disembunyikan (`inView`); atribut hanya ditulis
    bila berubah. Hasil: dapur dan jalan selebar 5.400 px tetap ±16,7 ms/frame (60 fps); tanpa culling 33–62 ms.

## Hukum 8 — Proporsi tubuh dicek dengan angka, bukan dipaksa pas

Kegagalan yang umum: satu tokoh berkaki kepanjangan diperbaiki dengan memampatkan semua
tokoh; akibatnya kaki tokoh lain jadi pendek, lengan kepanjangan (jari sampai lutut), pinggul
kotak, sepatu kebesaran. Ukuran dipaksa pas, proporsi diabaikan. Aturannya:

1. **Ubah hanya tokoh yang bermasalah**; tokoh lain dibandingkan dengan angka di bawah, bukan
   ikut disesuaikan.
2. **Memendekkan = memampatkan pita tengah** potongan raster (ujung: manset, keliman, tangan,
   sepatu tetap utuh), lalu skala SERAGAM — `scripts/pampat-pita.py`: `profil` (lebar per baris →
   pergelangan/keliman/sendi), `pampat --pita A B --k K --titik …` (posisi baru anchor/*End/
   pergelangan untuk RIG), `potong --y Y --bulat` (buang tonjolan di bawah sendi), `tutup x y`
   (warna + lebar untuk `RIG.cap`). Jangan skala-y saja seluruh potongan: tangan dan
   keliman ikut gepeng, kaki jadi pendek-gemuk. Lebar paha atas = lebar pinggul (tepi luar
   rata) supaya sudut celana tidak menonjol kotak; potong garis tepi bawah potongan badan
   bila celana harus menyambung ke paha.
3. **Rentang yang dipakai (gaya flat kartun ini, tokoh berdiri istirahat):**

| Ukuran | Dewasa | Anak |
|---|---|---|
| kaki (selangkangan→telapak) ÷ tinggi | 0,33–0,42 | 0,28–0,40 |
| (pergelangan − selangkangan) ÷ tinggi, lengan menggantung | −0,04…+0,06 (ujung jari ± pertengahan paha) | — |
| lengan atas ÷ lengan bawah (sampai pergelangan) | 0,85–1,25 | 0,85–1,25 |
| panjang sepatu ÷ lebar kepala | 0,38–0,52 | 0,38–0,52 |

4. **Cek wajib sebelum menyerahkan**: halaman memuat `cekProporsi()` yang menghitung rasio di
   atas dari angka rig (posisi istirahat: tinggi kepala, badan, sendi bahu/siku/pergelangan,
   selangkangan, sepatu) untuk setiap tokoh dan menandai yang di luar rentang; `?proporsi=1`
   menampilkan tabelnya di layar, `console.table` di konsol. Semua tokoh harus "ok". Selain
   angka, potret tiap tokoh berdiri + tiap gestur pada resolusi penuh (krop dari
   `getBoundingClientRect()` grup tokoh) dan lihat: siku/lutut, ujung potongan, sambungan
   cahaya, tangan sampai mana, kaki menapak.

## Varian: grammar shot + depth of field + ritme

Pakai varian ini untuk explainer bertokoh yang *menjelaskan* (bukan sekadar cerita), atau saat user minta tidak semua
shot menampilkan tokoh, minta close-up, atau minta blur kamera. Mesinnya sudah ada di
`starter-explainer-panggung-raster.html` (`shot()`, `layerize()`, `kartu()`). Varian ini **melonggarkan** tiga hukum:
cut boleh terjadi di dalam satu panggung (Hukum 1–2), satu kartu angka boleh muncul (Hukum 6), dan vignette boleh dipakai
di shot dekat (Hukum 7). Zoom tetap ≥1,08 dan panggung tetap hidup.

**Grammar shot.** Ukuran shot berganti-ganti: wide, medium, MCU, CU, ECU, insert. **Minimal ⅓ shot tanpa wajah tokoh**:
- insert benda (cangkir beruap, layar laptop, kotak surat, tumpukan uang);
- tangan saja yang masuk dari tepi frame (menunjuk, menaruh, memegang);
- kartu angka (`kartu()`).

Kartu angka = **satu** label pendek + **satu** angka besar yang menghitung naik + baris sumber opsional. Kartu tidak pernah
berisi kalimat VO, dan ditaruh di atas panggung yang diblur + digelapkan. **Wujud kartu harus milik channel sendiri.**
Dari video acuan mana pun, ambil metodenya (satu label + satu angka di atas latar blur), bukan bentuk, warna, atau
hurufnya. Bawaan starter = **label harga** (cocok untuk topik uang): kertas krem tergantung
di tali dari tepi atas, jatuh lalu berayun dan diam; label kapital berjarak di atas garis perforasi titik-titik; angka
berwarna aksen channel. Channel lain sebaiknya memakai benda lain yang punya cerita (tiket, catatan tempel, struk) dengan
aturan yang sama.

**Depth of field.** Tiap panggung punya 4 lapis: `far` (langit, dinding, tanah, pohon jauh), `yard` (benda tengah),
`front` (tokoh), dan `near` (benda di antara kamera dan subjek). Tiap lapis adalah `<svg>` sendiri, dan `layerize()`
dipanggil setelah panggung dibangun (lapisan cahaya ikut bendanya). Blur memakai filter CSS per lapis per shot, formatnya
`[blur px, brightness, saturate]`. Angka yang teruji:

| Shot | far | yard | front | near | vignette |
|---|---|---|---|---|---|
| wide | 0–2 | – | – (atau 6 bila tokoh di latar depan) | – | .06–.1 |
| medium | 2,5 / .95 / .95 | – | – | 5 / .95 | .1 |
| MCU | 7 / .82 / .86 | 4 / .9 | – | 8 / .9 | .2–.25 |
| CU / insert | 10–12 / .7–.75 / .8–.85 | 7–9 / .75–.85 | 0–7 | 6–9 | .25–.35 |
| ECU | 14 / .6 / .72–.75 | 10 / .72 | – | 10 / .8 | .4–.55 |
| kartu | semua lapis 14 / .5 / .7 | | | | .3 |

Lapis yang diblur ≥6 px melewatkan pass cahaya lembutnya (`dofBlur`), dan pratinjau tetap 60 fps.

**Overscan lapis yang diblur.** Blur CSS pada `<svg>` seukuran frame membuat tepinya memudar ke transparan, sehingga
keempat sisi video tampak berkabut. Keempat
lapis depth dibuat 64 px lebih besar di tiap sisi (`width="2048" height="1208" viewBox="-64 -64 2048 1208"`, posisi
`left/top:-64px`); `#stage` memotongnya. Koordinat dunia tidak berubah.

**Ritme: jangan memotong tiap 1,5 dtk.** Belasan cut dalam 22 dtk, dengan blur yang ikut berganti di tiap
potongan, membuat penonton pusing. Aturannya:
- **Satu framing ditahan untuk satu kalimat utuh.** Di hook ±2–4 dtk per framing; di isi 4–10 dtk, bahkan 13–16 dtk.
  Selama ditahan, *isi frame* yang berubah: tokoh baru masuk, balon pikiran muncul, tumpukan bertambah, meteran naik.
- **Di dalam satu tempat, framing berganti lewat GERAK kamera, bukan cut.** Contohnya push dari meja ke cangkir lalu
  "masuk" ke molekul, push dari wide ke wajah, pan mengikuti gestur, tarik mundur untuk *reveal*, atau mengikuti benda
  yang terbang. Gerak berlangsung 0,5–0,9 dtk dengan ease sine, dan fokus ikut bergeser bersamanya (*rack focus*:
  DoF di-ramp, tidak melompat).
- **Cut hanya di batas kalimat, dan hanya bila subjek atau tempatnya juga berganti.**
- **Latar yang tetap** menenangkan mata. Info baru masuk sebagai panel atau gambar-dalam-gambar yang meluncur di atas
  latar yang sama, atau layar terbelah. Transisi antar bagian memakai ayunan kamera dengan blur gerak atau kilatan putih
  ±0,5 dtk.
- **Kartu muncul tanpa cut.** Framing-nya sama dengan shot sebelumnya, blur di-ramp masuk dalam ±0,35 dtk, kartu keluar
  dengan memudar ±0,3 dtk sambil fokus kembali (lalu push ke insert berikutnya).
- **Efek transisi hanya di sebagian perpindahan**, kira-kira sepertiganya (mis. 3 dari 8).
  - `tr:'whip'`: ayunan kamera 0,35–0,45 dtk antara dua framing di panggung yang sama, dengan blur gerak horizontal
    sebanding kecepatan kamera (maksimal 42 px). Dipakai saat pindah tempat di sepanjang satu panggung, misalnya dari
    tumpukan uang ke kotak surat berikutnya di jalan yang sama.
  - `wipe(at)`: panel miring dengan pita emas menutup layar ±0,3 dtk, cut terjadi di bawahnya, lalu panel keluar ke arah
    yang sama ±0,28 dtk. Dipakai untuk masuk/keluar ident dan pergantian bagian.
  - Sisanya tetap cut biasa, terutama reaksi (wajah panik) dan punchline: cut keras justru lucu di situ.
  - Tiap transisi diberi whoosh pelan (gain ±0,13–0,17) di mix.

API (`shot(nama, panggung, t0, t1, a, b, dof, vig, face, {mv, dofT, tr})`): `a`/`b` = `[x,y,z]`. Kamera ditahan di `a`,
bergerak ke `b` selama `mv = [mulai, selesai]` (bawaan: push pelan sepanjang shot), lalu ditahan di `b`. `dof`/`vig`
boleh berupa pasangan `[A,B]` yang di-ramp selama `dofT` (bawaan = `mv`). Target: **≤1 cut per 2,5 dtk di hook dan ≤1 per
4 dtk di isi**. Hitung cut di daftar shot sebelum render (acuan: 8 cut dalam 22 dtk).

**Detail yang mudah terlewat:**
- Uap = 3 garis putih bergelombang dengan ujung membulat (opacity ≤.9), naik dari bibir cangkir. Bulatan-bulatan
  terbaca sebagai gelembung sabun.
- Elemen yang naik (uap, asap) butuh ruang di atas subjek dalam framing insert: arahkan kamera sedikit ke atas.
- Fade-in elemen harus selesai sebelum shot yang memamerkannya dimulai.
- Tokoh utama yang ikut jadi subjek di frame penutup jangan diblur (blur hanya `far`).
- Tidak ada potongan tubuh tokoh lain di tepi frame. Geser framing sampai tokoh itu keluar penuh atau masuk penuh.

## Panggung yang terbukti untuk cerita "proses & dampak"

Halaman rumah (tokoh + ponsel, balon respons, sinyal terbang) · eksterior mesin
besar (push-in → dinding terangkat → isi menyala → tilt ke atap) · pabrik tepi
sungai (dua arah aliran + panah lingkaran) · menara & langit (panggung tinggi:
tilt mengikuti uap ke awan, hujan, angin) · sumur & penampang tanah (permukaan
di y≈520, lapisan menumpuk, akuifer, pipa penyedot berlabel) · tanah kering &
kemarau (matahari naik, retakan, tanaman layu, tokoh mengipas) · peta petak sawah
(grid terisi air berurutan, pita hujan bergeser) · kembali ke panggung
sebelumnya dengan kamera lebih dekat sebagai penutup.

Skala tinggi karakter ≈ 520 px pada skala 1 (kepala 186 + badan). Panggung
dengan bawah tanah: tinggi tokoh 0,85 dan lapisan ≤ 440 px supaya kepala dan
akuifer muat satu frame pada zoom 1,08.

## Verifikasi

Potret 20–24 detik kunci (`scripts/snap.mjs`) → lembar kontak 4 kolom, lalu
nilai dengan mata: **ada frame yang wide?** kepala/menara terpotong? tokoh
"lepas" di sendi? benda yang seharusnya muncul tidak ada (tanda tween menimpa
translate)? Untuk sekuens kontinu, render GIF 8 fps satu panggung penuh —
bukan montase — untuk membuktikan tidak ada patahan. Selain itu cek mekanis:
`grep` tidak ada `transformOrigin:'0px 0px'` / `rotation:` pada sendi, dan tidak
ada `tl.to(<grup ber-translate>,{x|y})`.
