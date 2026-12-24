/* ============================================
   ACCURANT - BACA.JS
   Layar "Baca": panduan konsep arena real-time (dasar murid, kontrol,
   status, shield, mode, skill pamungkas, ramuan, artefak).
   Tombolnya ada di kanan bawah layar Pilih Arena. Gaya di css/baca.css.

   Angka yang bisa berubah (murid, skill, ramuan, artefak) dibaca langsung
   dari data game, jadi panduan ini ikut berubah kalau angkanya diubah.
   Teks lain cukup diubah di BACA_SECTIONS di bawah.
   ============================================ */

function bacaNum(n) { return String(n).replace(".", ","); }

/** 30 murid Akademi (data real-time: arena3d/murid.js). */
function bacaMurid() { return window.ACCURANT_MURID || []; }

/** Daftar ramuan Tahap I dari data ramuan (shopHub.js / potions.js). */
function bacaPotionItems(side) {
  try {
    return readyPotionsFor("drink", 1).filter(function (p) {
      const kind = POTION_KINDS[p.kind] || {};
      return side === "enemy" ? kind.side === "enemy" : kind.side !== "enemy";
    }).map(function (p) {
      const kind = POTION_KINDS[p.kind] || {};
      const skipNote = ["strength", "fireres", "weak"].indexOf(p.kind) !== -1; // catatannya sama dengan keterangan
      return { t: kind.name || p.name, d: p.description + (kind.note && !skipNote ? " " + kind.note : "") };
    });
  } catch (e) {
    return [];
  }
}

/** Daftar artefak dari Toko Artefak (items.js + v17.js). */
function bacaArtifactItems() {
  return ITEM_DATABASE.filter(function (i) { return i.category === "spell"; }).map(function (i) {
    const desc = typeof v17ArtifactDesc === "function" ? v17ArtifactDesc(i) : i.description;
    const target = typeof V17_TARGET_LABEL !== "undefined" ? V17_TARGET_LABEL[i.target] : "";
    return { t: i.name.replace(/^Artefak\s+/, ""), d: desc + (target ? " (" + target + ")" : "") };
  });
}

