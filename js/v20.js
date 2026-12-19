/* ============================================
   ACCURANT - V20.JS
   Upgrade v20 (dimuat setelah baca.js). Gayanya ada di css/v20.css.
   Sejak v22 sebagian layar digambar ulang di js/v22.js (Kamar, Catatan, Pergi,
   Ruang Belajar, Ambil Misi). Surat izin sudah dihapus.

   1. Beranda: Toko/Museum di kiri atas, Kamar di kiri bawah, kartu "Pergi"
      + tombol "Masuk" (langsung ke Akademi Sihir) di kanan.
   2. Kamar: lihat js/v22.js. Edit Profil: js/profil.js.
   3. Berpetualang: "Sabar, guild-mu belum ada".
   4. Akademi Sihir: Ruang Belajar (pintu), Ruang Pelatihan (di antara dua api unggun),
      Ambil Misi (ruang perang, isinya menyusul).
   5. Ruang Pelatihan: tombol Berlatih & Tutorial, "Lihat Peralatan" (6 tongkat, belum dijual).
   6. Berlatih: lawan Junior/Senior, 1-2 karakter, Easy/Normal/Hard.
   Tutorial ada di js/tutorial.js.

   Gambar latar memenuhi layar (zoom / "cover"): v20Scene() membuat kotak seukuran gambar
   yang menutup seluruh layar, bagian yang lebih dari layar terpotong.
   Pangkat (sementara mengikuti level akun, 5 level per pangkat): lihat V20_RANKS.
   ============================================ */

/* ---------- 0. Alat bantu ---------- */
function v20El(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

function v20Icon(id, cls) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "ic " + (cls || ""));
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#" + id);
  svg.appendChild(use);
  return svg;
}

