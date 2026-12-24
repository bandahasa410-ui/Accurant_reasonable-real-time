/* ============================================
   ACCURANT STAGE - DAFTAR.JS
   Halaman Daftar: 30 murid Akademi, dilihat dan DIBELI dengan koin (700-800).

     [ ALTAR MURID ]  [ Semua | Dimiliki | Belum ]  masukkan kode...
     [ potret besar]  [ kartu  kartu  kartu  kartu ]
     [ stat, skill ]  [ kartu  kartu  kartu  kartu ]  <- gulir ke bawah
     [ BELI / PAKAI]

   Warna panel mengikuti warna sihir murid yang dipilih (--mc).
   Harga & potret: stageMurid.js. Kepemilikan: unlocks.js + account.js.
   Gaya: css/daftar.css.
   ============================================ */

const DAFTAR_TABS = [
  { key: "all", label: "Semua" },
  { key: "own", label: "Dimiliki" },
  { key: "new", label: "Belum dimiliki" }
];
// enter = animasi masuk, hanya saat halaman baru dibuka / ganti tab (tidak saat mengetuk kartu)
const dfState = { tab: "all", selected: null, enter: true, armed: false };
let dfArmTimer = null;

function openDaftar(id) { // main.js
  dfState.enter = true;
  if (id) dfState.selected = id;
  updateAccountBar(); // account.js: koin
  renderDaftarScreen();
}

function dfMurid() { return CHARACTER_DATABASE.filter(function (c) { return c.elite && c.potret; }); }

function dfList() {
  return dfMurid().filter(function (c) {
    return dfState.tab === "all" || (dfState.tab === "own") === isMuridOwned(c.id); // unlocks.js
  });
}

function dfPotret(c, cls) {
  const img = new Image();
  img.src = c.potret;
  img.alt = "";
  img.draggable = false;
  img.className = cls;
  return img;
}

function dfDisarm() {
  clearTimeout(dfArmTimer);
  dfState.armed = false;
}

/* ---------- Altar kiri: murid terpilih ---------- */
function dfAltar(c) {
  const el = scEl("section", "df-altar"); // showcase.js
  el.style.setProperty("--mc", c.warna);

  const stage = scEl("div", "df-stage");
  stage.appendChild(scEl("span", "df-halo"));
  stage.appendChild(dfPotret(c, "df-hero"));
  stage.appendChild(scEl("span", "df-stone"));
  const head = scEl("div", "df-head");
  head.appendChild(scEl("span", "df-peran", c.peran));
  head.appendChild(scEl("h3", "df-name", c.name));
  head.appendChild(scEl("span", "df-sihir", c.role));
  stage.appendChild(head);
  el.appendChild(stage);

  const info = scEl("div", "df-info");
  SHOWCASE_STATS.forEach(function (st) { // showcase.js
    const row = scEl("div", "df-stat df-" + st.key);
    row.appendChild(scEl("span", "df-stat-l", st.label));
    const bar = scEl("span", "df-bar"), fill = scEl("i", "");
    fill.style.width = Math.max(4, Math.round(c[st.key] / statMax(st.key) * 100)) + "%";
    bar.appendChild(fill);
    row.appendChild(bar);
    row.appendChild(scEl("b", "", String(c[st.key])));
    info.appendChild(row);
  });
  c.skills.forEach(function (s, i) {
    const b = scEl("button", "df-skill");
    b.type = "button";
    b.appendChild(scEl("span", "df-skill-n", String(i + 1)));
    b.appendChild(scEl("span", "df-skill-t", s.name));
    b.appendChild(scEl("span", "df-skill-m", stageSkillMeta(s))); // stageMurid.js
    b.appendChild(scEl("span", "df-skill-d", s.description));
    b.addEventListener("click", function () { b.classList.toggle("open"); });
    info.appendChild(b);
  });
  el.appendChild(info);
  el.appendChild(dfAction(c));
  return el;
}

/** Tombol bawah altar: pakai murid ini, atau beli (dua ketukan supaya koin tidak terpakai tanpa sengaja). */
function dfAction(c) {
  const b = scEl("button", "df-act");
  b.type = "button";
  const id = c.id.replace("char_", "");
  if (isMuridOwned(c.id)) {
    const used = rtMuridId() === id; // realtime.js
    b.classList.add(used ? "used" : "use");
    b.textContent = used ? "✓ Sedang dipakai" : "Pakai " + c.name;
    b.disabled = used;
    b.addEventListener("click", function () { rtSetMurid(id); renderDaftarScreen(); });
    return b;
  }
  const kurang = c.price - playerAccount.coins;
  b.classList.add("buy");
  if (kurang > 0) {
    b.classList.add("poor");
    b.appendChild(createCoinLabel(c.price)); // emblems.js
    b.appendChild(scEl("small", "", "Kurang " + kurang + " koin"));
    b.addEventListener("click", function () { v20Toast("Koin kurang " + kurang + ". Menangkan duel, kalahkan monster di petualangan, atau ambil bonus harian di Kamar."); });
    return b;
  }
  if (dfState.armed) b.classList.add("armed");
  b.appendChild(scEl("span", "", dfState.armed ? "Ketuk lagi: beli " + c.name : "Beli"));
  b.appendChild(createCoinLabel(c.price));
  b.addEventListener("click", function () {
    if (!dfState.armed) {
      dfState.armed = true;
      clearTimeout(dfArmTimer);
      dfArmTimer = setTimeout(function () { dfState.armed = false; renderDaftarScreen(); }, 3500);
      renderDaftarScreen();
      return;
    }
    dfDisarm();
    if (!buyCharacter(c.id)) return; // shop.js
    rtSetMurid(id);
    renderDaftarScreen();
    dfCelebrate(c);
  });
  return b;
}

