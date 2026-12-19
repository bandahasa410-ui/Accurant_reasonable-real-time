/* ============================================
   ACCURANT - TUTORIAL.JS  (v20)
   Tombol "Tutorial" di Ruang Pelatihan: arena latihan bertahap untuk
   pemain yang belum tahu cara bermain. Tanpa hadiah, tanpa mengubah progres.

   Tahap 1: menembak 3 boneka            (dasar: pilih karakter -> skill -> sasaran)
   Tahap 2: menembak 5 boneka            (skill AREA mengenai banyak sasaran)
   Tahap 3: 1 lawan yang membalas        (semua ramuan GRATIS, khusus di sini)
   Tahap 4: 2 lawan 2                    (konsep 2 vs 2, ramuan masih gratis)

   Tim pinjaman: Steven (punya skill area) + Rey (penyembuh).
   Tas pemain yang asli disimpan dulu dan dikembalikan utuh setelah tutorial.
   Latar tiap tahap: body[data-train-bg] (lihat css/v20.css bagian 12).
   Tahap 1-2: boneka di GAMBAR latar itulah sasarannya. Kotak sasaran
   (pins) ditaruh tepat di atas boneka gambar, lihat tutPlacePins().
   ============================================ */

const TUT_TEAM_IDS = ["char_steven", "char_rey"];
const TUT_DUMMY_PREFIX = "tut_dummy_";

let tutorial = null; // { stage, realInv, inBattle, switching, startBag }
window.v20TutorialActive = false;

function tutEl(tag, cls, text) { return v20El(tag, cls, text); } // v20.js

function tutChar(id, fallbackRank) {
  return CHARACTER_DATABASE.find(function (c) { return c.id === id; }) ||
    CHARACTER_DATABASE.find(function (c) { return c.rank === (fallbackRank || "Junior") && TUT_TEAM_IDS.indexOf(c.id) === -1; });
}

/** Boneka latihan: tidak punya skill, tidak menyerang. */
function tutDummies(n, hp) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    out.push({
      id: TUT_DUMMY_PREFIX + i, name: "Boneka " + i, icon: "🎯", rank: "Junior", elite: false, role: "Boneka latihan",
      maxHP: hp, maxMana: 10, attack: 0, defense: 0, speed: 1, energy: "mana", skills: []
    });
  }
  return out;
}

function tutBag() {
  const bag = {};
  POTION_KIND_ORDER.forEach(function (kind) { bag["d:" + kind + ":1"] = 2; }); // potions.js
  bag["s:heal:1:0:2"] = 1; // satu ramuan lempar (area) untuk dicoba
  return bag;
}

function tutBagCount() {
  return Object.keys(playerInventory).reduce(function (n, k) { return n + (playerInventory[k] || 0); }, 0);
}

