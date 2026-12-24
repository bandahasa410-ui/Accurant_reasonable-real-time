# Catatan Update Accurant Stage

## v2.9.0 (24 Des 2026) · Koin dari duel dan monster

| Bagian | Sekarang |
|---|---|
| Duel | Menang +30 koin, kalah +10 koin, paling banyak 300 koin sehari (`RT_DUEL_...` di `js/realtime.js`). Jumlahnya tampil di jendela hasil dan sebelum mulai duel. Keluar di tengah duel tidak memberi koin. |
| Petualangan | Koin monster, peti, dan misi sudah masuk ke akun sejak v2.8.0 dan jumlahnya tetap. Sekarang terlihat: "+koin" melayang di atas monster yang kalah, dan jumlah koin akun tampil di kiri atas. Tidak ada batas harian. |

## v2.8.0 (23 Des 2026) · Mode petualangan masuk ke versi utama

| Bagian | Sekarang |
|---|---|
| Berpetualang | Mode petualangan (v2.6.0, dulu di branch `mode-petualangan`) digabung dengan kontrol baru: serangan dasar 5 meter tanpa kombo, bidik dengan menggeser, tombol BATAL, dan kamera ikut murid juga berlaku melawan monster. |
| Pilih murid | Hanya murid yang dimiliki yang bisa dibawa berpetualang; yang lain terkunci dengan harganya. |
| Tas | Tombol Tas memakai logo tas. |
| Setelan | Setelan arena 3D (gambar, kamera, ukuran tombol, FPS) juga berlaku di petualangan. |
| Tulisan | Kata "3D" dihapus dari semua tulisan yang dilihat pemain (Setelan, Ruang Preview, Bertempur, Berlatih, Buku). |

## v2.7.2 (23 Des 2026) · Pemain baru wajib membeli murid

| Bagian | Sekarang |
|---|---|
| Pemain dari Accurant Arena | Orang yang pernah main Accurant Arena lalu baru pertama membuka Stage dihitung pemain baru: memilih 1 dari 3 murid, sisanya dibeli. Dulu semua murid langsung terbuka. Nama, level, koin, dan barang dari Arena tetap disalin (`js/stageData.js`). |

## v2.7.1 (23 Des 2026) · Ruang Preview 3D, halaman Setelan

| Bagian | Sekarang |
|---|---|
| Ruang Preview | Halaman baru, dibuka dari tombol kanan bawah Kamar (`js/pratinjau.js`). Murid 3D berdiri di atas altar batu pada gambar dari Alex (`assets/dunia/ruang-batu.jpg`). Geser = putar, ketuk = gerakan sihir, cubit = mendekat. Semua 30 murid bisa dilihat, juga yang belum dibeli. Preview di dalam Kamar dihapus. |
| Pembukaan | Dari "Selamat datang" sampai pilih karakter memakai gudang senjata (`assets/dunia/pilih-tim.jpg`). |
| Setelan | Selain musik dan volume: layar penuh, data permainan, kualitas gambar, kamera ikut murid, kecepatan geser kamera, ukuran tombol, dan FPS (`js/setelan.js`). |
| Tas | Logo tas tanpa bundaran, latar transparan. |

## v2.7.0 (22 Des 2026) · Kontrol baru, murid dibeli, layar pembukaan

| Bagian | Sekarang |
|---|---|
| Kamera | Kamera ikut berputar ke belakang murid saat berjalan, dan menghadap ke sasaran saat menyerang. Tidak berputar selama pemain menggeser kamera atau sedang membidik. |
| Serangan dasar | 3 stack (kombo) dihapus: satu tembakan 11-16 damage, jangkauan 5 meter. Ketuk = lawan terdekat, tahan = menembak terus, tahan lalu geser = pilih arah. Berlaku juga untuk bot. |
| Batal | Saat membidik muncul tombol merah BATAL. Geser jari ke sana lalu lepas = skill / serangan tidak jadi, MP dan cooldown utuh. Kode bidik semua tombol: `arena3d/bidik.js`. |
| Tombol kanan atas | Tombol "Auto Aim" dan "Kamera" dihapus. Ketukan tetap mengunci lawan terdekat. Logo tas dari Alex (`arena3d/ikon_tas.webp`) siap untuk tombol Tas mode petualangan (`#btnTas`). |
| Murid dibeli | Harga 700-800 koin menurut HP + MP (`js/stageMurid.js`), dibeli di Daftar dengan dua ketukan. Murid yang belum dimiliki terkunci di Bertempur dan Berlatih; lawan bot boleh murid mana saja. Pemain lama (save sebelum versi ini) tetap memiliki semua murid. |
| Daftar | Tampilan biru diganti batu gelap + emas, cahaya mengikuti warna sihir murid. Potret murid dari model 3D: `assets/murid/<id>.webp` (bisa diganti gambar sendiri). |
| Pemain baru | Layar "Selamat datang di Accurant...", petunjuk, lalu pilih 1 dari 3 kartu: Rey, Eric, Steven (`js/pembuka.js`). Muncul lagi setelah Reset Data. |
| Kamar | Murid 3D di atas batu melayang di sisi kanan (geser = putar, ketuk = gerakan sihir, panah = ganti murid). Bonus harian jadi tombol kado kecil di kiri atas. |
| Kode admin | "masukkan kode..." di Daftar: membuka semua murid dan +2000 koin. Di sumber hanya ada sidik jari SHA-256 dari kodenya (`js/kode.js`). |

## v2.6.0 (22 Des 2026) · Mode petualangan (masuk versi utama di v2.8.0)

| Bagian | Sekarang |
|---|---|
| Berpetualang | Pergi > Berpetualang sekarang membuka mode petualangan 3D di lapangan uji polos. Pilih satu dari 30 murid, keempat skill-nya langsung berlaku ke monster. |
| Misi | "Ujian Masuk Guild": bicara dengan Penjaga Guild, kalahkan 3 Goblin dan 2 Kurcaci, kalahkan Monster Pohon, buka peti, lalu lapor. Penunjuk arah dan jarak ke tujuan ada di kanan atas. |
| Monster | Goblin (gada, jarak dekat), Kurcaci (menjaga jarak, melempar batu), Monster Pohon (mini-boss: hantaman dan duri akar). Tanda merah di tanah muncul sebelum serangan kena. |
| Tas & level | Item masuk tas, Perban dan Ramuan Inti Mana bisa dipakai. Level petualang naik dari EXP: HP dan MP +4%, damage +3% tiap level, hanya berlaku di petualangan. Koin masuk ke akun. |
| Simpanan | Progres tersimpan otomatis di HP (`accurant_stage_petualang`), ikut kode cadangan, dan ikut terhapus oleh Reset Data. Tumbang = bangun di titik aman, tidak ada yang hilang. |
| Slot dunia | Isi dunia ada di `arena3d/petualang/data/`. Cara menambah wilayah, NPC, musuh, peti, pintu, dan misi: `arena3d/petualang/PANDUAN_DUNIA.md`. |
| Belum | Pemandangan open world, medan naik turun (tanah masih rata), toko petualang, dan musik petualangan. |

