# Edit talking head — rekaman orang bicara jadi video bergrafis

Dipakai saat user mengirim **rekaman orang bicara** (vertikal atau mendatar) dan ingin video itu
"diedit": jeda dirapikan, caption per kata, judul, elemen grafis, gambar/b-roll, dan kamera yang
tidak diam. Rekaman jadi **lapisan dasar**; semua grafis disusun di atasnya dengan perkakas yang
sudah ada di skill ini.

Starter: `assets/starter-talking-head.html` · Skrip: `scripts/potong-jeda.py`,
`scripts/kata-dari-transkrip.py`, `scripts/palet-dari-rekaman.py`, `scripts/pisah-subjek.py`,
`scripts/potong-ulang.py`.

## Dua gerbang yang tidak boleh dilewati

1. **Rancangan dulu, baru video.** Setelah transkrip dan peta ketukan jadi, **berhenti** dan kirim
   rancangannya ke user (format di bawah). Jangan lanjut menyusun HTML sebelum user menyetujui.
   Alasannya: rancangan murah diubah, video mahal diubah — dan transkrip otomatis sering salah
   pada nama, istilah, angka, atau kata gaul. User yang paling tahu apa yang ia ucapkan.
2. **HTML dulu, MP4 belakangan.** Hasil pertama adalah **pratinjau HTML** yang bisa diputar dan
   di-scrub (`?debug=1`). Render MP4 hanya bila user memintanya — render frame demi frame lama,
   dan setiap revisi berarti render ulang. Begitu HTML selesai, **jalankan `scripts/serve.py` di
   port yang bebas dan buka pratinjaunya** (Browser pane bila ada) tanpa diminta — user tidak harus
   meminta server. Kalau port bawaan dipakai proses lain, pindah port, jangan berhenti.

3. **Versi pertama harus sudah padat.** Versi pertama yang tipis (caption seragam kecil, satu-dua teks
   penekanan, tanpa objek di belakang orang) berujung "rombak semua". Sebelum menyerahkan, hitung:
   teks penekanan, objek di belakang orang, b-roll, dan variasi bentuk caption — bandingkan dengan
   angka di "Kepadatan yang diharapkan" di bawah. Yang kurang ditambah dulu, baru diserahkan.

### Format rancangan yang dikirim ke user

Satu pesan, berisi:

- **Jeda: dipotong atau dibiarkan?** Sebutkan berapa jeda yang akan dipotong dan totalnya, serta jeda
  mana yang terdengar **disengaja** (jeda dramatis, jeda sebelum kalimat penting, ritme bicara yang
  pelan). Jeda tidak dipotong otomatis: ada pembicara yang sengaja memberi jeda supaya perpindahan
  antaradegan tidak terasa cepat. Bila user tidak menjawab, jangan potong jeda yang disengaja.
- **Rekomendasi bagian yang dibuang** (hasil membaca transkrip, langkah 2), bila ada: tabel bernomor
  berisi waktu, teks yang dibuang, alasannya, dan **bunyi kalimat sesudah dipotong**. User memilih sendiri: buang semua,
  buang nomor tertentu, atau **biarkan utuh**. Tidak ada yang dipotong sebelum user memilih.
  Bila tidak ada yang janggal, tulis satu kalimat: "Transkrip sudah runtut, tidak ada yang saya sarankan
  dibuang." Bagian yang meragukan tapi tidak cukup kuat untuk dibuang disebutkan terpisah sebagai
  "tolong dengarkan bagian ini", bukan sebagai rekomendasi.
- **Transkrip lengkap per kalimat, dengan waktunya**, siap dikoreksi. Kalimat yang direkomendasikan
  dibuang ditandai di transkrip, supaya user melihatnya dalam konteks. Tandai kata yang meragukan
  (nama, istilah, angka) supaya user tahu mana yang perlu dicek. Minta user membalas dengan
  perbaikan, bukan menulis ulang semuanya.
- **Peta per kalimat**: kalimat → perlakuan (wajah / zoom / teks penekanan / b-roll: jenisnya
  — motion graphic, teks saja, foto, footage, bukti — dan isinya) → kata kunci yang ditonjolkan.
- **Posisi caption** yang dipilih dan alasannya dari frame.
- **Sisipan motion graphic** bila dipakai: gagasan mana yang mendapatnya, letaknya, dan keadaan apa saja
  yang berubah mengikuti kalimat.
- **Pembagian wajah dan b-roll**: rentang mana yang b-roll, rentang mana yang wajah, dan alasannya dari
  jenis bagian ucapan (bukan kuota). Bila memakai foto beranimasi, perkiraan jumlah gambar.
- **Palet** dan asalnya (brand / rekaman / topik), perlakuan kata kunci caption, dan **gaya render
  b-roll** — masing-masing dengan alasannya.
- **Sumber data** yang akan ditampilkan, bila ada klaim berangka — dengan tautannya.
- **Efek suara**: ditawarkan satu baris ("SFX di transisi, judul, dan objek yang masuk — ya/tidak?").
  Bila user meminta atau menyetujui, cue disusun bersama grafis (lihat "Efek suara").
- Satu kalimat penutup: tanyakan apakah rancangan dan transkripnya sudah sesuai.

Setelah user membalas: potong bagian yang dipilih (langkah 3), transkrip ulang dari berkas hasil
potong, lalu terapkan koreksi transkrip ke `WORDS` **sebelum** menyusun apa pun. Waktu di rancangan
disesuaikan ke berkas hasil potong; peta per kalimatnya tetap.

## Alur kerja — urutannya menentukan

**0. Cek alat di awal percakapan.** Mode ini butuh alat di luar browser. Periksa sekaligus, lalu
sampaikan yang belum ada dalam satu pesan, beserta perintah pasangnya:

| Alat | Untuk | Cek | Pasang (Windows / macOS) |
|---|---|---|---|
| Python 3 | semua skrip | `python --version` | `winget install Python.Python.3.12` / `brew install python` |
| ffmpeg | potong jeda, potret, gabung audio | `ffmpeg -version` | `winget install Gyan.FFmpeg` / `brew install ffmpeg` |
| Whisper | transkrip per kata | `whisper --help` | `pip install -U openai-whisper` |
| torch + torchvision | objek di belakang orang (RVM) | `python -c "import torch"` | ikut terpasang bersama Whisper; model RVM diunduh otomatis sekali |
| Pillow | palet dari rekaman, lembar kontak | `python -c "import PIL"` | `pip install pillow` |
| Node + puppeteer | potret verifikasi, render MP4 | `node -v` | `winget install OpenJS.NodeJS` / `brew install node`, lalu `npm i puppeteer` di folder kerja |

Sarankan pemasangan **sebelum** mulai, karena tanpa alat-alat ini hasilnya tidak bisa sesuai:
tanpa Whisper caption tidak punya waktu per kata, tanpa ffmpeg jeda tidak bisa dipotong. Kalau user
tidak mau memasang, jelaskan jalur pengganti (naskah dari user + penyetelan manual, pratinjau HTML
tanpa MP4) dan konsekuensinya dalam satu kalimat.

**1. Periksa sumbernya dulu.** `ffprobe` untuk durasi, ukuran, fps, dan ada-tidaknya audio. Lalu
ambil 5–8 potret (`ffmpeg -ss … -frames:v 1`) dan **lihat**: subjek ada di sisi mana, seberapa
besar di frame, area mana yang kosong sepanjang durasi. Peta ruang kosong itu yang menentukan di
mana grafis boleh ditaruh.

**1b. Turunkan warnanya dari rekaman** (kecuali user memberi brand):

```
python scripts/palet-dari-rekaman.py sumber.mp4
```

Skrip mengukur terang **ruangan** (dari latar, bukan seluruh frame — baju gelap tidak ikut
menyeret), mengambil warna netral latar sebagai dasar panel, dan mencari warna menonjol yang
benar-benar ada di frame (baju, properti, dinding) dengan **kulit dikecualikan**. Keluarannya
potongan `:root` siap tempel untuk caption dan panel sekaligus, dengan rona yang sama. Lihat bagian
"Warna lahir dari rekaman, bukan dari kebiasaan" di bawah.

**2. Baca seluruh transkrip dan cari bagian yang tidak nyambung.** Ini pekerjaan **membaca**, bukan
pencocokan pola: AI membaca transkrip rekaman mentah dari awal sampai akhir, lalu menilai tiap potongan
ucapan terhadap potongan sebelum dan sesudahnya — apakah alurnya tetap masuk akal kalau didengar
penonton.

Siapkan transkripnya dengan:

```
python scripts/potong-ulang.py rekaman-mentah.mp4
```

Skrip ini memecah audio di setiap jeda dan mentranskrip tiap potongan ucapan sendiri-sendiri, lalu
mencetak transkrip **bernomor per potongan dengan waktunya** (`ulang-transkrip.txt`; waktu per kata di
`ulang-transkrip.json`). Pemecahan ini penting: Whisper yang membaca rekaman utuh **melebur
pengulangan dan awal yang gagal**, sehingga bagian yang salah tidak terlihat di transkripnya. Skrip juga
mencetak beberapa **petunjuk mekanis** (awal kalimat yang terulang, kata pengisi, kata yang meregang
tidak wajar) — petunjuk itu hanya bahan untuk diperiksa sambil membaca, bukan rekomendasi.

Yang dicari saat membaca:

| Tanda | Contoh bentuk |
|---|---|
| Kalimat terputus, tidak selesai | kalimat berhenti di tengah, lalu kalimat berikutnya memulai gagasan lain |
| Salah sebut lalu dikoreksi | kata/angka diucapkan, lalu diganti: "tiga... eh, empat" |
| Diulang karena salah | kalimat atau awal kalimat yang sama diucapkan lagi dengan versi yang lebih rapi |
| Tidak nyambung dengan sekitarnya | kata atau kalimat yang tidak punya hubungan dengan kalimat sebelum dan sesudahnya |
| Ucapan di luar isi | "bentar", "ulang ya", "tadi sampai mana", bicara ke orang di balik kamera |
| Pengisi yang mengganggu | "eh", "em" panjang yang memutus kalimat |

Aturannya:

- **Tidak mengarang kesalahan.** Rekaman yang sudah runtut menghasilkan **nol rekomendasi**, dan itu
  hasil yang benar. Bahasa santai, pengulangan untuk penekanan ("penting, penting banget"), dan gaya
  bicara khas pembicara **bukan** kesalahan.
- **Kalau ragu, biarkan.** Bagian yang meragukan masuk daftar "tolong dengarkan", bukan rekomendasi buang.
- **Tiap rekomendasi menunjukkan hasilnya:** tulis bunyi kalimat sesudah bagian itu dibuang. Kalau
  hasilnya tidak runtut, rekomendasinya salah — sesuaikan rentangnya.
- **Yang disimpan biasanya versi terakhir** bila ada pengulangan: orang mengulang karena versi
  sebelumnya salah.
