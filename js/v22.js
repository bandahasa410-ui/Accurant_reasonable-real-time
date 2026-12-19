/* ============================================
   ACCURANT - V22.JS
   Dimuat paling akhir (setelah profil.js). Gayanya di css/v22.css.

   1. Alat bantu (tanggal, koin, waktu "x jam lalu")
   2. Beranda: tombol "Masuk" di bawah Pergi = langsung ke Akademi Sihir
   3. Kamar baru: spanduk profil (kiri), gulungan perkamen (kanan) berisi
      catatan tarung, motto, Absen Harian; Kabar Terakhir (bawah).
      Buku di meja = Daftar Karakter, pena = Catatan.
   4. Catatan: menulis apa saja, tersimpan otomatis.
   5. Pergi: kartu bergambar Berpetualang & Bertempur + 3 tujuan terkunci.
      Hanya deretan kartunya yang digulir, halamannya diam.
   6. Ambil Misi: ruang perang (isinya menyusul).
   7. Ruang Belajar: Pelajari, Ensiklopedia, Ramuan, Kuis Harian.
   8. Pertempuran: bar keterangan dihapus. Di Berlatih & Tutorial karakter
      berdiri di tanah gambar latar, tas muncul di atas tengah.
   9. Tas: kotak item ukuran tetap (tidak melebar lagi), warna per jenis.
   ============================================ */

/* ---------- 1. Alat bantu ---------- */
function v22Today() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/** Selisih hari b - a ("YYYY-MM-DD"). */
function v22DayDiff(a, b) {
  const pa = a.split("-").map(Number), pb = b.split("-").map(Number);
  return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}
function v22Save() { if (typeof saveGame === "function") saveGame(); } // storage.js
function v22AddCoins(n) {
  playerAccount.coins += n;
  v22Save();
  if (typeof updateAccountBar === "function") updateAccountBar(); // account.js
}
function v22Ago(ts) {
  if (!ts) return "";
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return "baru saja";
  if (m < 60) return m + " menit lalu";
  const h = Math.round(m / 60);
  if (h < 24) return h + " jam lalu";
  const d = Math.round(h / 24);
  return d + " hari lalu";
}
function v22Btn(cls, text, onClick) {
  const b = v20El("button", cls, text);
  b.type = "button";
  if (onClick) b.addEventListener("click", onClick);
  return b;
}
function v22TopBar(screen, backText, backFn, title) {
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back(backText, backFn));
  if (title) top.appendChild(v20El("div", "ak-title", title));
  screen.appendChild(top);
  return top;
}


/* ---------- 2. Beranda: tombol Masuk (Akademi Sihir) ---------- */
(function setupHomeMasuk() {
  const b = document.getElementById("home-masuk-btn");
  if (b) b.addEventListener("click", function () { goToAkademi(); }); // v20.js
})();


/* ---------- 3. Kamar ---------- */
const V22_CHECKIN = [20, 30, 40, 50, 60, 80, 150]; // koin hari ke-1..7, lalu ulang dari hari 1
let v22KamarHint = false;

/** Hari absen yang bisa diambil hari ini (0..6), atau -1 kalau sudah absen. */
function v22CheckinNext() {
  const c = v20State.checkin, today = v22Today();
  if (c.last === today) return -1;
  if (c.last && v22DayDiff(c.last, today) === 1 && c.streak < V22_CHECKIN.length) return c.streak;
  return 0; // putus sehari atau satu putaran selesai: mulai dari hari 1
}

function v22ClaimCheckin() {
  const i = v22CheckinNext();
  if (i < 0) return;
  v20State.checkin.streak = i + 1;
  v20State.checkin.last = v22Today();
  v22AddCoins(V22_CHECKIN[i]);
  v20Toast("Absen hari ke-" + (i + 1) + ": +" + V22_CHECKIN[i] + " koin!");
  const s = document.getElementById("kamar-screen");
  if (s && !s.classList.contains("hidden")) renderKamar(s);
}

function renderKamar(screen) {
  // Tombol Daftar (dari index.html) dipindah ke atas gambar sebelum isi lama dibuang.
  const daftar = document.getElementById("home-daftar-btn");
  screen.innerHTML = "";

  const scene = v20Scene(V20_KAMAR.src, V20_KAMAR.ratio, "km-scene");
  if (daftar) {
    daftar.classList.add("v20-hot", "hot-daftar");
    daftar.style.setProperty("--x", V20_KAMAR.daftar[0] + "%");
    daftar.style.setProperty("--y", V20_KAMAR.daftar[1] + "%");
    scene.appendChild(daftar);
  }
  const pena = v20Hot(V20_KAMAR.pena[0], V20_KAMAR.pena[1], "hot-pena-btn");
  pena.setAttribute("aria-label", "Catatan");
  const img = new Image();
  img.src = "assets/v20/pena.png";
  img.alt = "";
  img.className = "hot-pena";
  pena.appendChild(img);
  pena.appendChild(v20El("span", "hot-label", "Catatan"));
  pena.addEventListener("click", goToCatatan);
  scene.appendChild(pena);
  screen.appendChild(scene);
  screen.appendChild(v20El("div", "v20-vignette soft"));

  const top = v22TopBar(screen, "Beranda", goToHomeScreen);
  const chips = v20El("div", "kr-chips");
  const trophy = v20El("span", "kr-chip kr-trophy");
  trophy.title = "Jumlah kemenangan";
  trophy.appendChild(v20El("span", "kr-chip-ic", "🏆"));
  trophy.appendChild(v20El("b", "", String(v20State.stats.wins)));
  chips.appendChild(trophy);
  const coin = v20El("span", "kr-chip");
  coin.appendChild(createCoinLabel(playerAccount.coins)); // emblems.js
  chips.appendChild(coin);
  top.appendChild(chips);

  screen.appendChild(v22KamarBanner());
  screen.appendChild(v22KamarScroll());
  screen.appendChild(v22KamarFeed());

  if (!v22KamarHint) {
    v22KamarHint = true;
    v20Toast(v22CheckinNext() >= 0 ? "Jangan lupa Absen Harian di gulungan kanan!" : "Ketuk buku untuk Daftar Karakter, ketuk pena untuk menulis Catatan.");
  }
}

