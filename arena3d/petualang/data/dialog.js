/* ============================================
   NPC & DIALOG. Untuk tiap NPC, isian dialog dibaca dari atas; yang "jika"-nya cocok pertama dipakai.
   jika    : syarat (lihat cekSyarat di ../progres.js). Kosong = selalu cocok.
   baris   : kalimat yang tampil satu per satu.
   pilihan : [{ teks, aksi: { mulaiMisi: <id> }, balas: [kalimat] }] di akhir baris (boleh kosong).
   ============================================ */
export const NPC = {
  penjaga_guild: {
    nama: "Penjaga Guild",
    model: "penjaga",
    dialog: [
      {
        jika: { selesai: "ujian_guild" },
        baris: ["Lencanamu sudah sah. Untuk sekarang belum ada misi lain.", "Padang Goblin tetap terbuka kalau kamu mau mengasah sihir."],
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
        baris: ["Padangnya ada di utara. Tiga Goblin dan dua Kurcaci, lalu segel sarangnya kubuka."],
      },
      {
        baris: ["Kamu murid Akademi, ya? Guild baru menerima yang lulus ujian.", "Goblin dan Kurcaci menguasai padang di utara, dan ada Monster Pohon di sarang belakangnya."],
        pilihan: [
          { teks: "Aku ikut ujiannya", aksi: { mulaiMisi: "ujian_guild" }, balas: ["Bagus. Bawa perban ini. Kalau tumbang, kamu bangun lagi di sini."] },
          { teks: "Nanti dulu" },
        ],
      },
    ],
  },
};
/** Barang yang diberikan saat misi dimulai. */
export const BEKAL = { ujian_guild: { perban: 3 } };