const TUT_STAGES = [
  {
    bg: "dummy3", title: "Tahap 1 · Menembak 3 Boneka",
    foes: function () { return tutDummies(3, 150); },
    // [tengah X %, atas %, bawah %, lebar %] boneka di assets/v20/tut-boneka3.jpg
    pins: [[70.3, 53.5, 80, 5], [79.6, 49, 86, 6.3], [92.4, 42, 90, 8]],
    intro: [
      "Tiap giliran, SATU karaktermu bergerak. Setelah itu giliran lawan.",
      "Cara menyerang: ketuk karaktermu di kiri, pilih skill, lalu ketuk boneka yang mau diserang.",
      "Bar biru = mana. Setiap skill memakai mana, dan mana pulih sedikit di awal giliranmu.",
      "Tekan lama tombol skill untuk melihat keterangannya."
    ],
    coach: "Ketuk karaktermu → pilih skill → ketuk boneka."
  },
  {
    bg: "dummy5", title: "Tahap 2 · Serangan Area ke 5 Boneka",
    foes: function () { return tutDummies(5, 160); },
    // 5 boneka terdepan di assets/v20/tut-boneka5.jpg (gambar satu dunia, boneka di sisi kanan)
    pins: [[50.7, 54.5, 66, 3.6], [56.8, 53, 68, 4.3], [63.7, 50, 72, 5], [74.5, 47, 79.5, 6.5], [87.9, 41, 86, 8.5]],
    intro: [
      "Skill bertanda AREA mengenai beberapa musuh sekaligus. Hemat giliran!",
      "Steven punya \"Putaran Bambu Ganda\" dan \"Hujan Bambu Runcing\". Arahkan ke barisan boneka.",
      "Skill satu sasaran tetap berguna untuk menghabisi boneka yang tinggal sedikit HP-nya."
    ],
    coach: "Pakai skill AREA Steven untuk mengenai banyak boneka sekaligus."
  },
  {
    bg: "lawan", title: "Tahap 3 · Lawan yang Membalas + Ramuan",
    foes: function () { return [tutChar("char_zoeel")]; }, hpMult: 1.6, bag: true, needPotion: true,
    intro: [
      "Lawan ini membalas seranganmu. Pakai ramuan dari tas supaya timmu bertahan.",
      "Buka 🎒 Tas (di bawah timmu), TAHAN ramuan lalu SERET ke karakter sasaran. Ramuan baik untuk TEMAN, ramuan jahat untuk MUSUH.",
      "Memakai ramuan itu GRATIS: tidak menghabiskan giliran. Giliranmu baru selesai setelah memakai skill."
    ],
    showPotions: true,
    coach: "Buka 🎒 Tas → tahan ramuan → seret ke sasaran. Ramuan gratis di sini."
  },
  {
    bg: "duel", title: "Tahap 4 · Dua Lawan Dua",
    foes: function () { return [tutChar("char_jeff"), tutChar("char_peter")]; }, bag: true,
    intro: [
      "Konsep 2 lawan 2: kedua tim bergantian, tiap giliran satu karakter bergerak.",
      "Habisi dulu musuh yang HP-nya paling tipis, supaya serangan yang datang ke timmu berkurang.",
      "Kalau temanmu sekarat, sembuhkan: Rey punya \"Cahaya Kunang-Kunang\", atau minum Ramuan Penyembuh.",
      "Karakter yang tumbang tidak bisa bergerak lagi. Jaga keduanya tetap hidup."
    ],
    coach: "Kalahkan 2 lawan. Jaga kedua karaktermu tetap hidup."
  }
];

/* ---------- Mulai & akhiri ---------- */
function startTutorial() {
  const team = TUT_TEAM_IDS.map(function (id) { return tutChar(id); }).filter(Boolean);
  if (team.length < 2) { v20Toast("Tutorial belum bisa dibuka."); return; }
  tutorial = { stage: 0, realInv: playerInventory, inBattle: false, switching: false, startBag: 0 };
  window.v20TutorialActive = true;
  tutBeginStage(0);
}

function tutBeginStage(i) {
  const st = TUT_STAGES[i];
  tutorial.stage = i;
  tutorial.switching = true;
  arenaMode = null;            // arena.js: tanpa hadiah & tanpa penskalaan musuh
  arenaRewardInfo = null;
  currentDifficulty = "easy";  // difficulty.js: AI santai, tanpa timer
  freeBattleEnemyTeam = st.foes();
  playerInventory = st.bag ? tutBag() : {};
  tutorial.startBag = tutBagCount();
  tutCloseModals();

  hideAllScreens(); // main.js
  document.getElementById("battle-screen").classList.remove("hidden");
  document.getElementById("battle-log").classList.remove("hidden");
  document.body.dataset.trainBg = st.bg;
  tutorial.inBattle = true;
  initBattle(TUT_TEAM_IDS.map(function (id) { return tutChar(id); }), freeBattleEnemyTeam); // battle.js
  if (st.hpMult) {
    allUnits.forEach(function (u) {
      if (u.team !== "enemy") return;
      u.maxHP = Math.round(u.maxHP * st.hpMult);
      u.currentHP = u.maxHP;
    });
    renderArena();
  }
  logMessage("🎓 " + st.title + ". Tanpa hadiah, tanpa risiko.");
  logMessage("👉 " + st.coach);
  tutorial.switching = false;
  tutShowCoach(st);
  tutShowIntro(st);
}

function tutEnd() {
  if (!tutorial) return;
  playerInventory = tutorial.realInv;
  tutorial = null;
  window.v20TutorialActive = false;
  delete document.body.dataset.trainBg;
  document.body.classList.remove("tut-pinned", "tut-pinned5", "tut-aiming");
  tutCloseModals();
  const coach = document.getElementById("tut-coach");
  if (coach) coach.remove();
}