## v2.5.0 (22 Des 2026) · Jarak skill lebih jauh, auto aim

| Bagian | Sekarang |
|---|---|
| Jarak skill | Semua jarak skill 30 murid dijauhkan (Alex setuju). Jangkauan ke sasaran / titik dikali 1,8 lalu dibulatkan 0,5 m: 2→3,5, 3→5,5, 4→7, 5→9, 6→11, 7→12,5 m. Lebar area (diameter, lebar, area di sekitar murid), dash, dan teleport dikali 1,3: 1→1,3, 2→2,6, 3→3,9, 4→5,2, 5→6,5 m (teleport Quinn 3→3,9 m, teleport Ficarne 6→7,8 m, dash Emanuel 5→6,5 m). Skill seluruh arena dan diri sendiri tetap. Kecepatan jalan dan lari tetap. Teks jarak di kartu skill ikut angka baru; angka asli dari data disimpan di `jarak0`. |
| Auto aim | Serangan dasar dan skill (ketuk) otomatis mengarah ke lawan terdekat sampai 16 m; skill area langsung jatuh di lawan kalau lawan dalam jangkauan. Tahan lalu geser tombol skill = bidik sendiri seperti biasa. Tombol "Auto Aim" di kanan atas untuk mematikan (jadi "Bidik Manual", bidikan lama dengan bantuan ±10°). Pilihan diingat. |
| Loading screen | Layar loading lama ("MEMASUKI ARENA", lingkaran rune, bar) tampil lagi setiap masuk arena 3D. Sejak v2.4.0 layar ini tidak muncul (yang terlihat layar abu-abu "Memuat arena…"); sekarang sudah dibetulkan, dan layar abu-abu itu tidak dipakai lagi di dalam game. Layar loading menunggu arena siap sampai 60 detik (dulu 15 detik) supaya HP yang lambat tetap melihat tampilan lama. |
| Bot | Bot mengikuti jarak baru: menjaga jarak bertarung lebih jauh dan menembak dari maksimal 13 m. |

## v2.4.0 (20 Des 2026) · Duel bot 1 lawan 1, lompat, lari

| Bagian | Sekarang |
|---|---|
| Sistem giliran dihapus | Semua kode pertarungan giliran lama dibuang (layar battle, panel skill giliran, AI giliran, tingkat kesulitan, formasi, konsep, banner, efek arena lama, layar hasil lama). Accurant Stage sekarang hanya real-time. Toko, Museum, Kamar, Ramuan, Artefak, Misi tetap ada. |
| Duel bot 1v1 | Bertempur membuka duel real-time 1 lawan 1 di Benteng Arena 3D melawan bot yang memakai murid. **Roulette**: pilih muridmu, lawan diacak sistem. **Roster**: pilih muridmu, lalu "Pilih Lawan ›" dan pilih murid lawan. Hitung mundur 3-2-1-MULAI!, lalu bot mengejar, menembak, menghindar ke samping, lari, kadang lompat, dan memakai keempat skill muridnya (skill bertahan saat HP tipis, pamungkas kalau siap). Skill dan status bekerja dua arah: stun, beku, bisu, tidur, segel skill 4, cermin, pembalik damage, black hole, dsb. juga mengenai pemain. |
| Hasil duel | HP salah satu habis: murid roboh, muncul "MENANG!" atau "KALAH" (lama duel, sisa HP) dengan tombol Tanding lagi dan Keluar. Hasil masuk Kabar terakhir di Kamar. Hadiah duel real-time menyusul. |
| Lompat | Tombol LOMPAT (di kiri tombol skill) atau tombol J. Tinggi lompatan sekitar 0,9 m. |
| Lari | Tombol LARI di kiri (ketuk untuk nyala/mati) atau tahan Shift. Lari 6,6 m/dtk (jalan biasa 4 m/dtk) dan **memakan 1 MP setiap 2 meter** yang benar-benar ditempuh. MP habis: lari berhenti sendiri. |
| Bar HP dan mana | HP dan MP murid tampil sebagai bar (HP hijau, mana biru) di kiri atas. Lawan punya bar sendiri di kanan atas (HP merah) dan bar kecil di atas kepalanya. |
| Stun poin | Stun poin menumpuk sebagai persen dari MP target; 100% = stun 1,5 detik, lalu turun pelan sendiri. |
| Layar game | Ruang Belajar (Baca, Ensiklopedia, Kuis), Daftar Karakter, dan Kamar sekarang memakai data real-time: HP, Mana, Regen, 4 skill dengan MP dan cooldown detik. Bacaan Kontrol menjelaskan lompat dan lari. |
| Belum | Bot 3 lawan 3, model 3D per murid, hadiah duel, dan memakai ramuan/item saat real-time. |

## v2.3.0 (20 Des 2026) · 30 murid bisa dimainkan

| Bagian | Sekarang |
|---|---|
| Murid | Semua 30 murid Akademi terbuka di Bertempur dan Berlatih (gembok dihapus). Pilih satu murid, murid itu yang masuk arena 3D (juga di Tutorial). Pilihan terakhir diingat. Untuk sementara semua murid memakai model 3D yang sama; kristal tongkat, nama, dan efek skill memakai warna sihir masing-masing. |
| Data | `arena3d/murid.js` berisi HP, MP, regen MP, warna, dan 4 skill tiap murid persis dari "Data 30 murid Accurant" (skala PDF: damage, biaya MP, cooldown detik, jangkauan meter). Teks damage dan jangkauan dari data ikut disimpan apa adanya. |
| Skill | 4 tombol skill melingkari SERANG. Ketuk = langsung pakai ke arah hadap; tahan lalu geser = bidik arah atau titik (lingkaran bidik muncul di lantai), lepas = pakai. Tiap skill memakai MP dan cooldown dalam detik; MP pulih tiap 200 ms sesuai regen murid. MP kurang atau tidak ada sasaran dalam jangkauan: tombol bergetar, skill tidak terpakai. |
| Jenis efek | Tembakan (satu / beberapa / melengkung), kilat berantai, garis tembus (sinar, petir, cambuk api, gelombang, naga lukisan, tombak bintang), kerucut, sasaran tunggal, area di titik tujuan (jatuh dari langit, sambaran acak, hujan), zona yang bertahan, nova di sekitar murid, heal, shield / kubah, dinding, dash, teleport, ranjau, dan skill khusus: domain duel Quinn (papan catur, skill x1.5, maks 20 dtk), black hole Loid (MP lubang hitam vs MP sisa, tembakan yang mengenainya menambah MP-nya), segel gunung es Rumia, plastik Mala, tinta permanen Shelly, bayangan diri dan cermin Julian, pembalik damage Leon. |
| Efek ke musuh | Lambat, tertahan, stun poin (tampil sebagai persen = stun poin ÷ MP target), stun, buta, beku, terkurung, tak bisa heal, regen MP turun, lemah, bisu, tidur, terdorong / tertarik, MP terserap, racun / terbakar, skill 4 tersegel. Semua tampil sebagai tulisan melayang, tanpa bar. |
| Boneka latihan | Punya HP 480 dan MP 300 (rata-rata skala PDF). HP habis: boneka roboh (KO), 2,8 detik kemudian berdiri lagi dengan HP penuh. Tembakan biasa tetap tanpa elemen, 11-26 damage. |
| Gerak | 2 gerakan baru: angkat tongkat ke atas kepala (skill langit, heal, shield, pamungkas) dan tancapkan tongkat ke tanah (zona, duri, bambu, ranjau). Skill lain memakai ayunan serangan dasar. |
| Belum | Musuh yang bisa menyerang balik (AI), model 3D per murid, dan hadiah setelah menang. |

