/* ============================================
   ACCURANT STAGE - STAGEDATA.JS
   Accurant Stage dan Accurant Arena dibuka dari alamat github.io yang sama,
   jadi penyimpanan HP (localStorage) mereka satu tempat. Supaya tidak saling
   menimpa, Accurant Stage memakai nama simpanan sendiri (accurant_stage_...).
   Sekali saja, saat Accurant Stage pertama kali dibuka: progres Accurant Arena
   di HP yang sama disalin ke sini (Arena sendiri tidak diubah).
   Murid tidak ikut disalin: orang yang baru pertama membuka Stage adalah pemain
   baru, jadi memilih 1 murid (pembuka.js) dan membeli sisanya di Daftar.
   Dimuat PALING AWAL, sebelum file lain membaca simpanan.
   ============================================ */
(function copyArenaDataOnce() {
  const PAIRS = [
    ["accurant_arena_save", "accurant_stage_save"],
    ["accurant_arena_save_foto_asli", "accurant_stage_save_foto_asli"],
    ["accurant_arena_audio", "accurant_stage_audio"],
    ["accurant_usage_v1", "accurant_stage_usage_v1"]
  ];
  const DONE_KEY = "accurant_stage_salin_arena";
  // milik: 1 = kepemilikan murid sudah berlaku; tanpa tanda ini storage.js menganggapnya pemain lama Stage (semua murid terbuka)
  function tanpaMurid(raw) {
    try { return JSON.stringify(Object.assign(JSON.parse(raw), { milik: 1, owned: [] })); } catch (e) { return raw; }
  }
  try {
    if (localStorage.getItem(DONE_KEY)) return;
    PAIRS.forEach(function (p) {
      const v = localStorage.getItem(p[0]);
      if (v === null || localStorage.getItem(p[1]) !== null) return;
      localStorage.setItem(p[1], p[1] === "accurant_stage_save" ? tanpaMurid(v) : v);
    });
    localStorage.setItem(DONE_KEY, "1");
  } catch (e) { /* penyimpanan diblokir: game tetap jalan */ }
})();
