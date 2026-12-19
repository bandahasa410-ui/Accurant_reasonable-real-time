/* ============================================
   ACCURANT - MUSEUM.JS  (v15: Museum Artefak)
   Tiga tahap:
     1. GEDUNG  : latar gedung museum + tombol kecil "Masuk" di tengah.
     2. RUANG   : latar ruangan (buram), tulisan "Artefact :" dan 3 tombol kasta:
                  Cataclysm (bisa masuk), Nightmare & Extinction (terkunci).
     3. GALERI  : artefak satu kasta dipajang; ketuk satu untuk melihat detailnya.
   Data diambil dari Katalog Artefak Spell. Museum hanya MEMAMERKAN
   (belum bisa dibeli / dipakai di arena).
   Gambar: assets/museum/ (nama berkas = id artefak).
   ============================================ */

const MUSEUM_IMG = "assets/museum/";

const ARTIFACT_TIERS = [
  { id: "cataclysm",  name: "Cataclysm",  theme: "Bencana besar skala kota", color: "#f0a64a", open: true },
  { id: "nightmare",  name: "Nightmare",  theme: "Mimpi buruk dan teror",    color: "#b46cff", open: false },
  { id: "extinction", name: "Extinction", theme: "Kepunahan total",           color: "#ff4d5e", open: false }
];

