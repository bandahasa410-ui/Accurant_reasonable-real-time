/* ============================================
   ACCURANT STAGE - SETELAN.JS
   Isi halaman Setelan (selain musik, yang diurus ambience.js):
   - Layar & data : layar penuh, cadangan / reset data
   - Arena 3D     : kualitas gambar, kamera, ukuran tombol, penghitung FPS
   Disimpan di HP ini saja (localStorage). Setelan arena dikirim lewat alamat
   iframe saat arena dibuka (setelanArena, dipakai realtime.js) dan dibaca di
   arena3d/main.js. Gaya: css/setelan.css.
   ============================================ */

const SETELAN_KEY = "accurant_stage_setelan";
const SETELAN_AWAL = { gambar: "seimbang", kamera: true, geser: 100, tombol: "normal", fps: false };
const SETELAN_ARENA = [
  { key: "gambar", label: "Kualitas gambar", ket: "Hemat: lebih lancar, tanpa bayangan. Tajam: untuk HP kuat.", pilih: [["hemat", "Hemat"], ["seimbang", "Seimbang"], ["tajam", "Tajam"]] },
  { key: "kamera", label: "Kamera ikut murid", ket: "Kalau mati, kamera hanya berputar saat layar digeser." },
  { key: "geser", label: "Kecepatan geser kamera", min: 50, max: 200, step: 10 },
  { key: "tombol", label: "Ukuran tombol", ket: "SERANG, skill, LOMPAT, dan LARI.", pilih: [["kecil", "Kecil"], ["normal", "Normal"], ["besar", "Besar"]] },
  { key: "fps", label: "Tampilkan FPS", ket: "Angka kelancaran gambar di bawah layar arena." }
];

const setelan = (function () {
  const s = Object.assign({}, SETELAN_AWAL);
  try {
    const simpan = JSON.parse(localStorage.getItem(SETELAN_KEY) || "null") || {};
    SETELAN_ARENA.forEach(function (d) { // hanya nilai yang masih dikenal
      const v = simpan[d.key];
      if (d.pilih ? d.pilih.some(function (p) { return p[0] === v; }) : d.max ? v >= d.min && v <= d.max : typeof v === "boolean") s[d.key] = v;
    });
  } catch (e) { /* pakai bawaan */ }
  return s;
})();

function setelanSet(key, v) {
  setelan[key] = v;
  try { localStorage.setItem(SETELAN_KEY, JSON.stringify(setelan)); } catch (e) { /* penyimpanan diblokir: berlaku sampai game ditutup */ }
}

/** Tambahan alamat iframe arena; kosong kalau semua masih bawaan. */
function setelanArena() {
  return (setelan.gambar !== "seimbang" ? "&gambar=" + setelan.gambar : "") +
    (setelan.kamera ? "" : "&kamera=0") +
    (setelan.geser !== 100 ? "&geser=" + setelan.geser / 100 : "") +
    (setelan.tombol !== "normal" ? "&tombol=" + setelan.tombol : "") +
    (setelan.fps ? "&fps=1" : "");
}

/* ---------- Tampilan ---------- */
function stBaris(label, ket, kontrol) {
  const r = v20El("div", "settings-row"); // v20.js
  const t = v20El("div", "st-teks");
  t.appendChild(v20El("span", "settings-label", label));
  if (ket) t.appendChild(v20El("small", "", ket));
  r.appendChild(t);
  r.appendChild(kontrol);
  return r;
}

function stToggle(label, on, ubah) {
  const b = v22Btn("settings-toggle" + (on ? "" : " is-off"), on ? "Nyala" : "Mati", ubah); // v22.js
  b.setAttribute("aria-label", label);
  b.setAttribute("aria-pressed", String(on));
  return b;
}

function stKontrol(d) {
  const v = setelan[d.key];
  if (d.pilih) {
    const g = v20El("div", "st-pilih");
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", d.label);
    d.pilih.forEach(function (p) {
      const b = v22Btn(p[0] === v ? "on" : "", p[1], function () { setelanSet(d.key, p[0]); renderSetelan(); });
      b.setAttribute("aria-pressed", String(p[0] === v));
      g.appendChild(b);
    });
    return g;
  }
  if (d.max) {
    const w = v20El("div", "st-geser"), i = document.createElement("input"), n = v20El("b", "", v + "%");
    i.type = "range"; i.className = "settings-range"; i.min = d.min; i.max = d.max; i.step = d.step; i.value = v;
    i.setAttribute("aria-label", d.label);
    i.addEventListener("input", function () { setelanSet(d.key, Number(i.value)); n.textContent = i.value + "%"; });
    w.appendChild(i); w.appendChild(n);
    return w;
  }
  return stToggle(d.label, v, function () { setelanSet(d.key, !setelan[d.key]); renderSetelan(); });
}

function renderSetelan() {
  const arena = document.getElementById("st-arena"), umum = document.getElementById("st-umum");
  arena.innerHTML = ""; umum.innerHTML = "";
  SETELAN_ARENA.forEach(function (d) { arena.appendChild(stBaris(d.label, d.ket, stKontrol(d))); });

  if (document.fullscreenEnabled) { // iPhone tidak mengizinkan: baris ini tidak ditampilkan
    umum.appendChild(stBaris("Layar penuh", "", stToggle("Layar penuh", !!document.fullscreenElement, function () {
      const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      if (p && p.catch) p.catch(function () { v20Toast("Browser ini menolak layar penuh."); });
    })));
  }
  umum.appendChild(stBaris("Data permainan", "Kode cadangan, muat, atau reset.", v22Btn("settings-toggle", "Buka", goToDataScreen))); // main.js
  umum.appendChild(stBaris("Setelan awal", "Setelan arena kembali seperti semula.", v22Btn("settings-toggle", "Kembalikan", function () {
    Object.keys(SETELAN_AWAL).forEach(function (k) { setelanSet(k, SETELAN_AWAL[k]); });
    renderSetelan();
    v20Toast("Setelan arena kembali ke awal.");
  })));
  document.getElementById("st-note").textContent = "Setelan arena berlaku saat masuk arena berikutnya.";
}

document.addEventListener("fullscreenchange", renderSetelan);
renderSetelan();
