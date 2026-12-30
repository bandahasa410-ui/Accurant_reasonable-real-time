/* TAMPILAN mode petualangan: misi, penunjuk arah, tombol aksi, dialog, tas, layar tumbang. */
import {buatPengaturan} from "./pengaturan.js";
import {buatKompas} from "./kompas.js";
import { gambarPeta } from "./peta.js";
import { ITEM } from "./data/item.js";

const CSS = `
#pKompas { position:fixed; top:max(4px,env(safe-area-inset-top)); left:50%; transform:translateX(-50%);
 width:min(40vw,580px); height:auto; z-index:2; pointer-events:none; filter:drop-shadow(0 2px 3px #100802a6) }
body.portrait #pKompas, body.pJeda #pKompas { display:none }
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
body.petualangan {
 --kiri:max(10px,env(safe-area-inset-left));--kanan:max(10px,env(safe-area-inset-right));
 --atas:max(7px,env(safe-area-inset-top));--bawah:env(safe-area-inset-bottom,0px);
 --alat:clamp(40px,5.8vw,56px);--jarak:clamp(3px,.6vw,9px);
}
.petualangan #title,.petualangan #tools :is(#btnArena,#btnRig,#btnSlow){display:none}
body.petualangan #mStat {
 left:var(--kiri);top:var(--atas);width:min(238px,calc(30vw - var(--kiri) - 7px));
 padding:5px 7px 6px;box-sizing:border-box;
 background:linear-gradient(108deg,#181819bd,#231c1775 75%,transparent);
 border-radius:8px;text-shadow:0 1px 3px #100c08;
}
#mStat .ms-top {overflow:hidden}
#mStat .el {text-overflow:ellipsis;overflow:hidden}
#mStat #pLv {position:static;margin-top:4px;font-size:clamp(10px,1.35vw,12px);overflow:hidden;text-overflow:ellipsis}
#mStat .sh:empty {display:none}
body.petualangan #pKabar {top:calc(var(--atas) + 96px);left:var(--kiri);max-width:30vw}
#pKabar div{white-space:normal;overflow-wrap:anywhere;font-size:11px}
#pBesar {top:max(18vh, calc(var(--atas) + min(6.6vw,96px) + 7px));max-width:39vw;text-align:center}
#pBesar div {white-space:normal;font-size:clamp(15px,2.15vw,25px)}
#panduanPC {top:calc(var(--atas) + 190px)}
#tools {top:var(--atas);right:var(--kanan);gap:var(--jarak);align-items:center}
#tools :is(#btnTas,#btnPeta,#btnSettings){
 width:var(--alat);height:var(--alat);padding:0;border:none;
 filter:drop-shadow(0 2px 2px #120a05a6);cursor:pointer;
}
#tools :is(#btnPeta,#btnSettings){background:none}
#tools canvas {display:block;width:100%;height:100%;pointer-events:none}
#tools button:active {transform:scale(.94)}
#pMisi{top:calc(var(--atas) + var(--alat) + 6px);right:var(--kanan);max-width:min(245px,28vw)}
#pPulang{display:none;position:fixed;z-index:4;bottom:max(calc(var(--bawah) + 26px),13vh);
 left:50%;transform:translateX(-50%);border-radius:8px;border:1px solid #ffdc94;min-height:44px;
 color:#fff0c4;background:linear-gradient(#603d24,#341d14 58%,#4b2c18);padding:8px 30px;
 font:bold 17px Georgia,serif;box-shadow:inset 0 0 0 3px #362115,inset 0 0 0 4px #b3814e,0 3px 9px #130a08aa;cursor:pointer}
#pPulang::before,#pPulang::after{content:"◆";font-size:10px;color:#ffd887;position:absolute;left:12px;top:15px}
#pPulang::after{left:auto;right:12px}
#pPulang.on{display:block}
body.petualangan #tools {max-width:calc(30vw - var(--kanan) - 4px)}
#tools :is(#btnTas,#btnPeta,#btnSettings){min-width:0;aspect-ratio:1;flex:1 1 var(--alat)}
#tools canvas {object-fit:contain}
body.pKonfirmasi #doorAsk.open {z-index:9}
body.pKonfirmasi #doorAsk.open::before {content:"";position:absolute;inset:-100vmax;z-index:-1}
body.pKonfirmasi #doorAsk button {cursor:pointer}
body.pJeda #pPulang,body.pKonfirmasi :is(#pPulang,#pAksi,#pObat,#tools,.sk,.mv,#shoot,#joyHint){visibility:hidden}
body.pKonfirmasi #doorAsk {background:linear-gradient(#39291f,#181518);border-color:#d6ad6d;box-shadow:0 0 0 120vmax #09080ba8,0 12px 36px #0009}
body.pKonfirmasi #doorAskTitle{font-size:19px}
body.pKonfirmasi #doorAsk #doorExit,#pTutupOpsi {background:linear-gradient(#f3d28d,#bc8344);border:1px solid #ffe6ac;color:#311b0c}
#pSetelan {display:none;position:fixed;inset:0;z-index:9;box-sizing:border-box;
 padding:var(--atas) var(--kanan) max(7px,var(--bawah)) var(--kiri);background:#08090caa;place-items:center}
#pSetelan.on {display:grid;grid-template-rows:minmax(0,1fr)}
#pOpsi {position:relative;width:min(392px,100%);max-height:100%;box-sizing:border-box;
 overflow:auto;overscroll-behavior:contain;padding:18px 26px 22px;touch-action:pan-y;
 color:#f9ecd2;font:600 14px system-ui,sans-serif;
 background:radial-gradient(ellipse at 50% -25%,#62442d,transparent 66%),linear-gradient(160deg,#302121,#141216);
 border-radius:16px;border:2px solid #dcb376;
 box-shadow:0 12px 44px #000b,inset 0 0 0 3px #2a1711,inset 0 0 0 4px #906440}
#pOpsi h2 {display:flex;align-items:center;justify-content:center;gap:10px;color:#ffe4ad;
 font:bold 22px Georgia,serif;margin:0 0 12px;border-bottom:1px solid #b9905688;padding:0 0 12px}
#pOpsi h2 canvas {width:31px;height:31px}
#pPesanOpsi:empty {display:none}
.pVolume {display:grid;grid-template-columns:1fr auto;align-items:center}
.pVolume output {color:#f8cf86;font-variant-numeric:tabular-nums;font-size:13px}
.pVolume input {grid-area:2/1/3/3;display:block;width:100%;margin:0;cursor:pointer;touch-action:none;
 height:40px;appearance:none;-webkit-appearance:none;accent-color:#f4bf74;
 background:linear-gradient(to right,#deaa59,#ffe09e var(--nilai),#0b0b0d var(--nilai)) center/100% 6px no-repeat}
.pVolume input::-webkit-slider-thumb {appearance:none;-webkit-appearance:none;width:19px;height:19px;border-radius:50%;
 background:radial-gradient(circle at 38% 25%,#a8f4b6,#219068 45%,#104737);border:3px solid #ffe1a0;box-shadow:0 2px 4px #000b}
.pVolume input::-moz-range-thumb {width:14px;height:14px;border-radius:50%;background:#278456;border:3px solid #ffe1a0}
.pGrafis {display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:8px;margin:4px 0 17px}
#pOpsi button {min-height:42px;cursor:pointer;border-radius:8px;font:bold 14px system-ui}
.pGrafis button {border:1px solid #926c48;color:#efddbc;background:#191515}
.pGrafis button[aria-pressed=true]{border-color:#ebc17d;background:linear-gradient(#30604d,#15362d);color:#fff0c7}
.pGrafis button[aria-pressed=true]::before{content:"✓ ";color:#a9edb4}
#pTutupOpsi{width:100%}
#accGrafis{margin:auto;width:min(735px,96vw);height:min(600px,94dvh);padding:0;color:#f8eccf;font:14px system-ui;
 background:linear-gradient(140deg,#38291ffa,#111317fa);border:4px double #c59d61;border-radius:15px;overflow:hidden;touch-action:pan-y}
#accGrafis[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
#accGrafis::backdrop{background:#09090b9c}
#accGrafis header,#accGrafis footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 14px;background:#191616e0}
#accGrafis header canvas{width:32px;height:32px}
#accGrafis header b{font:700 21px Georgia,serif;color:#ffdb97;margin-right:auto}
#accGrafis header span,#accGrafis output{color:#edc981;font-size:12px}
#accGrafis section{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:0 18px 10px}
#accGrafis summary{cursor:pointer;border-bottom:1px solid #be955247;color:#f9d193;font:700 17px Georgia;padding:13px 0}
#accGrafis label{display:grid;grid-template-columns:1fr 34% 50px;align-items:center;gap:8px;padding:6px 0;min-height:40px}
#accGrafis small,#accGrafis p{display:block;font-size:12px;color:#c4b8aa;margin-top:3px}
#accGrafis input,#accGrafis select,#accGrafis button{cursor:pointer;accent-color:#e5b368;min-width:0;min-height:38px;touch-action:manipulation}
#accGrafis input[type=range]{touch-action:none}
#accGrafis input[type=checkbox]{width:22px;justify-self:end}
#accGrafis button,#accGrafis select{border:1px solid #997349;border-radius:7px;background:#30231e;color:#f9e8bd;padding:0 10px;font:600 13px system-ui}
#accGrafis button:last-child{color:#23190e;background:linear-gradient(#ffdf97,#be8845)}
#accGrafis footer{justify-content:flex-end;gap:5px}
#accGrafis footer output:not(:empty){width:100%}
@media(max-width:550px){#accGrafis label{grid-template-columns:1fr 31% 34px}#accGrafis button,#accGrafis select{font-size:12px;padding:0 5px}#accGrafis header span{width:100%}}
@media(max-height:380px) {
 #pOpsi{padding:10px 20px 13px} #pOpsi h2{margin-bottom:6px;padding-bottom:6px;font-size:19px}
 .pVolume input{height:32px}.pGrafis{margin:1px 0 9px}
 #pMisi b,#pMisi span{font-size:11px;line-height:1.15}
}
@media(max-height:390px),(max-width:700px) {
 body.petualangan{--alat:39px;--jarak:3px}
 #mStat .el{display:none}
 body.petualangan #mStat{padding:3px 4px}
 body.petualangan #pKabar{top:calc(var(--atas) + 74px)}
 #pPulang{bottom:calc(var(--bawah) + 100px);padding:6px 21px;font-size:15px}
}
@media(max-height:375px) {
 #pMisi {max-width:26vw;top:calc(var(--atas) + var(--alat) + 1px)}
 #pMisi span:not(.arah){display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
 body.petualangan.btn-besar{--u:1}
}
@media(max-height:336px) {
 #pMisi {right:calc(var(--kanan) + 82px);max-width:22vw}
 body.petualangan #pKabar{max-height:32px;overflow:hidden}
}

`;