const BACA_SECTIONS = [
  {
    id: "dasar", icon: "🧍", title: "Dasar Murid",
    intro: "Semua pertarungan berjalan real-time di arena. Tidak ada giliran: semua bergerak dan menyerang bersamaan.",
    items: function () { return [
      { t: "HP", d: "Nyawa murid. Kalau habis, murid kalah." },
      { t: "Mana (MP)", d: "Bahan bakar skill dan lari. Tampil sebagai bar biru di bawah bar HP." },
      { t: "Regen", d: "MP pulih sendiri setiap detik (mis. regen 7 = +7 MP per detik, diisi sedikit-sedikit tiap 0,2 detik)." },
      { t: "Serangan dasar", d: "Tembakan sihir polos dari tongkat (tanpa elemen), 11-16 damage, jangkauan 5 meter. Tidak memakai MP. Tahan tombol serang untuk menembak terus." },
      { t: "4 skill", d: "Setiap murid punya 4 skill. Tiap skill memakai MP dan punya cooldown (detik). Skill 4 = pamungkas: paling kuat, paling boros MP, cooldown paling lama." },
      { t: "Peran", d: "Tahan, Penyerang, Cepat, Pengendali, Pengganggu, Penyembuh, Pendukung, Seimbang. Peran menunjukkan gaya bertarung, bukan kedudukan." },
      { t: "Murid Akademi", d: "Ada " + bacaMurid().length + " murid Akademi Sihir, semuanya bisa dipakai. Tidak ada guru dan tidak ada kedudukan." }
    ]; }
  },
  {
    id: "kontrol", icon: "🎮", title: "Kontrol",
    intro: "HP dipegang menyamping. Kiri untuk bergerak, kanan untuk kamera dan serangan.",
    items: function () { return [
      { t: "Bergerak", d: "Geser jempol di setengah layar kiri (joystick)." },
      { t: "Kamera", d: "Geser di setengah layar kanan untuk memutar kamera." },
      { t: "Serang", d: "Ketuk SERANG = tembakan ke lawan terdekat. Tahan lalu geser = pilih arah sendiri. Jangkauannya 5 meter, jadi dekati dulu lawanmu." },
      { t: "Skill", d: "Ketuk tombol skill = langsung dipakai ke lawan terdekat. Tahan lalu geser = bidik sendiri (muncul penanda di tanah), lepas untuk memakai." },
      { t: "Batalkan", d: "Berubah pikiran saat membidik? Geser jari ke tombol merah BATAL lalu lepas. MP dan cooldown tidak terpakai." },
      { t: "Kamera", d: "Kamera ikut berputar ke belakang muridmu. Geser sisi kanan layar kalau mau melihat ke arah lain." },
      { t: "Lompat", d: "Tombol LOMPAT. Gratis, bisa dipakai sambil lari." },
      { t: "Lari", d: "Tombol LARI (nyala/mati). Lebih cepat dari jalan biasa, memakan 1 MP setiap 2 meter. Kalau MP habis, kembali jalan biasa." },
      { t: "Di komputer", d: "WASD bergerak · Spasi serang · 1-4 atau Q E R F skill · J lompat · Shift tahan untuk lari · Esc keluar." },
      { t: "Keluar", d: "Lewat pintu Ruang Pelatihan di arena, atau tombol ← Keluar. Progres pertarungan hilang kalau keluar sebelum selesai." }
    ]; }
  },
  {
    id: "status", icon: "💫", title: "Efek Status",
    intro: "Efek dari skill. Muncul sebagai tulisan melayang di atas yang terkena dan hilang sendiri setelah waktunya habis.",
    items: function () { return [
      { t: "🐌 Slow", d: "Gerak melambat sekian persen selama beberapa detik." },
      { t: "🌿 Tertahan", d: "Tidak bisa bergerak, tapi masih bisa menyerang dan memakai skill." },
      { t: "💫 Stun poin", d: "Dihitung dari MP target: makin kecil MP target, makin besar persennya. Kalau mencapai 100%, target stun (tidak bisa bergerak dan menyerang).", ex: "Contoh: 34 stun poin ke target dengan 300 MP = Stun 11%." },
      { t: "❄️ Beku / Kurung", d: "Tidak bisa bergerak dan menyerang selama efeknya berlaku." },
      { t: "🕶 Blind", d: "Pandangan gelap dan serangan mudah meleset." },
      { t: "🔇 Segel / Silence", d: "Skill tidak bisa dipakai (semua, atau skill tertentu saja) selama beberapa detik." },
      { t: "💤 Tidur", d: "Tidak bisa apa-apa sampai waktunya habis atau terkena serangan." },
      { t: "☠️ Racun / 🔥 Bakar", d: "Mengurangi HP sedikit demi sedikit setiap detik." },
      { t: "Anti-heal / Regen turun", d: "Penyembuhan atau pemulihan MP target berkurang." },
      { t: "Dorong / Tarik", d: "Target terlempar menjauh atau tertarik mendekat." }
    ]; }
  },
  {
    id: "shield", icon: "🛡", title: "Shield",
    intro: "Lapisan pelindung yang menahan damage sebelum HP berkurang.",
    items: function () { return [
      { t: "Shield angka", d: "Menahan damage sampai angkanya habis atau waktunya habis, mana yang lebih dulu." },
      { t: "Blok serangan", d: "Beberapa shield menahan sejumlah serangan (bukan angka damage)." },
      { t: "Pantulan", d: "Skill tertentu memantulkan damage ke penyerang (mis. Lukisan Pembalik Damage milik Leon, Cermin Kutukan milik Julian)." }
    ]; }
  },
  {
    id: "mode", icon: "🏆", title: "Mode",
    intro: "Tempat bertarung di Accurant Stage.",
    items: function () { return [
      { t: "Roulette", d: "Pilih muridmu, lawanmu (1 murid) dipilih sistem secara acak. Duel 1 lawan 1 di Benteng Arena." },
      { t: "Roster", d: "Pilih muridmu dan murid lawanmu sendiri. Duel 1 lawan 1 di Benteng Arena." },
      { t: "Lawan bot", d: "Lawan dikendalikan komputer: mendekat, menjaga jarak, menghindar, dan memakai keempat skill-nya." },
      { t: "Berlatih", d: "Arena Pelatihan dengan boneka latihan (HP 480). Boneka yang kalah pulih lagi setelah beberapa detik." },
      { t: "Tutorial", d: "Arena Tutorial dengan boneka berzirah untuk mencoba kontrol dan skill." },
      { t: "Hadiah duel", d: "Menang +" + RT_DUEL_MENANG + " koin, kalah +" + RT_DUEL_KALAH + " koin, paling banyak " + RT_DUEL_BATAS + " koin sehari." },
      { t: "Hadiah petualangan", d: "Monster yang dikalahkan, peti, dan misi memberi koin, tanpa batas harian. Monster kuat memberi lebih banyak." }
    ]; }
  },
  {
    id: "pamungkas", icon: "✨", title: "Skill Pamungkas",
    intro: "Skill 4 setiap murid: paling kuat, paling boros MP.",
    items: function () {
      return bacaMurid().map(function (m) {
        const sk = m.skill[3];
        return { t: m.nama + " · " + sk.nama, d: sk.ket + " · " + sk.mp + " MP · cooldown " + sk.cd + " dtk" };
      });
    }
  },
  {
    id: "ramuan", icon: "🧪", title: "Ramuan",
    intro: "Dibeli dan diracik di Toko Ramuan. Cara memakainya di arena real-time menyusul.",
    items: function () {
      const base = [
        { t: "Ramuan minum", d: "Untuk satu murid. Ada Tahap I, II, dan III." },
        { t: "Tahap", d: "Tahap II = efek 2× Tahap I. Tahap III = efek 2× Tahap II. Bisa dibeli jadi, atau dinaikkan di Racik Ramuan (" + CRAFT_COST_TIER2 + " koin ke Tahap II, " + CRAFT_COST_TIER3 + " koin ke Tahap III)." },
        { t: "Ramuan lempar", d: "Dibuat di Racik Ramuan dari ramuan minum. Efeknya " + Math.round(SPLASH_BASE_FACTOR * 100) + "% dari ramuan asal, tapi mengenai area. Kekuatan bisa ditambah ×" + bacaNum(SPLASH_POWER_GROWTH) + " per langkah (" + SPLASH_POWER_STEP_COST + " koin, maks " + SPLASH_MAX_POWER_STEPS + " langkah), jangkauan bisa diperluas (" + SPLASH_RANGE_STEP_COST + " koin)." }
      ];
      const ally = bacaPotionItems("ally").map(function (x) { return { t: "Sekutu · " + x.t, d: x.d }; });
      const enemy = bacaPotionItems("enemy").map(function (x) { return { t: "Musuh · " + x.t, d: x.d }; });
      return base.concat(ally, enemy);
    }
  },
  {
    id: "artefak", icon: "🗡️", title: "Artefak",
    intro: "Benda sihir sekali pakai dari Toko Artefak. Cara memakainya di arena real-time menyusul.",
    items: function () {
      return bacaArtifactItems().concat([
        { t: "Museum", d: "Artefak kasta Cataclysm, Nightmare, dan Extinction dipamerkan di Museum. Kastamu belum cukup untuk membelinya." }
      ]);
    }
  }
];

