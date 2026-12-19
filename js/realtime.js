/* ============================================
   ACCURANT STAGE - REALTIME.JS
   Mode pertarungan real-time 3D (folder arena3d/, three.js).

   - Bertempur (Roulette / Roster) -> Benteng Arena 3D
   - Berlatih                       -> Arena Pelatihan 3D
   - Tutorial                       -> Arena Tutorial 3D
   Arena 3D dibuka di atas layar game (iframe layar penuh), didahului layar
   loading lama (arenaIntro.js) dengan gambar per arena kalau sudah ada.
   Keluar selalu ditanya dulu ("Nanti progres mu hilang lho..."):
   - lewat pintu di arena -> tiba di Ruang Pelatihan
   - tombol "← Keluar", Esc, tombol back HP -> kembali ke layar sebelumnya

   Untuk sementara hanya Murid Akademi (model 3D) yang bisa dipakai.
   Semua karakter lain tetap tampil di layar pilih karakter, tapi terkunci
   dengan keterangan "Belum bisa dipakai".
   Dimuat paling akhir (setelah backButton.js).
   ============================================ */

const RT_HERO = {
  id: "rt_murid_akademi",
  name: "Murid Akademi",
  role: "Penyihir muda",
  image: "assets/realtime/murid_akademi.webp",
  icon: "🪄"
};
const RT_LOCK_TEXT = "Belum bisa dipakai";
const RT_ARENA_NAME = { benteng: "Benteng Arena", latih: "Arena Pelatihan", tutor: "Arena Tutorial" };

/* ---------- Layar arena 3D (iframe) ---------- */
// Gambar loading per arena (prompt di catatan). Kalau belum ada, layar loading lama tampil seperti biasa.
const RT_LOADING_BG = { benteng: "assets/realtime/loading-benteng.jpg", latih: "assets/realtime/loading-latih.jpg", tutor: "assets/realtime/loading-tutor.jpg" };

const AccurantRealtime = (function () {
  let overlay = null;
  let frame = null;
  let ready = false;       // arena 3D sudah tampil (pesan accurant3d-ready)
  let onReady = null;

  function build(arena) {
    overlay = document.createElement("div");
    overlay.id = "rt-overlay";
    frame = document.createElement("iframe");
    frame.className = "rt-frame";
    frame.title = RT_ARENA_NAME[arena] || "Arena real-time";
    frame.setAttribute("allow", "fullscreen");
    frame.src = "arena3d/index.html?embed=1&arena=" + encodeURIComponent(arena);
    frame.addEventListener("load", function () {
      try { frame.contentWindow.focus(); } catch (e) { /* abaikan */ }
    });
    overlay.appendChild(frame);
    document.body.appendChild(overlay);
    document.body.classList.add("rt-open");
    if (window.AccurantAudio) window.AccurantAudio.holdMusic(true); // ambience.js: musik latar hening selama di arena
    void overlay.offsetWidth;
    overlay.classList.add("show");
  }

  function open(arena) {
    if (overlay) return;
    ready = false;
    onReady = null;
    const intro = window.AccurantArenaIntro; // arenaIntro.js: layar loading lama ("MEMASUKI ARENA")
    if (!intro) { build(arena); return; }
    intro.play({
      stage: RT_ARENA_NAME[arena],
      bg: RT_LOADING_BG[arena],
      cls: "rt-intro",
      keepMusicHeld: true,
      onStart: function () { build(arena); }, // arena 3D dimuat di balik layar loading
      waitReady: function (done) {
        if (ready || !overlay) { done(); return; }
        onReady = done;
        setTimeout(function () { if (onReady === done) { onReady = null; done(); } }, 15000); // jaga-jaga: jangan menunggu selamanya
      }
    });
  }

  function close() {
    if (!overlay) return;
    try {
      if (frame && frame.contentWindow && frame.contentWindow.__rtDispose) frame.contentWindow.__rtDispose(); // arena3d/main.js
    } catch (e) { /* abaikan */ }
    overlay.remove();
    overlay = null;
    frame = null;
    ready = false;
    if (onReady) { const f = onReady; onReady = null; f(); }
    document.body.classList.remove("rt-open");
    if (window.AccurantAudio) window.AccurantAudio.holdMusic(false);
  }

  function isOpen() { return !!overlay; }

  // Tombol back HP: arena 3D menampilkan jendela "Keluar?" dulu (back lagi = batal).
  function back() {
    if (!overlay) return;
    if (!ready) { close(); return; }
    try { frame.contentWindow.postMessage({ type: "accurant3d-back" }, "*"); } catch (e) { close(); }
  }

  window.addEventListener("message", function (e) {
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === "accurant3d-ready") {
      ready = true;
      if (onReady) { const f = onReady; onReady = null; f(); }
    } else if (e.data.type === "accurant3d-exit") {
      close();
      if (e.data.to === "pelatihan" && typeof goToPelatihan === "function") goToPelatihan(); // lewat pintu: tiba di Ruang Pelatihan (v20.js)
    }
  });

  return { open: open, close: close, isOpen: isOpen, back: back };
})();
window.AccurantRealtime = AccurantRealtime;