- **User yang memutuskan**: buang semua, sebagian, atau biarkan utuh.
- Rentang potong diambil dari waktu per kata: dari awal kata pertama yang dibuang sampai awal kata
  pertama yang disimpan sesudahnya, masing-masing dikurangi ±0,05 detik.
- Batas yang perlu disebutkan: transkrip bisa salah dengar. Kata yang terbaca aneh bisa jadi ucapannya
  benar tapi transkripnya keliru — dalam hal itu yang dikoreksi transkripnya, bukan videonya.

**3. Potong yang dipilih user — salah ucap dan/atau jeda**, sebelum menyentuh grafis:

```
python scripts/potong-ulang.py rekaman-mentah.mp4 --rentang "12.35-14.10,31.80-32.45"   (rentang yang disetujui user)
python scripts/potong-jeda.py rekaman-mentah.mp4 sumber-potong.mp4 --buang buang.json               (jeda + salah ucap)
python scripts/potong-jeda.py rekaman-mentah.mp4 sumber-potong.mp4 --buang buang.json --tanpa-jeda  (salah ucap saja)
```

Lewati langkah pertama bila user memilih utuh atau tidak ada rekomendasi. Bila user tidak ingin apa pun
dipotong, pakai rekaman mentah apa adanya sebagai sumber, dan waktu per kata diambil dari
`ulang-transkrip.json` (sudah berwaktu rekaman mentah) — tidak perlu transkrip ulang.

`potong-jeda.py` memotong senyap dan rentang yang dipilih pada video **dan** audio dalam satu kali
render, menghasilkan `sumber-potong.mp4`. Kalau pemotongan dilakukan belakangan, seluruh caption dan
grafis ikut bergeser.

**3b. Transkrip dari berkas hasil potong** (bukan dari rekaman mentah, karena waktunya sudah final):

```
whisper sumber-potong.mp4 --model small --language id --word_timestamps True --output_format json
python scripts/kata-dari-transkrip.py sumber-potong.json --kunci "kata,kunci" > kata.js
```

Hasilnya daftar `WORDS` (waktu per kata) plus daftar **titik awal frasa** — itulah kandidat
perpindahan kamera. Model kecil lebih cepat tapi lebih sering salah pada nama dan istilah;
periksa hasilnya sebelum dipakai jadi caption.

Catatan yang menghemat waktu:

- Periksa dulu model apa yang **sudah** ada di mesin (biasanya tersimpan di cache whisper);
  mengunduh model bisa jauh lebih lama daripada mentranskrip. Model menengah sudah cukup untuk
  caption; klip 20 detik selesai dalam hitungan puluhan detik di CPU.
- Keluaran skrip dipaksa UTF-8 karena konsol Windows sering bukan UTF-8 — kalau tidak, hasilnya
  rusak saat dialihkan ke berkas.
- **Jangan berasumsi ada alat transkrip di MCP.** Layanan video yang tersedia di sesi biasanya
  menyediakan analisis adegan, sulih suara, atau restyle — bukan teks berwaktu per kata. Periksa
  dulu; kalau memang tidak ada, pakai alat lokal atau naskah dari user.
- Tanpa alat transkrip sama sekali: minta naskahnya ke user, ambil batas frasa dari
  `silencedetect`, lalu setel manual.

**4. Buat peta ketukan sebelum menulis kode**, lalu **kirim sebagai rancangan dan tunggu
persetujuan** (lihat "Dua gerbang" di atas). Satu tabel: frasa → kata kunci → visual.
**Tidak semua frasa dapat grafis.** Kepadatan yang enak ditonton: satu elemen baru tiap 2–4 detik;
sisanya biarkan wajah yang bicara. Kalau semuanya diberi grafis, videonya jadi ramai dan lelah.

**5. Susun di starter**, urutan: video dasar → b-roll (mendaftarkan rentangnya) → zoom halus di awal
kalimat yang ditekankan → caption paling akhir (supaya tahu rentang b-roll yang harus dilewati).

## Bahasa edit (angka awal yang terbukti)

| Elemen | Aturan | Angka |
|---|---|---|
| Zoom pada rekaman | ukuran shot berpindah dengan **ease in-out di awal kalimat** yang ditekankan, lalu diam sepanjang kalimat itu | 0,4–0,6 dtk; skala 1,08–1,18 |
| Zoom merayap / napas / goyang kamera | **jangan** pada lapisan video — gerak panjang yang terus berjalan dan goyangan terbaca sebagai getar | — |
| Blur dalam bentuk apa pun | **tidak dipakai** di mode ini: tidak pada zoom, tidak pada caption, tidak pada teks penekanan. Hanya bila user memintanya | — |
| Caption kata biasa | ikut waktu ucapan, muncul per kata — masuk dengan opacity dan geser kecil saja, **tanpa blur** | ±3,5 % lebar frame |
| Caption kata kunci | **satu per frasa yang tampil** — bukan sesekali; penandaan otomatis (angka saja) terlalu jarang | 2–2,5× ukuran kata biasa |
| Panjang frasa | supaya terbaca sekilas | 3–5 kata, hilang saat frasa berganti |
| Light leak | pada **pergantian bagian** (masuk/keluar b-roll bab baru, kalimat kesimpulan) — bukan pada zoom, bukan di tiap potongan | 1–3 per menit, 0,3–0,5 dtk, resep `techniques.md` §5 |
| Jarak antar b-roll | wajah di antara dua b-roll minimal **3 dtk**; kalau lebih pendek, kedua b-roll digabung atau salah satunya dibatalkan | b-roll sendiri minimal 4 dtk |
| B-roll penuh layar | menggantikan rekaman; **wajib ada** sepanjang video | panjang dan jumlahnya **ditentukan isi**: satu sampai banyak kalimat utuh per rentang, tidak pernah berhenti di tengah kalimat |
| Jeda cerna di akhir b-roll | gerak terakhir berhenti sebelum potongan, keadaan akhir ditahan | ≈ 20 % panjang panel, minimal 0,4 dtk |
| Penanda di atas b-roll | lingkaran/panah yang menyala mengikuti kata | posisi **diukur dari gambarnya**, ditaruh di pembungkus yang sama supaya ikut bergerak |
| Chip / label | masuk dari tepi, keluar sebelum menumpuk | 1,5–2,5 dtk, maksimal 2 bersamaan |
| Tag sudut | penanda brand yang menetap | kecil, satu saja |
| Klip di dalam b-roll | adegan di dalam satu rentang b-roll boleh berganti tiap 1,5–3 dtk | rentangnya sendiri tetap panjang; klip video terikat timeline lewat `clip()` |

### Area aman media sosial — hanya untuk teks

Di platform vertikal, tepi frame dipakai antarmuka aplikasi: **kanan** untuk ikon suka/komentar/bagikan,
**bawah** untuk foto profil, nama akun, dan caption unggahan. Maka **semua teks** diberi ruang kira-kira
**20 % kiri, 20 % kanan, dan 25 % bawah**: blok teks berhenti di atas garis **75 % tinggi frame**. Ini
berlaku untuk **setiap** teks — subtitle, judul, label di dalam b-roll, label sumber di bawah kartu
tangkapan layar, angka dan keterangan di motion graphic — bukan hanya subtitle. Ukur batas bawah blok
teks yang paling panjang (dua baris, ukuran terbesar), bukan posisi atasnya. Kiri ikut diberi ruang
supaya blok yang rata tengah tetap seimbang.

**B-roll dan grafik tidak perlu dipotong** oleh area itu — gambar yang tertutup sedikit oleh ikon masih
terbaca, sedangkan teks yang tertutup langsung hilang maknanya. Jadi grafik boleh memakai lebar penuh;
yang dijaga hanya teksnya.

Caption juga **tidak menutup mata, mulut, dan dagu** — itu bagian yang dilihat penonton saat orang
bicara.

### Posisi caption dipilih dari frame, bukan selalu di bawah

Posisi caption diputuskan dari **peta ruang kosong** hasil langkah 1. Caption berjalan punya satu
posisi utama per video, tetapi **teks penekanan** boleh pindah ke samping kepala:

| Posisi | Kapan cocok |
|---|---|
| Bawah (sepertiga bawah) | frame lebar, bagian bawah kosong atau berisi badan yang tidak penting |
| **Tengah** (di bawah wajah, di atas dada) | frame dekat — wajah memenuhi atas, bagian bawah sudah dekat tepi aplikasi; area dada/mikrofon cukup tenang untuk dibaca |
| Samping kepala | ada dinding kosong di salah satu atau kedua sisi kepala — subjek di sepertiga kiri/kanan **maupun di tengah** frame landscape |

Syaratnya sama untuk semua posisi: tidak menutup mata dan mulut, tetap di dalam area aman teks,
dan diperiksa lewat potret di beberapa detik — orang bergerak, jadi area yang kosong di detik 3
belum tentu kosong di detik 12. Kalau subjek banyak bergerak, pilih posisi dengan cadangan ruang
paling besar.

### Rekaman portrait: tanpa teks di samping kepala

Di frame vertikal, ruang di kiri dan kanan kepala sempit; teks yang ditaruh di situ menempel ke wajah
dan menutupinya. Karena itu **teks penekanan di samping kepala tidak dipakai pada video portrait**,
kecuali rekamannya di-*reframe* dulu: video digeser dan diperbesar sehingga orangnya berada di satu
sisi dan sisi lainnya menjadi ruang kosong yang lega. Tanpa reframe, penekanan di video portrait
memakai caption bentuk besar, tulisan besar di atas kepala atau di belakang orang, dan objek di
belakang orang.

### Rekaman landscape

Frame mendatar punya ruang yang tidak dimiliki frame vertikal. Jangan menyusunnya seperti video
vertikal yang diperlebar:

- **Caption berjalan di bawah**, lebar baris paling banyak ±60 % frame. Area aman 20 % kiri/kanan
  tidak berlaku (itu untuk ikon aplikasi vertikal); yang dijaga bagian bawah (bilah player) dan
  watermark atau logo yang sudah ada di rekaman.
- **Teks penekanan di samping kepala** untuk tiap kalimat yang punya kata kunci kuat — biasanya
  6–10 per menit bicara, bukan dua-tiga: ditaruh di dinding kosong setinggi kepala, **besar**
  (±12–16 % tinggi frame untuk kata kuncinya), gaya sama dengan caption. Selama tampil ia **menggantikan** caption frasa
  itu (tidak ditumpuk dua). Kalau kedua sisi kosong, sisinya boleh bergantian antar-momen. Subjek di
  tengah frame tidak menghalangi — dinding di kiri dan kanannya justru ruang yang ideal.
- **Layar terbagi** sebagai jenis b-roll: wajah tetap bicara di satu separuh, grafik di separuh lain.
  Wajah dipindah **seketika** ke tengah separuhnya (bukan digeser berjalan), dan kembali seketika di
  batas kalimat. Cocok untuk kalimat penjelasan ketika penonton tetap perlu melihat pembicaranya.
- Ukur ruang kosong dari potret di beberapa detik; tangan dan badan bergerak.

