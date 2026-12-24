/* ============================================
   ACCURANT STAGE - REALTIME.JS
   Mode pertarungan real-time 3D (folder arena3d/, three.js).

   - Bertempur (Roulette / Roster) -> duel 1 lawan 1 vs bot murid di Benteng Arena 3D
       Roulette: lawan dipilih acak · Roster: kamu pilih lawan sendiri
   - Berlatih                       -> Arena Pelatihan 3D (boneka latihan)
   - Tutorial                       -> Arena Tutorial 3D (boneka berzirah)
   Pertarungan giliran model lama sudah dihapus dari Accurant Stage.
   Arena 3D dibuka di atas layar game (iframe layar penuh), didahului layar
   loading lama (arenaIntro.js) dengan gambar per arena kalau sudah ada.
   Keluar selalu ditanya dulu ("Nanti progres mu hilang lho..."):
   - lewat pintu di arena -> tiba di Ruang Pelatihan
   - tombol "← Keluar", Esc, tombol back HP -> kembali ke layar sebelumnya

   30 murid Akademi (data arena3d/murid.js: HP, MP, regen, 4 skill). Yang bisa dipakai
   hanya murid yang dimiliki (unlocks.js); lawan bot boleh murid mana saja.
   Murid yang dipilih dikirim ke arena 3D lewat ?murid=, lawan duel lewat ?lawan=.
   Untuk sementara semua murid memakai model 3D yang sama, warna sihir & efek
   skill yang beda. Dimuat paling akhir (setelah backButton.js).
   ============================================ */

const RT_MURID_KEY = "accurant_stage_murid";
const RT_FOE_KEY = "accurant_stage_lawan"; // lawan Roster terakhir
const RT_MURID_DEFAULT = "eric"; // Eric: murid pertama & lambang Accurant
// Hadiah koin duel (menang / kalah) dan batas totalnya per hari. Koin petualangan tidak ikut batas ini.
const RT_DUEL_MENANG = 30, RT_DUEL_KALAH = 10, RT_DUEL_BATAS = 300;
const RT_ARENA_NAME = { benteng: "Benteng Arena", latih: "Arena Pelatihan", tutor: "Arena Tutorial", petualang: "Lapangan Petualangan" };

/* ---------- Layar arena 3D (iframe) ---------- */
// Gambar loading per arena (prompt di catatan). Kalau belum ada, layar loading lama tampil seperti biasa.
const RT_LOADING_BG = { benteng: "assets/realtime/loading-benteng.jpg", latih: "assets/realtime/loading-latih.jpg", tutor: "assets/realtime/loading-tutor.jpg" };

