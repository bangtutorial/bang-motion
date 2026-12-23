# Adaptasi native After Effects dari animasi yang disetujui

Baca saat pengguna meminta versi AE yang mengeksplorasi kemampuan AE, bukan sekadar replika HTML. `after-effects.md` tetap menjadi referensi pemetaan dan jebakan API.

## Kunci cerita, pilih ulang cara menggambarnya

Pertahankan identitas karakter yang disetujui, urutan kejadian, timing VO, lokasi fokus, dan transisi yang sudah diterima. HTML dapat menjadi animatic dan sumber data gerak, bukan batas kualitas gambar. Nyatakan mana yang dibangun ulang, mana yang dipertahankan sebagai footage, dan apa yang belum dapat diverifikasi.

Pilih implementasi per objek:

| Elemen | Pilihan native yang berguna |
|---|---|
| Karakter potongan gambar | Bagian karakter dan joint nulls langsung di timeline; precomp hanya bila kebutuhan compositing memang memerlukannya dan sesuai struktur yang diminta |
| Kamera | Root null 2D untuk pan/zoom kartun; kamera AE bila kedalaman 2.5D benar-benar dibutuhkan dan telah diperiksa |
| Air/pipa | Shape paths + Trim Paths untuk pulsa aliran, glow ringan sesuai fungsi, indikator yang mengikuti proses |
| Debu/atmosfer | Partikel shape dengan expression atau efek atmosfer pada sedikit layer; kontrol kepadatan dan kekuatan |
| Cahaya ruangan | Solid/mask feather, Gradient Ramp, blend mode terukur; pertahankan kontras dan warna identitas wajah |
| Lampu, visor, planet | Glow terarah secukupnya; jangan menerapkan bloom ke seluruh gambar atau semua teks |
| Permukaan/props | Shadow, shading atau efek native yang membantu volume, dengan biaya preview yang masuk akal |

Tidak semua efek harus digunakan. Buat kontrol kekuatan FX dan opsi preview ringan. Lindungi sambungan karakter dari efek yang memperlihatkan seam. Jangan memberi kedalaman terpisah pada bagian yang harus menempel pada tanah, cakrawala, atau satu sama lain.

## Implementasi yang dapat dipelihara

- Native rebuild dan bake dapat dicampur: data waktu/pose untuk kesetiaan gerak, layer/shape/effect/expression AE untuk hasil akhir.
- Pisahkan builder/data, aset, dan polish/config. Efek dekoratif yang tidak tersedia boleh dilewati dengan peringatan terinci; kegagalan geometri/asset inti harus dilaporkan sebagai build tidak lengkap.
- Gunakan matchName efek/properti; jangan menebak indeks parameter tanpa pemeriksaan. Referensi property bisa invalid setelah addProperty, jadi ambil ulang bila struktur grup berubah.
- Pakai setParentWithJump untuk menjaga transform lokal. Anchor footage dihitung terhadap ukuran gambar asli; jangan mewariskan faktor resize gambar ke sendi anak.
- Bila memindahkan kamera 2D ke kamera AE, verifikasi pemetaan koordinat secara matematis pada keyframe, termasuk offset transisi. Jangan menumpuk dua transform kamera yang menggandakan zoom.
- Kontrol pose tambahan sebaiknya additive di atas gerak yang sudah diterima; jangan diam-diam mengganti seluruh koreografi.
- Jangan menulis ratusan keyframe Source Text untuk counter atau scramble. Pilih expression atau pergantian aset yang sesuai.

## Penyerahan dan bukti

Sertakan JSX, data, semua aset yang diperlukan, kontrol yang dapat diedit, cara menjalankan, dan catatan font. Bila label di-outline, jelaskan bahwa bentuknya editable tetapi bukan source text biasa.

Larangan pengguna membuka AE tetap berlaku meskipun pengguna meminta versi AE. Berikan builder, jangan mengklaim sudah menghasilkan AEP atau sudah memverifikasi render AE. Pemeriksaan syntax, data, pemetaan kamera, dan preview lokal bukan bukti hasil efek native di host. Setelah pengguna menjalankan script, gunakan log build dan frame dari AE untuk iterasi berikutnya.