### Kepadatan yang diharapkan

Yang membuat edit terasa "hidup" bukan satu efek, melainkan **jumlah keputusan per menit**. Angka
awal untuk rekaman satu orang bicara, per menit:

| Elemen | Jumlah | Catatan |
|---|---|---|
| Teks penekanan di samping kepala | 6–10 | tiap kalimat berkata kunci kuat; besar |
| Objek di belakang orang | 3–5 | **bawaan bila kamera diam**, bukan hanya bila diminta: judul bab, benda yang disebut, kelompok foto penghias |
| B-roll | ditentukan isi | lihat "Berapa banyak b-roll"; tiap rentang ≥ 4 dtk, wajah di antaranya ≥ 3 dtk |
| Zoom halus | 4–7 | di awal kalimat yang ditekankan |
| Light leak | 1–3 | hanya pergantian bagian |
| Sisipan motion graphic | ditentukan isi | opsional; satu sisipan per gagasan, keadaannya berubah per kalimat |
| Bentuk caption | 3 bentuk | satu baris / bertumpuk / frasa besar — dipilih per frasa |
| Efek suara (bila dipakai) | mengikuti kejadian visual | transisi, judul, objek masuk, perubahan keadaan — bukan tiap kata caption |

Hitung ini di rancangan **dan** sebelum menyerahkan. Kalau salah satu kolom kosong, itu bukan
"gaya minimal" — itu versi yang belum selesai.

### Caption bervariasi bentuknya

Caption yang semuanya satu baris kecil terasa seperti subtitle terjemahan, bukan editing. Tiga bentuk,
dipilih dari **makna frasa**, bukan bergantian mekanis:

- **satu baris** untuk frasa penghubung dan penjelasan biasa;
- **bertumpuk**: kata biasa di baris atas, kata kunci **besar** di baris bawah — untuk frasa yang
  membawa istilah atau angka. **Urutan kalimat tidak boleh berubah**: kata sebelum kata kunci di baris
  atas, kata kunci beserta kata sesudahnya di baris bawah; bila kata kunci di awal frasa, kata kunci di
  atas dan sisanya di bawah. Frasa yang terlalu panjang untuk dua baris dipakai sebagai satu baris saja;
- **frasa besar**: seluruh frasa pendek diperbesar (2–3 kata) — untuk kalimat pukulan.

Ukurannya lebih besar dari subtitle biasa: kata biasa ≥ 4 % tinggi frame, kata kunci 2–2,5×.

**Gaya caption dipilih per proyek, bukan satu gaya untuk semua.** Yang tetap hanyalah strukturnya —
dua tingkat, satu kata kunci per frasa. Cara menonjolkan kata kunci **dipilih dari tema**, dan
tidak ada pilihan bawaan yang otomatis dipakai. Menu (boleh digabung dua, jangan lebih):

| Perlakuan kata kunci | Terasa | Cocok untuk |
|---|---|---|
| **Blok persegi** di belakang kata (sudut tajam, boleh sedikit miring), teks kontras di atasnya | tegas, seperti explainer/berita | fakta, angka, peringatan, konten cepat |
| **Kontras jenis huruf** (dua keluarga berbeda) | dirancang, editorial | cerita, gaya hidup, refleksi |
| **Satu keluarga, beda warna** (atau beda berat) — serif + serif, sans + sans | rapi, konsisten | banyak jenis konten; sering paling tepat bila satu huruf sudah sangat mewakili tema |
| **Warna isi / gradien** dari rona aksen | lembut, hangat | konten santai, personal |
| **Ukuran & berat** saja (kata kunci jauh lebih besar dan tebal) | bersih, minimal | tutorial, produk, korporat |
| **Huruf kapital + spasi lebar** untuk satu kata | tajam, berwibawa | pernyataan, penutup |

Tulis pilihan dan alasannya di rancangan. Dua video dengan tema berbeda semestinya tidak memakai
perlakuan yang sama; jangan memilih yang dipakai di proyek sebelumnya hanya karena sudah jadi.

**Baris caption tanpa kotak latar.** Jangan memasang kotak, pil, atau bidang membulat di belakang
**seluruh baris** caption — kecuali user memintanya. (Blok persegi di belakang **satu kata kunci**
dari menu di atas adalah hal lain: itu penanda kata, bukan alas baris.)

**Huruf caption: sans standar yang sangat terbaca, warna putih.** Kata biasa caption memakai huruf
sans standar yang lazim dipakai subtitle (tebal, bentuk huruf netral) — bukan huruf mono, display,
atau dekoratif. Warna bawaannya **putih**; teks hitam/gelap di atas video terlihat jelek, jadi hanya
dipakai bila user memintanya. Kata kunci dibedakan dengan warna aksen dan ukuran (atau perlakuan lain
dari menu di atas), dengan huruf yang sama atau pasangan yang tetap terbaca.

**Tanpa glow dan tanpa stroke, kecuali user memintanya.** Caption dan teks penekanan tidak diberi
pendar/halo (`text-shadow` atau `drop-shadow` yang kabur melebar), tidak diberi garis tepi
(`-webkit-text-stroke`, outline), dan tidak diberi bayangan berlapis. Efek-efek itu membuat teks
terlihat murahan dan menempel di atas video, bukan dirancang. Keterbacaan dijaga dengan cara lain:

- teks putih di atas area terang (baju atau dinding cerah) memakai **satu bayangan rapat** yang jatuh
  sedikit ke bawah (jarak kecil, blur kecil, satu lapis) — cukup untuk memisahkan huruf dari latar,
  tanpa halo di sekelilingnya;
- **posisi dipilih di area yang tenang** (dinding polos, badan berwarna rata), bukan di atas pola
  ramai atau batas terang-gelap;
- teks tebal (700–900) dan cukup besar;
- bila kata kunci memakai blok persegi, blok itulah yang menjamin kontrasnya;
- bila semua cara di atas tidak cukup untuk satu frasa, pindahkan frasanya (atau jadikan teks
  penekanan di dinding kosong) — bukan menambah efek;
- periksa lewat potret pada bagian rekaman yang paling sulit di bawah caption, bukan di bagian
  yang paling mudah.

**Satu gaya untuk semua teks yang diucapkan.** Caption di bawah dan teks penekanan (misalnya di samping
kepala pada rekaman landscape) memakai **gaya yang sama**: huruf, warna, bayangan, dan perlakuan kata
kuncinya. Yang boleh berbeda hanya ukuran dan posisi. Dua gaya teks dalam satu video terasa seperti
dua editor yang berbeda.

### Judul dan label bukan subtitle

Tulisan besar di belakang atau di atas orang, label di dalam b-roll, dan kartu angka adalah **judul
penegas konten** — ringkasan, bukan transkripsi kata demi kata. Karena itu gayanya **dibedakan** dari
subtitle, supaya penonton langsung tahu mana ucapan dan mana judul:

- **Huruf judul berbeda** dari huruf subtitle (huruf display yang tebal dan padat), boleh lebih besar,
  dengan satu elemen pembeda yang konsisten (mis. garis aksen yang ditarik di bawahnya). Warna tetap
  dari palet proyek, dan aturan tanpa glow/stroke tetap berlaku.
- **Kapitalisasi mengikuti kaidah bahasa kontennya.** Untuk bahasa Indonesia: judul dan label memakai
  huruf awal kapital pada setiap kata kecuali kata tugas yang tidak di awal (di, ke, dari, yang, dan,
  untuk, pada …) — "Sejak 2016", "Bukan Kebetulan", "Itu Bot!". Subtitle memakai kapitalisasi
  kalimat biasa: huruf kapital di awal kalimat dan pada nama diri.
- **Waktu tampil untuk dibaca.** Judul dan label harus terlihat **minimal ±1,5–2 detik sebelum adegan
  berganti**. Kalau kata yang ditonjolkan baru diucapkan menjelang akhir adegan, judulnya dimunculkan
  lebih awal — di awal kalimat atau di awal adegan — bukan menunggu katanya lalu hilang terpotong.
  Judul yang muncul lalu langsung terpotong pergantian adegan tidak terbaca sama sekali.

Aturan yang berlaku apa pun pilihannya:

- satu perlakuan per video — bukan gonta-ganti antar kalimat;
- **pasangan huruf dipilih dari jenis kontennya, bukan dari kebiasaan.** Tidak ada pasangan bawaan:
  kombinasi serif + sans hanya salah satu kemungkinan; satu keluarga untuk kedua tingkat (dibedakan
  warna atau berat) sama sahnya. Tanyakan: huruf apa yang terasa “benar” untuk topik ini, lalu
  apakah kata kunci perlu huruf kedua atau cukup warna;
- bila memakai dua keluarga: huruf kedua biasanya perlu 10–20 % lebih besar agar terlihat setara,
  dan hindari dua huruf yang sama-sama mencolok;
- bila memakai blok: warnanya dari rona aksen, teks di atasnya harus kontras ≥ 4,5:1, dan blok
  muncul bersama katanya (tumbuh dari satu sisi atau muncul seketika), bukan melayang sendiri.

**Jangan memasang label sudut atau penomoran** ("01", "STEP 1", nama bab, tag brand yang menetap).
Di editing video itu tidak dipakai dan hasilnya terasa seperti presentasi.

## Jendela b-roll dipatok ke batas kalimat

Kesalahan yang paling merusak ritme: b-roll mulai atau berhenti **di tengah kalimat**. Penonton
mendengar separuh gagasan di atas grafik dan separuh lagi di atas wajah, lalu kehilangan dua-duanya.
Terasa seperti potongan yang salah, walau grafiknya bagus.

Aturannya:

- Tandai dulu batas tiap kalimat dari transkrip (kata pertama sampai kata terakhir + napasnya).
- Satu rentang b-roll menutup **satu atau beberapa kalimat utuh** — sebanyak yang dibutuhkan
  gagasannya. Tiga, lima, atau sepuluh kalimat berturut-turut dalam satu rentang itu wajar bila
  semuanya bagian dari satu penjelasan atau cerita.
- Potongan masuk dan keluar jatuh di **jeda antar kalimat**, bukan di tengah frasa.
- Kalimat pendek yang jadi pukulan (perintah dua kata, jawaban satu kata) justru enak dibiarkan di wajah.

### Berapa banyak b-roll: ditentukan isi, bukan kuota

Tidak ada perbandingan tetap antara wajah dan b-roll, dan tidak ada pola "separuh kalimat wajah,
separuh kalimat b-roll". Yang menentukan adalah **jenis tiap bagian ucapan**:

| Bagian ucapan | Condong ke |
|---|---|
| Penjelasan sebab-akibat, proses, sejarah, data, cerita kejadian | **b-roll panjang** — penonton butuh melihat, bukan menatap wajah |
| Kait pembuka, pendapat pribadi, pengakuan, titik balik ("tapi…", "solusinya…"), ajakan penutup | **wajah** — penonton butuh kehadiran pembicaranya |

