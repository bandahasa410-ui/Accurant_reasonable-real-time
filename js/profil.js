/* ============================================
   ACCURANT - PROFIL.JS  (v21)
   Edit Profil mengikuti video rekaman Alex (4 Des 2026):
   1) Halaman Edit Profil: foto bulat + lambang pangkat, tautan "Edit foto atau
      bingkai", kotak isian dengan label di dalam (Nama, Motto), baris Bingkai & Pangkat.
   2) Ketuk foto / tautan: menu naik dari bawah. Tab Foto: Pilih dari galeri,
      Ambil foto, Hapus foto saat ini. Tab Bingkai: 5 warna bingkai.
   3) Layar pangkas: ✕ dan ✓ di atas, foto di dalam lingkaran (luar lingkaran
      digelapkan), grid 3x3 muncul saat digeser/dicubit, galeri "Terbaru" di samping.
   4) (v22) Edit foto di layar pangkas: tab Galeri | Filter (9 gaya) | Atur
      (kecerahan, kontras, saturasi, kehangatan, putar 90°, balik).
   Semua perubahan langsung tersimpan (storage.js saveGame).

   Foto profil yang dipakai: 512 px (playerAccount.avatar).
   Foto asli (maks 1280 px) + posisi pangkas: localStorage SAVE_KEY_foto_asli,
   supaya pangkas ulang tetap tajam. Daftar "Terbaru": IndexedDB (maks 12 foto).
   ============================================ */

const PF_OUT = 512;                 // ukuran foto profil yang disimpan (px)
const PF_AVATAR_MAX = 350000;       // batas panjang data foto (storage.js menerima s.d. 400000)
const PF_SRC_MAX_SIDE = 1280;       // foto asli dikecilkan sampai sisi terpanjang 1280 px
const PF_SRC_KEY = SAVE_KEY + "_foto_asli"; // storage.js
const PF_RECENT_MAX = 12;
const PF_GAME_IMAGES = [
  "assets/v20/pangkat/seed.webp", "assets/v20/pangkat/sprout.webp", "assets/v20/pangkat/grove.webp",
  "assets/v20/pangkat/forest.webp", "assets/v20/pangkat/ridge.webp", "assets/v20/pangkat/summit.webp",
  "assets/v20/kastil.jpg", "assets/v20/akademi.jpg", "assets/v20/petualang.jpg", "assets/v20/kamar.jpg",
  "assets/v20/arena-latih-1.jpg", "assets/v20/latihan-tanya.jpg"
];

function pfEl(tag, cls, text) { return v20El(tag, cls, text); } // v20.js
function pfBtn(cls, text, label) {
  const b = pfEl("button", cls, text);
  b.type = "button";
  if (label) b.setAttribute("aria-label", label);
  return b;
}

/* ---------- Foto asli + posisi pangkas ---------- */
function pfAvatarSig(url) { return url ? url.length + ":" + url.slice(-24) : ""; }
function pfLoadSrc() {
  try {
    const o = JSON.parse(localStorage.getItem(PF_SRC_KEY) || "null");
    const okSrc = o && typeof o.src === "string" && (o.src.indexOf("data:image/") === 0 || o.src.indexOf("assets/") === 0);
    if (okSrc && o.sig === pfAvatarSig(playerAccount.avatar)) return o;
  } catch (e) { /* abaikan */ }
  return null;
}
function pfSaveSrc(o) {
  try {
    if (o) localStorage.setItem(PF_SRC_KEY, JSON.stringify(o));
    else localStorage.removeItem(PF_SRC_KEY);
  } catch (e) {
    try { localStorage.removeItem(PF_SRC_KEY); } catch (e2) { /* abaikan */ }
  }
}

/* ---------- Daftar "Terbaru" (IndexedDB, tidak ikut kode cadangan) ---------- */
let pfDbPromise = null;
function pfDb() {
  if (pfDbPromise) return pfDbPromise;
  pfDbPromise = new Promise(function (resolve, reject) {
    try {
      if (!window.indexedDB) { reject(new Error("no idb")); return; }
      const rq = indexedDB.open("accurant_media", 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore("recent", { keyPath: "id" }); };
      rq.onsuccess = function () { resolve(rq.result); };
      rq.onerror = function () { reject(rq.error); };
    } catch (e) { reject(e); }
  });
  pfDbPromise.catch(function () { pfDbPromise = null; });
  return pfDbPromise;
}
function pfStore(mode) {
  return pfDb().then(function (db) { return db.transaction("recent", mode).objectStore("recent"); });
}
function pfReq(rq) {
  return new Promise(function (resolve, reject) {
    rq.onsuccess = function () { resolve(rq.result); };
    rq.onerror = function () { reject(rq.error); };
  });
}
function pfRecentList() {
  return pfStore("readonly").then(function (st) { return pfReq(st.getAll()); })
    .then(function (rows) { return (rows || []).sort(function (a, b) { return b.t - a.t; }); })
    .catch(function () { return []; });
}
function pfRecentAdd(url, thumb) {
  const row = { id: Date.now() + "_" + Math.floor(Math.random() * 1e6), t: Date.now(), url: url, thumb: thumb };
  return pfRecentList().then(function (rows) {
    return pfStore("readwrite").then(function (st) {
      st.put(row);
      rows.slice(PF_RECENT_MAX - 1).forEach(function (r) { st.delete(r.id); });
      return row;
    });
  }).catch(function () { return row; });
}
function pfRecentClear() {
  return pfStore("readwrite").then(function (st) { st.clear(); }).catch(function () { /* abaikan */ });
}