/** Spanduk gantung di kiri: potret berbingkai, nama, lambang pangkat, EXP, Edit Profil. */
function v22KamarBanner() {
  const lv = playerAccount.level, ri = v20RankIndex(lv), r = V20_RANKS[ri];
  const b = v20El("aside", "kr-banner");
  b.style.setProperty("--rk", r.rgb);
  b.appendChild(v20El("span", "kr-rod"));
  const inner = v20El("div", "kr-banner-in");

  const av = v22Btn("kr-portrait", null, openProfileEditor); // profil.js
  av.setAttribute("aria-label", "Edit Profil");
  av.appendChild(v20AvatarNode("kr-avatar"));
  av.appendChild(v20El("span", "kr-lv", "Lv. " + lv));
  inner.appendChild(av);
  inner.appendChild(v20El("div", "kr-name", playerAccount.name));
  inner.appendChild(v20El("div", "kr-sub", "Profil Pemain"));

  const rank = v20El("div", "kr-rank");
  rank.appendChild(v20RankEmblem(r, "kr-emblem"));
  const rt = v20El("div", "kr-rank-text");
  rt.appendChild(v20El("span", "kr-rank-name", r.name));
  rt.appendChild(v20El("span", "kr-rank-sub", "Pangkat " + (ri + 1) + " dari " + V20_RANKS.length));
  rank.appendChild(rt);
  inner.appendChild(rank);

  const need = expNeededForLevel(lv); // account.js
  const ex = v20El("div", "kr-exp");
  const bar = v20El("div", "kr-exp-bar");
  const fill = v20El("div", "kr-exp-fill");
  fill.style.width = Math.max(0, Math.min(100, (playerAccount.exp / need) * 100)) + "%";
  bar.appendChild(fill);
  ex.appendChild(bar);
  const nextLv = v20NextRankLevel(lv);
  ex.appendChild(v20El("span", "kr-exp-txt", playerAccount.exp + "/" + need + " EXP" + (nextLv ? " · " + V20_RANKS[ri + 1].name + " di Lv " + nextLv : "")));
  inner.appendChild(ex);

  inner.appendChild(v22Btn("km-edit-btn kr-edit", "✎ Edit Profil", openProfileEditor));
  b.appendChild(inner);
  return b;
}

/** Gulungan perkamen di kanan: catatan tarung, motto, absen harian. */
function v22KamarScroll() {
  const sc = v20El("aside", "kr-scroll");
  sc.appendChild(v20El("span", "kr-roll"));
  const paper = v20El("div", "kr-paper");

  paper.appendChild(v20El("div", "kr-h", "Catatan Tarung"));
  const st = v20State.stats, total = st.wins + st.losses;
  const grid = v20El("div", "kr-stats");
  [["Menang", st.wins], ["Kalah", st.losses], ["Rasio", total ? Math.round(st.wins / total * 100) + "%" : "-"], ["Karakter", getAvailableCharacters().length]].forEach(function (p) {
    const c = v20El("div", "kr-stat");
    c.appendChild(v20El("b", "", String(p[1])));
    c.appendChild(v20El("span", "", p[0]));
    grid.appendChild(c);
  });
  paper.appendChild(grid);

  paper.appendChild(v20El("div", "kr-h", "Motto"));
  paper.appendChild(v20El("p", "kr-motto" + (v20State.motto ? "" : " empty"), v20State.motto ? "“" + v20State.motto + "”" : "Belum ada motto. Tulis di Edit Profil."));

  paper.appendChild(v20El("div", "kr-h", "Absen Harian"));
  const next = v22CheckinNext(), c = v20State.checkin;
  const done = next < 0 ? c.streak : (next === 0 ? 0 : c.streak); // jumlah hari yang sudah dicap
  const days = v20El("div", "kr-days");
  V22_CHECKIN.forEach(function (coins, i) {
    const d = v20El("div", "kr-day" + (i < done ? " got" : "") + (i === next ? " today" : "") + (i === 6 ? " big" : ""));
    d.appendChild(v20El("span", "kr-day-n", "Hari " + (i + 1)));
    d.appendChild(v20El("span", "kr-day-c", String(coins)));
    if (i < done) d.appendChild(v20El("span", "kr-day-ok", "✓"));
    days.appendChild(d);
  });
  paper.appendChild(days);
  if (next >= 0) {
    paper.appendChild(v22Btn("kr-claim", "Ambil hadiah hari ini (+" + V22_CHECKIN[next] + ")", v22ClaimCheckin));
  } else {
    paper.appendChild(v20El("p", "kr-claimed", c.streak >= V22_CHECKIN.length ? "Satu putaran selesai! Besok mulai lagi dari Hari 1." : "Sudah absen hari ini. Kembali besok untuk Hari " + (c.streak + 1) + "."));
  }
  paper.appendChild(v20El("p", "kr-note", "Absen putus sehari = mulai lagi dari Hari 1."));
  sc.appendChild(paper);
  sc.appendChild(v20El("span", "kr-roll bottom"));
  return sc;
}

