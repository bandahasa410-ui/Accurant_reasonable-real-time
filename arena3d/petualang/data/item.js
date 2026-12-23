/* DAFTAR ITEM petualangan. pakai: { hp } / { mp } = bisa dipakai dari tas. Tanpa "pakai" = bahan atau benda misi. */
export const ITEM = {
  perban: { nama: "Perban", ikon: "🩹", ket: "Memulihkan 120 HP.", pakai: { hp: 120 }, maks: 20 },
  inti_mana: { nama: "Ramuan Inti Mana", ikon: "🧪", ket: "Memulihkan 100 MP.", pakai: { mp: 100 }, maks: 20 },
  taring_goblin: { nama: "Taring Goblin", ikon: "🦷", ket: "Bahan dari Goblin.", maks: 99 },
  bijih_besi: { nama: "Bijih Besi", ikon: "🪨", ket: "Bahan dari Kurcaci.", maks: 99 },
  kayu_tua: { nama: "Kayu Tua", ikon: "🪵", ket: "Bahan dari Monster Pohon.", maks: 99 },
  lencana_guild: { nama: "Lencana Guild", ikon: "🏅", ket: "Bukti lulus Ujian Masuk Guild.", maks: 1 },
};
