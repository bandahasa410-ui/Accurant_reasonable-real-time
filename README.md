# Accurant Stage

Wands up battle. Real-time magic combat.

Game sihir fantasi untuk browser (HTML + JavaScript), dimainkan dengan layar HP menyamping. Lanjutan dari Accurant Arena, sekarang dengan pertarungan real-time 3D (three.js).

## Cara main
Buka `index.html` di browser. Game juga bisa dipasang seperti aplikasi (PWA).

## Isi
- **Bertempur** (Roulette & Roster): Benteng Arena 3D, real-time.
- **Akademi Sihir > Ruang Pelatihan**: Berlatih di Arena Pelatihan 3D, Tutorial di Arena Tutorial 3D.
- **Karakter**: untuk sementara pertarungan memakai Murid Akademi (model 3D). 30 murid Akademi lain tampil terkunci, belum bisa dipakai.
- **Toko, Museum, Kamar, Ruang Belajar, Misi**: sama seperti Accurant Arena v24.1.

## Kontrol arena 3D
- HP: geser di layar kiri untuk lari, geser di layar kanan untuk putar kamera, tombol SERANG (bisa ditahan untuk combo 3 serangan).
- Komputer: WASD / panah untuk lari, Spasi untuk serang.
- Pintu "Ruang Pelatihan" di tiap arena: keluar ke Ruang Pelatihan (ditanya dulu).
- Tombol "← Keluar", Esc, atau tombol back HP: ditanya dulu, lalu kembali ke layar sebelumnya.
- Arena 3D juga bisa dibuka sendiri: `arena3d/index.html?arena=latih` (atau `tutor`, `benteng`).

## Folder
- `js/`, `css/`, `assets/`: game utama. `js/realtime.js` + `css/realtime.css` menyambungkan game ke arena 3D.
- `arena3d/`: arena real-time 3D (three.js r187, tanpa build).

Riwayat perubahan ada di [CATATAN_UPDATE.md](CATATAN_UPDATE.md).