/** File dari HP -> {url (maks 1280 px), thumb (200 px persegi)}. */
function pfReadFile(file) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onerror = function () { reject(reader.error); };
    reader.onload = function () {
      const raw = new Image();
      raw.onerror = function () { reject(new Error("bukan gambar")); };
      raw.onload = function () {
        try {
          const w = raw.width, h = raw.height, k = Math.min(1, PF_SRC_MAX_SIDE / Math.max(w, h));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
          const cx = c.getContext("2d");
          cx.imageSmoothingQuality = "high";
          cx.drawImage(raw, 0, 0, c.width, c.height);
          const t = document.createElement("canvas");
          t.width = 200; t.height = 200;
          const side = Math.min(w, h), tx = t.getContext("2d");
          tx.imageSmoothingQuality = "high";
          tx.drawImage(raw, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 200, 200);
          resolve({ url: c.toDataURL("image/jpeg", 0.88), thumb: t.toDataURL("image/jpeg", 0.75) });
        } catch (e) { reject(e); }
      };
      raw.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function pfFileInput(capture, onFile) {
  const f = document.createElement("input");
  f.type = "file"; f.accept = "image/*"; f.className = "hidden-file";
  if (capture) f.setAttribute("capture", "user");
  f.addEventListener("change", function () {
    const file = f.files && f.files[0];
    f.remove();
    if (file) onFile(file);
  });
  document.body.appendChild(f);
  return f;
}

function pfSaveAll(msg) {
  if (typeof saveGame === "function") saveGame(); // storage.js
  updateAccountBar(); // account.js
  if (msg) v20Toast(msg);
}


/* ---------- 1. Halaman Edit Profil ---------- */
let pfPage = null;

function openProfileEditor() { pfOpenPage(); } // dipanggil dari Kamar (v20.js)

function pfOpenPage() {
  v20CloseOverlays();
  document.querySelectorAll(".v20-toast.show").forEach(function (t) { t.classList.remove("show"); }); // petunjuk Kamar tidak menutupi
  const page = pfEl("div", "v20-modal pf-page");
  pfPage = page;

  const top = pfEl("header", "pf-top");
  const back = pfBtn("pf-back", "←", "Kembali");
  back.addEventListener("click", pfClosePage);
  top.appendChild(back);
  top.appendChild(pfEl("h2", "pf-title", "Edit Profil"));
  top.appendChild(pfEl("span", "pf-saved", "Tersimpan ✓"));
  page.appendChild(top);

  const body = pfEl("div", "pf-body");
  const hero = pfEl("section", "pf-hero");
  body.appendChild(hero);
  const fields = pfEl("section", "pf-fields");
  body.appendChild(fields);
  page.appendChild(body);

  // Nama & Motto: kotak dengan label di dalam (seperti di video)
  function field(label, value, max, onInput, onBlur) {
    const wrap = pfEl("label", "pf-field");
    const input = document.createElement("input");
    input.type = "text"; input.maxLength = max; input.value = value; input.placeholder = " "; input.autocomplete = "off";
    input.spellcheck = false;
    wrap.appendChild(input);
    wrap.appendChild(pfEl("span", "pf-lbl", label));
    const cnt = pfEl("span", "pf-count", value.length + "/" + max);
    wrap.appendChild(cnt);
    let timer = null;
    input.addEventListener("input", function () {
      cnt.textContent = input.value.length + "/" + max;
      clearTimeout(timer);
      timer = setTimeout(function () { onInput(input.value); pfFlashSaved(); }, 450);
    });
    input.addEventListener("blur", function () { clearTimeout(timer); onInput(input.value); if (onBlur) onBlur(input); pfFlashSaved(); });
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") input.blur(); });
    fields.appendChild(wrap);
    return input;
  }
  field("Nama", playerAccount.name, 16, function (v) {
    if (v.trim()) { playerAccount.name = cleanPlayerName(v); pfSaveAll(); } // account.js
  }, function (input) {
    playerAccount.name = cleanPlayerName(input.value);
    input.value = playerAccount.name;
    pfSaveAll();
  });
  field("Motto", v20State.motto, 40, function (v) {
    v20State.motto = v.trim().slice(0, 40);
    pfSaveAll();
  });

  // Baris pilihan (seperti "Tautan", "Spanduk" di video)
  function row(label, valueNode, onClick) {
    const r = pfBtn("pf-row");
    r.appendChild(pfEl("span", "pf-row-lbl", label));
    const v = pfEl("span", "pf-row-val");
    v.appendChild(valueNode);
    r.appendChild(v);
    r.appendChild(pfEl("span", "pf-row-arrow", "›"));
    r.addEventListener("click", onClick);
    fields.appendChild(r);
    return r;
  }
  const frameVal = pfEl("span", "pf-frame-val");
  row("Bingkai foto", frameVal, function () { pfOpenPhotoSheet("bingkai"); });
  const rankVal = pfEl("span", "pf-rank-val");
  row("Pangkat", rankVal, pfOpenRankSheet);
  fields.appendChild(pfEl("p", "pf-note", "Foto profil, nama, motto, dan pangkatmu terlihat di Beranda dan Kamar."));

  page.pfRefresh = function () {
    hero.innerHTML = "";
    const circles = pfEl("div", "pf-circles");
    const ph = pfBtn("pf-photo", "", "Edit foto profil");
    ph.appendChild(v20AvatarNode("pf-avatar")); // v20.js
    ph.addEventListener("click", function () { pfOpenPhotoSheet("foto"); });
    circles.appendChild(ph);
    const r = v20Rank(playerAccount.level); // v20.js
    const em = pfBtn("pf-emblem", "", "Lihat pangkat");
    em.style.setProperty("--rk", r.rgb);
    em.appendChild(v20RankEmblem(r, "pf-emblem-img"));
    em.addEventListener("click", pfOpenRankSheet);
    circles.appendChild(em);
    hero.appendChild(circles);
    const link = pfBtn("pf-link", "Edit foto atau bingkai");
    link.addEventListener("click", function () { pfOpenPhotoSheet("foto"); });
    hero.appendChild(link);
    hero.appendChild(pfEl("div", "pf-hero-name", playerAccount.name));
    hero.appendChild(pfEl("div", "pf-hero-sub", "Level " + playerAccount.level + " · Pangkat " + r.name));

    frameVal.innerHTML = "";
    const f = V20_FRAMES[v20State.frame] || V20_FRAMES.emas; // v20.js
    const sw = pfEl("span", "pf-swatch");
    sw.style.setProperty("--sw", "conic-gradient(from 0deg, " + f.c + ")");
    frameVal.appendChild(sw);
    frameVal.appendChild(document.createTextNode(f.name));
    rankVal.innerHTML = "";
    rankVal.appendChild(v20RankEmblem(r, "pf-row-emblem"));
    rankVal.appendChild(document.createTextNode(r.name));
  };
  page.pfRefresh();
  document.body.appendChild(page);
}

function pfRefreshPage() { if (pfPage && pfPage.isConnected && pfPage.pfRefresh) pfPage.pfRefresh(); }

let pfSavedTimer = null;
function pfFlashSaved() {
  const s = pfPage && pfPage.querySelector(".pf-saved");
  if (!s) return;
  s.classList.add("show");
  clearTimeout(pfSavedTimer);
  pfSavedTimer = setTimeout(function () { s.classList.remove("show"); }, 1300);
}

function pfClosePage() {
  const a = document.activeElement;
  if (a && a.blur) a.blur(); // simpan isian yang sedang diketik
  if (pfPage) pfPage.remove();
  pfPage = null;
  updateAccountBar();
  const ks = document.getElementById("kamar-screen");
  if (ks && !ks.classList.contains("hidden")) renderKamar(ks); // v20.js
}


/* ---------- 2. Menu dari bawah ---------- */
function pfSheet(cls) {
  const wrap = pfEl("div", "v20-modal pf-sheet-wrap " + (cls || ""));
  const sheet = pfEl("div", "pf-sheet");
  const handle = pfEl("div", "pf-handle");
  sheet.appendChild(handle);
  wrap.appendChild(sheet);
  function close() {
    sheet.classList.add("closing");
    wrap.classList.add("closing");
    setTimeout(function () { wrap.remove(); }, 200);
  }
  wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
  // seret pegangan ke bawah untuk menutup
  let startY = null;
  handle.addEventListener("pointerdown", function (e) { startY = e.clientY; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener("pointermove", function (e) {
    if (startY === null) return;
    sheet.style.transform = "translateY(" + Math.max(0, e.clientY - startY) + "px)";
  });
  handle.addEventListener("pointerup", function (e) {
    if (startY === null) return;
    const d = e.clientY - startY;
    startY = null;
    if (d > 50) close(); else sheet.style.transform = "";
  });
  document.body.appendChild(wrap);
  return { wrap: wrap, sheet: sheet, close: close };
}

function pfOpenPhotoSheet(tab) {
  const sh = pfSheet("pf-photo-sheet");
  const tabs = pfEl("div", "pf-tabs");
  const tFoto = pfBtn("pf-tab", "", "Foto");
  tFoto.appendChild(v20AvatarNode("pf-tab-avatar"));
  const tFrame = pfBtn("pf-tab", "", "Bingkai");
  tFrame.appendChild(pfEl("span", "pf-tab-ring"));
  tabs.appendChild(tFoto);
  tabs.appendChild(tFrame);
  sh.sheet.appendChild(tabs);
  const content = pfEl("div", "pf-sheet-body");
  sh.sheet.appendChild(content);
  sh.sheet.appendChild(pfEl("p", "pf-sheet-note", "Foto profil dan bingkaimu terlihat di Beranda, Kamar, dan arena."));

  function item(icon, label, danger, onClick) {
    const b = pfBtn("pf-item" + (danger ? " danger" : ""));
    b.appendChild(pfEl("span", "pf-item-ic", icon));
    b.appendChild(pfEl("span", "pf-item-lbl", label));
    b.addEventListener("click", onClick);
    content.appendChild(b);
  }
  function showFoto() {
    tFoto.classList.add("active"); tFrame.classList.remove("active");
    content.innerHTML = "";
    item("🖼", "Pilih dari galeri", false, function () { sh.close(); pfOpenCrop(null); });
    item("📷", "Ambil foto", false, function () {
      pfFileInput(true, function (file) {
        sh.close();
        pfReadFile(file).then(function (p) {
          return pfRecentAdd(p.url, p.thumb).then(function () { pfOpenCrop({ url: p.url, fresh: true }); });
        }).catch(function () { v20Toast("Foto tidak bisa dibuka."); });
      }).click();
    });
    if (playerAccount.avatar) {
      item("🗑", "Hapus foto saat ini", true, function () {
        playerAccount.avatar = "";
        pfSaveSrc(null);
        pfSaveAll("Foto profil dihapus.");
        sh.close();
        pfRefreshPage();
      });
    }
  }
  function showFrames() {
    tFrame.classList.add("active"); tFoto.classList.remove("active");
    content.innerHTML = "";
    const grid = pfEl("div", "pf-frames");
    Object.keys(V20_FRAMES).forEach(function (k) {
      const b = pfBtn("pf-frame" + (k === v20State.frame ? " active" : ""));
      const sw = pfEl("span", "pf-frame-sw");
      sw.style.setProperty("--sw", "conic-gradient(from 0deg, " + V20_FRAMES[k].c + ")");
      b.appendChild(sw);
      b.appendChild(pfEl("span", "pf-frame-name", V20_FRAMES[k].name));
      b.addEventListener("click", function () {
        v20State.frame = k;
        v20ApplyFrame(); // v20.js
        pfSaveAll();
        grid.querySelectorAll(".pf-frame").forEach(function (x) { x.classList.toggle("active", x === b); });
        pfRefreshPage();
        pfFlashSaved();
      });
      grid.appendChild(b);
    });
    content.appendChild(grid);
  }
  tFoto.addEventListener("click", showFoto);
  tFrame.addEventListener("click", showFrames);
  if (tab === "bingkai") showFrames(); else showFoto();
}

function pfOpenRankSheet() {
  const sh = pfSheet("pf-rank-sheet");
  sh.sheet.appendChild(pfEl("h3", "pf-sheet-title", "Pangkat"));
  const cur = v20RankIndex(playerAccount.level); // v20.js
  const list = pfEl("div", "pf-ranks");
  V20_RANKS.forEach(function (r, i) {
    const it = pfEl("div", "pf-rank" + (i === cur ? " now" : "") + (i > cur ? " locked" : ""));
    it.style.setProperty("--rk", r.rgb);
    it.appendChild(v20RankEmblem(r, "pf-rank-img"));
    it.appendChild(pfEl("span", "pf-rank-name", r.name));
    const to = i < V20_RANKS.length - 1 ? v20RankLevel(i + 1) - 1 : null;
    it.appendChild(pfEl("span", "pf-rank-lv", "Lv " + v20RankLevel(i) + (to ? "–" + to : "+")));
    if (i === cur) it.appendChild(pfEl("span", "pf-rank-tag", "Pangkatmu"));
    list.appendChild(it);
  });
  sh.sheet.appendChild(list);
  sh.sheet.appendChild(pfEl("p", "pf-sheet-note", "Pangkat naik mengikuti level akun. Main di arena untuk menambah EXP."));
}


/* ---------- 3a. Edit foto: filter, kecerahan/kontras/saturasi/kehangatan, putar, balik ----------
   Pratinjau memakai CSS filter (cepat saat digeser). Saat disimpan, warna dihitung sendiri per piksel
   dengan rumus yang sama (jadi hasilnya sama di semua HP), lalu rona dioles dengan "soft-light". */
const PF_FX = [
  { id: "normal",     name: "Normal",      ops: [],                                                     tint: null },
  { id: "hangat",     name: "Hangat",      ops: [["saturate", 1.15], ["sepia", 0.12]],                  tint: [255, 150, 60, 0.22] },
  { id: "dingin",     name: "Dingin",      ops: [["saturate", 0.95], ["hue", -8]],                      tint: [70, 140, 255, 0.25] },
  { id: "senja",      name: "Senja",       ops: [["contrast", 1.08], ["saturate", 1.25]],               tint: [255, 90, 120, 0.25] },
  { id: "hitamputih", name: "Hitam Putih", ops: [["grayscale", 1], ["contrast", 1.12]],                 tint: null },
  { id: "sepia",      name: "Sepia",       ops: [["sepia", 0.75], ["contrast", 1.05]],                  tint: null },
  { id: "pudar",      name: "Pudar",       ops: [["contrast", 0.82], ["brightness", 1.08], ["saturate", 0.75]], tint: [255, 240, 220, 0.2] },
  { id: "dramatis",   name: "Dramatis",    ops: [["contrast", 1.35], ["saturate", 0.85], ["brightness", 0.92]], tint: null },
  { id: "arcane",     name: "Arcane",      ops: [["saturate", 1.2], ["hue", 12], ["contrast", 1.05]],   tint: [140, 90, 255, 0.3] }
];
const PF_ADJ = [["b", "Kecerahan"], ["c", "Kontras"], ["s", "Saturasi"], ["w", "Kehangatan"]];

function pfDefaultEdit() { return { fx: "normal", b: 0, c: 0, s: 0, w: 0, rot: 0, flip: false }; }
function pfCleanEdit(e) {
  const d = pfDefaultEdit();
  if (!e || typeof e !== "object") return d;
  if (PF_FX.some(function (f) { return f.id === e.fx; })) d.fx = e.fx;
  PF_ADJ.forEach(function (a) { const v = Math.round(Number(e[a[0]]) || 0); d[a[0]] = Math.max(-50, Math.min(50, v)); });
  d.rot = [0, 90, 180, 270].indexOf(Number(e.rot)) !== -1 ? Number(e.rot) : 0;
  d.flip = !!e.flip;
  return d;
}
function pfEditOps(ed) {
  const fx = PF_FX.find(function (f) { return f.id === ed.fx; }) || PF_FX[0];
  const ops = fx.ops.slice();
  if (ed.b) ops.push(["brightness", 1 + ed.b / 100]);
  if (ed.c) ops.push(["contrast", 1 + ed.c / 100]);
  if (ed.s) ops.push(["saturate", 1 + ed.s / 100]);
  return ops;
}
function pfEditTints(ed) {
  const fx = PF_FX.find(function (f) { return f.id === ed.fx; }) || PF_FX[0];
  const t = fx.tint ? [fx.tint] : [];
  if (ed.w > 0) t.push([255, 150, 60, ed.w / 100 * 0.55]);
  else if (ed.w < 0) t.push([70, 140, 255, -ed.w / 100 * 0.55]);
  return t;
}
function pfOpsCss(ops) {
  return ops.map(function (o) { return o[0] === "hue" ? "hue-rotate(" + o[1] + "deg)" : o[0] + "(" + o[1] + ")"; }).join(" ") || "none";
}
function pfTintCss(tints) {
  return tints.map(function (t) { const c = "rgba(" + t.join(",") + ")"; return "linear-gradient(" + c + "," + c + ")"; }).join(",") || "none";
}
/** Semua operasi warna digabung jadi satu matriks 3x4 (rumus filter CSS). */
function pfOpsMatrix(ops) {
  let M = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]];
  function mul(A) {
    const R = [];
    for (let i = 0; i < 3; i++) {
      R[i] = [];
      for (let j = 0; j < 4; j++) R[i][j] = A[i][0] * M[0][j] + A[i][1] * M[1][j] + A[i][2] * M[2][j] + (j === 3 ? A[i][3] : 0);
    }
    M = R;
  }
  ops.forEach(function (o) {
    const v = o[1];
    if (o[0] === "brightness") mul([[v, 0, 0, 0], [0, v, 0, 0], [0, 0, v, 0]]);
    else if (o[0] === "contrast") { const t = 0.5 - 0.5 * v; mul([[v, 0, 0, t], [0, v, 0, t], [0, 0, v, t]]); }
    else if (o[0] === "saturate") mul([[.213 + .787 * v, .715 - .715 * v, .072 - .072 * v, 0], [.213 - .213 * v, .715 + .285 * v, .072 - .072 * v, 0], [.213 - .213 * v, .715 - .715 * v, .072 + .928 * v, 0]]);
    else if (o[0] === "grayscale") { const a = 1 - v; mul([[.2126 + .7874 * a, .7152 - .7152 * a, .0722 - .0722 * a, 0], [.2126 - .2126 * a, .7152 + .2848 * a, .0722 - .0722 * a, 0], [.2126 - .2126 * a, .7152 - .7152 * a, .0722 + .9278 * a, 0]]); }
    else if (o[0] === "sepia") { const a = 1 - v; mul([[.393 + .607 * a, .769 - .769 * a, .189 - .189 * a, 0], [.349 - .349 * a, .686 + .314 * a, .168 - .168 * a, 0], [.272 - .272 * a, .534 - .534 * a, .131 + .869 * a, 0]]); }
    else if (o[0] === "hue") {
      const r = v * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
      mul([[.213 + c * .787 - sn * .213, .715 - c * .715 - sn * .715, .072 - c * .072 + sn * .928, 0],
           [.213 - c * .213 + sn * .143, .715 + c * .285 + sn * .140, .072 - c * .072 - sn * .283, 0],
           [.213 - c * .213 - sn * .787, .715 - c * .715 + sn * .715, .072 + c * .928 + sn * .072, 0]]);
    }
  });
  return M;
}
/** Terapkan edit warna ke kanvas yang sudah berisi foto. */
function pfApplyEdit(c2, size, ed) {
  const ops = pfEditOps(ed);
  if (ops.length) {
    const M = pfOpsMatrix(ops), im = c2.getImageData(0, 0, size, size), d = im.data;
    const a = M[0][0], b = M[0][1], c = M[0][2], e = M[0][3] * 255;
    const f = M[1][0], g = M[1][1], h = M[1][2], k = M[1][3] * 255;
    const l = M[2][0], m = M[2][1], n = M[2][2], o = M[2][3] * 255;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], bb = d[i + 2];
      d[i] = a * r + b * gg + c * bb + e;       // Uint8ClampedArray: otomatis dibatasi 0-255
      d[i + 1] = f * r + g * gg + h * bb + k;
      d[i + 2] = l * r + m * gg + n * bb + o;
    }
    c2.putImageData(im, 0, 0);
  }
  pfEditTints(ed).forEach(function (t) {
    c2.save();
    c2.globalCompositeOperation = "soft-light";
    c2.fillStyle = "rgba(" + t.join(",") + ")";
    c2.fillRect(0, 0, size, size);
    c2.restore();
  });
}


