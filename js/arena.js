/* ============================================
   ACCURANT STAGE - ARENA.JS
   Menu Arena (Bertempur). Pertarungan = duel real-time 3D 1 lawan 1
   di Benteng Arena (arena3d/, dibuka oleh realtime.js).
   - Roulette: kamu pilih murid, lawan (1 murid) dipilih sistem secara acak.
   - Roster  : kamu pilih murid dan murid lawanmu sendiri.
   Sistem giliran, tingkat kesulitan, dan aturan pita kedudukan model lama
   sudah dihapus (Accurant Stage tidak memakai pertarungan giliran lagi).
   ============================================ */

let arenaMode = null; // "roulette" | "roster" | null

const ARENA_MODE_NAME = { roulette: "Roulette", roster: "Roster" };

function arenaModeLabel() {
  return ARENA_MODE_NAME[arenaMode] || "Arena";
}

function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

/* ---------- MENU ARENA ---------- */

function goToArenaMenu() {
  arenaMode = null;
  hideAllScreens(); // main.js
  document.getElementById("arena-menu-screen").classList.remove("hidden");
  updateAccountBar(); // account.js
}

/** Roulette / Roster -> layar pilih murid (realtime.js). */
function enterArenaMode(mode) {
  arenaMode = mode;
  hideAllScreens(); // main.js
  document.getElementById("selection-screen").classList.remove("hidden");
  resetSelectionScreen(); // realtime.js
}

document.getElementById("home-arena-btn").addEventListener("click", goToArenaMenu);
document.getElementById("arena-menu-back-btn").addEventListener("click", function () { goToHomeScreen(); }); // main.js
document.getElementById("arena-roulette-btn").addEventListener("click", function () { enterArenaMode("roulette"); });
document.getElementById("arena-roster-btn").addEventListener("click", function () { enterArenaMode("roster"); });
