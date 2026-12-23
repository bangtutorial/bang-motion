# Versi After Effects — mengekspor animasi bang-motion ke .aep

Dibaca bila user meminta "versi After Effects", "convert ke AE", "biar bisa diedit di AE / Premiere",
atau "jsx-nya". Angka acuannya dari konversi explainer ±80 dtk (6 view, ~1.000 elemen
SVG, teks per kata, VO) dengan timing, latar, dan teks yang benar. Patuhi jebakan di bawah.

Untuk adaptasi yang diminta melampaui tampilan HTML, baca
[ae-native-adaptation.md](ae-native-adaptation.md). Bake di bawah menjaga timing
dan geometri acuan; bukan kewajiban menyalin semua bentuk mentah ke hasil akhir.

## Prinsip untuk replikasi: bukan konversi tween, tapi *bake*

Animasi bang-motion bukan sekadar tween SVG. Sebagian besar geometri dihitung ulang tiap frame oleh
kode (`render(t)`: partikel, ombak, kolom letusan, counter angka, kamera bernapas), GSAP hanya
mengurus kamera, teks, dan transisi. Karena itu satu-satunya jalur yang setia adalah **membakar**:
memutar halaman frame per frame di browser sungguhan lewat `window.OPENER.seek(t)`, merekam
keadaan tiap elemen tiap 1/30 detik, lalu script AE membangun layer dan keyframe dari rekaman itu.
Timing dijamin identik dengan versi web karena diambil dari timeline yang sama; audio tinggal
ditaruh di detik 0.

Konsekuensinya: hasil AE bisa diedit (layer, warna, font, kamera sebagai null) tetapi geraknya
berupa keyframe rapat, bukan expression. Itu wajar untuk explainer; katakan ke user di awal.

## Alur (tiga langkah, semua ada di `scripts/ae/`)

```bash
# 1. rekam (headless, butuh puppeteer; otomatis membuka ?clean=1)
node scripts/ae/record.mjs proyek/index.html            # -> proyek/ae/out/static.json + frames_*.json
# 2. konversi rekaman -> data untuk AE
node scripts/ae/convert.js proyek/ae/out --audio vo.wav  # -> proyek/ae/ae_data.jsx  (tambah --arial bila font web belum terpasang)
# 3. salin scripts/ae/ae_build.jsx + audio ke proyek/ae/, lalu di AE: File > Scripts > Run Script File
```

Tanpa puppeteer: `node scripts/ae/server.js proyek --port 8765`, buka
`http://localhost:8765/index.html?clean=1`, di console browser:
`const s=await (await fetch('/sampler.js')).text(); (0,eval)(s); KSAMPLE({fps:30})`, pantau
`window.KSTATUS`. **Tab yang tersembunyi men-throttle `setTimeout` sampai 1x/menit**; perekam
memakai `fetch` tanpa yield timer supaya tetap ~150 frame/dtk walau tab tidak terlihat.

Prasyarat halaman (starter bang-motion sudah memenuhi): `window.OPENER = { W, H, DURATION, ready,
seek(t) }`, panggung `#stage`, view `.view` (+ `.off` saat tersembunyi), teks HTML di `#ui`,
audio `#vo`. Bagian WebGL/canvas (starter opener Three.js) **tidak** bisa dibakar — hanya SVG dan
teks HTML.

## Pemetaan yang terbukti