## v2.2.2 (19 Des 2026) · Pintu ke Ruang Pelatihan

| Bagian | Sekarang |
|---|---|
| Pintu keluar | Di ketiga arena 3D ada pintu kayu lengkung berpapan "Ruang Pelatihan" (Arena Pelatihan: tembok di belakang titik mulai; Arena Tutorial: tembok selatan di belakang lingkaran sihir; Benteng Arena: seberang gerbang utama). Mendekati lingkaran bercahaya di depan pintu memunculkan jendela "Pintu ke Ruang Pelatihan · Nanti progres mu hilang lho. Ga dapat hadiah, mampus." dengan tombol Keluar dan Tetap di sini. Keluar: pintu terbuka, aula Ruang Pelatihan terlihat di baliknya, murid melangkah masuk, layar menggelap, lalu tiba di halaman Ruang Pelatihan. Menjauh dari pintu menutup jendelanya. |
| Tombol keluar lain | "← Keluar", Esc, dan tombol back HP sekarang menanyakan hal yang sama dulu ("Keluar dari arena?"), lalu kembali ke layar sebelumnya. Back sekali lagi saat jendela terbuka = batal. |
| Loading screen | Loading screen lama ("MEMASUKI ARENA", lingkaran rune, bar) dipakai lagi setiap masuk arena 3D, dan menunggu sampai arena siap. Gambar latar per map bisa ditambahkan: `assets/realtime/loading-latih.jpg`, `loading-tutor.jpg`, `loading-benteng.jpg` (kalau belum ada, tampilan lama saja). |

## v2.2.1 (19 Des 2026) · Accurant Stage: real-time 3D

| Bagian | Sekarang |
|---|---|
| Nama | Accurant Arena jadi **Accurant Stage** (repo baru). Semua isi Accurant Arena v24.1 ikut dibawa. |
| Pertarungan real-time | Arena 3D (three.js) dari uji coba masuk ke game, di folder `arena3d/`. Bertempur (Roulette & Roster) membuka Benteng Arena 3D, Berlatih membuka Arena Pelatihan 3D, Tutorial membuka Arena Tutorial 3D. Lawan untuk sementara boneka latihan. Tombol "← Keluar", Esc, atau back HP kembali ke layar sebelumnya. Musik latar hening selama di arena. |
| Karakter | Untuk sementara hanya **Murid Akademi** (model 3D: lari santai, combo 3 serangan dasar 11-26) yang bisa dipakai. 30 murid Akademi lain tampil abu-abu dengan gembok dan keterangan "Belum bisa dipakai" di layar pilih karakter Bertempur dan Berlatih. Langkah tingkat kesulitan dan pilih lawan dilewati dulu. Atur di `js/realtime.js` dan `css/realtime.css`. |
| Simpanan | Accurant Stage memakai simpanan sendiri (`accurant_stage_...`) dan cache sendiri (`accurant-stage-...`), jadi tidak bertabrakan dengan Accurant Arena di alamat github.io yang sama. Saat pertama dibuka, progres Accurant Arena di HP yang sama disalin sekali (`js/stageData.js`). |

---

Riwayat sebelumnya (Accurant Arena):


## v24.1 (13 Des 2026) · Tombol back HP

| Bagian | Sekarang |
|---|---|
| Tombol back HP | Menekan back di HP sekarang kembali ke halaman sebelumnya di game (sama seperti tombol "← ..." di layar), tidak lagi menutup game. Jendela yang terbuka ditutup dulu: menu foto, pangkas foto, Edit Profil, konfirmasi, tas, panel skill. Saat bertarung, back membuka menu jeda; di menu jeda, back = Lanjut. Di tutorial, back = Keluar (dengan konfirmasi). Di Beranda, back pertama memunculkan "Tekan kembali sekali lagi untuk keluar", back kedua dalam 2 detik menutup game. Di laptop, tombol Esc melakukan hal yang sama. Atur di `js/backButton.js`. |

## v24 (12 Des 2026) · Murid Akademi

| Bagian | Sekarang |
|---|---|
| Daftar karakter | Hanya 30 murid Akademi dari Alex: Nowrt, Venesa, Rumia, Zoeel, Angel, Lira, Quinn, Mala, Peter, Nicolay, Leon, Rey, Eric, Vincent, Shelly, Steven, Lucaria, Jeff, Ficarne, Vlad, Garan, Clefa, Victor, Emanuel, Dinara, Julian, Loid, Mircea, Ruben, Liora. Tidak ada guru, tidak ada kedudukan, tidak ada wilayah lain. Semua terbuka sejak awal (kunci Imperium level 10 dihapus). Skill belum diubah. |
| Ganti nama / kelas | Sam → **Lira** (Sihir Api), Kanae → **Liora** (Sihir Anggrek), Napoleon → **Julian** (Sihir Cermin), Lucario → **Lucaria**, Emmanuel → **Emanuel**. Vincent jadi Sihir Timah, Mircea jadi Sihir Lahar, Angel jadi Sihir Sakura. Skill tetap seperti dulu. |
| Karakter yang dikeluarkan | Zaenal, Oleander, Eugeo, Alexandru, Vloryn, Raser, Gloo, Lylia, Clay, Marcel, Danzo, Milhyea, Zelonc, Simon Reinbert, Annerose, Loki Maurer, Kaiser, Neobert, "?". Data lengkapnya disimpan di `arsip/karakter_dihapus.js` (tidak dimuat game, bisa dikembalikan kapan saja). |
| Daftar & Ruang Belajar | Kedudukan tidak ditampilkan lagi. Kartu menampilkan kelas (mis. Sihir Api). Ensiklopedia disaring menurut Pernafasan / Sihir / Artefak. |
| Beranda | Toko, Museum, Kamar jadi tiga tombol sama besar (ikon bulat, judul, keterangan kecil, gambar tempat samar). Pergi dan Masuk sekeluarga di kanan. Kolom kiri dan kanan sama tinggi, tepi atas-bawahnya sejajar. Atur di `css/v24.css`. |
| Pergi | Berpetualang, Bertempur, dan 3 tujuan terkunci jadi tombol persegi panjang di tengah layar, bertumpuk ke bawah (dulu kartu besar dua kolom). Mula-mula hanya Berpetualang yang terlihat utuh; gulir ke bawah untuk tombol berikutnya. Atur di `js/v24.js` dan `css/v24.css`. Akademi Sihir tetap seperti v23. |
| Catatan | Tingkat kekuatan lama (Junior, Senior, Master, dst.) masih dipakai diam-diam untuk stat, pilihan lawan Berlatih, dan Roulette. |