function tutExitToRoom() {
  if (tutorial) {
    tutorial.switching = true;
    battleEnded = true; // battle.js: hentikan giliran yang masih tertunda
    try { hideEnemyThinking(); stopPlayerTimer(); } catch (e) { /* abaikan */ }
  }
  tutEnd();
  goToPelatihan(); // v20.js
}

/* ---------- Jendela tutorial ---------- */
function tutCloseModals() {
  document.querySelectorAll(".tut-modal").forEach(function (m) { m.remove(); });
}

function tutModal(opts) {
  tutCloseModals();
  const m = tutEl("div", "tut-modal");
  const box = tutEl("div", "tut-box" + (opts.wide ? " wide" : ""));
  if (opts.kicker) box.appendChild(tutEl("div", "tut-kicker", opts.kicker));
  box.appendChild(tutEl("h3", "tut-title", opts.title));
  if (opts.lines) {
    const ul = tutEl("ul", "tut-lines");
    opts.lines.forEach(function (t) { ul.appendChild(tutEl("li", "", t)); });
    box.appendChild(ul);
  }
  if (opts.extra) box.appendChild(opts.extra);
  const act = tutEl("div", "tut-actions");
  (opts.buttons || []).forEach(function (b) {
    const btn = tutEl("button", "km-btn" + (b.primary ? " km-btn-primary" : ""), b.label);
    btn.type = "button";
    btn.addEventListener("click", function () { m.remove(); b.onClick(); });
    act.appendChild(btn);
  });
  box.appendChild(act);
  m.appendChild(box);
  document.body.appendChild(m);
  return m;
}

function tutPotionGrid() {
  const grid = tutEl("div", "tut-potions");
  POTION_KIND_ORDER.forEach(function (kind) {
    const item = resolvePotionItem("d:" + kind + ":1"); // potions.js
    if (!item) return;
    const def = POTION_KINDS[kind];
    const c = tutEl("div", "tut-potion " + (def.side === "enemy" ? "foe" : "ally"));
    try { c.appendChild(createPotionImg(kind, "drink", "tut-potion-img")); } catch (e) { c.appendChild(tutEl("span", "tut-potion-img", "🧪")); } // bag.js
    const t = tutEl("div", "tut-potion-text");
    const nm = tutEl("div", "tut-potion-name", def.name);
    nm.appendChild(tutEl("span", "tut-potion-side", def.side === "enemy" ? "ke musuh" : "ke teman"));
    t.appendChild(nm);
    t.appendChild(tutEl("div", "tut-potion-desc", item.effectText + "."));
    c.appendChild(t);
    grid.appendChild(c);
  });
  const note = tutEl("p", "tut-free", "Semua ramuan di atas GRATIS, khusus di tutorial ini (masing-masing 2 botol + 1 Ramuan Lempar Penyembuh). Ramuan LEMPAR mengenai beberapa sasaran sekaligus.");
  const wrap = tutEl("div", "");
  wrap.appendChild(grid);
  wrap.appendChild(note);
  return wrap;
}

function tutShowIntro(st) {
  tutModal({
    kicker: "Tutorial " + (tutorial.stage + 1) + "/" + TUT_STAGES.length,
    title: st.title,
    lines: st.intro,
    extra: st.showPotions ? tutPotionGrid() : null,
    wide: !!st.showPotions,
    buttons: [{ label: "Mulai", primary: true, onClick: function () {} }]
  });
}

function tutShowCoach(st) {
  let c = document.getElementById("tut-coach");
  if (!c) {
    c = tutEl("div", "tut-coach");
    c.id = "tut-coach";
    document.body.appendChild(c);
  }
  c.innerHTML = "";
  c.appendChild(tutEl("span", "tut-coach-step", "Tutorial " + (tutorial.stage + 1) + "/" + TUT_STAGES.length));
  const help = tutEl("button", "tut-coach-btn", "?");
  help.type = "button";
  help.setAttribute("aria-label", "Lihat petunjuk lagi");
  help.addEventListener("click", function () { tutShowIntro(st); });
  const out = tutEl("button", "tut-coach-btn", "Keluar");
  out.type = "button";
  out.addEventListener("click", function () {
    tutModal({
      title: "Keluar dari tutorial?",
      lines: ["Kamu bisa mengulang tutorial kapan saja dari Ruang Pelatihan."],
      buttons: [
        { label: "Lanjut latihan", onClick: function () {} },
        { label: "Keluar", primary: true, onClick: tutExitToRoom }
      ]
    });
  });
  c.appendChild(help);
  c.appendChild(out);
}