| Web | After Effects | Catatan |
|---|---|---|
| `.view` | Legacy konverter SVG: precomp per view. Untuk struktur satu timeline yang diminta, pindahkan layer ke comp utama dan offset keyframe ke waktu global | batasi in/out; lihat `ae-native-adaptation.md` untuk pola kartun yang berhasil |
| `<g>` (termasuk grup kamera) | null layer, position/scale/rotation dari atribut `transform` | hierarki SVG dipertahankan |
| leaf statis bersaudara | satu shape layer dengan grup per elemen | 260 bintang = 1 layer |
| leaf animasi | shape layer sendiri: Ellipse/Rect/Path + Fill/Stroke, keyframe per perubahan | path morph = keyframe Shape per frame |
| rect + gradient linear searah sumbu (langit, laut) | **solid seukuran comp + Gradient Ramp + mask rect** per pasangan stop, semuanya keyframe koordinat comp per frame | pemakaian kanonik AE: mulus, satu raster per pita; strip vektor 16 px terlihat bergaris, Ramp pada shape layer raksasa tidak muncul |
| gradient radial warna → transparan (glow) | solid 3x comp + mask ellipse 0,7 r ber-feather 0,7 r | tanpa blur: Gaussian Blur ratusan px sangat lambat dan terpotong tepi buffer (cakram terpotong rata) |
| `fill="url(#gradient)"` pada path/lingkaran | shape layer di **ruang comp** (path dibakar lewat CTM) + efek **Gradient Ramp** (`ADBE Ramp`), 2 warna | efek di layer yang di-parent tidak mengikuti zoom kamera |
| opacity `<g>` | dikalikan ke tiap leaf | null AE tidak meneruskan opacity |
| `clip-path` | mask pada tiap leaf di bawahnya | geometri clip di ruang user elemen pemakainya |
| `stroke-dashoffset` draw-on | Trim Paths End | dash statis (`10 10`) jadi Dashes |
| `vector-effect: non-scaling-stroke` | stroke width dibagi skala kamera per frame | |
| `<text>` SVG | text layer, parent ke null grupnya; `text-anchor` = justification | |
| teks HTML per kata (`.wd`) | text layer per kata di comp utama | **X dihitung ulang di AE dari lebar teks terpasang**; Y & delta animasi dari rekaman |
| counter angka (`textContent` berubah) | keyframe Source Text (hold) | |
| `div` overlay (flash) | solid warna `background-color` | border, box-shadow, gradient CSS **tidak** dibawa |
| motion blur SVG per kata, text-shadow | dilewati | Gaussian Blur hanya untuk blur view/kontainer |
| VO | diimpor ke comp utama di 0 s | sinkron langsung teruji |

## Jebakan yang sudah memakan korban (urut dari yang paling mahal)

1. **`layer.parent = x` mengompensasi transform anak** supaya posisi layar tidak berubah, seperti
   drag di UI. Kamera yang di detik 0 sudah punya offset membuat semua anaknya bergeser, sedangkan
   layer yang dibakar di ruang comp tidak → lingkaran globe tidak rata, rumah pantai nyasar, radar
   tergeser. Selalu `setParentWithJump(x)`.
2. **`compact()` keyframe membuang keyframe penahan.** Menghapus keyframe bernilai sama di ujung
   deretan membuat AE menginterpolasi linear dari 0 di detik 0 ke 20 di detik 68 → semua teks
   tampil samar 11 % sepanjang video. Buang hanya keyframe di *tengah* deretan nilai sama; setiap
   perubahan harus didahului keyframe nilai lama satu frame sebelumnya.
3. **Koordinat raksasa tidak dirender.** Rect langit 140.000 px dan bintang di 34.000 px membuat
   langit hitam dan laut abu-abu, padahal datanya benar. Geometri ruang comp dijepit ke sedikit di
   luar frame; grup berkoordinat >15.000 diskalakan 1/10 (null scale 10 %, geometri anak /10, vektor
   tidak kehilangan ketajaman).
4. **ExtendScript membaca file data sebagai Latin-1.** `−`, `·`, `×`, `⅔`, `…` jadi `â€¦`.
   Escape semua non-ASCII sebagai `\uXXXX`, termasuk di komentar script.
5. **Nilai persen di luar 0..100 menghentikan script** (`-0.04` hasil pembulatan perkalian opacity).
   Jepit sebelum `setValuesAtTimes`.
6. **Font web tidak terpasang di mesin AE** → substitusi Arial dan posisi kata dari HTML jadi
   bertumpuk/renggang. Jangan pakai posisi kata dari HTML: ukur `sourceRectAtTime` di AE dan susun
   ulang per kontainer (celah 0,26 em, center/kiri sesuai `text-align`). Beri tahu user font mana
   yang harus dipasang (Google Fonts) atau pakai `--arial` sementara.
7. **Efek pada shape layer yang di-parent tidak mengikuti zoom kamera** (buffer efek seukuran comp
   di ruang layer). Karena itu gradient dibakar di ruang comp tanpa parent.
8. **Gradient stop di shape layer tidak bisa diset lewat script** — sebab dipakai efek Gradient Ramp.
9. **Satu evalFile 8 MB + 160 ribu keyframe** butuh beberapa menit; AE tampak beku. Katakan di awal.
   Keyframe hanya disimpan saat view-nya terlihat (memangkas ±60 %).
