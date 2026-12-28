# Panduan mengisi open world

## Arunika 384

Dunia luar memakai 8 × 8 sel, masing-masing 48 meter. Batas luar berada pada −216 hingga 168 meter untuk kedua sumbu. Inti desa dan delapan distrik di sekelilingnya mencakup 144 × 144 meter. Tiga interior memakai sel terpisah. ID misi, peti lama dan simpanan dipertahankan.

| Arah dari alun-alun | Tujuan |
|---|---|
| Utara | Padang Goblin, Kemah Pemburu dan sarang tersegel |
| Timur laut | Jalan perbukitan, Gerbang Raja, jembatan dan Akademi Kerajaan |
| Timur | Danau Cermin, jembatan tiga lengkung dan air terjun |
| Tenggara | Dusun Nelayan dan dermaga |
| Selatan | Lembah Kincir, Mira, ladang dan ternak |
| Barat daya | Tambang Kabut dan jembatan kayu |
| Barat | Bukit Ek Tua |
| Barat laut | Kuil Lumut di Hutan Purba |

Gunakan `data/dunia.js` untuk mengatur wilayah, `medan.js` untuk jalur dan ketinggian, `bentang.js` untuk vegetasi dan `arunika.js` untuk bangunan. Perubahan jalur utama otomatis tampil di peta. Delapan peti tambahan berisi perban dan ramuan mana. Bangunan di pinggiran berfungsi sebagai dekorasi.

Model `arena3d/eric.glb` berasal dari berkas Eric - Leaf magic. Pembaca `eric.js` dibuat khusus untuk struktur model tersebut. Efek sihir memakai sistem permainan. Tiga serangan dasar bergantian memakai waktu serang semula. Di arena, GLB diminta ketika Eric menjadi pemain atau lawan. Pratinjau memuatnya saat Eric dipilih.

Jalankan `node tests/arunika384.mjs` dari root dengan Node 24 untuk memeriksa rig, klip, bentuk medan dan akses peti pada kisi satu meter. Uji ini tidak mengukur FPS atau menggambar piksel WebGL.

## Jalur Kerajaan

Saat memulai petualangan, murid berdiri di (96, −163) menghadap selatan. Kerajaan berada di belakangnya. Kematian dan kembali ke titik aman masih memakai titik aman tersimpan. Gerbang di (96, −206) dan Akademi di belakangnya adalah bagian dari pemandangan luar.

Jalur dari jembatan menuruni perbukitan, lalu berbelok ke barat daya menuju alun-alun. `medan.js` menyediakan titik jalur untuk peta, permukaan tanah dan penunjuk misi. `jembatan.js` dan `lantai()` memakai profil ketinggian yang sama. Uji dengan `node tests/kerajaan.mjs`.

Menara merah di kompas menunjukkan Kerajaan dan wajik emas menunjukkan tujuan misi berikutnya. Sudut dihitung dari arah kamera, dengan utara di sumbu Z negatif. `matahari.js` menggambar lambang untuk kompas dan panji.

## Desa Arunika

Jalankan dari server HTTP dan buka `arena3d/index.html?arena=petualang&murid=eric` untuk uji langsung. Dari game utama, buka **Pergi → Berpetualang**. Gunakan tombol kontekstual di layar atau T untuk berinteraksi, M untuk peta, dan B untuk tas.

Arunika terbuka. Jalan utara tersambung ke Padang Goblin dan jalan selatan ke Lembah Kincir. Peta di `peta.js` memakai koordinat dunia dan menandai pintu asal ketika pemain berada di dalam ruangan.

| Tempat | Interaksi |
|---|---|
| Balai Guild | Daftar dan serahkan hasil ujian kepada Penjaga Guild di balik meja |
| Papan pengumuman | Baca petunjuk misi dan layanan |
| Toko Bekal | Tukar satu taring untuk satu perban atau satu bijih untuk satu ramuan mana |
| Hotel Sumbing | Pesan kamar di kasir, naik tangga, tidur di kamar yang dipesan dan kembalikan kunci |
| Lembah Kincir | Temui Mira di lumbung, periksa peti di seberang jembatan, lalu kembali |

ID `lapangan_uji` dipakai untuk menjaga kompatibilitas simpanan. Ruang ditempatkan di sel terpisah sehingga pemuat wilayah bisa membersihkan dunia luar saat masuk. Fasad dengan `terpasang: true` sudah memiliki pintu. Koordinat `ke` dan `yaw` menentukan titik kedatangan dan arah pandang setelah melewatinya. Fasad dan batas luar dikelola di `arunika.js`. Interior memakai `ruang.js`. Profil tangga dan batas lantainya memakai `tingkat.js`. Parameter `lapis` pada kotak membedakan lantai dasar (0) dan atas (1). Nomor kamar tersimpan dalam properti opsional `kamar` pada simpanan versi 1. Ketiadaan properti berarti belum memesan.

Jalankan `node tests/interior.mjs` untuk menguji gerak, kamar dan layanan ketiga bangunan tanpa GPU.

Uji perubahan dengan `node arena3d/petualang/cek.js` dan `node tests/arunika.mjs` dari root proyek menggunakan Node 24.

## Data dunia