// Data artefak (format sama dengan item game: id, name, tierGroup, category, price, target, effect, description).
// Kasta Cataclysm dicatat persis dari pemilik game (1 Des 2026).
const MUSEUM_ARTIFACTS = [
  // ==========================================================
  // 1. KASTA CATACLYSM (10 Artefak - Bencana Besar Skala Kota)
  // ==========================================================
  { id: "art_sektor09", name: "Kapsul Sektor-09", tierGroup: "cataclysm", category: "spell", price: 5500,
    target: "all_enemies", effect: { type: "city_strike", damage: 1000, breakShield: true, stunChance: 1.0, stunTurns: 1 },
    description: "[Cataclysm] Menjatuhkan kota utuh: Hancurkan semua jenis Shield, 1.000 damage ke semua musuh, dan pasti Stun (1t)." },

  { id: "art_lonceng", name: "Lonceng Katedral Abu", tierGroup: "cataclysm", category: "spell", price: 4200,
    target: "all_enemies", effect: { type: "city_strike", damage: 850, manaDrain: 9999 },
    description: "[Cataclysm] Gelombang suara pemusnah: 850 damage ke semua musuh dan menguras HABIS seluruh Mana mereka menjadi 0." },

  { id: "art_surya", name: "Inti Surya Padam", tierGroup: "cataclysm", category: "spell", price: 5000,
    target: "all_enemies", effect: { type: "city_strike", damage: 950, stripBuff: true, dot: { stat: "burn", amount: 200, turns: 3 } },
    description: "[Cataclysm] Ledakan matahari di tengah kota: 950 damage, hapus semua Buff, dan Bakar 200 damage/giliran (3t)." },

  { id: "art_paku", name: "Paku Fondasi Bumi", tierGroup: "cataclysm", category: "spell", price: 4800,
    target: "all_enemies", effect: { type: "execute_attack", damage: 800, thresholdPercent: 0.60 },
    description: "[Cataclysm] Membelah kerak bumi: 800 damage ke semua musuh. Musuh dengan sisa HP di bawah 60% langsung tewas seketika." },

  { id: "art_atlantis", name: "Botol Badai Atlantis", tierGroup: "cataclysm", category: "spell", price: 4000,
    target: "all_enemies", effect: { type: "city_strike", damage: 750, slow: { percent: 2.0, turns: 4 }, debuff: { stat: "attack", percent: 0.7, turns: 3 } },
    description: "[Cataclysm] Tsunami penenggelam kota: 750 damage, Slow 200% (kehilangan giliran terus-menerus, 4t), dan ATK -70%." },

  { id: "art_kompas", name: "Kompas Gravitasi Nol", tierGroup: "cataclysm", category: "spell", price: 6500,
    target: "all_enemies", effect: { type: "city_strike", maxHpPercent: 0.75 },
    description: "[Cataclysm] Membalikkan gravitasi daratan: Langsung menghancurkan 75% dari Max HP masing-masing musuh." },

  { id: "art_babel", name: "Baterai Menara Babel", tierGroup: "cataclysm", category: "spell", price: 4500,
    target: "all_enemies", effect: { type: "city_strike", damage: 900, stunChance: 0.85, stunTurns: 2 },
    description: "[Cataclysm] Badai petir pemusnah distrik: 900 damage ke seluruh musuh dan 85% peluang Stun selama 2 giliran." },

  { id: "art_pompeii", name: "Jam Pasir Pompeii", tierGroup: "cataclysm", category: "spell", price: 4300,
    target: "all_enemies", effect: { type: "city_strike", damage: 700, dot: { stat: "poison", amount: 180, turns: 3 }, debuff: { stat: "defense", percent: 0.8, turns: 3 } },
    description: "[Cataclysm] Letusan abu vulkanik: 700 damage, Racun mematikan 180 dmg/giliran (3t), dan DEF musuh hancur -80%." },

  { id: "art_cermin", name: "Cermin Distrik Bayangan", tierGroup: "cataclysm", category: "spell", price: 7000,
    target: "single_enemy", effect: { type: "city_strike", damage: 2500, breakShield: true },
    description: "[Cataclysm] Menjepit 1 target di antara tabrakan dua dimensi kota: Hancurkan Shield dan berikan 2.500 damage mutlak." },

  { id: "art_mahkota", name: "Mahkota Raja Terakhir", tierGroup: "cataclysm", category: "spell", price: 8000,
    target: "all_enemies", effect: { type: "city_strike", damage: 1200, absoluteTeamShield: 2 },
    description: "[Cataclysm] Panggilan legiun abadi: 1.200 damage ke semua musuh + seluruh timmu KEBAL TOTAL dari semua serangan (2 giliran)." },

  // ==========================================================
  // 2. KASTA NIGHTMARE (terkunci, dari Katalog Artefak Spell)
  // ==========================================================
  { id: "nm_paku", name: "Paku Kebenaran Gila", tierGroup: "nightmare", category: "spell", price: 16000,
    target: "single_enemy", effect: { type: "city_strike", damage: 3500, breakShield: true, stunChance: 1.0, stunTurns: 3 },
    description: "[Nightmare] Hancurkan Shield, 3.500 damage mutlak, dan pasti Stun (3t)." },
  { id: "nm_topeng", name: "Topeng Raja Tanpa Wajah", tierGroup: "nightmare", category: "spell", price: 15000,
    target: "all_enemies", effect: { type: "execute_attack", damage: 1600, thresholdPercent: 0.75 },
    description: "[Nightmare] 1.600 damage ke semua musuh. Musuh dengan sisa HP di bawah 75% langsung tewas." },
  { id: "nm_jantung", name: "Jantung Parasit Abyss", tierGroup: "nightmare", category: "spell", price: 14000,
    target: "all_enemies", effect: { type: "city_strike", damage: 1500, dot: { stat: "poison", amount: 350, turns: 3 }, healTeamPercent: 1.0 },
    description: "[Nightmare] 1.500 damage, Racun 350/giliran (3t), dan pulihkan 100% HP tim." },
  { id: "nm_kotakmusik", name: "Kotak Musik Insomnia", tierGroup: "nightmare", category: "spell", price: 12000,
    target: "all_enemies", effect: { type: "city_strike", damage: 1200, manaDrain: 9999, stripBuff: true, debuff: { stat: "attack", percent: 0.9, turns: 4 } },
    description: "[Nightmare] 1.200 damage, kuras Mana jadi 0, hapus Buff, dan ATK -90% (4t)." },
  { id: "nm_lentera", name: "Lentera Kabut Phobia", tierGroup: "nightmare", category: "spell", price: 10500,
    target: "all_enemies", effect: { type: "city_strike", damage: 1400, breakShield: true, stunChance: 1.0, stunTurns: 2, slow: { percent: 2.0, turns: 4 } },
    description: "[Nightmare] 1.400 damage, hancurkan semua Shield, pasti Stun (2t), dan Slow 200% (4t)." },

  // ==========================================================
  // 3. KASTA EXTINCTION (terkunci, dari Katalog Artefak Spell)
  // ==========================================================
  { id: "ex_omega", name: "Inti Singularitas Nol", tierGroup: "extinction", category: "spell", price: 50000,
    target: "all_enemies", effect: { type: "city_strike", damage: 99999, breakShield: true, absoluteTeamShield: 5 },
    description: "[Extinction] 99.999 damage, hancurkan Shield, dan tim mendapat Shield Mutlak (5t)." },
  { id: "ex_gulungan", name: "Gulungan Dekrit Akhir Zaman", tierGroup: "extinction", category: "spell", price: 35000,
    target: "all_enemies", effect: { type: "city_strike", damage: 3000, breakShield: true, reviveAllTeam: true },
    description: "[Extinction] 3.000 damage, hancurkan Shield, dan bangkitkan semua teman yang gugur dengan HP & Mana 100%." },
  { id: "ex_telur", name: "Telur Bintang Kiamat", tierGroup: "extinction", category: "spell", price: 25000,
    target: "all_enemies", effect: { type: "city_strike", damage: 5000, breakShield: true },
    description: "[Extinction] 5.000 damage dan hancurkan semua Shield." }
];

