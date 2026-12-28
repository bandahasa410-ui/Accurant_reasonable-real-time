/* ============================================
   NPC & DIALOG. Untuk tiap NPC, isian dialog dibaca dari atas; yang "jika"-nya cocok pertama dipakai.
   jika    : syarat (lihat cekSyarat di ../progres.js). Kosong = selalu cocok.
   baris   : kalimat yang tampil satu per satu.
   pilihan : [{ teks, aksi: { mulaiMisi: <id> }, balas: [kalimat] }] di akhir baris (boleh kosong).
   ============================================ */
export const NPC = {
  penjaga_hotel:{nama:"Penjaga Hotel",dialog:[{baris:["Selamat datang di Hotel Sumbing. Murid Akademi menginap gratis."]}]},
  saudagar: {
    nama: "Ranu · Perbekalan",
    dialog: [{ baris: ["Aku menerima bahan dari Padang Goblin. Mau tukar apa hari ini?"],
      pilihan: [
        { teks: "1 taring → 1 perban", aksi: { tukar: "taring_goblin" } },
        { teks: "1 bijih → 1 ramuan mana", aksi: { tukar: "bijih_besi" } },
        { teks: "Batal" },
      ] }],
  },
  mira: {
    nama: "Mira · Penjaga lumbung",
    dialog: [
      { jika: { selesai: "kiriman" }, baris: ["Terima kasih! Sekarang para penggiling bisa kembali bekerja."] },
      { jika: { misi: "kiriman", tahapMin: 1 }, baris: ["Segelnya masih utuh? Syukurlah. Ambil bekal ini untuk perjalananmu."] },
      { jika: { misi: "kiriman" }, baris: ["Seberangi jembatan ke selatan. Cari peti di kaki kincir sebelah timur."] },
      { baris: ["Kiriman dari kota belum sampai. Bisakah kamu periksa peti di kaki kincir, di seberang jembatan?"],
        pilihan: [{ teks: "Aku akan periksa", aksi: { mulaiMisi: "kiriman" } }, { teks: "Lain kali" }] },
    ],
  },
  penjaga_guild: {
    nama: "Penjaga Guild",
    model: "penjaga",
    dialog: [
      {
        jika: { selesai: "ujian_guild" },
        baris: ["Lencanamu sudah sah. Mira di lumbung selatan sering butuh bantuan.", "Padang Goblin tetap terbuka kalau kamu mau mengasah sihir."],
      },
      {
        jika: { misi: "ujian_guild", tahapMin: 3 },
        baris: ["Itu lencananya? Berarti Monster Pohon benar-benar tumbang.", "Mulai hari ini guild mengakuimu. Ini hadiahmu."],
      },
      {
        jika: { misi: "ujian_guild", tahapMin: 1 },
        baris: ["Segel sarangnya sudah kubuka. Jalan terus ke utara, lewati Padang Goblin.", "Kalau tanah di bawahmu memerah, pindah. Itu akarnya."],
      },
      {
        jika: { misi: "ujian_guild" },
        baris: ["Lewati jalan ke utara. Tiga Goblin dan dua Kurcaci, lalu segel sarangnya kubuka."],
      },
      {
        baris: ["Kamu murid Akademi, ya? Guild baru menerima yang lulus ujian.", "Goblin dan Kurcaci menguasai padang di utara, dan ada Monster Pohon di sarang belakangnya."],
        pilihan: [
          { teks: "Aku ikut ujiannya", aksi: { mulaiMisi: "ujian_guild" }, balas: ["Bagus. Bawa perban ini. Kalau tumbang, kamu bangun lagi di alun-alun."] },
          { teks: "Nanti dulu" },
        ],
      },
    ],
  },
};
/** Barang yang diberikan saat misi dimulai. */
export const BEKAL = { ujian_guild: { perban: 3 } };