/** Perayaan setelah membeli: murid baru muncul besar di tengah, ketuk untuk menutup. */
function dfCelebrate(c) {
  const m = scEl("div", "df-join");
  m.style.setProperty("--mc", c.warna);
  m.appendChild(scEl("span", "df-join-rays"));
  m.appendChild(dfPotret(c, "df-join-img"));
  const t = scEl("div", "df-join-t");
  t.appendChild(scEl("small", "", "Murid baru bergabung"));
  t.appendChild(scEl("b", "", c.name));
  t.appendChild(scEl("span", "", c.role));
  m.appendChild(t);
  const close = function () { m.classList.add("out"); setTimeout(function () { m.remove(); }, 260); };
  m.addEventListener("click", close);
  document.body.appendChild(m);
  setTimeout(close, 3200);
}

/* ---------- Kartu ---------- */
function dfCard(c, i) {
  const owned = isMuridOwned(c.id), sel = c.id === dfState.selected;
  const b = scEl("button", "df-card" + (sel ? " sel" : "") + (owned ? " own" : ""));
  b.type = "button";
  b.style.setProperty("--mc", c.warna);
  b.style.setProperty("--i", String(Math.min(i, 14)));
  b.appendChild(scEl("span", "df-card-glow"));
  b.appendChild(dfPotret(c, "df-card-img"));
  const foot = scEl("span", "df-card-foot");
  foot.appendChild(scEl("b", "", c.name));
  foot.appendChild(scEl("small", "", c.role));
  b.appendChild(foot);
  const tag = scEl("span", "df-tag");
  if (owned) tag.textContent = rtMuridId() === c.id.replace("char_", "") ? "Dipakai" : "Dimiliki";
  else tag.appendChild(createCoinLabel(c.price));
  b.appendChild(tag);
  b.addEventListener("click", function () {
    if (dfState.selected === c.id) return;
    dfDisarm();
    dfState.selected = c.id;
    renderDaftarScreen();
  });
  return b;
}

/** Menggambar ulang halaman Daftar. */
function renderDaftarScreen() {
  const box = document.getElementById("daftar-list");
  if (!box) return;
  const old = box.querySelector(".df-grid"), keep = old && !dfState.enter ? old.scrollTop : 0;
  const list = dfList(), semua = dfMurid();
  let sel = semua.find(function (c) { return c.id === dfState.selected; });
  if (!sel) sel = semua.find(function (c) { return c.id === "char_" + rtMuridId(); }) || semua[0];
  dfState.selected = sel.id;

  box.innerHTML = "";
  const root = scEl("div", "df-root" + (dfState.enter ? " enter" : ""));
  dfState.enter = false;
  root.appendChild(dfAltar(sel));

  const right = scEl("section", "df-right");
  const bar = scEl("div", "df-tabs");
  DAFTAR_TABS.forEach(function (t) {
    const n = t.key === "all" ? semua.length : semua.filter(function (c) { return (t.key === "own") === isMuridOwned(c.id); }).length;
    const b = scEl("button", "df-tab" + (t.key === dfState.tab ? " on" : ""), t.label);
    b.type = "button";
    b.appendChild(scEl("i", "", String(n)));
    b.addEventListener("click", function () { dfDisarm(); dfState.tab = t.key; dfState.enter = true; renderDaftarScreen(); });
    bar.appendChild(b);
  });
  const kode = scEl("button", "df-kode", "masukkan kode...");
  kode.type = "button";
  kode.addEventListener("click", openKode); // kode.js
  bar.appendChild(kode);
  right.appendChild(bar);

  const grid = scEl("div", "df-grid");
  list.forEach(function (c, i) { grid.appendChild(dfCard(c, i)); });
  if (!list.length) grid.appendChild(scEl("p", "df-empty", dfState.tab === "new" ? "Semua murid sudah kamu miliki." : "Belum ada murid."));
  right.appendChild(grid);
  root.appendChild(right);
  box.appendChild(root);
  grid.scrollTop = keep;
}
