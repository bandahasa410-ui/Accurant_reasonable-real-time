/* ============================================
   DAFTAR MONSTER. Tambah monster = tambah satu isian di sini.
   Angka memakai skala 30 murid real-time (HP murid rata-rata 480), hasil mengalikan skala lama kira-kira 4x
   (goblin 10-50, kurcaci 5-25, monster pohon 35-120). HP Monster Pohon dinaikkan lagi karena ia mini-boss.

   model    : bentuk 3D (lihat MODEL di ../model.js)
   lihat    : mulai mengejar kalau murid sedekat ini (meter); kejar = jarak terjauh dari tempatnya sebelum pulang
   serangan : dicoba berurutan, yang jaraknya cocok dan jedanya habis dipakai
     pukul   = ayunan ke depan            { jangkau, sudut }
     lempar  = melempar batu              { jangkau, dekat (tidak dipakai kalau lebih dekat dari ini), laju }
     hantam  = lingkaran di sekitar badan { jangkau }
     akar    = duri akar di bawah murid   { jangkau, lebar }
     ancang  = detik tanda merah sebelum kena, jadi bisa dihindari · efek = efek status (slow, root: detik)
   ============================================ */
export const MONSTER = {
  goblin: {
    nama: "Goblin", model: "goblin", hp: 140, mp: 80, laju: 3.1, r: 0.34, tinggi: 1.25,
    lihat: 9, kejar: 20, exp: 12, koin: [3, 6],
    jatuhan: [{ item: "taring_goblin", peluang: 0.6 }, { item: "perban", peluang: 0.15 }],
    serangan: [{ jenis: "pukul", dmg: [14, 20], jangkau: 1.5, sudut: 100, ancang: 0.5, jeda: 1.5 }],
  },
  kurcaci: {
    nama: "Kurcaci", model: "kurcaci", hp: 80, mp: 60, laju: 2.5, r: 0.34, tinggi: 1.15,
    lihat: 11, kejar: 20, exp: 10, koin: [4, 8], jaga: 6,        // jaga = jarak bertarung yang disukai
    jatuhan: [{ item: "bijih_besi", peluang: 0.6 }],
    serangan: [
      { jenis: "pukul", dmg: [10, 14], jangkau: 1.4, sudut: 90, ancang: 0.45, jeda: 1.6 },
      { jenis: "lempar", dmg: [12, 17], jangkau: 9, dekat: 2, laju: 10, ancang: 0.6, jeda: 2.4 },
    ],
  },
  monster_pohon: {
    nama: "Monster Pohon", model: "pohon", bos: true, hp: 900, mp: 260, laju: 1.5, r: 0.85, tinggi: 3.4,
    lihat: 13, kejar: 18, exp: 60, koin: [30, 45],
    jatuhan: [{ item: "kayu_tua", peluang: 1, jumlah: 2 }],
    serangan: [
      { jenis: "hantam", dmg: [42, 54], jangkau: 3.2, ancang: 1.0, jeda: 4 },
      { jenis: "akar", dmg: [32, 42], jangkau: 13, lebar: 3, ancang: 0.95, jeda: 3.2, efek: { root: 0.8 } },
    ],
  },
};
export const PER_LEVEL = { hp: 0.15, dmg: 0.1, hadiah: 0.2 };     // tambahan tiap level monster di atas 1