/** Kabar Terakhir: 3 pertarungan terakhir. */
function v22KamarFeed() {
  const f = v20El("div", "kr-feed");
  f.appendChild(v20El("div", "kr-feed-h", "Kabar Terakhir"));
  const list = v20State.history.slice(0, 3);
  if (!list.length) f.appendChild(v20El("p", "kr-feed-empty", "Belum ada pertarungan. Coba Berlatih di Akademi Sihir."));
  list.forEach(function (h) {
    const row = v20El("div", "kr-feed-row" + (h.w ? " win" : " loss"));
    row.appendChild(v20El("span", "kr-feed-ic", h.w ? "⚔" : "🛡"));
    const t = v20El("span", "kr-feed-t");
    t.appendChild(v20El("b", "", h.w ? "Menang" : "Kalah"));
    t.appendChild(document.createTextNode(" · " + h.m + (h.e ? " melawan " + h.e : "")));
    row.appendChild(t);
    row.appendChild(v20El("span", "kr-feed-d", v22Ago(h.d)));
    f.appendChild(row);
  });
  return f;
}


/* ---------- 4. Catatan (menulis apa saja) ---------- */
let v22NoteId = null;
let v22NoteTimer = null;

function goToCatatan() {
  const s = v20Show("catatan-screen");
  renderCatatan(s);
}

function v22NoteById(id) {
  return v20State.notes.find(function (n) { return n.id === id; }) || null;
}

function v22NoteDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  const bln = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  return d.getDate() + " " + bln[d.getMonth()] + " · " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function renderCatatan(screen) {
  clearTimeout(v22NoteTimer);
  screen.innerHTML = "";
  screen.appendChild(v20El("div", "ct-bg"));
  screen.appendChild(v20El("div", "v20-vignette"));
  v22TopBar(screen, "Kamar", function () { v22FlushNote(); goToKamar(); }, "Catatan");

  if (v22NoteId !== "new" && !v22NoteById(v22NoteId)) v22NoteId = v20State.notes.length ? v20State.notes[0].id : "new";

  const wrap = v20El("div", "ct-wrap");
  const side = v20El("aside", "ct-side");
  side.appendChild(v22Btn("ct-new", "＋ Catatan baru", function () {
    v22FlushNote();
    if (v20State.notes.length >= V20_NOTES_MAX) { v20Toast("Catatan penuh (" + V20_NOTES_MAX + "). Hapus yang lama dulu."); return; }
    v22NoteId = "new";
    renderCatatan(screen);
    const t = screen.querySelector(".ct-text");
    if (t) t.focus();
  }));
  const list = v20El("div", "ct-list");
  side.appendChild(list);
  wrap.appendChild(side);

  const paper = v20El("div", "ct-paper");
  const note = v22NoteById(v22NoteId);
  const title = v20El("input", "ct-title");
  title.type = "text";
  title.maxLength = 40;
  title.placeholder = "Judul (boleh kosong)";
  title.value = note ? note.t : "";
  const text = v20El("textarea", "ct-text");
  text.maxLength = V20_NOTE_LEN;
  text.placeholder = "Tulis apa saja di sini: rencana tim, kelemahan lawan, cerita petualanganmu, atau sekadar isi hati...";
  text.value = note ? note.b : "";
  text.spellcheck = false;
  paper.appendChild(title);
  paper.appendChild(text);

  const foot = v20El("div", "ct-foot");
  const meta = v20El("span", "ct-meta");
  const saved = v20El("span", "ct-saved", note ? "Tersimpan ✓" : "");
  foot.appendChild(meta);
  foot.appendChild(saved);
  const del = v22Btn("ct-del", "Hapus", function () {
    if (!v22NoteById(v22NoteId)) return;
    if (!del.classList.contains("sure")) {
      del.classList.add("sure");
      del.textContent = "Yakin hapus?";
      setTimeout(function () { del.classList.remove("sure"); del.textContent = "Hapus"; }, 2600);
      return;
    }
    v20State.notes = v20State.notes.filter(function (n) { return n.id !== v22NoteId; });
    v22NoteId = null;
    v22Save();
    v20Toast("Catatan dihapus.");
    renderCatatan(screen);
  });
  del.disabled = !note;
  foot.appendChild(del);
  paper.appendChild(foot);
  wrap.appendChild(paper);
  screen.appendChild(wrap);

  function updateMeta() { meta.textContent = text.value.length + "/" + V20_NOTE_LEN + " huruf"; }
  function drawList() {
    list.innerHTML = "";
    if (!v20State.notes.length) {
      list.appendChild(v20El("p", "ct-empty", "Belum ada catatan. Mulai menulis di kertas, catatan tersimpan sendiri."));
      return;
    }
    v20State.notes.forEach(function (n) {
      const it = v22Btn("ct-item" + (n.id === v22NoteId ? " active" : ""), null, function () {
        if (n.id === v22NoteId) return;
        v22FlushNote();
        v22NoteId = n.id;
        renderCatatan(screen);
      });
      it.appendChild(v20El("span", "ct-item-t", n.t || (n.b.split("\n")[0] || "").slice(0, 30) || "(tanpa judul)"));
      it.appendChild(v20El("span", "ct-item-d", v22NoteDate(n.d)));
      list.appendChild(it);
    });
  }
  function save() {
    const t = title.value.trim().slice(0, 40), b = text.value.slice(0, V20_NOTE_LEN);
    let n = v22NoteById(v22NoteId);
    if (!n) {
      if (!t && !b.trim()) return;
      if (v20State.notes.length >= V20_NOTES_MAX) { saved.textContent = "Catatan penuh"; return; }
      n = { id: "n" + Date.now().toString(36), t: "", b: "", d: 0 };
      v20State.notes.unshift(n);
      v22NoteId = n.id;
      del.disabled = false;
    }
    n.t = t; n.b = b; n.d = Date.now();
    // catatan yang baru diubah naik ke paling atas
    v20State.notes = [n].concat(v20State.notes.filter(function (x) { return x !== n; }));
    v22Save();
    saved.textContent = "Tersimpan ✓";
    drawList();
  }
  function queue() {
    saved.textContent = "Menyimpan...";
    updateMeta();
    clearTimeout(v22NoteTimer);
    v22NoteTimer = setTimeout(save, 500);
  }
  v22FlushNote = function () { if (saved.textContent === "Menyimpan...") { clearTimeout(v22NoteTimer); save(); } };
  title.addEventListener("input", queue);
  text.addEventListener("input", queue);
  updateMeta();
  drawList();
}
let v22FlushNote = function () {};