Akibatnya, video yang isinya kebanyakan penjelasan bisa sebagian besar b-roll, dan video opini bisa
sebagian besar wajah; keduanya benar. Wajah kembali di titik-titik yang punya makna (pembuka, titik
balik, penutup), bukan di jarak yang diratakan. Tulis alasan pembagiannya di rancangan: rentang mana
yang b-roll, rentang mana yang wajah, dan kenapa.

### Jangan bolak-balik: wajah → b-roll → wajah → b-roll dalam hitungan detik

Kalimat utuh sebagai satuan **bukan** berarti tiap kalimat pendek dapat potongan sendiri. Pada
daftar ("Pertama, …" / "Ini yang utama." / "Taruh di …"), memberi b-roll pada tiap
butir lalu kembali ke wajah untuk kalimat pengantar 1–2 detik menghasilkan bolak-balik yang terasa
seperti video tersendat. Aturannya:

- **B-roll minimal 4 detik, wajah di antara dua b-roll minimal 3 detik.**
- Kalimat pengantar butir daftar ("Kedua, …") **masuk ke b-roll butirnya** — sebagai label
  atau pergantian bagian di dalam panel — bukan dikembalikan ke wajah.
- Beberapa kalimat yang satu gagasan digabung jadi **satu rentang b-roll dengan babak di dalamnya**
  (isi atau adegan berganti mengikuti kalimat, kameranya berpindah ke elemen berikutnya), bukan
  beberapa rentang yang diselingi wajah.
- Kalau sebuah gagasan tidak bisa mendapat jendela ≥ 4 detik tanpa bolak-balik: **jangan dipotong
  sama sekali** — tetap di wajah, dan pakai teks penekanan atau objek di belakang orang.
- Periksa di peta ketukan: tulis semua rentang b-roll berurutan dan ukur jaraknya sebelum menulis kode.

## Gerak berhenti sebelum potongan

Animasi yang masih berjalan saat adegan berpindah membuat penonton merasa ketinggalan. Karena itu:
gerak terakhir di tiap panel **selesai kira-kira 20 % sebelum ujung panel** (minimal 0,4 detik),
lalu keadaan akhirnya ditahan diam. Jeda diam itulah waktu membaca.

Gerak di dalam panel juga dipatok ke **kata yang sedang diucapkan**, bukan dibagi rata: bentuk berubah
tepat saat kata kerjanya jatuh, angka berhenti di angka yang disebut, penanda muncul saat kata
kuncinya terdengar.

## Caption dimatikan selama b-roll

Saat b-roll tampil, caption **tidak ditampilkan** — grafiknya yang bicara, dan teks hanya menutupi.
Cara paling aman: catat rentang waktu tiap panel, lalu lewati frasa caption yang jatuh di dalamnya.
Konsekuensinya harus disadari saat menyusun peta ketukan: kalimat yang ditutup b-roll harus bisa
dimengerti dari grafik + suara saja, jadi beri label pendek di dalam panel (2–3 kata).

## Zoom halus di awal kalimat

Penekanan pada rekaman dibuat dengan **mendekatkan ukuran shot** — bukan potongan seketika. Potongan
seketika (cut zoom) terasa seperti glitch bagi banyak penonton; perpindahan pendek dengan ease
in-out terasa seperti operator kamera yang sengaja mendekat, lalu diam.

**Yang dipilih adalah KALIMAT, bukan kata.** Zoom dimulai di **jeda sebelum kalimat** yang mengandung
penekanan dan selesai di kata-kata pertamanya; shot dekat itu **ditahan sepanjang kalimat** sampai
batas kalimat berikutnya. Mendekat tepat di kata penekanan di tengah kalimat membuat shot dekatnya
hanya hidup dua-tiga kata dan membelah kalimat menjadi dua ukuran shot. Kata penekanannya sendiri
ditonjolkan lewat caption.

Aturannya:

- **Gerak:** 0,4–0,6 detik, ease in-out (mis. `power2.inOut`) — mulai pelan, cepat di tengah, pelan
  lagi di akhir, lalu **diam**. Tanpa overshoot, tanpa goyang sesudahnya.
- **Masuk:** mulai di jeda sebelum kata pertama; gerak boleh selesai di kata pertama atau kedua.
  **Keluar:** kembali lebar dengan gerak yang sama di jeda sebelum kalimat berikutnya.
- Kembali dari b-roll ke wajah pada kalimat yang ditekankan: potongan b-roll-nya seketika, lalu zoom
  halus dimulai di frame wajah pertama.
- Besarannya **1,08–1,18**; kalimat pendek yang jadi pukulan boleh paling dekat. Di bawah 1,05 tidak
  terbaca sebagai penekanan.
- Kalau kalimat berikutnya juga ditekankan, jangan kembali ke lebar dulu: pindah ke ukuran dekat yang
  berbeda (mis. 1,10 → 1,16) dengan gerak yang sama di batas kalimatnya.
- Kalimat yang sangat panjang (lebih dari ±4 detik) boleh dibagi di **jeda napas atau koma** di
  dalamnya — tetap di jeda, tidak pernah di tengah frasa.
- Titik putar transformasi ditaruh di wajah (sekitar 50 % lebar, 28–35 % tinggi), bukan di tengah
  frame — kalau tidak, kepalanya keluar frame.
- **Jangan tiap kalimat.** Sisakan kalimat-kalimat biasa di shot lebar sebagai pembanding.
- Pilih kalimatnya dari makna: kalimat yang membalik gagasan (yang dibuka dengan "tapi"), kalimat
  berisi angka kunci, kalimat kesimpulan, atau perintah pendek.
- **Cut zoom** (perpindahan seketika) hanya bila user memintanya.

Cara menulisnya supaya scrub dan export selalu tepat: `fromTo` dengan nilai awal dan akhir eksplisit
(bukan `to` yang bergantung pada nilai terpasang), dan `force3D: false` supaya tidak ada pergantian
lapisan 3D → 2D di akhir gerak yang bisa terlihat sebagai loncatan kecil.

### Yang benar-benar membuat rekaman terasa bergetar

Diuji per frame: zoom pendek dengan ease pada lapisan video **mulus** — skala naik tanpa loncatan dan
video maju tepat satu frame per frame. Getar datang dari hal lain:

- **napas/goyang kamera** (sinus x/y) yang dipasang di atas lapisan video;
- **zoom merayap** berdetik-detik (Ken Burns di wajah) — hindari; gerak harus pendek lalu diam;
- **video tidak benar-benar di-seek** saat snapshot/export (lihat "Export"), sehingga gambar diam
  sementara grafis bergerak.

Cara memeriksanya bila ragu: potret setiap frame di rentang zoom, catat skala rig dan
`currentTime` video per frame. Skala harus naik mulus dan waktu video maju tepat 1/fps.

### Light leak pada pergantian bagian

Larangan blur tidak menghapus light leak: light leak adalah **lapisan cahaya di depan lensa**, bukan
pengaburan gambar. Sebagai transisi, ia berupa **kilasan singkat dari beberapa bidang cahaya yang
masuk bergantian** — bukan satu lingkaran kabur, bukan beberapa bidang yang muncul serentak, dan bukan
banyak bidang yang berlama-lama menutupi video:

- **Sedikit tapi besar: 3–4 bidang**, tiap bidang kira-kira **selebar frame atau lebih** sehingga satu
  bidang saja sudah memenuhi sebagian besar layar (bidang kecil terbaca sebagai titik lampu, bukan
  light leak). Warnanya berbeda (inti putih-kuning, oranye, merah); salah satunya **coretan
  memanjang** yang miring dan lebar.
- **Cepat dan bergiliran**: seluruh transisi **±0,6–0,8 detik** di sekitar potongan; tiap bidang
  hanya **±0,3 detik** (naik cepat, lewat, surut) dan masuk sesudah yang sebelumnya — sebagian
  sebelum potongan, sebagian sesudahnya.
- **Zona sendiri** untuk tiap bidang (atas, bawah, kiri, kanan) supaya tidak menumpuk menjadi kabut.
- **Kilasan singkat yang menutup frame** tepat di potongan (±0,2 detik). **Potongan ke adegan
  berikutnya terjadi di puncak itu**, sehingga cahaya yang membawa perpindahan.
- Di luar jendela itu frame harus bersih: cahaya yang lebih lama atau lebih banyak justru menutupi
  isi video.
- Lapisan paling atas, `mix-blend-mode: screen`; `bocor()` di starter sudah menyusunnya secara
  deterministik (acak ber-seed).

Periksa dengan memotret tiap frame di sepanjang transisi: bidang cahaya harus terlihat berganti, dan
frame sebelum serta sesudah jendela transisi bersih. Dipakai untuk menandai **pergantian bagian**:

- masuk ke b-roll yang membuka bab baru, atau keluar darinya kembali ke wajah;
- masuk ke kalimat kesimpulan atau ajakan penutup;
- 1–3 per menit, arah sapuannya bergantian antar-transisi.

Tidak pada zoom halus, tidak pada tiap potongan b-roll, tidak pada pergantian caption.

### Zoom dan potongan harus bersih

Zoom dan potongan b-roll tidak diberi efek apa pun. Yang sering merusaknya bukan kode zoom-nya,
melainkan elemen lain yang beranimasi di waktu yang sama:

- **Tanpa blur, flash, atau whip** di zoom maupun di potongan.
- **Caption tidak memakai motion blur.** Teknik blur berarah di `techniques.md` §2 untuk tipografi
  kinetik yang menjadi subjek video, bukan untuk caption di atas rekaman: kata baru yang masuk dengan
  blur tepat saat zoom atau potongan membuat keduanya terlihat seperti glitch.
- Kata caption yang muncul bersamaan dengan zoom masuk **hanya dengan opacity dan geser kecil**.
- Periksa dengan memotret frame di awal, tengah, dan akhir tiap zoom: semuanya harus tajam.

## Sisipan motion graphic di atas rekaman

Selain b-roll (menggantikan rekaman) dan objek di belakang orang (tertutup kepala dan bahu), penjelasan
bisa diperkuat dengan **grafis kecil yang hidup di atas rekaman** sementara wajah tetap terlihat. Ini
opsi tambahan: cocok untuk video yang sebagian besar di wajah, atau untuk gagasan yang terlalu kecil
untuk b-roll tetapi terlalu penting untuk dibiarkan hanya di caption.

### Letaknya dipilih dari frame

Letaknya diputuskan dari peta ruang kosong, bukan dipatok:

| Letak | Kapan cocok |
|---|---|
| Di atas kepala | video portrait — ruang antara tepi atas dan ubun-ubun biasanya paling lega |
| Di samping kepala | video landscape, atau portrait yang di-reframe sehingga ada sisi kosong |
| Di bawah wajah (di atas dada) | bila caption ditaruh di tempat lain dan area dada tenang |
| Membingkai seluruh frame | bingkai kamera, jendela aplikasi, atau layar yang mengelilingi orangnya |
| Di belakang orang | bila kamera diam — memakai potongan orang (lihat "Objek di belakang orang") |