const bacaState = { section: "dasar" };

function bacaEl(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

function renderBacaScreen() {
  const root = document.getElementById("baca-root");
  if (!root) return;
  root.innerHTML = "";

  const nav = bacaEl("nav", "baca-nav");
  BACA_SECTIONS.forEach(function (s) {
    const b = bacaEl("button", "baca-tab" + (s.id === bacaState.section ? " active" : ""));
    b.type = "button";
    b.appendChild(bacaEl("span", "baca-tab-ic", s.icon));
    b.appendChild(bacaEl("span", "baca-tab-name", s.title));
    b.addEventListener("click", function () {
      if (bacaState.section === s.id) return;
      bacaState.section = s.id;
      renderBacaScreen();
    });
    nav.appendChild(b);
  });
  root.appendChild(nav);

  const sec = BACA_SECTIONS.find(function (s) { return s.id === bacaState.section; }) || BACA_SECTIONS[0];
  const panel = bacaEl("section", "baca-panel");
  const head = bacaEl("div", "baca-panel-head");
  head.appendChild(bacaEl("h3", "baca-panel-title", sec.icon + "  " + sec.title));
  head.appendChild(bacaEl("p", "baca-panel-intro", sec.intro));
  panel.appendChild(head);

  const list = bacaEl("div", "baca-list");
  sec.items().forEach(function (it, i) {
    const row = bacaEl("div", "baca-item");
    row.style.setProperty("--i", String(i));
    row.appendChild(bacaEl("div", "baca-term", it.t));
    row.appendChild(bacaEl("div", "baca-text", it.d));
    if (it.ex) row.appendChild(bacaEl("div", "baca-ex", it.ex));
    list.appendChild(row);
  });
  panel.appendChild(list);
  root.appendChild(panel);
  panel.scrollTop = 0;
}

function goToBacaScreen() {
  hideAllScreens(); // main.js (dibungkus di bawah supaya ikut menyembunyikan layar Baca)
  document.getElementById("baca-screen").classList.remove("hidden");
  renderBacaScreen();
}

hideAllScreens = (function (orig) { // main.js
  return function () {
    const r = orig.apply(this, arguments);
    const s = document.getElementById("baca-screen");
    if (s) s.classList.add("hidden");
    return r;
  };
})(hideAllScreens);

(function setupBaca() {
  const open = document.getElementById("arena-baca-btn");
  if (open) open.addEventListener("click", goToBacaScreen);
  const back = document.getElementById("baca-back-btn");
  if (back) back.addEventListener("click", function () { goToArenaMenu(); }); // arena.js
})();
