/* ============================================
   ACCURANT ARENA - MAIN.JS
   Mengurus perpindahan antar layar: Beranda, Toko, Daftar, Museum,
   Data, Setelan, Menu Arena, dan pilih murid.
   Pertarungan = real-time 3D (arena3d/, dibuka oleh realtime.js).
   ============================================ */

function hideAllScreens() {
  document.getElementById("home-screen").classList.add("hidden");
  document.getElementById("arena-menu-screen").classList.add("hidden");
  document.getElementById("shop-screen").classList.add("hidden");
  document.getElementById("daftar-screen").classList.add("hidden");
  document.getElementById("museum-screen").classList.add("hidden");
  document.getElementById("data-screen").classList.add("hidden");
  document.getElementById("settings-screen").classList.add("hidden");
  document.getElementById("home-note").classList.add("hidden");
  document.getElementById("selection-screen").classList.add("hidden");
}

function goToShopScreen() {
  hideAllScreens();
  document.getElementById("shop-screen").classList.remove("hidden");
  resetShopView(); // ada di shop.js (selalu mulai dari menu Toko)
  renderShopScreen(); // ada di shop.js
  updateAccountBar(); // ada di account.js
}

function goToDaftarScreen() {
  hideAllScreens();
  document.getElementById("daftar-screen").classList.remove("hidden");
  rgState.enter = true;       // shopRegions.js: animasi masuk sekali
  renderDaftarScreen();       // shopRegions.js
}

function goToMuseumScreen() {
  hideAllScreens();
  document.getElementById("museum-screen").classList.remove("hidden");
  openMuseum();               // museum.js (selalu mulai dari depan gedung)
}

function goToDataScreen() {
  hideAllScreens();
  document.getElementById("data-screen").classList.remove("hidden");
  renderDataScreen(); // ada di storage.js
}

function goToSettingsScreen() {
  hideAllScreens();
  document.getElementById("settings-screen").classList.remove("hidden");
}

/**
 * Browser tidak mengizinkan halaman menutup dirinya sendiri, jadi tombol
 * Keluar menyimpan progres lalu memberi tahu pemain untuk menutup halaman.
 */
function onExitClick() {
  if (typeof saveGame === "function") saveGame(); // storage.js
  try { window.close(); } catch (e) { /* biasanya diblokir browser */ }
  const note = document.getElementById("home-note");
  note.textContent = "Progres tersimpan. Tutup halaman ini untuk keluar.";
  note.classList.remove("hidden");
}

function goToHomeScreen() {
  hideAllScreens();
  document.getElementById("home-screen").classList.remove("hidden");
  updateAccountBar(); // ada di account.js
}

document.getElementById("home-shop-btn").addEventListener("click", goToShopScreen);
document.getElementById("home-daftar-btn").addEventListener("click", goToDaftarScreen);
document.getElementById("home-museum-btn").addEventListener("click", goToMuseumScreen);
document.getElementById("home-settings-btn").addEventListener("click", goToSettingsScreen);
document.getElementById("settings-back-btn").addEventListener("click", goToHomeScreen);
document.getElementById("home-exit-btn").addEventListener("click", onExitClick);
document.getElementById("home-data-btn").addEventListener("click", goToDataScreen);
document.getElementById("data-back-btn").addEventListener("click", goToHomeScreen);
document.getElementById("shop-back-btn").addEventListener("click", function () {
  onShopBack(); // shop.js: dari sub-menu ke menu Toko, dari menu Toko ke Beranda
});
document.getElementById("daftar-back-btn").addEventListener("click", goToHomeScreen);
// Dibungkus fungsi: onSelectionBack ada di realtime.js yang dimuat SETELAH main.js.
document.getElementById("selection-back-btn").addEventListener("click", function () {
  onSelectionBack(); // realtime.js
});
