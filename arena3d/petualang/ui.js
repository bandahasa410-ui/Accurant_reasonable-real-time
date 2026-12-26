/* TAMPILAN mode petualangan: misi, penunjuk arah, tombol aksi, dialog, tas, layar tumbang. */
import {buatKompas} from "./kompas.js";
import { gambarPeta } from "./peta.js";
import { ITEM } from "./data/item.js";

const CSS = `
#pKompas { position:fixed; top:max(4px,env(safe-area-inset-top)); left:50%; transform:translateX(-50%);
 width:min(40vw,580px); height:auto; z-index:2; pointer-events:none; filter:drop-shadow(0 2px 3px #100802a6) }
body.portrait #pKompas, body.pJeda #pKompas { display:none }
@media(max-width:1080px){
 #title { display:none }
 body.embed #mStat { width:min(210px,calc(30vw - 118px));top:max(7px,env(safe-area-inset-top)) }
 body.embed #pLv { top:calc(max(7px,env(safe-area-inset-top)) + 55px) }
 #mStat { width:27vw; top:max(7px,env(safe-area-inset-top)) }
}
@media(max-width:765px){
 body.embed #mStat {left:max(10px,env(safe-area-inset-left));top:48px;width:27vw}
 body.embed #pLv {left:max(10px,env(safe-area-inset-left));top:102px}
 #tools #btnRig, #tools #btnSlow {display:none}
}

.pTag.tempat { font: bold 13px Georgia, serif; color: #ffeac1; background: #271d15de; border: 1px solid #ad8c54; border-radius: 4px; padding: 3px 7px; }
#pPeta { top:50%; left:50%; transform: translate(-50%,-50%); padding:9px; max-height:96vh; box-sizing:border-box; }
#pPeta header { display:flex; align-items:center; justify-content:space-between; font:bold 14px Georgia; color:#ffe3ad; gap:12px; padding-bottom:6px; }
#pPeta canvas { position:static; display:block; height:min(70vh,78vw,490px); width:auto; margin:auto; }
#pPeta small { display:block; font-size:12px; margin-top:4px; text-align:center; color:#e8d5b5; }
@media(max-height:360px){ #pPeta canvas {height:61vh} }

#pMisi { position: fixed; z-index: 2; pointer-events: none; top: calc(max(8px, env(safe-area-inset-top)) + 50px); right: max(10px, env(safe-area-inset-right)); max-width: min(250px, 34vw); text-align: right; text-shadow: 0 1px 3px #000c; }
#pMisi b { display: block; font: 700 13px Georgia, "Times New Roman", serif; color: #f3e6c8; letter-spacing: .03em; }
#pMisi span { display: block; margin-top: 2px; font-size: 12px; line-height: 1.35; }
#pMisi .arah { color: #ffd98a; font-weight: 700; }
#pMisi .arah i { display: inline-block; font-style: normal; margin-right: 5px; }
#pLv { position: fixed; z-index: 2; pointer-events: none; top: calc(max(10px, env(safe-area-inset-top)) + 74px); left: max(12px, env(safe-area-inset-left)); font-size: 11.5px; color: #e9dcb8; text-shadow: 0 1px 3px #000c; }
body.embed #pLv { left: calc(max(10px, env(safe-area-inset-left)) + 96px); }
#pAksi { display: none; position: fixed; z-index: 4; left: 50%; bottom: 84px; transform: translateX(-50%); min-height: 44px; padding: 9px 20px; border-radius: 999px; border: 1px solid #f0d79a; background: rgba(60, 46, 22, .92); color: #fff2cc; font: 700 14px system-ui, sans-serif; touch-action: none; }
#pAksi.on { display: block; }
#pObat { position: fixed; z-index: 3; left: calc(max(22px, env(safe-area-inset-left)) + 70px); bottom: 128px; width: 54px; height: 54px; border-radius: 50%; border: 2px solid rgba(160, 230, 175, .6); background: radial-gradient(circle at 50% 38%, rgba(90, 150, 105, .55), rgba(18, 30, 22, .88) 72%); color: #eafff0; font: 800 10px system-ui, sans-serif; touch-action: none; }
#pObat.kosong { opacity: .45; }
#pKabar { position: fixed; z-index: 5; pointer-events: none; top: calc(max(10px, env(safe-area-inset-top)) + 93px); left: max(12px, env(safe-area-inset-left)); display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
body.embed #pKabar { left: calc(max(10px, env(safe-area-inset-left)) + 96px); }
#pBesar { position: fixed; z-index: 5; pointer-events: none; left: 50%; top: 17%; transform: translateX(-50%); }
#pKabar div { padding: 3px 10px; border-radius: 999px; background: rgba(14, 16, 26, .8); font-size: 12px; color: #eef0f6; white-space: nowrap; animation: pMasuk .2s ease-out; }
#pBesar div { white-space: nowrap; animation: pMasuk .2s ease-out; font: 800 25px Georgia, "Times New Roman", serif; color: #ffe08a; text-shadow: 0 0 16px rgba(255, 190, 90, .6), 0 2px 5px #000; }
@keyframes pMasuk { from { opacity: 0; translate: 0 8px; } }
.pPanel { display: none; position: fixed; z-index: 7; background: linear-gradient(180deg, rgba(34, 30, 40, .95), rgba(18, 16, 24, .95)); border: 1px solid rgba(201, 176, 122, .65); border-radius: 14px; box-shadow: 0 12px 34px rgba(0, 0, 0, .55); }
.pPanel.on { display: block; }
.pPanel button { min-height: 42px; padding: 8px 14px; border-radius: 9px; font: 700 13px system-ui, sans-serif; color: #eef0f6; background: rgba(48, 54, 72, .95); border: 1px solid rgba(170, 185, 220, .4); }
.pPanel button.utama { background: linear-gradient(180deg, #c9a24b, #8a6a24); border-color: #f0d79a; color: #1c1408; }
#pDialog { left: 50%; bottom: max(12px, env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(560px, 82vw); padding: 13px 16px; }
#pDialog b { font: 700 14px Georgia, "Times New Roman", serif; color: #f3e6c8; }
#pDialog p { margin: 5px 0 11px; font-size: 15px; line-height: 1.45; min-height: 2.9em; }
#pDialog .baris { display: flex; gap: 9px; justify-content: flex-end; flex-wrap: wrap; }
#pTas { left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(430px, 82vw); max-height: 82vh; padding: 13px 15px; box-sizing: border-box; }
#pTas.on { display: flex; flex-direction: column; }
#pTas header { display: flex; justify-content: space-between; align-items: center; font: 700 16px Georgia, "Times New Roman", serif; color: #f3e6c8; }
#pTas ul { list-style: none; margin: 9px 0 0; padding: 0; overflow-y: auto; touch-action: pan-y; }
#pTas li { display: flex; align-items: center; gap: 11px; padding: 7px 2px; border-top: 1px solid rgba(255, 255, 255, .09); }
#pTas li > span:first-child { font-size: 23px; }
#pTas li div { flex: 1; font-size: 13.5px; } #pTas li small { display: block; opacity: .75; font-size: 12px; }
#pTumbang { left: 50%; top: 48%; transform: translate(-50%, -50%); width: min(330px, 78vw); padding: 16px; text-align: center; }
#pTumbang b { font: 800 26px Georgia, "Times New Roman", serif; color: #ff9a86; } #pTumbang p { margin: 6px 0 13px; font-size: 13.5px; line-height: 1.4; }
.pTag { position: fixed; left: 0; top: 0; z-index: 1; pointer-events: none; text-align: center; font: 700 11px system-ui, sans-serif; color: #ffd8d0; text-shadow: 0 1px 3px #000; white-space: nowrap; will-change: transform; }
.pTag.npc { color: #ffe9b0; font-size: 12px; }
.pTag span { display: block; width: 58px; height: 5px; margin: 2px auto 0; border-radius: 4px; overflow: hidden; background: rgba(8, 10, 18, .75); border: 1px solid rgba(255, 255, 255, .25); }
.pTag.bos span { width: 110px; height: 7px; }
.pTag i { display: block; height: 100%; background: linear-gradient(180deg, #ff8a74, #b9342a); }
body.pJeda .sk, body.pJeda .mv, body.pJeda #shoot, body.pJeda #pAksi, body.pJeda #pObat, body.pJeda #joyHint { visibility: hidden; }
body.portrait #pMisi { top: calc(max(8px, env(safe-area-inset-top)) + 128px); }
`;