const MUSEUM_LOCK_NOTE = "Kasta mu terlalu rendah, belum bisa membeli nya";

function muNum(n) { return Number(n).toLocaleString("id-ID"); }

/** Baris "Daya" pada label: damage biasa atau persentase Max HP. */
function muPowerText(a) {
  const e = a.effect || {};
  if (e.maxHpPercent) return Math.round(e.maxHpPercent * 100) + "% Max HP";
  return e.damage ? muNum(e.damage) + " damage" : "-";
}

/** Daftar efek tambahan yang mudah dibaca, diambil dari data efek. */
function muEffectList(a) {
  const e = a.effect || {};
  const out = [];
  if (e.breakShield) out.push("Hancurkan Shield");
  if (e.type === "execute_attack" && e.thresholdPercent) out.push("Eksekusi HP < " + Math.round(e.thresholdPercent * 100) + "%");
  if (e.stunChance) out.push((e.stunChance >= 1 ? "Stun pasti" : Math.round(e.stunChance * 100) + "% Stun") + " (" + e.stunTurns + "g)");
  if (e.manaDrain) out.push("Kuras Mana jadi 0");
  if (e.stripBuff) out.push("Hapus semua Buff");
  if (e.dot) out.push((e.dot.stat === "burn" ? "Bakar " : "Racun ") + e.dot.amount + "/giliran (" + e.dot.turns + "g)");
  if (e.slow) out.push("Slow " + Math.round(e.slow.percent * 100) + "% (" + e.slow.turns + "g)");
  if (e.debuff) out.push((e.debuff.stat === "attack" ? "ATK" : e.debuff.stat === "defense" ? "DEF" : e.debuff.stat) + " -" + Math.round(e.debuff.percent * 100) + "% (" + e.debuff.turns + "g)");
  if (e.absoluteTeamShield) out.push("Tim kebal total (" + e.absoluteTeamShield + "g)");
  if (e.healTeamPercent) out.push("Pulihkan " + Math.round(e.healTeamPercent * 100) + "% HP tim");
  if (e.reviveAllTeam) out.push("Bangkitkan semua teman");
  return out;
}

/** Deskripsi tanpa awalan "[Kasta]". */
function muDescText(a) { return String(a.description || "").replace(/^\[[^\]]+\]\s*/, ""); }

/** Nomor inventaris museum, mis. "CAT-04". */
function muAccession(a, index) {
  const code = { cataclysm: "CAT", nightmare: "NGT", extinction: "EXT" }[a.tierGroup] || "ART";
  return code + "-" + String(index + 1).padStart(2, "0");
}