Syaratnya sama dengan teks: tidak menutup mata dan mulut, di dalam area aman (portrait: juga beri jarak
dari tepi atas, karena bagian itu dipakai tab aplikasi), dan tidak bertabrakan dengan caption.

### Yang membuatnya bekerja: keadaannya berubah mengikuti kalimat

Sisipan bukan kartu diam yang diganti tiap kalimat. **Satu sisipan bertahan sepanjang satu gagasan**
(sering beberapa kalimat), dan **keadaannya berubah tepat saat kata yang bersangkutan diucapkan**. Pola
perubahan yang bisa dipilih:

- daftar yang dicentang satu per satu saat tiap butirnya disebut;
- bar atau angka yang bertambah, dua bar yang dibandingkan lalu setara atau salah satunya menang;
- grafik garis yang tergambar, penghitung yang naik, bintang atau skor yang terisi;
- dua pilihan berhadapan ("A vs B"), lalu penandanya berubah (silang, tambah, sama dengan);
- ikon atau benda yang muncul berurutan sesuai sebutan;
- tombol atau status yang berubah (belum → sudah, kosong → terisi), boleh dengan kursor yang menekannya;
- proses yang berjalan (memuat, mencari, merekam) sampai selesai.

Penanda kecil (satu kata di sudut sisipan) boleh ditempel untuk penegasan, hemat. Saat gagasan berganti,
sisipan lama keluar dan yang baru masuk — masuk dan keluarnya singkat.

### Gaya

- **Gaya dirancang untuk proyek ini**: dari palet proyek dan menu gaya render motion graphic di skill ini,
  atau rancangan sendiri yang cocok dengan temanya. Jangan menyalin bentuk kartu, warna, atau stiker dari
  video yang dijadikan contoh.
- **Teks di dalam sisipan adalah judul/label**, bukan subtitle: memakai gaya judul dan kapitalisasi judul.
- Caption tetap berjalan seperti biasa; sisipan tidak menggantikannya, kecuali isinya sama persis
  dengan frasa yang sedang diucapkan.
- Ukurannya cukup besar untuk terbaca di ponsel, tapi tidak lebih dominan dari wajah.

## Objek di belakang orang

Gambar atau teks diletakkan **di antara dinding dan orangnya**: kepala dan bahu menutupi sebagian
objek, sehingga objek terasa berada di ruangan, bukan ditempel di atas video. Dipakai untuk
mendukung apa yang sedang diucapkan — benda yang disebut, kata kunci yang besar.

### Susunan lapisan

1. Video utama
2. Objek (gambar ber-latar transparan atau teks), masuk dengan animasi
3. Potongan orang ber-alpha dari `scripts/pisah-subjek.py`, tampil hanya selama rentang objeknya
4. Caption dan teks lain tetap paling atas

Lapisan 1–3 berada **di dalam rig kamera yang sama**, supaya zoom atau pergeseran layar terbagi
menggerakkan ketiganya bersama — objek tetap "menempel" di dinding.

### Cara membuat potongan orang

```
python scripts/pisah-subjek.py sumber-potong.mp4 aset/subjek-1.webm --mulai 3.00 --durasi 2.20 --pratinjau cek.png
```

- Memakai Robust Video Matting (RVM) lewat torch hub. RVM berlisensi **GPL-3.0** dan tidak dibundel di
  skill ini; skrip memanggil model yang dipasang user sendiri. Sebutkan ini ke user saat pertama memakai.
- Jalankan **hanya pada rentang yang memakai objek**, bukan seluruh video — di CPU prosesnya sekitar
  8 fps untuk 720p. Skrip ikut memproses beberapa frame sebelum `--mulai` lalu membuangnya, karena RVM
  butuh pemanasan agar tepinya stabil.
- Keluarannya WebM VP9 ber-alpha, mulai tepat di `--mulai`, ukuran dan fps sama dengan sumber.
  Dipasang di timeline pada detik yang sama (`subjek(src, at, dur)` di starter).
- **Periksa `--pratinjau`** (potongan di atas latar magenta): rambut, tangan, kursi, mikrofon. RVM
  kadang menganggap kursi atau benda yang dipegang sebagai bagian orangnya.

### Aturan supaya efeknya meyakinkan

- **Objek harus bersinggungan dengan siluet.** Letakkan sehingga kepala atau bahu menutupi sebagian
  objeknya. Objek yang melayang jauh dari orang hanyalah tempelan biasa — tidak butuh teknik ini.
  Ukur siluetnya dari gambar `--pratinjau`, bukan ditebak.
- **Kamera harus diam.** Objek tidak ikut bergerak bila kamera goyang; teknik ini ditolak untuk
  rekaman handheld (periksa dari potret di beberapa detik: tepi dinding dan benda latar tidak bergeser).
- **Samakan objek dengan ruangan:** sedikit lembut bila latarnya lembut, terangnya diturunkan sedikit,
  bayangan tipis saja. Gambar hasil generate diminta dalam satu resep gaya, dengan arah cahaya yang
  sama dengan rekaman, lalu latarnya dihapus.
- **Masuk dari balik badan** terasa paling dalam: objek naik dari balik bahu, atau huruf tulisan
  besar naik dari bawah. Posisi awal yang "tersembunyi di balik bahu" tetap bisa menyembul di luar
  siluet — jadi objek **tidak terlihat sampai detik masuknya** (set opacity pada detik itu), jangan
  mengandalkan tertutup badan.
- **Tulisan besar di belakang kepala** menggantikan frasa caption yang sama pada rentangnya (daftarkan
  rentangnya supaya caption melewatinya); gayanya tetap gaya caption proyek, hanya lebih besar.
- **Bawaan, bukan tambahan.** Bila kamera diam, objek di belakang orang termasuk dalam rancangan sejak
  versi pertama — 3–5 momen per menit, tiap momen sepanjang satu kalimat dan muncul di kata
  kuncinya. Video tanpa objek di belakang orang padahal kameranya diam adalah versi yang belum selesai.
- **Kelompok foto penghias:** 3–4 foto satu resep gaya sebagai persegi panjang membulat di belakang
  orang, masuk satu per satu di kata berurutan, sebagian tertutup kepala dan bahu (memang penghias),
  keluar berurutan tepat sebelum kata kunci berikutnya, lalu digantikan judul besar di posisi yang sama.
- **Kalimat perbandingan** ("bukan A, tapi B"): dua benda konkret di kiri dan kanan kepala dengan
  penanda yang berlawanan (silang pada A, centang atau pendar pada B), muncul tepat di kata masing-masing.
  Jangan diterjemahkan menjadi adegan motion graphic kecil di ruang kosong — itu terbaca sebagai
  miniatur yang tidak jelas.
- Objek keluar sebelum kalimat berikutnya atau sebelum b-roll penuh masuk.

### Batas yang perlu disadari

- Saat pratinjau diputar, dua video bisa berselisih satu frame dan terlihat sebagai garis tipis di tepi
  badan. Sinkron dipersempit untuk klip potongan orang, dan saat export tiap frame ditunggu sampai
  tepat, jadi MP4-nya presisi.
- WebM ber-alpha diputar di Chrome/Edge (dan puppeteer untuk export), **tidak di Safari**.

## Grafis yang besar dijadikan b-roll, bukan ditempel di atas wajah

Grafis **tidak bisa berada di belakang orangnya** tanpa versi potongan (PNG/alpha) dari user.
Maka aturannya:

- elemen kecil (chip, angka, garis penunjuk) boleh menempel di area kosong hasil pemeriksaan
  tahap 1 — di atas kepala, di sisi berlawanan arah pandang, atau di bawah;
- **apa pun yang lebih besar dari itu dijadikan b-roll penuh layar.** Menempelkan gambar besar di
  atas rekaman selalu menabrak wajah atau tangan;
- sepanjang video harus ada **beberapa bagian yang tidak menampilkan wajah**. Video yang isinya
  wajah terus dari awal sampai akhir terasa panjang walau captionnya rapi;
- bila b-roll butuh penanda (lingkaran pada bagian tertentu), ukur posisinya dari gambar itu
  sendiri, taruh di pembungkus yang sama, dan geser sedikit framenya ke arah yang sedang dibahas —
  penanda yang menempel di tepi frame terlihat seperti kesalahan.

## Buka dengan wajah, jangan langsung b-roll

Beberapa detik pertama dipakai penonton untuk tahu **siapa yang bicara**. Membuka video langsung
dengan grafik membuat suara terdengar seperti narasi tanpa pemilik. Biarkan satu sampai dua kalimat
pertama tampil di wajah, baru masuk b-roll. Penutup juga enak dikembalikan ke wajah, kecuali
kalimat terakhirnya memang butuh grafik.

## Isi b-roll: jenisnya dipilih per kalimat

B-roll tidak harus motion graphic. Jenisnya dipilih dari **apa yang dikatakan kalimat itu**, dan satu
video boleh memakai beberapa jenis selama gaya visualnya satu keluarga:

| Jenis | Kapan cocok | Catatan |
|---|---|---|
| **Motion graphic** | angka, perbandingan, proses, urutan — hal yang harus *dijelaskan* | bergerak mengikuti kata: angka naik saat disebut, bentuk berubah saat kata kerjanya jatuh. Gaya render dipilih dari menu di bawah |
| **Teks saja** | kalimat pukulan, penegasan, kutipan pendek — hal yang harus *dirasakan* | latar polos dari palet proyek, kata muncul satu per satu tepat pada waktu ucapannya; satu kata atau frasa pendek per ketukan, besar dan di tengah. Pergantian latar antarkata boleh dipakai sebagai ritme, hemat |
| **Foto** | benda, tempat, orang, suasana yang perlu terlihat nyata | satu foto dengan gerak pelan, atau beberapa foto yang **masuk bertahap** membentuk susunan sambil kata-kata muncul di atasnya |
| **Footage video** | tindakan, suasana, detail yang hidup (tangan bekerja, jalanan, close-up) | klip diikat ke timeline dengan `clip()`; boleh diberi teks atau elemen grafis di atasnya. Dari user, digenerate lewat MCP video bila tersedia, atau stok berlisensi |
| **Bukti sumber** | klaim berangka, kutipan berita/data | tangkapan layar halaman aslinya (bagian di bawah) |
| **Foto beranimasi** | penjelasan atau cerita panjang yang butuh banyak benda, tempat, dan kejadian konkret | rangkaian adegan foto yang digerakkan dari dalam, terasa seperti video — hanya bila ada pembuat gambar (lihat bagian di bawah) |

Aturannya:

- Pilih dari makna kalimat, **bukan** memakai jenis yang sama untuk semua b-roll.
- Foto dan footage harus **cocok spesifik dengan kalimatnya**. Stok generik yang cuma "berhubungan"
  lebih buruk daripada teks saja.