/* ---------- 5. Pergi: kartu bergambar + tujuan terkunci ---------- */
const V22_PERGI = [
  { label: "Berpetualang", sub: "Keluar kota bersama guild", img: "assets/v20/pergi-petualang.jpg", rgb: "120, 220, 170", go: function () { goToPetualang(); } },
  { label: "Bertempur", sub: "Arena: Roulette & Roster", img: "assets/v20/pergi-tempur.jpg", rgb: "255, 130, 100", go: function () { goToArenaMenu(); } }, // arena.js
  { locked: true, sub: "Jalan ini masih tertutup kabut" },
  { locked: true, sub: "Tunggu update berikutnya" },
  { locked: true, sub: "Rahasia kota Accurant" }
];

function renderPergi(screen) {
  screen.innerHTML = "";
  screen.appendChild(v20Scene("assets/v20/kastil.jpg", 2520 / 1069, "pg-scene"));
  screen.appendChild(v20El("div", "v20-vignette pg-dim"));
  v22TopBar(screen, "Beranda", goToHomeScreen);

  const wrap = v20El("div", "pg-wrap");
  const head = v20El("div", "pg-head");
  head.appendChild(v20El("div", "pg-kicker", "Gerbang Kota"));
  head.appendChild(v20El("h2", "pg-title", "Pergi"));
  wrap.appendChild(head);

  const box = v20El("div", "pg-box");
  const list = v20El("div", "pg-list");
  V22_PERGI.forEach(function (d, i) {
    const b = v20El("button", "pg-card" + (d.locked ? " locked" : ""));
    b.type = "button";
    b.style.setProperty("--i", String(i));
    if (d.locked) {
      b.appendChild(v20El("span", "pg-fog"));
      const body = v20El("span", "pg-card-body");
      body.appendChild(v20Icon("ic-lock", "pg-lock"));
      body.appendChild(v20El("span", "pg-card-label", "Terkunci"));
      body.appendChild(v20El("span", "pg-card-sub", d.sub));
      b.appendChild(body);
      b.addEventListener("click", function () {
        b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake");
        v20Toast("Tujuan ini belum dibuka. Tunggu update berikutnya.");
      });
    } else {
      b.style.setProperty("--pc", d.rgb);
      const art = v20El("span", "pg-art");
      art.style.backgroundImage = "url('" + d.img + "')";
      b.appendChild(art);
      b.appendChild(v20El("span", "pg-shade"));
      const body = v20El("span", "pg-card-body");
      body.appendChild(v20El("span", "pg-card-label", d.label));
      body.appendChild(v20El("span", "pg-card-sub", d.sub));
      b.appendChild(body);
      b.appendChild(v20El("span", "pg-go", "›"));
      b.addEventListener("click", d.go);
    }
    list.appendChild(b);
  });
  box.appendChild(list);
  const hint = v20El("div", "pg-hint", "Gulir ke bawah ⌄");
  box.appendChild(hint);
  list.addEventListener("scroll", function () {
    const end = list.scrollTop + list.clientHeight >= list.scrollHeight - 8;
    box.classList.toggle("scrolled", list.scrollTop > 8);
    box.classList.toggle("at-end", end);
  }, { passive: true });
  wrap.appendChild(box);
  screen.appendChild(wrap);
}


/* ---------- 6. Ambil Misi (ruang perang) ---------- */
function goToMisi() {
  const s = v20Show("misi-screen");
  s.innerHTML = "";
  s.appendChild(v20Scene("assets/v20/misi.jpg", 512 / 217, "ms-scene"));
  s.appendChild(v20El("div", "v20-vignette soft"));
  v22TopBar(s, "Akademi", goToAkademi, "Ambil Misi");
  s.appendChild(v20El("div", "ms-empty", "Papan misi masih kosong"));
}


/* ---------- 7. Ruang Belajar ---------- */
const V22_BL_TABS = [
  { id: "pelajari", label: "Pelajari", ic: "📖", draw: v22DrawPelajari },
  { id: "ensiklopedia", label: "Karakter", ic: "🧙", draw: v22DrawEnsiklopedia },
  { id: "ramuan", label: "Ramuan", ic: "⚗️", draw: v22DrawRamuan },
  { id: "kuis", label: "Kuis", ic: "❓", draw: v22DrawKuis }
];
let v22BlTab = "pelajari";