10. **ES3 di ExtendScript**: tidak ada `let/const`, arrow, `forEach/map`, `JSON`. Data dibaca lewat
    `$.evalFile` sebagai literal JS.
11. **Nama internal efek** yang terbukti: `ADBE Ramp` (param 0001 Start, 0002 Start Color, 0003 End,
    0004 End Color, 0005 Shape 1/2), `ADBE Gaussian Blur 2` (0001 Blurriness ≈ px × 2,5).
12. **Referensi objek AE bisa invalid setelah `addProperty` lain di grup yang sama** — ambil ulang
    lewat nama/index (sama seperti jebakan builder MOGRT).
13. **Shape/text layer yang di-parent ke null berskala terpotong seukuran comp** karena
    di-rasterisasi sebelum transform induk: langit tinggal kotak kecil, adegan zoom-out kosong.
    Nyalakan `collapseTransformation = true` (Continuously Rasterize) pada semua shape/text layer
    yang di-parent.
14. **Gradient Ramp tidak punya transparansi.** Gradient radial warna→transparan (glow) menjadi
    cakram pekat sebesar radiusnya. Untuk stop terakhir alpha ≈ 0: cakram 0,75 r fill warna stop
    pertama + Gaussian Blur 0,6 r.
15. **Gradient Ramp pada layer raksasa (langit, laut) tidak muncul sama sekali** walau data benar dan
    sudah dijepit. Rect + gradient searah sumbu selalu jadi strip vektor (lihat tabel), bukan efek.

16. **Grup yang diskalakan lewat GROUP_DIV**: geometri anak dibagi D, jadi null-nya harus **x D**
    (1000 %), bukan 1/D. Terbalik sekali = langit dan laut mengecil 100x ke pojok kiri atas, dan
    pulau di ending tampak aneh karena laut tidak lagi menutup bagian yang tenggelam.

## Polish AE-native bawaan `ae_build.jsx` (prinsip: HTML = storyboard, AE = versi sempurna)

Timing dan komposisi selalu dari rekaman; yang ditingkatkan hanya bentuk dan efek. Semua opsi ada
di blok POLISH di atas script, dibungkus `try` supaya nama efek yang meleset tidak menghentikan build.

| Opsi | Efek | Konfigurasi |
|---|---|---|
| gumpalan (asap, percikan, buih) | lingkaran/ellipse di bawah `SMOKE_PARENTS` = 5 ellipse bervariasi per layer + Merge Paths + rotasi `wiggle(0.4,12)`; **murni vektor, tanpa efek raster** | ukuran & posisi dari rekaman (grup: position + scale). Turbulent Displace di 80 kepulan pernah membuat preview tak bisa diputar |
| awan jamur & inti bergolak | ellipse besar di bawah `BILLOW_ELLIPSE_PARENTS` (column) + Turbulent Displace (amount 0,3 r, 20–80) | hanya beberapa layer besar |
| batang kolom / dapur magma bergolak | path gradient di bawah `BILLOW_PARENTS` (column, magma) + Turbulent Displace 60/160, evolusi `time*40` | |
| petir & saluran magma bercahaya | stroke path di bawah `GLOW_STROKE_PARENTS` (column, bolt, petir, magma) + Glow (`ADBE Glo2`, alpha, radius 30) | |
| kamera 3D | null kamera rekaman (grup akar bernama *cam* yang bergerak) diganti kamera AE: zoom F=W, posisi `[(W/2-t)/s, (H/2-t)/s, -F/s]` sehingga bidang z=0 identik dengan versi web; grup di `DEPTH` diberi z → paralaks nyata | `DEPTH = { side: { stars: 2500, stratus: 1200, clouds: 700 } }`; **jangan** beri z pada apa pun yang menyentuh cakrawala (daratan jauh, laut, langit), karena akan lepas dari garis horizon |
| motion blur | `motionBlur` di semua layer view + comp; aktifkan juga di Render Settings | `MOTION_BLUR` |

Yang dibakar di ruang comp (gshape: pulau, batang kolom, glow) tetap 2D dan sudah benar di bidang
z=0. Preview: pakai resolusi Half saat memeriksa.

Masukan dari uji nyata yang belum diselesaikan: awan jamur yang dibangun dari ellipse (umbrella +
core) dengan Turbulent Displace ujungnya jadi aneh dan alasnya tidak menempel ke gunung, karena
ellipse memang bukan bentuk yang "tumbuh dari kawah". Arah perbaikan: bangun awan jamur sebagai satu
path yang diturunkan dari geometri batang (lebar atas batang → pangkal jamur), bukan dari ellipse;
Turbulent Displace hanya di tepi luar dengan amount kecil.