/* ---------- Kartu karakter ---------- */

/** Karakter yang tampil terkunci: semua murid Akademi (tanpa karakter khusus tutorial). */
function rtLockedCharacters() {
  if (typeof v22EnChars === "function") return v22EnChars(); // v22.js
  return CHARACTER_DATABASE.filter(function (c) { return !String(c.id).startsWith("tut_"); });
}

function rtLockBadge() {
  const lock = document.createElement("span");
  lock.className = "rt-lock";
  lock.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#ic-lock"/></svg>';
  return lock;
}

function rtShake(el) {
  el.classList.remove("rt-shake");
  void el.offsetWidth;
  el.classList.add("rt-shake");
}

function rtLockedTap(el, character) {
  rtShake(el);
  if (typeof v20Toast === "function") v20Toast(character.name + " belum bisa dipakai. Untuk sementara pakai Murid Akademi."); // v20.js
}

function rtDivider(text, cls) {
  return typeof buildSelectionDivider === "function" // selection.js
    ? buildSelectionDivider(text, cls)
    : document.createElement("div");
}

/* ---------- Bertempur: Roulette & Roster -> Benteng Arena 3D ---------- */

// Menu Arena: tidak perlu punya karakter dulu, Murid Akademi selalu tersedia.
goToArenaMenu = (function (orig) { // arena.js
  return function () {
    orig.apply(this, arguments);
    document.getElementById("arena-menu-note").classList.add("hidden");
    document.getElementById("arena-menu-cards").classList.remove("is-locked");
  };
})(goToArenaMenu);

enterArenaMode = function (mode) { // arena.js
  arenaMode = mode;
  currentDifficulty = null;
  freeBattleEnemyTeam = null;
  hideAllScreens(); // main.js
  document.getElementById("selection-screen").classList.remove("hidden");
  resetSelectionScreen();
};

// Langsung ke pilih karakter (tingkat kesulitan belum dipakai di mode real-time).
resetSelectionScreen = function () { // selection.js
  selectionPhase = "player";
  playerTeamIds = [];
  selectedCharacterIds = [RT_HERO.id];
  swapSourceId = null;
  applySelectionPhaseUI();
};

onSelectionBack = function () { goToArenaMenu(); }; // selection.js

selectionInstructionText = function () { // selection.js
  return "Mode real-time 3D. Untuk sementara bertarung memakai Murid Akademi. Karakter lain belum bisa dipakai.";
};

function rtHeroSelectionCard() {
  const card = document.createElement("div");
  card.className = "selection-card sel-elite selected rt-hero";
  const tag = document.createElement("div");
  tag.className = "sel-rarity";
  tag.textContent = "REAL-TIME";
  card.appendChild(tag);
  const wrap = document.createElement("div");
  wrap.className = "sel-portrait-wrap";
  const portrait = document.createElement("div");
  portrait.className = "char-portrait sel-portrait";
  setPortrait(portrait, RT_HERO); // characters.js
  wrap.appendChild(portrait);
  card.appendChild(wrap);
  const name = document.createElement("div");
  name.className = "selection-name";
  name.textContent = RT_HERO.name;
  card.appendChild(name);
  const role = document.createElement("div");
  role.className = "selection-role";
  role.textContent = RT_HERO.role;
  card.appendChild(role);
  const stats = document.createElement("div");
  stats.className = "sel-stats";
  stats.textContent = "3D · ⚔ 11-26 · 3 combo";
  card.appendChild(stats);
  const badge = document.createElement("div");
  badge.className = "selection-badge";
  badge.textContent = "1";
  card.appendChild(badge);
  return card;
}

function rtLockedSelectionCard(character) {
  const card = document.createElement("div");
  card.className = "selection-card sel-base rt-locked";
  const tag = document.createElement("div");
  tag.className = "sel-rarity";
  tag.textContent = "TERKUNCI";
  card.appendChild(tag);
  const wrap = document.createElement("div");
  wrap.className = "sel-portrait-wrap";
  const portrait = document.createElement("div");
  portrait.className = "char-portrait sel-portrait";
  setPortrait(portrait, character);
  wrap.appendChild(portrait);
  wrap.appendChild(rtLockBadge());
  card.appendChild(wrap);
  const name = document.createElement("div");
  name.className = "selection-name";
  name.textContent = character.name;
  card.appendChild(name);
  const role = document.createElement("div");
  role.className = "selection-role";
  role.textContent = character.role || "";
  card.appendChild(role);
  const note = document.createElement("div");
  note.className = "rt-lock-note";
  note.textContent = RT_LOCK_TEXT;
  card.appendChild(note);
  card.addEventListener("click", function () { rtLockedTap(card, character); });
  return card;
}