## v23.1 (10 Des 2026)

| Bagian | Sekarang |
|---|---|
| Ruang Pelatihan | Gambar aula panorama baru (patung penjaga, lingkaran sihir). Kamera panorama bergeser pelan dari kiri ke kanan lalu balik (30 detik). Lihat Peralatan di rak tongkat kiri. |
| Peralatan | Gambar baru: gerbang besi berantai dengan 6 tongkat terkunci. |
| Tutorial tahap 1 | Gambar baru 3 boneka; sasaran pas di boneka, karakter di lingkaran sihir kiri. |
| Ambil Misi | Gambar ruang perang (meja peta, papan misi, perapian). |

## v23 (10 Des 2026) · Satu Dunia

| Bagian | Sekarang |
|---|---|
| Satu kota | Semua latar diganti gambar 21:9 baru dari Alex: semua halaman jadi tempat di satu ibu kota (Katedral Agung, jurang, Jembatan Panjang, Benteng Arena). Diganti: Beranda, Kamar, Akademi Sihir, Ruang Belajar, Pergi (gerbang + 2 kartu), Berpetualang, Berlatih, arena Berlatih, Tutorial tahap 2, Toko, Toko Artefak, Museum (gedung & ruang pamer), Menu Arena. |
| Halaman yang dulu kosong | Sekarang bergambar: Arena tempur (Benteng Arena dari dalam), Pilih Tim (ruang persiapan), Daftar Karakter & Data (galeri potret), Pengaturan (ruang jam), Baca (perpustakaan), Menang (tembok benteng melihat kota), Kalah (reruntuhan). Latar kastil buatan di arena tempur diganti gambar. |
| Arena Berlatih | Pakai satu gambar saja (halaman ritual), tidak diacak lagi. Tutorial tahap 3 & 4 juga pakai gambar ini. |
| Tombol ikut gambar | Akademi: Ruang Belajar di pintu utama, Ruang Pelatihan di jalan antara anglo kiri, Ambil Misi di tangga batu. Kamar: buku = Daftar Karakter, pena = Catatan, di meja baru. Tutorial tahap 2: sasaran tepat di 5 boneka depan. |
| Warna tiap tempat | Tombol kembali, label tombol, judul, dan bar atas memakai warna khas tempatnya: emas anglo (Beranda), merah perapian (Kamar), hijau tembaga (Akademi), ungu sihir (Pelatihan & Berlatih), merah panji (Arena), ungu kristal (Toko Artefak), kuningan (Pengaturan). Atur di `css/v23.css`. |
| Belum ada gambar baru | Tutorial tahap 1 (3 boneka) dan Catatan masih memakai gambar lama. |

## v22.1 (8 Des 2026)

| Bagian | Sekarang |
|---|---|
| Latar di-zoom lagi | Untuk sementara semua gambar latar kembali memenuhi layar seperti dulu (Beranda, Toko, Arena, Kamar, Catatan, Akademi, Ruang Belajar, Ambil Misi, Ruang Pelatihan, Peralatan, Berpetualang, Berlatih, arena latihan, tutorial). Pinggir buram dihapus. Tombol di atas gambar, boneka sasaran tutorial, dan tempat karakter berdiri ikut menyesuaikan. Ruang Pelatihan rata kiri supaya tombol Peralatan tidak terpotong di laptop. |

## v22 (4 Des 2026)

| Bagian | Sekarang |
|---|---|
| Gambar tidak di-zoom | Semua gambar latar (Kamar, Akademi, Ruang Belajar, Ruang Pelatihan, Peralatan, Berpetualang, Ambil Misi, Beranda, Toko, arena latihan, tutorial) tampil utuh. Sisa layar di kiri-kanan diisi versi buram dari gambar yang sama. Ruang Pelatihan tidak lagi menoleh kanan-kiri. |
| Surat izin dihapus | Pergi langsung masuk, tanpa surat. Isi tas surat izin dibuang. |
| Kamar | Baru, terinspirasi gambar 1 & 2: spanduk merah bergantung di kiri (foto berbingkai, nama, lambang pangkat besar, EXP, Edit Profil), piala kemenangan + koin di atas, gulungan perkamen di kanan (Catatan Tarung, Motto, **Absen Harian** 7 hari: 20/30/40/50/60/80/150 koin, putus sehari = mulai lagi dari hari 1), **Kabar Terakhir** (3 pertarungan terakhir) di bawah. Buku = Daftar Karakter, pena = **Catatan**. |
| Catatan | Menulis apa saja di kertas bergaris. Tersimpan otomatis, paling banyak 40 catatan × 3000 huruf. Bisa dihapus (ketuk Hapus dua kali). |
| Edit foto profil | Di layar pangkas ada tab **Galeri / Filter / Atur**. Filter: Normal, Hangat, Dingin, Senja, Hitam Putih, Sepia, Pudar, Dramatis, Arcane. Atur: Kecerahan, Kontras, Saturasi, Kehangatan, Putar 90°, Balik, Atur ulang. Hasil edit diingat saat foto dibuka lagi. |
| Beranda | Kamar pindah ke paling bawah kolom kiri (Toko & Museum tetap). Tombol **Masuk** di bawah Pergi = langsung ke Akademi Sihir. |
| Pergi | Kartu bergambar **Berpetualang** dan **Bertempur** (gambar tidak terpotong) + 3 tujuan terkunci. Hanya deretan kartunya yang digulir ke bawah. Akademi Sihir dihapus dari sini. |
| Akademi Sihir | Tombol Ruang Pelatihan lebih kecil, naik, di antara dua api unggun. Ambil Misi naik sedikit dan sekarang membuka **ruang perang** (gambar 6), isinya menyusul. Tombol kembali ke Beranda. |
| Ruang Belajar | Rak tab di kanan: **Pelajari** (panduan), **Karakter** (ensiklopedia semua karakter: status, skill, sudah dimiliki atau belum), **Ramuan** (semua ramuan & cara pakai), **Kuis** (3 soal per hari dari data game, +10 koin per jawaban benar, bonus +20 kalau benar semua). |
| Pertempuran | Bar keterangan dihapus (tulisan damage & efek sudah cukup). Di Berlatih & Tutorial karakter berdiri di tanah gambar latar, yang di belakang sedikit lebih kecil. Saat memilih sasaran, daftar skill diperkecil. |
| Tas | Kotak item ukuran tetap (dulu memanjang memenuhi tas di layar laptop), cahaya hijau = untuk teman, merah = untuk musuh, jumlah di lencana emas. Di Berlatih & Tutorial tas muncul di atas tengah dalam satu baris. |

