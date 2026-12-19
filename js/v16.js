/* ============================================
   ACCURANT - V16.JS
   Tampilan baru v16 (dimuat setelah shopHub.js):
   1. Profil beranda: gelar pemain menurut level akun.
   2. Toko: menu awal berisi 2 pintu (Toko Ramuan, Toko Artefak).
   3. Toko Ramuan: 2 bar (Ramuan Jadi di kiri, Racik Ramuan di kanan).
   4. Ramuan Jadi: panel ramuan di atas latar buram + lambang alat seduh.
   5. Racik Ramuan: fitur lama (shopHub.js) dengan bingkai baru.
   Gaya ada di css/v16.css.
   ============================================ */

/* ---------- 1. Gelar pemain ---------- */
const PLAYER_TITLES = [
  { from: 30, name: "Legenda" },
  { from: 20, name: "Komandan" },
  { from: 15, name: "Veteran" },
  { from: 10, name: "Kesatria" },
  { from: 5,  name: "Kesatria Muda" },
  { from: 1,  name: "Pengembara" }
];

function playerTitle(level) {
  for (let i = 0; i < PLAYER_TITLES.length; i++) {
    if (level >= PLAYER_TITLES[i].from) return PLAYER_TITLES[i].name;
  }
  return PLAYER_TITLES[PLAYER_TITLES.length - 1].name;
}

updateAccountBar = (function (orig) { // account.js (+ unlocks.js)
  return function () {
    const r = orig.apply(this, arguments);
    const t = document.getElementById("profile-title");
    if (t) t.textContent = playerTitle(playerAccount.level);
    const btn = document.getElementById("avatar-btn");
    if (btn) btn.classList.toggle("has-photo", !!playerAccount.avatar);
    return r;
  };
})(updateAccountBar);
updateAccountBar();

/* ---------- alat bantu kecil ---------- */
function v16El(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

/** Kartu pintu besar (dipakai di Toko & Toko Ramuan). */
function v16Door(opts) {
  const b = v16El("button", "v16-door " + (opts.cls || ""));
  b.style.setProperty("--i", String(opts.i || 0));
  const icon = v16El("span", "v16-door-icon");
  if (typeof opts.icon === "string") icon.textContent = opts.icon; else icon.appendChild(opts.icon);
  b.appendChild(icon);
  const txt = v16El("span", "v16-door-text");
  txt.appendChild(v16El("span", "v16-door-label", opts.label));
  txt.appendChild(v16El("span", "v16-door-sub", opts.sub));
  b.appendChild(txt);
  b.appendChild(v16El("span", "v16-door-go", "›"));
  b.addEventListener("click", opts.onClick);
  return b;
}

/* ---------- 2. Toko: menu awal ---------- */
renderShopHub = function (list) { // shop.js memanggil ini untuk shopView "hub"
  const wrap = v16El("div", "v16-shop-hub");
  const head = v16El("div", "v16-head");
  head.appendChild(v16El("div", "v16-kicker", "Pasar Katedral"));
  head.appendChild(v16El("h2", "v16-title", "Toko"));
  wrap.appendChild(head);

  const doors = v16El("div", "v16-doors");
  doors.appendChild(v16Door({
    i: 0, cls: "door-potion", label: "Toko Ramuan", sub: "Ramuan jadi & racik ramuan sendiri",
    icon: createPotionImg("heal", "drink", "v16-door-potion"), // bag.js
    onClick: function () { openShopView("potion"); }
  }));
  doors.appendChild(v16Door({
    i: 1, cls: "door-artifact", label: "Toko Artefak", sub: "Mantra & benda sihir untuk bertarung",
    icon: "🗡️",
    onClick: function () { openShopView("artifact"); }
  }));
  wrap.appendChild(doors);
  list.appendChild(wrap);
};

/* ---------- 3. Toko Ramuan: dua bar ---------- */
function renderPotionShopMenu(list) {
  const wrap = v16El("div", "v16-potion-menu");
  const head = v16El("div", "v16-head");
  head.appendChild(v16El("div", "v16-kicker", "Ruang Alkemis"));
  head.appendChild(v16El("h2", "v16-title", "Toko Ramuan"));
  wrap.appendChild(head);

  const bars = v16El("div", "v16-bars");
  bars.appendChild(v16Door({
    i: 0, cls: "bar-ready", label: "Ramuan Jadi", sub: "Beli ramuan siap pakai, Tahap I sampai III",
    icon: createPotionImg("mana", "drink", "v16-door-potion"),
    onClick: function () { openShopView("ready"); }
  }));
  bars.appendChild(v16Door({
    i: 1, cls: "bar-craft", label: "Racik Ramuan", sub: "Naikkan tahap & ubah jadi ramuan lempar",
    icon: createPotionImg("strength", "splash", "v16-door-potion"),
    onClick: function () { openShopView("craft"); }
  }));
  wrap.appendChild(bars);
  list.appendChild(wrap);
}

/* ---------- 4. Ramuan Jadi ---------- */
function v16BrewIcon(cls) {
  const img = new Image();
  img.src = "assets/bg/alat-seduh.svg"; // lambang alat seduh (pixel art buatan sendiri)
  img.alt = "";
  img.className = cls;
  img.draggable = false;
  return img;
}

function renderReadyPotionView(list) {
  const wrap = v16El("div", "v16-ready");
  const panel = shPotionPanel(); // shopHub.js (tab Minum/Lempar + Tahap, kisi kartu)
  // Judul memakai lambang alat seduh, bukan emoji
  const title = panel.querySelector(".sh-title");
  if (title) {
    title.textContent = "";
    title.appendChild(v16BrewIcon("v16-ready-ic"));
    title.appendChild(document.createTextNode("Ramuan Jadi"));
  }
  // Lambang alat seduh besar & samar di dalam panel (filter)
  panel.insertBefore(v16El("div", "v16-ready-mark"), panel.firstChild);
  wrap.appendChild(panel);
  list.appendChild(wrap);
}

/* ---------- 5. Racik Ramuan: fitur lama, bingkai baru ---------- */
renderCraftView = (function (orig) { // shopHub.js
  return function (root) {
    const frame = v16El("div", "v16-craft");
    orig(frame);
    root.appendChild(frame);
  };
})(renderCraftView);