/** #baca-root (isi panduan Baca) disimpan kembali ke tempat asalnya sebelum isi panel dibuang. */
function v22RescueBaca() {
  const root = document.getElementById("baca-root");
  const home = document.getElementById("baca-screen");
  if (root && home && root.parentNode !== home) home.appendChild(root);
}

function goToBelajar() {
  v22RescueBaca();
  const s = v20Show("belajar-screen");
  s.innerHTML = "";
  s.appendChild(v20Scene("assets/v20/kelas.jpg", 2520 / 1069, "bl-scene"));
  s.appendChild(v20El("div", "v20-vignette soft"));
  v22TopBar(s, "Akademi", goToAkademi, "Ruang Belajar");

  const panel = v20El("aside", "bl-panel");
  const body = v20El("div", "bl-body");
  const rail = v20El("div", "bl-rail");
  V22_BL_TABS.forEach(function (t) {
    const b = v22Btn("bl-tab", null, function () {
      const open = panel.classList.contains("open");
      if (open && v22BlTab === t.id) { panel.classList.remove("open"); rail.querySelectorAll(".bl-tab").forEach(function (x) { x.classList.remove("active"); }); return; }
      v22BlTab = t.id;
      rail.querySelectorAll(".bl-tab").forEach(function (x) { x.classList.toggle("active", x === b); });
      panel.classList.add("open");
      v22RescueBaca();
      body.innerHTML = "";
      t.draw(body);
    });
    b.dataset.tab = t.id;
    b.appendChild(v20El("span", "bl-tab-ic", t.ic));
    b.appendChild(v20El("span", "bl-tab-label", t.label));
    rail.appendChild(b);
  });
  panel.appendChild(body);
  panel.appendChild(rail);
  s.appendChild(panel);

  const intro = v20El("div", "bl-intro");
  intro.appendChild(v20El("div", "bl-intro-h", "Selamat datang di kelas"));
  intro.appendChild(v20El("p", "bl-intro-p", "Pilih buku di rak kanan: Pelajari aturan main, kenali semua karakter, pelajari ramuan, lalu uji ilmumu di Kuis Harian (ada hadiah koin)."));
  const today = v20State.quiz.last === v22Today();
  intro.appendChild(v20El("span", "bl-intro-tag" + (today ? " done" : ""), today ? "✓ Kuis hari ini selesai" : "❓ Kuis hari ini belum dikerjakan"));
  s.appendChild(intro);
}

function v22DrawPelajari(body) {
  const root = document.getElementById("baca-root"); // index.html, isinya digambar baca.js
  if (root) body.appendChild(root);
  if (typeof renderBacaScreen === "function") renderBacaScreen(); // baca.js
}

/* --- Ensiklopedia karakter --- */
let v22EnFilter = "all", v22EnPick = null;

function v22EnChars() {
  return CHARACTER_DATABASE.filter(function (c) {
    return !String(c.id).startsWith("tut_") && (typeof isCharacterVisible !== "function" || isCharacterVisible(c)); // progression.js
  });
}

