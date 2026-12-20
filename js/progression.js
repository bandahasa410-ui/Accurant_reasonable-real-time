/* ============================================
   ACCURANT STAGE - PROGRESSION.JS
   Kedudukan tinggi baru terlihat (Toko, Museum, Daftar) setelah level akun
   tertentu. Sebelum itu tampil "Belum tersedia".
   (Penguatan musuh, AI makin pintar, dan hadiah pertarungan giliran lama
   sudah dihapus: Accurant Stage memakai pertarungan real-time 3D.)
   ============================================ */

const PROGRESSION = {
  // Level akun minimal agar kedudukan itu terlihat. Kedudukan yang tidak ada di sini
  // (mis. karakter lama tanpa kedudukan) selalu terlihat.
  unlockLevel: {
    Junior: 1, Senior: 1, Pluto: 1,
    Sovereign: 4, Aberation: 7, Master: 10, Abyss: 14,
    Vanguard: 18, Sentinel: 22, Devil: 26
  }
};

const USAGE_KEY = "accurant_stage_usage_v1"; // stageData.js (riwayat pemakaian lama, hanya dibersihkan saat reset)

/* ---------- Kedudukan terkunci per level ---------- */

function rankUnlockLevel(rank) {
  if (!rank) return 1;
  const v = PROGRESSION.unlockLevel[rank];
  return v === undefined ? 1 : v;
}

function isRankUnlocked(rank) {
  return playerAccount.level >= rankUnlockLevel(rank);
}

/** Karakter terlihat kalau kedudukannya sudah terbuka, atau sudah kamu miliki. */
function isCharacterVisible(c) {
  if (!c) return false;
  if (!c.elite) return true;
  return ownedCharacterIds.indexOf(c.id) !== -1 || isRankUnlocked(c.rank);
}

/** Nama kedudukan untuk ditampilkan: "???" kalau belum terbuka. */
function maskRank(rank) {
  return isRankUnlocked(rank) ? rank : "???";
}

/** Daftar kedudukan yang baru terbuka saat level naik dari `from` ke `to`. */
function ranksUnlockedBetween(from, to) {
  return Object.keys(PROGRESSION.unlockLevel).filter(function (r) {
    const L = PROGRESSION.unlockLevel[r];
    return L > from && L <= to;
  }).sort(function (a, b) { return PROGRESSION.unlockLevel[a] - PROGRESSION.unlockLevel[b]; });
}

rgCharsIn = (function (orig) { // shopRegions.js
  return function (regionId, rank) {
    return orig(regionId, rank).filter(isCharacterVisible);
  };
})(rgCharsIn);

showcaseList = (function (orig) { // showcase.js
  return function () {
    return orig.apply(this, arguments).filter(isCharacterVisible);
  };
})(showcaseList);

buyCharacter = (function (orig) { // shop.js: jaga-jaga, kedudukan terkunci tidak bisa dibeli
  return function (characterId) {
    const c = CHARACTER_DATABASE.find(function (x) { return x.id === characterId; });
    if (c && !isCharacterVisible(c)) return;
    return orig(characterId);
  };
})(buyCharacter);


if (typeof resetAllData === "function") { // storage.js: hapus data baru = riwayat pemakaian ikut dihapus
  resetAllData = (function (orig) {
    return function () {
      try { localStorage.removeItem(USAGE_KEY); } catch (e) { /* abaikan */ }
      return orig.apply(this, arguments);
    };
  })(resetAllData);
}