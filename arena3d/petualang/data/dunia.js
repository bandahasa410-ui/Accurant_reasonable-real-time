/* ============================================
   ACCURANT STAGE - SLOT DUNIA (mode petualangan)
   Wilayah terbuka dan interior diatur di sini. Mesin (dunia.js, petualang.js) tidak perlu dibongkar.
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
  // ID lama dipertahankan untuk simpanan yang sudah ada.
  {
    id: "lapangan_uji", nama: "Desa Arunika", sel: [0, 0, 1, 1], bangun: "desa",
    aman: true, titikAman: { x: -1.2, z: 9, yaw: 180 },
    pintu: [
      { id: "guild", nama: "Balai Guild", x: -8, z: -7.2, ke: ["balai", 0, 4], terpasang: true },
      { id: "toko", nama: "Toko Bekal", x: 9, z: -5.7, ke: ["kedai", 0, 4], terpasang: true },
      { id: "hotel", nama: "Hotel Lentera", x: 8.7, z: 6, ke: ["kamar", 0, 4], terpasang: true },
    ],
    layanan: [
      { id: "papan", nama: "Papan pengumuman", aksi: "Baca", x: -4.4, z: -5.9 },
    ],
  },
  {
    id: "balai", nama: "Balai Guild", sel: [5, 0, 1, 1], bangun: "ruang", aman: true,
    npc: [{ id: "penjaga_guild", x: 0, z: -3.5 }],
    pintu: [{ id: "keluar_guild", nama: "Ke alun-alun", x: 0, z: 7.6, ke: ["lapangan_uji", -8, -4.6], yaw: 0, terpasang: true }],
  },
  {
    id: "kedai", nama: "Toko Bekal", sel: [8, 0, 1, 1], bangun: "ruang", aman: true,
    npc: [{ id: "saudagar", x: 0, z: -3.5 }],
    pintu: [{ id: "keluar_toko", nama: "Ke alun-alun", x: 0, z: 7.6, ke: ["lapangan_uji", 9, -3], yaw: 0, terpasang: true }],
  },
  {
    id: "kamar", nama: "Hotel Lentera · Kamar 01", sel: [11, 0, 1, 1], bangun: "ruang", aman: true,
    layanan: [{ id: "tidur", nama: "Tempat tidur", aksi: "Istirahat", x: -3.3, z: -3.5 }],
    pintu: [{ id: "keluar_hotel", nama: "Ke alun-alun", x: 0, z: 7.6, ke: ["lapangan_uji", 6, 6], yaw: 270, terpasang: true }],
  },
  {
    id: "lembah", nama: "Lembah Kincir", sel: [0, 2, 1, 1], bangun: "lembah", aman: true,
    npc: [{ id: "mira", x: -6, z: -11, hadap: 70 }],
    peti: [{ id: "peti_kincir", x: 9, z: 14, isi: { inti_mana: 1, perban: 2 },
      syarat: { misi: "kiriman" }, pesanKunci: "Minta izin Mira di dekat lumbung, di utara jembatan." }],
  },
  {
    id: "padang_goblin",
    nama: "Padang Goblin",
    sel: [0, -2, 1, 1],
    bangun: "rimba",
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
    sel: [0, -3, 1, 1],
    bangun: "rimba",
    warna: [52, 62, 48],
    syarat: { misi: "ujian_guild", tahapMin: 1 },            // terkunci sampai syarat terpenuhi
    pesanKunci: "Segel sihir menutup sarang ini.",
    npc: [],
    monster: [{ id: "pohon", jenis: "monster_pohon", x: 0, z: -4, level: 1, sekali: true }],
    peti: [{ id: "peti_sarang", x: 0, z: -14, koin: 40, isi: { perban: 2, inti_mana: 1, lencana_guild: 1 }, syarat: { misi: "ujian_guild", tahapMin: 2 }, pesanKunci: "Kalahkan Monster Pohon dulu." }],
    pintu: [{ id: "pulang", nama: "Pintu ke Desa Arunika", x: 9, z: -14, hadap: 0, ke: ["lapangan_uji", -8, -3], syarat: { misi: "ujian_guild", tahapMin: 3 }, pesanKunci: "Pintunya belum bisa dibuka." }],
  },
];


// Dunia luar 8 × 8. Interior berada di luar kisi ini.
const nama = {
  kota:"Pinggiran Arunika", barat:"Padang Angin", kuil:"Hutan Purba",
  utara:"Rimba Utara", timur:"Danau Cermin", puing:"Kerajaan yang Hilang",
  selatan:"Ladang Selatan", dusun:"Dusun Nelayan", tambang:"Tambang Kabut"
};
const lokasi = {
  "-3,-3":["kuil_lumut","Kuil Lumut",5,-4],
  "-3,0":["ek_tua","Bukit Ek Tua",-4,3],
  "-3,2":["galian","Tambang Kabut",6,-8],
  "2,-3":["gerbang_lama","Gerbang Raja",5,-13],
  "2,2":["nelayan","Dusun Nelayan",-9,-4],
  "-1,-3":["perkemahan","Kemah Pemburu",7,5],
  "1,3":["gandum","Kincir Selatan",-7,4],
  "2,-1":["air_terjun","Air Terjun Bertingkat",0,-16]
};
for(let z=-4;z<=3;z++) for(let x=-4;x<=3;x++){
  if(WILAYAH.some(w=>w.sel[0]===x && w.sel[1]===z)) continue;
  const bioma = z < -1 ? (x < -1 ? "kuil" : x>0 ? "puing":"utara")
    : z > 1 ? (x < -1 ? "tambang" : x>1 ? "dusun":"selatan")
    : x < -1 ? "barat" : x>1 ? "timur" : "kota";
  const t=lokasi[[x,z]];
  const w={id:t?.[0] || "luar_"+(x+4)+"_"+(z+4),nama:x===2&&z===-4?"Kerajaan Accurant":t?.[1] || nama[bioma],
    sel:[x,z,1,1],aman:true,bioma,bangun:bioma==="kota"?"pinggir":"alam"};
  if(t) w.peti=[{id:"peti_"+t[0],x:t[2],z:t[3],isi:{perban:1, inti_mana:1}}];
  WILAYAH.push(w);
}