function v22DrawEnsiklopedia(body) {
  body.innerHTML = "";
  const all = v22EnChars();
  const own = getAvailableCharacters().map(function (c) { return c.id; });
  // Tanpa kedudukan: saring menurut kelas (Sihir / Pernafasan / Artefak)
  const v22Sys = function (c) {
    if (c.powerSystem) return c.powerSystem;
    return /^Sihir/.test(c.role || "") ? "Magic" : "Breathing";
  };
  const SYS_LABEL = { Magic: "Sihir", Breathing: "Pernafasan", Artifact: "Artefak" };
  const ranks = [];
  all.forEach(function (c) { const k = v22Sys(c); if (SYS_LABEL[k] && ranks.indexOf(k) === -1) ranks.push(k); });
  const wrap = v20El("div", "en-wrap");

  const left = v20El("div", "en-left");
  const chips = v20El("div", "en-chips");
  [["all", "Semua"], ["own", "Milikku"]].concat(ranks.map(function (r) { return [r, SYS_LABEL[r]]; })).forEach(function (f) {
    chips.appendChild(v22Btn("en-chip" + (v22EnFilter === f[0] ? " on" : ""), f[1], function () { v22EnFilter = f[0]; v22DrawEnsiklopedia(body); }));
  });
  left.appendChild(chips);
  const list = all.filter(function (c) {
    if (v22EnFilter === "all") return true;
    if (v22EnFilter === "own") return own.indexOf(c.id) !== -1;
    return v22Sys(c) === v22EnFilter;
  });
  if (!list.some(function (c) { return c.id === v22EnPick; })) v22EnPick = list.length ? list[0].id : null;
  const grid = v20El("div", "en-grid");
  list.forEach(function (c) {
    const b = v22Btn("en-card" + (c.id === v22EnPick ? " on" : "") + (own.indexOf(c.id) !== -1 ? " owned" : ""), null, function () {
      v22EnPick = c.id;
      const keep = grid.scrollTop;
      v22DrawEnsiklopedia(body);
      const g = body.querySelector(".en-grid");
      if (g) g.scrollTop = keep;
    });
    const p = v20El("span", "char-portrait en-face");
    setPortrait(p, c); // characters.js
    b.appendChild(p);
    b.appendChild(v20El("span", "en-card-name", c.name));
    grid.appendChild(b);
  });
  if (!list.length) grid.appendChild(v20El("p", "en-none", "Belum ada karakter di sini."));
  left.appendChild(grid);
  left.appendChild(v20El("div", "en-count", list.length + " karakter · " + own.length + " milikmu"));
  wrap.appendChild(left);

  const c = all.find(function (x) { return x.id === v22EnPick; });
  const det = v20El("div", "en-detail");
  if (c) {
    const head = v20El("div", "en-head");
    const p = v20El("span", "char-portrait en-big");
    setPortrait(p, c);
    head.appendChild(p);
    const who = v20El("div", "en-who");
    who.appendChild(v20El("div", "en-name", c.name));
    who.appendChild(v20El("div", "en-role", (c.role || "") + " · Murid Akademi"));
    who.appendChild(v20El("span", "en-own" + (own.indexOf(c.id) !== -1 ? " yes" : ""), own.indexOf(c.id) !== -1 ? "✓ Milikmu" : "Belum dimiliki"));
    head.appendChild(who);
    det.appendChild(head);

    const stats = v20El("div", "en-stats");
    const maxOf = { maxHP: 1400, maxMana: 700, attack: 220, defense: 160, speed: 60 };
    [["HP", "maxHP", "#5ad08c"], ["Mana", "maxMana", "#5aa8ff"], ["Serang", "attack", "#ff8a6a"], ["Tahan", "defense", "#e8c874"], ["Cepat", "speed", "#c9a6ff"]].forEach(function (s) {
      const v = Number(c[s[1]]) || 0;
      const row = v20El("div", "en-stat");
      row.appendChild(v20El("span", "en-stat-l", s[0]));
      const bar = v20El("span", "en-stat-bar");
      const f = v20El("span", "en-stat-f");
      f.style.width = Math.min(100, v / maxOf[s[1]] * 100) + "%";
      f.style.background = s[2];
      bar.appendChild(f);
      row.appendChild(bar);
      row.appendChild(v20El("b", "en-stat-v", String(v)));
      stats.appendChild(row);
    });
    det.appendChild(stats);

    det.appendChild(v20El("div", "en-sk-h", "Skill"));
    (c.skills || []).forEach(function (sk, i) {
      const row = v20El("div", "en-skill");
      const top = v20El("div", "en-sk-top");
      top.appendChild(v20El("span", "en-sk-n", (i + 1) + ". " + sk.name));
      const area = /all_|area/.test(String(sk.target || "") + String(sk.type || ""));
      if (area) top.appendChild(v20El("span", "en-sk-tag", "AREA"));
      if (sk.manaCost) top.appendChild(v20El("span", "en-sk-mana", sk.manaCost + " mana"));
      row.appendChild(top);
      if (sk.description) row.appendChild(v20El("p", "en-sk-d", sk.description));
      det.appendChild(row);
    });
  } else {
    det.appendChild(v20El("p", "en-none", "Pilih karakter di kiri."));
  }
  wrap.appendChild(det);
  body.appendChild(wrap);
}

/* --- Ramuan --- */
function v22DrawRamuan(body) {
  body.innerHTML = "";
  const wrap = v20El("div", "rm-wrap");
  const intro = v20El("div", "rm-intro");
  intro.appendChild(v20El("b", "", "Cara memakai ramuan: "));
  intro.appendChild(document.createTextNode("buka 🎒 Tas saat bertarung, TAHAN ramuan lalu SERET ke karakter. Memakai ramuan tidak menghabiskan giliran. Ramuan lempar (💥) mengenai beberapa karakter sekaligus."));
  wrap.appendChild(intro);
  const grid = v20El("div", "rm-grid");
  POTION_KIND_ORDER.forEach(function (kind, i) { // potions.js
    const def = POTION_KINDS[kind];
    const item = typeof getItemById === "function" ? getItemById("d:" + kind + ":1") : null; // items.js
    const card = v20El("div", "rm-card " + (def.side === "enemy" ? "foe" : "ally"));
    card.style.setProperty("--i", String(i));
    const art = v20El("span", "rm-art");
    if (item && typeof createItemArt === "function") art.appendChild(createItemArt(item)); // bag.js
    card.appendChild(art);
    const txt = v20El("div", "rm-txt");
    const nm = v20El("div", "rm-name", def.name);
    nm.appendChild(v20El("span", "rm-side", def.side === "enemy" ? "untuk musuh" : "untuk teman"));
    txt.appendChild(nm);
    if (item && item.effectText) txt.appendChild(v20El("div", "rm-eff", item.effectText));
    txt.appendChild(v20El("div", "rm-note", def.note));
    txt.appendChild(v20El("div", "rm-price", "Harga dasar " + def.price + " koin" + (def.scalable ? " · bisa ditingkatkan" : "")));
    card.appendChild(txt);
    grid.appendChild(card);
  });
  wrap.appendChild(grid);
  body.appendChild(wrap);
}

/* --- Kuis Harian: 3 soal per hari dari data game, hadiah koin --- */
const V22_QUIZ_COIN = 10, V22_QUIZ_BONUS = 20;
let v22Quiz = null; // { qs, i, ok, picked }