function tutStageWon() {
  const i = tutorial.stage;
  const st = TUT_STAGES[i];
  tutorial.inBattle = false;
  const used = tutorial.startBag - tutBagCount();
  if (st.needPotion && used <= 0) {
    tutModal({
      kicker: "Hampir!", title: "Kamu menang, tapi belum memakai ramuan",
      lines: ["Tahap ini untuk berlatih memakai ramuan. Coba lagi dan pakai minimal 1 ramuan: buka 🎒 Tas, tahan ramuan, lalu seret ke karakter."],
      buttons: [
        { label: "Lanjut saja", onClick: function () { tutNext(i); } },
        { label: "Ulangi tahap", primary: true, onClick: function () { tutBeginStage(i); } }
      ]
    });
    return;
  }
  if (i >= TUT_STAGES.length - 1) {
    tutModal({
      kicker: "Tutorial selesai", title: "Kamu siap bertarung!",
      lines: [
        "Kamu sudah paham: pilih karakter → skill → sasaran, skill area, ramuan, dan 2 lawan 2.",
        "Sekarang coba Berlatih melawan Junior atau Senior, atau Bertempur di Arena lewat tombol Pergi di Beranda."
      ],
      buttons: [{ label: "Ke Ruang Pelatihan", primary: true, onClick: tutExitToRoom }]
    });
    return;
  }
  tutModal({
    kicker: "Tahap " + (i + 1) + " selesai", title: "Bagus!",
    lines: ["Berikutnya: " + TUT_STAGES[i + 1].title + "."],
    buttons: [
      { label: "Keluar", onClick: tutExitToRoom },
      { label: "Lanjut", primary: true, onClick: function () { tutNext(i); } }
    ]
  });
}

function tutNext(i) {
  if (i >= TUT_STAGES.length - 1) { tutExitToRoom(); return; }
  tutBeginStage(i + 1);
}

function tutStageLost() {
  const i = tutorial.stage;
  tutorial.inBattle = false;
  tutModal({
    kicker: "Belum berhasil", title: "Timmu tumbang",
    lines: ["Tidak apa-apa, ini latihan. Coba lagi: serang musuh yang HP-nya tipis dan pakai ramuan saat HP temanmu rendah."],
    buttons: [
      { label: "Keluar", onClick: tutExitToRoom },
      { label: "Ulangi tahap", primary: true, onClick: function () { tutBeginStage(i); } }
    ]
  });
}

/* ---------- Kaitan ke sistem pertarungan ---------- */
// Menang/kalah di tutorial: tanpa hadiah dan tanpa layar hasil.
handleBattleWin = (function (orig) { // account.js (+ v20.js)
  return function () {
    if (tutorial && tutorial.inBattle) return tutStageWon();
    return orig.apply(this, arguments);
  };
})(handleBattleWin);

handleBattleLoss = (function (orig) { // account.js (+ v20.js)
  return function () {
    if (tutorial && tutorial.inBattle) return tutStageLost();
    return orig.apply(this, arguments);
  };
})(handleBattleLoss);

// Simpan progres selama tutorial = pakai tas yang ASLI, bukan tas gratis tutorial.
buildSaveData = (function (orig) { // storage.js (+ v20.js)
  return function () {
    if (!tutorial) return orig.apply(this, arguments);
    const cur = playerInventory;
    playerInventory = tutorial.realInv;
    try { return orig.apply(this, arguments); } finally { playerInventory = cur; }
  };
})(buildSaveData);

// Pindah layar di luar alur tutorial = tutorial berakhir (tas asli dikembalikan).
hideAllScreens = (function (orig) { // main.js (+ v20.js)
  return function () {
    const r = orig.apply(this, arguments);
    if (tutorial && !tutorial.switching) tutEnd();
    return r;
  };
})(hideAllScreens);

function tutIsDummy(u) { return !!u && String(u.characterId || "").indexOf(TUT_DUMMY_PREFIX) === 0; }

