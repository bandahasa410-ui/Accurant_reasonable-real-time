/* ============================================
   ACCURANT STAGE - SLOT DUNIA (mode petualangan)
   Open world nanti diisi DI FILE INI. Mesin (dunia.js, petualang.js) tidak perlu dibongkar.
   Cara menambah wilayah, NPC, musuh, peti, pintu: baca ../PANDUAN_DUNIA.md

   UKURAN DUNIA
   - Dunia = kisi sel persegi, 1 sel = 48 x 48 meter. x ke timur, z ke selatan.
   - Batas: sel -16 sampai 15 di kedua arah = 32 x 32 sel, sekitar 1,5 x 1,5 km.
   - Satu wilayah memakai satu sel atau lebih. Sel yang kosong tidak bisa dimasuki.
   - Hanya wilayah di dekat murid yang dimuat, sisanya dilepas dari memori (supaya ringan di HP).
   ============================================ */

export const DUNIA = {
  sel: 48,              // meter per sel
  batas: [-16, 15],     // nomor sel terkecil & terbesar
  radiusMuat: 34,       // wilayah dimuat kalau jaraknya dari murid kurang dari ini (meter)
  radiusLepas: 56,      // wilayah dilepas kalau lebih jauh dari ini
  mulai: "lapangan_uji",
};

/* Semua posisi di dalam wilayah dihitung dari TENGAH wilayahnya, jadi wilayah bisa dipindah
   cukup dengan mengganti "sel". Isi yang tidak dipakai boleh dihapus. */
export const WILAYAH = [
  {
    id: "lapangan_uji",
    nama: "Lapangan Uji",
    sel: [0, 0, 1, 1],                       // [x, z, lebar, panjang] dalam sel
    bangun: "lapangan",                      // pembangun pemandangan (lihat PEMBANGUN di dunia.js)
    warna: [70, 82, 58],                     // warna tanah untuk pembangun "lapangan"
    aman: true,                              // HP pulih pelan di sini
    titikAman: { x: 0, z: 12, yaw: 180 },    // tempat mulai & bangun lagi setelah tumbang (derajat, 180 = menghadap utara)
    npc: [{ id: "penjaga_guild", x: 0, z: 3, hadap: 0 }],
    monster: [], peti: [], pintu: [],
  },
  {
    id: "padang_goblin",
    nama: "Padang Goblin",
    sel: [0, -1, 1, 1],
    bangun: "lapangan",
    warna: [82, 80, 54],
    npc: [], peti: [], pintu: [],
    monster: [
      { id: "g1", jenis: "goblin", x: -7, z: 6, level: 1, muncul: 40 },   // muncul = detik sampai muncul lagi
      { id: "g2", jenis: "goblin", x: 6, z: 3, level: 1, muncul: 40 },
      { id: "g3", jenis: "goblin", x: -12, z: -6, level: 1, muncul: 40 },
      { id: "g4", jenis: "goblin", x: 14, z: -8, level: 2, muncul: 40 },
      { id: "k1", jenis: "kurcaci", x: 3, z: -11, level: 1, muncul: 40 },
      { id: "k2", jenis: "kurcaci", x: -5, z: -15, level: 1, muncul: 40 },
      { id: "k3", jenis: "kurcaci", x: 16, z: 10, level: 1, muncul: 40 },
    ],
  },
  {
    id: "sarang_pohon",
    nama: "Sarang Monster Pohon",
    sel: [0, -2, 1, 1],
    bangun: "lapangan",
    warna: [52, 62, 48],
    syarat: { misi: "ujian_guild", tahapMin: 1 },            // terkunci sampai syarat terpenuhi
    pesanKunci: "Segel sihir menutup sarang ini.",
    npc: [],
    monster: [{ id: "pohon", jenis: "monster_pohon", x: 0, z: -4, level: 1, sekali: true }],
    peti: [{ id: "peti_sarang", x: 0, z: -14, koin: 40, isi: { perban: 2, inti_mana: 1, lencana_guild: 1 }, syarat: { misi: "ujian_guild", tahapMin: 2 }, pesanKunci: "Kalahkan Monster Pohon dulu." }],
    pintu: [{ id: "pulang", nama: "Pintu ke Lapangan Uji", x: 9, z: -14, hadap: 0, ke: ["lapangan_uji", 0, 9], syarat: { misi: "ujian_guild", tahapMin: 3 }, pesanKunci: "Pintunya belum bisa dibuka." }],
  },
];