## v21 (4 Des 2026)

| Bagian | Sekarang |
|---|---|
| Edit Profil | Mengikuti video rekaman: halaman sendiri dengan foto bulat + lambang pangkat, tautan "Edit foto atau bingkai", kotak Nama & Motto (label di dalam kotak), baris Bingkai foto & Pangkat. Semua langsung tersimpan. |
| Menu foto | Naik dari bawah. Tab Foto: Pilih dari galeri, Ambil foto, Hapus foto saat ini. Tab Bingkai: 5 warna bingkai. |
| Pangkas foto | Layar hitam dengan ✕ dan ✓ biru. Foto di dalam lingkaran (luar lingkaran digelapkan), grid 3x3 muncul saat digeser/dicubit, ketuk dua kali untuk zoom. Di samping: "Terbaru ▾" (foto yang pernah dipilih dari HP, maks 12, plus tombol Galeri HP & Kamera) atau "Gambar game". |
| Pangkat | Diganti jadi 6: Seed, Sprout, Grove, Forest, Ridge, Summit, dengan lambang dari Alex (`assets/v20/pangkat/`). 5 level per pangkat (Seed Lv 1-5 ... Summit Lv 26+). |
| Latar baru | Berlatih "Siapa lawanmu?" (`latihan-tanya.jpg`), Berpetualang (`petualang.jpg`), arena Berlatih acak `arena-latih-1.jpg` / `arena-latih-2.jpg`. Semua dipertajam 4x. |
| Tutorial | Tahap 1: sasaran = 3 boneka di gambar (`tut-boneka3.jpg`). Tahap 2: sasaran = 5 boneka terdepan (`tut-boneka5.jpg`, dicerminkan supaya boneka di sisi musuh). Tahap 3-4: gambar arena latihan 1 dan 2. Saat memilih sasaran, panel skill diperkecil supaya boneka tidak tertutup. |
| Perbaikan | Kartu "Sabar, guild-mu belum ada" sekarang di tengah (dulu bergeser ke kanan). |

## v20.1 (4 Des 2026)

| Bagian | Sekarang |
|---|---|
| Gambar rabun | Gambar kamar, ruang belajar, ruang pelatihan, peralatan, dan tongkat 3-6 aslinya hanya 512 piksel. Sekarang dipertajam 4x dengan AI upscaler (Real-ESRGAN) jadi 2048 piksel (tongkat 1024 piksel). Tongkat 1-2 diambil ulang dari file aslinya. |
| Foto profil | Disimpan 512 piksel (dulu 160 piksel), jadi tajam di layar HP. Foto asli (maks 1280 piksel) disimpan terpisah, jadi pangkas/zoom ulang tetap tajam. Foto lama yang sudah terlanjur kecil perlu diunggah ulang sekali. |
| Surat Izin | Tulisan di kertas sekarang tajam (efek miring 3D yang membuat tulisan buram dihapus). |

## v20 (3 Des 2026)

| Bagian | Sekarang |
|---|---|
| Beranda | Sesuai sketsa: profil kiri atas, koin & musik kanan atas. Kolom kiri: **Toko**, **Museum**, lalu **Kamar** (kotak lebih besar). Kartu besar **Pergi** di kanan menggantikan Masuk Arena. **Data, Setelan, Keluar** jadi ikon kecil di pojok kanan bawah. Bar menu bawah dihapus. Foto profil diketuk = masuk Kamar. Tulisan kecil di atas nama sekarang **pangkat**. |
| Kamar | Latar kamar (`assets/v20/kamar.jpg`). Bar profil kiri: foto, nama, pangkat, level & EXP, motto, catatan menang/kalah, jumlah karakter & surat. **Edit Profil**: ganti foto, pangkas (geser, cubit/zoom, putar), hapus foto, nama, motto, 5 warna bingkai foto. Buku di kiri meja = **Daftar Karakter** (dipindah dari beranda). Pena di tengah meja = **Surat Izin**. |
| Surat Izin | Secarik kertas: "Ingin pergi ke mana?" dengan 3 pilihan (berpetualang, akademi sihir, bertempur). Surat ditulis, dicap, lalu masuk tas. Paling banyak 5 surat per tujuan. Gratis. |
| Pergi | 5 tombol: Berpetualang, Akademi Sihir, Bertempur (= Menu Arena), 2 terkunci. Setiap kepergian ditagih **"Sudah punya surat izin?"** dan pemain menyerahkan surat yang cocok dari tasnya (surat terpakai). Kalau belum punya, ada tombol ke meja Kamar. |
| Berpetualang | Latar kastil (`assets/v20/kastil.jpg`): "Sabar, guild-mu belum ada". Surat dikembalikan ke tas. |
| Akademi Sihir | Gerbang (gambar kastil + tombol **Masuk**), lalu halaman akademi (`assets/v20/akademi.jpg`) dengan 3 tombol sama besar: **Ruang Belajar** (di pintu), **Ruang Pelatihan** (di atas tangga, panah kiri bawah), **Ambil Misi** (kiri bawah, panah kiri, segera hadir). |
| Ruang Belajar | Latar kelas (`assets/v20/kelas.jpg`). Bar kecil **Pelajari** di kanan, diketuk = melebar ke kiri, isinya panduan Baca (tombol Baca di Menu Arena dihapus). Panel tembus pandang. |
| Ruang Pelatihan | Latar aula latihan (`assets/v20/pelatihan.jpg`), kamera menoleh pelan ke kanan lalu ke kiri. Tombol **Berlatih** dan **Tutorial** (lebih kecil) di tengah. **Lihat Peralatan** di ujung kiri gambar (hilang saat kamera ke kanan). |
| Peralatan | Latar rak senjata (`assets/v20/peralatan.jpg`). 6 tongkat dengan keterangan keunggulan, semua "Tidak dijual" ("Kamu ga tau harganya, jangan dibeli dulu"). |
| Berlatih | "Siapa lawanmu?" Junior atau Senior, pilih 1-2 karakter, pilih Easy/Normal/Hard, lalu bertarung seperti biasa (jumlah lawan = jumlah timmu, hadiah seperti Roster). Hasil: tombol kembali ke Ruang Pelatihan. Latar arena sementara pakai gambar Ruang Pelatihan, menunggu gambar 16. |
| Tutorial | 4 tahap tanpa hadiah: 3 boneka (dasar menyerang), 5 boneka (skill area), 1 lawan yang membalas + semua ramuan gratis dengan penjelasan, lalu 2 lawan 2. Tim pinjaman Steven + Rey. Tas asli tidak tersentuh. Latar sementara pakai gambar Ruang Pelatihan, menunggu gambar 17 dan 18. |
| Pangkat | Sementara mengikuti level akun, 3 level per pangkat: Hukum Bumi (Seed, Sprout, Grove, Forest, Ridge, Summit), Hukum Langit (Gale, Thunder, Tempest, Aurora, Zenith), Hukum Bintang (Crescent, Equinox, Eclipse, Nova), Hukum Semesta (Nebula, Galaxy, Cosmos). Atur di `V20_RANKS` (`js/v20.js`). |
| Teknis | Kode baru di `js/v20.js` dan `js/tutorial.js`, gaya di `css/v20.css`. Surat, motto, bingkai, dan catatan menang/kalah ikut tersimpan (bagian `v20` di data simpanan). Cache offline dinaikkan ke v10. |