| Mau menambah | Ubah file |
|---|---|
| Wilayah, letak NPC, musuh, peti, pintu | `data/dunia.js` |
| Jenis monster | `data/monster.js` |
| Item | `data/item.js` |
| Misi | `data/misi.js` |
| Nama NPC dan dialog | `data/dialog.js` |
| Pemandangan (bangunan, pohon, jalan) | `PEMBANGUN` di `dunia.js` |
| Bentuk 3D monster | `MODEL` di `model.js` |

Setelah mengubah data, jalankan `node arena3d/petualang/cek.js`. Pemeriksa ini menyebut id yang salah ketik, sel yang bertabrakan, dan tujuan misi yang tidak ada di dunia. Di game, kesalahan yang sama muncul di konsol browser.

## Ukuran dunia dan cara memuatnya

- 1 sel = 48 x 48 meter. Dunia maksimal 32 x 32 sel, sekitar 1,5 x 1,5 km.
- Sel `[0, 0]` ada di tengah. x bertambah ke timur, z bertambah ke selatan, jadi utara = z minus.
- Wilayah dimuat saat murid berjarak kurang dari 34 m dan dilepas setelah lebih dari 56 m.
- Paling banyak satu wilayah dimuat per frame. Usahakan satu wilayah tidak lebih dari 2 x 2 sel supaya pemuatannya tidak terasa.
- Sel yang tidak punya wilayah tidak bisa dimasuki, jadi bentuk dunia bebas.

## Contoh wilayah baru

```js
{
  id: "desa_awal",
  nama: "Desa Awal",
  sel: [1, 0, 2, 1],              // mulai di sel x=1 z=0, lebar 2 sel, panjang 1 sel
  bangun: "desa",                 // fungsi "desa" di PEMBANGUN
  aman: true,                     // HP pulih pelan
  titikAman: { x: 0, z: 8, yaw: 180 },   // tempat bangun lagi setelah tumbang
  syarat: { selesai: "ujian_guild" },    // boleh dihapus kalau langsung terbuka
  pesanKunci: "Desa hanya menerima anggota guild.",
  npc: [{ id: "penjual_alat", x: -6, z: 2, hadap: 90 }],
  monster: [],
  peti: [{ id: "peti_desa", x: 10, z: -9, koin: 20, isi: { perban: 1 } }],
  pintu: [{ id: "ke_padang", nama: "Gerbang Padang", x: 0, z: -20, hadap: 0, ke: ["padang_goblin", 0, 15] }],
}
```

Posisi di dalam wilayah dihitung dari tengah wilayah, dalam meter. `hadap`: 0 = selatan, 90 = timur, 180 = utara.

## Membuat pemandangan

```js
// di PEMBANGUN (dunia.js)
desa(w, lebar, panjang) {
  const group = new THREE.Group();
  // tambahkan tanah, rumah, pohon ke group; titik 0,0,0 = tengah wilayah
  return {
    group,
    boxes: [{ x0: -10, x1: -4, z0: -8, z1: -2, h: 6, cam: true }],   // rumah: murid, peluru, dan kamera berhenti di sini
    circles: [{ x: 5, z: 3, r: 0.4, h: 4 }],                          // batang pohon
  };
}
```

- Benda yang sama banyak (pohon, rumput) pakai `THREE.InstancedMesh`. Benda diam digabung dengan `L.mergeStatic(group)`.
- Setiap pemandangan wajib menggambar tanahnya sendiri.

## Syarat

Dipakai di `syarat` (wilayah, peti, pintu) dan `jika` (dialog). Semua isian harus terpenuhi.

| Isian | Arti |
|---|---|
| `{ misi: "x", tahapMin: 1 }` | misi x sudah sampai tahap 1 (tahap dihitung dari 0), atau sudah selesai |
| `{ misi: "x", tahapMin: 1, tahapMaks: 2 }` | misi x sedang di tahap 1 sampai 2 |
| `{ selesai: "x" }` | misi x sudah selesai |
| `{ level: 5 }` | level petualang minimal 5 |
| `{ punya: { kayu_tua: 3 } }` | punya item sebanyak itu di tas |

## Yang belum didukung

- Beberapa lantai yang bisa dilalui tepat di atas satu sama lain. Setiap pasangan koordinat X dan Z mempunyai satu tinggi pijakan.
- Monster mencari jalan memutari bangunan. Monster berjalan lurus dan tertahan tembok, jadi beri ruang terbuka di sekitarnya.
- Model GLB umum. Pembaca yang ada khusus untuk Eric.


### LOD pepohonan dan panorama

`kanopi.js` membuat model bersama per spesies. Helai dan kartu menggunakan titik tumbuh yang sama. Empat proyeksi per jenis dibentuk dari rangka dan geometri daun. Transisi memakai pola piksel yang saling melengkapi. Pohon tetap terdaftar saat sel dilepas. Di mode Hemat daun beralih ke kartu pada 5–9 m dan ke siluet pada 15–25 m. Di mode Tajam jaraknya 10–14 m dan 31–41 m. Ek tua memakai jarak 1,4 kali lebih panjang. Mode Hemat tetap mengikuti pengaturan game yang menonaktifkan peta bayangan dinamis.

`data/panorama.js` adalah indeks visual dari posisi lokal yang dibulatkan ke milimeter. Tabrakan tetap dihitung dengan presisi asli oleh pembangun wilayah. Setelah memindahkan pohon, rumah, pos, menara atau kincir, jalankan `node tests/panorama.mjs --tulis` dari root, lalu `node tests/panorama.mjs` dan `node tests/kanopi.mjs` untuk memeriksa indeks, geometri, dan interval transisi.