- Semua jenis tetap tunduk pada batas kalimat utuh, jeda sebelum potongan, dan caption mati selama
  b-roll. Pada b-roll teks saja, teks b-roll itulah pengganti caption — jangan ditumpuk dua.
- Foto dan footage dalam satu video diperlakukan sama (warna, kontras, saturasi disamakan) supaya
  tidak terasa dari dunia yang berbeda.

### Foto beranimasi: rangkaian adegan yang terasa seperti video

Untuk bagian ucapan yang panjang dan konkret — proses di dalam tubuh, kejadian di sebuah tempat,
sebab lalu akibat — b-roll bisa berupa **rangkaian adegan foto** yang masing-masing digerakkan dari
dalam, sehingga hasilnya terasa seperti footage, bukan slide. Ini berbeda dari explainer panggung:
tidak ada satu dunia yang dijelajahi kamera ke kiri dan kanan; tiap adegan adalah **satu foto penuh
layar** dengan gerak di dalamnya, dan adegan berganti dengan potongan.

**Hanya bila ada pembuat gambar** (MCP gambar seperti Higgsfield, atau alat lain yang tersambung) atau
user menyediakan asetnya. Tanpa itu jangan dipaksakan — pakai jenis b-roll lain.

**Intinya adalah objek terpisah yang dianimasikan**, bukan gerak kamera. Satu adegan tidak dibuat
sebagai satu foto utuh lalu di-zoom atau digoyang; adegan **dirakit** dari latar kosong dan objek-objek
yang dibuat terpisah, latarnya dihapus, lalu masing-masing digerakkan sesuai aksinya. Contoh: untuk
"jalanan macet", buat latar jalan kosong, tiga mobil terpisah yang latarnya dihapus lalu dianimasikan
melaju dengan kecepatan berbeda, dan asap knalpot sebagai gambar terpisah bila perlu. Dorongan kamera
atau goyangan hanya pelengkap.

Susunan satu adegan:

- **Latar kosong**: tempat atau suasana **tanpa** objek utamanya, rasio sama dengan video.
- **Objek utama sebagai gambar terpisah**, latarnya dihapus: orang, kendaraan, hewan, benda — tiap
  objek satu gambar, supaya bisa bergerak sendiri-sendiri. Objek yang sama boleh dipakai berulang
  (dicerminkan, beda ukuran) untuk kerumunan atau barisan.
- **Gerak sesuai aksinya**: berjalan masuk dari tepi (geser + ayunan kecil), terbang melintas,
  jatuh, dituang, muncul dari balik objek lain, digantikan objek lain di posisi yang sama.
- **Efek juga objek**: peluru, asap, partikel, ikon (hati, suka, notifikasi) dibuat sebagai gambar
  terpisah yang latarnya dihapus, lalu diperbanyak dan digerakkan.
- **Entitas yang disebut kalimat tampil**: bila kalimat menyebut pelaku ("bot", "robot", "penjual",
  "pemerintah"), pelaku itu hadir sebagai objek di adegan — bukan hanya sebagai label teks.
- **Perubahan keadaan**: dua atau tiga gambar benda yang sama dalam keadaan berbeda (utuh → rusak,
  segar → layu, kosong → penuh), disilangkan pelan sehingga terbaca sebagai benda yang berubah.
- **Kamera**: dorongan pelan atau pindah ukuran shot ke benda yang sedang disebut; lapisan depan dan
  latar boleh bergeser dengan kecepatan berbeda.
- **Grafis di atasnya** bila kalimat membutuhkannya: penanda tempat, angka yang naik, label singkat,
  tanda silang — dalam gaya caption proyek.

Rangkaian adegan:

- Adegan berganti tiap **1,5–3 detik** mengikuti kalimat, tetapi **rentang b-roll-nya panjang** —
  banyak kalimat tanpa kembali ke wajah.
- Adegan disambung oleh **benda yang sama** (estafet benda): benda yang ada di akhir satu adegan muncul
  lagi di adegan berikutnya, atau pindah dari satu tempat ke tempat lain. Potongannya terasa seperti
  kelanjutan, bukan pergantian slide.
- **Masuk dari wajah**: benda pertama muncul di depan pembicara dan membesar sampai mengisi frame, lalu
  menjadi adegan pertama. **Kembali ke wajah** di titik balik atau penutup dengan potongan bersih.
- **Satu resep gaya untuk semua gambar** (sudut pandang, cahaya, palet, tingkat realisme), dan benda
  atau tokoh yang muncul berulang dibuat dari gambar acuan yang sama supaya identitasnya konsisten.
- Orang di dalam foto ditampilkan apa adanya, **tanpa tempelan dekoratif** — gaya tetap netral kecuali
  user meminta gaya tertentu.

Rencanakan jumlah gambarnya di rancangan (latar kosong + objek terpisah + efek + keadaan) beserta
penghapusan latarnya, karena setiap gambar memakai kredit pembuat gambar. Sebutkan perkiraannya ke
user sebelum membuat. Pembuat gambar sering membatasi jumlah permintaan bersamaan — kirim bergelombang
(±5 sekaligus) dan kirim ulang yang tertolak.

### Gaya render motion graphic: dipilih dari tema, bukan garis bawaan

Untuk b-roll jenis motion graphic, skill ini punya banyak gaya render; pakai **salah satunya**, dipilih dari topik
dan suasana rekaman, lalu ditulis beserta alasannya di rancangan. **Tidak ada gaya bawaan.** Gaya
garis (kontur saja) hanyalah satu pilihan di menu — kalau semua video keluar sebagai garis, itu
tanda gaya tidak dipilih, hanya disalin.

| Gaya | Rujukan | Terasa | Cocok untuk |
|---|---|---|---|
| Flat berisi (bidang warna penuh, tanpa kontur) | `techniques.md` §7e | bersih, cepat terbaca | data, tips, edukasi |
| Clay / lembut membulat | `techniques.md` §7e | ramah, hangat | gaya hidup, anak, makanan |
| Glossy / kaca | `techniques.md` §7e | modern, premium | teknologi, produk, keuangan |
| Isometrik | `techniques.md` §7e | sistematis, "cara kerja" | proses, alur, infrastruktur |
| Jurnalisme / kartu data | `explainer.md` + `starter-explainer-jurnalisme.html` | serius, bisa dipercaya | berita, statistik, isu publik |
| Katalog / tempel foto | `explainer.md` + `starter-explainer-katalog.html` | nyata, konkret | produk, perbandingan barang |
| Kartun / karakter | `explainer.md`, `kartun-panggung.md` | ringan, bercerita | cerita, analogi, humor |
| Sketsa tangan | `explainer.md` + `starter-explainer-sketsa.html` | personal, sedang berpikir | penjelasan konsep, opini |
| Garis 2D (kontur) | `garis-2d.md` | tenang, puitis | motivasi, refleksi |

Aturannya:

- **Satu keluarga gaya per video.** Semua panel b-roll dalam satu video memakai gaya yang sama;
  yang berganti isinya, bukan gayanya.
- Gaya b-roll dan gaya caption harus **terasa satu dunia** (rona aksen sama, kepadatan sama).
- Gaya berisi (flat, clay, glossy, isometrik) memakai **bidang terisi** sebagai bentuk utama; kontur
  hanya pelengkap. Jangan diam-diam kembali ke garis karena lebih mudah digambar.
- Hukum panel yang lain tetap berlaku di gaya apa pun: terang panel mengikuti rekaman, aksen hanya
  untuk yang sedang dibicarakan, tanpa label sudut/baris kaki, gerak berhenti sebelum potongan.

### Menyusun panel motion graphic

- Satu panel = satu gagasan. Bangun dari elemen yang **berubah**, bukan ilustrasi statis.
- Caption mati selama b-roll, jadi panel memakai lebar penuh; label pendek di dalam panel (2–3 kata)
  menggantikan caption.

### Kamera di dalam b-roll: wajib hidup

Aturan zoom pendek-lalu-diam **hanya berlaku untuk lapisan video rekaman**. Panel b-roll adalah
grafis: kameranya boleh terus bergerak sepanjang panel, dan panel yang kameranya diam terasa seperti
slide. Setiap panel
b-roll punya gerak kamera sendiri, dipilih dari:

- **Dorongan pelan** sepanjang panel (skala ±1,00 → 1,06) sebagai dasar minimal;
- **Pindah ukuran shot ke elemen yang sedang disebut** (`techniques.md` §3b): mulai lebar, lalu
  mendekat ke angka atau benda saat katanya jatuh;
- **Geser mengikuti urutan**: elemen yang muncul satu per satu diikuti kamera, bukan semuanya sudah
  terlihat di satu bidang tetap;
- **Paralaks**: latar, bidang tengah, dan elemen depan bergerak dengan kecepatan berbeda.

Kamera ikut hukum jeda cerna: geraknya **selesai bersama keadaan akhir panel**, lalu diam sampai
potongan. Kamera dipasang pada wadah isi panel (rig panel), bukan pada lapisan video.

## Warna lahir dari rekaman, bukan dari kebiasaan

Tanpa arahan warna, AI cenderung kembali ke palet yang sama di setiap proyek — hasilnya semua video
terlihat seperti satu template, apa pun rekamannya. Karena itu starter sengaja **abu-abu netral**:
nilai bawaannya bukan untuk dipakai, dan tidak boleh diganti dengan warna favorit.

Urutan sumber warna:

1. **Brand dari user** — kalau ada, itu yang dipakai.
2. **Rekaman** — `scripts/palet-dari-rekaman.py`. Aksen diambil dari benda yang memang terlihat di
   frame, jadi grafisnya terasa satu dunia dengan orangnya.
3. **Topik** — bila skrip melaporkan tidak ada warna menonjol, **atau** warna yang ada sekeluarga
   dengan dinding. Pilih rona yang punya alasan dari isi pembicaraan (rona yang diasosiasikan dengan
   topiknya), **tulis alasannya di brief**, dan sebutkan ke user dalam satu kalimat.

**Aksen tidak boleh sekeluarga rona dengan dinding.** Teks penekanan dan caption paling sering tampil
di atas dinding; aksen biru di dinding biru-abu tidak terbaca walau kontras terangnya cukup. Skrip
sudah membuang kandidat yang dekat rona dinding; tetap periksa: jarak rona ≥ 60° dari dinding, atau
dinding netral (saturasi ≤ 2 %).

Aturan yang tidak ditawar:

- **Caption dan panel memakai rona aksen yang sama.** Apa pun perlakuan kata kuncinya (blok, isi,
  gradien, tepi), warnanya dibentuk dari aksen itu, bukan dari pasangan warna yang lain.
- **Jangan memakai warna proyek sebelumnya atau contoh di skill ini** sebagai titik awal. Dua video
  dengan rekaman berbeda semestinya keluar dengan palet berbeda.
- **Kulit bukan sumber aksen.** Rona wajah hampir selalu jingga kecokelatan; mengambil aksen dari
  situ membuat semua video jatuh ke warna yang sama.