const museumState = { stage: "gate", tier: null, selected: null };

function muEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

function muRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255);
}

function muPrice(n) {
  return n.toLocaleString("id-ID");
}

function muBackBtn(label, onClick) {
  const b = muEl("button", "back-btn mu-back", label);
  b.addEventListener("click", onClick);
  return b;
}

/** Dipanggil main.js setiap kali menu Museum dibuka: selalu mulai dari depan gedung. */
function openMuseum() {
  museumState.stage = "gate";
  museumState.tier = null;
  museumState.selected = null;
  renderMuseum();
}

function museumGo(stage, tier) {
  museumState.stage = stage;
  if (tier !== undefined) museumState.tier = tier;
  museumState.selected = null;
  renderMuseum();
}

function renderMuseum() {
  const root = document.getElementById("museum-root");
  if (!root) return;
  root.innerHTML = "";
  root.className = "mu-root mu-stage-" + museumState.stage;
  if (museumState.stage === "gate") renderMuseumGate(root);
  else if (museumState.stage === "hall") renderMuseumHall(root);
  else renderMuseumGallery(root);
}

/* ---------- 1. GEDUNG ---------- */
function renderMuseumGate(root) {
  root.appendChild(muEl("div", "mu-bg mu-bg-gate"));
  root.appendChild(muEl("div", "mu-vignette"));
  root.appendChild(muBackBtn("← Beranda", goToHomeScreen)); // main.js

  const center = muEl("div", "mu-gate-center");
  center.appendChild(muEl("div", "mu-gate-kicker", "Museum"));
  center.appendChild(muEl("div", "mu-gate-title", "Balai Artefak"));
  const enter = muEl("button", "mu-enter");
  enter.appendChild(muEl("span", "mu-enter-label", "Masuk"));
  enter.addEventListener("click", function () {
    root.classList.add("mu-leaving");
    setTimeout(function () { museumGo("hall"); }, 380);
  });
  center.appendChild(enter);
  root.appendChild(center);
}

/* ---------- 2. RUANG: pilih kasta ---------- */
function renderMuseumHall(root) {
  root.appendChild(muEl("div", "mu-bg mu-bg-hall mu-blur"));
  root.appendChild(muEl("div", "mu-vignette"));
  root.appendChild(muBackBtn("← Keluar", function () { museumGo("gate"); }));

  const panel = muEl("div", "mu-hall-panel");
  panel.appendChild(muEl("div", "mu-hall-title", "Artefact :"));
  const list = muEl("div", "mu-tier-list");
  ARTIFACT_TIERS.forEach(function (t, i) {
    const b = muEl("button", "mu-tier" + (t.open ? "" : " locked"));
    b.style.setProperty("--tc", t.color);
    b.style.setProperty("--tc-rgb", muRgb(t.color));
    b.style.setProperty("--i", String(i));
    const name = muEl("span", "mu-tier-name", t.name);
    b.appendChild(name);
    if (t.open) {
      b.appendChild(muEl("span", "mu-tier-sub", t.theme + " · " + MUSEUM_ARTIFACTS.filter(function (a) { return a.tierGroup === t.id; }).length + " artefak"));
      b.addEventListener("click", function () { museumGo("gallery", t.id); });
    } else {
      b.disabled = true;
      b.setAttribute("aria-disabled", "true");
      b.appendChild(muEl("span", "mu-tier-sub", "🔒 Kamu belum bisa masuk"));
    }
    list.appendChild(b);
  });
  panel.appendChild(list);
  root.appendChild(panel);
}