function v22Rng(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  return function () {
    h += 0x6D2B79F5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function v22Pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function v22Shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function v22Options(rng, right, pool) {
  const wrong = v22Shuffle(rng, pool.filter(function (x) { return String(x) !== String(right); })).slice(0, 3);
  return v22Shuffle(rng, [right].concat(wrong)).map(String);
}

function v22MakeQuiz(day) {
  const rng = v22Rng("accurant-" + day);
  const chars = v22EnChars().filter(function (c) { return c.skills && c.skills.length; });
  const makers = [
    function () { // ramuan untuk siapa
      const k = v22Pick(rng, POTION_KIND_ORDER), d = POTION_KINDS[k];
      return { q: "Ramuan " + d.name + " sebaiknya dipakai ke siapa?", opts: ["Teman sendiri", "Musuh"], a: d.side === "enemy" ? "Musuh" : "Teman sendiri", why: d.name + " adalah ramuan " + (d.side === "enemy" ? "jahat: lempar ke musuh." : "baik: berikan ke temanmu.") };
    },
    function () { // pemilik skill
      const c = v22Pick(rng, chars), sk = v22Pick(rng, c.skills);
      return { q: "Skill \"" + sk.name + "\" milik siapa?", opts: v22Options(rng, c.name, chars.map(function (x) { return x.name; })), a: c.name, why: sk.name + " adalah skill " + c.name + "." };
    },
    function () { // pangkat dari level
      const lv = 1 + Math.floor(rng() * 30), r = v20Rank(lv);
      return { q: "Pemain Level " + lv + " berpangkat apa?", opts: v22Options(rng, r.name, V20_RANKS.map(function (x) { return x.name; })), a: r.name, why: "Tiap pangkat berisi " + V20_LEVELS_PER_RANK + " level. Level " + lv + " = " + r.name + "." };
    },
    function () { // biaya mana
      const c = v22Pick(rng, chars), sk = v22Pick(rng, c.skills.filter(function (s) { return s.manaCost; }).concat(c.skills[0]));
      const v = sk.manaCost || 0;
      const pool = [v + 10, v + 25, Math.max(5, v - 15), v + 40, Math.max(5, v - 30), v * 2];
      return { q: "Berapa mana skill \"" + sk.name + "\" (" + c.name + ")?", opts: v22Options(rng, v, pool), a: String(v), why: sk.name + " memakai " + v + " mana." };
    },
    function () { // HP maksimal
      const c = v22Pick(rng, chars), v = c.maxHP;
      const pool = [v + 50, v + 100, v - 50, v - 100, v + 150, v - 150].filter(function (x) { return x > 0; });
      return { q: "Berapa HP maksimal " + c.name + "?", opts: v22Options(rng, v, pool), a: String(v), why: c.name + " punya " + v + " HP." };
    }
  ];
  const order = v22Shuffle(rng, makers.map(function (m, i) { return i; })).slice(0, 3);
  return order.map(function (i) { return makers[i](); });
}

function v22DrawKuis(body) {
  body.innerHTML = "";
  const wrap = v20El("div", "qz-wrap");
  const today = v22Today();
  const head = v20El("div", "qz-head");
  head.appendChild(v20El("div", "qz-title", "❓ Kuis Harian"));
  head.appendChild(v20El("div", "qz-sub", "3 soal tiap hari · +" + V22_QUIZ_COIN + " koin per jawaban benar · bonus +" + V22_QUIZ_BONUS + " kalau benar semua"));
  wrap.appendChild(head);

  if (v20State.quiz.last === today && !(v22Quiz && v22Quiz.day === today && v22Quiz.i < v22Quiz.qs.length)) {
    const done = v20El("div", "qz-done");
    done.appendChild(v20El("div", "qz-big", v22Quiz && v22Quiz.day === today ? "Benar " + v22Quiz.ok + " dari " + v22Quiz.qs.length : "Kuis hari ini selesai"));
    done.appendChild(v20El("p", "", "Kembali besok untuk soal baru."));
    done.appendChild(v20El("p", "qz-total", "Total jawaban benar: " + v20State.quiz.ok + " dari " + v20State.quiz.total));
    wrap.appendChild(done);
    body.appendChild(wrap);
    return;
  }
  if (!v22Quiz || v22Quiz.day !== today) v22Quiz = { day: today, qs: v22MakeQuiz(today), i: 0, ok: 0 };
  const q = v22Quiz.qs[v22Quiz.i];
  const card = v20El("div", "qz-card");
  card.appendChild(v20El("div", "qz-n", "Soal " + (v22Quiz.i + 1) + " dari " + v22Quiz.qs.length));
  card.appendChild(v20El("div", "qz-q", q.q));
  const opts = v20El("div", "qz-opts" + (q.opts.length === 2 ? " two" : ""));
  const why = v20El("p", "qz-why");
  q.opts.forEach(function (o) {
    const b = v22Btn("qz-opt", o, function () {
      if (opts.classList.contains("answered")) return;
      opts.classList.add("answered");
      const right = o === q.a;
      if (v20State.quiz.last !== today) { v20State.quiz.last = today; } // sudah mulai: tidak bisa diulang
      v20State.quiz.total += 1;
      if (right) { v20State.quiz.ok += 1; v22Quiz.ok += 1; v22AddCoins(V22_QUIZ_COIN); } else v22Save();
      opts.querySelectorAll(".qz-opt").forEach(function (x) {
        if (x.textContent === q.a) x.classList.add("right");
        else if (x === b) x.classList.add("wrong");
      });
      why.textContent = (right ? "Benar! +" + V22_QUIZ_COIN + " koin. " : "Kurang tepat. ") + q.why;
      why.className = "qz-why " + (right ? "ok" : "bad");
      const last = v22Quiz.i === v22Quiz.qs.length - 1;
      const next = v22Btn("qz-next", last ? "Lihat hasil" : "Soal berikutnya ›", function () {
        v22Quiz.i += 1;
        if (last && v22Quiz.ok === v22Quiz.qs.length) { v22AddCoins(V22_QUIZ_BONUS); v20Toast("Sempurna! Bonus +" + V22_QUIZ_BONUS + " koin."); }
        v22DrawKuis(body);
      });
      card.appendChild(next);
    });
    opts.appendChild(b);
  });
  card.appendChild(opts);
  card.appendChild(why);
  wrap.appendChild(card);
  body.appendChild(wrap);
}


/* ---------- 8. Pertempuran ---------- */
// 8a. Bar keterangan (log) disembunyikan lewat css/v22.css; tulisan damage & efek sudah cukup.

// 8b. Berlatih & Tutorial: karakter berdiri di tanah gambar latar (titik kaki dalam % gambar).
const V22_TRAIN_RATIO = 2520 / 1069;
function v22TrainRatio() { return V22_TRAIN_RATIO; } // semua latar latihan 21:9
const V22_GROUND = {
  arena: { 1: [[25, 87]], 2: [[31, 81], [15, 92]] }, // arena-latih-1/2 (Berlatih, tutorial 3-4)
  dummy: { 1: [[22, 87]], 2: [[28, 81], [16, 92]] }  // tut-boneka3/5 (tutorial 1-2): pemain di lingkaran sihir kiri
};

function v22GroundSpots(team, n) {
  const bg = document.body.dataset.trainBg || "arena1";
  const set = (bg === "dummy3" || bg === "dummy5") ? V22_GROUND.dummy : V22_GROUND.arena;
  const spots = set[n] || null;
  if (!spots) return null;
  return team === "enemy" ? spots.map(function (p) { return [100 - p[0], p[1]]; }) : spots;
}

function v22ClearGround(el) {
  el.classList.remove("v22-ground");
  el.style.left = ""; el.style.top = "";
}

function v22PlaceGround(team) {
  const box = document.getElementById(team === "player" ? "player-slots" : "enemy-slots");
  if (!box) return;
  const els = Array.prototype.slice.call(box.querySelectorAll(".fighter")).filter(function (el) { return !el.classList.contains("tut-pin"); });
  const W = window.innerWidth, H = window.innerHeight;
  const on = document.body.classList.contains("v20-train") && W > H && els.length > 0 &&
    !(team === "enemy" && document.body.classList.contains("tut-pinned"));
  const spots = on ? v22GroundSpots(team, els.length) : null;
  if (!spots) { els.forEach(v22ClearGround); return; }
  // latar "cover" (css/v20.css): arena di tengah, latar boneka tutorial rata kanan
  const bg = document.body.dataset.trainBg || "arena1";
  const ratio = v22TrainRatio(bg), dispW = Math.max(W, H * ratio), dispH = dispW / ratio;
  const offX = (bg === "dummy3" || bg === "dummy5") ? W - dispW : (W - dispW) / 2, offY = (H - dispH) / 2;
  const maxY = H * 0.94; // bagian bawah gambar bisa terpotong: kaki tetap di dalam layar
  els.forEach(function (el, i) {
    const fig = el.querySelector(".fh-fig");
    if (!fig) return;
    el.classList.add("v22-ground");
    el.classList.toggle("v22-back", i === 0 && els.length > 1);
    el.style.left = "0px"; el.style.top = "0px";
    const r = fig.getBoundingClientRect();
    const x = offX + spots[i][0] / 100 * dispW, y = Math.min(maxY, offY + spots[i][1] / 100 * dispH);
    el.style.left = Math.round(x - (r.left + r.width / 2)) + "px";
    el.style.top = Math.round(y - (r.top + r.height * 0.946)) + "px"; // kaki orang lidi di 87/92 tinggi gambar
  });
}

renderTeamSlots = (function (orig) { // fighters.js (+ tutorial.js)
  return function (team) {
    const r = orig.apply(this, arguments);
    v22PlaceGround(team);
    return r;
  };
})(renderTeamSlots);

let v22GroundTimer = null;
window.addEventListener("resize", function () {
  clearTimeout(v22GroundTimer);
  v22GroundTimer = setTimeout(function () { v22PlaceGround("player"); v22PlaceGround("enemy"); }, 140);
});

// 8c. Saat memilih sasaran di Berlatih/Tutorial, panel skill diperkecil supaya karakter di tanah terlihat.
showSkillPanel = (function (orig) { // mechanics.js (+ uiPatches.js, tutorial.js)
  return function () {
    const r = orig.apply(this, arguments);
    document.body.classList.toggle("v22-aiming", document.body.classList.contains("v20-train") && typeof pendingSkill !== "undefined" && !!pendingSkill);
    return r;
  };
})(showSkillPanel);
hideSkillPanel = (function (orig) { // battle.js (+ tutorial.js)
  return function () {
    document.body.classList.remove("v22-aiming");
    return orig.apply(this, arguments);
  };
})(hideSkillPanel);


/* ---------- 9. Tas: kotak item ---------- */
createItemTile = (function (orig) { // bag.js
  return function (item) {
    const tile = orig.apply(this, arguments);
    if (item && item.isPotion) {
      const def = (typeof POTION_KINDS !== "undefined" && POTION_KINDS[item.kind]) || {};
      tile.classList.add(def.side === "enemy" ? "tile-foe" : "tile-ally");
      if (item.form === "splash") tile.classList.add("tile-splash");
    } else if (item) {
      tile.classList.add("tile-art");
    }
    tile.title = item ? item.name : "";
    return tile;
  };
})(createItemTile);