- Aksen harus punya kontras minimal 3:1 terhadap latar panel (skrip sudah menyesuaikan terangnya
  tanpa mengubah rona).

## Terang panel disamakan dengan terang rekaman

Potongan ke b-roll terasa halus bila **tingkat terangnya sepadan** dengan rekaman. Rekaman yang
diambil di ruang terang lalu dipotong ke panel gelap membuat layar berkedip tiap potongan, dan mata
penonton harus menyesuaikan dua kali per b-roll. Jadi: rekaman terang → panel berlatar terang;
rekaman gelap → panel berlatar gelap. Periksa dengan memotret satu frame wajah dan satu frame
panel, lalu bandingkan berdampingan — bukan dengan menebak dari kode warna.

Konsekuensinya, **palet panel dipisahkan dari palet caption**. Caption hidup di atas rekaman
(perlu teks terang + bayangan), panel hidup di atas latarnya sendiri. Simpan dua kelompok token
yang berbeda dan jangan memakai token caption di dalam panel.

Susunan yang terbukti untuk panel terang:

| Peran | Dipakai untuk |
|---|---|
| Latar | dari warna netral latar rekaman (dinding/ruangan), dibuat sangat terang atau sangat gelap; satu bidang rata, boleh berserat halus |
| Tinta | angka besar, garis bentuk, tanda silang — kontras tinggi terhadap latar |
| Tinta samar | rangka/bayangan bentuk, bagian yang sudah habis terpakai |
| Aksen | **hanya bagian yang sedang dibicarakan** — satu warna, hemat |

Aturan warna yang penting: aksen bukan hiasan. Kalau semua bentuk diberi aksen, tidak ada lagi yang
menonjol. Yang menjadi subjek kalimat diberi aksen; sisanya tinta atau rangka saja. Semua nilainya
tetap **token**, bukan kode warna yang ditulis langsung di tiap bentuk.

## Yang membuat panel terasa seperti slide presentasi

Panel bisa bagus tapi tetap salah rasa. Tanda-tandanya, dan semuanya **dilarang**:

- **Label di sudut atas** (kata kunci kecil, huruf kapital, "DATA", "FAKTA") — ini kepala slide.
- **Penomoran bab** ("01", "STEP 1", "BAGIAN 2") — video pendek tidak punya bab.
- **Garis pembingkai** di bawah judul atau di atas baris kaki — itu tata letak halaman cetak.
- **Baris kaki** yang tetap di dasar frame sepanjang panel.
- **Judul panel** yang mengulang apa yang sedang diucapkan — suaranya sudah mengatakannya.

Penggantinya: **grafiknya sendiri yang jadi judul.** Angka dibuat sebesar sepertiga tinggi frame,
label pendek ditaruh menempel pada bentuk yang dijelaskan (bukan di tepi frame), dan kata penting
di dalam label ditandai dengan **sapuan aksen di bawah kata**, bukan dengan kotak label.

Keterangan sumber adalah pengecualian yang sempit: ia boleh muncul, tapi **menempel tepat di bawah
kartu tangkapan layar** seperti keterangan foto, berukuran kecil dan samar — bukan baris kaki yang
melayang di dasar frame.

## B-roll bukti: tangkapan layar sumber aslinya

Kalau kalimatnya mengutip data, survei, berita, atau harga, **carikan halaman sumbernya dan
tampilkan tangkapan layarnya** — sama seperti explainer jurnalistik. Ini yang membuat klaim terasa
punya dasar, dan penonton bisa memeriksa sendiri.

Cara yang terbukti:

1. Cari halaman sumbernya, pastikan isinya memang memuat angka yang disebut.
2. Ambil tangkapan layar halaman dengan peramban tanpa tampilan (puppeteer): viewport tinggi
   (mis. 1280×1700, skala 1,4), tunggu halaman tenang beberapa detik, lalu potret.
3. **Jangan memotong hanya judulnya.** Sertakan isi halaman di bawahnya — foto, badan artikel,
   sub-judul — walau tidak semuanya terbaca. Halaman yang terlihat utuh jauh lebih meyakinkan
   daripada potongan judul saja.
4. Tampilkan sebagai kartu di tengah frame. Kalau isinya sudah muat di kartu, **jangan digulir** —
   menggulir ke atas justru menyembunyikan judul dan nama situsnya, padahal itu yang membuat sumbernya
   dipercaya. Cukup dorongan skala halus (0,985 → 1,0) supaya kartunya tidak terasa mati.
5. **Sorot baris yang memuat angkanya** dengan blok warna aksen. Posisi barisnya **diukur dari
   gambarnya**, bukan ditebak: cari baris teks lewat kepadatan piksel gelap per baris, lalu pakai
   persentasenya. Menebak hampir selalu meleset satu baris, dan yang tersorot jadi kalimat lain.
6. Beri label sumber kecil di bawah kartu (nama situsnya). Sebutkan juga ke user sumber yang dipakai
   supaya bisa dia periksa.

Batasnya tetap: jangan menampilkan halaman berbayar/di balik login, jangan memakai materi brand lain
sebagai hiasan, dan kalau user tidak mau sumbernya tampil, ganti dengan grafik angka biasa.

## Sumber foto dan footage

1. **Aset milik user** — paling aman, minta dulu.
2. **Digenerate** lewat MCP gambar atau video bila tersedia (panduan foto ada di `opener-konsep.md`).
   Untuk b-roll satu video, tulis **satu resep gaya** dan pakai untuk semua gambar dan klip: sudut
   pandang, palet, jenis render, pencahayaan, plus larangan "tanpa teks, tanpa logo". Tanpa itu tiap
   gambar datang dari dunia yang berbeda. Rasio disamakan dengan videonya. Klip video hasil generate
   dipotong seperlunya dan fps-nya disamakan dengan sumber sebelum dipakai.
3. **Diambil dari internet** — hanya bila user memintanya dan menyetujui sumbernya; catat sumber
   dan lisensinya di catatan proyek. Jangan menyertakan logo atau materi brand pihak lain tanpa
   izin, dan jangan memakai wajah orang lain tanpa alasan yang jelas.

Grafis buatan sendiri (kartu, angka, bentuk dalam gaya render yang dipilih) sering lebih cocok
daripada foto tempelan — lihat menu "Gaya render b-roll" di atas.

## Efek suara (SFX)

Efek suara membuat grafis terasa punya bobot: judul "jatuh", objek "melesat", transisi "menyala".
SFX **disintesis sendiri** dengan `scripts/sfx.py` — deterministik, tanpa berkas unduhan, tanpa
lisensi pihak lain. (Model audio generatif yang tersedia umumnya hanya untuk suara ucapan; jangan
memakai model suara ucapan sebagai pengganti SFX.)

### Bunyi mengikuti kejadian visual

| Kejadian visual | Suara | Keras (db cue) |
|---|---|---|
| Light leak / film burn | `bakar` (sapuan + kilau + dentum lembut di puncak), `arah` mengikuti arah sapuan | -14..-16 |
| Judul besar / label paling penting | `hantam` | -18..-20 |
| Judul biasa, label, butir yang muncul | `pop` | -17..-19 |
| Objek masuk/keluar, ponsel naik, kartu, pergantian panel | `whoosh-pendek`; objek besar yang berjalan jauh: `whoosh` | -20..-26 |
| Deretan item (komentar, hasil pencarian), penghitung angka | `tik` dengan `ulang`/`jarak` | -22..-27 |
| Objek digantikan, layar berkedip/rusak | `glitch` | -22..-24 |
| Penanda/sorotan pada bukti | `ding` | -24..-26 |
| Angka yang melonjak lama | `naik` (dur = lama lonjakan) | -22..-25 |
| Zoom halus | `swell`, nyaris tak terdengar | -22..-24 |
| Benda di layar yang punya bunyi sendiri (monitor detak jantung) | `bip`, `flatline` | -24..-26 |

- **Tidak semua gerak berbunyi.** Caption per kata tidak diberi suara; deretan benda yang sama boleh
  memakai satu bunyi berulang dengan `acak_nada` supaya tidak terdengar seperti mesin.
- **`t` adalah detik kejadian visualnya**: whoosh memuncak di `t`, pop/hantam/tik berbunyi tepat di `t`.
  Untuk objek yang meluncur 0,5 dtk, `t` ≈ detik mulai + 0,1–0,15 (saat geraknya paling cepat).
- **Arah dan posisi**: `arah` untuk sapuan yang bergerak (kiri→kanan = 1), `pan` untuk benda di sisi frame.
- **SFX duduk di bawah suara orang**: rata-rata ±8–12 dB lebih pelan dari ucapan di detik yang sama.
  Bunyi keras (`bakar`, `hantam`) diletakkan di jeda atau awal kalimat, bukan menimpa kata kunci.
  Ukur, jangan menebak: `python scripts/sfx.py ukur sfx.json sfx.wav sumber-potong.mp4` membandingkan
  keras SFX dan ucapan per cue; atur `master` dulu (sekali geser untuk semua), baru `db` per cue.

### Alur

```
python scripts/sfx.py pustaka aset/sfx                      # dengarkan semua suara (opsional)
python scripts/sfx.py campur sfx.json sfx.wav               # trek SFX untuk pratinjau
python scripts/sfx.py campur sfx.json audio-akhir.wav --gabung sumber-potong.mp4   # trek akhir untuk MP4
```

`sfx.json` berisi `durasi`, `master`, dan daftar cue (format lengkap di kepala skrip). Pratinjau
memutar `sfx.wav` lewat `<audio id="sfx">` yang dijaga sinkron bersama audio rekaman — starter sudah
menyiapkannya; biarkan `src`-nya kosong bila tidak memakai SFX. Setiap kali waktu grafis bergeser,
cue yang bersangkutan ikut digeser dan trek dicampur ulang (±1 detik).

## Hasil ke CapCut desktop (tiap elemen di track sendiri, memakai komponen CapCut)

Bila hasilnya disusun ke CapCut, overlay di bagian **wajah** dibuat dari komponen CapCut sendiri, bukan video render,
supaya user bisa terus mengeditnya:
- judul/label = **teks CapCut** dengan font katalog dan animasi In/Out katalog;
- objek, efek cahaya (pendar, kerucut, kolam cahaya), coretan, bingkai viewfinder, light leak = **gambar PNG**
  (latar transparan) yang digerakkan dengan **keyframe CapCut** (posisi, skala, opacity) atau animasi katalog;
- zoom halus = keyframe pada klip rekaman; elemen yang menempel di dinding diberi zoom yang sama;
- caption = teks CapCut; SFX = satu klip audio per bunyi.
Video render hanya untuk **b-roll penuh layar** (denah, grafik). Halaman HTML tetap berguna sebagai pratinjau dan
untuk memotret PNG (bingkai, panel) dengan latar transparan. Prinsipnya: setiap komponen yang bisa dipisah dipasang
sebagai komponen CapCut di track sendiri. Tabel pemetaan, ukuran PNG/teks (terbukti), dan urutan lapisan ada di
`bang-capcut` SKILL.md bagian "Komponen bawaan CapCut" dan "Satuan dan koordinat". Alatnya `capcut_add_overlays.py`:
spec JSON berisi elemen PNG dan teks dengan keyframe, ikut zoom, Screen, dan di belakang orang. Pratinjaunya
`capcut_preview.py`.

