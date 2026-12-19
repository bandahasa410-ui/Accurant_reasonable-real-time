/* ============================================
   ACCURANT - UNLOCKS.JS  (v15)
   Karakter tidak dibeli lagi.
     - Sejak awal main, SEMUA karakter langsung bisa dipakai.
     - Kecuali karakter Imperium Military (Vanguard, Sentinel, Imperator):
       mereka terbuka saat level akun mencapai IMPERIUM_UNLOCK_LEVEL.
   ownedCharacterIds (account.js) tetap dipakai oleh berkas lain, jadi isinya
   disamakan otomatis dengan daftar karakter yang sudah terbuka.

   Dimuat setelah progression.js (menimpa aturan kedudukan terkunci di sana).
   ============================================ */

const IMPERIUM_UNLOCK_LEVEL = 10;
const IMPERIUM_RANKS = ["Vanguard", "Sentinel", "Imperator"];

// Semua kedudukan terlihat sejak level 1, kecuali kedudukan Imperium Military.
Object.keys(PROGRESSION.unlockLevel).forEach(function (rank) { PROGRESSION.unlockLevel[rank] = 1; });
// 12 Des 2026: semua karakter murid Akademi, tidak ada lagi Imperium Military yang terkunci.

function isImperiumCharacter(c) {
  return false;
}

function isCharacterUnlocked(c) {
  if (!c || !c.elite) return false;
  if (isImperiumCharacter(c)) return playerAccount.level >= IMPERIUM_UNLOCK_LEVEL;
  return true;
}

/* Terlihat di Daftar, Arena, dan daftar lawan = sudah terbuka. */
isCharacterVisible = function (c) { // progression.js
  if (!c) return false;
  if (!c.elite) return true;
  return isCharacterUnlocked(c);
};

/** Samakan ownedCharacterIds dengan karakter yang sudah terbuka. */
function syncUnlockedCharacters() {
  const ids = CHARACTER_DATABASE.filter(isCharacterUnlocked).map(function (c) { return c.id; });
  ownedCharacterIds.length = 0;
  ids.forEach(function (id) { ownedCharacterIds.push(id); });
}

// Tidak ada lagi pilihan karakter gratis di awal: semua sudah terbuka.
needsStarterPick = function () { return false; }; // uiPatches.js

// Setiap kali data akun digambar ulang (setelah muat data, naik level, reset), samakan dulu.
updateAccountBar = (function (orig) { // account.js
  return function () {
    syncUnlockedCharacters();
    return orig.apply(this, arguments);
  };
})(updateAccountBar);

addAccountRewards = (function (orig) { // account.js (+ progression.js)
  return function () {
    const r = orig.apply(this, arguments);
    syncUnlockedCharacters();
    return r;
  };
})(addAccountRewards);

syncUnlockedCharacters();
updateAccountBar();