## v19 (3 Des 2026)

| Bagian | Sekarang |
|---|---|
| Beranda | Kotak profil (foto, nama, EXP) dibuat lebih kecil, sekitar 25% lebih ringkas, supaya latar lebih terlihat. Nanti foto profil akan membuka halaman profil sendiri. Gaya di `css/v19.css`. |
| Teknis | Cache offline dinaikkan ke v9. |

## v18 (3 Des 2026)

| Bagian | Sekarang |
|---|---|
| Menu Arena | Tombol **Baca** di kanan bawah, dengan ikon tumpukan kertas dan pensil. |
| Layar Baca | Panduan semua konsep arena dalam 9 bagian: Dasar Karakter, Alur Giliran, Efek Status, Shield, Energi, Ramuan, Artefak, Mode & Hadiah, Mekanik Khusus. Angka hadiah, timer, ramuan, dan artefak dibaca langsung dari data game, jadi ikut berubah kalau angkanya diubah. Teks lain ada di `js/baca.js`, gaya di `css/baca.css`. |
| Teknis | Cache offline dinaikkan ke v8. |

## v17 (2 Des 2026)

| Bagian | Sekarang |
|---|---|
| Menu Arena | Tombol **Roulette** dan **Roster** dibuat kecil dan pas di tengah layar, gambar benteng terlihat di sekelilingnya. |
| Pilih kesulitan | Kartu Easy/Normal/Hard/Extreme lebih kecil, sebaris di tengah. Layar pilih kesulitan & pilih tim memakai gambar benteng yang dibuat buram. |
| Beranda | Kartu **Masuk Arena** lebih kecil supaya gambar kota terlihat. |
| Toko & Toko Ramuan | Pintu menu lebih kecil dan berada di tengah layar. |
| Ramuan Jadi, Racik Ramuan, Daftar | Panel dibuat tembus pandang dan kartu ramuan lebih ringkas (10 ramuan muat hampir satu layar). |
| Toko Artefak | Latar baru: ruang artefak dengan etalase kaca (`assets/bg/toko-artefak.jpg`). Artefak tampil sebagai 4 kartu kecil berjajar, urutan sesuai sketsa: kotak lambang (jumlah dimiliki & harga di dalamnya), nama, **kotak tebal efek** (Serangan Kuat, Perisai Raksasa, Bangkit Kembali, Badai Beku), keterangan, lalu sasaran dalam kurung paling bawah, misalnya "(Single musuh)". Artefak biasa tetap memakai lambang, bukan gambar. |
| Teknis | Gaya baru di `css/v17.css`, Toko Artefak baru di `js/v17.js`. Cache offline dinaikkan ke v7. |

## v16 (2 Des 2026)

| Bagian | Sekarang |
|---|---|
| Musik | Dicoba langsung diputar saat game dibuka. Kalau browser HP melarang suara sebelum layar disentuh, muncul layar pembuka **"Ketuk untuk masuk"** dan musik mulai tepat saat pemain masuk. |
| Beranda | Latar baru: kota gotik dengan jembatan (`assets/bg/beranda.jpg`). Tombol **Beranda** di bawah dihapus. Foto profil baru: bingkai emas berputar, lencana level, gelar pemain menurut level akun (Pengembara, Kesatria Muda, Kesatria, Veteran, Komandan, Legenda; atur di `js/v16.js`). |
| Masuk Arena | Latar tembok benteng (`assets/bg/arena-menu.jpg`), kartu arena tembus pandang. |
| Museum | Gedung depan pakai gambar katedral baru. Data 10 artefak Cataclysm dicatat lengkap (harga, sasaran, efek) di `js/museum.js`. Tiap artefak tampil seperti **label koleksi museum** (No. Inv., nama, jenis, Sasaran/Daya/Efek/Nilai, keterangan). Catatan: "Kasta mu terlalu rendah, belum bisa membeli nya". |
| Toko | Latar pasar katedral (`assets/bg/toko.jpg`). Menu awal: **Toko Ramuan** dan **Toko Artefak**. |
| Toko Ramuan | Latar ruang alkemis (`assets/bg/alkemis.jpg`). Dua bar: **Ramuan Jadi** (kiri) dan **Racik Ramuan** (kanan). Di dalam keduanya latar yang sama dibuat buram. Ramuan Jadi memakai lambang alat seduh pixel art (`assets/bg/alat-seduh.svg`, gambar buatan sendiri). Racik Ramuan: fitur lama dengan bingkai kaca hijau baru. |
| Teknis | Gaya baru di `css/v16.css`, tampilan baru di `js/v16.js`. Video beranda lama (`assets/lobby.mp4`) dihapus. Cache offline dinaikkan ke v6. |

## v15 (1 Des 2026)

| Bagian | Sekarang |
|---|---|
| Karakter | Tidak dibeli lagi. Semua karakter terbuka sejak awal, kecuali **Imperium Military** (Vanguard, Sentinel, Imperator) yang terbuka di **level akun 10**. Pilihan karakter gratis di awal dihapus. Atur di `js/unlocks.js` (`IMPERIUM_UNLOCK_LEVEL`). |
| Beranda | Menu **Koleksi** dan **Museum lama** dihapus. Menu baru **Daftar** (semua karakter per wilayah & kedudukan, stat, skill; tanpa beli). |
| Toko | **Toko Karakter** dihapus. Ramuan jadi ditata ulang: tab Minum/Lempar + Tahap I-III, kartu dalam satu kisi (tidak perlu geser ke samping). Alat Bantu/Tiket/Kunci jadi tiga kotak kecil. |
| Museum | **Museum Artefak** baru: gedung + tombol Masuk, ruangan buram dengan "Artefact :" dan 3 kasta. **Cataclysm** berisi 10 artefak bergambar (ketuk untuk detail). **Nightmare** & **Extinction** terkunci ("Kamu belum bisa masuk"). Data di `js/museum.js`, gambar di `assets/museum/`. Museum hanya memamerkan: artefak belum bisa dibeli/dipakai. |
| Arena | Nama panjang di papan nama (Oleander, Alexandru) tidak lagi terpotong di tengah kata. |

