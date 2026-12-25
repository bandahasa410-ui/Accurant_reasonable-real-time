/* ============================================
   DAFTAR MISI. Misi dimulai dari dialog (aksi mulaiMisi), lalu berjalan tahap demi tahap.
   Jenis tahap:
     kalahkan  { target: { <jenis monster>: jumlah } }
     buka      { target: <id peti> }
     bicara    { target: <id npc> }
     datangi   { target: <id wilayah> }
     kumpulkan { target: { <id item>: jumlah } }
   ============================================ */
export const MISI = {
  kiriman: {
    nama: "Kiriman di Seberang",
    tahap: [
      { jenis: "buka", target: "peti_kincir", teks: "Seberangi jembatan dan periksa peti di kaki kincir" },
      { jenis: "bicara", target: "mira", teks: "Laporkan kepada Mira di lumbung" },
    ],
    hadiah: { exp: 45, koin: 25, item: { perban: 1 } },
  },
  ujian_guild: {
    nama: "Ujian Masuk Guild",
    tahap: [
      { jenis: "kalahkan", target: { goblin: 3, kurcaci: 2 }, teks: "Kalahkan musuh di Padang Goblin" },
      { jenis: "kalahkan", target: { monster_pohon: 1 }, teks: "Kalahkan Monster Pohon di sarangnya" },
      { jenis: "buka", target: "peti_sarang", teks: "Buka peti di sarang" },
      { jenis: "bicara", target: "penjaga_guild", teks: "Kembali ke Penjaga Guild" },
    ],
    hadiah: { exp: 120, koin: 100, item: { perban: 3 } },
  },
};