## Build kartun yang berhasil: satu timeline, preview ringan

Pola ini menaruh seluruh shot dan bagian karakter langsung dalam satu composition utama, bukan satu precomp per shot. Gunakan bila user ingin satu timeline yang mudah diedit; jangan menganggap semua proyek AE melarang precomp. `dom_build.jsx` menunjukkan pola satu timeline; `ae_build.jsx` berguna untuk pembatasan efek dan trimming, bukan contoh satu comp.

- Beri prefix shot, label warna dan marker agar satu timeline mudah diedit. Batasi inPoint/outPoint setiap layer ke rentang shot dan rentang benar-benar terlihat; matikan visual yang tidak pernah tampil.
- Konversi waktu lokal shot menjadi waktu global dengan menambahkan start shot tepat sekali. VO tetap mulai pada waktu asalnya. Root null mengendalikan pan/zoom; jangan menerapkan transform kamera kedua di atasnya.
- Default preview: comp.motionBlur=false dan resolutionFactor=[2,2]. Switch motion blur per layer boleh disiapkan untuk render final. Jangan otomatis menyalakan motion blur di master serta seluruh nested comp. Batasi efek raster ke elemen yang membutuhkannya; kemampuan native AE tidak berarti semua efek harus aktif.
- Parenting AE tidak mewariskan opacity. Untuk banyak bagian karakter, bake opacity efektif (opacity lokal dikali semua ancestor) menjadi keyframe tanpa rantai expression parent. Saat bake melewati batas precomp, jangan kalikan opacity ancestor dua kali. Pangkas keyframe konstan tetapi pertahankan kedua ujung hold agar pause tidak berubah menjadi interpolasi panjang.
- Transisi terpilih dapat memakai adjustment layer yang dibatasi ke jendela transisi pendek, bukan precomp baru per shot atau blur sepanjang video. Pertahankan posisi dan timing transisi yang sudah disetujui.
- Pisahkan resize footage dari joint transform supaya anak tidak ikut skala koreksi ukuran PNG. Pertahankan anchor, hierarki dan sambungan tubuh yang telah disetujui.

## Tangent spatial dan verifikasi

`setSpatialTangentsAtKey` membutuhkan dimensi sesuai propertyValueType, bukan berdasarkan panjang p.value atau status 2D/3D layer. Build gagal bila Position meminta tiga elemen sementara kode mengirim dua. Perbaiki builder dan sumber generator yang menghasilkan builder agar bug tidak kembali:

```javascript
if (p.isSpatial) {
    var z = p.propertyValueType === PropertyValueType.ThreeD_SPATIAL
        ? [0, 0, 0] : [0, 0];
    p.setSpatialAutoBezierAtKey(i, false);
    p.setSpatialContinuousAtKey(i, false);
    p.setSpatialTangentsAtKey(i, z, z);
}
```

Periksa syntax ES3, keberadaan aset, waktu keyframe global, durasi layer, dimensi properti dan jumlah comp yang diminta. Uji kasus TwoD_SPATIAL serta ThreeD_SPATIAL dengan visible value dua elemen. Pemeriksaan matematika atau mock API bukan bukti render AE.

Bila build tampil hitam atau berat, kombinasi yang terbukti berjalan adalah satu timeline dengan rig 2D, motion blur preview mati, opacity baked dan trimming. Penyebab tunggal layar hitam belum diisolasi; jangan mengklaim kamera 3D atau precomp pasti penyebabnya, atau bahwa semua fitur native lama sudah teruji.

## Revisi file tanpa menumpuk versi

Update JSX, data, panduan dan paket yang sudah ada di path yang sama. Jangan membuat folder versi, ZIP versi, atau salinan deliverable baru setiap revisi kecuali diminta. Pilih entrypoint yang terakhir dikonfirmasi berhasil; perbarui generator terkait agar rebuild tidak mengembalikan kesalahan. Jangan otomatis membersihkan file lama di luar scope permintaan. Catatan uji sementara memakai work/ yang sudah ada, bukan memenuhi folder hasil.