/* ---------- 3. GALERI ---------- */
function renderMuseumGallery(root) {
  const tier = ARTIFACT_TIERS.find(function (t) { return t.id === museumState.tier; }) || ARTIFACT_TIERS[0];
  const items = MUSEUM_ARTIFACTS.filter(function (a) { return a.tierGroup === tier.id; });
  let sel = items.find(function (a) { return a.id === museumState.selected; }) || items[0];
  museumState.selected = sel ? sel.id : null;

  root.style.setProperty("--tc", tier.color);
  root.style.setProperty("--tc-rgb", muRgb(tier.color));
  root.appendChild(muEl("div", "mu-bg mu-bg-hall mu-blur mu-dim"));
  root.appendChild(muEl("div", "mu-vignette"));

  const top = muEl("div", "mu-gal-top");
  top.appendChild(muBackBtn("← Ruang", function () { museumGo("hall"); }));
  const title = muEl("div", "mu-gal-title");
  title.appendChild(muEl("span", "mu-gal-tier", tier.name));
  title.appendChild(muEl("span", "mu-gal-theme", tier.theme));
  top.appendChild(title);
  top.appendChild(muEl("span", "mu-gal-count", items.length + " artefak"));
  root.appendChild(top);

  const body = muEl("div", "mu-gal-body");

  /* Panggung: artefak terpilih */
  const stage = muEl("div", "mu-showcase");
  if (sel) {
    const frame = muEl("div", "mu-show-frame");
    const img = muEl("img", "mu-show-img");
    img.src = MUSEUM_IMG + sel.id + ".jpg";
    img.alt = sel.name;
    img.draggable = false;
    frame.appendChild(img);
    stage.appendChild(frame);

    // Label koleksi ala museum sungguhan
    const idx = items.indexOf(sel);
    const info = muEl("div", "mu-label");
    info.appendChild(muEl("div", "mu-label-acc", "No. Inv. " + muAccession(sel, idx)));
    info.appendChild(muEl("div", "mu-label-name", sel.name));
    info.appendChild(muEl("div", "mu-label-meta", "Artefak " + (sel.category === "spell" ? "Mantra" : sel.category) + " · Kasta " + tier.name));
    info.appendChild(muEl("div", "mu-label-rule"));
    const dl = muEl("dl", "mu-label-facts");
    [
      ["Sasaran", sel.target === "single_enemy" ? "1 musuh" : "Semua musuh"],
      ["Daya", muPowerText(sel)],
      ["Efek", muEffectList(sel).join(" · ") || "-"],
      ["Nilai", muNum(sel.price) + " koin"]
    ].forEach(function (row) {
      dl.appendChild(muEl("dt", null, row[0]));
      dl.appendChild(muEl("dd", null, row[1]));
    });
    info.appendChild(dl);
    info.appendChild(muEl("div", "mu-label-rule"));
    info.appendChild(muEl("p", "mu-label-desc", muDescText(sel)));
    info.appendChild(muEl("div", "mu-label-lock", "🔒 " + MUSEUM_LOCK_NOTE));
    stage.appendChild(info);
  }
  body.appendChild(stage);

  /* Rak: semua artefak kasta ini */
  const shelf = muEl("div", "mu-shelf");
  items.forEach(function (a, i) {
    const card = muEl("button", "mu-item" + (sel && a.id === sel.id ? " selected" : ""));
    card.style.setProperty("--i", String(i));
    const pic = muEl("div", "mu-item-pic");
    const img = muEl("img");
    img.src = MUSEUM_IMG + a.id + ".jpg";
    img.alt = "";
    img.loading = "lazy";
    img.draggable = false;
    pic.appendChild(img);
    card.appendChild(pic);
    card.appendChild(muEl("span", "mu-item-name", a.name));
    card.addEventListener("click", function () {
      if (museumState.selected === a.id) return;
      museumState.selected = a.id;
      const y = shelf.scrollTop, x = shelf.scrollLeft;
      renderMuseum();
      const s2 = document.querySelector(".mu-shelf");
      if (s2) { s2.scrollTop = y; s2.scrollLeft = x; }
    });
    shelf.appendChild(card);
  });
  body.appendChild(shelf);
  root.appendChild(body);
}

/* Muat lebih dulu gambar latar supaya tidak berkedip saat pindah tahap. */
(function preloadMuseum() {
  ["museum-gedung.jpg", "museum-ruang.jpg"].forEach(function (f) { const i = new Image(); i.src = MUSEUM_IMG + f; });
})();
