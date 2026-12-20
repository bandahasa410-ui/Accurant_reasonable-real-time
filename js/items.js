/* ============================================
   ACCURANT - ITEMS.JS
   Database item Toko (Ramuan & Mantra) dan inventori pemain.
   (Pemakaian item di pertarungan giliran lama sudah dihapus.)

   PENJELASAN FIELD ITEM:
   - category: "potion" (Ramuan) atau "spell" (Artefak) - nama kode
     "spell" dipertahankan di data, tapi ditampilkan sebagai "Artefak"
     di layar Toko dan panel item.
   - target: "single_ally" | "all_allies" | "single_enemy" |
             "all_enemies" | "single_fallen_ally" (sekutu yang sudah kalah)
   - effect.type: "heal" | "mana" | "cleanse" | "buff" | "debuff" |
                  "dot" | "shield" | "stun" | "execute_attack" | "revive"
   Semua angka efek item bersifat TETAP (tidak tergantung attack
   karakter manapun), karena item dipakai "oleh pemain", bukan oleh
   karakter tertentu.
   ============================================ */

const ITEM_DATABASE = [

  // ===== RAMUAN (POTION) - target satu orang =====
  { id: "potion_heal", name: "Ramuan Embun Hidup", category: "potion", price: 60,
    target: "single_ally", effect: { type: "heal", amount: 70 },
    description: "Memulihkan 70 HP ke satu karakter." },

  { id: "potion_mana", name: "Ramuan Inti Mana", category: "potion", price: 60,
    target: "single_ally", effect: { type: "mana", amount: 50 },
    description: "Memulihkan 50 mana ke satu karakter." },

  { id: "potion_cure", name: "Ramuan Pemurni Jiwa", category: "potion", price: 70,
    target: "single_ally", effect: { type: "cleanse" },
    description: "Menghapus racun, bakar, stun, dan debuff dari satu karakter." },

  { id: "potion_attack_buff", name: "Ramuan Darah Garang", category: "potion", price: 80,
    target: "single_ally", effect: { type: "buff", stat: "attack", percent: 0.25, turns: 3 },
    description: "Meningkatkan ATK satu karakter +25% selama 3 giliran." },

  // ===== RAMUAN LEMPAR (SPLASH) - area, efek lebih pendek =====
  { id: "splash_heal", name: "Ramuan Lempar Embun Hidup", category: "potion", price: 140,
    target: "all_allies", effect: { type: "heal", amount: 40 },
    description: "Memulihkan 40 HP ke SELURUH timmu sekaligus." },

  { id: "splash_cure", name: "Ramuan Lempar Pemurni", category: "potion", price: 150,
    target: "all_allies", effect: { type: "cleanse" },
    description: "Menghapus racun, bakar, stun, dan debuff dari SELURUH timmu." },

  { id: "splash_poison", name: "Ramuan Lempar Bisa Rimba", category: "potion", price: 150,
    target: "all_enemies", effect: { type: "dot", stat: "poison", amount: 18, turns: 2 },
    description: "Meracuni SELURUH musuh, damage bertahap selama 2 giliran." },

  // ===== MANTRA (SPELL) - mahal, efek besar =====
  { id: "spell_execute", name: "Artefak Tebasan Senja", category: "spell", price: 300,
    target: "single_enemy", effect: { type: "execute_attack", damage: 90, thresholdPercent: 0.2 },
    description: "Serangan kuat; musuh dengan HP di bawah 20% langsung tumbang." },

  { id: "spell_barrier", name: "Artefak Benteng Abadi", category: "spell", price: 280,
    target: "single_ally", effect: { type: "shield", amount: 150 },
    description: "Memberi perisai raksasa (150) ke satu karakter." },

  { id: "spell_revive", name: "Artefak Napas Terakhir", category: "spell", price: 350,
    target: "single_fallen_ally", effect: { type: "revive", percent: 0.4 },
    description: "Menghidupkan kembali satu karakter yang kalah dengan 40% HP." },

  { id: "spell_storm_stun", name: "Artefak Badai Pembeku", category: "spell", price: 320,
    target: "all_enemies", effect: { type: "stun", chance: 1, turns: 1 },
    description: "Membekukan SELURUH musuh, melewati giliran berikutnya." }

];

/**
 * Inventori pemain: itemId -> jumlah dimiliki. Kosong di awal,
 * terisi lewat pembelian di Toko (shop.js). Sama seperti koin,
 * ini belum tersimpan permanen sampai Tahap 10.
 */
let playerInventory = {};

function getItemById(id) {
  const found = ITEM_DATABASE.find(function (i) { return i.id === id; });
  if (found) return found;
  return resolvePotionItem(id) || undefined; // potions.js: ramuan tahap/lempar (id dinamis)
}

function getInventoryCount(itemId) {
  return playerInventory[itemId] || 0;
}

function itemNeedsManualTarget(item) {
  return item.target === "single_ally" || item.target === "single_enemy" || item.target === "single_fallen_ally" ||
    item.target === "area_allies" || item.target === "area_enemies";
}