function v20Back(text, onClick) {
  const b = v20El("button", "back-btn v20-back", "← " + text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

/** Gambar latar memenuhi layar (zoom, css/v20.css bagian 2), tombol diletakkan dalam % gambar. */
function v20Scene(src, ratio, cls) {
  const sc = v20El("div", "v20-scene " + (cls || ""));
  sc.style.setProperty("--ar", String(ratio));
  // alamat lengkap: url() relatif di dalam variabel CSS dibaca relatif ke file css/, bukan ke halaman
  sc.style.setProperty("--img", "url('" + new URL(src, document.baseURI).href + "')");
  return sc;
}

function v20Hot(x, y, cls) {
  const b = v20El("button", "v20-hot " + (cls || ""));
  b.type = "button";
  b.style.setProperty("--x", x + "%");
  b.style.setProperty("--y", y + "%");
  return b;
}

let v20ToastTimer = null;
function v20Toast(text) {
  let t = document.getElementById("v20-toast");
  if (!t) {
    t = v20El("div", "v20-toast");
    t.id = "v20-toast";
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.classList.remove("show");
  void t.offsetWidth;
  t.classList.add("show");
  clearTimeout(v20ToastTimer);
  v20ToastTimer = setTimeout(function () { t.classList.remove("show"); }, 2600);
}

const V20_SCREENS = [
  "kamar-screen", "catatan-screen", "pergi-screen", "petualang-screen", "misi-screen",
  "akademi-screen", "belajar-screen", "pelatihan-screen", "peralatan-screen", "berlatih-screen"
];

function v20CloseOverlays() {
  document.querySelectorAll(".v20-modal").forEach(function (m) { m.remove(); });
}

hideAllScreens = (function (orig) { // main.js (+ uiPatches.js, baca.js)
  return function () {
    const r = orig.apply(this, arguments);
    V20_SCREENS.forEach(function (id) {
      const s = document.getElementById(id);
      if (s) s.classList.add("hidden");
    });
    v20CloseOverlays();
    return r;
  };
})(hideAllScreens);

function v20Show(id) {
  hideAllScreens();
  const s = document.getElementById(id);
  s.classList.remove("hidden");
  return s;
}


/* ---------- 1. Data tambahan v20 (ikut tersimpan lewat storage.js) ---------- */
const V20_FRAMES = {
  emas:   { name: "Emas",   c: "#fff1c4, #c9a24b, #5c4520, #e8c874, #8a6a2a, #fff1c4" },
  perak:  { name: "Perak",  c: "#ffffff, #b9c2cf, #5d6673, #e3e8ef, #7d8794, #ffffff" },
  giok:   { name: "Giok",   c: "#d9ffe9, #3fbf7a, #14532f, #8ff0b8, #1f7a4a, #d9ffe9" },
  mawar:  { name: "Mawar",  c: "#ffe0e6, #e0556f, #6b1427, #ff9db0, #9c2a40, #ffe0e6" },
  arcane: { name: "Arcane", c: "#e6dcff, #7b5cff, #251660, #b6a3ff, #4a35b0, #e6dcff" }
};

const V20_NOTES_MAX = 40, V20_NOTE_LEN = 3000, V20_HISTORY_MAX = 8;

function v20DefaultState() {
  return {
    motto: "",
    frame: "emas",
    stats: { wins: 0, losses: 0 },
    notes: [],                       // Catatan di meja Kamar: { id, t (judul), b (isi), d (waktu) }
    checkin: { streak: 0, last: "" }, // Absen harian (hari ke-1..7, lalu ulang)
    history: [],                     // pertarungan terakhir: { w (menang?), m (mode), e (lawan), d (waktu) }
    quiz: { last: "", ok: 0, total: 0 } // Kuis harian Ruang Belajar
  };
}

function v20Sanitize(raw) {
  const s = v20DefaultState();
  if (!raw || typeof raw !== "object") return s;
  if (typeof raw.motto === "string") s.motto = raw.motto.trim().slice(0, 40);
  if (typeof raw.frame === "string" && V20_FRAMES[raw.frame]) s.frame = raw.frame;
  const st = raw.stats || {};
  s.stats.wins = toSafeInt(st.wins, 0, 1000000, 0);
  s.stats.losses = toSafeInt(st.losses, 0, 1000000, 0); // storage.js
  if (Array.isArray(raw.notes)) {
    s.notes = raw.notes.filter(function (n) { return n && typeof n === "object"; }).slice(0, V20_NOTES_MAX).map(function (n, i) {
      return {
        id: typeof n.id === "string" ? n.id.slice(0, 24) : "n" + i,
        t: typeof n.t === "string" ? n.t.slice(0, 40) : "",
        b: typeof n.b === "string" ? n.b.slice(0, V20_NOTE_LEN) : "",
        d: toSafeInt(n.d, 0, 9e15, 0)
      };
    });
  }
  const c = raw.checkin || {};
  s.checkin.streak = toSafeInt(c.streak, 0, 7, 0);
  if (typeof c.last === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.last)) s.checkin.last = c.last;
  if (Array.isArray(raw.history)) {
    s.history = raw.history.filter(function (h) { return h && typeof h === "object"; }).slice(0, V20_HISTORY_MAX).map(function (h) {
      return { w: !!h.w, m: String(h.m || "").slice(0, 20), e: String(h.e || "").slice(0, 40), d: toSafeInt(h.d, 0, 9e15, 0) };
    });
  }
  const q = raw.quiz || {};
  if (typeof q.last === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.last)) s.quiz.last = q.last;
  s.quiz.ok = toSafeInt(q.ok, 0, 1000000, 0);
  s.quiz.total = toSafeInt(q.total, 0, 1000000, 0);
  return s;
}

let v20State = v20DefaultState();

// storage.js sudah memuat data SEBELUM file ini dimuat, jadi bagian v20 dibaca sendiri di sini.
(function loadV20State() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); // storage.js
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.v20) v20State = v20Sanitize(d.v20);
    }
  } catch (e) { /* abaikan: pakai nilai awal */ }
})();

buildSaveData = (function (orig) { // storage.js
  return function () {
    const d = orig.apply(this, arguments);
    d.v20 = JSON.parse(JSON.stringify(v20State));
    return d;
  };
})(buildSaveData);