const AccurantRealtime = (function () {
  let overlay = null;
  let frame = null;
  let ready = false;       // arena 3D sudah tampil (pesan accurant3d-ready)
  let onReady = null;

  let foe = null;           // id murid lawan (duel Benteng Arena), null = boneka latihan

  function build(arena) {
    overlay = document.createElement("div");
    overlay.id = "rt-overlay";
    frame = document.createElement("iframe");
    frame.className = "rt-frame";
    frame.title = RT_ARENA_NAME[arena] || "Arena real-time";
    frame.setAttribute("allow", "fullscreen");
    frame.src = "arena3d/index.html?embed=1&arena=" + encodeURIComponent(arena) + "&murid=" + encodeURIComponent(rtMuridId()) +
      (foe ? "&lawan=" + encodeURIComponent(foe) : "") + setelanArena(); // setelan.js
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

  function open(arena, foeId) {
    if (overlay) return;
    foe = foeId || null;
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
        setTimeout(function () { if (onReady === done) { onReady = null; done(); } }, 60000); // jaga-jaga: HP lambat boleh lama, tapi jangan menunggu selamanya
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

  function kirim(type, data) {
    try { frame.contentWindow.postMessage(Object.assign({ type: type }, data), "*"); } catch (e) { /* abaikan */ }
  }

  window.addEventListener("message", function (e) {
    if (!frame || e.source !== frame.contentWindow || !e.data) return;
    if (e.data.type === "accurant3d-ready") {
      ready = true;
      kirim("accurant3d-saldo", { koin: playerAccount.coins }); // ditampilkan di petualangan
      if (onReady) { const f = onReady; onReady = null; f(); }
    } else if (e.data.type === "accurant3d-result") {
      // Duel selesai (menang/kalah): dicatat untuk "Kabar Terakhir" di Kamar (v20.js)
      const f = rtMurid(e.data.foe);
      if (typeof v20PushHistory === "function") v20PushHistory(!!e.data.won, "Duel " + arenaModeLabel(), f ? f.nama : ""); // arena.js
      kirim("accurant3d-hadiah", rtHadiahDuel(!!e.data.won)); // ditampilkan di jendela hasil duel
      updateStartButton();
    } else if (e.data.type === "accurant3d-koin") {
      // Koin dari mode petualangan (hadiah misi, monster, peti) masuk ke akun
      const koin = Math.floor(Number(e.data.koin));
      if (koin > 0 && koin <= 100000) { addAccountRewards(koin, 0); updateAccountBar(); } // account.js
      kirim("accurant3d-saldo", { koin: playerAccount.coins });
    } else if (e.data.type === "accurant3d-exit") {
      close();
      if (document.body.dataset.screen === "petualang-screen") goToPetualang(); // petualang.js: tampilkan progres terbaru
      if (e.data.to === "pelatihan" && typeof goToPelatihan === "function") goToPelatihan(); // lewat pintu: tiba di Ruang Pelatihan (v20.js)
    }
  });

  return { open: open, close: close, isOpen: isOpen, back: back };
})();
window.AccurantRealtime = AccurantRealtime;

/* ---------- Hadiah koin duel ---------- */

/** Koin duel yang sudah didapat hari ini. */
function rtKoinDuelHariIni() {
  return v20State.duel.last === v22Today() ? v20State.duel.koin : 0; // v20.js, v22.js
}

/** Beri koin untuk satu duel yang selesai, tidak melewati batas harian. */
function rtHadiahDuel(won) {
  const sudah = rtKoinDuelHariIni();
  const koin = Math.max(0, Math.min(won ? RT_DUEL_MENANG : RT_DUEL_KALAH, RT_DUEL_BATAS - sudah));
  v20State.duel = { last: v22Today(), koin: sudah + koin };
  addAccountRewards(koin, 0); // account.js: sekaligus menyimpan
  updateAccountBar();
  return { koin: koin, hariIni: sudah + koin, batas: RT_DUEL_BATAS };
}

function rtHadiahTeks() {
  const n = rtKoinDuelHariIni();
  return n >= RT_DUEL_BATAS ? "koin duel hari ini sudah penuh (" + n + "/" + RT_DUEL_BATAS + ")"
    : "menang +" + RT_DUEL_MENANG + ", kalah +" + RT_DUEL_KALAH + " koin (hari ini " + n + "/" + RT_DUEL_BATAS + ")";
}

/* ---------- Murid (30 murid Akademi, arena3d/murid.js) ---------- */

/** Data real-time semua murid, urutan sesuai data Alex. */
function rtMuridList() {
  return (window.ACCURANT_MURID || []);
}

/** Murid yang dipakai sekarang: pilihan terakhir kalau dimiliki, kalau tidak murid pertama yang dimiliki. */
function rtMuridId() {
  let id = null;
  try { id = localStorage.getItem(RT_MURID_KEY); } catch (e) { /* abaikan */ }
  const punya = rtMuridList().filter(function (m) { return isMuridOwned(m.id); }); // unlocks.js
  if (punya.some(function (m) { return m.id === id; })) return id;
  return punya.length ? punya[0].id : RT_MURID_DEFAULT;
}

/** Urutan tampil saat memilih muridmu: yang dimiliki dulu, lalu yang belum dibeli. */
function rtMuridPilihan() {
  const list = rtMuridList();
  return list.filter(function (m) { return isMuridOwned(m.id); }).concat(list.filter(function (m) { return !isMuridOwned(m.id); }));
}

/** Kartu murid yang belum dibeli: gembok + harga, ketuk = diberi tahu cara membelinya. */
function rtLockCard(card, m) {
  card.classList.add("rt-locked");
  const lock = document.createElement("span");
  lock.className = "rt-lock";
  lock.appendChild(v20Icon("ic-lock")); // v20.js
  (card.querySelector(".sel-portrait-wrap") || card).appendChild(lock);
  const note = document.createElement("span");
  note.className = "rt-lock-note";
  note.textContent = rtCharOf(m).price + " koin";
  card.appendChild(note);
  card.addEventListener("click", function () {
    card.classList.remove("rt-shake"); void card.offsetWidth; card.classList.add("rt-shake");
    v20Toast(m.nama + " belum kamu miliki. Beli di Kamar › Daftar (" + rtCharOf(m).price + " koin).");
  });
  return card;
}

function rtSetMurid(id) {
  try { localStorage.setItem(RT_MURID_KEY, id); } catch (e) { /* abaikan */ }
}

function rtMurid(id) {
  const list = rtMuridList();
  return list.find(function (m) { return m.id === (id || rtMuridId()); }) || list[0];
}

/** Kartu karakter lama (gambar, ikon) untuk potret murid. */
function rtCharOf(m) {
  const c = (typeof CHARACTER_DATABASE !== "undefined" ? CHARACTER_DATABASE : []).find(function (x) { return x.id === "char_" + m.id; });
  return c ? Object.assign({}, c, { image: c.potret || c.image }) : { name: m.nama, icon: "🪄", image: null, price: 0 };
}

function rtStatsText(m) {
  return "HP " + m.hp + " · MP " + m.mp + " · " + m.peran;
}

/* ---------- Bertempur: Roulette & Roster -> duel di Benteng Arena 3D ---------- */
// step "player": pilih muridmu · step "enemy" (Roster saja): pilih murid lawan
let rtSel = { step: "player", foe: null };

function rtSavedFoe() {
  let id = null;
  try { id = localStorage.getItem(RT_FOE_KEY); } catch (e) { /* abaikan */ }
  return rtMuridList().some(function (m) { return m.id === id; }) ? id : null;
}

/** Lawan acak untuk Roulette (bukan murid yang sama dengan pilihanmu). */
function rtRandomFoe() {
  const me = rtMuridId();
  const pool = rtMuridList().filter(function (m) { return m.id !== me; });
  return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : me;
}

function resetSelectionScreen() {
  rtSel = { step: "player", foe: arenaMode === "roster" ? rtSavedFoe() : null };
  rtRenderSelection();
}

function onSelectionBack() {
  if (rtSel.step === "enemy") { rtSel.step = "player"; rtRenderSelection(); return; }
  goToArenaMenu(); // arena.js
}

function rtRenderSelection() {
  const screen = document.getElementById("selection-screen");
  screen.dataset.phase = rtSel.step;
  const enemy = rtSel.step === "enemy";
  document.getElementById("selection-instruction").textContent = enemy
    ? "Roster: pilih murid lawanmu. Lawan dikendalikan bot dan memakai keempat skill-nya."
    : (arenaMode === "roster"
      ? "Roster: pilih muridmu dulu, lalu pilih lawan. Duel real-time 1 lawan 1 di Benteng Arena."
      : "Roulette: pilih muridmu. Lawan (1 murid) dipilih acak oleh sistem. Duel real-time 1 lawan 1 di Benteng Arena.");
  renderSelectionGrid();
  updateStartButton();
}

function rtSelectionCard(m, picked, mark) {
  const ch = rtCharOf(m);
  const card = document.createElement("div");
  card.className = "selection-card rt-murid" + (picked ? " sel-elite selected" : " sel-base");
  card.style.setProperty("--rt-c", m.warna);
  const tag = document.createElement("div");
  tag.className = "sel-rarity";
  tag.textContent = m.peran.toUpperCase();
  card.appendChild(tag);
  const wrap = document.createElement("div");
  wrap.className = "sel-portrait-wrap";
  const portrait = document.createElement("div");
  portrait.className = "char-portrait sel-portrait";
  setPortrait(portrait, ch); // characters.js
  wrap.appendChild(portrait);
  card.appendChild(wrap);
  const name = document.createElement("div");
  name.className = "selection-name";
  name.textContent = m.nama;
  card.appendChild(name);
  const role = document.createElement("div");
  role.className = "selection-role";
  role.textContent = m.sihir;
  card.appendChild(role);
  const stats = document.createElement("div");
  stats.className = "sel-stats";
  stats.textContent = rtStatsText(m);
  card.appendChild(stats);
  if (picked) {
    const badge = document.createElement("div");
    badge.className = "selection-badge";
    badge.textContent = mark || "1";
    card.appendChild(badge);
  }
  if (rtSel.step !== "enemy" && !isMuridOwned(m.id)) return rtLockCard(card, m); // lawan boleh murid mana saja
  card.addEventListener("click", function () {
    if (rtSel.step === "enemy") {
      if (rtSel.foe === m.id) return;
      rtSel.foe = m.id;
      try { localStorage.setItem(RT_FOE_KEY, m.id); } catch (e) { /* abaikan */ }
    } else {
      if (m.id === rtMuridId()) return;
      rtSetMurid(m.id);
    }
    renderSelectionGrid();
    updateStartButton();
  });
  return card;
}

function rtDivider(text, cls) {
  const div = document.createElement("div");
  div.className = "sel-divider " + cls;
  const left = document.createElement("span");
  left.className = "sel-divider-line";
  const label = document.createElement("span");
  label.className = "sel-divider-text";
  label.textContent = text;
  const right = document.createElement("span");
  right.className = "sel-divider-line";
  div.appendChild(left);
  div.appendChild(label);
  div.appendChild(right);
  return div;
}

function renderSelectionGrid() {
  const grid = document.getElementById("selection-grid");
  const keep = grid.scrollTop;
  grid.innerHTML = "";
  const enemy = rtSel.step === "enemy";
  grid.appendChild(rtDivider(enemy ? "✦ PILIH LAWAN ✦" : "✦ PILIH MURIDMU ✦", enemy ? "sel-divider-enemy rt-divider-foe" : "sel-divider-elite"));
  const cur = enemy ? rtSel.foe : rtMuridId();
  (enemy ? rtMuridList() : rtMuridPilihan()).forEach(function (m) { grid.appendChild(rtSelectionCard(m, m.id === cur, enemy ? "VS" : "1")); });
  grid.scrollTop = keep;
  renderTeamStrip();
}

/** Bar bawah: muridmu  VS  lawan ("?" = acak / belum dipilih). */
function renderTeamStrip() {
  const strip = document.getElementById("team-strip");
  if (!strip) return;
  strip.innerHTML = "";
  function slot(m, label) {
    const el = document.createElement("div");
    el.className = "team-strip-slot";
    const num = document.createElement("span");
    num.className = "team-strip-num";
    num.textContent = label;
    el.appendChild(num);
    if (m) {
      el.classList.add("filled", "sel-elite");
      el.style.setProperty("--rt-c", m.warna);
      const p = document.createElement("div");
      p.className = "char-portrait team-strip-portrait";
      setPortrait(p, rtCharOf(m));
      el.appendChild(p);
    } else {
      el.classList.add("rt-slot-unknown");
      el.appendChild(document.createTextNode("?"));
    }
    return el;
  }
  strip.appendChild(slot(rtMurid(), "1"));
  const vs = document.createElement("span");
  vs.className = "rt-strip-vs";
  vs.textContent = "VS";
  strip.appendChild(vs);
  strip.appendChild(slot(rtSel.foe ? rtMurid(rtSel.foe) : null, "2"));
}

function updateStartButton() {
  const button = document.getElementById("start-battle-btn");
  const hint = document.getElementById("arena-reward-hint");
  const me = rtMurid();
  if (arenaMode === "roster" && rtSel.step === "player") {
    button.disabled = false;
    button.textContent = "Pilih Lawan ›";
    hint.textContent = "Benteng Arena · " + me.nama + " · " + rtHadiahTeks();
    return;
  }
  if (arenaMode === "roster") {
    const f = rtSel.foe ? rtMurid(rtSel.foe) : null;
    button.disabled = !f;
    button.textContent = f ? "Mulai Duel ⚔" : "Pilih 1 lawan";
    hint.textContent = "Benteng Arena · " + me.nama + " vs " + (f ? f.nama : "?") + " · " + rtHadiahTeks();
    return;
  }
  button.disabled = false;
  button.textContent = "Mulai Duel ⚔";
  hint.textContent = "Benteng Arena · " + me.nama + " vs ? (acak) · " + rtHadiahTeks();
}

function rtStartBattle() {
  if (arenaMode === "roster" && rtSel.step === "player") {
    rtSel.step = "enemy";
    rtRenderSelection();
    document.getElementById("selection-grid").scrollTop = 0;
    return;
  }
  const foe = arenaMode === "roster" ? rtSel.foe : rtRandomFoe();
  if (!foe) return;
  AccurantRealtime.open("benteng", foe);
}

document.getElementById("start-battle-btn").addEventListener("click", function () {
  if (this.disabled) return;
  rtStartBattle();
});

/* ---------- Berlatih -> Arena Pelatihan 3D ---------- */

function berlatihBack() { goToPelatihan(); } // v20.js

function renderBerlatih() { // dipanggil goToBerlatih (v20.js)
  const s = document.getElementById("berlatih-screen");
  const oldGrid = s.querySelector(".bt-wrap");
  const keep = oldGrid ? oldGrid.scrollTop : 0;
  s.innerHTML = "";
  s.appendChild(v20El("div", "bt-bg"));
  s.appendChild(v20El("div", "v20-vignette"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Ruang Pelatihan", berlatihBack));
  const steps = v20El("div", "bt-steps");
  steps.appendChild(v20El("span", "bt-step now", "Real-time"));
  top.appendChild(steps);
  s.appendChild(top);

  const wrap = v20El("div", "bt-wrap");
  s.appendChild(wrap);
  wrap.appendChild(v20El("h2", "bt-title", "Pilih muridmu"));

  const grid = v20El("div", "bt-grid");
  const cur = rtMuridId();
  rtMuridPilihan().forEach(function (m) {
    const card = v20El("button", "bt-char rt-murid" + (m.id === cur ? " picked" : ""));
    card.type = "button";
    card.style.setProperty("--rt-c", m.warna);
    const p = v20El("span", "char-portrait bt-char-portrait");
    setPortrait(p, rtCharOf(m));
    card.appendChild(p);
    card.appendChild(v20El("span", "bt-char-name", m.nama));
    card.appendChild(v20El("span", "bt-char-rank", m.sihir));
    if (!isMuridOwned(m.id)) { grid.appendChild(rtLockCard(card, m)); return; }
    if (m.id === cur) card.appendChild(v20El("span", "bt-char-num", "1"));
    card.addEventListener("click", function () {
      if (m.id === rtMuridId()) return;
      rtSetMurid(m.id);
      renderBerlatih();
    });
    grid.appendChild(card);
  });
  wrap.appendChild(grid);

  const pick = rtMurid();
  const foot = v20El("div", "bt-foot");
  foot.appendChild(v20El("span", "bt-foot-note", pick.nama + " · " + rtStatsText(pick) + " · Arena Pelatihan"));
  const go = v20El("button", "bt-next", "Mulai Latihan ⚔");
  go.type = "button";
  go.addEventListener("click", function () { AccurantRealtime.open("latih"); });
  foot.appendChild(go);
  wrap.appendChild(foot);
  wrap.scrollTop = keep;
}

function startTraining() { AccurantRealtime.open("latih"); }

/* ---------- Tutorial -> Arena Tutorial 3D ---------- */

function startTutorial() { AccurantRealtime.open("tutor"); } // tombol Tutorial di Ruang Pelatihan (v20.js)