// Boneka tidak bergerak: giliran mereka langsung lewat.
performOneEnemyTurn = (function (orig) { // mechanics.js
  return function () {
    if (tutorial && !battleEnded) {
      const alive = getAliveUnits("enemy");
      if (alive.length && alive.every(tutIsDummy)) {
        logMessage("🎯 Boneka latihan diam saja. Giliranmu lagi.");
        finishEnemyAction(null); // battle.js (+ mechanics.js)
        return;
      }
    }
    return orig.apply(this, arguments);
  };
})(performOneEnemyTurn);

// Gambar boneka (bukan orang lidi)
const TUT_DUMMY_SVG =
  '<svg viewBox="0 0 64 92" class="fh-svg tut-dummy-svg" aria-hidden="true">' +
  '<ellipse cx="31" cy="87" rx="17" ry="3.6" class="f-shadow"/>' +
  '<g class="f-body">' +
  '<path d="M19 86h24" stroke="#4a3018" stroke-width="3.5" stroke-linecap="round"/>' +
  '<rect x="29" y="38" width="4.5" height="48" rx="1" fill="#6b4a2a"/>' +
  '<rect x="13" y="31" width="36" height="4.5" rx="2" fill="#7a5532"/>' +
  '<ellipse cx="31.2" cy="48" rx="11.5" ry="14" fill="#c9a86a" stroke="#7a5a30" stroke-width="1.2"/>' +
  '<path d="M21 43h20.5M20 49h22.5M21.5 55h19.5" stroke="#8f6f3c" stroke-width="1.1"/>' +
  '<circle cx="31.2" cy="16" r="10.5" fill="#efe2c3" stroke="#7a5a30" stroke-width="1.5"/>' +
  '<circle cx="31.2" cy="16" r="6.8" fill="none" stroke="#c23b3b" stroke-width="2.2"/>' +
  '<circle cx="31.2" cy="16" r="2.6" fill="#c23b3b"/>' +
  '</g></svg>';

renderTeamSlots = (function (orig) { // fighters.js
  return function (team) {
    const r = orig.apply(this, arguments);
    if (team === "enemy" && tutorial) {
      document.querySelectorAll('#enemy-slots .fighter[data-unit-id^="enemy_' + TUT_DUMMY_PREFIX + '"]').forEach(function (slot) {
        slot.classList.add("tut-dummy");
        const svg = slot.querySelector(".fh-svg");
        if (svg) svg.outerHTML = TUT_DUMMY_SVG;
      });
      tutPlacePins();
    }
    return r;
  };
})(renderTeamSlots);

/* ---------- Tahap 1-2: sasaran = boneka di gambar latar ----------
   Latar dipasang "cover" dan rata kanan (css/v20.css), jadi posisi tiap boneka
   di layar bisa dihitung dari ukuran layar. Kotak karakter musuh (boneka)
   dipindah ke situ: yang terlihat adalah boneka gambar + penanda sasaran. */
function tutBgRatio() { return 2520 / 1069; } // semua latar tutorial 21:9
function tutCurrentPins() {
  if (!tutorial || !tutorial.inBattle) return null;
  const st = TUT_STAGES[tutorial.stage];
  return st && st.pins ? st.pins : null;
}
function tutPlacePins() {
  let pins = tutCurrentPins();
  const W = window.innerWidth, H = window.innerHeight;
  if (pins && W < H) pins = null; // layar tegak: pakai susunan biasa
  document.body.classList.toggle("tut-pinned", !!pins);
  document.body.classList.toggle("tut-pinned5", !!pins && pins.length >= 5);
  if (!pins) return;
  const ratio = tutBgRatio(), dispW = Math.max(W, H * ratio), dispH = dispW / ratio;
  const offX = W - dispW, offY = (H - dispH) / 2;   // background-position: right center
  pins.forEach(function (p, i) {
    const el = document.querySelector('#enemy-slots .fighter[data-unit-id="enemy_' + TUT_DUMMY_PREFIX + (i + 1) + '"]');
    if (!el) return;
    const fig = el.querySelector(".fh-fig");
    if (!fig) return;
    let w = p[3] / 100 * dispW, x = offX + p[0] / 100 * dispW - w / 2;
    if (w < 34) { x -= (34 - w) / 2; w = 34; }       // sasaran kecil tetap mudah diketuk
    const y = offY + p[1] / 100 * dispH, h = (p[2] - p[1]) / 100 * dispH;
    el.classList.add("tut-pin");
    el.style.setProperty("--pin-w", Math.round(w) + "px");
    el.style.left = "0px"; el.style.top = "0px";
    fig.style.width = w + "px"; fig.style.height = h + "px";
    if (!fig.querySelector(".tut-reticle")) fig.appendChild(tutEl("span", "tut-reticle"));
    const r = fig.getBoundingClientRect();           // koreksi kalau ada induk yang bergeser
    el.style.left = (x - r.left) + "px";
    el.style.top = (y - r.top) + "px";
  });
}
let tutPinTimer = null;
window.addEventListener("resize", function () {
  clearTimeout(tutPinTimer);
  tutPinTimer = setTimeout(function () { if (tutCurrentPins()) tutPlacePins(); }, 120);
});