applySaveData = (function (orig) { // storage.js (dipakai "Muat dari Kode")
  return function (data) {
    const r = orig.apply(this, arguments);
    if (r && r.ok) { v20State = v20Sanitize(data && data.v20); v20ApplyFrame(); }
    return r;
  };
})(applySaveData);

resetAllData = (function (orig) { // storage.js
  return function () {
    v20State = v20DefaultState();
    v20ApplyFrame();
    try { localStorage.removeItem(SAVE_KEY + "_foto_asli"); } catch (e) { /* abaikan */ }
    return orig.apply(this, arguments);
  };
})(resetAllData);

// Catatan menang/kalah (tutorial tidak dihitung: tutorial.js menyela lebih dulu)
/** Catat pertarungan untuk "Kabar Terakhir" di Kamar. */
function v20PushHistory(won) {
  try {
    const mode = (typeof lastBattle !== "undefined" && lastBattle && lastBattle.mode) || "";
    const names = (typeof ARENA_MODE_NAME !== "undefined" && ARENA_MODE_NAME[mode]) || "Pertarungan";
    const foes = (typeof allUnits !== "undefined" ? allUnits : []).filter(function (u) { return u.team === "enemy"; })
      .map(function (u) { return u.name; }).slice(0, 3).join(", ");
    v20State.history.unshift({ w: !!won, m: names, e: foes, d: Date.now() });
    v20State.history = v20State.history.slice(0, V20_HISTORY_MAX);
  } catch (e) { /* abaikan */ }
}

handleBattleWin = (function (orig) { // account.js
  return function () {
    v20State.stats.wins += 1;
    v20PushHistory(true);
    return orig.apply(this, arguments); // menyimpan lewat addAccountRewards
  };
})(handleBattleWin);

handleBattleLoss = (function (orig) { // account.js
  return function () {
    v20State.stats.losses += 1;
    v20PushHistory(false);
    const r = orig.apply(this, arguments);
    if (typeof saveGame === "function") saveGame();
    return r;
  };
})(handleBattleLoss);

/* ---------- 2. Pangkat (sementara mengikuti level akun) ----------
   6 pangkat dari Alex (4 Des 2026), lambangnya di assets/v20/pangkat/. */
const V20_RANKS = [
  { key: "seed",   name: "Seed",   rgb: "196, 214, 150" },
  { key: "sprout", name: "Sprout", rgb: "140, 230, 120" },
  { key: "grove",  name: "Grove",  rgb: "120, 220, 140" },
  { key: "forest", name: "Forest", rgb: "176, 200, 120" },
  { key: "ridge",  name: "Ridge",  rgb: "255, 150, 90" },
  { key: "summit", name: "Summit", rgb: "190, 228, 255" }
];
const V20_LEVELS_PER_RANK = 5; // Seed Lv 1-5, Sprout 6-10, ..., Summit Lv 26 ke atas

function v20RankIndex(level) {
  return Math.max(0, Math.min(V20_RANKS.length - 1, Math.floor((level - 1) / V20_LEVELS_PER_RANK)));
}
function v20Rank(level) { return V20_RANKS[v20RankIndex(level)]; }
function v20RankImg(r) { return "assets/v20/pangkat/" + r.key + ".webp"; }
function v20RankLevel(i) { return i * V20_LEVELS_PER_RANK + 1; } // level awal pangkat ke-i
function v20NextRankLevel(level) {
  const i = v20RankIndex(level);
  return i >= V20_RANKS.length - 1 ? null : v20RankLevel(i + 1);
}
function v20RankEmblem(r, cls) {
  const img = new Image();
  img.src = v20RankImg(r);
  img.alt = "";
  img.className = "v20-rank-emblem " + (cls || "");
  img.decoding = "async";
  return img;
}

playerTitle = function (level) { // v16.js: tulisan kecil di atas nama (beranda)
  return "Pangkat " + v20Rank(level).name;
};