## Mode DOM / kolase: explainer katalog-kartun-jurnalisme-sketsa (`dom-sampler.js` → `dom-convert.js` → `dom_build.jsx`)

Pipeline di atas hanya paham SVG di `.view` + teks di `#ui`. Explainer mode kolase (starter
`starter-explainer-*`) seluruhnya elemen DOM di rig `#world`: cutout `<img>`, dokumen/label HTML,
teks per kata, svg anotasi, `mix-blend-mode`, `drop-shadow`, `clip-path`. Untuk itu ada jalur kedua
(angka acuan: explainer ±50 dtk, 9:16, 142 layer, 36 ribu keyframe, konversi < 1 menit):

```bash
node scripts/ae/server.js proyek --port 8770        # buka http://localhost:8770/index.html?clean=1
# di console: const s=await (await fetch('/dom-sampler.js')).text(); (0,eval)(s); KSAMPLE({fps:30})
node scripts/ae/dom-convert.js proyek/ae/out --audio vo.wav   # (--arial bila font web tak terpasang)
# salin scripts/ae/dom_build.jsx + vo.wav ke proyek/ae/, jalankan di AE
```

Yang direkam bukan atribut SVG, melainkan **matriks CSS tiap simpul** (offset layout + transform-origin +
transform, termasuk `matrix3d` dari GSAP), opacity, blur (`filter:url(#mb)` → stdDeviation feGaussianBlur,
atau `blur(px)`), `clip-path: inset()`, dan isi teks. Konverter mengalikan rantai simpul → matriks
dunia per leaf, lalu didekomposisi jadi position/rotation/scale.

| Web | After Effects |
|---|---|
| `#world` (+ `.safe` scale .78) | kamera 3D identik di bidang z=0 (`USE_3D_CAMERA`), semua layer 3D di z=0; atau null 2D "world" + parent |
| `<img>` cutout | footage (path relatif proyek), skala natural dilipat ke matriks; `.mul` → blending Multiply; `drop-shadow` induk → efek Drop Shadow (2 lapis); `grayscale()` → Tint; border `.card` → rect putih terpisah |
| kotak HTML (bg / border / box-shadow): `.doc`, `.stamp`, `.stampblk`, `.pnote`, `.note`, `.name b`, `.hl i` | shape layer Rect (fill, stroke = border, roundness) + Drop Shadow |
| teks satu baris (kata `.w`, label, ghost, hand) | point text, anchor (0,0) di baseline: pos = kotak konten + (lh − (asc+desc))/2 + asc; selalu rata kiri karena posisi = tepi kiri span |
| teks multi-baris (`pre`, `.pnote`, `white-space:pre*`) | box text seukuran kotak konten, leading = line-height |
| `textContent` berubah (sandi acak, angka) | keyframe Source Text hold |
| svg anotasi (path/circle/line, dash) | shape layer: transform layer = matriks `<svg>`, transform atribut elemen (jarum jam) = transform grup; `clip-path` draw-on → mask rect keyframe |
| `.paper` grid | shape layer: rect putih + 2 rect 1 px dengan Repeater (vektor, ringan) |
| `.fade` radial putih | solid putih + mask ellipse inverted ber-feather |
| `text-transform: uppercase`, `letter-spacing` | teks di-uppercase saat rekam; tracking = ls/fs × 1000 |