export function buatUI({ lokasi, aksi, obat, pakaiItem, bangun, opsi,audio,grafis,reset,pulang }) {
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  const buat = (tag, id, cls, induk = document.body) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (tag === "button") e.type = "button"; induk.appendChild(e); return e; };
  const tekan = (el, fn) => el.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); fn(); });

  const misi = buat("div", "pMisi"), judul = buat("b", "", "", misi), isi = buat("span", "", "", misi), arah = buat("span", "", "arah", misi), panah = buat("i", "", "", arah), meter = document.createTextNode("");
  panah.textContent = "➤"; arah.appendChild(meter); arah.style.display = "none";
  const lv = buat("div", "pLv"), btnAksi = buat("button", "pAksi"), btnObat = buat("button", "pObat"), kabar = buat("div", "pKabar"), besarEl = buat("div", "pBesar");
  document.getElementById("mStat").appendChild(lv);
  const rumah=buat("button","pPulang");
  rumah.textContent="Pulang";rumah.addEventListener("click",pulang);
  kabar.setAttribute("aria-live", "polite"); besarEl.setAttribute("aria-live", "polite");
  tekan(btnAksi, aksi); tekan(btnObat, obat);
  const btnTas = buat("button", "btnTas", "", document.getElementById("tools")); btnTas.textContent = "Tas";btnTas.title="Tas";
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

  const pengaturan=buatPengaturan({buat,btnPeta,opsi,audio,grafis,reset,terbuka:()=>terbuka(),jeda});
  const gelap=buat("div","pTidur");
  gelap.style.cssText="position:fixed;inset:0;background:#0a0706;opacity:0;pointer-events:none;transition:opacity .42s;z-index:15";
  let tidur=false;
  function istirahat(pulih){
    tidur=true;jeda();gelap.style.pointerEvents="auto";gelap.style.opacity="1";
    setTimeout(()=>{pulih();gelap.style.opacity="0"},650);
    setTimeout(()=>{tidur=false;gelap.style.pointerEvents="none";jeda()},1100);
  }
  const terbuka = () => tidur || pengaturan.aktif() || peta.classList.contains("on") || dlg.classList.contains("on") || tas.classList.contains("on") || tb.classList.contains("on");
  function jeda() { document.body.classList.toggle("pJeda", terbuka()); }

  return {
    mengatur:pengaturan.aktif,
    pulang(on){rumah.classList.toggle("on",on)},
    kompas:buatKompas(buat("canvas","pKompas")),
    terbuka, dialog, istirahat, bukaTas, bukaPeta, tumbang(teks="Bangun di titik aman") { tbB.textContent=teks; tutupPeta(); if (tutupDlg) tutupDlg(); tutupTas(); tb.classList.add("on"); jeda(); },
    /** Esc / tombol back: tutup panel teratas. true kalau ada yang ditutup. */
    kembali() { if(tidur)return true; if(pengaturan.aktif()){pengaturan.selesai();return true} if (peta.classList.contains("on")) { tutupPeta(); return true; } if (tb.classList.contains("on")) return true; if (tas.classList.contains("on")) { tutupTas(); return true; } if (tutupDlg) { tutupDlg(); return true; } return false; },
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

