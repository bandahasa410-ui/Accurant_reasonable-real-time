/* ============================================
   ACCURANT STAGE - PETUALANG.JS
   Halaman Berpetualang: pilih murid, lihat progres, lalu masuk mode petualangan 3D
   (arena3d/petualang/). Menggantikan halaman "Sabar, guild-mu belum ada" di v20.js.
   Simpanan petualangan dibaca & ditulis oleh arena3d/petualang/progres.js.
   Dimuat setelah realtime.js.
   ============================================ */

const PETUALANG_KEY = "accurant_stage_petualang";

/** Simpanan petualangan apa adanya, atau null. Isinya diperiksa lagi oleh progres.js saat dibuka. */
function petualangCadangan() {
  try {
    const d = JSON.parse(localStorage.getItem(PETUALANG_KEY));
    return d && typeof d === "object" ? d : null;
  } catch (e) { return null; }
}
function petualangPulihkan(data) {
  try { localStorage.setItem(PETUALANG_KEY, JSON.stringify(data)); } catch (e) { /* penyimpanan diblokir */ }
}

resetAllData = (function (orig) { // storage.js: Reset Data ikut menghapus petualangan
  return function () {
    try { localStorage.removeItem(PETUALANG_KEY); } catch (e) { /* abaikan */ }
    return orig.apply(this, arguments);
  };
})(resetAllData);

goToPetualang = function () { // v20.js
  const old = document.querySelector("#petualang-screen .pq-row");
  const keep = old ? old.scrollLeft : null;
  const s = v20Show("petualang-screen");
  s.innerHTML = "";
  s.appendChild(v20Scene(V20_VILLAGE.src, V20_VILLAGE.ratio, "pt-scene"));
  s.appendChild(v20El("div", "v20-vignette"));
  const top = v20El("div", "v20-topbar");
  top.appendChild(v20Back("Pergi", goToPergi));
  s.appendChild(top);

  const d = petualangCadangan();
  const card = v20El("div", "pt-card pq-card");
  card.appendChild(v20El("h2", "pt-title", "Desa Arunika · Pilih muridmu"));
  const row = v20El("div", "pq-row");
  const cur = rtMuridId(); // realtime.js
  let picked = null;
  rtMuridPilihan().forEach(function (m) {
    const b = v20El("button", "bt-char rt-murid" + (m.id === cur ? " picked" : ""));
    b.type = "button";
    b.style.setProperty("--rt-c", m.warna);
    const p = v20El("span", "char-portrait bt-char-portrait");
    setPortrait(p, rtCharOf(m));
    b.appendChild(p);
    b.appendChild(v20El("span", "bt-char-name", m.nama));
    b.appendChild(v20El("span", "bt-char-rank", m.sihir));
    if (!isMuridOwned(m.id)) { row.appendChild(rtLockCard(b, m)); return; } // unlocks.js: beli dulu di Daftar
    b.addEventListener("click", function () { if (m.id !== rtMuridId()) { rtSetMurid(m.id); goToPetualang(); } });
    if (m.id === cur) picked = b;
    row.appendChild(b);
  });
  card.appendChild(row);

  const me = rtMurid();
  const foot = v20El("div", "pq-foot");
  foot.appendChild(v20El("p", "pt-sub", me.nama + " · " + rtStatsText(me) + (d ? " · Petualang Lv. " + (Math.floor(Number(d.level)) || 1) : "")));
  const go = v20El("button", "bt-next", d ? "Lanjutkan" : "Mulai Petualangan");
  go.type = "button";
  go.addEventListener("click", function () { AccurantRealtime.open("petualang"); });
  foot.appendChild(go);
  card.appendChild(foot);
  s.appendChild(card);
  if (keep !== null) row.scrollLeft = keep;
  else if (picked) row.scrollLeft = picked.offsetLeft - row.clientWidth / 2;
};