Jebakan yang ditemui: (1) `<svg>` tidak punya `offsetLeft/offsetWidth` → pakai `left/top` computed dan
`clientWidth`; (2) elemen inline-block bertransform (span kata, `.hl`) punya offsetParent berbeda dari
parentElement → posisi lokal = selisih offset terhadap offsetParent yang sama; (3) skala kamera harus
4 desimal — 2 desimal meleset 40 px di area 8.000 px; (4) keyframe 2D diisi dulu, baru `threeDLayer=true`;
(5) jangan pakai justification center pada point text per kata. (6) **Keyframe Source Text sangat lambat ditulis script (~0,5 dtk per keyframe)**: sandi acak 979
keyframe membuat AE beku 9 menit dan tidak selesai. Teks yang berganti > 40 kali diubah jadi expression
(`seedRandom` per 0,1 dtk, karakter dikunci ke huruf final setelah `lock[i]`) - nol keyframe, hasil setara. (7) **Mask selalu dalam ruang layer**: layer teks berpusat di baseline dan footage berskala
natural, jadi kotak clip harus dipetakan lewat inverse matriks tambahan layer (`post`); lupa ini = teks di blok
tanggal tinggal titik-titik (hanya sepotong bawah huruf yang lolos mask). (8) **Urutan Contents shape layer**: grup yang di-`addProperty` lebih dulu berada di ATAS
(dirender di atas grup berikutnya) - kertas putih grid harus dibuat terakhir, kalau tidak garisnya tertutup.
Efek Grid (`ADBE Grid`) sengaja tidak dipakai: butuh solid seukuran dunia (14.000 x 12.500 px raster per frame),
Repeater vektor jauh lebih ringan dengan tampilan sama. Font: pasang Archivo, Caveat, Inter,
IBM Plex Mono (nama PostScript di `FONT_MAP` dom-convert.js) atau `--arial`.

## Aturan keras sebelum menyerahkan script AE (tanpa ini AE bisa beku ±10 menit)

1. **Tidak ada layer dengan > 40 keyframe Source Text.** Keyframe teks ditulis script ~0,5 dtk per
   keyframe, dan AE tidak merespons selama itu. Teks yang berganti cepat (sandi acak, counter per
   frame, ticker) WAJIB jadi expression; `dom-convert.js` sudah melakukannya otomatis (`scramble`),
   `convert.js` (mode SVG) belum — cek angka "text keys" sebelum menyerahkan.
2. **Baca ringkasan konverter**: jumlah layer, keyframe, dan keyframe terbanyak per layer. Batas aman
   yang terbukti: ±150 layer, ±40 ribu keyframe transform → build 1–2 menit. Di atas 150 ribu
   keyframe, katakan ke user bahwa build memakan beberapa menit dan AE tampak beku.
3. **Sebutkan font yang harus dipasang** (nama keluarga + gaya) di pesan penyerahan, SEBELUM user
   menjalankan script — kalau font belum ada, AE diam-diam memakai font pengganti dan hasilnya
   "font basic". Konverter mencetak daftar font PostScript yang dipakai.
4. Kalau user melaporkan macet, minta **daftar file yang sempat masuk ke Project panel**: urutan impor
   = urutan layer, jadi layer setelah file terakhir itulah yang bermasalah.

## Font: pasang dulu, baru build

Nama PostScript dari `FONT_MAP` harus ada di mesin AE. Untuk gaya katalog putih: **Archivo**
(Black + Black Italic), **Caveat** (SemiBold), **Inter** (Medium, SemiBold), **IBM Plex Mono**
(Medium) — semua gratis di fonts.google.com. Unduh ZIP keluarga, pasang berkas di folder `static/`
(bukan hanya variable font: nama instance variable kadang tidak dikenali AE), tutup dan buka lagi AE.
Project yang sudah dibangun dengan font pengganti biasanya pulih sendiri saat font tersedia
(AE menyimpan nama font yang diminta); bila tidak, jalankan ulang script — cuma 1–2 menit.
**Cek nama PostScript dari tabel `name` TTF (nameID 6), jangan ditebak**: Inter dari Google Fonts
sekarang tiga ukuran optik (`Inter18pt-SemiBold`, `Inter28pt-SemiBold`), Archivo variable terbaca sebagai
`Archivo-SemiBold` saja - pasang `static/`. Pemasangan per-user tanpa admin: salin ke
`%LOCALAPPDATA%MicrosoftWindowsFonts`, daftarkan di `HKCUSoftwareMicrosoftWindows NTCurrentVersionFonts`
(`"Nama Lengkap (TrueType)" = path`), lalu `AddFontResourceW` + `WM_FONTCHANGE`; AE tetap perlu dibuka ulang.
Tanpa akses instal font: konversi ulang dengan `--arial` (Arial Black / Arial Bold) supaya minimal
ukurannya benar.

## Kalau user minta versi AE sejak awal