export function buatUI({ lokasi, aksi, obat, pakaiItem, bangun }) {
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const buat = (tag, id, cls, induk = document.body) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (tag === "button") e.type = "button"; induk.appendChild(e); return e; };
  const tekan = (el, fn) => el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(); });

  const misi = buat("div", "pMisi"), judul = buat("b", "", "", misi), isi = buat("span", "", "", misi), arah = buat("span", "", "arah", misi), panah = buat("i", "", "", arah), meter = document.createTextNode("");
  panah.textContent = "➤"; arah.appendChild(meter); arah.style.display = "none";
  const lv = buat("div", "pLv"), btnAksi = buat("button", "pAksi"), btnObat = buat("button", "pObat"), kabar = buat("div", "pKabar"), besarEl = buat("div", "pBesar");
  kabar.setAttribute("aria-live", "polite"); besarEl.setAttribute("aria-live", "polite");
  tekan(btnAksi, aksi); tekan(btnObat, obat);
  const btnTas = buat("button", "btnTas", "", document.getElementById("tools")); btnTas.textContent = "Tas";
  btnTas.addEventListener("click", () => (tas.classList.contains("on") ? tutupTas() : bukaTas()));

  const peta = buat("div","pPeta","pPanel"), ph=buat("header","","",peta);
  const namaPeta = buat("span","","",ph), kembaliPeta=buat("button","","",ph);
  kembaliPeta.textContent="Tutup";
  const kanvas=buat("canvas","","",peta); kanvas.width=484; kanvas.height=490;
  buat("small","","",peta).textContent="Titik merah menunjukkan posisimu";
  const btnPeta=buat("button","btnPeta","",document.getElementById("tools"));
  btnPeta.textContent="Peta";
  function tutupPeta() { peta.classList.remove("on"); jeda(); }
  function bukaPeta() {
    if (peta.classList.contains("on")) { tutupPeta(); return; }
    if (terbuka()) return;
    const p=lokasi(); namaPeta.textContent=p.w?.nama || "Arunika";
    gambarPeta(kanvas,p); peta.classList.add("on"); jeda();
  }
  btnPeta.addEventListener("click",bukaPeta); kembaliPeta.addEventListener("click",tutupPeta);
  /* dialog */
  const dlg = buat("div", "pDialog", "pPanel"), dNama = buat("b", "", "", dlg), dTeks = buat("p", "", "", dlg), dBaris = buat("div", "", "baris", dlg);
  let tutupDlg = null, tunggu = 0;
  /** Tampilkan kalimat satu per satu, lalu pilihan. selesai(pilihan|null) dipanggil di akhir. */
  function dialog(nama, baris, pilihan, selesai) {
    let i = 0; dNama.textContent = nama; dlg.classList.add("on"); jeda();
    const tombol = (teks, utama, fn) => { const b = buat("button", "", utama ? "utama" : "", dBaris); b.textContent = teks; b.addEventListener("click", () => { if (performance.now() - tunggu > 180) fn(); }); };
    const akhir = (p) => { dlg.classList.remove("on"); tutupDlg = null; jeda(); selesai(p); };
    function tampil() {
      tunggu = performance.now(); dTeks.textContent = baris[i]; dBaris.textContent = "";
      const terakhir = i === baris.length - 1;
      if (terakhir && pilihan && pilihan.length) pilihan.forEach((p, k) => tombol(p.teks, k === 0, () => akhir(p)));
      else tombol(terakhir ? "Selesai" : "Lanjut", true, () => { if (terakhir) akhir(null); else { i++; tampil(); } });
    }
    tutupDlg = () => { dlg.classList.remove("on"); tutupDlg = null; jeda(); };     // ditutup di tengah: tidak ada yang berubah
    tampil();
  }

  /* tas */
  const tas = buat("div", "pTas", "pPanel"), th = buat("header", "", "", tas); th.append("Tas"); const tx = buat("button", "", "", th); tx.textContent = "Tutup"; tx.addEventListener("click", () => tutupTas());
  const tl = buat("ul", "", "", tas); let isiTas = {};
  function gambarTas() {
    tl.textContent = ""; const ids = Object.keys(isiTas);
    if (!ids.length) { const li = buat("li", "", "", tl); li.textContent = "Tasmu masih kosong."; return; }
    for (const id of ids) {
      const it = ITEM[id], li = buat("li", "", "", tl); buat("span", "", "", li).textContent = it.ikon;
      const d = buat("div", "", "", li); d.textContent = it.nama + " ×" + isiTas[id]; buat("small", "", "", d).textContent = it.ket;
      if (it.pakai) { const b = buat("button", "", "utama", li); b.textContent = "Pakai"; b.addEventListener("click", () => pakaiItem(id)); }
    }
  }
  function bukaTas() { if (terbuka()) return; gambarTas(); tas.classList.add("on"); jeda(); }
  function tutupTas() { tas.classList.remove("on"); jeda(); }

  /* tumbang */
  const tb = buat("div", "pTumbang", "pPanel"); buat("b", "", "", tb).textContent = "Kamu tumbang"; buat("p", "", "", tb).textContent = "Misi dan isi tasmu tetap aman."; const tbB = buat("button", "", "utama", tb); tbB.textContent = "Bangun di titik aman";
  tbB.addEventListener("click", () => { tb.classList.remove("on"); jeda(); bangun(); });

  const terbuka = () => peta.classList.contains("on") || dlg.classList.contains("on") || tas.classList.contains("on") || tb.classList.contains("on");
  function jeda() { document.body.classList.toggle("pJeda", terbuka()); }

  return {
    kompas:buatKompas(buat("canvas","pKompas")),
    terbuka, dialog, bukaTas, bukaPeta, tumbang() { tutupPeta(); if (tutupDlg) tutupDlg(); tutupTas(); tb.classList.add("on"); jeda(); },
    /** Esc / tombol back: tutup panel teratas. true kalau ada yang ditutup. */
    kembali() { if (peta.classList.contains("on")) { tutupPeta(); return true; } if (tb.classList.contains("on")) return true; if (tas.classList.contains("on")) { tutupTas(); return true; } if (tutupDlg) { tutupDlg(); return true; } return false; },
    misi(nama, teks) { judul.textContent = nama; isi.textContent = teks; },
    arah(sudut, jarak) { arah.style.display = sudut === null ? "none" : ""; if (sudut === null) return; panah.style.transform = `rotate(${sudut.toFixed(2)}rad)`; const s = Math.round(jarak) + " m"; if (meter.data !== s) meter.data = s; },
    level(l, exp, perlu) { lv.textContent = `Lv. ${l} · EXP ${exp}/${perlu}`; },
    aksi(teks) { btnAksi.classList.toggle("on", !!teks); if (teks && btnAksi.textContent !== teks) btnAksi.textContent = teks; },
    tas(isi) { isiTas = isi; const n = isi.perban || 0; btnObat.textContent = "Perban " + n; btnObat.classList.toggle("kosong", !n); if (tas.classList.contains("on")) gambarTas(); },
    /** Kabar kecil di kiri (item, koin); besar = satu judul di tengah atas (misi, level, wilayah). */
    kabar(teks, besar) { const k = besar ? besarEl : kabar, d = buat("div", "", "", k); d.textContent = teks; while (k.children.length > (besar ? 1 : 3)) k.firstChild.remove(); setTimeout(() => d.remove(), besar ? 2400 : 2600); },
    tag(nama, cls, bar) { const e = buat("div", "", "pTag " + cls); e.append(nama); let i = null; if (bar) i = buat("i", "", "", buat("span", "", "", e)); return { e, set(k) { i.style.width = (Math.max(0, k) * 100).toFixed(1) + "%"; }, buang() { e.remove(); } }; },
  };
}