function v20ApplyFrame() {
  const f = V20_FRAMES[v20State.frame] || V20_FRAMES.emas;
  document.documentElement.style.setProperty("--v20-frame", "conic-gradient(from 0deg, " + f.c + ")");
}
v20ApplyFrame();
updateAccountBar();


/* ---------- 3. Beranda ---------- */
function goToKamar() {
  const s = v20Show("kamar-screen");
  renderKamar(s);
}
function goToPergi() {
  const s = v20Show("pergi-screen");
  renderPergi(s);
}

(function setupHome() {
  const kamar = document.getElementById("home-kamar-btn");
  if (kamar) kamar.addEventListener("click", goToKamar);
  const pergi = document.getElementById("home-pergi-btn");
  if (pergi) pergi.addEventListener("click", goToPergi);
  const camBadge = document.querySelector("#avatar-btn .avatar-cam");
  if (camBadge) camBadge.textContent = "✎";
  const avatarBtn = document.getElementById("avatar-btn");
  if (avatarBtn) avatarBtn.setAttribute("aria-label", "Buka Kamar (profil)");

  // Tombol lama yang tujuannya berubah. Dipasang di document (fase tangkap) supaya
  // jalan lebih dulu daripada pendengar bawaan di file lain, lalu menghentikannya.
  document.addEventListener("click", function (e) {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    function take(fn) { e.stopPropagation(); e.preventDefault(); fn(); }
    if (t.closest("#avatar-btn")) return take(goToKamar);                 // dulu: pilih foto dari galeri
    if (t.closest("#daftar-back-btn")) return take(goToKamar);            // dulu: ke Beranda
    if (t.closest("#arena-menu-back-btn")) return take(goToPergi);        // dulu: ke Beranda
    if (t.closest("#result-arena-btn") && typeof lastBattle !== "undefined" && lastBattle && lastBattle.mode === "latihan") {
      return take(goToPelatihan);                                         // hasil latihan: kembali ke Ruang Pelatihan
    }
  }, true);
})();


/* ---------- 4. Kamar ---------- */
// Gambar kamar + titik tombol (dalam % gambar): buku = Daftar Karakter, pena = Catatan.
const V20_KAMAR = { src: "assets/v20/kamar.jpg", ratio: 2520 / 1069, daftar: [33.8, 63], pena: [41.5, 59] };

function v20AvatarNode(cls) {
  const wrap = v20El("span", "v20-avatar " + (cls || ""));
  wrap.appendChild(v20El("span", "v20-avatar-ring"));
  const img = v20El("span", "v20-avatar-img");
  if (playerAccount.avatar) {
    const i = new Image();
    i.src = playerAccount.avatar;
    i.alt = "";
    img.appendChild(i);
  } else {
    img.textContent = "👤";
  }
  wrap.appendChild(img);
  return wrap;
}

function v20RankBadge(level, cls) {
  const i = v20RankIndex(level), r = V20_RANKS[i];
  const b = v20El("span", "v20-rank " + (cls || ""));
  b.style.setProperty("--rk", r.rgb);
  b.appendChild(v20RankEmblem(r, "v20-rank-sigil"));
  const txt = v20El("span", "v20-rank-text");
  txt.appendChild(v20El("span", "v20-rank-name", r.name));
  txt.appendChild(v20El("span", "v20-rank-law", "Pangkat " + (i + 1) + " dari " + V20_RANKS.length));
  b.appendChild(txt);
  return b;
}

/* ---------- 4b. Edit Profil: lihat js/profil.js (openProfileEditor) ---------- */


/* ---------- 5. Berpetualang ---------- */
const V20_VILLAGE = { src: "assets/v20/petualang.jpg", ratio: 2520 / 1069 };