## Update 3

| Karakter | Skill | Sekarang |
|---|---|---|
| Ruben | S3 Barrier Fire | Tiap kali diserang, penyerang kena balik 20% max HP Ruben (2 giliran) |
| Leon | S6 | Damage musuh dibalikkan **1,5x** |
| Gloo | S2 | Damage yang diterima dipantulkan ke **seluruh tim penyerang**, dibagi rata |
| Garan | S6 Zona Gravitasi | Dadu: 1 = lemah (x0,5, tanpa damage berjalan) · 2-3 = normal · 4-5 = x1,5 · 6 = x2 + stun semua musuh. Dadu tampil di layar |
| Annerose | S4 | Tanda kematian: batas eksekusi Curse of Death +25% per tanda (maks 4 = 2x) |
| Milhyea | S6 Deadly Eye | Hanya bisa dipakai ke musuh yang sudah **terkunci** oleh S2 |

Ubah tabel dadu Garan di `DICE_TABLE` (mechanics.js), besar tanda kematian di `DEATHMARK_STEP` / `DEATHMARK_MAX` (battle.js).

## Update 2 — sesuai jawaban & kartu

| Karakter | Skill | Sekarang |
|---|---|---|
| Kaiser | S6 | Damage semua musuh + **semua stat** (ATK, DEF, SPD) musuh turun 50% energi yang dipakai, **3 giliran** |
| Kaiser | S2 Kristal Menjalar | Kena 1 musuh lalu **menjalar ke musuh di sebelahnya** |
| Mircea | S2, S3 | Semburan Lava (-600, 1 musuh), Lahar Terjun (-1000, 1 musuh), dari kartu versi pertama |
| ? | S1-S6 | Sesuai kartu: Dingin (-100 semua + beku 1x), Cerah (+400 tim), Panas (-500), Hujan Petir (-400 **netral**), Badai Gelap (-700), Berantakan (-1000) |
| Clay | S5 | 2x damage terakhir yang diterima, dihantamkan ke 1 musuh |
| Clay | S6 | Meniru **semua 6 skill** 1 musuh selama 4 kesempatan (Clay punya 12 skill) |
| Clefa | S5 | Pemain **memilih** skill 1-5 musuh untuk disegel 2 giliran |
| Loki | S1 | Musuh pengguna **sihir** tidak bisa bermain 2 giliran |
| Loki | S4 | HP (sisa & max) tim **x2** selama 3 giliran, lalu sisa HP dibagi 2 |
| Loki | S5 | Semua ability 1 sekutu x2 (2 giliran), Loki tidak bisa bermain 2 giliran |
| Loki | S6 | Semua ability musuh x0,5 dan tim x1,5 selama 3 giliran |
| Vloryn | S4 | HP semua sekutu **disetarakan** dengan HP Vloryn saat itu |
| Vloryn | S5 | HP Vloryn dan 1 sekutu **bertukar** |
| Vloryn | S6 | Menghidupkan 1 sekutu (1000 di kartu), **tanpa** potong HP Vloryn |
| Angel | S6 | Sesuai kartu: menghidupkan 1 sekutu (+300) lalu **sekutu itu langsung bermain** |

"Pass off" di kartu aku baca sebagai: giliran langsung berganti seperti biasa (tidak ada main lagi).


## 1. Skill disesuaikan dengan tulisannya

| Karakter | Skill | Sekarang |
|---|---|---|
| Kaiser | S6 Pembentangan Kerajaan Iceland | Bukan racun lagi. Damage ke semua musuh, lalu ATK & DEF musuh turun sebesar 50% energi yang dipakai, 5 giliran. **(bentuk nerf = tebakan)** |
| Mala | S4 Area Musuh Full Sampah | Racun + musuh **tidak bisa disembuhkan** 4 giliran |
| Sam | S6 Tebasan Lautan Api | Bakar **selama Sam hidup** |
| Shelly | S6 Tinta Snowman Permanent | Racun **selama Shelly hidup** |
| Danzo | S6 Pasukan Alien | Serangan berjalan **selama Danzo hidup** |
| Quinn | S6 Domain: Legion Play | ATK, DEF, SPD semuanya naik 1,5x |
| Eugeo | S3 Sinar Pedang Suci | Heal hanya Eugeo + sekutu di sebelahnya |
| Peter | S5 Badai Cahaya Anugrah | Serang semua + pulihkan HP sendiri |
| Nicolay | S1 Petir Nyarar | Merambat ke 2 musuh dekat |
| Leon | S6 Lukisan Cincin Pembalik Damage | Kebal 1 giliran + damage dipantulkan penuh |
| Napoleon | S4 Bayangan Cermin | Damage yang masuk berkurang 50% (2 giliran) |
| Clefa | S6 Segel Mata Iblis | Skill 6 musuh **disegel sampai Clefa kalah** |
| Clefa | S5 Segel Suci | Skill terkuat musuh disegel 2 giliran **(tebakan)** |
| Victor | S6 Pengendalian Jiwa Musuh | Musuh dilukai ATK-nya sendiri |
| Dinara | S6 Sweet Garden | Kolam heal besar dibagi rata + timmu main lagi |
| Loki | S6 Penghakiman Tidak Adil | Musuh -50% damage **dan** tim +50% damage |
| Loki | S1 Penekanan Mana Musuh | Energi musuh -30% **(tebakan)** |
| Loki | S4 Kelipatan Pertahanan | Perisai = max HP tiap sekutu, 3 giliran **(tebakan durasi)** |
| Milhyea | Semua serangan | Menembus DEF (sesuai catatan kartu); S6 +50% ke target terkunci **(tebakan)** |
| Vloryn | S5 Pertukaran Jiwa | Tukar persentase HP dengan sekutu **(tebakan)** |
| Ruben S3 / Gloo S2 | Barrier Fire / Pantulan Slime | Perisai + pantul 50% / 30% **(tebakan persen)** |
| Ficarne | S4 Pasukan Bayangan | +50% kalau musuh tinggal 1 **(tebakan besar bonus)** |
| Garan | S6 Zona Gravitasi | Lempar dadu 1-6, kekuatan ikut dadu **(tebakan)** |
| Clay | S2-S6 | Sistem peniruan: perisai dari damage terakhir, tiru skill musuh berikutnya / sebelumnya / persis, balas 2x **(tebakan)** |

**Masih menunggu konsep:** Mircea S2 & S3, semua skill "?", arti "-200" (Garan S5), "-400" (Kanae S6), bonus pengantin (Lylia S1), Kaiser S2, Annerose S4.

