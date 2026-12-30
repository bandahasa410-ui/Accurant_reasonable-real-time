# Accurant · Perluasan utara Arunika

Branch `perluasan` berangkat dari [a9ce989](https://github.com/bandahasa410-ui/Accurant_reasonable-real-time/commit/a9ce9893560e30c0e175a57d0abfb91fc8e515db) pada `feature/arunika-384-14-utara-v2` (saat itu identik dengan `feature/arunika-384-13-ruas-tepi-air`). Pekerjaan dimulai dengan pemulihan WebGL, collision, grafis, Danau Cermin dan jalur. Penempatan akhir kerajaan, arena dan sungai mengikuti denah V2. Akses normal di gerbang tetap mengikuti aturan lama. Arena dan bagian dalam kerajaan berfungsi sebagai pemandangan. Tidak ada misi atau akses turnamen baru.

![Pangkal jembatan dengan Eric, bendera, tungku, gerbang dan Akademi](B3.jpg)

## Cara meninjau

Jalankan server statis dari akar repo, lalu buka `/arena3d/index.html?arena=petualang&murid=eric`. Di menu jeda, buka **Settings → Grafis**. Terapkan preset dan lihat kembali titik yang sama. Uji Performa menghitung frame render selama lima detik di menu. Untuk mengukur saat bergerak, nyalakan penghitung FPS lalu kembali ke permainan.

### Kamera permainan

Tangkapan dari Chromium dengan simulasi layar sentuh 900 × 420, DPR 1. HUD disembunyikan untuk membandingkan geometri. Kamera A–C memakai FOV 55° dan jarak 5,4 m. A dan B menghadap utara, C sekitar 28° ke kanan. D memakai kamera inspeksi dari (29, 66, −314) menuju (38, 11, −227). Klik gambar untuk memperbesar.

| Lokasi (X, Z) | Sangat Rendah · Hemat | Tinggi · Tajam |
|---|---|---|
| A (−23, −179) · tribun di kiri, terjun lebar di kanan | [![A Hemat](A0.jpg)](A0.jpg) | [![A Tajam](A3.jpg)](A3.jpg) |
| B (96, −163) · sumbu jembatan dan pintu | [![B Hemat](B0.jpg)](B0.jpg) | [![B Tajam](B3.jpg)](B3.jpg) |
| C (119, −161) · terjun sempit di kiri punggungan salju | [![C Hemat](C0.jpg)](C0.jpg) | [![C Tajam](C3.jpg)](C3.jpg) |
| D · belakang kota, arah pandang ke selatan | [![D Hemat](D0.jpg)](D0.jpg) | [![D Tajam](D3.jpg)](D3.jpg) |

| Air Terjun Bertingkat dari Danau Cermin | Kerajaan dari udara sisi selatan |
|---|---|
| [![Tiga undakan](E3.jpg)](E3.jpg) | [![Arena, dua terjun dan jembatan](F3.jpg)](F3.jpg) |

## Medan dan akses

Koordinat dalam meter. X positif ke timur, Z negatif ke utara. Y menunjukkan ketinggian dunia. Panjang aliran diukur pada bidang XZ.

| Unsur | Posisi dan perubahan |
|---|---|
| Jalan tepi | Dari (−64, −172) melalui A, simpang (0, −175), B, C hingga (129, −166). Jalur dari rimba bertemu A. Batas mengikuti bibir jurang dan memberi ruang untuk meluncur sejajar tepi. |
| Sarang dan peti | Penempatan kelompok pilar lama dinonaktifkan terpisah dari pembuat model. Peti (0, −158), portal (9, −158), Kemah Pemburu dan syarat misi dipertahankan. |
| Arena barat | Satu elips 40 × 30 m di (−38, −223), lantai Y 12. Tiga tingkat lengkung, tribun dan panji. Jembatan selebar 4 m dari (−20, −228) ke (2, −228) berada di sisi kerajaan. |
| Jembatan utama | X 96, dari Z −166 hingga −202, 36 × 7,2 m. Ujung dek Y 2,04 dan 5,04. Satu-satunya lintasan normal dari sisi Arunika. Mode terbang pengembang tetap dapat melewati batas eksplorasi. |
| Kota | Gerbang (96, −205), plaza (78, −220), Akademi (77, −241) berpuncak sekitar Y 46,5 dan balai (24, −242). Teras, fondasi batu, dinding, tangga, menara dan kelompok atap berlanjut ke belakang. |
| Terjun barat | Hulu (−29, −282) turun sepanjang 87,79 m ke (−10, −202), Y 10. Lebar sekitar 7 m. |
| Bukit timur | Puncak sekitar (158, −194), Y 51,5. Dua hulu berlainan pada satu punggungan. Puncak tinggi berwarna dingin, kaki bukit tetap hijau. |
| Terjun timur | Dari (151, −206), Y 29 sepanjang 30,35 m ke (126, −207), Y 16. Lebar sekitar 3,7 m. Dasar air jurang menurun ke barat di bawah dek. |
| Danau Cermin | Hulu selatan (156, −183), Y 26 mengalir 143,90 m menuju (109, −57), Y 4,785. Tiga undakan sepanjang 8,40 m berakhir di (109, −48,6), Y −2,48. Akses peti dekat (96, −64) dipertahankan. |

Terrain di sekitar aliran mengikuti profil sungai. Hamparan padang memakai penyaringan pohon berdasarkan lokasi dan menyisakan hutan di luar area. Perkerasan di sekitar plaza berangsur bercampur tanah menuju pinggir desa. Di pendekat jembatan, sebaran rumput dan campuran hijau dibatasi. Medan lanjutan, perbukitan dan siluet gunung mengisi pandangan di luar area permainan.

**Dua pohon dalam rekaman.** Video 3 sekitar 01:17–01:21 tidak menampilkan ID objek. Dari arah pandang dan data awal sel `luar_5_1`, pasangan yang paling mungkin ada di (49,607, −144,574) dan (56,637, −141,683). Untuk menghindari salah hapus, pasangan lain di (30,597, −143,310) dan (35,620, −146,136) juga dipertahankan. Lihat `penanda` dalam `utara.js` untuk angka presisi. Pencocokan narasi dan rekaman menggunakan kejadian serta arah kamera. Identifikasi pasangan tepat masih perlu konfirmasi visual.

## Collision dan kamera

- Ruas kayu mengikuti transformasi pohon. Kisi spasial 5 m membatasi pencarian ke batang, akar dan cabang besar terdekat. Daun dan ranting kecil tetap bisa dilewati.
- Bentuk fondasi dan tungku bertingkat dipisahkan dari batang bendera silindris. Kain bendera tidak menghalangi jalur. Gerak dibagi menjadi langkah pendek dan kontak vertikal diperhalus dengan pencarian biner.
- Kamera menguji penghalang sepanjang lintasan menuju Eric ketika berjalan dan terbang. Kamera memendek saat terhalang dan kembali bertahap ketika jalur bebas.
- Tes memeriksa sumbu dek setiap 10 cm, empat tungku, dua tiang, batas jurang tiap 25 cm di luar dek, sumbu jalan, gerak kepala dan kaki di cabang contoh, serta ruang kosong di atasnya. Tes kanopi mencakup 400 posisi dan sudut per mode lama. Kasus sudut sempit di semua pohon dunia belum diuji satu per satu.

## Pengaturan grafis

![Menu grafis di layar sentuh](menu.jpg)

`grafis.js` menyimpan pilihan dasar di `accurant.grafis.1` dan menyalin anggaran sementara ke `G`. `menuGrafis.js` mengelola perubahan, pembatalan, default, deteksi, perkiraan beban dan uji singkat. `layar.js` menangani penyaringan tampilan 3D. Resolusi HUD tetap mengikuti layar. Pengaturan visual tidak menulis ulang statistik Eric, damage, posisi musuh, data peti, misi atau progres.

| Parameter | Sangat Rendah | Rendah | Sedang | Tinggi | Ultra |
|---|---:|---:|---:|---:|---:|
| Resolusi 3D | 50% | 65% | 80% | 100% | 100% |
| Pandangan umum (m) | 60 | 90 | 140 | 220 | 360 |
| Bangunan / dekorasi (m) | 60 / 12 | 90 / 18 | 120 / 24 | 175 / 34 | 250 / 48 |
| Medan, jalan, batu, gunung, arsitektur, pohon, air, cahaya dan efek skill (tingkat) | 0 | 1 | 2 | 3 | 4 |
| Rumput / semak / bunga (%) | 10 / 30 / 20 | 25 / 45 / 35 | 50 / 70 / 60 | 80 / 100 / 90 | 100 / 100 / 100 |
| Radius rumput (m) | 12 | 18 | 24 | 32 | 42 |
| Partikel dan percikan | 15% | 30% | 60% | 85% | 100% |
| Refleksi (tingkat) | 0 | 0 | 1 | 2 | 3 |
| Permukaan air (tingkat) | 0 | 0 | 1 | 2 | 2 |
| Bayangan | mati | statis | rendah | tinggi | maksimal |
| Profil shadow map (px) / jangkauan (m) | 512 / 10 | 512 / 14 | 1024 / 18 | 2048 / 24 | 4096 / 34 |
| Antialiasing | mati | mati | FXAA | tinggi | maksimal |
| Radius NPC (m) | 14 | 22 | 30 | 42 | 58 |

- **Otomatis** memperkirakan preset awal dari jumlah inti dan memori yang dilaporkan browser. Stabilisasi dan resolusi dinamis aktif pada mode ini. **Kustom** menyimpan kombinasi pemain. Resolusi dapat diatur 40–100%. Batas FPS tersedia pada 20, 24, 30, 40, 45, 60, 90, 120 atau tanpa batas.
- **Stabilkan FPS Otomatis** menilai rata-rata waktu frame selama empat detik. Beban di atas 115% anggaran menurunkan satu tahap. Tiga jendela berturut-turut di bawah 102,5% memulihkan satu tahap. Urutannya partikel, rumput, refleksi, jangkauan bayangan, empat langkah resolusi masing-masing 5 poin jika diizinkan, detail jauh, lalu cahaya tambahan. Batas bawah resolusi 40%. Preferensi yang tersimpan tetap utuh.
- **LOD** kota memiliki lima tingkat dengan ambang masuk dan keluar berbeda. Pohon memakai tiga tingkat dan transisi bertahap. Medan mengurangi detail bagian dalam sambil mempertahankan sambungan tepi. Landmark mempunyai aturan tampil tersendiri. Belum semua kategori memiliki lima model geometri terpisah.
- **Belum tersedia terpisah** di menu meliputi ambient occlusion, bloom, cahaya volumetrik, detail tubuh, rambut, pakaian, jubah, tongkat, model NPC serta efek tambahan serangan musuh. Menu mencantumkan keterbatasan ini.

## Pengujian dan batas hasil

**12 skrip lulus** dengan Node 24, disusul pemeriksaan data dunia tanpa kesalahan. Jalankan dari akar repo.

```sh
set -e
for testfile in tests/*.mjs
do
  node "$testfile"
done
node arena3d/petualang/cek.js
```

Cakupan meliputi 64 sel, tiga interior, rig dan 11 klip Eric, kontrol, empat skill, misi dan hadiah, progres, HUD, peta jalan, kanopi, jembatan, kompas dan terrain. Tes baru memeriksa 81 sampel per ruas aliran. Permukaan air pada garis tengah menurun dan berada di atas dasar sepanjang sampel. Tes juga memasukkan frame lambat sampai tahap adaptif ke-10 lalu memeriksa pemulihan ke profil semula.

### Perbandingan visual dan beban di A

Chromium headless dengan SwiftShader, layar sentuh emulasi 540 × 252 dan DPR 1. Satu frame pemanasan lalu tiga langkah simulasi 33 ms dengan render dan pembacaan satu piksel untuk sinkronisasi. FPS dihitung dari waktu nyata pengujian singkat tersebut. Pembacaan piksel menahan GPU dan beberapa shader masih dikompilasi. Hasil ini hanya menunjukkan beban di lingkungan uji. **Belum ada pengukuran FPS di Android fisik, laptop atau PC dengan GPU perangkat keras.**

| Gambar dari titik A | FPS sampel | Draw call | Segitiga | Geometri | Tekstur | Program shader |
|---|---:|---:|---:|---:|---:|---:|
| [Sangat Rendah, awal](q0.jpg) | 3,61 | 69 | 237.501 | 87 | 27 | 29 |
| [Rendah](q1.jpg) | 7,09 | 74 | 280.733 | 89 | 29 | 34 |
| [Sedang](q2.jpg) | 6,48 | 96 | 407.403 | 91 | 30 | 64 |
| [Tinggi](q3.jpg) | 5,46 | 112 | 445.157 | 91 | 30 | 64 |
| [Ultra](q4.jpg) | 4,28 | 128 | 570.206 | 96 | 30 | 67 |
| Sangat Rendah, kembali dua kali | 17,07 / 17,30 | 70 | 237.503 | 96 | 27 | 67 |

Di A, siluet tribun dan air terjun tetap terbaca. Tingkat lebih tinggi menambah ketajaman garis lengkung, detail arus, vegetasi, cahaya jendela dan bayangan. Di B, perbedaan paling jelas terlihat pada susunan batu dek dan cahaya kedua tungku. Di C, puncak salju dan terjun timur masih terlihat pada profil paling ringan.

### Dua putaran perpindahan area

Pindah koordinat dan sinkronkan sel pada profil Sangat Rendah. Dua kolom FPS menunjukkan variasi pemanasan. Kolom lainnya dari putaran kedua.

| Area | FPS 1 | FPS 2 | Draw call | Segitiga | Geometri / tekstur |
|---|---:|---:|---:|---:|---:|
| Plaza (0, 6) | 4,87 | 4,04 | 150 | 399.648 | 150 / 51 |
| Tepi rimba (−48, −143) | 1,84 | 8,04 | 83 | 324.837 | 115 / 49 |
| Danau (80, 41) | 9,14 | 8,40 | 137 | 350.182 | 132 / 47 |
| Hulu undakan (94, −61) | 10,18 | 13,58 | 109 | 299.758 | 131 / 47 |
| Jembatan B | 9,30 | 17,05 | 78 | 203.566 | 113 / 47 |
| Bukit timur C | 6,38 | 15,97 | 78 | 190.056 | 115 / 47 |
| Arena dari A | 7,53 | 13,56 | 70 | 237.503 | 114 / 48 |

Di akhir kedua putaran, A mencatat 114 geometri, 48 tekstur dan 83 program. Di plaza, jumlah naik dari 139/44 ke 150/51. Penghitung Three.js menunjukkan jumlah resource, bukan ukuran VRAM. Browser melaporkan heap JS sekitar 97,4 MB pada kelima profil dengan ketelitian terbatas. Dua putaran belum cukup untuk menyingkirkan kemungkinan kebocoran jangka panjang.

### Pemulihan dan pengujian tambahan

- Perbaikan meliputi pelepasan buffer instance, pencegahan pelepasan ganda resource bersama, prioritas sel dekat pemain, dan pemulihan atribut instance, tekstur, material, shader serta bayangan ketika WebGL kembali. Cache offline diperbarui ke `2.8.0-arunika.384.15`.
- Setelah kehilangan konteks paksa melalui `WEBGL_lose_context`, [adegan di A kembali tampil](restore.jpg) dengan 70 draw call, 237.503 segitiga, HP 420 dan kode galat GL 0. Gejala persis pilar hitam pada video 4 belum berhasil direproduksi secara konsisten. Pemulihan ini menguji salah satu jalur kegagalan.
- Pengujian menu dari Rendah ke Kustom dengan resolusi 73% menghasilkan rasio render 0,73. Pengujian lain menemukan FOV kembali ke 55° saat resize. Setelah perbaikan, dua kali muat ulang mempertahankan resolusi 68%, FOV 61°, HP 420 dan kode galat GL 0.
- Terbang di lima titik termasuk Y 112 menghasilkan 45–78 draw call dan 177.361–263.918 segitiga tanpa galat GL. Pendaratan di (156, −172) mencapai Y 22,14. Belum ada uji batas ketinggian maksimum.
- Di area berisi tujuh monster, empat perintah skill Eric menghasilkan 118–142 draw call dan 323.582–328.518 segitiga tanpa galat GL. MP tidak berkurang pada perintah ketiga. Sampel ini belum membuktikan keempat efek aktif bersamaan.
- Perlu pengujian lanjutan pada HP fisik, perjalanan panjang dua arah, transisi grafis saat bertarung dan pemulihan setelah aplikasi masuk latar belakang. Lereng timur masih tampak polos dari beberapa sudut, sebagian batu terlihat bersudut dan pola atap berulang dari udara. Belum ada inspeksi manual atas setiap fondasi atau setiap sambungan medan.

## Berkas perubahan

Daftar relatif terhadap akar repositori, dibandingkan dengan `a9ce989`.

| Kelompok | Berkas |
|---|---|
| Integrasi arena | `arena3d/index.html`, `arena3d/lib.js`, `arena3d/main.js`, `arena3d/ericfx.js`, `arena3d/skills.js`, `sw.js` |
| Pengujian | `tests/perluasan.mjs` |
| Laporan | `docs/perluasan/README.md` dan 17 JPG yang ditautkan di atas |

Modul berikut berada di `arena3d/petualang/`.

| Fungsi | Berkas |
|---|---|
| Runtime, pemuatan dan kamera | `petualang.js`, `dunia.js`, `padat.js`, `jembatan.js` |
| Medan, air dan tata letak | `utara.js`, `medan.js`, `tanah.js`, `lanskap.js`, `bentang.js`, `arunika.js`, `peta.js` |
| Arsitektur dan vegetasi | `kerajaan.js`, `kota.js`, `kanopi.js`, `panorama.js`, `data/panorama.js` |
| Grafis dan antarmuka | `grafis.js`, `layar.js`, `menuGrafis.js`, `pengaturan.js`, `ui.js` |

Untuk revisi besar berikutnya, catat commit dasar, perubahan koordinat dan pengaturan, perangkat uji serta hasil baru. Ulangi tangkapan A–D dengan kamera yang sama agar perubahan visual dapat dibandingkan.
