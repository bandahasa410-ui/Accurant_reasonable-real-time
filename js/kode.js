/* ============================================
   ACCURANT STAGE - KODE.JS
   Tombol kecil "masukkan kode..." di halaman Daftar (daftar.js), untuk admin:
   kode yang benar membuka semua murid dan memberi KODE_KOIN koin.

   Yang disimpan di sini hanya sidik jari kode (SHA-256), bukan kodenya, jadi
   kodenya tidak bisa dibaca dari sumber halaman. Mau ganti kode? Hitung SHA-256
   dari kode baru (huruf besar, tanpa strip/spasi) lalu ganti KODE_HASH.
   Catatan: progres game ada di browser pemain, jadi orang yang paham tetap bisa
   mengubah koinnya sendiri lewat alat pengembang browser.
   ============================================ */

const KODE_HASH = "95c482cf89c6cae7cc97e76bebebbc513bf50c0f1485e8ae88d2b27f948d773a";
const KODE_KOIN = 2000;

async function kodeBenar(teks) {
  const rapi = teks.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rapi));
  const hex = Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  return hex === KODE_HASH;
}

function pakaiKode() {
  CHARACTER_DATABASE.forEach(function (c) { if (!isMuridOwned(c.id)) ownedCharacterIds.push(c.id); }); // unlocks.js, account.js
  playerAccount.coins += KODE_KOIN;
  saveGame(); // storage.js
  updateAccountBar();
  renderDaftarScreen(); // daftar.js
}

function closeKode() {
  const m = document.querySelector(".kode-modal");
  if (m) m.remove();
}

function openKode() {
  closeKode();
  const m = v20El("div", "kode-modal"); // v20.js
  const f = v20El("form", "kode-box");
  const l = v20El("label", "", "Masukkan kode");
  l.htmlFor = "kode-input";
  const i = v20El("input");
  i.id = "kode-input"; i.type = "text"; i.maxLength = 40; i.autocomplete = "off"; i.autocapitalize = "characters"; i.spellcheck = false;
  const msg = v20El("p", "kode-msg");
  msg.setAttribute("role", "status");
  const row = v20El("div", "kode-row");
  const no = v22Btn("", "Tutup", closeKode); // v22.js
  const ok = v20El("button", "", "Pakai kode");
  ok.type = "submit";
  row.appendChild(no); row.appendChild(ok);
  [l, i, msg, row].forEach(function (n) { f.appendChild(n); });
  f.addEventListener("submit", async function (e) {
    e.preventDefault();
    if (ok.disabled || !i.value.trim()) return;
    ok.disabled = true;
    let benar = false;
    try { benar = await kodeBenar(i.value); }
    catch (err) { msg.textContent = "Browser ini tidak bisa memeriksa kode. Buka game lewat https."; ok.disabled = false; return; }
    ok.disabled = false;
    if (!benar) { msg.textContent = "Kode salah."; i.select(); return; }
    closeKode();
    pakaiKode();
    v20Toast("Kode diterima: semua murid terbuka, +" + KODE_KOIN + " koin.");
  });
  m.appendChild(f);
  m.addEventListener("click", function (e) { if (e.target === m) closeKode(); });
  document.body.appendChild(m);
  i.focus();
}