/* ---------- 3. Layar pangkas + edit ---------- */
function pfOpenCrop(initial) {
  const page = pfEl("div", "v20-modal pf-crop");
  const top = pfEl("header", "pf-crop-top");
  const xBtn = pfBtn("pf-crop-x", "✕", "Batal");
  const okBtn = pfBtn("pf-crop-ok", "✓", "Pakai foto ini");
  top.appendChild(xBtn);
  top.appendChild(pfEl("span", "pf-crop-title", "Foto profil"));
  top.appendChild(okBtn);
  page.appendChild(top);

  const main = pfEl("div", "pf-crop-main");
  const stage = pfEl("div", "pf-stage");
  const canvas = document.createElement("canvas");
  canvas.className = "pf-canvas";
  stage.appendChild(canvas);
  const tintEl = pfEl("div", "pf-tint"); // rona filter (pratinjau)
  stage.appendChild(tintEl);
  stage.appendChild(pfEl("div", "pf-mask"));
  const grid = pfEl("div", "pf-grid");
  for (let i = 0; i < 4; i++) grid.appendChild(pfEl("i"));
  stage.appendChild(grid);
  const empty = pfBtn("pf-empty");
  empty.appendChild(pfEl("span", "pf-empty-ic", "＋"));
  empty.appendChild(pfEl("span", "pf-empty-lbl", "Pilih foto dari galeri"));
  stage.appendChild(empty);
  main.appendChild(stage);

  const side = pfEl("aside", "pf-gallery");
  const etabs = pfEl("div", "pf-etabs");
  const panes = {
    galeri: pfEl("div", "pf-pane pf-pane-galeri"),
    filter: pfEl("div", "pf-pane pf-pane-filter hidden"),
    atur: pfEl("div", "pf-pane pf-pane-atur hidden")
  };
  [["galeri", "Galeri"], ["filter", "Filter"], ["atur", "Atur"]].forEach(function (t, i) {
    const b = pfBtn("pf-etab" + (i === 0 ? " on" : ""), t[1]);
    b.dataset.pane = t[0];
    b.addEventListener("click", function () { showPane(t[0]); });
    etabs.appendChild(b);
  });
  side.appendChild(etabs);
  const srcBtn = pfBtn("pf-src", "");
  const srcLbl = pfEl("span", "", "Terbaru");
  srcBtn.appendChild(srcLbl);
  srcBtn.appendChild(pfEl("span", "pf-src-caret", "⌄"));
  const srcMenu = pfEl("div", "pf-src-menu hidden");
  panes.galeri.appendChild(srcBtn);
  panes.galeri.appendChild(srcMenu);
  const thumbs = pfEl("div", "pf-thumbs");
  panes.galeri.appendChild(thumbs);
  side.appendChild(panes.galeri);
  side.appendChild(panes.filter);
  side.appendChild(panes.atur);
  main.appendChild(side);
  page.appendChild(main);
  document.body.appendChild(page);

  /* --- keadaan foto --- */
  const st = { img: null, src: "", zoom: 1, ox: 0, oy: 0, dirty: false };
  let ed = pfDefaultEdit(); // filter + atur + putar/balik
  const ctx = canvas.getContext("2d");
  function V() { return stage.clientWidth || 200; }
  function natural() { return { w: st.img.naturalWidth || st.img.width, h: st.img.naturalHeight || st.img.height }; }
  function dims() { // ukuran setelah diputar
    if (!st.img) return { w: 1, h: 1 };
    const n = natural();
    return ed.rot % 180 ? { w: n.h, h: n.w } : n;
  }
  function scale(Vs) { const d = dims(); return Vs / Math.min(d.w, d.h) * st.zoom; }
  function limits() {
    const Vs = V(), d = dims(), s = scale(Vs);
    return { mx: Math.max(0, (d.w * s - Vs) / 2), my: Math.max(0, (d.h * s - Vs) / 2) };
  }
  function clampNow() {
    const l = limits();
    st.ox = Math.max(-l.mx, Math.min(l.mx, st.ox));
    st.oy = Math.max(-l.my, Math.min(l.my, st.oy));
  }
  function drawTo(c2, size) {
    const Vs = V(), k = size / Vs;
    c2.save();
    c2.fillStyle = "#05070d";
    c2.fillRect(0, 0, size, size);
    c2.imageSmoothingEnabled = true;
    c2.imageSmoothingQuality = "high";
    if (st.img) {
      const n = natural(), s = scale(Vs) * k;
      c2.translate(size / 2 + st.ox * k, size / 2 + st.oy * k);
      c2.scale(s, s);
      if (ed.flip) c2.scale(-1, 1);
      if (ed.rot) c2.rotate(ed.rot * Math.PI / 180);
      c2.drawImage(st.img, -n.w / 2, -n.h / 2);
    }
    c2.restore();
  }
  function draw() {
    const dpr = Math.min(3, window.devicePixelRatio || 1), Vs = V();
    if (canvas.width !== Math.round(Vs * dpr)) { canvas.width = Math.round(Vs * dpr); canvas.height = canvas.width; }
    drawTo(ctx, canvas.width);
    stage.classList.toggle("has-img", !!st.img);
    okBtn.disabled = !st.img;
  }
  function setImage(src, fresh, crop) {
    const img = new Image();
    img.onload = function () {
      st.img = img; st.src = src; st.zoom = 1; st.ox = 0; st.oy = 0; st.dirty = !!fresh;
      ed = crop && crop.ed ? pfCleanEdit(crop.ed) : pfDefaultEdit();
      applyPreview();
      if (crop) {
        st.zoom = Math.max(1, Math.min(5, Number(crop.z) || 1));
        st.ox = (Number(crop.fx) || 0) * V();
        st.oy = (Number(crop.fy) || 0) * V();
        clampNow();
      }
      draw();
      markSelected();
      if (pane !== "galeri") showPane(pane);
    };
    img.onerror = function () { v20Toast("Foto tidak bisa dibuka."); };
    img.src = src;
  }

  /* --- geser, cubit, roda mouse, ketuk dua kali --- */
  const pts = {};
  let pinch = null, gridTimer = null, lastTap = 0, anim = null;
  function showGrid(on) {
    clearTimeout(gridTimer);
    if (on) stage.classList.add("touching");
    else gridTimer = setTimeout(function () { stage.classList.remove("touching"); }, 450);
  }
  function settle() { // kembali ke batas dengan halus (efek karet)
    const fromX = st.ox, fromY = st.oy;
    clampNow();
    const toX = st.ox, toY = st.oy;
    if (fromX === toX && fromY === toY) { draw(); return; }
    const t0 = performance.now();
    cancelAnimationFrame(anim);
    (function step(now) {
      const k = Math.min(1, (now - t0) / 160), e = 1 - Math.pow(1 - k, 3);
      st.ox = fromX + (toX - fromX) * e; st.oy = fromY + (toY - fromY) * e;
      draw();
      if (k < 1) anim = requestAnimationFrame(step);
    })(t0);
  }
  function rubber(v, lim) { // boleh lewat batas sedikit saat menyeret
    if (v > lim) return lim + (v - lim) * 0.35;
    if (v < -lim) return -lim + (v + lim) * 0.35;
    return v;
  }
  function zoomAt(newZoom, cx, cy) { // cx, cy: titik pusat cubit relatif tengah panggung
    const z = Math.max(1, Math.min(5, newZoom)), f = z / st.zoom;
    st.ox = cx - (cx - st.ox) * f;
    st.oy = cy - (cy - st.oy) * f;
    st.zoom = z;
  }
  stage.addEventListener("pointerdown", function (e) {
    if (!st.img) return;
    cancelAnimationFrame(anim);
    stage.setPointerCapture(e.pointerId);
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    const ids = Object.keys(pts);
    if (ids.length === 2) {
      const a = pts[ids[0]], b = pts[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) };
    }
    showGrid(true);
  });
  stage.addEventListener("pointermove", function (e) {
    const p = pts[e.pointerId];
    if (!p || !st.img) return;
    const ids = Object.keys(pts);
    if (ids.length >= 2 && pinch) {
      p.x = e.clientX; p.y = e.clientY;
      const a = pts[ids[0]], b = pts[ids[1]];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const r = stage.getBoundingClientRect();
      const cx = (a.x + b.x) / 2 - r.left - r.width / 2, cy = (a.y + b.y) / 2 - r.top - r.height / 2;
      zoomAt(st.zoom * d / Math.max(1, pinch.d), cx, cy);
      pinch.d = d;
      clampNow();
    } else {
      const l = limits();
      // simpan posisi "tanpa karet" lalu tampilkan versi karet
      p.rx = (p.rx === undefined ? st.ox : p.rx) + (e.clientX - p.x);
      p.ry = (p.ry === undefined ? st.oy : p.ry) + (e.clientY - p.y);
      st.ox = rubber(p.rx, l.mx); st.oy = rubber(p.ry, l.my);
      p.x = e.clientX; p.y = e.clientY;
    }
    st.dirty = true;
    draw();
  });
  function up(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId];
    if (Object.keys(pts).length < 2) pinch = null;
    Object.keys(pts).forEach(function (id) { delete pts[id].rx; delete pts[id].ry; });
    if (!Object.keys(pts).length) {
      showGrid(false);
      settle();
      const now = Date.now();
      if (now - lastTap < 280 && st.img) { // ketuk dua kali: zoom 1x <-> 2x
        zoomAt(st.zoom > 1.4 ? 1 : 2, 0, 0);
        st.dirty = true;
        settle();
        lastTap = 0;
      } else lastTap = now;
    }
  }
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", function (e) {
    if (!st.img) return;
    e.preventDefault();
    const r = stage.getBoundingClientRect();
    zoomAt(st.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
    clampNow();
    st.dirty = true;
    showGrid(true); showGrid(false);
    draw();
  }, { passive: false });
  window.addEventListener("resize", onResize);
  function onResize() { if (!page.isConnected) { window.removeEventListener("resize", onResize); return; } clampNow(); draw(); }

  /* --- galeri: Terbaru / Gambar game --- */
  let source = "recent";
  function pickFromPhone(capture) {
    pfFileInput(capture, function (file) {
      pfReadFile(file).then(function (p) {
        setImage(p.url, true);
        return pfRecentAdd(p.url, p.thumb).then(function () { if (source === "recent") renderThumbs(); });
      }).catch(function () { v20Toast("Foto tidak bisa dibuka."); });
    }).click();
  }
  empty.addEventListener("click", function () { pickFromPhone(false); });
  function tile(cls, src, label, onClick) {
    const t = pfBtn("pf-thumb " + cls, "", label);
    if (src) {
      const i = new Image();
      i.src = src; i.alt = ""; i.loading = "lazy"; i.decoding = "async";
      t.appendChild(i);
    }
    t.addEventListener("click", onClick);
    thumbs.appendChild(t);
    return t;
  }
  function markSelected() {
    thumbs.querySelectorAll(".pf-thumb").forEach(function (t) { t.classList.toggle("selected", !!t.dataset.src && t.dataset.src === st.src); });
  }
  function renderThumbs() {
    thumbs.innerHTML = "";
    if (source === "game") {
      PF_GAME_IMAGES.forEach(function (src) {
        const t = tile("game", src, "Gambar game", function () { setImage(src, true); });
        t.dataset.src = src;
      });
      markSelected();
      return;
    }
    const add = tile("action", "", "Buka galeri HP", function () { pickFromPhone(false); });
    add.appendChild(pfEl("span", "pf-thumb-ic", "＋"));
    add.appendChild(pfEl("span", "pf-thumb-lbl", "Galeri HP"));
    const cam = tile("action", "", "Ambil foto", function () { pickFromPhone(true); });
    cam.appendChild(pfEl("span", "pf-thumb-ic", "📷"));
    cam.appendChild(pfEl("span", "pf-thumb-lbl", "Kamera"));
    pfRecentList().then(function (rows) {
      if (source !== "recent" || !page.isConnected) return;
      rows.forEach(function (r) {
        const t = tile("photo", r.thumb || r.url, "Foto terbaru", function () { setImage(r.url, true); });
        t.dataset.src = r.url;
      });
      if (!rows.length) thumbs.appendChild(pfEl("p", "pf-thumbs-empty", "Foto yang kamu pilih dari galeri HP akan muncul di sini."));
      markSelected();
    });
  }
  srcBtn.addEventListener("click", function () {
    srcMenu.innerHTML = "";
    [["recent", "Terbaru"], ["game", "Gambar game"]].forEach(function (o) {
      const b = pfBtn("pf-src-opt" + (o[0] === source ? " active" : ""), o[1]);
      b.addEventListener("click", function () {
        source = o[0]; srcLbl.textContent = o[1];
        srcMenu.classList.add("hidden");
        renderThumbs();
      });
      srcMenu.appendChild(b);
    });
    srcMenu.classList.toggle("hidden");
  });
  renderThumbs();

  /* --- tab Galeri / Filter / Atur --- */
  let pane = "galeri";
  function showPane(name) {
    pane = name;
    Object.keys(panes).forEach(function (k) { panes[k].classList.toggle("hidden", k !== name); });
    etabs.querySelectorAll(".pf-etab").forEach(function (b) { b.classList.toggle("on", b.dataset.pane === name); });
    srcMenu.classList.add("hidden");
    if (name === "filter") renderFx();
    if (name === "atur") renderAtur();
  }
  function applyPreview() {
    canvas.style.filter = pfOpsCss(pfEditOps(ed));
    tintEl.style.background = pfTintCss(pfEditTints(ed));
  }
  function needPhoto(box) {
    box.appendChild(pfEl("p", "pf-thumbs-empty", "Pilih foto dulu di tab Galeri."));
  }
  function renderFx() {
    const box = panes.filter;
    box.innerHTML = "";
    if (!st.img) { needPhoto(box); return; }
    const snapC = document.createElement("canvas");
    snapC.width = snapC.height = 120;
    drawTo(snapC.getContext("2d"), 120);
    const snap = snapC.toDataURL("image/jpeg", 0.82);
    const grid = pfEl("div", "pf-fx-grid");
    PF_FX.forEach(function (f) {
      const b = pfBtn("pf-fx" + (ed.fx === f.id ? " on" : ""), "", f.name);
      const pv = pfEl("span", "pf-fx-pv");
      const im = pfEl("span", "pf-fx-img");
      im.style.backgroundImage = "url(" + snap + ")";
      im.style.filter = pfOpsCss(f.ops);
      pv.appendChild(im);
      if (f.tint) { const t = pfEl("span", "pf-fx-tint"); t.style.background = "rgba(" + f.tint.join(",") + ")"; pv.appendChild(t); }
      b.appendChild(pv);
      b.appendChild(pfEl("span", "pf-fx-name", f.name));
      b.addEventListener("click", function () {
        ed.fx = f.id; st.dirty = true; applyPreview();
        grid.querySelectorAll(".pf-fx").forEach(function (x) { x.classList.toggle("on", x === b); });
      });
      grid.appendChild(b);
    });
    box.appendChild(grid);
  }
  function fmt(v) { return (v > 0 ? "+" : "") + v; }
  function renderAtur() {
    const box = panes.atur;
    box.innerHTML = "";
    if (!st.img) { needPhoto(box); return; }
    PF_ADJ.forEach(function (a) {
      const row = pfEl("div", "pf-adj");
      const head = pfEl("div", "pf-adj-head");
      head.appendChild(pfEl("span", "pf-adj-name", a[1]));
      const val = pfEl("span", "pf-adj-val", fmt(ed[a[0]]));
      head.appendChild(val);
      row.appendChild(head);
      const r = document.createElement("input");
      r.type = "range"; r.min = "-50"; r.max = "50"; r.step = "1"; r.value = String(ed[a[0]]);
      r.className = "pf-range" + (a[0] === "w" ? " warm" : "");
      r.setAttribute("aria-label", a[1]);
      function paint() { r.style.setProperty("--p", ((Number(r.value) + 50) / 100 * 100) + "%"); }
      r.addEventListener("input", function () {
        ed[a[0]] = Number(r.value); val.textContent = fmt(ed[a[0]]); paint();
        st.dirty = true; applyPreview();
      });
      r.addEventListener("dblclick", function () { r.value = "0"; r.dispatchEvent(new Event("input")); });
      paint();
      row.appendChild(r);
      box.appendChild(row);
    });
    const tools = pfEl("div", "pf-tools");
    const rot = pfBtn("pf-tool", "⟳ Putar 90°");
    rot.addEventListener("click", function () {
      ed.rot = (ed.rot + 90) % 360;
      const ox = st.ox; st.ox = -st.oy; st.oy = ox; // posisi ikut berputar
      st.dirty = true; clampNow(); draw();
    });
    const flip = pfBtn("pf-tool", "⇋ Balik");
    flip.addEventListener("click", function () { ed.flip = !ed.flip; st.ox = -st.ox; st.dirty = true; draw(); });
    const reset = pfBtn("pf-tool ghost", "↺ Atur ulang");
    reset.addEventListener("click", function () { ed = pfDefaultEdit(); st.dirty = true; clampNow(); applyPreview(); draw(); renderAtur(); });
    tools.appendChild(rot); tools.appendChild(flip); tools.appendChild(reset);
    box.appendChild(tools);
  }

  /* --- foto awal --- */
  if (initial && initial.url) {
    setImage(initial.url, !!initial.fresh);
  } else {
    const saved = playerAccount.avatar ? pfLoadSrc() : null;
    if (saved) setImage(saved.src, false, saved);
    else if (playerAccount.avatar) setImage(playerAccount.avatar, false);
    else pfRecentList().then(function (rows) { if (rows.length && !st.img && page.isConnected) setImage(rows[0].url, true); });
  }
  draw();
  requestAnimationFrame(draw); // ukuran panggung baru pasti setelah tampil

  /* --- tutup / simpan --- */
  function close() { window.removeEventListener("resize", onResize); page.remove(); }
  xBtn.addEventListener("click", close);
  okBtn.addEventListener("click", function () {
    if (!st.img) return;
    if (!st.dirty && playerAccount.avatar) { close(); return; } // tidak ada yang berubah
    clampNow();
    let url = "";
    [PF_OUT, 384, 256].some(function (size) {
      const out = document.createElement("canvas");
      out.width = size; out.height = size;
      const octx = out.getContext("2d");
      drawTo(octx, size);
      pfApplyEdit(octx, size, ed);
      return [0.9, 0.84, 0.78, 0.7].some(function (q) {
        try { url = out.toDataURL("image/jpeg", q); } catch (err) { url = ""; return true; }
        return url.length <= PF_AVATAR_MAX;
      }) && url.length <= PF_AVATAR_MAX;
    });
    if (!url || url.length > PF_AVATAR_MAX) { v20Toast("Foto ini tidak bisa dipakai."); return; }
    playerAccount.avatar = url;
    pfSaveAll("Foto profil diperbarui.");
    const keepSrc = st.src && st.src !== url && (st.src.indexOf("data:image/") === 0 || st.src.indexOf("assets/") === 0) && st.src.length < 900000;
    pfSaveSrc(keepSrc ? { src: st.src, z: st.zoom, fx: st.ox / V(), fy: st.oy / V(), sig: pfAvatarSig(url), ed: ed } : null);
    close();
    pfRefreshPage();
    const ks = document.getElementById("kamar-screen");
    if (!pfPage && ks && !ks.classList.contains("hidden")) renderKamar(ks);
  });
}

// Hapus semua data = foto terbaru ikut dihapus.
resetAllData = (function (orig) { // storage.js (+ v20.js)
  return function () {
    pfRecentClear();
    return orig.apply(this, arguments);
  };
})(resetAllData);
