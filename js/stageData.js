/* ============================================
   ACCURANT STAGE - STAGEDATA.JS
   Accurant Stage dan Accurant Arena dibuka dari alamat github.io yang sama,
   jadi penyimpanan HP (localStorage) mereka satu tempat. Supaya tidak saling
   menimpa, Accurant Stage memakai nama simpanan sendiri (accurant_stage_...).
   Sekali saja, saat Accurant Stage pertama kali dibuka: progres Accurant Arena
   di HP yang sama disalin ke sini (Arena sendiri tidak diubah).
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
  try {
    if (localStorage.getItem(DONE_KEY)) return;
    PAIRS.forEach(function (p) {
      const v = localStorage.getItem(p[0]);
      if (v !== null && localStorage.getItem(p[1]) === null) localStorage.setItem(p[1], v);
    });
    localStorage.setItem(DONE_KEY, "1");
  } catch (e) { /* penyimpanan diblokir: game tetap jalan */ }
})();
