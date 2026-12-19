/* ============================================
   ACCURANT - BACKBUTTON.JS
   Tombol back HP (dan tombol Esc di laptop) = kembali ke halaman sebelumnya
   di dalam game, bukan menutup aplikasi.

   Cara kerja:
   - Riwayat browser diberi satu "penjaga". Tombol back HP memakan penjaga itu
     (event popstate), game menangani back-nya, lalu penjaga dipasang lagi.
   - Yang ditekan adalah tombol kembali yang SUDAH ADA di layar, jadi tujuannya
     sama persis dengan tombol "← ..." di game. Yang paling atas (tidak tertutup
     jendela lain) yang dipilih, urutannya lihat BACK_TARGETS.
   - Jendela/panel yang terbuka ditutup dulu (menu foto, pangkas foto, konfirmasi,
     tas, panel skill). Saat bertarung, back membuka menu jeda (MENU).
   - Di Beranda: back pertama memunculkan pesan, back kedua dalam 2 detik
     menutup game.
   Arena real-time 3D (realtime.js) yang sedang terbuka: back membuka jendela "Keluar?".
   Dimuat setelah v24.js, sebelum realtime.js.
   ============================================ */

(function setupBackButton() {
  const EXIT_WINDOW_MS = 2200;

  /* Urutan pencarian. Yang dipilih: yang pertama terlihat dan tidak tertutup apa pun. */
  const BACK_TARGETS = [
    ".tut-modal .km-btn",                          // jendela tutorial: tombol pertama (Lanjut latihan / Keluar / Mulai)
    "#confirm-no-btn",                             // "Yakin mau memakai ini?" -> Tidak
    ".bm-modal .bm-view.active .bm-opt-back",      // menu jeda, layar "Menyerah?" -> Kembali
    ".bm-modal .bm-view.active .bm-opt-go",        // menu jeda -> Lanjut
    ".pf-crop-x",                                  // pangkas foto -> Batal
    ".pf-back",                                    // Edit Profil -> kembali ke Kamar
    "#skill-cancel-btn",                           // sedang memilih sasaran skill -> Batal
    "#item-cancel-btn",                            // sedang memakai item -> Batal
    ".result-btn-primary",                         // layar hasil -> tombol utama
    ".back-btn",                                   // tombol "← ..." di semua halaman
    ".tut-coach-btn:last-child",                   // tutorial -> Keluar (ada konfirmasi; tombol "?" dilewati)
    ".bm-btn"                                      // sedang bertarung -> buka menu jeda
  ];

  function isVisible(el) {
    if (!el || !el.isConnected || el.disabled) return false;
    if (el.closest(".hidden")) return false;
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
  }

  // Tidak tertutup jendela lain: titik tengahnya mengenai tombol itu sendiri.
  function isOnTop(el) {
    const r = el.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 1, Math.max(0, r.left + r.width / 2));
    const y = Math.min(window.innerHeight - 1, Math.max(0, r.top + r.height / 2));
    const hit = document.elementFromPoint(x, y);
    return !!hit && (hit === el || el.contains(hit));
  }

  function findBackTarget() {
    for (let i = 0; i < BACK_TARGETS.length; i++) {
      const list = document.querySelectorAll(BACK_TARGETS[i]);
      for (let j = 0; j < list.length; j++) {
        if (isVisible(list[j]) && isOnTop(list[j])) return list[j];
      }
    }
    return null;
  }

  // Jendela yang ditutup dengan cara lain (bukan tombol)
  function closeSpecialPanels() {
    // Menu foto / pangkat dari bawah (profil.js): ditutup dengan mengetuk area gelapnya
    const sheets = document.querySelectorAll(".pf-sheet-wrap:not(.closing)");
    if (sheets.length) { sheets[sheets.length - 1].click(); return true; }
    // Tas di tengah pertarungan: tombol Tas membuka dan menutupnya
    const bagBtn = document.getElementById("open-item-panel-btn");
    const inBattle = document.body.dataset.screen === "battle-screen";
    if (inBattle && bagBtn && typeof isItemPanelOpen === "function" && isItemPanelOpen()) { bagBtn.click(); return true; } // items.js
    return false;
  }

  function isHome() {
    return document.body.dataset.screen === "home-screen"; // ambience.js
  }

  function toast(text) {
    if (typeof v20Toast === "function") v20Toast(text); // v20.js
  }

  /** Menjalankan satu "back". true = sudah ditangani di dalam game. */
  function handleBack() {
    // Arena real-time 3D yang terbuka: tanya "Keluar?" dulu (realtime.js)
    if (window.AccurantRealtime && window.AccurantRealtime.isOpen()) { window.AccurantRealtime.back(); return true; }
    if (closeSpecialPanels()) return true;
    const target = findBackTarget();
    if (target) { target.click(); return true; }
    return false;
  }

  /* ---------- Riwayat browser: satu penjaga ---------- */
  let armed = false;      // penjaga sedang terpasang
  let exitUntil = 0;      // batas waktu back kedua untuk keluar
  let rearmTimer = null;

  function arm() {
    if (armed) return;
    try { history.pushState({ ac: "guard" }, ""); armed = true; } catch (e) { /* abaikan */ }
  }

  try {
    if (history.state && history.state.ac === "guard") armed = true; // halaman dimuat ulang
    else history.replaceState({ ac: "base" }, "");
  } catch (e) { /* abaikan */ }

  // Chrome melewati penjaga yang dipasang sebelum pemain menyentuh layar,
  // jadi penjaga pertama dipasang saat sentuhan pertama.
  ["pointerdown", "keydown"].forEach(function (type) {
    window.addEventListener(type, function () { if (!armed) arm(); }, true);
  });

  window.addEventListener("popstate", function () {
    armed = false;
    clearTimeout(rearmTimer);
    if (handleBack()) { arm(); return; }
    if (isHome()) {
      if (Date.now() < exitUntil) return; // back kedua: biarkan game tertutup (penjaga tidak dipasang lagi)
      exitUntil = Date.now() + EXIT_WINDOW_MS;
      toast("Tekan kembali sekali lagi untuk keluar");
      // Penjaga sengaja belum dipasang supaya back berikutnya menutup game.
      // Kalau pemain tidak menekan back lagi, penjaga dipasang kembali.
      rearmTimer = setTimeout(arm, EXIT_WINDOW_MS);
      return;
    }
    arm(); // tidak ada yang bisa ditutup (mis. memilih karakter pertama kali): tetap di halaman ini
  });

  // Laptop: Esc = back
  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA") && t.value) return; // biarkan Esc di kotak teks
    handleBack();
  });

  window.accurantBack = handleBack; // untuk dicoba dari konsol
})();
