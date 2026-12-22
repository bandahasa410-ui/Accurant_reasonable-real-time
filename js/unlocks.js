/* ============================================
   ACCURANT STAGE - UNLOCKS.JS  (v2.7.0)
   Murid tidak gratis lagi: yang bisa dipakai hanya murid yang dimiliki
   (ownedCharacterIds, account.js).
     - Pemain baru memilih 1 dari 3 murid (pembuka.js), sisanya dibeli dengan
       koin di halaman Daftar (daftar.js).
     - Pemain lama (save sebelum v2.7.0) tetap memiliki semua murid (storage.js).
   Semua murid TERLIHAT di Daftar sejak awal; kedudukan & level tidak mengunci.
   Dimuat setelah progression.js.
   ============================================ */

Object.keys(PROGRESSION.unlockLevel).forEach(function (rank) { PROGRESSION.unlockLevel[rank] = 1; });

isCharacterVisible = function (c) { return !!c; }; // progression.js

/** Murid ini sudah dimiliki? id boleh "rey" (murid.js) atau "char_rey" (characters.js). */
function isMuridOwned(id) {
  const full = String(id).indexOf("char_") === 0 ? id : "char_" + id;
  return ownedCharacterIds.indexOf(full) !== -1;
}

updateAccountBar(); // account.js
