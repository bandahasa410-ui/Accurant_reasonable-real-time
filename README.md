# Accurant Stage

Wands up battle. Real-time magic combat.

Game sihir fantasi untuk browser (HTML + JavaScript), dimainkan dengan layar HP menyamping. Lanjutan dari Accurant Arena, sekarang dengan pertarungan real-time 3D (three.js).

## Cara main
Buka `index.html` di browser. Game juga bisa dipasang seperti aplikasi (PWA).

## Isi
- **Bertempur**: duel real-time 1 lawan 1 di Benteng Arena 3D melawan bot murid. Roulette = lawan diacak, Roster = pilih lawan sendiri.
- **Akademi Sihir > Ruang Pelatihan**: Berlatih di Arena Pelatihan 3D, Tutorial di Arena Tutorial 3D.
- **Karakter**: 30 murid Akademi. Pemain baru memilih Rey, Eric, atau Steven; sisanya dibeli 700-800 koin di Kamar > Daftar. Tiap murid punya HP, MP, regen MP, dan 4 skill sesuai `arena3d/murid.js` (dari "Data 30 murid Accurant"). Untuk sementara semua murid memakai model 3D yang sama, warna sihir dan efek skill yang beda.
- **Toko, Museum, Kamar, Ruang Belajar, Misi**: dari Accurant Arena v24.1. Sistem giliran lama sudah dihapus (sejak v2.4.0).

## Kontrol arena 3D
- HP: geser di layar kiri untuk jalan, geser di layar kanan untuk putar kamera, tombol SERANG (jangkauan 5 meter: ketuk = lawan terdekat, tahan = menembak terus, tahan lalu geser = pilih arah), LOMPAT, dan LARI (nyala/mati, makan 1 MP tiap 2 meter).
- 4 tombol skill melingkari SERANG: ketuk untuk langsung pakai, atau tahan lalu geser untuk membidik arah / titik (lepas = pakai). Angka di tombol = MP, angka besar = cooldown.
- Batal: saat membidik, geser jari ke tombol merah BATAL lalu lepas. MP dan cooldown tidak terpakai.
- Kamera ikut berputar ke belakang murid; geser sisi kanan layar untuk melihat ke arah lain.
- Komputer: WASD / panah untuk jalan, Spasi untuk serang, 1-4 (atau Q E R F) untuk skill, J lompat, tahan Shift untuk lari.
- Pintu "Ruang Pelatihan" di tiap arena: keluar ke Ruang Pelatihan (ditanya dulu).
- Tombol "← Keluar", Esc, atau tombol back HP: ditanya dulu, lalu kembali ke layar sebelumnya.
- Arena 3D juga bisa dibuka sendiri: `arena3d/index.html?arena=latih&murid=eric` (arena `latih`, `tutor`, `benteng`; murid = nama kecil). Duel: `arena3d/index.html?arena=benteng&murid=eric&lawan=quinn`.

## Folder
- `js/`, `css/`, `assets/`: game utama. `js/realtime.js` + `css/realtime.css` menyambungkan game ke arena 3D.
- `arena3d/`: arena real-time 3D (three.js r187, tanpa build). `murid.js` = data 30 murid, `skills.js` = cara skill bekerja dan efeknya (dipakai pemain dan bot), `bot.js` = otak bot lawan.

Riwayat perubahan ada di [CATATAN_UPDATE.md](CATATAN_UPDATE.md).