// Saat memilih sasaran, panel skill diperkecil supaya boneka di bawah tidak tertutup.
showSkillPanel = (function (orig) { // mechanics.js
  return function () {
    const r = orig.apply(this, arguments);
    document.body.classList.toggle("tut-aiming", !!(tutCurrentPins() && pendingSkill));
    return r;
  };
})(showSkillPanel);
hideSkillPanel = (function (orig) { // battle.js
  return function () {
    document.body.classList.remove("tut-aiming");
    return orig.apply(this, arguments);
  };
})(hideSkillPanel);

// Gaya tutorial (kecil, jadi ditaruh di sini)
(function tutorialStyle() {
  const st = document.createElement("style");
  st.textContent = `
.tut-modal { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 8px;
  background: rgba(3, 5, 10, 0.5); animation: v20-fade 0.2s ease-out; }
.tut-box { width: min(460px, 94vw); max-height: calc(100vh - 16px); max-height: calc(100dvh - 16px); overflow-y: auto; display: flex; flex-direction: column; gap: 6px;
  padding: 12px 16px; border-radius: 14px; border: 1px solid rgba(160, 200, 255, 0.55);
  background: radial-gradient(ellipse at 50% 0%, rgba(110, 160, 255, 0.18), rgba(0, 0, 0, 0) 60%), linear-gradient(180deg, rgba(14, 20, 38, 0.96), rgba(7, 10, 20, 0.97));
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.7); color: #e9e4d6; animation: v20-pop 0.25s ease-out; }
.tut-box.wide { width: min(720px, 96vw); }
.tut-kicker { font-size: 0.56rem; letter-spacing: 3px; text-transform: uppercase; color: #9fc6ff; }
.tut-title { margin: 0; font-size: 1rem; font-weight: normal; letter-spacing: 1.5px; color: #fff2cc; }
.tut-lines { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 3px; font-size: 0.68rem; line-height: 1.4; }
.tut-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
.tut-potions { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 5px; margin-top: 4px; }
.tut-potion { display: flex; align-items: center; gap: 7px; padding: 4px 7px; border-radius: 8px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(90, 210, 140, 0.35); }
.tut-potion.foe { border-color: rgba(240, 120, 100, 0.4); }
.tut-potion-img { width: 26px; height: 26px; flex: none; image-rendering: pixelated; object-fit: contain; }
.tut-potion-name { font-size: 0.66rem; font-weight: bold; color: #fff2cc; display: flex; align-items: center; gap: 6px; }
.tut-potion-side { font-size: 0.5rem; font-weight: normal; padding: 0 5px; border-radius: 999px; background: rgba(90, 210, 140, 0.2); color: #9ff0be; }
.tut-potion.foe .tut-potion-side { background: rgba(240, 120, 100, 0.2); color: #ffb0a0; }
.tut-potion-desc { font-size: 0.56rem; line-height: 1.3; color: #c9c2b4; }
.tut-free { margin: 6px 0 0; font-size: 0.6rem; color: #ffd98a; }
.tut-coach { position: fixed; left: 46%; top: 38px; z-index: 46; transform: translateX(-50%);
  display: flex; align-items: center; gap: 5px; padding: 3px 4px 3px 6px; border-radius: 999px; white-space: nowrap;
  background: rgba(8, 12, 24, 0.86); border: 1px solid rgba(160, 200, 255, 0.55); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5); }
body:not([data-scene="battle"]) .tut-coach { display: none; }
.tut-coach-step { flex: none; font-size: 0.56rem; padding: 1px 6px; border-radius: 999px; background: rgba(110, 160, 255, 0.25); color: #cfe2ff; }
.tut-coach-text { font-size: 0.6rem; line-height: 1.25; color: #f0ead8; }
.tut-coach-btn { flex: none; padding: 2px 8px; border-radius: 999px; cursor: pointer; font-family: inherit; font-size: 0.58rem;
  border: 1px solid rgba(160, 200, 255, 0.5); background: rgba(20, 30, 56, 0.9); color: #cfe2ff; }
.fighter.tut-dummy .fh-bars [data-bar="energy"] { display: none; }
.fighter.tut-dummy .fh-hud { flex-direction: column; align-items: flex-end; }
.fighter.tut-dummy .fh-name { min-width: 0; max-width: 100%; }
.fighter.tut-dummy .fh-bars { width: 100%; flex: none; }

/* Tahap 1-2: kotak sasaran di atas boneka gambar */
body.tut-pinned .team-enemy .fighter.tut-pin { position: fixed; z-index: 6; width: var(--pin-w); margin: 0; transform: none; }
.fighter.tut-pin .fh-stage { margin: 0; }
.fighter.tut-pin .fh-side { display: none; }
.fighter.tut-pin .fh-fig { animation: none; flex: none; }
.fighter.tut-pin .fh-svg { opacity: 0; }
.fighter.tut-pin .fh-hud { position: absolute; left: 50%; bottom: 100%; width: 58px; margin-bottom: 4px; transform: translateX(-50%); }
.fighter.tut-pin .fh-name { display: none; }
.fighter.tut-pin .fh-bars { width: 100%; }
.fighter.tut-pin .fh-pre { display: none; }
.fighter.tut-pin .fh-mark::before { width: 150%; height: 14%; bottom: -4%; }
.fighter.tut-pin .fh-mark::after { top: -2px; }
.tut-reticle { position: absolute; left: 50%; top: 34%; width: min(26px, 70%); aspect-ratio: 1; transform: translate(-50%, -50%); pointer-events: none;
  border-radius: 50%; border: 2px solid rgba(255, 210, 120, 0.75); box-shadow: 0 0 8px rgba(255, 190, 90, 0.6);
  background: radial-gradient(circle, rgba(255, 90, 90, 0.9) 0 16%, transparent 18%); animation: tut-ret 1.6s ease-in-out infinite; }
.tut-reticle::before, .tut-reticle::after { content: ""; position: absolute; left: 50%; top: 50%; background: rgba(255, 210, 120, 0.85); transform: translate(-50%, -50%); }
.tut-reticle::before { width: 150%; height: 1.5px; }
.tut-reticle::after { width: 1.5px; height: 150%; }
.fighter.tut-pin.valid-target .tut-reticle { border-color: #ff5a5a; box-shadow: 0 0 12px #ff5a5a; animation-duration: 0.8s; }
.fighter.tut-pin .fh-fig.hit::before { content: ""; position: absolute; inset: 0; border-radius: 40%; background: radial-gradient(circle, rgba(255, 220, 160, 0.75), transparent 70%); animation: v20-fade 0.4s ease-out reverse both; }
.fighter.tut-pin.dead .fh-fig { transform: none; filter: none; opacity: 1; }
.fighter.tut-pin.dead .tut-reticle { animation: none; border-color: rgba(160, 160, 160, 0.6); box-shadow: none; background: none; }
.fighter.tut-pin.dead .tut-reticle::before, .fighter.tut-pin.dead .tut-reticle::after { background: rgba(255, 90, 90, 0.85); width: 120%; height: 2.5px; }
.fighter.tut-pin.dead .tut-reticle::before { transform: translate(-50%, -50%) rotate(45deg); }
.fighter.tut-pin.dead .tut-reticle::after { transform: translate(-50%, -50%) rotate(-45deg); }
@keyframes tut-ret { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.12); } }
body.tut-pinned .vs-text { opacity: 0; }
body.tut-aiming #skill-panel #skill-list { display: none; }
body.tut-aiming #skill-panel { padding-top: 4px; padding-bottom: 4px; }
body.tut-aiming.skill-panel-open { padding-bottom: 0; }
`;
  document.head.appendChild(st);
})();