Di `js/charactersExtra.js`, skill tebakan diberi komentar `/* TEBAKAN */` dan yang menunggu diberi `/* MENUNGGU */`.

## 2. Biaya energi dihitung dari kegunaan
Biaya tidak lagi naik per urutan slot. Rumusnya ada di `finalizeSkillCosts()` (charactersExtra.js):
- nilai skill = damage x jumlah target + heal + perisai + stun + buff/debuff + racun + efek khusus
- biaya = (15 + 52 x nilai) x pengali kedudukan (Mutation x0,7, Confer = % dari Energy)
- Artifact: max Charge = 2x skill termahal

Ubah `COST_BASE` / `COST_PER_VALUE` untuk membuat semua skill lebih murah/mahal sekaligus.

## 3. Arena beranimasi (`js/arenaFx.js`)
Latar hidup (siluet kastil, kabut, bara, rune berputar, kilat, obor), efek serangan per elemen
(api, es, petir, alam, air, bayangan, cahaya, angin, darah, besi), dan sorotan sinematik untuk skill 6.

## 4. Kode dirapikan
- Fungsi lama di battle.js yang sudah diganti mechanics.js dihapus (tidak ada lagi dua versi).
- File/kode mati dihapus: lobby.js, tombol layar penuh, CSS hero lobi, fungsi kosong.
- Komentar yang sudah tidak benar diperbarui.
- Video lobi dikecilkan dari 52 MB jadi 0,8 MB (1280px).

## Tabel biaya baru
| Karakter | Kedudukan | Max | S1 | S2 | S3 | S4 | S5 | S6 |
|---|---|---|---|---|---|---|---|---|
| Nowrt | Senior | 420 Mana | 60 | 95 | 100 | 130 | 185 | 150 |
| Venesa | Junior | 460 Mana | 50 | 125 | 100 | 120 | 250 | 245 |
| Zaenal | Junior | 400 Mana | 60 | 80 | 120 | 140 | 140 | 85 |
| Rumia | Senior | 560 Mana | 75 | 100 | 110 | 200 | 195 | 220 |
| Zoeel | Junior | 440 Mana | 35 | 60 | 145 | 120 | 140 | 245 |
| Oleander | Junior | 440 Mana | 55 | 65 | 85 | 95 | 90 | 110 |
| Angel | Junior | 440 Mana | 120 | 120 | 65 | 110 | 90 | 195 |
| Sam | Junior | 440 Mana | 35 | 50 | 70 | 90 | 110 | 150 |
| Quinn | Junior | 500 Mana | 70 | 60 | 40 | 65 | 100 | 200 |
| Mala | Junior | 460 Mana | 35 | 65 | 80 | 215 | 130 | 225 |
| Eugeo | Junior | 450 Mana | 55 | 70 | 60 | 110 | 85 | 115 |
| Peter | Junior | 440 Mana | 50 | 70 | 60 | 95 | 135 | 245 |
| Nicolay | Junior | 410 Charge | 75 | 60 | 70 | 95 | 150 | 205 |
| Leon | Junior | 500 Mana | 60 | 60 | 110 | 115 | 95 | 265 |
| Alexandru | Junior | 440 Mana | 60 | 70 | 60 | 165 | 115 | 145 |
| Vloryn | Junior | 440 Mana | 55 | 75 | 110 | 75 | 75 | 195 |
| Rey | Junior | 440 Mana | 45 | 90 | 105 | 50 | 145 | 120 |
| Eric | Junior | 440 Mana | 140 | 50 | 95 | 110 | 110 | 185 |
| Vincent | Junior | 460 Mana | 70 | 60 | 35 | 50 | 85 | 185 |
| Shelly | Junior | 440 Mana | 40 | 70 | 110 | 130 | 85 | 195 |
| Raser | Junior | 440 Mana | 50 | 75 | 125 | 130 | 55 | 135 |
| Steven | Junior | 440 Mana | 35 | 70 | 130 | 35 | 155 | 145 |
| Gloo | Junior | 440 Mana | 70 | 135 | 155 | 110 | 60 | 180 |
| Lucario | Junior | 480 Mana | 55 | 60 | 75 | 130 | 100 | 135 |
| Jeff | Junior | 440 Mana | 35 | 90 | 70 | 65 | 135 | 270 |
| Ficarne | Senior | 528 Mana | 50 | 60 | 100 | 150 | 145 | 130 |
| Garan | Senior | 576 Mana | 85 | 85 | 130 | 90 | 110 | 295 |
| Vlad | Senior | 528 Mana | 60 | 80 | 80 | 130 | 185 | 225 |
| Lylia | Senior | 528 Mana | 65 | 65 | 270 | 110 | 110 | 130 |
| Clefa | Senior | 576 Mana | 50 | 55 | 90 | 270 | 80 | 145 |
| Victor | Master | 987 Mana | 105 | 160 | 175 | 275 | 270 | 270 |
| Kanae | Master | 268 Energy | 24 | 40 | 41 | 55 | 77 | 51 |
| Clay | Master | 268 Energy | 21 | 33 | 47 | 37 | 43 | 75 |
| Emmanuel | Master | 924 Mana | 70 | 85 | 230 | 215 | 350 | 430 |
| Dinara | Master | 924 Mana | 80 | 95 | 165 | 160 | 370 | 580 |
| Marcel | Master | 760 Charge | 120 | 130 | 140 | 160 | 250 | 380 |
| Napoleon | Sovereign | 658 Mana | 100 | 180 | 135 | 80 | 155 | 240 |
| Danzo | Aberation | 792 Energy | 65 | 85 | 70 | 125 | 145 | 350 |
| Milhyea | Aberation | 450 Charge | 100 | 160 | 155 | 200 | 195 | 225 |
| Mircea | Vanguard | 1144 Mana | 140 | 175 | 265 | 310 | 535 | 800 |
| Zelonc | Vanguard | 332 Energy | 34 | 50 | 113 | 65 | 95 | 36 |
| Simon Reinbert | Vanguard | 1144 Mana | 240 | 310 | 265 | 240 | 485 | 585 |
| Ruben | Vanguard | 1248 Mana | 105 | 240 | 415 | 295 | 680 | 690 |
| Annerose | Sentinel | 1363 Mana | 180 | 145 | 395 | 230 | 585 | 330 |
| Loki Maurer | Sentinel | 1392 Mana | 405 | 645 | 245 | 495 | 405 | 975 |
| Kaiser | Sentinel | 413 Energy | 51 | 78 | 141 | 248 | 165 | 205 |
| Neobert | Devil | 1408 Energy | 90 | 150 | 245 | 230 | 315 | 845 |
| ? | Devil | 408 Energy | 89 | 53 | 72 | 43 | 95 | 129 |
| Loid | Pluto | 1440 Mana | 125 | 185 | 200 | 355 | 500 | 295 |