function goToPetualang() {
  const s = v20Show("petualang-screen");
  s.innerHTML = "";
  s.appendChild(v20Scene(V20_VILLAGE.src, V20_VILLAGE.ratio, "pt-scene"));
  s.appendChild(v20El("div", "v20-vignette"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Pergi", goToPergi));
  s.appendChild(top);
  const card = v20El("div", "pt-card");
  card.appendChild(v20El("div", "pt-ic", "🧭"));
  card.appendChild(v20El("h2", "pt-title", "Sabar, guild-mu belum ada"));
  card.appendChild(v20El("p", "pt-sub", "Petualangan dibuka setelah guild berdiri. Sementara itu, asah kemampuanmu di Akademi Sihir."));
  s.appendChild(card);
}


/* ---------- 6. Akademi Sihir ---------- */
const V20_ACADEMY = {
  src: "assets/v20/akademi.jpg", ratio: 2520 / 1069,
  belajar: [46.6, 69],   // pintu utama
  latih: [20.5, 72],     // jalan di antara anglo kiri, menuju lorong lengkung
  misi: [35, 82]         // tangga batu turun di kiri bawah
};

function v20HotBtn(pos, label, arrow, cls, onClick) {
  const b = v20Hot(pos[0], pos[1], "ak-hot " + (cls || ""));
  if (arrow) b.appendChild(v20El("span", "ak-arrow", arrow));
  b.appendChild(v20El("span", "ak-label", label));
  b.addEventListener("click", onClick);
  return b;
}

function goToAkademi() {
  const s = v20Show("akademi-screen");
  s.innerHTML = "";
  const sc = v20Scene(V20_ACADEMY.src, V20_ACADEMY.ratio, "ak-scene");
  sc.appendChild(v20HotBtn(V20_ACADEMY.belajar, "Ruang Belajar", "", "ak-belajar", goToBelajar));
  sc.appendChild(v20HotBtn(V20_ACADEMY.latih, "Ruang Pelatihan", "↖", "ak-latih", goToPelatihan));
  sc.appendChild(v20HotBtn(V20_ACADEMY.misi, "Ambil Misi", "↓", "ak-misi", goToMisi)); // v22.js
  s.appendChild(sc);
  s.appendChild(v20El("div", "v20-vignette soft"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Beranda", goToHomeScreen));
  const t = v20El("div", "ak-title", "Akademi Sihir");
  top.appendChild(t);
  s.appendChild(top);
}


/* ---------- 7. Ruang Pelatihan & Peralatan (Ruang Belajar: js/v22.js) ---------- */
function goToPelatihan() {
  const s = v20Show("pelatihan-screen");
  s.innerHTML = "";
  const pan = v20Scene("assets/v20/pelatihan.jpg", 3600 / 893, "pl-scene");
  const gear = v20El("button", "pl-gear");
  gear.type = "button";
  gear.appendChild(v20El("span", "pl-gear-ic", "🪄"));
  gear.appendChild(v20El("span", "pl-gear-label", "Lihat Peralatan"));
  gear.addEventListener("click", goToPeralatan);
  pan.appendChild(gear);
  s.appendChild(pan);
  s.appendChild(v20El("div", "v20-vignette soft"));

  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Akademi", goToAkademi));
  top.appendChild(v20El("div", "ak-title", "Ruang Pelatihan"));
  s.appendChild(top);

  const center = v20El("div", "pl-center");
  const train = v20El("button", "pl-btn pl-train", "Berlatih");
  train.type = "button";
  train.addEventListener("click", goToBerlatih);
  const tut = v20El("button", "pl-btn pl-tut", "Tutorial");
  tut.type = "button";
  tut.addEventListener("click", function () {
    if (typeof startTutorial === "function") startTutorial(); // tutorial.js
  });
  center.appendChild(train);
  center.appendChild(tut);
  s.appendChild(center);
}

const V20_WANDS = [
  { img: "assets/v20/tongkat-1.jpg", name: "Tongkat Safir Rune", plus: "Sihir Es & Air +",
    desc: "Safir di ujungnya memperkuat sihir es dan air. Rune di gagangnya menyimpan sisa mana, jadi mantra berikutnya lebih hemat." },
  { img: "assets/v20/tongkat-2.jpg", name: "Tongkat Akar Kelana", plus: "Kecepatan +",
    desc: "Dari akar pohon tua yang ringan. Penggunanya bergerak lebih gesit dan lebih sering mendapat giliran duluan." },
  { img: "assets/v20/tongkat-3.jpg", name: "Tongkat Pelajar Rune", plus: "Stabil",
    desc: "Tongkat murid akademi. Kekuatannya biasa saja, tetapi mantranya jarang meleset. Cocok untuk pemula." },
  { img: "assets/v20/tongkat-4.jpg", name: "Tongkat Bisikan Roh", plus: "Stun lebih lama",
    desc: "Roh yang tersegel di dalamnya berbisik ke telinga musuh. Efek stun dan bingung bertahan lebih lama." },
  { img: "assets/v20/tongkat-5.jpg", name: "Tongkat Tanduk Bulan Sabit", plus: "Petir tunggal +",
    desc: "Tanduk sabit di ujungnya memanggil petir. Damage besar ke satu musuh, tapi boros mana." },
  { img: "assets/v20/tongkat-6.jpg", name: "Tongkat Segel Ungu", plus: "Tahan sihir",
    desc: "Segel ungu menolak kutukan dan mengurangi damage sihir yang mengenai pemiliknya." }
];

function goToPeralatan() {
  const s = v20Show("peralatan-screen");
  s.innerHTML = "";
  s.appendChild(v20Scene("assets/v20/peralatan.jpg", 2520 / 1069, "pr-scene"));
  s.appendChild(v20El("div", "v20-vignette soft"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Ruang Pelatihan", goToPelatihan));
  top.appendChild(v20El("div", "ak-title", "Peralatan"));
  s.appendChild(top);

  const bar = v20El("div", "pr-bar");
  const note = v20El("div", "pr-note");
  note.appendChild(v20El("span", "pr-note-ic", "🔒"));
  note.appendChild(v20El("span", "", "Kamu ga tau harganya, jangan dibeli dulu."));
  bar.appendChild(note);
  const row = v20El("div", "pr-row");
  V20_WANDS.forEach(function (w, i) {
    const c = v20El("div", "pr-card");
    c.style.setProperty("--i", String(i));
    const art = v20El("div", "pr-art");
    art.style.backgroundImage = "url('" + w.img + "')";
    art.appendChild(v20El("span", "pr-tag", "Tidak dijual"));
    c.appendChild(art);
    c.appendChild(v20El("div", "pr-name", w.name));
    c.appendChild(v20El("div", "pr-plus", w.plus));
    c.appendChild(v20El("div", "pr-desc", w.desc));
    row.appendChild(c);
  });
  bar.appendChild(row);
  s.appendChild(bar);
}


/* ---------- 8. Berlatih: lawan Junior/Senior, 1-2 karakter, Easy/Normal/Hard ---------- */
const V20_TRAIN_MAX = 2;
const V20_TRAIN_DIFFS = ["easy", "normal", "hard"];
const V20_TRAIN_FOES = {
  Junior: { title: "Junior", sub: "Lawan setingkat murid baru. Cocok untuk pemanasan." },
  Senior: { title: "Senior", sub: "Kakak tingkat. Lebih tebal dan lebih keras pukulannya." }
};
let berlatih = { step: "foe", foe: null, team: [] };

if (typeof ARENA_MODE_NAME !== "undefined") ARENA_MODE_NAME.latihan = "Latihan"; // arena.js

function goToBerlatih() {
  berlatih = { step: "foe", foe: null, team: savedTrainTeam() };
  v20Show("berlatih-screen");
  renderBerlatih();
}

function savedTrainTeam() {
  const ok = getAvailableCharacters().map(function (c) { return c.id; });
  return (savedFormationIds || []).filter(function (id) { return ok.indexOf(id) !== -1; }).slice(0, V20_TRAIN_MAX);
}

function berlatihBack() {
  if (berlatih.step === "diff") berlatih.step = "team";
  else if (berlatih.step === "team") berlatih.step = "foe";
  else { goToPelatihan(); return; }
  renderBerlatih();
}

function rankChars(rank) {
  return CHARACTER_DATABASE.filter(function (c) {
    return c.rank === rank && (typeof isCharacterVisible !== "function" || isCharacterVisible(c)); // progression/unlocks.js
  });
}

function renderBerlatih() {
  const s = document.getElementById("berlatih-screen");
  s.innerHTML = "";
  s.appendChild(v20El("div", "bt-bg"));
  s.appendChild(v20El("div", "v20-vignette"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back(berlatih.step === "foe" ? "Ruang Pelatihan" : "Kembali", berlatihBack));
  const steps = v20El("div", "bt-steps");
  [["foe", "Lawan"], ["team", "Tim"], ["diff", "Kesulitan"]].forEach(function (st, i) {
    const order = ["foe", "team", "diff"];
    const cls = st[0] === berlatih.step ? " now" : (order.indexOf(st[0]) < order.indexOf(berlatih.step) ? " done" : "");
    steps.appendChild(v20El("span", "bt-step" + cls, (i + 1) + ". " + st[1]));
  });
  top.appendChild(steps);
  s.appendChild(top);

  const wrap = v20El("div", "bt-wrap");
  s.appendChild(wrap);

  if (berlatih.step === "foe") {
    wrap.appendChild(v20El("h2", "bt-title", "Siapa lawanmu?"));
    const row = v20El("div", "bt-foes");
    Object.keys(V20_TRAIN_FOES).forEach(function (rank, i) {
      const f = V20_TRAIN_FOES[rank];
      const b = v20El("button", "bt-foe bt-foe-" + rank.toLowerCase());
      b.type = "button";
      b.style.setProperty("--i", String(i));
      const faces = v20El("span", "bt-faces");
      rankChars(rank).slice(0, 4).forEach(function (c) {
        const p = v20El("span", "char-portrait bt-face");
        setPortrait(p, c); // selection.js
        faces.appendChild(p);
      });
      b.appendChild(faces);
      b.appendChild(v20El("span", "bt-foe-name", f.title));
      b.appendChild(v20El("span", "bt-foe-sub", f.sub));
      b.addEventListener("click", function () { berlatih.foe = rank; berlatih.step = "team"; renderBerlatih(); });
      row.appendChild(b);
    });
    wrap.appendChild(row);
    return;
  }

  if (berlatih.step === "team") {
    wrap.appendChild(v20El("h2", "bt-title", "Pilih karaktermu (1-2)"));
    const chars = getAvailableCharacters();
    if (!chars.length) {
      wrap.appendChild(v20El("p", "bt-empty", "Kamu belum punya karakter."));
      return;
    }
    const grid = v20El("div", "bt-grid");
    chars.forEach(function (c) {
      const idx = berlatih.team.indexOf(c.id);
      const card = v20El("button", "bt-char" + (idx !== -1 ? " picked" : ""));
      card.type = "button";
      const p = v20El("span", "char-portrait bt-char-portrait");
      setPortrait(p, c);
      card.appendChild(p);
      card.appendChild(v20El("span", "bt-char-name", c.name));
      card.appendChild(v20El("span", "bt-char-rank", c.role || "")); // tanpa kedudukan: tampilkan kelas
      if (idx !== -1) card.appendChild(v20El("span", "bt-char-num", String(idx + 1)));
      card.addEventListener("click", function () {
        const i = berlatih.team.indexOf(c.id);
        if (i !== -1) berlatih.team.splice(i, 1);
        else if (berlatih.team.length < V20_TRAIN_MAX) berlatih.team.push(c.id);
        else { berlatih.team.shift(); berlatih.team.push(c.id); }
        berlatihScroll = grid.scrollTop; // posisi gulir tetap setelah digambar ulang
        renderBerlatih();
      });
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
    if (berlatihScroll) grid.scrollTop = berlatihScroll;

    const foot = v20El("div", "bt-foot");
    foot.appendChild(v20El("span", "bt-foot-note", "Lawan: " + berlatih.foe + " · jumlah lawan = jumlah timmu"));
    const next = v20El("button", "bt-next", berlatih.team.length ? "Lanjut (" + berlatih.team.length + ")" : "Pilih minimal 1");
    next.type = "button";
    next.disabled = !berlatih.team.length;
    next.addEventListener("click", function () { berlatihScroll = 0; berlatih.step = "diff"; renderBerlatih(); });
    foot.appendChild(next);
    wrap.appendChild(foot);
    return;
  }

  // Kesulitan
  wrap.appendChild(v20El("h2", "bt-title", "Pilih kesulitan"));
  const row = v20El("div", "bt-diffs");
  V20_TRAIN_DIFFS.forEach(function (key, i) {
    const b = v20El("button", "dp-card dp-" + key + " bt-diff");
    b.type = "button";
    b.style.setProperty("--i", String(i));
    const sig = v20El("span", "dp-sigil");
    sig.innerHTML = difficultySigil(i + 1); // selection.js
    b.appendChild(sig);
    b.appendChild(v20El("span", "dp-title", DIFFICULTY_LEVELS[key].label));
    b.appendChild(v20El("span", "dp-sub", DIFFICULTY_STYLE[key].name));
    b.appendChild(v20El("span", "dp-desc", DIFFICULTY_STYLE[key].roster));
    b.appendChild(v20El("span", "dp-reward", "Hadiah dasar ×" + ROSTER_REWARD[key]));
    b.addEventListener("click", function () { startTraining(key); });
    row.appendChild(b);
  });
  wrap.appendChild(row);
}
let berlatihScroll = 0;

function startTraining(diffKey) {
  const team = buildTeamFromIds(berlatih.team).filter(Boolean); // selection.js
  if (!team.length) return;
  const ids = berlatih.team.slice();
  let pool = rankChars(berlatih.foe).filter(function (c) { return ids.indexOf(c.id) === -1; });
  if (pool.length < team.length) pool = rankChars(berlatih.foe);
  pool = shuffled(pool); // arena.js
  const foes = [];
  for (let i = 0; i < team.length; i++) foes.push(pool[i % pool.length]);
  arenaMode = "latihan";
  currentDifficulty = diffKey;
  freeBattleEnemyTeam = foes;
  document.body.dataset.trainBg = "arena1"; // satu gambar arena latihan (css/v20.css bagian 12)
  startBattle(team); // main.js (+ arenaIntro.js)
}

// Latihan tidak menimpa formasi 4 orang yang tersimpan untuk Arena.
saveCurrentFormation = (function (orig) { // formation.js
  return function (ids) {
    if (typeof arenaMode !== "undefined" && arenaMode === "latihan") return;
    return orig.apply(this, arguments);
  };
})(saveCurrentFormation);

// Latar arena latihan (gambar ruang pelatihan; diganti gambar arena latihan saat sudah ada)
(function setupTrainBg() {
  const bg = document.getElementById("app-bg");
  if (bg && !bg.querySelector(".bg-train")) {
    const d = v20El("div", "bg-train");
    const shade = bg.querySelector(".bg-shade");
    bg.insertBefore(d, shade || null);
  }
})();

initBattle = (function (orig) { // battle.js (+ mechanics.js, progression.js)
  return function () {
    const training = (typeof arenaMode !== "undefined" && arenaMode === "latihan") || !!window.v20TutorialActive;
    document.body.classList.toggle("v20-train", training);
    return orig.apply(this, arguments);
  };
})(initBattle);

// Tombol hasil: "Ruang Pelatihan" untuk latihan, "Menu Arena" untuk arena biasa.
showResultScreen = (function (orig) { // account.js (+ progression.js)
  return function () {
    const r = orig.apply(this, arguments);
    const btn = document.getElementById("result-arena-btn");
    if (btn) btn.textContent = (typeof lastBattle !== "undefined" && lastBattle && lastBattle.mode === "latihan") ? "⚔ Ruang Pelatihan" : "⚔ Menu Arena";
    return r;
  };
})(showResultScreen);
