/* ============================================
   ACCURANT - BACA.JS
   Layar "Baca": panduan semua konsep di arena (stat, giliran, status,
   shield, energi, ramuan, artefak, mode & hadiah, mekanik khusus).
   Tombolnya ada di kanan bawah layar Pilih Arena. Gaya di css/baca.css.

   Angka yang bisa berubah (hadiah, timer, ramuan, artefak) dibaca langsung
   dari data game, jadi panduan ini ikut berubah kalau angkanya diubah.
   Teks lain cukup diubah di BACA_SECTIONS di bawah.
   ============================================ */

function bacaNum(n) { return String(n).replace(".", ","); }

/** Baris hadiah per kesulitan, dari arena.js + difficulty.js. */
function bacaRewardLine(table) {
  return ["easy", "normal", "hard", "extreme"].map(function (k) {
    const lv = DIFFICULTY_LEVELS[k];
    return (lv ? lv.label : k) + " ×" + bacaNum(table[k]);
  }).join(" · ");
}

function bacaTimerLine() {
  return ["easy", "normal", "hard", "extreme"].map(function (k) {
    const lv = DIFFICULTY_LEVELS[k];
    if (!lv) return "";
    return lv.label + ": " + (lv.turnSeconds > 0 ? lv.turnSeconds + " detik" : "tanpa timer");
  }).join(" · ");
}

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
    id: "dasar", icon: "🧍", title: "Dasar Karakter",
    intro: "Angka yang tampil di kartu setiap karakter.",
    items: function () { return [
      { t: "HP", d: "Nyawa karakter. Kalau habis, karakter kalah dan tidak bisa bergerak lagi." },
      { t: "Mana / Energi", d: "Bahan bakar skill. Setiap skill memakan Mana. Mana pulih 10% dari batas maksimal setiap giliran timmu." },
      { t: "ATK (serang)", d: "Kekuatan serangan. Damage = ATK × kekuatan skill, lalu dikurangi setengah DEF lawan (paling kecil 1). Heal = ATK × kekuatan skill.", ex: "Contoh: ATK 150, skill ×1,6, DEF lawan 60. Damage = 240 − 30 = 210." },
      { t: "DEF (tahan)", d: "Pertahanan. Setengah dari DEF dipotong dari setiap serangan yang diterima." },
      { t: "SPD (cepat)", d: "Kecepatan karakter, ikut menentukan nilai kekuatan karakter. Di pertarungan, cepat dan lambat diatur oleh efek Swiftness dan Slow." },
      { t: "Murid Akademi", d: "Semua karakter adalah murid Akademi Sihir. Tidak ada guru dan tidak ada kedudukan." },
      { t: "Sistem kekuatan", d: "Pernafasan (Breathing) dan Sihir (Magic) memakai Mana. Artefak (Artifact) memakai Charge. Lihat bagian Energi." }
    ]; }
  },
  {
    id: "giliran", icon: "🔄", title: "Alur Giliran",
    intro: "Pertarungan berjalan bergantian: giliran timmu, lalu giliran musuh.",
    items: function () { return [
      { t: "Satu aksi tiap giliran", d: "Di giliranmu, pilih satu karakter lalu satu skill. Karakter yang sama boleh dipakai lagi di giliran berikutnya." },
      { t: "Item itu gratis", d: "Memakai ramuan atau artefak tidak menghabiskan giliran. Giliranmu baru selesai setelah memakai skill karakter." },
      { t: "Timer giliran", d: bacaTimerLine() + ". Kalau waktu habis, giliran langsung pindah ke musuh." },
      { t: "Loncatkan Giliran", d: "Muncul kalau tidak ada karakter yang bisa bergerak (semua stun, beku, atau Mana tidak cukup)." },
      { t: "Menang & kalah", d: "Menang kalau semua musuh kalah. Kalah kalau semua karaktermu kalah." },
      { t: "Tekan lama", d: "Tekan lama lencana status atau shield di kartu karakter untuk melihat keterangan lengkapnya." }
    ]; }
  },
  {
    id: "status", icon: "💫", title: "Efek Status",
    intro: "Efek yang menempel di karakter. Lamanya dihitung dari giliran karakter yang terkena.",
    items: function () { return [
      { t: "☠️ Racun", d: "Mengurangi HP di awal setiap giliran target, selama beberapa giliran." },
      { t: "🔥 Bakar", d: "Sama seperti racun, tapi bisa dicegah dengan Tahan Api." },
      { t: "💚 Regen", d: "Menambah HP di awal setiap giliran." },
      { t: "💫 Stun", d: "Tidak bisa bertindak selama efeknya berlaku. Stun dari skill biasanya punya peluang (mis. 70%), jadi bisa gagal." },
      { t: "↑ Buff / ↓ Debuff", d: "Menaikkan atau menurunkan ATK, DEF, atau SPD sekian persen selama beberapa giliran." },
      { t: "⚡ Swiftness", d: "Dapat giliran ekstra setiap (2 ÷ persen) aksi.", ex: "50% = ekstra tiap 4 aksi · 100% = tiap 2 aksi · 200% = setiap aksi." },
      { t: "🐌 Slow", d: "Giliran hangus setiap (2 ÷ persen) giliran.", ex: "50% = kehilangan giliran tiap 4 giliran · 100% = tiap 2 giliran." },
      { t: "❄️ Beku", d: "Kebal semua damage dan tidak bisa bermain, selama masih punya teman yang tidak beku. Kalau tinggal sendirian, esnya pecah dan dia kena damage. Yang bisa menembus beku hanya efek buruk dari Artefak." },
      { t: "🕶 Blind", d: "Tidak bisa memilih target. Skill yang harus memilih target terkunci." },
      { t: "⏳ Time Frozen", d: "Giliran tim dicuri beberapa kali. Ini bukan stun: tetap bisa kena damage, dan racun atau bakar tetap jalan." },
      { t: "Eksekusi", d: "Kalau HP target di bawah batas, target langsung kalah. Kalau tidak memenuhi syarat, skill hangus dan Mana tetap terpakai." },
      { t: "Pembersihan", d: "Menghapus racun, bakar, stun, slow, dan debuff." }
    ]; }
  },
  {
    id: "shield", icon: "🛡", title: "Shield",
    intro: "Lapisan pelindung yang menahan damage sebelum HP berkurang.",
    items: function () { return [
      { t: "Shield angka", d: "Menahan damage sampai angkanya habis. Tanpa batas waktu." },
      { t: "Shield angka + waktu", d: "Hilang kalau angkanya habis atau waktunya habis, mana yang lebih dulu." },
      { t: "🛡✨ Shield mutlak", d: "Menolak semua damage, sekuat apa pun. Hanya punya batas giliran." },
      { t: "Besar shield dari skill", d: "Biasanya ATK pemberi × 1,2." },
      { t: "Patokan waktu", d: "\"Penerima\" = waktu berkurang di giliran pemilik shield. \"Pemberi\" = waktu berkurang di giliran tim yang memberi shield." }
    ]; }
  },
  {
    id: "energi", icon: "🔋", title: "Energi",
    intro: "Setiap sistem kekuatan punya cara sendiri mengisi tenaga.",
    items: function () { return [
      { t: "Mana (Breathing, Magic)", d: "Pulih 10% dari batas maksimal setiap giliran timmu." },
      { t: "Charge (Artifact)", d: "Bar kuning. Penuh saat mulai, tapi tidak pulih sendiri. Kalau habis, tekan Re-charge (gratis), tunggu " + (typeof CHARGE_WAIT_TURNS !== "undefined" ? CHARGE_WAIT_TURNS : 2) + " putaran, lalu Charge penuh lagi." }
    ]; }
  },
  {
    id: "ramuan", icon: "🧪", title: "Ramuan",
    intro: "Dibeli di Toko Ramuan. Memakai ramuan tidak menghabiskan giliran, tapi ramuan tidak bisa mengenai karakter yang beku.",
    items: function () {
      const base = [
        { t: "Ramuan minum", d: "Untuk satu karakter. Ada Tahap I, II, dan III." },
        { t: "Tahap", d: "Tahap II = efek 2× Tahap I. Tahap III = efek 2× Tahap II. Bisa dibeli jadi, atau dinaikkan di Racik Ramuan (" + CRAFT_COST_TIER2 + " koin ke Tahap II, " + CRAFT_COST_TIER3 + " koin ke Tahap III)." },
        { t: "Ramuan lempar", d: "Dibuat di Racik Ramuan dari ramuan minum. Efeknya " + Math.round(SPLASH_BASE_FACTOR * 100) + "% dari ramuan asal, tapi mengenai " + SPLASH_MIN_RANGE + " sampai " + SPLASH_MAX_RANGE + " karakter berdekatan. Kekuatan bisa ditambah ×" + bacaNum(SPLASH_POWER_GROWTH) + " per langkah (" + SPLASH_POWER_STEP_COST + " koin, maks " + SPLASH_MAX_POWER_STEPS + " langkah), jangkauan +1 karakter (" + SPLASH_RANGE_STEP_COST + " koin)." },
        { t: "Kecepatan & Kelambanan", d: "Bertahan " + TEMPO_DURATION + " giliran, paling besar " + Math.round(TEMPO_PERCENT_CAP * 100) + "%." }
      ];
      const ally = bacaPotionItems("ally").map(function (x) { return { t: "Sekutu · " + x.t, d: x.d }; });
      const enemy = bacaPotionItems("enemy").map(function (x) { return { t: "Musuh · " + x.t, d: x.d }; });
      return base.concat(ally, enemy);
    }
  },
  {
    id: "artefak", icon: "🗡️", title: "Artefak",
    intro: "Benda sihir sekali pakai dari Toko Artefak. Gratis dipakai, tidak menghabiskan giliran, dan efek buruknya bisa menembus Beku.",
    items: function () {
      return bacaArtifactItems().concat([
        { t: "Museum", d: "Artefak kasta Cataclysm, Nightmare, dan Extinction dipamerkan di Museum. Kastamu belum cukup untuk membelinya." }
      ]);
    }
  },
  {
    id: "mode", icon: "🏆", title: "Mode & Hadiah",
    intro: "Dua cara masuk arena, empat tingkat kesulitan.",
    items: function () { return [
      { t: "Roulette", d: "Sistem memilih lawan yang setara kekuatan timmu. Hadiah: " + bacaRewardLine(ROULETTE_REWARD) + "." },
      { t: "Roster", d: "Kamu pilih 1 sampai 4 karakter dan 1 sampai 4 lawan sendiri. Hadiah: " + bacaRewardLine(ROSTER_REWARD) + ", disesuaikan selisih kekuatan: lawan lemah = hadiah kecil, lawan kuat = hadiah besar." },
      { t: "Kesulitan", d: "Stat musuh tidak berubah. Yang naik adalah kepintaran musuh. Di Hard dan Extreme musuh juga membawa ramuan dan artefak." },
      { t: "Level akun", d: "Musuh ikut menguat mengikuti level akunmu. Sampai level 5 ada bantuan pemula: hadiah lebih besar." },
      { t: "Musuh mengenali gayamu", d: "Kalau satu karakter dipakai lebih dari 3 kali dalam 10 pertarungan terakhir, musuh makin kuat setiap pemakaian berikutnya. Ganti-ganti karakter supaya tidak terjadi." }
    ]; }
  },
  {
    id: "khusus", icon: "✨", title: "Mekanik Khusus",
    intro: "Kemampuan unik milik karakter tertentu.",
    items: function () { return [
      { t: "🎲 Dadu (Garan)", d: "Zona Gravitasi melempar dadu. 1 = damage ×0,5 tanpa damage berjalan · 2–3 = normal · 4–5 = ×1,5 · 6 = ×2 dan semua musuh tidak bisa bermain 1×." },
      { t: "🪞 Cermin Kutukan (Julian)", d: "Selama 3 putaran, semua damage yang mengenai karakter ini dipantulkan penuh ke penyerang." },
      { t: "🕳 Black Hole (Loid)", d: "Lubang hitam membesar 2× setiap putaran tim Loid (50 sampai 1600). Saat diledakkan, damage ke semua musuh sebanding besarnya." },
      { t: "↩️ Pantulan (Ruben, Leon)", d: "Sebagian atau seluruh damage yang diterima dibalikkan ke penyerang." }
    ]; }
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