Susun dengan skill **bang-capcut** (skill terpisah, bila terpasang). Jebakan yang umum (rincian di `bang-capcut/references/format-draft.md`
§6, §7, §10):
- keyframe CapCut memakai **waktu sumber**: salinan klip untuk "potongan orang" (remove background CapCut,
  `matting.flag 3`) yang mulai dari tengah file harus diberi `source.start + waktu lokal`, kalau tidak ia diam
  sementara klip di bawahnya di-zoom dan wajahnya menumpuk;
- awal klip dibulatkan CapCut ke kisi frame project: tempatkan lapisan pada kelipatan `1/fps`.

## Export: gambar dari browser, audio dari sumber

**Hanya bila user meminta MP4.** Sebelum itu, hasil yang diserahkan adalah pratinjau HTML.

```
node scripts/export-frames.mjs                       # frame demi frame, klip video ikut ditunggu
ffmpeg -framerate 30 -i frames/f%05d.png -i sumber-potong.mp4 \
       -map 0:v -map 1:a -c:v libx264 -crf 16 -pix_fmt yuv420p -c:a aac -shortest hasil.mp4
# dengan efek suara: ganti sumber-potong.mp4 dengan audio-akhir.wav (hasil sfx.py campur --gabung)
```

- **Video harus benar-benar bisa di-seek.** Jalankan snapshot/export lewat `file://`, atau lewat
  `scripts/serve.py` (mendukung HTTP Range). Server statis biasa tanpa Range — termasuk
  `python -m http.server` — membuat seek kembali ke 0: gambar video diam sementara grafis bergerak.
  Pratinjau di browser bisa menyembunyikan masalah ini karena videonya sudah ter-buffer saat diputar.
- **fps frame harus sama dengan fps sumber.** Kalau beda, gambar dan suara melenceng makin jauh
  ke belakang.
- Jalankan `export-frames.mjs` dari folder yang punya puppeteer terpasang (`npm i puppeteer`),
  bukan dari folder skill.
- Ukuran frame mengikuti `OPENER.W/H` halaman, jadi proyek 9:16 keluar 9:16. `SCALE=0.5` berguna
  untuk pratinjau cepat; final pakai `SCALE=1`.
- Audio diambil dari berkas sumber hasil potong (atau `audio-akhir.wav` bila memakai SFX), bukan
  dari browser.
- Tanpa ffmpeg: rekam layar (bisa drop frame) — lihat bagian ffmpeg di SKILL.md.

## Batas yang disebutkan ke user di awal

- Objek di belakang orang butuh torch + model RVM (GPL-3.0, dipasang user) dan kamera yang diam;
  rekaman handheld tidak bisa.
- Tidak ada pelacakan wajah: zoom ditulis pada waktu tertentu dengan titik putar tetap, bukan
  mengikuti wajah.
- Transkrip otomatis bisa salah pada nama/istilah — perlu diperiksa.
- Rekaman panjang mahal untuk diekspor: 1 menit ≈ 1.800 frame.
- Yang dikerjakan skill ini adalah **lapisan visual**; perbaikan audio (denoise, level, musik)
  dikerjakan dengan ffmpeg atau alat audio, bukan di browser.

## Checklist sebelum menyerahkan

- [ ] Caption di dalam area aman (20 % kiri/kanan/bawah), tidak menutup mulut/dagu, maksimal
      5 kata per frasa, satu kata kunci per frasa. Grafik b-roll boleh lebar penuh.
- [ ] Alat (Python, ffmpeg, Whisper, Pillow, Node+puppeteer) sudah dicek di awal; yang belum ada
      sudah disarankan untuk dipasang.
- [ ] Rancangan + transkrip lengkap sudah dikirim dan DISETUJUI user sebelum HTML disusun;
      koreksi transkrip dari user sudah masuk ke `WORDS`.
- [ ] Yang diserahkan pratinjau HTML; MP4 hanya bila diminta.
- [ ] Baris caption tanpa kotak/pil latar (kecuali diminta); terbaca di bagian rekaman yang paling terang.
- [ ] Perlakuan kata kunci dipilih dari menu berdasarkan tema, alasannya tertulis di rancangan.
- [ ] Posisi caption dipilih dari peta ruang kosong (bawah / tengah / samping), tidak menutup mata
      dan mulut di detik mana pun yang dipotret.
- [ ] Jenis b-roll dipilih per kalimat (motion graphic / teks saja / foto / footage / bukti), bukan
      satu jenis untuk semua; foto dan footage cocok spesifik dengan kalimatnya.
- [ ] Gaya render b-roll dipilih dari menu berdasarkan tema (bukan garis sebagai bawaan), satu
      keluarga gaya untuk semua panel, alasannya tertulis di rancangan.
- [ ] Semua teks (subtitle, judul, label b-roll, label sumber, angka) berakhir di atas 75 % tinggi frame
      pada video portrait.
- [ ] Judul/label bergaya berbeda dari subtitle, berkapitalisasi judul sesuai kaidah bahasa, dan terlihat
      ≥ 1,5–2 dtk sebelum adegan berganti.
- [ ] Caption dan teks penekanan tanpa glow, tanpa stroke/outline, tanpa bayangan berlapis (kecuali
      user minta); keterbacaan dari warna kontras dan posisi di area tenang.
- [ ] Caption bawah dan teks penekanan memakai gaya yang sama (hanya ukuran
      dan posisi yang berbeda).
- [ ] Sisipan motion graphic (bila dipakai): letak dipilih dari frame, tidak menutup mata/mulut, satu
      sisipan per gagasan dengan keadaan yang berubah mengikuti kata, gaya dirancang untuk proyek ini.
- [ ] Objek di belakang orang: bawaan bila kamera diam (3–5 per menit), bersinggungan dengan siluet,
      tidak terlihat sebelum detik masuknya, potongan orang diperiksa lewat `--pratinjau`.
- [ ] Kepadatan versi pertama sudah dihitung (teks penekanan 6–10/menit, objek belakang 3–5,
      caption tiga bentuk) — tidak ada kolom yang kosong.
- [ ] Panjang dan jumlah b-roll ditentukan isi: satu sampai banyak kalimat utuh per rentang; bagian
      penjelasan condong ke b-roll panjang, bagian pendapat/titik balik/ajakan condong ke wajah.
- [ ] Tidak ada bolak-balik wajah/b-roll: b-roll ≥ 4 dtk, wajah di antara dua b-roll ≥ 3 dtk;
      kalimat pengantar butir daftar masuk ke b-roll butirnya.
- [ ] Light leak/film burn: kilasan singkat (±0,6–0,8 dtk) dari 3–4 bidang cahaya yang masuk
      BERGANTIAN, kilasan menutup frame dan potongan terjadi di puncaknya; hanya di pergantian
      bagian (1–3 per menit), tidak di zoom atau tiap potongan.
- [ ] Caption memakai sans standar berwarna putih (gelap hanya bila diminta); video portrait tanpa teks
      di samping kepala kecuali di-reframe.
- [ ] Foto beranimasi dirakit dari latar kosong + objek terpisah yang latarnya dihapus dan dianimasikan
      sesuai aksinya; pelaku yang disebut kalimat hadir sebagai objek.
- [ ] Aksen tidak sekeluarga rona dengan dinding (jarak rona ≥ 60° atau dinding netral).
- [ ] Efek suara (bila dipakai): mengikuti kejadian visual, bukan tiap kata; ±8–12 dB di bawah suara
      orang (diukur per cue); pratinjau memutar `sfx.wav` sinkron dengan rekaman.
- [ ] Setelah HTML jadi, server pratinjau dijalankan dan halaman dibuka tanpa diminta.
- [ ] Tidak ada blur di mode ini: frame di awal, tengah, dan akhir tiap zoom sama-sama tajam; caption
      masuk tanpa motion blur.
- [ ] Setiap panel b-roll punya gerak kamera (dorongan, pindah ukuran shot, geser, atau paralaks)
      yang selesai sebelum potongan.
- [ ] Rekaman landscape: teks penekanan di samping kepala dipakai bila ada dinding kosong (subjek di
      tengah pun), caption bawah ±60 % lebar; layar terbagi dipertimbangkan untuk kalimat penjelasan.
- [ ] Jeda hanya dipotong bila user setuju; jeda yang disengaja dibiarkan.
- [ ] Seluruh transkrip mentah sudah DIBACA untuk mencari bagian yang tidak nyambung; rekomendasi
      (atau "tidak ada yang perlu dibuang") dikirim di rancangan beserta bunyi kalimat sesudah dipotong;
      hanya bagian yang dipilih user yang dipotong.
- [ ] Video dibuka dengan wajah, bukan dengan b-roll.
- [ ] Warna berasal dari brand, rekaman (`palet-dari-rekaman.py`), atau topik dengan alasan tertulis —
      bukan dari kebiasaan atau proyek sebelumnya; asal warnanya disebutkan ke user.
- [ ] Caption dan panel b-roll memakai rona aksen yang sama.
- [ ] Terang panel sepadan dengan terang rekaman (dibandingkan lewat potret, bukan ditebak).
- [ ] Tidak ada label sudut, penomoran bab, garis pembingkai, baris kaki, atau judul panel.
- [ ] Aksen hanya pada bagian yang sedang dibicarakan, bukan pada semua bentuk.
- [ ] Klaim berangka punya b-roll bukti (tangkapan layar sumber) bila sumbernya bisa didapat.
- [ ] Tidak ada b-roll yang mulai/berhenti di tengah kalimat.
- [ ] Tiap panel menahan keadaan akhirnya ≈ 0,4 dtk sebelum potongan.
- [ ] Caption mati selama b-roll; tiap frasa yang tampil punya satu kata kunci.
- [ ] Zoom halus (0,4–0,6 dtk, ease in-out) dimulai di jeda AWAL kalimat yang ditekankan, lalu diam
      sepanjang kalimat itu (bukan di kata penekanan di tengah kalimat); kembali lebar di jeda sebelum
      kalimat berikutnya; tidak di setiap kalimat; tanpa napas/goyang dan tanpa zoom merayap.
- [ ] B-roll dibuat sebagai motion graphic; gambar hanya dipakai bila memang perlu.
- [ ] Grafis panel tidak menabrak caption — diperiksa lewat potret, bukan ditebak.
- [ ] Grafis tidak menabrak subjek di seluruh durasinya, bukan cuma di frame pertama.
- [ ] Kepadatan grafis wajar (satu elemen baru tiap 2–4 dtk), bukan penuh terus.
- [ ] Audio hasil export sinkron — diperiksa di tiga titik: awal, tengah, akhir.
- [ ] Sumber gambar jelas asalnya dan disetujui user.