Bila tidak diminta langsung AE-native, gunakan versi web sebagai animatic yang
dapat diperiksa, lalu bake/adaptasi bagian yang sesuai. Alasannya adalah umpan balik: di browser
agen bisa memverifikasi sendiri tiap detik kunci (`snap.mjs`, `?debug=1`) dan menyinkronkan VO
tanpa bantuan user; di AE setiap iterasi butuh user menjalankan script dan mengirim screenshot.
Semua hukum anti-PPT di skill ini juga diuji lewat browser. Jadi: HTML = tempat desain dan timing
diputuskan, AE = format serah-terima. Katakan ini ke user di awal, dan ikuti aturan portabilitas
di bawah sejak baris pertama supaya bake-nya bersih.

## Mode AE-native: mendesain untuk kemampuan AE, bukan meniru batas HTML

Hasil bake meniru bentuk HTML apa adanya: asap = lingkaran, ombak = path, glow = lingkaran
gradient. AE bisa jauh lebih halus **dengan tetap vektor**, dan itu boleh dilakukan sebagai
*lapisan pemolesan* setelah bake, per elemen, lewat script juga:

| Elemen HTML | Versi AE-native (vektor, scriptable) |
|---|---|
| partikel asap lingkaran | satu shape layer per kepulan: 3–5 ellipse digabung Merge Paths + **Turbulent Displace** / Roughen Edges kecil, path `wiggle()` pelan → gumpalan yang bernapas |
| kolom abu path | path yang sama + Turbulent Displace amplitudo besar + Fractal Noise sebagai matte alpha → tekstur awan |
| glow lingkaran gradient | shape solid + efek **Glow** / Gaussian Blur besar, blend Add/Screen |
| ombak path | path + Wave Warp / wiggle pada vertex tertentu, buih = partikel CC Particle World |
| bintang | ellipse + Glow + expression `opacity = 60 + 40*noise(time*2 + index)` |
| gerak kamera keyframe rapat | boleh dibiarkan; untuk editor, tawarkan mengganti dengan 3–6 keyframe ease |
| teks per kata | tetap; tambah Motion Blur layer atau Directional Blur saat masuk |

Cara kerjanya: bake dulu (timing dan komposisi terkunci), lalu `ae_polish.jsx` (dibuat per proyek)
memodifikasi layer bernama: ganti geometri, tambah efek, tambah expression. Dengan begitu timing
tetap identik dengan VO, dan yang berubah hanya kualitas bentuk. Batas yang harus dijaga: hasilnya
tidak bisa diverifikasi agen sendiri — minta screenshot per elemen yang dipoles, satu putaran per
kelompok elemen, jangan memoles semuanya sekaligus.

Kalau user memang ingin animasi **dibuat langsung di AE tanpa versi web** (mis. aset yang akan terus
diedit editor), buat script AE-native: comp, null kamera, shape layer dengan expression, efek.
Boleh, tetapi (1) tanpa umpan balik otomatis, (2) tanpa alat sinkron VO skill ini, (3) hukum
anti-PPT harus diperiksa manual. Sepakati dulu bahwa iterasinya lebih lambat.

## Agar proyek baru mudah dibawa ke AE (putuskan saat mendesain)

- Gambar semua dekorasi sebagai SVG di dalam view, bukan `div` CSS dengan border/box-shadow/
  gradient — overlay div hanya dibawa sebagai solid polos.
- Gradient: maksimal 2 stop kalau bukan rect axis-aligned; radial pakai `cx/cy/r` eksplisit.
- Hindari koordinat dunia > 15.000 px; kalau kamera perlu menjauh, skalakan dunianya.
- Teks: satu kata per `span.wd`; jangan mengandalkan text-shadow/blur untuk keterbacaan.
- Simpan token warna di CSS variable seperti biasa; computed style sudah menyelesaikannya.
- WebGL/canvas tidak ikut; kalau explainer butuh versi AE, pilih gaya vektor.

## Menyerahkan

Serahkan folder `ae/` berisi `ae_build.jsx`, `ae_data.jsx`, dan audio. Sebutkan: font yang harus
dipasang, bahwa build memakan beberapa menit, apa yang dikompromikan (gradient 2 warna, blur
sederhana, dekorasi CSS), dan minta screenshot di 4–6 detik kunci untuk dibandingkan dengan
`?debug=1` versi web. Perbaikan selalu di `convert.js`/`ae_build.jsx`, bukan di .aep hasil.


Untuk build kartun satu timeline, performa preview, tangent spatial dan kebijakan update file di tempat, baca `ae-native-adaptation.md` bagian Build kartun yang berhasil. Pemetaan precomp legacy di atas bukan kewajiban arsitektur.