renderSelectionGrid = function () { // selection.js
  const grid = document.getElementById("selection-grid");
  grid.innerHTML = "";
  grid.appendChild(rtDivider("✦ BISA DIPAKAI ✦", "sel-divider-elite"));
  grid.appendChild(rtHeroSelectionCard());
  grid.appendChild(rtDivider(RT_LOCK_TEXT.toUpperCase(), "rt-divider-locked"));
  rtLockedCharacters().forEach(function (c) { grid.appendChild(rtLockedSelectionCard(c)); });
  renderTeamStrip();
};

renderTeamStrip = function () { // selection.js
  const strip = document.getElementById("team-strip");
  if (!strip) return;
  strip.innerHTML = "";
  for (let i = 0; i < MAX_TEAM_SIZE; i++) {
    const slot = document.createElement("div");
    slot.className = "team-strip-slot";
    const num = document.createElement("span");
    num.className = "team-strip-num";
    num.textContent = String(i + 1);
    slot.appendChild(num);
    if (i === 0) {
      slot.classList.add("filled", "sel-elite");
      const p = document.createElement("div");
      p.className = "char-portrait team-strip-portrait";
      setPortrait(p, RT_HERO);
      slot.appendChild(p);
    } else {
      slot.classList.add("rt-slot-locked");
    }
    strip.appendChild(slot);
  }
};

updateStartButton = function () { // selection.js
  const button = document.getElementById("start-battle-btn");
  const hint = document.getElementById("arena-reward-hint");
  button.disabled = false;
  button.textContent = "Mulai Real-time ⚔";
  hint.textContent = "Benteng Arena 3D · lawan: boneka latihan";
};

function rtStartBattle() {
  AccurantRealtime.open("benteng");
}

// Semua jalan masuk pertarungan lama diarahkan ke arena 3D.
startBattle = function () { rtStartBattle(); }; // main.js (+ arenaIntro.js)
enterEnemyPhase = function () { rtStartBattle(); }; // selection.js (Roster: tanpa pilih lawan dulu)

document.getElementById("start-battle-btn").addEventListener("click", function (e) {
  // Didahulukan dari pemasang klik di selection.js (Roulette/Roster lama).
  e.stopImmediatePropagation();
  rtStartBattle();
}, true);

/* ---------- Berlatih -> Arena Pelatihan 3D ---------- */

berlatihBack = function () { goToPelatihan(); }; // v20.js

renderBerlatih = function () { // v20.js
  const s = document.getElementById("berlatih-screen");
  s.innerHTML = "";
  s.appendChild(v20El("div", "bt-bg"));
  s.appendChild(v20El("div", "v20-vignette"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Ruang Pelatihan", berlatihBack));
  const steps = v20El("div", "bt-steps");
  steps.appendChild(v20El("span", "bt-step now", "Real-time 3D"));
  top.appendChild(steps);
  s.appendChild(top);

  const wrap = v20El("div", "bt-wrap");
  s.appendChild(wrap);
  wrap.appendChild(v20El("h2", "bt-title", "Pilih karaktermu"));

  const grid = v20El("div", "bt-grid");
  const hero = v20El("button", "bt-char picked rt-hero");
  hero.type = "button";
  const hp = v20El("span", "char-portrait bt-char-portrait");
  setPortrait(hp, RT_HERO);
  hero.appendChild(hp);
  hero.appendChild(v20El("span", "bt-char-name", RT_HERO.name));
  hero.appendChild(v20El("span", "bt-char-rank", "Real-time 3D"));
  hero.appendChild(v20El("span", "bt-char-num", "1"));
  grid.appendChild(hero);

  rtLockedCharacters().forEach(function (c) {
    const card = v20El("button", "bt-char rt-locked");
    card.type = "button";
    const p = v20El("span", "char-portrait bt-char-portrait");
    setPortrait(p, c);
    card.appendChild(p);
    card.appendChild(rtLockBadge());
    card.appendChild(v20El("span", "bt-char-name", c.name));
    card.appendChild(v20El("span", "rt-lock-note", RT_LOCK_TEXT));
    card.addEventListener("click", function () { rtLockedTap(card, c); });
    grid.appendChild(card);
  });
  wrap.appendChild(grid);

  const foot = v20El("div", "bt-foot");
  foot.appendChild(v20El("span", "bt-foot-note", "Arena Pelatihan 3D · lawan: boneka jerami"));
  const go = v20El("button", "bt-next", "Mulai Latihan ⚔");
  go.type = "button";
  go.addEventListener("click", function () { AccurantRealtime.open("latih"); });
  foot.appendChild(go);
  wrap.appendChild(foot);
};

startTraining = function () { AccurantRealtime.open("latih"); }; // v20.js

/* ---------- Tutorial -> Arena Tutorial 3D ---------- */

startTutorial = function () { AccurantRealtime.open("tutor"); }; // tutorial.js
