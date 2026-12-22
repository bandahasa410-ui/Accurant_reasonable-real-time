/* ============================================
   ACCURANT STAGE - PEMBUKA.JS
   Layar pembukaan untuk pemain baru (belum punya murid):
   1. "Selamat datang di Accurant..." + petunjuk singkat
   2. "Pilih karaktermu": 3 kartu (Rey, Eric, Steven), pilih satu gratis
   Murid lain dibeli dengan koin di halaman Daftar (daftar.js).
   Muncul lagi setelah Reset Data (storage.js). Gaya: css/pembuka.css.
   ============================================ */

const PEMBUKA_BG = "assets/dunia/ruang-batu.jpg";       // sapaan: ruang batu berkabut
const PEMBUKA_BG_PILIH = "assets/dunia/pilih-tim.jpg"; // pilih karakter: gudang senjata Benteng Arena
const PEMBUKA_MURID = ["rey", "eric", "steven"];
const PEMBUKA_SAPA = "Selamat datang di Accurant...";
const PEMBUKA_PETUNJUK = [
  ["Bergerak", "Geser sisi kiri layar untuk berjalan. Kamera ikut di belakangmu."],
  ["Bertarung", "Ketuk SERANG atau skill untuk mengenai lawan terdekat. Tahan lalu geser untuk membidik sendiri."],
  ["Mengumpulkan", "Pakai koin untuk membeli murid lain di halaman Daftar."]
];

function openingIfNew() {
  if (ownedCharacterIds.length === 0) showOpening(); // account.js
}

function showOpening() {
  if (document.getElementById("pembuka")) return;
  const root = v20El("div", "pb"); // v20.js
  root.id = "pembuka";
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-label", "Selamat datang di Accurant");
  [["pb-bg", PEMBUKA_BG], ["pb-bg pilih", PEMBUKA_BG_PILIH]].forEach(function (x) {
    const bg = v20El("div", x[0]);
    bg.style.backgroundImage = "url('" + x[1] + "')";
    root.appendChild(bg);
  });
  root.appendChild(v20El("div", "pb-fog a"));
  root.appendChild(v20El("div", "pb-fog b"));
  const body = v20El("div", "pb-body");
  root.appendChild(body);
  document.body.appendChild(root);

  // Mulai setelah layar "Ketuk untuk masuk" (ambience.js) disentuh, supaya sapaannya tidak terlewat.
  const mulai = function () {
    if (!root.isConnected) return;
    if (document.querySelector(".start-splash")) { setTimeout(mulai, 150); return; }
    root.classList.add("on");
    pbSapa(body);
  };
  setTimeout(mulai, 500);
}

/* ---------- 1. Sapaan & petunjuk ---------- */
function pbSapa(body) {
  body.innerHTML = "";
  const w = v20El("div", "pb-sapa");
  const h = v20El("h2", "pb-title");
  h.setAttribute("aria-label", PEMBUKA_SAPA);
  Array.from(PEMBUKA_SAPA).forEach(function (ch, i) { // huruf muncul satu per satu
    const s = v20El("span", "", ch);
    s.setAttribute("aria-hidden", "true");
    s.style.setProperty("--i", String(i));
    h.appendChild(s);
  });
  w.appendChild(h);
  const ul = v20El("ul", "pb-tips");
  PEMBUKA_PETUNJUK.forEach(function (p, i) {
    const li = v20El("li");
    li.style.setProperty("--i", String(i));
    li.appendChild(v20El("b", "", p[0]));
    li.appendChild(v20El("span", "", p[1]));
    ul.appendChild(li);
  });
  w.appendChild(ul);
  const go = v22Btn("pb-go", "Pilih karaktermu", function (e) { e.stopPropagation(); pbPilih(body); }); // v22.js
  w.appendChild(go);
  // ketuk di mana saja: langsung tampil semua
  body.onclick = function () { w.classList.add("skip"); };
  body.appendChild(w);
}

/* ---------- 2. Pilih karakter ---------- */
function pbPilih(body) {
  document.getElementById("pembuka").classList.add("pilih"); // latar berganti ke gudang senjata
  body.onclick = null;
  body.innerHTML = "";
  const w = v20El("div", "pb-pilih");
  w.appendChild(v20El("h2", "pb-title small", "Pilih karaktermu"));
  const row = v20El("div", "pb-cards");
  const go = v22Btn("pb-go", "Ketuk salah satu kartu", null);
  go.disabled = true;
  let pick = null;
  PEMBUKA_MURID.forEach(function (id, i) {
    const m = rtMurid(id), c = rtCharOf(m); // realtime.js
    const k = v22Btn("pb-card", null, function () {
      pick = m;
      row.querySelectorAll(".pb-card").forEach(function (x) {
        x.classList.toggle("sel", x === k);
        x.setAttribute("aria-pressed", String(x === k));
      });
      row.classList.add("picked");
      go.disabled = false;
      go.textContent = "Mulai bersama " + m.nama;
    });
    k.style.setProperty("--mc", m.warna);
    k.style.setProperty("--i", String(i));
    k.style.setProperty("--dx", (1 - i) * 100 + "%"); // mulai bertumpuk di tengah
    k.setAttribute("aria-pressed", "false");
    k.appendChild(v20El("span", "pb-glow"));
    const img = new Image();
    img.src = c.image; img.alt = ""; img.className = "pb-img"; img.draggable = false;
    k.appendChild(img);
    const t = v20El("span", "pb-ct");
    t.appendChild(v20El("b", "", m.nama));
    t.appendChild(v20El("em", "", m.sihir + " · " + m.peran));
    t.appendChild(v20El("small", "", "HP " + m.hp + "  MP " + m.mp));
    k.appendChild(t);
    k.appendChild(v20El("span", "pb-back")); // punggung kartu (lambang Accurant), terlihat sebelum kartu berbalik
    row.appendChild(k);
  });
  w.appendChild(row);
  go.addEventListener("click", function () { if (pick) pbSelesai(pick); });
  w.appendChild(go);
  body.appendChild(w);
}

function pbSelesai(m) {
  if (!isMuridOwned(m.id)) ownedCharacterIds.push("char_" + m.id); // unlocks.js, account.js
  rtSetMurid(m.id);
  saveGame(); // storage.js
  goToHomeScreen(); // main.js
  const root = document.getElementById("pembuka");
  root.classList.add("out");
  setTimeout(function () { root.remove(); v20Toast(m.nama + " siap bertarung. Coba dulu di Masuk › Ruang Pelatihan."); }, 700);
}

openingIfNew();
