import { penunjuk } from "./indikator.js";
/* ============================================
   ACCURANT STAGE - SKILL REAL-TIME (arena 3D)
   4 skill tiap murid dari arena3d/murid.js: MP, cooldown (detik), regen MP tiap 200 ms.
   Efek dibuat per jenis (tembakan, garis, kerucut, sasaran, area, zona, nova, heal, shield,
   dinding, dash, teleport, khusus) dengan bentuk dan warna partikel sesuai sihir murid.
   Boneka punya HP 480 & MP 300 (rata-rata skala PDF). Efek status = tulisan melayang.
   HP & mana murid tampil sebagai bar (mana = bar biru), untuk pemain dan bot lawan.
   Dipakai dua kali saat duel: pemain (tombol, HUD) dan bot lawan (ctx.ai, tanpa HUD).
   Murid (pemain/bot) masuk daftar sasaran lawan sebagai "unit" (d.ext): HP/MP-nya
   milik pemiliknya, serangan lawan lewat defend() (shield, blok, pantulan, bayangan).
   ============================================ */
import * as THREE from "three";
import { aimButton } from "./bidik.js";

const DEG = Math.PI / 180;
const UPV = new THREE.Vector3(0, 1, 0);
const DUMMY_HP = 480, DUMMY_MP = 300, DUMMY_REGEN = 7;

/** Kotak status murid: nama, sihir, bar HP, bar mana (biru), shield. Dipakai pemain (kiri) & lawan (kanan). */
export function makeStatBox(id, M, extraClass) {
  const el = document.createElement("div"); el.id = id; el.className = "hud mstat" + (extraClass ? " " + extraClass : "");
  el.innerHTML = `<div class="ms-top"><b></b><i class="el"></i></div>` +
    `<div class="bar hp"><span class="f"></span><span class="lag"></span><em></em></div>` +
    `<div class="bar mp"><span class="f"></span><em></em></div><span class="sh"></span>`;
  el.querySelector("b").textContent = M.nama; el.querySelector(".el").textContent = M.sihir;
  el.style.setProperty("--c", M.warna);
  document.body.appendChild(el);
  const hpF = el.querySelector(".hp .f"), hpLag = el.querySelector(".hp .lag"), hpT = el.querySelector(".hp em");
  const mpF = el.querySelector(".mp .f"), mpT = el.querySelector(".mp em"), shT = el.querySelector(".sh");
  const last = { hp: "", mp: "", sh: "" }; let lag = 1;
  return {
    el,
    set(hp, maxHp, mp, maxMp, sh) {
      const hk = Math.max(0, Math.min(1, hp / maxHp)), mk = Math.max(0, Math.min(1, mp / maxMp));
      const ht = Math.max(0, Math.round(hp)) + " / " + maxHp, mt = Math.floor(Math.max(0, mp)) + " / " + maxMp;
      if (ht !== last.hp) { last.hp = ht; hpT.textContent = ht; hpF.style.width = (hk * 100).toFixed(1) + "%"; el.classList.toggle("low", hk < 0.3); }
      lag = hk > lag ? hk : lag + (hk - lag) * 0.06; hpLag.style.width = (lag * 100).toFixed(1) + "%";   // sisa merah yang menyusul pelan
      if (mt !== last.mp) { last.mp = mt; mpT.textContent = mt; mpF.style.width = (mk * 100).toFixed(1) + "%"; }
      if ((sh || "") !== last.sh) { last.sh = sh || ""; shT.textContent = last.sh; }
    },
    remove() { el.remove(); },
  };
}

export function createSkills(ctx) {
  const { scene, hero } = ctx;
  // ctx.ai: dipakai bot lawan (tanpa tombol/HUD/keyboard). ctx.self(): unit diri sendiri di sisi lawan
  // (tempat efek status yang kena ke kita disimpan). ctx.foe(): unit lawan di daftar sasaran kita.
  const AI = !!ctx.ai;
  const selfUnit = () => (ctx.self ? ctx.self() : null);
  const selfSt = () => { const u = selfUnit(); return u && u.st ? u.st : {}; };
  const selfStp = () => { const u = selfUnit(); return u && u.stp ? u.stp : {}; };
  const ALL = window.ACCURANT_MURID || [];
  const M = ALL.find(m => m.id === String(ctx.muridId || "").toLowerCase()) || ALL.find(m => m.id === "eric") || ALL[0];
  const C1 = new THREE.Color(M.warna), C2 = new THREE.Color(M.fx.c2);
  const ADD = M.fx.b === "add";
  const SHAPE = M.fx.s;
  const MULTI = (M.fx.multi || []).map(c => new THREE.Color(c));
  const col = () => MULTI.length ? MULTI[(Math.random() * MULTI.length) | 0] : C1;
  const WHITE = new THREE.Color(1, 1, 1);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let time = 0;

  /* ================= tekstur ================= */
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas"); c.width = w; c.height = h || w;
    draw(c.getContext("2d"), w, h || w);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function radial(g, S, stops) {
    const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    stops.forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  }
  function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const DRAW = {
    glow: (g, S) => radial(g, S, [[0, 1], [0.25, 0.8], [0.55, 0.28], [1, 0]]),
    spark: (g, S) => radial(g, S, [[0, 1], [0.18, 1], [0.4, 0.45], [1, 0]]),
    ember: (g, S) => radial(g, S, [[0, 1], [0.3, 0.9], [0.62, 0.3], [1, 0]]),
    leaf: g => {
      g.translate(32, 32); g.rotate(-0.5);
      g.fillStyle = "#b4b4b4"; g.beginPath(); g.moveTo(0, -28); g.quadraticCurveTo(19, -6, 0, 28); g.quadraticCurveTo(-19, -6, 0, -28); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 26); g.stroke();
      g.lineWidth = 1.4; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(0, i * 8); g.lineTo(9, i * 8 - 6); g.moveTo(0, i * 8); g.lineTo(-9, i * 8 - 6); g.stroke(); }
    },
    petal: g => {
      g.translate(32, 34);
      const gr = g.createRadialGradient(0, 4, 2, 0, 4, 28); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#c8c8c8");
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 27); g.bezierCurveTo(24, 10, 19, -21, 7, -26); g.lineTo(0, -18); g.lineTo(-7, -26); g.bezierCurveTo(-19, -21, -24, 10, 0, 27); g.fill();
    },
    flake: g => {
      g.translate(32, 32); g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = 3.2;
      for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -27); g.moveTo(0, -12); g.lineTo(7, -18); g.moveTo(0, -12); g.lineTo(-7, -18); g.moveTo(0, -20); g.lineTo(5, -24); g.moveTo(0, -20); g.lineTo(-5, -24); g.stroke(); }
    },
    shard: g => {
      const gr = g.createLinearGradient(20, 0, 44, 0); gr.addColorStop(0, "#bdbdbd"); gr.addColorStop(0.5, "#fff"); gr.addColorStop(1, "#a8a8a8");
      g.fillStyle = gr; poly(g, [[32, 3], [42, 30], [32, 61], [23, 30]]); g.fill();
    },
    thorn: g => {
      g.fillStyle = "#c4c4c4"; g.beginPath(); g.moveTo(22, 62); g.quadraticCurveTo(26, 30, 44, 2); g.quadraticCurveTo(36, 34, 42, 62); g.closePath(); g.fill();
      g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(32, 58); g.quadraticCurveTo(32, 32, 42, 8); g.stroke();
    },
    wisp: g => {
      g.lineCap = "round"; g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 4;
      g.beginPath(); g.arc(32, 44, 24, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.arc(32, 50, 17, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    },
    piece: g => DRAW.pawn(g),
    pawn: g => { g.fillStyle = "#e6e6e6"; g.beginPath(); g.arc(32, 17, 9, 0, 7); g.fill(); poly(g, [[25, 50], [39, 50], [36, 28], [28, 28]]); g.fill(); g.fillRect(17, 50, 30, 9); g.fillRect(24, 26, 16, 4); },
    rook: g => { g.fillStyle = "#e6e6e6"; g.fillRect(16, 50, 32, 9); g.fillRect(22, 22, 20, 30); g.fillRect(18, 8, 28, 15); g.clearRect(24, 8, 5, 6); g.clearRect(35, 8, 5, 6); },
    bishop: g => { g.fillStyle = "#e6e6e6"; g.fillRect(17, 50, 30, 9); g.beginPath(); g.ellipse(32, 32, 10, 18, 0, 0, 7); g.fill(); g.beginPath(); g.arc(32, 9, 4, 0, 7); g.fill(); g.clearRect(30, 22, 7, 3); },
    knight: g => { g.fillStyle = "#e6e6e6"; poly(g, [[18, 58], [46, 58], [44, 46], [37, 40], [42, 31], [48, 27], [45, 18], [35, 9], [26, 11], [19, 22], [24, 31], [17, 42]]); g.fill(); },
    queen: g => { g.fillStyle = "#e6e6e6"; g.fillRect(16, 50, 32, 9); poly(g, [[22, 50], [42, 50], [38, 24], [26, 24]]); g.fill(); poly(g, [[18, 22], [24, 10], [28, 18], [32, 6], [36, 18], [40, 10], [46, 22]]); g.fill(); },
    trash: g => {
      g.fillStyle = "#cfcfcf"; const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, r = 15 + rnd() * 13; pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]); } poly(g, pts); g.fill();
      g.strokeStyle = "#8a8a8a"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(20, 26); g.lineTo(40, 36); g.moveTo(26, 44); g.lineTo(42, 22); g.stroke();
    },
    can: g => { g.fillStyle = "#c9c9c9"; poly(g, [[16, 14], [48, 14], [44, 60], [20, 60]]); g.fill(); g.fillStyle = "#e9e9e9"; g.fillRect(12, 8, 40, 7); g.strokeStyle = "#8d8d8d"; g.lineWidth = 2; for (const x of [25, 32, 39]) { g.beginPath(); g.moveTo(x, 20); g.lineTo(x - (x - 32) * 0.15, 55); g.stroke(); } },
    paint: g => { g.fillStyle = "#e8e8e8"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(22 + rnd() * 20, 22 + rnd() * 20, 7 + rnd() * 9, 0, 7); g.fill(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(8 + rnd() * 48, 8 + rnd() * 48, 1.5 + rnd() * 2.5, 0, 7); g.fill(); } },
    bug: g => {
      g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse(22, 26, 9, 15, -0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(42, 26, 9, 15, 0.6, 0, 7); g.fill();
      g.fillStyle = "#9c9c9c"; g.beginPath(); g.ellipse(32, 36, 8, 14, 0, 0, 7); g.fill(); g.beginPath(); g.arc(32, 20, 6, 0, 7); g.fill();
    },
    drop: g => { const gr = g.createRadialGradient(28, 40, 2, 32, 40, 22); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#bdbdbd"); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 5); g.bezierCurveTo(44, 24, 52, 34, 50, 44); g.arc(32, 44, 18, 0, Math.PI); g.bezierCurveTo(12, 34, 20, 24, 32, 5); g.fill(); },
    bamboo: g => { g.fillStyle = "#c8c8c8"; g.fillRect(24, 1, 16, 62); g.fillStyle = "#fff"; g.fillRect(22, 20, 20, 3.5); g.fillRect(22, 43, 20, 3.5); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(27, 1, 3, 62); },
    smoke: (g, S) => { for (let i = 0; i < 6; i++) { const x = 18 + rnd() * 28, y = 18 + rnd() * 28, r = 12 + rnd() * 10; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, S, S); } },
    dust: (g, S) => { for (let i = 0; i < 9; i++) { const x = 14 + rnd() * 36, y = 14 + rnd() * 36, r = 3 + rnd() * 6; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, S, S); } },
    pebble: g => { g.fillStyle = "#bdbdbd"; const pts = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = 16 + rnd() * 9; pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]); } poly(g, pts); g.fill(); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(27, 26, 6, 0, 7); g.fill(); },
    rune: (g, S) => {
      radial(g, S, [[0, 0.35], [0.6, 0.12], [1, 0]]);
      g.strokeStyle = "#fff"; g.lineWidth = 3; g.beginPath(); g.arc(32, 32, 22, 0, 7); g.stroke();
      g.lineWidth = 2.4; poly(g, [[32, 14], [48, 42], [16, 42]]); g.stroke(); g.beginPath(); g.moveTo(32, 20); g.lineTo(32, 46); g.stroke();
    },
    star: (g, S) => {
      radial(g, S, [[0, 0.7], [0.3, 0.25], [1, 0]]);
      g.fillStyle = "#fff"; const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 9 : 24; pts.push([32 + Math.cos(a) * r, 32 + Math.sin(a) * r]); } poly(g, pts); g.fill();
    },
    flower: g => {
      g.fillStyle = "#e9e9e9"; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.ellipse(32 + Math.cos(a) * 13, 32 + Math.sin(a) * 13, 11, 8, a, 0, 7); g.fill(); }
      g.fillStyle = "#fff"; g.beginPath(); g.arc(32, 32, 6, 0, 7); g.fill();
    },
    hex: g => {
      const pts = []; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; pts.push([32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26]); }
      g.fillStyle = "rgba(255,255,255,.28)"; poly(g, pts); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3.5; poly(g, pts); g.stroke();
    },
    paper: g => { g.fillStyle = "#ececec"; g.fillRect(19, 6, 26, 52); g.strokeStyle = "#8f8f8f"; g.lineWidth = 2; g.beginPath(); g.arc(32, 24, 7, 0, 7); g.moveTo(25, 38); g.lineTo(39, 38); g.moveTo(25, 45); g.lineTo(39, 45); g.moveTo(32, 31); g.lineTo(32, 50); g.stroke(); },
    glyph: g => { g.strokeStyle = "#fff"; g.lineCap = "round"; g.lineWidth = 6; g.beginPath(); g.moveTo(14, 18); g.quadraticCurveTo(40, 8, 30, 30); g.quadraticCurveTo(22, 46, 50, 42); g.moveTo(40, 14); g.lineTo(36, 56); g.stroke(); },
  };
  const TEX = {};
  const tex = (name) => TEX[name] || (TEX[name] = canvasTex(64, 64, DRAW[name] || DRAW.glow));
  // tekstur lantai / bidang (256)
  const BIG = {
    ring: (g, S) => radial(g, S, [[0, 0.06], [0.74, 0.12], [0.88, 1], [0.95, 0.5], [1, 0]]),
    disc: (g, S) => radial(g, S, [[0, 0.85], [0.6, 0.55], [0.9, 0.2], [1, 0]]),
    circle: (g, S) => {
      g.translate(S / 2, S / 2); g.strokeStyle = "#fff";
      g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 120, 0, 7); g.stroke();
      g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 104, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 62, 0, 7); g.stroke();
      for (let i = 0; i < 24; i++) { g.rotate(Math.PI / 12); g.fillStyle = "#fff"; g.fillRect(-2, -116, 4, i % 2 ? 8 : 14); }
      g.lineWidth = 2; poly(g, [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * Math.PI / 3) * 104, Math.sin(i * Math.PI / 3) * 104])); g.stroke();
    },
    web: (g, S) => {
      g.translate(S / 2, S / 2); g.strokeStyle = "#fff"; g.lineWidth = 2.2;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 124, Math.sin(a) * 124); g.stroke(); }
      for (let r = 18; r < 124; r += 17) { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, rr = r * (0.92 + 0.08 * Math.cos(i * 3)); i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); }
    },
    crack: (g, S) => {
      g.translate(S / 2, S / 2); g.strokeStyle = "#fff"; g.lineCap = "round";
      for (let i = 0; i < 9; i++) { let a = i / 9 * Math.PI * 2 + rnd() * 0.4, x = 0, y = 0; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); for (let k = 0; k < 6; k++) { a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * 20; y += Math.sin(a) * 20; g.lineTo(x, y); g.lineWidth = Math.max(1, 4 - k * 0.6); } g.stroke(); }
      g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.stroke();
    },
    star8: (g, S) => {
      g.translate(S / 2, S / 2); g.strokeStyle = "#fff"; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, 122, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.stroke();
      const pts = []; for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, r = i % 2 ? 46 : 104; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      g.lineWidth = 4; poly(g, pts); g.stroke(); g.fillStyle = "rgba(255,255,255,.18)"; g.fill();
      g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke();
    },
    chess: (g, S) => {
      const n = 10, c = S / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? "rgba(255,255,255,.95)" : "rgba(40,40,40,.85)"; g.fillRect(x * c, y * c, c, c); }
      g.globalCompositeOperation = "destination-in"; radial(g, S, [[0, 1], [0.86, 1], [1, 0]]);
    },
    hexgrid: (g, S) => {
      g.strokeStyle = "#fff"; g.lineWidth = 3; const r = 22, h = r * Math.sqrt(3);
      for (let y = -1; y < 8; y++) for (let x = -1; x < 8; x++) {
        const cx = x * r * 3 + (y % 2 ? r * 1.5 : 0), cy = y * h / 2;
        poly(g, [0, 1, 2, 3, 4, 5].map(i => [cx + Math.cos(i * Math.PI / 3) * r, cy + Math.sin(i * Math.PI / 3) * r])); g.stroke();
      }
      g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(0, 0, S, S);
    },
    swirl: (g, S) => {
      g.translate(S / 2, S / 2); g.strokeStyle = "#fff"; g.lineCap = "round";
      for (let k = 0; k < 4; k++) { g.lineWidth = 6; g.beginPath(); for (let t = 0; t < 1; t += 0.02) { const a = k * Math.PI / 2 + t * 5, r = 8 + t * 118; t ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.globalAlpha = 0.85; g.stroke(); }
    },
    abyss: (g, S) => radial(g, S, [[0, 1], [0.55, 0.95], [0.8, 0.5], [1, 0]]),
    puddle: (g, S) => {
      g.fillStyle = "#fff"; g.translate(S / 2, S / 2); g.beginPath();
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 100 + Math.sin(i * 2.7) * 12 + Math.cos(i * 1.3) * 10; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.fill(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.arc(-30, -30, 40, 0, 7); g.fill();
    },
    frame: (g, S) => { g.strokeStyle = "#fff"; g.lineWidth = 16; g.strokeRect(14, 14, S - 28, S - 28); g.lineWidth = 4; g.strokeRect(36, 36, S - 72, S - 72); },
    stripes: (g, S) => { for (let x = 0; x < S; x += 16) { g.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * Math.abs(Math.sin(x * 0.7))})`; g.fillRect(x, 0, 9, S); } },
  };
  const BTEX = {};
  const btex = (name) => BTEX[name] || (BTEX[name] = canvasTex(256, 256, BIG[name]));

  /* ================= geometri bersama ================= */
  const G = {
    plane: new THREE.PlaneGeometry(1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true),
    cylS: new THREE.CylinderGeometry(1, 1, 1, 10, 1, false),
    cone: new THREE.ConeGeometry(1, 1, 7),
    sphere: new THREE.SphereGeometry(1, 20, 14),
    dome: new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    torus: new THREE.TorusGeometry(1, 0.06, 6, 40),
    box: new THREE.BoxGeometry(1, 1, 1),
  };
  G.cone.translate(0, 0.5, 0);          // alas di y=0, ujung di y=1
  G.cylS.translate(0, 0.5, 0);
  for (const g of Object.values(G)) g.userData.shared = true;
  const glowMat = (color, op = 1, map = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const flatMat = (color, op = 1, map = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  const solidMat = (color, emi = 0.25) => new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(emi), transparent: true, opacity: 1 });

  /* ================= partikel & objek sementara ================= */
  const parts = [], objs = [], timers = [], texts = [], projs = [];
  const MAXP = 420;
  function part(shape, color, pos, o = {}) {
    if (parts.length >= MAXP) return null;
    const add = o.add ?? (shape === "glow" || shape === "spark" || shape === "ember" ? true : ADD);
    const m = new THREE.SpriteMaterial({ map: tex(shape), color: color || C1, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: o.fadeIn ? 0 : (o.op ?? 1), rotation: o.rot ?? Math.random() * 6.28 });
    const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(o.size ?? 0.2); s.renderOrder = 3; scene.add(s);
    const p = { s, life: o.life ?? 0.6, max: o.life ?? 0.6, vel: o.vel ? o.vel.clone() : new THREE.Vector3(), grav: o.grav ?? 0, size: o.size ?? 0.2, grow: o.grow ?? 0,
      op: o.op ?? 1, spin: o.spin ?? 0, drag: o.drag ?? 0, fadeIn: o.fadeIn ?? 0, orbit: o.orbit || null, floor: o.floor ?? false };
    parts.push(p); return p;
  }
  function burst(pos, n, o = {}) {
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, (o.up ?? 0.35) + (Math.random() - 0.4) * 0.9, Math.random() - 0.5).normalize().multiplyScalar((o.speed ?? 3) * (0.5 + Math.random() * 0.8));
      part(o.shape || SHAPE, o.color || col(), pos, { size: (o.size ?? 0.18) * (0.7 + Math.random() * 0.6), life: (o.life ?? 0.6) * (0.7 + Math.random() * 0.6), vel: v, grav: o.grav ?? 4, drag: o.drag ?? 1.5, spin: (Math.random() - 0.5) * 8, add: o.add });
    }
  }
  function flash(pos, size, color, life = 0.25) { part("glow", color || C2, pos, { size, life, grow: 2.5, add: true, op: 0.9 }); }
  function timed(o, life, up, end, parent = scene) {
    if (o && !o.parent) parent.add(o);
    const e = { o, t: 0, life, up, end, dead: false }; objs.push(e); return e;
  }
  function killObj(e) {
    if (e.dead) return; e.dead = true;
    if (e.end) e.end();
    if (e.o) { if (e.o.parent) e.o.parent.remove(e.o); disposeTree(e.o); }
  }
  function disposeTree(o) {
    o.traverse(n => {
      if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose();
      if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => m.dispose());
    });
  }
  function later(t, fn) { timers.push({ t, fn }); }
  // bidang datar di lantai (lingkaran sihir, kolam, retakan)
  function decal(texName, color, pos, radius, life, o = {}) {
    const mat = (o.add === false ? flatMat : glowMat)(color, o.op ?? 1, btex(texName));
    mat.polygonOffset = true; mat.polygonOffsetFactor = -2;
    const m = new THREE.Mesh(G.plane, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, (o.y ?? 0.035) + Math.random() * 0.006, pos.z); m.scale.setScalar(radius * 2); m.renderOrder = 2;
    const base = o.op ?? 1, fin = o.fadeIn ?? 0.15;
    return timed(m, life, (k, t) => {
      const fo = o.fadeOut ?? 0.3;
      mat.opacity = base * Math.min(1, t / fin) * Math.min(1, (1 - k) / fo);
      if (o.spin) m.rotation.z += o.spin * 0.016;
      if (o.grow) m.scale.setScalar(radius * 2 * (o.grow0 ?? 0.3 + (1 - (o.grow0 ?? 0.3)) * Math.min(1, t / o.grow)));
      if (o.up) o.up(m, k, t);
    });
  }
  function ringWave(pos, r, color, life = 0.5, op = 1) {
    return decal("ring", color, pos, r, life, { op, fadeIn: 0.02, fadeOut: 0.8, up: (m, k) => m.scale.setScalar(r * 2 * (0.25 + 0.75 * Math.sqrt(k))) });
  }
  // duri / es / bambu yang muncul dari tanah
  function spikes(pos, o = {}) {
    const g = new THREE.Group(); g.position.set(pos.x, 0, pos.z);
    const mat = o.mat || solidMat(o.color || C1.clone().multiplyScalar(ADD ? 1 : 0.55), ADD ? 0.35 : 0.18);
    const n = o.n ?? 8, list = [];
    for (let i = 0; i < n; i++) {
      const a = (o.layout === "cluster" ? Math.random() * 6.28 : i / n * Math.PI * 2) + (o.a0 || 0);
      const rr = o.layout === "cluster" ? Math.sqrt(Math.random()) * (o.r ?? 0.6) : (o.r ?? 0.6);
      const m = new THREE.Mesh(o.geo || G.cone, mat);
      const h = (o.h ?? 0.9) * (0.7 + Math.random() * 0.5), w = (o.w ?? 0.12) * (0.8 + Math.random() * 0.4);
      m.position.set(Math.sin(a) * rr, 0, Math.cos(a) * rr);
      m.rotation.set(o.tilt ? Math.cos(a) * -o.tilt : 0, 0, o.tilt ? Math.sin(a) * o.tilt : 0);
      if (o.inward) m.rotation.set(-Math.cos(a) * o.inward, 0, Math.sin(a) * o.inward);
      m.userData.h = h; m.userData.w = w; m.userData.d = (o.stagger ?? 0) * i;
      m.scale.set(w, 0.001, w); g.add(m); list.push(m);
    }
    const rise = o.rise ?? 0.15, hold = o.life ?? 1.2;
    return timed(g, hold + (o.stagger ?? 0) * n, (k, t) => {
      for (const m of list) {
        const tt = t - m.userData.d;
        const up = Math.max(0, Math.min(1, tt / rise)), down = Math.max(0, Math.min(1, (hold + (o.stagger ?? 0) * n - t) / 0.3));
        m.scale.set(m.userData.w, Math.max(0.001, m.userData.h * up * down), m.userData.w);
      }
      mat.opacity = Math.min(1, (1 - k) * 6);
    });
  }
  // sambaran petir: ruas tabung tipis + cahaya
  function lightning(a, b, color, life = 0.25, o = {}) {
    const g = new THREE.Group(); const mat = glowMat(color || C1, 1), core = glowMat(WHITE, 1);
    const len = a.distanceTo(b), n = Math.max(3, Math.round(len / 0.35)), pts = [a.clone()];
    const dir = tmp.copy(b).sub(a).normalize(), side = new THREE.Vector3().crossVectors(dir, UPV);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); const up2 = new THREE.Vector3().crossVectors(side, dir);
    for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); p.addScaledVector(side, (Math.random() - 0.5) * (o.j ?? 0.45)).addScaledVector(up2, (Math.random() - 0.5) * (o.j ?? 0.45)); pts.push(p); }
    pts.push(b.clone());
    for (let i = 0; i < pts.length - 1; i++) { g.add(seg(pts[i], pts[i + 1], o.w ?? 0.05, mat)); g.add(seg(pts[i], pts[i + 1], (o.w ?? 0.05) * 0.4, core)); }
    flash(b, 0.9, color || C1, 0.25);
    return timed(g, life, (k) => { mat.opacity = core.opacity = (1 - k) * (Math.random() < 0.3 ? 0.4 : 1); });
  }
  function seg(a, b, r, mat) {
    const m = new THREE.Mesh(G.cyl, mat); const len = a.distanceTo(b);
    m.scale.set(r, len, r); m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(UPV, tmp2.copy(b).sub(a).normalize()); return m;
  }
  function beam(from, yaw, len, w, color, life = 0.35, o = {}) {
    const g = new THREE.Group(); g.position.copy(from); g.rotation.y = yaw;
    const outer = new THREE.Mesh(G.box, glowMat(color || C1, 0.55)), inner = new THREE.Mesh(G.box, glowMat(o.core || WHITE, 0.9));
    outer.scale.set(w, w * 0.6, len); outer.position.z = len / 2; inner.scale.set(w * 0.3, w * 0.22, len); inner.position.z = len / 2;
    g.add(outer, inner);
    return timed(g, life, (k, t) => {
      const grow = o.grow ? Math.min(1, t / o.grow) : 1, shrink = o.retract ? Math.max(0, 1 - Math.max(0, k - 0.5) * 2) : 1;
      const L = len * grow * shrink;
      outer.scale.z = inner.scale.z = Math.max(0.01, L); outer.position.z = inner.position.z = L / 2;
      outer.material.opacity = 0.55 * (1 - k * k); inner.material.opacity = 0.9 * (1 - k);
    });
  }
  function orbit(centerFn, n, o = {}) {
    for (let i = 0; i < n; i++) {
      part(o.shape || SHAPE, o.color || col(), centerFn(), { size: o.size ?? 0.18, life: o.life ?? 2, spin: o.spin ?? 3, add: o.add, op: o.op ?? 1,
        orbit: { c: centerFn, r: (o.r ?? 0.8) * (0.85 + Math.random() * 0.3), a: i / n * Math.PI * 2, w: (o.w ?? 3) * (o.dirRand && Math.random() < 0.5 ? -1 : 1), y: (o.y ?? 1) + (Math.random() - 0.5) * (o.dy ?? 0.8), bob: Math.random() * 6 } });
    }
  }
  function dome(centerFn, r, color, life, o = {}) {
    const mat = glowMat(color || C1, o.op ?? 0.22, o.tex ? btex(o.tex) : null);
    if (o.tex) { mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.map.repeat.set(4, 2); }
    const m = new THREE.Mesh(o.full ? G.sphere : G.dome, mat); m.scale.setScalar(r);
    return timed(m, life, (k, t) => {
      m.position.copy(centerFn()); if (o.y) m.position.y += o.y;
      const s = r * Math.min(1, 0.4 + t * 4); m.scale.set(s, o.full ? s : s * (o.hScale ?? 1), s);
      mat.opacity = (o.op ?? 0.22) * Math.min(1, (1 - k) * 5) * (0.85 + 0.15 * Math.sin(t * 6));
      m.rotation.y += 0.004;
    });
  }
  // layar: kilatan, getaran, gelap
  const flashEl = AI ? null : document.createElement("div");
  if (flashEl) { flashEl.id = "skFlash"; document.body.appendChild(flashEl); }
  let flashT = 0, flashMax = 1, flashOp = 0;
  function screenFlash(color, op = 0.5, life = 0.35) { if (!flashEl) return; flashEl.style.background = color; flashT = flashMax = life; flashOp = op; }
  let shakeT = 0, shakeAmp = 0;
  function shake(a = 0.08, life = 0.3) { shakeT = Math.max(shakeT, life); shakeAmp = Math.max(shakeAmp, a); }
  let darkT = 0, darkMax = 1, darkAmt = 0;
  const L0 = ctx.lights ? { h: ctx.lights.hemi.intensity, s: ctx.lights.sun.intensity } : null;
  function darken(amt, life) { darkT = darkMax = life; darkAmt = amt; }

  /* ================= angka & tulisan melayang ================= */
  function ftext(pos, str, o = {}) {
    const fs = 46, c = document.createElement("canvas"), g = c.getContext("2d");
    g.font = `800 ${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const w = Math.ceil(g.measureText(str).width + fs * 0.6), h = Math.ceil(fs * 1.35);
    c.width = w; c.height = h;
    g.font = `800 ${fs}px system-ui, -apple-system, "Segoe UI", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = fs * 0.17; g.strokeStyle = o.stroke || "rgba(10,12,24,0.92)"; g.strokeText(str, w / 2, h / 2 + 2);
    g.fillStyle = o.color || "#ffffff"; g.fillText(str, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }));
    const H = o.h ?? 0.48; s.scale.set(H * w / h, H, 1); s.renderOrder = 20;
    let y = 0;
    if (o.anchor) {
      const a = o.anchor; if (!a._tx || time - a._tx.t > 0.45) a._tx = { n: 0, t: time }; else { a._tx.n = (a._tx.n + 1) % 5; a._tx.t = time; }
      y = a._tx.n * 0.27;
    }
    s.position.copy(pos); s.position.y += y; s.position.x += (Math.random() - 0.5) * 0.25; scene.add(s);
    texts.push({ s, t, life: o.life ?? 1.0, max: o.life ?? 1.0, vy: o.vy ?? 0.85 });
  }

  /* ================= murid (pemain) ================= */
  const H = { hp: M.hp, maxHp: M.hp, mp: M.mp, maxMp: M.mp, regen: M.regen, cd: [0, 0, 0, 0], shield: 0, shieldT: 0, shieldObj: [], blocks: 0, thorns: 0,
    onEnd: null, speed: { pct: 0, t: 0 }, slowSelf: { pct: 0, t: 0 }, regenBuff: { pct: 0, t: 0 }, lock: 0, dash: null, inSnow: false, clone: null, mirror: null, reflect: null };
  let regenAcc = 0;
  const hpos = () => hero.group.position;
  const ericFx = M.id === "eric" ? hero.createEffects?.(scene) : null;
  function tip() { hero.group.updateMatrixWorld(true); return hero.staffTip.getWorldPosition(new THREE.Vector3()); }
  function heroHeal(v, label) {
    if (selfSt().antiheal > 0) { heroStatus("Tak bisa heal", "#c9d49a"); return; }
    H.hp = Math.min(H.maxHp, H.hp + v);
    ftext(tmp.copy(hpos()).setY(2.05), "+" + v + (label || ""), { color: "#8dff9a", h: 0.5, anchor: H });
  }
  function heroHurt(v) {
    let rest = v;
    if (H.shield > 0) { const a = Math.min(H.shield, rest); H.shield -= a; rest -= a; }
    H.hp = Math.max(1, H.hp - rest);
    ftext(tmp.copy(hpos()).setY(2.05), "-" + v, { color: "#ff7b6b", h: 0.5, anchor: H });
  }
  function heroStatus(str, color) { ftext(tmp.copy(hpos()).setY(2.2), str, { color: color || "#9fd8ff", h: 0.34, anchor: H }); }

  /* ================= boneka: HP, MP, efek ================= */
  const dummies = ctx.dummies;
  const alive = () => dummies.filter(d => !d.ko);
  const dp = (d) => d.g.position;
  const headY = (d) => dp(d).y+(d.headY || (d.type === "armor" ? 2.2 : 2.0));
  const headPos = (d) => tmp.copy(dp(d)).setY(headY(d)).clone();
  function initDummy(d) {
    if (!d.ext) { d.maxHp = DUMMY_HP; d.hp = DUMMY_HP; d.maxMp = DUMMY_MP; d.mp = DUMMY_MP; }   // murid (pemain/bot): HP & MP milik pemiliknya
    d.st = {}; d.stp = {}; d.dots = []; d.vis = {}; d.ko = 0; d.koK = 0; d._lbl = {}; d.wrap = null; d.bhPull = null;
    d.home = dp(d).clone(); d.off = new THREE.Vector3(); d.offTo = new THREE.Vector3(); d.backT = 0;
  }
  function status(d, str, color, h) {
    if (d._lbl[str] && time - d._lbl[str] < 1.4) return;
    d._lbl[str] = time;
    ftext(tmp.copy(dp(d)).setY(headY(d) + 0.25), str, { color: color || "#ffd86b", h: h ?? 0.33, anchor: d });
  }
  function knock(d, dir, k) {
    if (d.mobile) { d.ext.push(dir, k * 0.1); return; }   // murid: terdorong sedikit
    const push = tmp2.copy(dir); push.y = 0; if (push.lengthSq() < 1e-6) return; push.normalize();
    push.applyQuaternion(new THREE.Quaternion().copy(d.g.quaternion).invert());
    d.vx += push.z * k; d.vz -= push.x * k;
  }
  function shove(d, dir, m) {
    if (d.mobile) { d.ext.push(dir, m); return; }
    const v = dir.clone(); v.y = 0; if (v.lengthSq() < 1e-6) return; v.normalize();
    d.offTo.addScaledVector(v, m); if (d.offTo.length() > 2.6) d.offTo.setLength(2.6);
    d.backT = 1.4; knock(d, v, 3);
  }
  function stVis(d, key, dur, make) {
    if (d.vis[key]) { d.vis[key].t = Math.max(d.vis[key].t, dur); return; }
    const o = make(); if (!o) return; d.g.add(o); d.vis[key] = { o, t: dur, max: dur };
  }
  function clearVis(d) { for (const k in d.vis) { const v = d.vis[k]; d.g.remove(v.o); disposeTree(v.o); } d.vis = {}; }
  // tampilan efek status di boneka (anak dari d.g)
  const VIS = {
    ring: (color, r = 0.55) => { const m = new THREE.Mesh(G.plane, glowMat(color, 0.7, btex("ring"))); m.rotation.x = -Math.PI / 2; m.position.y = 0.05; m.scale.setScalar(r * 2); m.userData.up = (t) => { m.material.opacity = 0.5 + 0.3 * Math.sin(t * 8); }; return m; },
    root: () => {
      const g = new THREE.Group(), mat = solidMat(C1, 0.4);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, m = new THREE.Mesh(G.cone, mat); m.position.set(Math.sin(a) * 0.42, 0, Math.cos(a) * 0.42); m.scale.set(0.07, 0.55, 0.07); m.rotation.set(-Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45); g.add(m); }
      g.add(VIS.ring(C1, 0.6)); return g;
    },
    ice: (color = new THREE.Color(0xbfe9ff), op = 0.42, sx = 0.95, sy = 2.15) => {
      const m = new THREE.Mesh(G.box, new THREE.MeshPhongMaterial({ color, transparent: true, opacity: op, shininess: 90, specular: 0xffffff, emissive: new THREE.Color(color).multiplyScalar(0.25), depthWrite: false }));
      m.scale.set(sx, sy, sx); m.position.y = sy / 2; return m;
    },
    cage: () => { const m = new THREE.Mesh(G.box, glowMat(C1, 0.55, btex("hexgrid"))); m.scale.set(1.1, 2.3, 1.1); m.position.y = 1.15; m.userData.up = (t) => { m.material.opacity = 0.4 + 0.15 * Math.sin(t * 5); }; return m; },
    blind: (d) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("smoke"), color: 0x1a1a22, transparent: true, opacity: 0.8, depthWrite: false })); s.position.set((Math.random() - 0.5) * 0.3, headY(d) - 0.35 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3); s.scale.setScalar(0.55); g.add(s); } g.userData.up = (t) => { g.rotation.y = t * 1.5; }; return g; },
    stars: (d) => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("star"), color: 0xfff0a0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); const a = i / 4 * Math.PI * 2; s.position.set(Math.sin(a) * 0.32, headY(d) - 0.15, Math.cos(a) * 0.32); s.scale.setScalar(0.2); g.add(s); } g.userData.up = (t) => { g.rotation.y = t * 4; }; return g; },
    rune: (d, color) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("rune"), color: color || C1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.y = headY(d) + 0.05; s.scale.setScalar(0.5); s.userData.up = (t) => { s.material.rotation = t * 2; }; return s; },
    stain: (d, color) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("glyph"), color: color || C1, transparent: true, depthWrite: false })); s.position.set(0, 1.25, 0.32); s.scale.setScalar(0.45); s.userData.up = (t) => { s.material.opacity = 0.75 + 0.25 * Math.sin(t * 4); }; return s; },
    weak: () => VIS.ring(new THREE.Color(0x6b2a3a), 0.6),
    bag: () => {
      const m = new THREE.Mesh(G.sphere, new THREE.MeshPhongMaterial({ color: 0x15161a, shininess: 80, specular: 0x555566, transparent: true, opacity: 0.96 }));
      m.scale.set(0.62, 1.15, 0.62); m.position.y = 1.1; const knot = new THREE.Mesh(G.cone, m.material); knot.scale.set(0.12, 0.3, 0.12); knot.position.y = 2.2; const g = new THREE.Group(); g.add(m, knot);
      g.userData.up = (t) => { m.scale.x = 0.62 + Math.sin(t * 3) * 0.02; }; return g;
    },
  };

  function hit(d, dmg, o = {}) {
    if (!d || d.ko) return 0;
    if (DOM && d !== DOM.tgt) { status(d, "Di luar domain", "#d8d8e8"); return 0; }
    if (d.st.sealed > 0) { status(d, "Kebal (tersegel)", "#d8f2ff"); return 0; }
    let v = Math.round(dmg);
    if (DOM && d === DOM.tgt && o.skill) v = Math.round(v * DOM.mult);
    const ss = selfSt();
    if (ss.weak > 0 && !o.reflected) v = Math.round(v * (1 - (selfStp().weak || 0) / 100));   // kita sedang Lemah
    if (d.ext && v > 0) v = d.ext.defend(v, o);   // shield, blok, pantulan, bayangan milik murid sasaran
    if (v > 0) {
      d.hp -= v; d.flash = 0.14;
      if (d.st.sleep > 0) { d.st.sleep = 0; status(d, "Terbangun", "#e8dcff"); }
      ftext(headPos(d), String(v), { color: o.color || (o.big ? "#ffe0a0" : "#ffffff"), h: o.big ? 0.66 : (o.small ? 0.36 : 0.5), anchor: d, life: o.small ? 0.7 : 1 });
      if (o.dir) knock(d, o.dir, o.k ?? 2.6); else if (!o.small) knock(d, new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5), 1.4);
      if (d.wrap) { d.wrap.hp -= v; if (d.wrap.hp <= 0) breakWrap(d); }
    }
    if (o.st) applySt(d, o.st, o.from || hpos());
    if (d.hp <= 0) ko(d);
    return v;
  }
  function breakWrap(d) {
    if (!d.wrap) return;
    killObj(d.wrap.e); d.wrap = null;
    status(d, "Plastik pecah", "#c9d49a");
    burst(tmp.copy(dp(d)).setY(1.3), 18, { shape: "trash", color: C1, add: false, speed: 3.5 });
  }
  function applySt(d, st, from) {
    for (const key in st) {
      const v = st[key];
      switch (key) {
        case "slow": d.st.slow = Math.max(d.st.slow || 0, v[1]); d.stp.slow = Math.max(d.st.slow > v[1] ? d.stp.slow || 0 : 0, v[0]); status(d, "Lambat " + v[0] + "%", "#a9d4ff"); stVis(d, "slow", v[1], () => VIS.ring(new THREE.Color(0x8fc0ff), 0.5)); break;
        case "root": d.st.root = Math.max(d.st.root || 0, v); status(d, "Tertahan " + v + " dtk"); stVis(d, "root", v, VIS.root); break;
        case "stun": {   // stun poin: persen = poin / MP sasaran; 100% = STUN 1,5 dtk
          d.stp.stunPts = (d.stp.stunPts || 0) + v;
          const pct = Math.max(1, Math.round(d.stp.stunPts / Math.max(1, d.mp) * 100));
          if (pct >= 100 && d.ext) { d.stp.stunPts = 0; d.st.stunT = Math.max(d.st.stunT || 0, 1.5); status(d, "STUN 1.5 dtk", "#fff07a", 0.44); stVis(d, "stunT", 1.5, () => VIS.stars(d)); }
          else status(d, "Stun " + Math.min(99, pct) + "%", "#ffe27a", 0.38);
          break;
        }
        case "stunT": d.st.stunT = Math.max(d.st.stunT || 0, v); status(d, "STUN " + v + " dtk", "#fff07a", 0.44); stVis(d, "stunT", v, () => VIS.stars(d)); break;
        case "blind": d.st.blind = Math.max(d.st.blind || 0, v); status(d, "Buta " + v + " dtk", "#cfcfe0"); stVis(d, "blind", v, () => VIS.blind(d)); break;
        case "freeze": d.st.freeze = Math.max(d.st.freeze || 0, v); status(d, "Beku " + v + " dtk", "#c8f0ff"); stVis(d, "freeze", v, () => VIS.ice()); break;
        case "cage": d.st.cage = Math.max(d.st.cage || 0, v); status(d, "Terkurung " + v + " dtk", "#cfe0ff"); stVis(d, "cage", v, VIS.cage); break;
        case "antiheal": d.st.antiheal = Math.max(d.st.antiheal || 0, v); status(d, "Tak bisa heal " + v + " dtk", "#c9d49a"); break;
        case "regenDown": status(d, "Regen MP -" + v[0] + "%", "#8fb8ff"); d.st.regenDown = Math.max(d.st.regenDown || 0, v[1]); d.stp.regenDown = v[0]; break;
        case "weak": d.st.weak = Math.max(d.st.weak || 0, v[1]); d.stp.weak = v[0]; status(d, "Lemah " + v[0] + "% (" + v[1] + " dtk)", "#ff9aa8"); stVis(d, "weak", v[1], VIS.weak); break;
        case "silence": d.st.silence = Math.max(d.st.silence || 0, v); status(d, "BISU " + v + " dtk", "#e0d4ff", 0.4); stVis(d, "silence", v, () => VIS.rune(d)); break;
        case "sleep": later(st.slow ? st.slow[1] : 0, () => { if (d.ko) return; d.st.sleep = Math.max(d.st.sleep || 0, v); status(d, "Tertidur " + v + " dtk", "#d9c6ff", 0.4); zzz(d, v); }); break;
        case "push": shove(d, tmp.copy(dp(d)).sub(from), v); status(d, "Terdorong " + v + " m"); break;
        case "pull": shove(d, tmp.copy(from).sub(dp(d)), v); status(d, "Tertarik " + v + " m"); break;
        case "mpDrain": d.mp = Math.max(0, d.mp - v); ftext(tmp.copy(dp(d)).setY(headY(d) + 0.1), "-" + v + " MP", { color: "#7fb6ff", h: 0.42, anchor: d }); break;
        case "dot": d.dots.push({ dmg: v[0], every: v[1], t: v[2], acc: 0 }); status(d, M.id === "lira" ? "Terbakar " + v[2] + " dtk" : "Racun " + v[2] + " dtk", M.id === "lira" ? "#ffb070" : ericFx ? "#beff8a" : "#c79cff"); break;
        case "seal4": d.st.seal4 = Math.max(d.st.seal4 || 0, v); status(d, "Skill 4 tersegel " + v + " dtk", "#e0d4ff", 0.36); stVis(d, "seal4", v, () => VIS.rune(d, new THREE.Color(0xffffff))); break;
        case "heavy": d.st.heavy = Math.max(d.st.heavy || 0, v); status(d, "Tak bisa dash " + v + " dtk", "#c7c7e6"); break;
      }
    }
  }
  function zzz(d, dur) { for (let i = 0; i < Math.ceil(dur / 0.5); i++) later(i * 0.5, () => { if (!d.ko) ftext(tmp.copy(dp(d)).setY(headY(d) + 0.1), "z", { color: "#e8dcff", h: 0.32, vy: 0.6, life: 0.9 }); }); }
  function ko(d) {
    d.hp = 0; d.ko = d.ext ? 1e9 : 2.8; d.st = {}; d.stp = {}; d.dots = []; clearVis(d);   // murid kalah: tidak pulih lagi
    if (d.wrap) { killObj(d.wrap.e); d.wrap = null; }
    ftext(tmp.copy(dp(d)).setY(headY(d) + 0.3), "KO", { color: "#ff7466", h: 0.78, life: 1.4 });
    burst(tmp.copy(dp(d)).setY(1.2), 16, { shape: "dust", color: new THREE.Color(0xc9b28a), speed: 2.5, add: false });
    if (DOM && DOM.tgt === d) endDomain();
    if (d.ext && d.ext.onKO) d.ext.onKO();
  }

  /* ================= bidik & sasaran ================= */
  const angDiff = (a, b) => { let x = a - b; while (x > Math.PI) x -= Math.PI * 2; while (x < -Math.PI) x += Math.PI * 2; return x; };
  const yawTo = (p) => Math.atan2(p.x - hpos().x, p.z - hpos().z);
  const fwd = (yaw) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function pickTarget(r, yaw, cone = 40, strict = false) {
    let best = null, bestA = cone * DEG;
    for (const d of alive()) { if (DOM && d !== DOM.tgt) continue; const ds = dist2(dp(d), hpos()); if (ds > r + d.r + 0.3) continue; const a = Math.abs(angDiff(yawTo(dp(d)), yaw)); if (a < bestA) { bestA = a; best = d; } }
    if (best || strict) return best;
    let bd = Infinity;     // skill sasaran tunggal: kalau tidak ada di depan, kunci boneka terdekat dalam jangkauan
    for (const d of alive()) { if (DOM && d !== DOM.tgt) continue; const ds = dist2(dp(d), hpos()); if (ds <= r + d.r + 0.3 && ds < bd) { bd = ds; best = d; } }
    return best;
  }
  function aimPoint(r, yaw, distOverride) {
    if (distOverride == null) {
      // ketuk: titik langsung di lawan yang ada dalam jangkauan (yang paling searah didahulukan)
      let best = null, bestA = Math.PI + 0.1;
      for (const d of alive()) { const ds = dist2(dp(d), hpos()); if (ds > r + 0.4) continue; const a = Math.abs(angDiff(yawTo(dp(d)), yaw)); if (a < bestA) { bestA = a; best = d; } }
      if (best) return dp(best).clone().setY(0);
    }
    const dir = fwd(yaw), s0 = distOverride ?? r;
    for (let s = s0; s > 0.4; s -= 0.25) { const p = hpos().clone().addScaledVector(dir, s).setY(1); if (!ctx.blocked(p)) return p.setY(0); }
    return hpos().clone().setY(0);
  }
  const inArea = (p, rad) => alive().filter(d => dist2(dp(d), p) <= rad + d.r * 0.6);
  function inLine(from, yaw, len, w) {
    const dir = fwd(yaw); return alive().filter(d => {
      const dx = dp(d).x - from.x, dz = dp(d).z - from.z, t = dx * dir.x + dz * dir.z, lat = Math.abs(dx * dir.z - dz * dir.x);
      return t > -0.3 && t <= len + d.r && lat <= w / 2 + d.r;
    });
  }
  function inCone(from, yaw, r, ang) { return alive().filter(d => dist2(dp(d), from) <= r + d.r && Math.abs(angDiff(Math.atan2(dp(d).x - from.x, dp(d).z - from.z), yaw)) <= ang / 2 * DEG + 0.12); }
  function splitDmg(total, n) { const out = [], base = Math.floor(total / n); let rest = total - base * n; for (let i = 0; i < n; i++) out.push(base + (rest-- > 0 ? 1 : 0)); return out; }

  /* ================= proyektil ================= */
  const projLight = new THREE.PointLight(C2.getHex(), 0, 5, 2); scene.add(projLight);
  function projectile(sk, yaw, dmg, o = {}) {
    const from = o.from || tip();
    const shape = { can: "can", rock: "pebble", paper: "paper", glyph: "glyph", bamboospear: "bamboo", windspear: "wisp", hexplate: "hex", stroke: "paint", pollen: "dust", darkball: "glow", gravball: "glow", blink: "glow" }[sk.v] || SHAPE;
    const size = 0.3 * (sk.size || 1);
    const dark = sk.v === "darkball";
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(shape), color: dark ? new THREE.Color(0x050308) : col(), transparent: true, depthWrite: false, blending: (shape === "glow" && !dark) || ADD ? THREE.AdditiveBlending : THREE.NormalBlending }));
    s.scale.setScalar(size); s.position.copy(from); s.renderOrder = 4; scene.add(s);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("glow"), color: C2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }));
    glow.scale.setScalar(size * 2.1); s.add(glow); glow.scale.setScalar(2.1);
    if (sk.v === "windspear" || sk.v === "bamboospear") { s.material.rotation = 0; }
    flash(from, 0.35, C2, 0.18);
    // dari ujung tongkat, tapi tetap menuju garis bidik (ujung tongkat bisa di samping badan saat mengayun)
    const aimAt = hpos().clone().addScaledVector(fwd(yaw), Math.max(3, sk.r || 6)), dir = aimAt.sub(from).setY(0).normalize();
    if (o.fx) {
      s.visible = false;
      // Prediksi visual sampai kontak pertama. Uji tabrakan di bawah tetap menentukan hit.
      const nearest = inLine(from, Math.atan2(dir.x,dir.z), sk.r+.4, .45)
        .sort((a,b)=>dist2(dp(a),from)-dist2(dp(b),from))[0];
      const length = nearest ? Math.max(.15,dist2(dp(nearest),from)-.34-nearest.r*.8) : sk.r+.4;
      o.fx.arrival = .2 + length/(sk.speed || 16);
      o.fx.endPoint.copy(from).addScaledVector(dir,length).setY(1.22+hpos().y);
      if (nearest) o.fx.endPoint.lerp(tmp.copy(dp(nearest)).add(new THREE.Vector3(0,1.16,0)),.72);
    }
    projs.push({ s, glow, sk, dmg, dir, yaw, fx:o.fx, pos: from.clone(), dist: 0, max: (sk.r || 6) + 0.4, speed: sk.speed || (sk.arc ? 11 : 16), t: 0,
      hover: sk.hover || 0, curve: sk.curve ? (Math.random() - 0.5) * 2.4 : 0, base: from.y, spin: sk.spin ? 14 : 0 });
  }
  function updateProjs(dt) {
    projLight.intensity = 0;
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i]; p.t += dt;
      if (p.t < p.hover) { p.s.position.y += dt * 0.4; p.s.material.rotation += dt * 3; continue; }
      const step = p.speed * dt; p.dist += step; p.pos.addScaledVector(p.dir, step);
      const k = Math.min(1, p.dist / p.max);
      const side = tmp.set(p.dir.z, 0, -p.dir.x).multiplyScalar(Math.sin(k * Math.PI) * p.curve);
      p.s.position.copy(p.pos).add(side);
      p.s.position.y = p.sk.arc ? p.base + Math.sin(k * Math.PI) * 1.1 - k * (p.base - 1.0) : p.base + (1.22 - p.base) * Math.min(1, p.t * 8);
      if (p.sk.wobble) { const w = 1 + Math.sin(p.t * 30) * 0.15; p.s.scale.set(0.3 * (p.sk.size || 1) * w, 0.3 * (p.sk.size || 1) / w, 1); }
      if (p.spin) p.s.material.rotation += p.spin * dt;
      else if (p.sk.v === "windspear" || p.sk.v === "bamboospear") p.s.material.rotation = 0;
      if (p.sk.v === "blink") p.glow.material.opacity = Math.sin(p.t * 40) > 0 ? 1 : 0.2;
      projLight.position.copy(p.s.position); projLight.intensity = 2.5;
      if (!p.fx && Math.random() < 0.8) part(Math.random() < 0.5 ? "glow" : SHAPE, Math.random() < 0.5 ? C2 : col(), p.s.position, { size: 0.08 + Math.random() * 0.08, life: 0.3, vel: tmp2.copy(p.dir).multiplyScalar(-0.6).add(new THREE.Vector3(0, 0.3, 0)), add: Math.random() < 0.5 ? true : undefined });
      // black hole menyerap?
      if (BH && dist2(p.s.position, BH.pos) < 0.7) { absorbBH(p.dmg); kill(i); continue; }
      let target = null;
      for (const d of alive()) { if (dist2(dp(d), p.s.position) < 0.34 + d.r * 0.8 && p.s.position.y < dp(d).y + 2.3 && p.s.position.y > dp(d).y + 0.15) { target = d; break; } }
      const blocked = !p.sk.arc && ctx.blocked(p.s.position);
      if (target || p.dist >= p.max || blocked) {
        burst(p.s.position, target ? 14 : 7, { speed: target ? 3.2 : 2, size: 0.16 });
        flash(p.s.position, target ? 0.6 : 0.35, C2);
        if (target) {
          hit(target, p.dmg, { dir: p.dir, k: 2.6 + (p.sk.size || 1), st: p.sk.st, skill: true, from: hpos().clone() });
          if (p.sk.v === "can") burst(p.s.position, 14, { shape: "trash", color: C1, speed: 3.5, size: 0.17, add: false });
        }
        kill(i, target);
      }
    }
    function kill(i, target=null) {
      const p = projs[i];
      if (p.fx) {
        const point = p.s.position.clone();
        if (target) point.lerp(tmp.copy(dp(target)).add(new THREE.Vector3(0,1.16,0)),.72);
        p.fx.impact(point,!!target);
      }
      scene.remove(p.s); p.glow.material.dispose(); p.s.material.dispose(); projs.splice(i, 1);
    }
  }

  /* ================= jenis skill ================= */
  let DOM = null, BH = null;
  const RUN = {
    bolt(sk, c) {
      const n = sk.count || 1, per = splitDmg(sk.dmg, n);
      for (let j = 0; j < n; j++) {
        const off = n > 1 && !sk.seq ? (j - (n - 1) / 2) * (sk.spread || 0) / Math.max(1, n - 1) * DEG : 0;
        later(sk.seq ? j * sk.seq : j * 0.03, () => projectile(sk, c.yaw + off, per[j], {fx:c.fx}));
      }
    },
    zap(sk, c) {
      const from = tip(), list = inLine(hpos(), c.yaw, sk.r, 0.9).sort((a, b) => dist2(dp(a), hpos()) - dist2(dp(b), hpos()));
      const first = list[0];
      const end = first ? headPos(first).setY(1.25) : hpos().clone().addScaledVector(fwd(c.yaw), sk.r).setY(1.2);
      lightning(from, end, C1, 0.22, { w: 0.045 }); lightning(from, end, WHITE, 0.12, { w: 0.02, j: 0.3 });
      if (!first) return;
      hit(first, sk.dmg, { dir: fwd(c.yaw), skill: true });
      const ch = sk.st && sk.st.chain;
      if (ch) {
        let nb = null, bd = ch[1];
        for (const d of alive()) { if (d === first) continue; const ds = dist2(dp(d), dp(first)); if (ds < bd) { bd = ds; nb = d; } }
        if (nb) later(0.12, () => { lightning(headPos(first).setY(1.25), headPos(nb).setY(1.25), C1, 0.22, { w: 0.035 }); hit(nb, ch[0], { skill: true, small: true }); });
      }
    },
    line(sk, c) {
      const go = () => {
        const from = tip(), o = hpos().clone(), yaw = c.yaw, dir = fwd(yaw), targets = inLine(o, yaw, sk.r, sk.w || 1);
        const v = sk.v;
        const dealAt = (d, delay) => later(delay, () => hit(d, sk.dmg, { dir, skill: true, st: sk.st, from: o }));
        if (v === "lightning") {
          const end = o.clone().addScaledVector(dir, sk.r).setY(1.2);
          lightning(from, end, C1, 0.3, { w: 0.07, j: 0.35 }); lightning(from, end, WHITE, 0.2, { w: 0.03, j: 0.25 });
          screenFlash("rgba(170,140,255,1)", 0.18, 0.18); targets.forEach(d => dealAt(d, 0.02));
        } else if (v === "whip") {
          beam(from.setY(1.15), yaw, sk.r, 0.32, C1, 0.45, { grow: 0.12, retract: true, core: C2 });
          for (let s = 0.3; s < sk.r; s += 0.3) later(s / sk.r * 0.12, () => burst(o.clone().addScaledVector(dir, s).setY(1.15), 2, { shape: "ember", color: C1, speed: 1.2, size: 0.18, grav: -1 }));
          targets.forEach(d => dealAt(d, 0.12));
        } else if (v === "wave" || v === "dragon" || v === "spear") {
          const speed = v === "spear" ? 26 : v === "dragon" ? 12 : 8;
          const head = new THREE.Group(); head.position.copy(o).setY(v === "wave" ? 0.25 : 1.2); head.rotation.y = yaw; scene.add(head);
          if (v === "wave") { const m = new THREE.Mesh(G.cyl, glowMat(C1, 0.55, btex("stripes"))); m.scale.set(sk.w / 2, 0.6, sk.w / 2); m.rotation.z = Math.PI / 2; m.rotation.y = 0; m.position.y = 0.15; const half = new THREE.Mesh(G.box, glowMat(C1, 0.4)); half.scale.set(sk.w, 0.7, 0.35); half.position.y = 0.2; head.add(half); }
          if (v === "spear") { const m = new THREE.Mesh(G.box, glowMat(C1, 0.9)); m.scale.set(0.08, 0.08, 1.4); head.add(m); const c2 = new THREE.Mesh(G.box, glowMat(WHITE, 1)); c2.scale.set(0.03, 0.03, 1.5); head.add(c2); }
          const T = sk.r / speed;
          timed(head, T, (k, t) => {
            head.position.copy(o).addScaledVector(dir, sk.r * k).setY(v === "wave" ? 0.25 : 1.2);
            if (v === "dragon") {
              const p = head.position.clone(); p.addScaledVector(tmp.set(dir.z, 0, -dir.x), Math.sin(t * 14) * 0.45); p.y += Math.sin(t * 9) * 0.2;
              part("paint", col(), p, { size: 0.34, life: 0.5, vel: new THREE.Vector3(0, 0.4, 0), add: false });
              part("spark", C2.clone().lerp(WHITE, 0.4), p, { size: 0.22, life: 0.25, add: true });
              if (Math.random() < 0.3) lightning(p, p.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.8)), new THREE.Color(0xe8f0ff), 0.08, { w: 0.015 });
            } else if (v === "wave") {
              for (let i = 0; i < 3; i++) part("drop", C1, head.position.clone().add(tmp.set(dir.z, 0, -dir.x).multiplyScalar((Math.random() - 0.5) * sk.w)).setY(0.3 + Math.random() * 0.4), { size: 0.18, life: 0.5, vel: new THREE.Vector3(dir.x * 2, 1.5 + Math.random(), dir.z * 2), grav: 6, add: true });
            } else part("star", C1, head.position, { size: 0.2, life: 0.35, add: true });
          });
          targets.forEach(d => { const along = Math.max(0, (dp(d).x - o.x) * dir.x + (dp(d).z - o.z) * dir.z); dealAt(d, along / speed); });
          if (v === "wave") decal("stripes", C1, o.clone().addScaledVector(dir, sk.r / 2), sk.r / 2, 0.8, { op: 0.25 });
        } else {   // beam (cahaya)
          beam(from.setY(1.2), yaw, sk.r, 0.26, C1, 0.45, { grow: 0.06, core: WHITE });
          for (let s = 0.4; s < sk.r; s += 0.45) part("glow", C2, o.clone().addScaledVector(dir, s).setY(1.2), { size: 0.3, life: 0.6, add: true, vel: new THREE.Vector3(0, 0.3, 0) });
          targets.forEach(d => dealAt(d, 0.04));
        }
      };
      if (sk.delay) {    // melukis dulu (Leon)
        for (let i = 0; i < 12; i++) later(i * sk.delay / 12, () => part("paint", col(), tip().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, Math.random() * 0.5, (Math.random() - 0.5) * 0.7)), { size: 0.2, life: 0.6, add: false }));
        later(sk.delay, go);
      } else go();
    },
    cone(sk, c) {
      const o = hpos().clone(), from = tip();
      let list = inCone(o, c.yaw, sk.r, sk.ang);
      if (sk.single && list.length) list = [list.sort((a, b) => dist2(dp(a), o) - dist2(dp(b), o))[0]];
      if (sk.v === "mirrorflash") {
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), new THREE.MeshPhongMaterial({ color: 0xdfe6f5, shininess: 120, specular: 0xffffff, emissive: 0x303848, side: THREE.DoubleSide }));
        const rim = new THREE.Mesh(G.torus, solidMat(C1, 0.3)); rim.scale.setScalar(0.47); m.add(rim);
        const g = new THREE.Group(); g.add(m); g.position.copy(o).addScaledVector(fwd(c.yaw), 0.8).setY(1.6); g.rotation.y = c.yaw;
        timed(g, 0.9, (k, t) => { m.rotation.y = Math.sin(t * 6) * 0.3; m.scale.setScalar(Math.min(1, t * 6) * (1 - Math.max(0, k - 0.8) * 5)); });
        later(0.2, () => { screenFlash("rgba(255,255,255,1)", 0.35, 0.3); for (let i = 0; i < 30; i++) { const a = c.yaw + (Math.random() - 0.5) * sk.ang * DEG, v = fwd(a).multiplyScalar(8 + Math.random() * 4); part("glow", WHITE, g.position, { size: 0.3, life: 0.45, vel: v, add: true }); } });
        later(0.22, () => list.forEach(d => hit(d, sk.dmg, { dir: fwd(c.yaw), skill: true, st: sk.st })));
        return;
      }
      for (let i = 0; i < 26; i++) {      // semburan kabut es
        const a = c.yaw + (Math.random() - 0.5) * sk.ang * DEG, v = fwd(a).multiplyScalar((sk.r * 1.6) * (0.6 + Math.random() * 0.5)); v.y = (Math.random() - 0.3) * 0.6;
        later(i * 0.008, () => part(i % 3 ? "smoke" : SHAPE, i % 3 ? new THREE.Color(0xdff6ff) : C1, tip(), { size: 0.22, grow: 2, life: 0.55, vel: v, drag: 2.5, add: i % 3 ? true : undefined, op: 0.8 }));
      }
      later(0.1, () => list.forEach(d => hit(d, sk.dmg, { dir: fwd(c.yaw), skill: true, st: sk.st })));
    },
    target(sk, c) {
      const d = c.tgt, P = dp(d).clone().setY(0), n = sk.hits || 1, per = splitDmg(sk.dmg, n), delay = sk.delay ?? 0.25;
      if (!c.fx) VFX_TARGET(sk, d, P, delay);
      if (sk.dmg > 0) for (let i = 0; i < n; i++) later(delay + i * (sk.gap || 0), () => hit(d, per[i], { skill: true, st: i === 0 ? sk.st : null, from: hpos().clone(), dir: tmp.copy(P).sub(hpos()) }));
      else later(delay, () => { if (!d.ko) applySt(d, sk.st || {}, hpos().clone()); });
    },
    area(sk, c) {
      const P = c.pt, delay = sk.delay ?? 0.35, rad = (sk.d || 2) / 2;
      VFX_AREA(sk, P, rad, delay);
      if (sk.strikes) {
        for (let i = 0; i < sk.strikes; i++) later(delay + i * sk.every, () => {
          const list = inArea(P, rad), d = list.length ? list[(Math.random() * list.length) | 0] : null;
          const q = d ? dp(d).clone().setY(0) : P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 1.6, 0, (Math.random() - 0.5) * rad * 1.6));
          VFX_STRIKE(sk, q);
          if (d) hit(d, sk.dmg, { skill: true, st: sk.st, small: sk.strikes > 10 });
        });
        return;
      }
      const ticks = sk.ticks || 1, per = splitDmg(sk.dmg, ticks);
      for (let i = 0; i < ticks; i++) later(delay + (ticks > 1 ? i * (sk.dur / ticks) : 0), () => {
        const list = inArea(P, rad), solo = sk.solo && alive().length === 1 && list.length === 1 ? sk.solo : 1;   // musuh tinggal satu
        list.forEach(d => hit(d, per[i] * solo, { skill: true, big: sk.dmg >= 120, st: i === 0 ? sk.st : null, from: P, dir: tmp.copy(dp(d)).sub(P) }));
        if (sk.ring) inArea(P, sk.ring.d / 2).filter(d => !list.includes(d)).forEach(d => hit(d, sk.ring.dmg, { skill: true, from: P }));
        if (solo > 1) heroStatus("Musuh tinggal satu: x" + solo, "#d9c6ff");
      });
      if (sk.burn) later(delay, () => zone({ d: sk.d, dur: sk.burn.dur, dps: sk.burn.dps, v: "burn" }, P.clone()));
      if (sk.self && sk.self.heal) later(delay, () => heroHeal(sk.self.heal));
    },
    zone(sk, c) { zone(sk, sk.at === "self" ? hpos().clone().setY(0) : c.pt, sk.follow); },
    nova(sk, c) {
      const rad = sk.d / 2, delay = sk.delay ?? 0.1, ticks = sk.ticks || 1, per = splitDmg(sk.dmg, ticks);
      if (!c.fx) VFX_NOVA(sk, rad, delay);
      if (sk.spin) { H.lock = Math.max(H.lock, sk.dur); const y0 = ctx.getYaw(); timed(null, sk.dur, (k) => ctx.setYaw(y0 + k * sk.spin * Math.PI * 2)); }
      for (let i = 0; i < ticks; i++) later(delay + (ticks > 1 ? (i + 0.5) * (sk.dur / ticks) : 0), () => {
        const P = hpos().clone();
        inArea(P, rad).forEach(d => { if (per[i] > 0) hit(d, per[i], { skill: true, big: sk.dmg >= 120, st: i === 0 ? sk.st : null, from: P, dir: tmp.copy(dp(d)).sub(P) }); else if (i === 0 && sk.st) applySt(d, sk.st, P); });
      });
      if (sk.self && sk.self.dmg) later(delay, () => heroHurt(sk.self.dmg));
    },
    heal(sk, c) {
      if (!c.fx) VFX_HEAL(sk);
      later(0.15, () => {
        heroHeal(sk.amt, sk.to === "team" ? " (tim)" : "");
        if (sk.cleanse) { heroStatus(M.id === "dinara" ? "Racun & larangan heal hilang" : "Buta & lambat hilang", "#e8fff0"); H.slowSelf.t = 0; }
        if (sk.regenBuff) { H.regenBuff = { pct: sk.regenBuff[0], t: sk.regenBuff[1] }; heroStatus("Regen MP +" + sk.regenBuff[0] + "% " + sk.regenBuff[1] + " dtk", "#8fb8ff"); }
      });
    },
    shield(sk) {
      clearShield();
      H.shield = sk.amt || 0; H.shieldT = sk.dur; H.blocks = sk.blocks || 0; H.thorns = sk.thorns || 0; H.onEnd = sk.onEnd || null;
      heroStatus(sk.blocks ? "Tahan " + sk.blocks + " serangan" : "Shield " + sk.amt + (sk.team ? " (tim)" : ""), "#9fd8ff");
      if (sk.thorns) later(0.3, () => heroStatus("Balas " + sk.thorns + " dmg", "#d9c6ff"));
      if (sk.selfSlow) { H.slowSelf = { pct: sk.selfSlow, t: sk.dur }; later(0.5, () => heroStatus("Lambat " + sk.selfSlow + "%", "#a9d4ff")); }
      VFX_SHIELD(sk);
    },
    wall(sk, c) {
      const P = hpos().clone().addScaledVector(fwd(c.yaw), sk.at).setY(0);
      const g = new THREE.Group(); g.position.copy(P); g.rotation.y = c.yaw;
      let mat, list = [];
      if (sk.v === "bamboo") {
        mat = solidMat(C1, 0.2);
        for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(G.cylS, mat); m.position.x = (i - 2) * (sk.w / 5); m.userData.h = 2.1 + Math.random() * 0.5; m.scale.set(0.1, 0.01, 0.1); g.add(m); list.push(m); for (const y of [0.55, 1.15, 1.75]) { const ring = new THREE.Mesh(G.torus, solidMat(C2, 0.3)); ring.scale.setScalar(0.105); ring.rotation.x = Math.PI / 2; ring.position.y = y; m.add(ring); ring.scale.set(1.05, 1.05, 1.05); ring.position.y = y / 2.3; } }
      } else if (sk.v === "sand") {
        mat = solidMat(C1, 0.15); const m = new THREE.Mesh(G.box, mat); m.userData.h = 1.8; m.scale.set(sk.w, 0.01, 0.45); m.position.y = 0; g.add(m); list.push(m); m.geometry = G.box;
      } else {
        mat = glowMat(C1, 0.55, btex("hexgrid")); const m = new THREE.Mesh(G.plane, mat); m.userData.h = 2.2; m.scale.set(sk.w, 0.01, 1); g.add(m); list.push(m); m.userData.plane = true;
      }
      timed(g, sk.dur, (k, t) => {
        const up = Math.min(1, t / 0.25), down = Math.min(1, (sk.dur - t) / 0.3);
        for (const m of list) {
          const h = m.userData.h * up * down;
          if (m.userData.plane) { m.scale.y = Math.max(0.01, h); m.position.y = h / 2; }
          else if (m.geometry === G.box) { m.scale.y = Math.max(0.01, h); m.position.y = h / 2; }
          else m.scale.y = Math.max(0.01, h);
        }
        if (sk.v === "sand" && Math.random() < 0.4) part("dust", C1, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * sk.w, Math.random() * 1.6, 0)), { size: 0.25, life: 0.7, vel: new THREE.Vector3(0, 0.6, 0), add: false });
      }, () => burst(P.clone().setY(1), 18, { shape: sk.v === "bamboo" ? "bamboo" : sk.v === "sand" ? "dust" : "hex", color: C1, speed: 2.5 }));
      heroStatus((sk.v === "hex" ? "Dinding " : "Menahan ") + sk.amt + " dmg", "#9fd8ff");
      burst(P.clone().setY(0.3), 14, { shape: SHAPE === "hex" ? "hex" : "dust", color: C1, speed: 2.5, add: SHAPE === "hex" ? true : false });
    },
    dash(sk, c) {
      const from = hpos().clone(), dir = fwd(c.yaw), hitSet = new Set();
      H.lock = Math.max(H.lock, 0.3); ctx.setYaw(c.yaw);
      timed(null, 0.28, (k) => {
        const p = from.clone().addScaledVector(dir, sk.dist * Math.min(1, k * 1.05)); ctx.moveHero(p, true);
        for (let i = 0; i < 3; i++) part(i ? "star" : "glow", i ? C1 : C2, hpos().clone().setY(0.6 + Math.random() * 0.9), { size: 0.24, life: 1.1, add: true, vel: new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.2, (Math.random() - 0.5) * 0.4) });
        for (const d of inArea(hpos(), sk.w / 2)) if (!hitSet.has(d)) { hitSet.add(d); hit(d, sk.dmg, { skill: true, dir }); }
      });
    },
    tele(sk, c) {
      const old = hpos().clone();
      if (sk.mode === "behind") {
        const d = c.tgt; sinkFx(old);
        later(0.25, () => {
          if (d.ko) return;
          const dir = tmp.copy(dp(d)).sub(hpos()).setY(0).normalize(), p = dp(d).clone().addScaledVector(dir, d.r + 0.75);
          ctx.moveHero(p); ctx.setYaw(yawTo(dp(d))); sinkFx(hpos().clone(), true);
          later(0.12, () => { hit(d, sk.dmg, { skill: true, dir }); part("glow", C2, headPos(d), { size: 0.8, life: 0.3, grow: 1, add: true }); });
        });
        H.lock = Math.max(H.lock, 0.45);
        return;
      }
      // Rokade: mundur 3 m, tinggalkan bayangan benteng
      const p = old.clone().addScaledVector(fwd(ctx.getYaw()), -sk.dist); ctx.moveHero(p); sinkFx(old); sinkFx(hpos().clone(), true);
      heroHeal(sk.heal);
      const rook = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("rook"), color: 0x2a2730, transparent: true, depthWrite: false, opacity: 0.85 }));
      rook.scale.set(1.3, 1.6, 1); rook.position.copy(old).setY(0.8);
      timed(rook, sk.rookDur, (k) => { rook.material.opacity = 0.85 * Math.min(1, (1 - k) * 4); });
      decal("circle", C2, old, 0.8, sk.rookDur, { op: 0.6, spin: 1 });
      ftext(old.clone().setY(1.9), "Benteng " + sk.rook + " HP", { color: "#d9d2c0", h: 0.34 });
    },
    multi(sk, c) {
      const o = hpos().clone(), dir = fwd(c.yaw), side = new THREE.Vector3(dir.z, 0, -dir.x);
      for (const [f, s, dmg, delay, piece] of sk.pts) {
        const P = o.clone().addScaledVector(dir, f).addScaledVector(side, s).setY(0);
        later(delay, () => {
          if (piece) {
            const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(piece), color: delay ? 0x2b2833 : 0xe8e3d4, transparent: true, depthWrite: false }));
            sp.scale.set(0.8, 1.0, 1); sp.position.copy(P).setY(3);
            timed(sp, 1.0, (k, t) => { sp.position.y = Math.max(0.5, 3 - t * 14); sp.material.opacity = Math.min(1, (1 - k) * 4); });
            later(0.18, () => { ringWave(P, sk.d / 2 + 0.2, C2, 0.45); burst(P.clone().setY(0.4), 8, { shape: "glow", color: C2, speed: 2 }); inArea(P, sk.d / 2).forEach(d => hit(d, dmg, { skill: true })); });
            decal("chess", WHITE, P, sk.d / 2 + 0.3, 1.0, { add: false, op: 0.35 });
          } else {
            boom(P, sk.d / 2, 0.9); shake(0.05, 0.18);
            inArea(P, sk.d / 2).forEach(d => hit(d, dmg, { skill: true, from: P, dir: tmp.copy(dp(d)).sub(P) }));
          }
        });
      }
    },
    mine(sk, c) {
      const P = c.pt.clone(); const e = decal("circle", C1, P, sk.d / 2 + 0.15, sk.dur, { op: 0.5, spin: 0.5 });
      let armed = 0.5, done = false; heroStatus("Ranjau dipasang", "#ffd0a0");
      timed(null, sk.dur, (k, t) => {
        if (done) return; e.o.material.opacity = 0.35 + 0.3 * (Math.sin(t * (t > sk.dur - 2 ? 20 : 5)) * 0.5 + 0.5);
        if (t < armed) return;
        const list = inArea(P, sk.d / 2 + 0.1);
        if (list.length) { done = true; killObj(e); boom(P, 1.0, 1); shake(0.06, 0.2); list.forEach(d => hit(d, sk.dmg, { skill: true, from: P, dir: tmp.copy(dp(d)).sub(P) })); }
      });
    },
    wrap(sk, c) {
      const d = c.tgt; heroStatus("Plastik Sampah!", "#c9d49a");
      later(0.35, () => {
        if (d.ko) return;
        if (d.wrap) killObj(d.wrap.e);
        const bag = VIS.bag(); const e = timed(bag, 10, (k, t) => { bag.userData.up(t); if (Math.random() < 0.08) part("bug", new THREE.Color(0x222222), tmp.copy(dp(d)).setY(1.6 + Math.random() * 0.6), { size: 0.08, life: 0.8, vel: new THREE.Vector3((Math.random() - 0.5), 0.3, (Math.random() - 0.5)), add: false }); }, () => { if (d.wrap && d.wrap.e === e) d.wrap = null; }, d.g);
        d.wrap = { e, hp: sk.hp, acc: 0, dps: sk.dps };
        status(d, "Tersegel plastik", "#c9d49a", 0.4);
        burst(tmp.copy(dp(d)).setY(1.2), 12, { shape: "trash", color: C1, add: false, speed: 2.5 });
      });
    },
    seal(sk, c) {
      const d = c.tgt;
      later(0.3, () => {
        if (d.ko) return;
        d.st.sealed = sk.dur; status(d, "Tersegel " + sk.dur + " dtk", "#d6f4ff", 0.42);
        spikes(dp(d), { n: 9, r: 0.55, h: 2.4, w: 0.42, layout: "ring", inward: 0.35, life: sk.dur, rise: 0.35, mat: new THREE.MeshPhongMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.8, shininess: 100, specular: 0xffffff, emissive: 0x2a4a5a }) });
        stVis(d, "seal", sk.dur, () => VIS.ice(new THREE.Color(0xd6f4ff), 0.55, 1.05, 2.4));
        later(sk.dur, () => { if (d.ko) return; d.st.sealed = 0; burst(tmp.copy(dp(d)).setY(1.2), 30, { shape: "shard", color: C1, speed: 4.5, size: 0.22 }); shake(0.06, 0.2); hit(d, sk.dmg, { skill: true, big: true }); });
      });
    },
    ink(sk, c) {
      const d = c.tgt;
      later(0.3, () => {
        if (d.ko) return;
        d.dots.push({ dmg: sk.dps, every: 1, t: Infinity, acc: 0, ink: true });
        stVis(d, "ink", Infinity, () => VIS.stain(d, new THREE.Color(0x24203a)));
        status(d, "Tinta permanen: -" + sk.dps + "/dtk", "#b9a6ff", 0.38);
        burst(tmp.copy(dp(d)).setY(1.3), 14, { shape: "drop", color: C1, add: false, speed: 2.5 });
      });
    },
    domain(sk, c) {
      const d = c.tgt; if (DOM) endDomain();
      const mid = hpos().clone().add(dp(d)).multiplyScalar(0.5).setY(0), R = Math.max(3.2, dist2(hpos(), dp(d)) / 2 + 1.6);
      screenFlash("rgba(30,24,44,1)", 0.55, 0.6); darken(0.45, sk.dur);
      const board = decal("chess", WHITE, mid, R, sk.dur, { add: false, op: 0.82, fadeIn: 0.5 });
      const wallM = new THREE.Mesh(G.cyl, glowMat(C2, 0.3, btex("stripes"))); wallM.scale.set(R, 3, R); wallM.position.copy(mid).setY(1.5);
      const wall = timed(wallM, sk.dur, (k, t) => { wallM.material.opacity = 0.18 + 0.08 * Math.sin(t * 3); wallM.rotation.y += 0.003; });
      DOM = { tgt: d, mid, R, mult: sk.mult, t: sk.dur, objs: [board, wall] };
      ftext(mid.clone().setY(2.6), "LEGION PLAY · domain duel", { color: "#e8e0ff", h: 0.5, life: 1.8 });
      later(0.6, () => heroStatus("Skill x" + sk.mult + " di dalam domain", "#d9c6ff"));
    },
    blackhole(sk, c) {
      const P = c.pt.clone().setY(1.3), mp = c.cost;
      if (BH) endBH(true);
      const g = new THREE.Group(); g.position.copy(P);
      const core = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0x000000 })); core.scale.setScalar(0.35); g.add(core);
      const ring1 = new THREE.Mesh(G.torus, glowMat(new THREE.Color(0xff9c50), 0.9)); ring1.rotation.x = Math.PI / 2.3; ring1.scale.setScalar(0.62); g.add(ring1);
      const ring2 = new THREE.Mesh(G.torus, glowMat(new THREE.Color(0xa070ff), 0.8)); ring2.rotation.x = Math.PI / 1.8; ring2.scale.setScalar(0.75); g.add(ring2);
      const disk = new THREE.Mesh(G.plane, glowMat(new THREE.Color(0x9a6aff), 0.5, btex("swirl"))); disk.rotation.x = -Math.PI / 2.3; disk.scale.setScalar(2.2); g.add(disk);
      BH = { pos: P, mp, g, t: sk.dur, d: sk.d, dmg: sk.dmg, eaten: new Set(), held: new Set(), core, ring1, ring2, disk };
      timed(g, sk.dur + 0.1, (k, t) => {
        const s = 0.6 + Math.min(1, BH ? BH.mp / 300 : 1) * 0.8;
        core.scale.setScalar(0.35 * s); ring1.scale.setScalar(0.62 * s); ring2.scale.setScalar(0.75 * s); disk.scale.setScalar(2.2 * s);
        disk.rotation.z += 0.08; ring1.rotation.z += 0.05; ring2.rotation.z -= 0.04;
        if (Math.random() < 0.7) { const a = Math.random() * 6.28, r = sk.d / 2; part("glow", Math.random() < 0.5 ? new THREE.Color(0xff9c50) : new THREE.Color(0x9a6aff), P.clone().add(new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5), Math.sin(a) * r)), { size: 0.12, life: 0.6, vel: new THREE.Vector3(-Math.cos(a) * r * 1.6, 0, -Math.sin(a) * r * 1.6), add: true }); }
      });
      ftext(P.clone().setY(2.6), "MP black hole: " + mp, { color: "#c6b0ff", h: 0.46, life: 1.6 });
      decal("swirl", new THREE.Color(0x5a3a9a), P.clone().setY(0), sk.d / 2, sk.dur, { op: 0.45, spin: -2 });
    },
    clone(sk) {
      if (!ctx.makeGhost) return;
      if (!H.clone) H.clone = { g: ctx.makeGhost(), t: 0 };
      const cl = H.clone; cl.t = sk.dur; cl.g.group.visible = true; cl.g.group.position.copy(hpos());
      sinkFx(hpos().clone(), true); heroStatus("Bayangan: damage dibagi 2 (" + sk.dur + " dtk)", "#dfe4f5");
    },
    mirror(sk, c) {
      if (H.mirror) killObj(H.mirror.e);
      const yaw = c.yaw, g = new THREE.Group();
      const shape = new THREE.Shape(); shape.absellipse(0, 0, 0.55, 0.9, 0, Math.PI * 2);
      const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 32), new THREE.MeshPhongMaterial({ color: 0xc9d2e6, emissive: 0x2a3040, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
      const frame = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48), solidMat(new THREE.Color(0x8a8fa0), 0.2)); frame.scale.set(0.57, 0.92, 1);
      g.add(glass, frame); g.rotation.y = yaw;
      const e = timed(g, sk.dur, (k, t) => { g.position.copy(hpos()).addScaledVector(fwd(yaw), 1.1).setY(1.15); glass.material.opacity = 0.92 * Math.min(1, (1 - k) * 5); g.scale.setScalar(Math.min(1, t * 5)); if (Math.random() < 0.1) part("glow", C2, g.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.4, 0)), { size: 0.15, life: 0.4, add: true }); });
      H.mirror = { e, amt: sk.amt };
      heroStatus("Cermin: pantul s/d " + sk.amt + " dmg (" + sk.dur + " dtk)", "#dfe4f5");
    },
    reflect(sk) {
      const g = new THREE.Group(); const mat = flatMat(C1, 0.85, btex("frame"));
      for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(G.plane, mat); p.scale.set(1.6, 2.1, 1); const a = i * Math.PI / 2; p.position.set(Math.sin(a) * 0.95, 1.05, Math.cos(a) * 0.95); p.rotation.y = a; g.add(p); }
      timed(g, sk.dur, (k, t) => { g.position.copy(hpos()); g.rotation.y = t * 0.6; mat.opacity = 0.85 * Math.min(1, t * 5) * Math.min(1, (1 - k) * 5); if (Math.random() < 0.3) part("paint", col(), hpos().clone().add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2)), { size: 0.18, life: 0.6, add: false }); });
      decal("circle", C1, hpos(), sk.d / 2, sk.dur, { op: 0.55, spin: 0.6, up: (m) => m.position.set(hpos().x, 0.04, hpos().z) });
      H.reflect = { amt: sk.amt, t: sk.dur }; heroStatus("Pantul s/d " + sk.amt + " dmg (" + sk.dur + " dtk)", "#ffd9b8");
    },
    global(sk) {
      darken(0.85, 1.4); screenFlash("rgba(0,0,0,1)", 0.7, 1.2);
      const eyes = [];
      for (const s of [-1, 1]) { const e = part("glow", new THREE.Color(0xff2030), hpos().clone().setY(1.62).addScaledVector(fwd(ctx.getYaw() + s * 0.35), 0.18), { size: 0.12, life: 1.0, add: true }); if (e) eyes.push(e); }
      later(sk.delay ?? 1, () => {
        for (const d of alive()) {
          const P = dp(d).clone().setY(0);
          decal("abyss", new THREE.Color(0x0a0608), P, 1.0, 0.8, { add: false, op: 0.9 });
          for (let i = 0; i < 16; i++) part("smoke", i % 2 ? new THREE.Color(0x120810) : C1, P.clone().setY(0.2), { size: 0.5, life: 0.8, vel: new THREE.Vector3((Math.random() - 0.5) * 1.5, 3 + Math.random() * 2, (Math.random() - 0.5) * 1.5), grow: 1.5, add: false });
          flash(P.clone().setY(1), 1.4, C2, 0.35);
          hit(d, sk.dmg, { skill: true, big: true, st: sk.st });
        }
        shake(0.09, 0.3);
      });
    },
  };

  /* ---------- zona yang bertahan ---------- */
  function zone(sk, P, follow) {
    const rad = sk.d / 2, center = () => follow ? hpos().clone().setY(0) : P;
    const e = VFX_ZONE(sk, P, rad, follow);
    let acc = 0, first = new Set();
    timed(null, sk.dur, (k, t, dt) => {
      const C = center();
      if (sk.selfSpeed) H.inSnow = dist2(hpos(), C) <= rad;
      acc += dt;
      for (const d of inArea(C, rad)) {
        if (sk.slow) { d.st.slow = Math.max(d.st.slow || 0, 0.5); if (!first.has(d)) status(d, "Lambat " + sk.slow + "%", "#a9d4ff"); }
        if (!first.has(d)) { first.add(d); if (sk.st) applySt(d, sk.st, C); }
      }
      while (acc >= 1) {
        acc -= 1;
        if (sk.dps) inArea(C, rad).forEach(d => hit(d, sk.dps, { skill: true, small: true }));
        if (sk.heal && dist2(hpos(), C) <= rad + 0.2) heroHeal(sk.heal);
      }
    }, () => { if (sk.selfSpeed) H.inSnow = false; if (e) killObj(e); });
    if (sk.selfSpeed) heroStatus("Lari +" + sk.selfSpeed + "% di atas salju", "#e8f4ff");
  }

  /* ================= visual per skill ================= */
  function sinkFx(P, rise) {
    decal("abyss", ADD ? C1 : new THREE.Color(0x0c0a12), P, 0.75, 0.6, { add: ADD, op: 0.8 });
    for (let i = 0; i < 14; i++) part(SHAPE === "smoke" ? "smoke" : "glow", ADD ? C2 : C1, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.6, Math.random() * (rise ? 1.6 : 0.5), (Math.random() - 0.5) * 0.6)), { size: 0.35, life: 0.6, vel: new THREE.Vector3(0, rise ? 1.2 : -0.6, 0), add: ADD, grow: 1 });
  }
  function boom(P, r, sz = 1) {
    flash(P.clone().setY(0.8), 2.2 * r * sz, new THREE.Color(0xffb070), 0.35);
    flash(P.clone().setY(0.8), 1.5 * r * sz, C2, 0.4);
    burst(P.clone().setY(0.5), 22, { shape: "ember", color: new THREE.Color(0xffa060), speed: 5 * r, size: 0.25, grav: 2, add: true });
    for (let i = 0; i < 6; i++) part("smoke", new THREE.Color(0x3a3036), P.clone().setY(0.6), { size: 0.6 * r, grow: 1.6, life: 1.0, vel: new THREE.Vector3((Math.random() - 0.5) * 2, 1.2, (Math.random() - 0.5) * 2), add: false, op: 0.6 });
    ringWave(P, r * 1.3, new THREE.Color(0xffa060), 0.4);
    decal("crack", new THREE.Color(0x1a1010), P, r * 0.9, 2.0, { add: false, op: 0.55 });
  }
  function rainFx(P, rad, dur, shape, color, o = {}) {
    timed(null, dur, () => { for (let i = 0; i < (o.rate ?? 2); i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * rad; part(shape, color || col(), P.clone().add(new THREE.Vector3(Math.cos(a) * r, o.h ?? 4, Math.sin(a) * r)), { size: o.size ?? 0.18, life: o.life ?? 0.6, vel: new THREE.Vector3(o.vx ?? 0, -(o.speed ?? 7), 0), add: o.add, spin: 3 }); } });
  }
  function cloud(P, dur, color = new THREE.Color(0x3a3a46)) {
    timed(null, dur, () => { if (Math.random() < 0.5) part("smoke", color, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.2, 3.6 + Math.random() * 0.3, (Math.random() - 0.5) * 1.2)), { size: 0.9, life: 0.9, add: false, op: 0.75, grow: 0.3 }); });
  }

  function VFX_TARGET(sk, d, P, delay) {
    const v = sk.v, top = headPos(d);
    switch (v) {
      case "thornring": spikes(P, { n: 10, r: 0.62, h: 1.0, w: 0.1, inward: 0.55, life: 0.9, rise: 0.22 }); decal("crack", C1, P, 0.8, 1.2, { add: false, op: 0.6 }); break;
      case "spike": for (let i = 0; i < 3; i++) later(i * (sk.gap || 0.3), () => { spikes(P.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0, (Math.random() - 0.5) * 0.5)), { n: 1, r: 0.05, h: 1.1, w: 0.2, life: 0.55, rise: 0.08 }); burst(P.clone().setY(0.3), 8, { shape: "pebble", color: new THREE.Color(0x5a5048), add: false, speed: 2.5 }); shake(0.03, 0.12); }); break;
      case "heart": part("glow", C1, top.clone().setY(1.3), { size: 0.15, life: delay, grow: 3, add: true }); later(delay, () => { spikes(P, { n: 6, r: 0.12, h: 1.0, w: 0.15, layout: "cluster", life: 0.35, tilt: 0.8, mat: new THREE.MeshPhongMaterial({ color: 0xc8f0ff, transparent: true, opacity: 0.85, emissive: 0x204050 }) }); burst(top.clone().setY(1.3), 24, { shape: "shard", color: C1, speed: 4.5, size: 0.2 }); }); break;
      case "burn": for (let i = 0; i < 25; i++) later(i * 0.2, () => { if (d.ko) return; part("ember", i % 2 ? C1 : C2, dp(d).clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.2 + Math.random() * 1.4, (Math.random() - 0.5) * 0.5)), { size: 0.3 + 0.2 * Math.sin(i / 25 * Math.PI), life: 0.6, vel: new THREE.Vector3(0, 1.4, 0), add: true }); if (i % 3 === 0) part("smoke", new THREE.Color(0x3a3030), dp(d).clone().setY(1.8), { size: 0.4, life: 0.8, vel: new THREE.Vector3(0, 0.9, 0), add: false, op: 0.4, grow: 1 }); }); break;
      case "pieces": decal("chess", WHITE, P, 1.3, delay + 0.6, { add: false, op: 0.45 }); ["queen", "rook", "bishop"].forEach((pc, i) => { const a = i / 3 * Math.PI * 2, sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(pc), color: i % 2 ? 0x2b2833 : 0xe8e3d4, transparent: true, depthWrite: false })); sp.scale.set(0.8, 1.0, 1); timed(sp, delay + 0.4, (k, t) => { const r = 1.5 * Math.max(0, 1 - t / delay); sp.position.set(P.x + Math.sin(a) * (r + 0.4), 0.55, P.z + Math.cos(a) * (r + 0.4)); sp.material.opacity = Math.min(1, (1 - k) * 4); }); }); later(delay, () => { flash(top.clone().setY(1.2), 1.4, C2); burst(top.clone().setY(1.2), 18, { shape: "glow", color: C2, speed: 3 }); }); break;
      case "stink": for (let i = 0; i < 18; i++) later(i * 0.015, () => part("smoke", i % 2 ? new THREE.Color(0x7a7a3a) : new THREE.Color(0x5a4a2a), tip(), { size: 0.3, grow: 2.5, life: 0.6, vel: tmp.copy(P).setY(1.3).sub(tip()).multiplyScalar(2.2).add(new THREE.Vector3((Math.random() - 0.5), Math.random() * 0.5, (Math.random() - 0.5))), add: false, op: 0.75 })); later(delay, () => { for (let i = 0; i < 6; i++) later(i * 0.25, () => part("wisp", new THREE.Color(0x8a9a4a), top.clone().setY(headY(d) + 0.3), { size: 0.35, life: 0.6, vel: new THREE.Vector3(0, 0.6, 0), add: false })); }); break;
      case "strike": cloud(P, delay + 0.3); later(delay, () => { lightning(P.clone().setY(4), P.clone().setY(0.1), C1, 0.35, { w: 0.09, j: 0.5 }); lightning(P.clone().setY(4), P.clone().setY(0.1), WHITE, 0.25, { w: 0.035 }); decal("crack", C1, P, 0.9, 1.6, { op: 0.8 }); screenFlash("rgba(180,150,255,1)", 0.25, 0.2); shake(0.06, 0.2); }); break;
      case "datura": later(0.05, () => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("flower"), color: 0xe6d8ff, transparent: true, depthWrite: false })); f.position.copy(P).addScaledVector(fwd(yawTo(P) + Math.PI), 0.5).setY(0.6); timed(f, 1.2, (k, t) => { f.scale.setScalar(0.7 * Math.min(1, t * 4)); f.material.opacity = Math.min(1, (1 - k) * 4); }); }); later(delay, () => burst(top.clone().setY(1.4), 20, { shape: "dust", color: new THREE.Color(0xb48aff), speed: 2, size: 0.18, add: false })); break;
      case "spring": later(0.05, () => spikes(P.clone().addScaledVector(fwd(yawTo(P) + Math.PI), 0.3), { n: 3, r: 0.2, h: 1.6, w: 0.07, geo: G.cylS, layout: "cluster", tilt: 0.5, life: 0.6, rise: 0.12 })); later(delay, () => burst(P.clone().setY(0.4), 12, { shape: "bamboo", color: C1, speed: 3 })); break;
      case "shadowslash": decal("abyss", new THREE.Color(0x120c1a), P.clone().addScaledVector(fwd(yawTo(P) + Math.PI), 0.4), 0.9, 0.7, { add: false, op: 0.85 }); later(delay, () => { for (let i = 0; i < 10; i++) part("smoke", C1, P.clone().setY(0.1 + i * 0.18), { size: 0.4, life: 0.4, vel: new THREE.Vector3(0, 3, 0), add: false }); part("wisp", C2, top.clone().setY(1.2), { size: 1.2, life: 0.25, add: true, rot: 0.6 }); }); break;
      case "hands": for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; later(i * 0.05, () => spikes(P.clone().add(new THREE.Vector3(Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45)), { n: 1, r: 0, h: 1.2, w: 0.09, life: 1.4, rise: 0.3, inward: 0.3, mat: solidMat(new THREE.Color(0x1a1424), 0.1) })); } decal("abyss", new THREE.Color(0x0c0812), P, 0.9, 1.6, { add: false, op: 0.85 }); break;
      case "crush": for (let i = 0; i < 30; i++) later(i * 0.018, () => { const a = Math.random() * 6.28, r = 1.4; part(Math.random() < 0.5 ? "pebble" : "glow", Math.random() < 0.5 ? C1 : C2, top.clone().setY(1.2).add(new THREE.Vector3(Math.cos(a) * r, (Math.random() - 0.5) * 1.2, Math.sin(a) * r)), { size: 0.16, life: 0.45, vel: new THREE.Vector3(-Math.cos(a) * 3, 0, -Math.sin(a) * 3), add: false }); }); later(delay, () => { ringWave(P, 1.2, C2, 0.4); decal("crack", C1, P, 1.0, 1.6, { add: false, op: 0.6 }); shake(0.07, 0.25); }); break;
      case "sealmark": { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("rune"), color: C1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); timed(s, delay + 0.6, (k, t) => { s.position.copy(top).setY(headY(d) + 0.35); s.scale.setScalar(0.6 * Math.min(1, t * 5)); s.material.rotation = t * 4; s.material.opacity = Math.min(1, (1 - k) * 4); }); break; }
      case "smokewrap": for (let i = 0; i < 20; i++) later(i * 0.03, () => { const a = i * 0.9; part("smoke", i % 3 ? new THREE.Color(0x140c12) : C2, dp(d).clone().add(new THREE.Vector3(Math.cos(a) * 0.45, 0.6 + i * 0.05, Math.sin(a) * 0.45)), { size: 0.4, life: 0.8, add: false, op: 0.8 }); }); break;
      case "bighand": { const hand = new THREE.Group(); const mat = solidMat(new THREE.Color(0x140a10), 0.15); const palm = new THREE.Mesh(G.box, mat); palm.scale.set(0.9, 0.9, 0.3); palm.position.y = 0.45; hand.add(palm); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(G.cylS, mat); f.scale.set(0.09, 0.75, 0.09); f.position.set(-0.33 + i * 0.22, 0.85, 0); f.rotation.x = 0.5; hand.add(f); } hand.position.copy(P); hand.rotation.y = yawTo(P) + Math.PI; timed(hand, delay + 0.5, (k, t) => { const up = Math.min(1, t / (delay * 0.7)); hand.position.y = -1.6 + up * 1.6; hand.children.slice(1).forEach(f => f.rotation.x = 0.5 + Math.min(1, Math.max(0, (t - delay * 0.6) / 0.15)) * 0.9); mat.opacity = Math.min(1, (1 - k) * 4); }); later(delay + 0.3, () => burst(P.clone().setY(1), 22, { shape: "dust", color: new THREE.Color(0x201418), speed: 3, add: false })); break; }
      case "horizon": { const r = new THREE.Mesh(G.torus, glowMat(new THREE.Color(0xff9c50), 0.9)); const r2 = new THREE.Mesh(G.torus, glowMat(new THREE.Color(0x9a6aff), 0.8)); const g = new THREE.Group(); g.add(r, r2); r.rotation.x = r2.rotation.x = Math.PI / 2; timed(g, delay + 0.2, (k, t) => { g.position.copy(dp(d)).setY(1.1); const s = 1.4 * (1 - k * 0.85); r.scale.setScalar(s); r2.scale.setScalar(s * 0.85); r.rotation.z += 0.1; }); break; }
      case "box": later(0.05, () => burst(top.clone().setY(1.1), 10, { shape: "hex", color: C1, speed: 1.5 })); break;
      case "roots": for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; const g = new THREE.Group(); const m = new THREE.Mesh(G.cylS, solidMat(new THREE.Color(0xf0e8f6), 0.3)); m.scale.set(0.04, 2.6, 0.04); m.position.y = 0; g.add(m); g.position.copy(P).add(new THREE.Vector3(Math.sin(a) * 0.35, 4, Math.cos(a) * 0.35)); timed(g, delay + 1.2, (k, t) => { g.position.y = Math.max(1.4, 4 - t * 7); m.material.opacity = Math.min(1, (1 - k) * 4); }); } break;
      default: decal("circle", C1, P, 0.8, delay + 0.4, { op: 0.7, spin: 2 }); later(delay, () => burst(top.clone().setY(1.2), 16, {}));
    }
  }

  function VFX_AREA(sk, P, rad, delay) {
    const v = sk.v;
    decal("circle", C1, P, rad + 0.15, delay + 0.35, { op: 0.45, spin: 1.2, fadeIn: 0.1 });
    switch (v) {
      case "fallspike": {
        decal("abyss", new THREE.Color(0x0e0a12), P, rad, delay + 3.2, { add: false, op: 0.7, grow: delay, grow0: 0.2 });
        const m = new THREE.Mesh(G.cone, solidMat(C1.clone().multiplyScalar(0.5), 0.15)); m.scale.set(0.6, 3.4, 0.6); m.rotation.x = Math.PI; const g = new THREE.Group(); g.add(m); g.position.copy(P).setY(9);
        timed(g, delay + 3.0, (k, t) => { g.position.y = Math.max(3.0, 9 - Math.max(0, t / delay) ** 2 * 6); if (t > delay + 2.6) g.scale.setScalar(Math.max(0.01, 1 - (t - delay - 2.6) / 0.4)); });
        later(delay, () => { shake(0.12, 0.35); burst(P.clone().setY(0.3), 30, { shape: "pebble", color: new THREE.Color(0x5a5048), add: false, speed: 5 }); ringWave(P, rad + 0.6, C2, 0.5); decal("crack", new THREE.Color(0x140e10), P, rad + 0.2, 3.2, { add: false, op: 0.7 }); ftext(P.clone().setY(3.4), "Tembok duri 3 dtk", { color: "#e0c8d8", h: 0.32 }); });
        break;
      }
      case "firering": later(delay * 0.5, () => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; part("ember", i % 2 ? C1 : C2, P.clone().add(new THREE.Vector3(Math.cos(a) * rad * 1.2, 0.1, Math.sin(a) * rad * 1.2)), { size: 0.45, life: 0.9, vel: new THREE.Vector3(0, 1.8, 0), add: true, grow: 0.5 }); } ringWave(P, 1.5, C1, 0.5); }); break;
      case "lightrain": rainFx(P, rad, delay + 0.4, "glow", C2, { rate: 4, vx: 1.6, speed: 9, add: true, size: 0.16 }); later(delay, () => { flash(P.clone().setY(0.6), 3, C1, 0.4); pillarFx(hpos(), 0.6, 2.6, C1, 0.5); }); break;
      case "strikes": darken(0.5, sk.strikes * sk.every + delay + 0.3); cloud(P, sk.strikes * sk.every + delay); break;
      case "abyss": later(0.05, () => { decal("abyss", new THREE.Color(0x0a0810), P, rad, 1.8, { add: false, op: 0.95, grow: 0.3 }); decal("ring", col(), P, rad + 0.1, 1.8, { op: 0.6, add: false }); for (let i = 0; i < 12; i++) part("paint", col(), P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 2, 0.1, (Math.random() - 0.5) * rad * 2)), { size: 0.3, life: 0.7, add: false }); }); break;
      case "web": { const from = tip(); const blob = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("glow"), color: 0xffffff, transparent: true, depthWrite: false })); blob.scale.setScalar(0.35); timed(blob, delay, (k) => { blob.position.copy(from).lerp(P.clone().setY(0.4), k); blob.position.y += Math.sin(k * Math.PI) * 1.0; }); later(delay, () => decal("web", new THREE.Color(0xf0f0f6), P, rad + 0.4, 1.9, { add: false, op: 0.9, grow: 0.15 })); break; }
      case "droprain": cloud(P, sk.strikes * sk.every + delay, new THREE.Color(0x8a909c)); break;
      case "forest": later(0.05, () => { spikes(P, { n: 18, r: rad, h: 2.6, w: 0.09, geo: G.cylS, layout: "cluster", tilt: 0.12, life: 3.2, rise: 0.4, stagger: 0.015 }); for (let i = 0; i < 6; i++) later(0.3 + i * 0.25, () => burst(P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 2, 1.2, (Math.random() - 0.5) * rad * 2)), 4, { shape: "leaf", color: C2, speed: 1.5, add: false })); later(0.4, () => ftext(P.clone().setY(3), "Penghalang 3 dtk", { color: "#e6efb8", h: 0.32 })); }); break;
      case "waterfall": { const m = new THREE.Mesh(G.cyl, glowMat(C1, 0.6, btex("stripes"))); m.scale.set(rad, 7, rad); const g = new THREE.Group(); g.add(m); m.position.y = 3.5; timed(g, delay + 0.8, (k, t) => { g.position.copy(P); m.material.map.offset.y -= 0.06; m.scale.y = 7 * Math.min(1, Math.max(0.01, t / delay)); m.position.y = 7 - m.scale.y / 2; m.material.opacity = 0.6 * Math.min(1, (1 - k) * 3); }); later(delay, () => { burst(P.clone().setY(0.3), 30, { shape: "drop", color: C2, speed: 5, add: true }); ringWave(P, rad + 1, C1, 0.6); decal("puddle", C1, P, rad + 0.4, 2.4, { op: 0.4 }); for (let i = 0; i < 6; i++) part("smoke", new THREE.Color(0xd8eef6), P.clone().setY(0.4), { size: 1.0, grow: 1.5, life: 1.2, vel: new THREE.Vector3((Math.random() - 0.5) * 3, 0.3, (Math.random() - 0.5) * 3), add: true, op: 0.5 }); }); break; }
      case "fiveshadows": for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const sil = silhouette(); sil.position.copy(P).add(new THREE.Vector3(Math.sin(a) * (rad - 0.4), 0, Math.cos(a) * (rad - 0.4))); sil.lookAt(P.x, 0, P.z); timed(sil, delay + 0.5, (k, t) => { sil.children.forEach(m => m.material.opacity = 0.85 * Math.min(1, t * 4) * Math.min(1, (1 - k) * 3)); if (t > delay - 0.15 && t < delay) sil.position.lerp(tmp.copy(P).setY(0), 0.25); }); } later(delay, () => { for (let i = 0; i < 5; i++) part("wisp", C2, P.clone().setY(1.2), { size: 1.6, life: 0.25, rot: i * 1.2, add: true }); shake(0.06, 0.2); }); break;
      case "quicksand": later(0.05, () => { decal("swirl", C1, P, rad + 0.2, 2.2, { add: false, op: 0.75, spin: -2.5 }); }); break;
      case "sandburst": for (let i = 0; i < 40; i++) later(i * delay / 40, () => { const a = Math.random() * 6.28, r = rad * 1.5; part("dust", C1, P.clone().add(new THREE.Vector3(Math.cos(a) * r, 0.3 + Math.random(), Math.sin(a) * r)), { size: 0.3, life: 0.35, vel: new THREE.Vector3(-Math.cos(a) * r * 3, 0, -Math.sin(a) * r * 3), add: false }); }); later(delay, () => { burst(P.clone().setY(0.8), 40, { shape: "dust", color: C1, speed: 6, size: 0.4, add: false, grav: 1 }); for (let i = 0; i < 8; i++) part("smoke", C1, P.clone().setY(0.8), { size: 1.2, grow: 2, life: 1.4, vel: new THREE.Vector3((Math.random() - 0.5) * 4, 0.6, (Math.random() - 0.5) * 4), add: false, op: 0.55 }); shake(0.08, 0.3); }); break;
      case "chains": later(0.05, () => { decal("circle", C1, P, rad + 0.2, 1.8, { op: 0.8, spin: 1.5 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, from = P.clone().add(new THREE.Vector3(Math.sin(a) * (rad + 0.6), 0.05, Math.cos(a) * (rad + 0.6))); later(delay * 0.6, () => lightning(from, P.clone().setY(1.0), C1, 1.2, { w: 0.04, j: 0.12 })); } }); break;
      case "star8": later(0.05, () => decal("star8", C1, P, rad + 0.3, delay + 1.4, { op: 0.95, fadeIn: delay * 0.8, spin: 0.2 })); later(delay, () => { pillarFx(P, rad * 0.9, 3.2, C1, 0.6); burst(P.clone().setY(0.6), 24, { shape: "rune", color: C1, speed: 3 }); }); break;
      case "supernova": { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("star"), color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); timed(s, delay, (k) => { s.position.copy(P).setY(3.4); s.scale.setScalar(0.3 + k * 1.8); s.material.rotation = k * 3; }); later(delay, () => { flash(P.clone().setY(2), 7, WHITE, 0.4); ringWave(P, rad + 1.4, C2, 0.7); ringWave(P, rad + 0.5, C1, 0.5); burst(P.clone().setY(2.2), 34, { shape: "star", color: C1, speed: 7, size: 0.22, grav: 1 }); screenFlash("rgba(235,240,255,1)", 0.35, 0.3); shake(0.08, 0.3); }); break; }
      case "eruption": later(0.05, () => decal("crack", new THREE.Color(0xff7030), P, rad + 0.3, delay + 3.4, { op: 0.9, fadeIn: delay })); later(delay, () => { const m = new THREE.Mesh(G.cone, glowMat(new THREE.Color(0xff6a2a), 0.8)); m.scale.set(rad * 0.7, 0.01, rad * 0.7); timed(m, 0.9, (k) => { m.position.copy(P); m.scale.y = Math.sin(Math.min(1, k * 1.5) * Math.PI) * 4.5; m.material.opacity = 0.8 * (1 - k); }); burst(P.clone().setY(0.6), 36, { shape: "ember", color: new THREE.Color(0xff8a3a), speed: 7, size: 0.3, grav: 7, up: 1.4, add: true }); burst(P.clone().setY(0.4), 14, { shape: "pebble", color: new THREE.Color(0x221a18), speed: 6, size: 0.24, grav: 8, up: 1.3, add: false }); rainFx(P, rad + 1, 2.0, "dust", new THREE.Color(0x777070), { rate: 1, speed: 1.2, h: 3, add: false, size: 0.12, life: 2 }); shake(0.1, 0.35); }); break;
      case "orchidring": for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; later(i * 0.05, () => { const f = part("flower", i % 2 ? C1 : C2, P.clone().add(new THREE.Vector3(Math.cos(a) * rad, 0.25, Math.sin(a) * rad)), { size: 0.45, life: 2.0, add: false, fadeIn: 0.2 }); }); } later(delay, () => { for (let i = 0; i < 10; i++) part("smoke", C1, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 2, 0.4, (Math.random() - 0.5) * rad * 2)), { size: 0.9, grow: 1, life: 1.6, add: true, op: 0.35, vel: new THREE.Vector3(0, 0.3, 0) }); }); break;
      default: later(delay, () => { ringWave(P, rad + 0.4, C2, 0.5); burst(P.clone().setY(0.5), 24, { speed: 4 }); });
    }
  }
  function VFX_STRIKE(sk, q) {
    if (sk.v === "droprain") { const s = part("drop", C1, q.clone().setY(3.6), { size: 0.2, life: 0.3, vel: new THREE.Vector3(0, -11, 0), add: false }); later(0.28, () => { burst(q.clone().setY(0.1), 5, { shape: "drop", color: C2, speed: 1.6, size: 0.1, add: true }); decal("puddle", new THREE.Color(0xb8c0cc), q, 0.22, 1.2, { add: false, op: 0.7 }); }); return; }
    lightning(q.clone().setY(4.2), q.clone().setY(0.1), C1, 0.28, { w: 0.07, j: 0.5 }); lightning(q.clone().setY(4.2), q.clone().setY(0.1), WHITE, 0.18, { w: 0.03 });
    decal("crack", C1, q, 0.6, 1.0, { op: 0.7 }); screenFlash("rgba(190,160,255,1)", 0.15, 0.12); shake(0.04, 0.12);
  }
  function silhouette() {
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x15101e, transparent: true, opacity: 0.85, depthWrite: false });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.85, 4, 8), mat); body.position.y = 0.75; const head = new THREE.Mesh(G.sphere, mat.clone()); head.scale.setScalar(0.14); head.position.y = 1.48;
    const eye = new THREE.Mesh(G.sphere, new THREE.MeshBasicMaterial({ color: 0xb583ff, transparent: true })); eye.scale.setScalar(0.025); eye.position.set(0.05, 1.5, 0.12); const eye2 = eye.clone(); eye2.material = eye.material.clone(); eye2.position.x = -0.05;
    g.add(body, head, eye, eye2); return g;
  }
  function pillarFx(P, r, h, color, life) {
    const m = new THREE.Mesh(G.cyl, glowMat(color, 0.55)); const g = new THREE.Group(); g.add(m); m.position.y = h / 2; m.scale.set(r, h, r);
    timed(g, life, (k) => { g.position.copy(P).setY(0); m.scale.set(r * (1 - k * 0.5), h, r * (1 - k * 0.5)); m.material.opacity = 0.55 * (1 - k); });
    for (let i = 0; i < 12; i++) part("glow", color, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * r * 2, Math.random() * h, (Math.random() - 0.5) * r * 2)), { size: 0.2, life: 0.8, vel: new THREE.Vector3(0, 1.5, 0), add: true });
  }

  function VFX_NOVA(sk, rad, delay) {
    const v = sk.v, P = () => hpos().clone().setY(0);
    switch (v) {
      case "dance": timed(null, sk.dur, (k, t) => { const a = t * sk.spin * Math.PI * 2 / sk.dur; for (let i = 0; i < 3; i++) part(i ? "flake" : "glow", i ? C1 : C2, tip(), { size: 0.18, life: 0.7, vel: new THREE.Vector3(Math.sin(a + i) * 0.5, 0.2, Math.cos(a + i) * 0.5), add: true, drag: 1 }); }); decal("ring", C1, P(), rad, sk.dur + 0.2, { op: 0.4, up: (m) => m.position.set(hpos().x, 0.04, hpos().z) }); break;
      case "crystal": { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex("shard"), color: 0xeef6ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); const start = tip(); timed(s, delay, (k) => { s.position.copy(start).setY(start.y + k * 2.4); s.scale.set(0.35, 0.7, 1); s.material.rotation = k * 10; }); later(delay, () => { const top = hpos().clone().setY(4); flash(top, 4, WHITE, 0.4); burst(top, 40, { shape: "shard", color: C1, speed: 6, size: 0.2, grav: 3 }); screenFlash("rgba(255,255,255,1)", 0.55, 0.45); ringWave(P(), rad, C2, 0.7, 0.8); }); break; }
      case "gust": later(delay * 0.5, () => { for (const d of inArea(hpos(), rad)) { const from = tip(), to = dp(d).clone().setY(1.1); for (let i = 0; i < 10; i++) later(i * 0.025, () => part("wisp", WHITE, from.clone().lerp(to, i / 10).add(new THREE.Vector3(0, Math.sin(i) * 0.3, 0)), { size: 0.5, life: 0.4, add: true, rot: Math.random() * 6 })); } for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; part("wisp", C1, hpos().clone().setY(0.8), { size: 0.5, life: 0.6, vel: new THREE.Vector3(Math.cos(a) * rad * 1.6, 0.2, Math.sin(a) * rad * 1.6), add: true, rot: -a }); } }); break;
      case "claw": for (let i = 0; i < 3; i++) later(i * 0.2, () => { const yaw = ctx.getYaw() + (i - 1) * 0.5; const g = new THREE.Group(); for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(G.box, glowMat(j === 1 ? WHITE : C1, 0.8)); m.scale.set(0.08, 0.05, rad * 2); m.position.x = (j - 1) * 0.35; g.add(m); } g.position.copy(hpos()).setY(1.0); g.rotation.set(0.3, yaw + Math.PI / 2, (i - 1) * 0.6); timed(g, 0.35, (k) => { g.scale.set(1, 1, Math.min(1, k * 4)); g.children.forEach(m => m.material.opacity = 0.8 * (1 - k)); }); }); break;
      case "trashrain": rainFx(P(), rad, delay + 0.4, "trash", C1, { rate: 3, speed: 8, add: false, size: 0.24 }); for (let i = 0; i < 4; i++) cloud(P().add(new THREE.Vector3((Math.random() - 0.5) * rad, 0, (Math.random() - 0.5) * rad)), delay + 0.4, new THREE.Color(0x4a4a3a)); break;
      case "leafstorm": orbit(() => hpos().clone(), 60, { r: rad * 0.85, w: 4.5, y: 1.0, dy: 1.6, life: sk.dur + 0.2, size: 0.2, add: false }); orbit(() => hpos().clone(), 20, { r: rad * 0.5, w: -6, y: 1.0, dy: 1.2, life: sk.dur, size: 0.16, add: false }); later(sk.dur, () => burst(hpos().clone().setY(1.2), 30, { shape: "leaf", speed: 3, grav: 1.2, size: 0.2, life: 1.4, add: false })); break;
      case "bigboom": for (let i = 0; i < 40; i++) later(i * delay / 40, () => { const a = Math.random() * 6.28, r = 2.2; part("ember", Math.random() < 0.5 ? C1 : C2, hpos().clone().add(new THREE.Vector3(Math.cos(a) * r, 0.5 + Math.random() * 1.5, Math.sin(a) * r)), { size: 0.2, life: 0.3, vel: new THREE.Vector3(-Math.cos(a) * r * 3.3, 0, -Math.sin(a) * r * 3.3), add: true }); }); later(delay, () => { boom(P(), rad, 1.4); flash(hpos().clone().setY(1), 6, new THREE.Color(0xffc080), 0.5); screenFlash("rgba(255,190,120,1)", 0.45, 0.35); shake(0.14, 0.4); }); break;
      default: later(delay, () => { ringWave(P(), rad, C1, 0.5); burst(hpos().clone().setY(1), 24, { speed: rad * 1.8 }); });
    }
  }
  function VFX_HEAL(sk) {
    const v = sk.v, P = hpos().clone();
    switch (v) {
      case "coolair": orbit(() => hpos().clone(), 26, { shape: "shard", r: 1.1, w: 1.8, y: 1.0, dy: 1.6, life: 1.4, size: 0.14, add: true }); decal("ring", C1, P, 1.5, 1.2, { op: 0.5 }); break;
      case "pillar": pillarFx(P, 0.7, 5, C1, 1.0); flash(P.clone().setY(2), 2.5, C2, 0.5); for (let i = 0; i < 20; i++) part("glow", C1, P.clone().setY(5), { size: 0.25, life: 0.6, vel: new THREE.Vector3((Math.random() - 0.5) * 0.6, -7, (Math.random() - 0.5) * 0.6), add: true }); break;
      case "dew": for (let i = 0; i < 8; i++) later(i * 0.08, () => part("drop", new THREE.Color(0xe8fff0), hpos().clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 2.3, (Math.random() - 0.5) * 0.3)), { size: 0.12, life: 0.4, vel: new THREE.Vector3(0, -3, 0), add: true })); part("leaf", C1, P.clone().setY(2.35), { size: 0.35, life: 1.0, add: false, rot: 1.6 }); break;
      case "petalswirl": orbit(() => hpos().clone(), 20, { r: 0.75, w: 3.5, y: 1.0, dy: 1.6, life: 1.1, size: 0.16 }); later(0.9, () => flash(hpos().clone().setY(1.1), 1.8, C1, 0.4)); break;
      case "fountain": for (let i = 0; i < 26; i++) later(i * 0.03, () => part("drop", i % 2 ? C1 : C2, hpos().clone().setY(0.1), { size: 0.14, life: 0.7, vel: new THREE.Vector3((Math.random() - 0.5) * 1.2, 4 + Math.random() * 1.5, (Math.random() - 0.5) * 1.2), grav: 9, add: true })); decal("puddle", C1, P, 0.6, 1.2, { op: 0.5 }); break;
      case "bloom": { const f = part("flower", C1, tip(), { size: 0.05, grow: 8, life: 0.9, add: false }); later(0.6, () => flash(hpos().clone().setY(1.2), 1.6, C2, 0.4)); break; }
      case "flowerwave": { const e = decal("ring", C1, P, 1, 1.4, { op: 0.6, up: (m, k) => m.scale.setScalar(2 + k * 24) }); for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 0.5 + Math.random() * 10; later(r * 0.09, () => part("flower", Math.random() < 0.5 ? C1 : C2, P.clone().add(new THREE.Vector3(Math.cos(a) * r, 0.12, Math.sin(a) * r)), { size: 0.3, life: 1.4, add: false, fadeIn: 0.2 })); } void e; break; }
      case "nectar": part("flower", C1, P.clone().setY(1.1).addScaledVector(fwd(ctx.getYaw() + 1.2), 0.5), { size: 0.4, life: 1.2, add: false }); for (let i = 0; i < 6; i++) later(0.2 + i * 0.12, () => part("drop", new THREE.Color(0xffe6a0), hpos().clone().setY(1.3).addScaledVector(fwd(ctx.getYaw() + 1.2), 0.5), { size: 0.1, life: 0.5, vel: new THREE.Vector3(0, -2, 0), add: true })); break;
      default: orbit(() => hpos().clone(), 16, { r: 0.8, w: 3, y: 1.0, dy: 1.4, life: 1.0, size: 0.16 });
    }
  }
  function clearShield() { H.shieldObj.forEach(killObj); H.shieldObj = []; }
  function VFX_SHIELD(sk) {
    const v = sk.v, c = () => hpos().clone(), L = sk.dur, keep = (e) => { if (e) H.shieldObj.push(e); };
    switch (v) {
      case "whirl": keep(dome(c, 1.0, C1, L, { op: 0.16, hScale: 2.2 })); timed(null, L, () => { for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28; part(i ? "wisp" : "leaf", i ? WHITE : new THREE.Color(0x8aa070), hpos().clone().add(new THREE.Vector3(Math.cos(a) * 0.9, Math.random() * 2, Math.sin(a) * 0.9)), { size: 0.3, life: 0.4, add: !!i, rot: -a, orbit: { c, r: 0.9, a, w: 7, y: Math.random() * 2, bob: 0 } }); } }); break;
      case "petaltube": keep(dome(c, 0.95, C1, L, { op: 0.14, hScale: 2.1 })); orbit(c, 40, { r: 0.95, w: 2.2, y: 1.05, dy: 2.0, life: L, size: 0.15 }); break;
      case "bugs": orbit(c, 26, { r: 0.85, w: 4.5, y: 1.1, dy: 1.6, life: L, size: 0.14, dirRand: true }); keep(dome(c, 0.9, C2, L, { op: 0.08, full: true, y: 1 })); break;
      case "pebbles": orbit(c, 16, { r: 1.0, w: 1.6, y: 1.0, dy: 1.6, life: L, size: 0.16 }); keep(dome(c, 1.05, C2, L, { op: 0.14, full: true, y: 1 })); break;
      case "constellation": { const stars = []; for (let i = 0; i < 3; i++) stars.push(part("star", C1, c(), { size: 0.3, life: L, add: true, orbit: { c, r: 0.85, a: i / 3 * Math.PI * 2, w: 1.5, y: 1.3, bob: 0 } })); H.starParts = stars; break; }
      case "rockskin": keep(dome(c, 0.62, new THREE.Color(0x2a2220), L, { op: 0.35, full: true, y: 1, hScale: 1.6 })); orbit(c, 12, { shape: "pebble", color: new THREE.Color(0x2a2220), r: 0.55, w: 0.6, y: 1.0, dy: 1.6, life: L, size: 0.16, add: false }); break;
      case "hexdome": keep(dome(c, 2.5, C1, L, { op: 0.32, tex: "hexgrid" })); break;
      default: keep(dome(c, 1.0, C1, L, { op: 0.2, full: true, y: 1 }));
    }
  }
  function VFX_ZONE(sk, P, rad, follow) {
    const v = sk.v, L = sk.dur, at = () => follow ? hpos() : P, fol = (m) => { if (follow) m.position.set(hpos().x, 0.045, hpos().z); };
    switch (v) {
      case "spikes": { decal("crack", C1, P, rad, L, { add: false, op: 0.6 }); for (let w = 0; w < L / 0.6; w++) later(w * 0.6, () => spikes(P, { n: 14, r: rad * 0.75, h: 0.45, w: 0.06, layout: "cluster", life: 0.55, rise: 0.1 })); return null; }
      case "snow": return decal("disc", new THREE.Color(0xf4f8ff), P, rad, L, { add: false, op: 0.75, fadeIn: 0.3, grow: 0.4 });
      case "tree": {
        const g = new THREE.Group(); g.position.copy(P);
        const trunk = new THREE.Mesh(G.cylS, glowMat(new THREE.Color(0x8a5a6a), 0.45)); trunk.scale.set(0.16, 2.2, 0.16); g.add(trunk);
        const crown = new THREE.Mesh(G.sphere, glowMat(C1, 0.28)); crown.scale.set(1.5, 1.0, 1.5); crown.position.y = 2.7; g.add(crown);
        timed(g, L, (k, t) => { const s = Math.min(1, t / 0.6); g.scale.set(s, s, s); trunk.material.opacity = 0.45 * Math.min(1, (1 - k) * 5); crown.material.opacity = 0.28 * Math.min(1, (1 - k) * 5); });
        rainFx(P, rad, L, "petal", C1, { rate: 1, speed: 0.9, h: 3, size: 0.15, life: 3, vx: 0.2 });
        return decal("circle", C1, P, rad, L, { op: 0.5, spin: 0.3 });
      }
      case "swarm": { timed(null, L, () => { for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = Math.random() * rad; part("bug", Math.random() < 0.3 ? C2 : new THREE.Color(0x20182a), P.clone().add(new THREE.Vector3(Math.cos(a) * r, 0.5 + Math.random() * 1.6, Math.sin(a) * r)), { size: 0.1, life: 0.6, vel: new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5), (Math.random() - 0.5) * 3), add: false }); } }); return decal("ring", C2, P, rad, L, { op: 0.4 }); }
      case "puddle": timed(null, L, () => { if (Math.random() < 0.3) part("smoke", WHITE, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 1.6, 0.1, (Math.random() - 0.5) * rad * 1.6)), { size: 0.3, life: 0.9, vel: new THREE.Vector3(0, 0.6, 0), add: true, op: 0.3, grow: 1 }); }); return decal("puddle", new THREE.Color(0xc9d0da), P, rad, L, { add: false, op: 0.92, grow: 0.3 });
      case "inkpool": return decal("puddle", new THREE.Color(0x14121e), P, rad, L, { add: false, op: 0.95, grow: 0.4 });
      case "crack": { const e = decal("crack", C1, P, rad, L, { add: false, op: 0.7 }); timed(null, L, () => { if (Math.random() < 0.3) part("pebble", C1, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 1.6, 0.05 + Math.random() * 0.5, (Math.random() - 0.5) * rad * 1.6)), { size: 0.12, life: 0.8, vel: new THREE.Vector3(0, -0.6, 0), add: false }); }); decal("ring", C2, P, rad, L, { op: 0.35 }); return e; }
      case "garden": for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * rad; later(i * 0.05, () => part("flower", Math.random() < 0.5 ? C1 : C2, P.clone().add(new THREE.Vector3(Math.cos(a) * r, 0.15, Math.sin(a) * r)), { size: 0.28, life: L, add: false, fadeIn: 0.3 })); } return decal("disc", new THREE.Color(0x6a8a5a), P, rad, L, { add: false, op: 0.35 });
      case "disc": { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 4, 64), glowMat(new THREE.Color(0xff9c50), 0.6)); m.rotation.x = Math.PI / 2; const m2 = new THREE.Mesh(G.plane, glowMat(new THREE.Color(0x9a6aff), 0.3, btex("swirl"))); m2.rotation.x = -Math.PI / 2; g.add(m, m2); timed(g, L, (k, t) => { g.position.copy(hpos()).setY(1.0); const s = rad * (0.6 + 0.4 * Math.min(1, t * 3)); m.scale.setScalar(s); m2.scale.setScalar(s * 2); m2.rotation.z += 0.1; m.material.opacity = 0.3 + k * 0.5; m2.material.opacity = 0.22 + k * 0.3; }); return null; }
      case "lavapool": timed(null, L, () => { if (Math.random() < 0.25) part("ember", C2, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 1.4, 0.1, (Math.random() - 0.5) * rad * 1.4)), { size: 0.2, life: 0.6, vel: new THREE.Vector3(0, 0.8, 0), add: true }); }); decal("puddle", new THREE.Color(0xff6a2a), P, rad, L, { op: 0.7, grow: 0.4 }); return decal("puddle", new THREE.Color(0x3a1408), P, rad * 1.05, L, { add: false, op: 0.85, grow: 0.4 });
      case "burn": timed(null, L, () => { if (Math.random() < 0.4) part("ember", C1, P.clone().add(new THREE.Vector3((Math.random() - 0.5) * rad * 1.6, 0.1, (Math.random() - 0.5) * rad * 1.6)), { size: 0.3, life: 0.6, vel: new THREE.Vector3(0, 1.2, 0), add: true }); }); return null;
      default: return decal("circle", C1, P, rad, L, { op: 0.5, spin: 0.5, up: fol });
    }
  }

  /* ================= black hole & domain ================= */
  function absorbBH(v) { if (!BH) return; BH.mp += v; ftext(BH.pos.clone().setY(2.2), "+" + v + " MP", { color: "#c6b0ff", h: 0.38, anchor: BH }); }
  function endBH(silent) {
    if (!BH) return; const b = BH; BH = null;
    for (const d of dummies) d.bhPull = null;
    if (silent) return;
    const P = b.pos.clone().setY(0);
    ringWave(P, 6, WHITE, 0.7); flash(b.pos, 3, WHITE, 0.4); shake(0.09, 0.3);
    for (const d of alive()) if (dist2(dp(d), P) <= b.d / 2 + d.r && !b.eaten.has(d)) hit(d, b.dmg, { skill: true, big: true, from: P, dir: tmp.copy(dp(d)).sub(P) });
  }
  function updateBH(dt) {
    if (!BH) return; BH.t -= dt;
    const P = BH.pos.clone().setY(0);
    for (const d of alive()) {
      if (dist2(dp(d), P) > BH.d / 2 + d.r) continue;
      if (d.mp < BH.mp) {     // MP lebih kecil: tertarik masuk lalu kalah
        if (!BH.eaten.has(d)) { BH.eaten.add(d); status(d, "MP " + Math.round(d.mp) + " < " + Math.round(BH.mp) + ": tertarik!", "#c6b0ff", 0.38); }
        if (d.mobile) d.ext.pullTo(P, dt); else { d.offTo.copy(P).sub(d.home).multiplyScalar(1); d.backT = 2; }
        if (dist2(dp(d), P) < 0.5) { ftext(headPos(d), "Tertelan", { color: "#c6b0ff", h: 0.5 }); ko(d); }
      } else {
        if (!BH.held.has(d)) { BH.held.add(d); status(d, "Tidak bisa bergerak & menyerang", "#c6b0ff", 0.34); }
        d.st.bhHeld = 0.15;   // tertahan selama di dalam black hole
      }
    }
    if (BH.t <= 0) endBH(false);
  }
  function endDomain() {
    if (!DOM) return; const D = DOM; DOM = null;
    D.objs.forEach(killObj); darkT = Math.min(darkT, 0.3);
    ftext(D.mid.clone().setY(2.4), "Domain selesai", { color: "#e8e0ff", h: 0.42 });
  }

  /* ================= HUD: tombol skill & status murid ================= */
  const wrap = AI ? null : document.createElement("div"); if (wrap) wrap.id = "skills";
  const btns = AI ? [] : M.skill.map((sk, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "sk sk" + (i + 1); b.style.setProperty("--c", M.warna);
    b.innerHTML = `<span class="nm"></span><span class="mpc"></span><span class="cdn"></span>`;
    b.querySelector(".nm").textContent = sk.nama; b.querySelector(".mpc").textContent = (sk.k === "blackhole" ? sk.mpMin + "-" + sk.mpMax : sk.mp) + " MP";
    b.title=(i+1)+" · "+sk.nama+" · "+sk.ket;
    b.setAttribute("aria-label",b.title);
    if(M.id==="eric"){
      b.classList.add("ikon");
      const key=document.createElement("span");key.className="tuts";key.textContent=String(i+1);
      b.appendChild(key);
    }
    wrap.appendChild(b); return b;
  });
  if (wrap) document.body.appendChild(wrap);
  // status murid (kiri atas): nama, sihir, bar HP & bar mana biru
  const stat = AI ? null : makeStatBox("mStat", M);
  const castEl = AI ? null : document.createElement("div"); if (castEl) { castEl.id = "castName"; document.body.appendChild(castEl); }
  let castT = 0;
  function showCast(str, warn) {
    if (AI) { if (!warn) ftext(tmp.copy(hpos()).setY(2.55), str, { color: M.warna, h: 0.4, life: 1.3, anchor: H }); return; }   // bot: nama skill melayang di atas kepalanya
    castEl.textContent = str; castEl.classList.toggle("warn", !!warn); castEl.classList.add("on"); castEl.style.setProperty("--c", M.warna); castT = warn ? 1.0 : 1.3;
  }
  function shakeBtn(b) { if (!b) return; b.classList.remove("no"); void b.offsetWidth; b.classList.add("no"); }
  const last = { btn: ["", "", "", ""] };
  function updateHud() {
    if (AI) return;
    stat.set(H.hp, H.maxHp, H.mp, H.maxMp, H.shieldT > 0 ? (H.blocks ? "Tahan " + H.blocks + "x" : H.shield > 0 ? "Shield " + Math.round(H.shield) : "") : "");
    M.skill.forEach((sk, i) => {
      const cd = H.cd[i], cost = sk.k === "blackhole" ? sk.mpMin : sk.mp, nomp = H.mp < cost;
      const key = (cd > 0 ? Math.ceil(cd) + "|" + Math.round(cd / sk.cd * 60) : "0") + (nomp ? "n" : "");
      if (key === last.btn[i]) return; last.btn[i] = key;
      const b = btns[i];
      b.style.setProperty("--cd", (cd > 0 ? cd / sk.cd * 360 : 0) + "deg");
      b.querySelector(".cdn").textContent = cd > 0 ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : "";
      b.classList.toggle("cool", cd > 0); b.classList.toggle("nomp", nomp);
    });
  }

  /* ---------- bidik dengan menggeser tombol skill (seperti game MOBA) ---------- */
  const needsTarget = (sk) => ["target", "wrap", "seal", "ink", "domain"].includes(sk.k) || (sk.k === "tele" && sk.mode === "behind");
  const needsPoint = (sk) => ["area", "mine", "blackhole"].includes(sk.k) || (sk.k === "zone" && sk.at === "aim");
  const indicator=AI?null:penunjuk(THREE,scene,ctx.ground);
  const cursor={x:0,y:0,seen:false};
  const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(), mousePoint=new THREE.Vector3();
  let held=null,aimNow=null;
  function mouseAim(sk) {
    const r=sk.r||sk.dist||3,p=hpos();
    if(!cursor.seen)return {yaw:ctx.aimYaw(r),dist:1,auto:true};
    ndc.set(cursor.x/innerWidth*2-1,1-cursor.y/innerHeight*2);
    ctx.camera.updateMatrixWorld();
    ray.setFromCamera(ndc,ctx.camera);
    const {origin:o,direction:v}=ray.ray;
    let t=0, y=ctx.ground(p.x,p.z);
    for(let i=0;i<3;i++){
      t=v.y<-.001?Math.max(.01,(y-o.y)/v.y):80;
      ray.ray.at(Math.min(80,t),mousePoint);
      y=ctx.ground(mousePoint.x,mousePoint.z);
    }
    const x=mousePoint.x-p.x,z=mousePoint.z-p.z;
    return {yaw:Math.atan2(x,z),dist:Math.min(1,Math.hypot(x,z)/r),mouse:true};
  }
  function lockedTarget(sk,aim){
    if(aim?.mouse) {
      // Dekatkan kunci ke musuh di bawah kursor, termasuk di lereng dan saat melompat.
      let best=null, gap=Math.max(34,innerHeight*.065);
      for(const d of alive()){
        if((DOM && d!==DOM.tgt)||dist2(dp(d),hpos())>sk.r+d.r+.3)continue;
        const pt=mousePoint.copy(dp(d));pt.y+=.6*(d.tinggi||1.84);pt.project(ctx.camera);
        if(pt.z< -1||pt.z>1)continue;
        const ds=Math.hypot((pt.x+1)*innerWidth*.5-cursor.x,(1-pt.y)*innerHeight*.5-cursor.y);
        if(ds<gap){best=d;gap=ds;}
      }
      if(best)return best;
    }
    return pickTarget(sk.r,aim.yaw,aim.auto?40:24,!aim.auto);
  }
  function aimShow(sk,aim){
    const lock=needsTarget(sk);
    const target=lock?lockedTarget(sk,aim):null;
    const point=needsPoint(sk)?aimPoint(sk.r,aim.yaw,aim.dist*sk.r):null;
    indicator.draw(hpos(),sk,aim,time,point,target,lock,M.id==="eric"?0x91ffe1:M.warna);
  }
  function setAim(sk,aim) {
    if(held)endKeyboard(false);
    aimNow=aim?{sk,aim}:null;
    if(aimNow)aimShow(sk,aim);else indicator?.hide();
  }
  btns.forEach((b,i)=>aimButton(b,{
    camYaw:ctx.camYaw,
    onTap:()=>cast(i,null),
    onAim:aim=>setAim(M.skill[i],aim),
    onFire:aim=>cast(i,aim),
    onEnd:()=>setAim(null,null),
    onCancel:()=>showCast(M.skill[i].nama+" dibatalkan",true)
  }));
  function endKeyboard(fire){
    if(!held)return;
    const {i,start,moved}=held;
    const aim=moved||performance.now()-start>=160?mouseAim(M.skill[i]):null;
    held=null;
    document.body.classList.remove("membidik");
    btns[i].classList.remove("down");
    indicator.hide();
    if(fire && !ctx.busy())cast(i,aim);
  }
  if(!AI){
    addEventListener("pointermove",e=>{
      if(e.pointerType!=="mouse")return;
      if(held && (!cursor.seen||Math.hypot(held.x-e.clientX,held.y-e.clientY)>1))held.moved=true;
      cursor.x=e.clientX;cursor.y=e.clientY;cursor.seen=true;
    });
    addEventListener("keydown",e=>{
      const i={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Numpad1:0,Numpad2:1,Numpad3:2,Numpad4:3,
        KeyQ:0,KeyE:1,KeyR:2,KeyF:3}[e.code];
      if(i===undefined || e.repeat || e.metaKey || e.altKey || ctx.busy() || aimNow)return;
      e.preventDefault();
      if(held)endKeyboard(false);
      const sk=M.skill[i];
      if(H.cd[i]>0||H.mp<(sk.mp??sk.mpMin)||ccName(i)||H.lock>0||ctx.casting()){cast(i,null);return;}
      held={i,code:e.code,start:performance.now(),moved:false,x:cursor.x,y:cursor.y};
      btns[i].classList.add("down");document.body.classList.add("membidik");
      aimShow(sk,mouseAim(sk));
    });
    addEventListener("keyup",e=>{if(held?.code===e.code){e.preventDefault();endKeyboard(true);}});
    addEventListener("blur",()=>{endKeyboard(false);cursor.seen=false;});
  }
  /* ================= pakai skill ================= */
  // efek status lawan yang mengunci kita (disimpan di unit kita di sisi lawan)
  function hardCC() {
    const ss = selfSt(), u = selfUnit();
    return !!u && (u.ko > 0 || ss.stunT > 0 || ss.freeze > 0 || ss.cage > 0 || ss.sleep > 0 || ss.sealed > 0 || ss.bhHeld > 0 || !!u.wrap);
  }
  function ccName(i) {
    const ss = selfSt(), u = selfUnit();
    if (!u) return "";
    if (u.ko > 0) return "Kalah";
    if (ss.stunT > 0) return "Sedang stun";
    if (ss.freeze > 0) return "Sedang beku";
    if (ss.cage > 0) return "Terkurung";
    if (ss.sleep > 0) return "Tertidur";
    if (ss.sealed > 0 || u.wrap) return "Tersegel";
    if (ss.bhHeld > 0) return "Tertahan black hole";
    if (ss.silence > 0) return "Bisu: tidak bisa skill";
    if (i === 3 && ss.seal4 > 0) return "Skill 4 tersegel";
    return "";
  }
  function cast(i, aim) {
    const sk = M.skill[i], b = btns[i];
    if (!sk || ctx.busy()) return false;
    if (H.cd[i] > 0) { shakeBtn(b); return false; }
    if (H.lock > 0 || ctx.casting()) { shakeBtn(b); return false; }
    const cc = ccName(i);
    if (cc) { shakeBtn(b); showCast(cc, true); return false; }
    let cost = sk.mp;
    if (sk.k === "blackhole") cost = Math.min(sk.mpMax, Math.max(sk.mpMin, Math.floor(H.mp)));
    if (H.mp < cost) { shakeBtn(b); showCast("MP kurang (" + cost + ")", true); return false; }
    let yaw = aim ? aim.yaw : ctx.aimYaw(sk.r || sk.dist || (sk.d ? sk.d / 2 : 0) || 0), tgt = null, pt = null;
    if (needsTarget(sk)) {
      tgt = aim ? lockedTarget(sk,aim) : pickTarget(sk.r, yaw);
      if (!tgt) { shakeBtn(b); showCast("Tidak ada sasaran dalam " + sk.r + " m", true); return false; }
      yaw = yawTo(dp(tgt));
    }
    if (needsPoint(sk)) { pt = aimPoint(sk.r, yaw, aim ? aim.dist * sk.r : null); if (dist2(pt, hpos()) > 0.3) yaw = yawTo(pt); }
    H.mp -= cost; H.cd[i] = sk.cd; showCast(sk.nama);
    const fx = ericFx?.play(i,yaw,tgt ? () => tgt.ko ? null : dp(tgt) : null);
    const c = { yaw, tgt, pt, cost, fx };
    const go = () => { try { fx?.release(); RUN[sk.k](sk, c); } catch (err) { console.error(err); } };
    if (sk.a === "none") { ctx.setYaw(yaw); go(); }
    else ctx.playCast(sk.a, yaw, go, i);
    return true;
  }

  /* ================= diserang lawan: shield, blok, pantulan, bayangan ================= */
  let attacker = null;                 // mode petualangan: monster yang sedang mengenai kita (lawan bisa banyak)
  function defend(v, o = {}) {
    const foe = attacker || (ctx.foe ? ctx.foe() : null);
    const back = (amt, color) => { if (foe && !foe.ko && amt > 0) hit(foe, amt, { reflected: true, color, from: hpos().clone(), dir: tmp.copy(dp(foe)).sub(hpos()) }); };
    if (!o.reflected && H.mirror) {
      const m = H.mirror, take = Math.min(v, m.amt); m.amt -= take; v -= take;
      heroStatus("Cermin memantul " + take, "#dfe4f5"); back(take, "#dfe4f5");
      if (m.amt <= 0) { killObj(m.e); H.mirror = null; heroStatus("Cermin pecah", "#dfe4f5"); }
      if (v <= 0) return 0;
    }
    if (!o.reflected && H.reflect) {
      const r = H.reflect, take = Math.min(v, r.amt); r.amt -= take; v -= take;
      heroStatus("Dipantul " + take, "#ffd9b8"); back(take, "#ffd9b8");
      if (r.amt <= 0) H.reflect = null;
      if (v <= 0) return 0;
    }
    if (H.clone && H.clone.t > 0) v = Math.ceil(v / 2);
    if (H.shieldT > 0) {
      if (H.thorns && !o.reflected) back(H.thorns, "#d9c6ff");
      if (H.blocks > 0) { H.blocks--; heroStatus(H.blocks ? "Ditahan (" + H.blocks + " lagi)" : "Ditahan (habis)", "#9fd8ff"); return 0; }
      if (H.shield > 0) { const a = Math.min(H.shield, v); H.shield -= a; v -= a; heroStatus("Shield -" + a, "#9fd8ff"); }
    }
    return v;
  }

  /** Mode petualangan: serangan monster ke murid. Mengembalikan damage yang benar-benar masuk. */
  function hitMe(from, dmg, st) {
    const me = selfUnit(); if (!me || me.ko) return 0;
    attacker = from; const v = defend(Math.round(dmg)); attacker = null;
    if (v <= 0) return 0;
    H.hp = Math.max(0, H.hp - v);
    ftext(tmp.copy(hpos()).setY(2.05), "-" + v, { color: "#ff7b6b", h: 0.5, anchor: H });
    if (st) applySt(me, st, dp(from));
    return v;
  }
  /** Mode petualangan: efek status di badan murid habis pelan (saat duel ini dihitung oleh sisi bot). */
  function tickSelf(dt) {
    const me = selfUnit(); if (!me || !me.st) return;
    for (const k in me.st) if (typeof me.st[k] === "number") me.st[k] = Math.max(0, me.st[k] - dt);
    if (me.stp.stunPts) me.stp.stunPts = Math.max(0, me.stp.stunPts - 6 * dt);
    for (const k in me.vis) { const v = me.vis[k]; v.t -= dt; if (v.o.userData.up) v.o.userData.up(time, dt); if (v.t <= 0) { me.g.remove(v.o); disposeTree(v.o); delete me.vis[k]; } }
  }

  /* ================= loop ================= */
  function update(dt) {
    time += dt;
    if(held){
      if(ctx.busy()||hardCC())endKeyboard(false);
      else{const sk=M.skill[held.i];aimShow(sk,mouseAim(sk));}
    } else if (aimNow) aimShow(aimNow.sk, aimNow.aim);
    // MP pulih tiap 200 ms
    regenAcc += dt;
    while (regenAcc >= 0.2) {
      regenAcc -= 0.2;
      const mul = (1 + (H.regenBuff.t > 0 ? H.regenBuff.pct / 100 : 0)) * (selfSt().regenDown > 0 ? 1 - (selfStp().regenDown || 50) / 100 : 1);
      if (!(selfUnit() && selfUnit().ko)) H.mp = Math.min(H.maxMp, H.mp + H.regen / 5 * mul);
      for (const d of dummies) if (!d.ko && !d.ext) d.mp = Math.min(d.maxMp, d.mp + DUMMY_REGEN / 5 * (d.st.regenDown > 0 ? 0.5 : 1));
    }
    for (let i = 0; i < 4; i++) H.cd[i] = Math.max(0, H.cd[i] - dt);
    H.lock = Math.max(0, H.lock - dt);
    for (const k of ["speed", "slowSelf", "regenBuff"]) H[k].t = Math.max(0, H[k].t - dt);
    if (H.shieldT > 0) {
      H.shieldT -= dt;
      if (H.shieldT <= 0) {
        H.shield = 0; H.blocks = 0; clearShield();
        if (H.onEnd) { const o = H.onEnd; H.onEnd = null; const P = hpos().clone(); ringWave(P, o.d / 2 + 0.5, C1, 0.5); burst(P.clone().setY(1.5), 30, { shape: "hex", color: C1, speed: 6 }); shake(0.07, 0.25); inArea(P, o.d / 2).forEach(d => hit(d, o.dmg, { skill: true, big: true, from: P, dir: tmp.copy(dp(d)).sub(P) })); }
      }
    }
    if (H.reflect && (H.reflect.t -= dt) <= 0) H.reflect = null;
    if (H.clone) {
      const cl = H.clone; cl.t -= dt;
      if (cl.t <= 0) { cl.g.group.visible = false; sinkFx(cl.g.group.position.clone()); }
      else if (cl.g.group.visible) {
        const yaw = ctx.getYaw(), want = hpos().clone().addScaledVector(fwd(yaw + Math.PI * 0.75), 1.1);
        cl.g.group.position.lerp(want, Math.min(1, dt * 6)); cl.g.group.rotation.y = yaw;
        for (const k in hero.bones) { const a = hero.bones[k], b2 = cl.g.bones[k]; if (b2) { b2.quaternion.copy(a.quaternion); b2.position.copy(a.position); } }
      }
    }
    if (DOM) { DOM.t -= dt; const dd = dist2(hpos(), DOM.mid); if (dd > DOM.R - 0.4) { const p = hpos().clone().sub(DOM.mid).setY(0).setLength(DOM.R - 0.4).add(DOM.mid); ctx.moveHero(p, true); } if (DOM.t <= 0) endDomain(); }
    updateBH(dt);

    // pewaktu
    for (let i = timers.length - 1; i >= 0; i--) { const t = timers[i]; t.t -= dt; if (t.t <= 0) { timers.splice(i, 1); t.fn(); } }
    updateProjs(dt);
    if (ericFx) { if (selfUnit()?.ko || H.hp<=0) ericFx.clear(); else ericFx.update(dt); }
    // objek sementara
    for (let i = objs.length - 1; i >= 0; i--) {
      const e = objs[i]; if (e.dead) { objs.splice(i, 1); continue; }
      e.t += dt; const k = Math.min(1, e.t / e.life);
      if (e.up) e.up(k, e.t, dt);
      if (e.t >= e.life) { killObj(e); objs.splice(i, 1); }
    }
    // partikel
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt;
      if (p.life <= 0) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
      const k = p.life / p.max;
      if (p.orbit) {
        const o = p.orbit; o.a += o.w * dt; const c = o.c();
        p.s.position.set(c.x + Math.cos(o.a) * o.r, c.y + o.y + Math.sin(time * 3 + o.bob) * 0.1, c.z + Math.sin(o.a) * o.r);
      } else {
        p.vel.y -= p.grav * dt; if (p.drag) p.vel.multiplyScalar(Math.max(0, 1 - p.drag * dt));
        p.s.position.addScaledVector(p.vel, dt);
        if (p.s.position.y < 0.03) { p.s.position.y = 0.03; p.vel.set(p.vel.x * 0.5, 0, p.vel.z * 0.5); }
      }
      if (p.spin) p.s.material.rotation += p.spin * dt;
      p.s.scale.setScalar(Math.max(0.01, p.size * (1 + p.grow * (1 - k))));
      const fi = p.fadeIn ? Math.min(1, (p.max - p.life) / p.fadeIn) : 1;
      p.s.material.opacity = p.op * fi * Math.min(1, k * 2.2);
    }
    // tulisan melayang
    for (let i = texts.length - 1; i >= 0; i--) {
      const f = texts[i]; f.life -= dt;
      if (f.life <= 0) { scene.remove(f.s); f.t.dispose(); f.s.material.dispose(); texts.splice(i, 1); continue; }
      const k = f.life / f.max; f.s.position.y += f.vy * dt * (0.4 + k);
      f.s.material.opacity = Math.min(1, k * 2.5);
    }
    // boneka: KO, DoT, dorongan, efek status
    for (const d of dummies) {
      if (d.ko > 0 && d.ext) { /* murid kalah: tetap kalah sampai tanding ulang */ }
      else if (d.ko > 0) {
        d.ko -= dt;
        const target = d.ko > 0.55 ? 1 : 0; d.koK += (target - d.koK) * Math.min(1, dt * (target ? 9 : 6));
        if (d.ko <= 0) { d.ko = 0; d.hp = d.maxHp; d.mp = d.maxMp; ftext(headPos(d), "Pulih", { color: "#9dffb0", h: 0.38 }); }
      } else d.koK += (0 - d.koK) * Math.min(1, dt * 6);
      if (!d.mobile) d.pivot.rotation.x += d.koK * 1.4;
      for (const k in d.st) if (typeof d.st[k] === "number") d.st[k] = Math.max(0, d.st[k] - dt);
      if (d.stp.stunPts) d.stp.stunPts = Math.max(0, d.stp.stunPts - 6 * dt);   // stun poin memudar pelan
      if (!d.ko) {
        for (let j = d.dots.length - 1; j >= 0; j--) {
          const o = d.dots[j]; o.t -= dt; o.acc += dt;
          while (o.acc >= o.every && !d.ko) { o.acc -= o.every; hit(d, o.dmg, { small: true, color: o.ink ? "#c8b8ff" : M.id === "lira" ? "#ffc27a" : ericFx ? "#beff8a" : "#d8b8ff" }); if (!o.ink && M.id === "eric") part("dust", new THREE.Color(ericFx ? 0x9de955 : 0xb48aff), dp(d).clone().add(new THREE.Vector3(0,1.3,0)), { size: 0.18, life: 0.6, vel: new THREE.Vector3(0, 0.6, 0), add: false }); }
          if (o.t <= 0) d.dots.splice(j, 1);
        }
        if (d.wrap) { d.wrap.acc += dt; while (d.wrap && d.wrap.acc >= 1) { d.wrap.acc -= 1; hit(d, d.wrap.dps, { small: true, color: "#c9d49a" }); } }
      }
      // geser (terdorong / tertarik) lalu kembali pelan ke tempatnya
      if (!d.mobile) {
        if (d.backT > 0) d.backT -= dt; else d.offTo.multiplyScalar(Math.max(0, 1 - dt * 1.6));
        d.off.lerp(d.offTo, Math.min(1, dt * 9));
        const np = d.home.clone().add(d.off); ctx.pushWalls(np, d.r); d.g.position.set(np.x, d.home.y, np.z);
      }
      for (const k in d.vis) { const v = d.vis[k]; v.t -= dt; if (v.o.userData.up) v.o.userData.up(time, dt); if (v.t <= 0) { d.g.remove(v.o); disposeTree(v.o); delete d.vis[k]; } }
    }
    // layar
    if (flashT > 0 && flashEl) { flashT -= dt; flashEl.style.opacity = String(Math.max(0, flashT / flashMax) * flashOp); }
    if (darkT > 0 && L0) { darkT -= dt; const k = darkT > 0 ? Math.min(1, darkT / 0.3, (darkMax - darkT) / 0.25) : 0; ctx.lights.hemi.intensity = L0.h * (1 - darkAmt * k); ctx.lights.sun.intensity = L0.s * (1 - darkAmt * k); }
    if (castT > 0 && castEl) { castT -= dt; if (castT <= 0) castEl.classList.remove("on"); }
    updateHud();
  }
  function camShake(camera,aktif=true) {
    if (shakeT <= 0) return; shakeT -= 1 / 60;
    const amp=aktif?shakeAmp:0;
    camera.position.x += (Math.random() - 0.5) * amp; camera.position.y += (Math.random() - 0.5) * amp;
    if (shakeT <= 0) shakeAmp = 0;
  }
  // dipanggil saat arena dimuat ulang
  function onLevel() {
    setAim(null,null);
    ericFx?.clear();
    for (const e of objs) killObj(e); objs.length = 0;
    for (const p of parts) { scene.remove(p.s); p.s.material.dispose(); } parts.length = 0;
    for (const f of texts) { scene.remove(f.s); f.t.dispose(); f.s.material.dispose(); } texts.length = 0;
    for (const p of projs) { scene.remove(p.s); p.s.material.dispose(); } projs.length = 0;
    timers.length = 0; DOM = null; BH = null; H.shield = 0; H.shieldT = 0; H.shieldObj = []; H.onEnd = null; H.reflect = null; H.lock = 0;
    if (H.clone) H.clone.g.group.visible = false;
    if (L0) { ctx.lights.hemi.intensity = L0.h; ctx.lights.sun.intensity = L0.s; darkT = 0; }
    H.cd = [0, 0, 0, 0]; H.mp = H.maxMp; H.hp = H.maxHp;
    for (const d of dummies) initDummy(d);
  }
  function hitBasic(d, dmg, dir, k) { if (d.ko) return false; hit(d, dmg, { dir, k }); return true; }

  // dipanggil saat duel dimulai ulang: HP/MP penuh, cooldown & efek bersih
  function reset() {
    onLevel();
    if (H.mirror) { killObj(H.mirror.e); H.mirror = null; }
    H.blocks = 0; H.thorns = 0; H.speed.t = 0; H.slowSelf.t = 0; H.regenBuff.t = 0;
    if (H.clone) { H.clone.t = 0; H.clone.g.group.visible = false; }
    setAim(null, null);
  }
  function hitUnit(d, dmg, o) { return hit(d, dmg, o || {}); }

  return {
    murid: M, H, update, cast, onLevel, reset, hitBasic, hitUnit, camShake, shake, defend, hitMe, tickSelf, heal: (v) => heroHeal(v), clearSelf: () => { const me = selfUnit(); if (me && me.vis) clearVis(me); }, initUnit: initDummy, ccName,
    keyboardAim:()=>!!held, cancelAim:()=>endKeyboard(false), setAim,                                                      // penanda bidik di tanah (dipakai juga oleh SERANG)
    absorb: (pos, v) => { if (BH && dist2(pos, BH.pos) < 0.7) { absorbBH(v); return true; } return false; },
    speedMul: () => (1 + (H.inSnow ? 0.2 : 0)) * (1 - (H.slowSelf.t > 0 ? H.slowSelf.pct / 100 : 0)) * (selfSt().slow > 0 ? 1 - (selfStp().slow || 0) / 100 : 1),
    locked: () => H.lock > 0 || hardCC(),                       // tidak bisa bergerak
    rooted: () => selfSt().root > 0,                             // tertahan: tidak bisa bergerak, masih bisa menyerang
    actBlocked: () => hardCC(),                                  // tidak bisa menyerang
    blind: () => selfSt().blind > 0,
    heavy: () => selfSt().heavy > 0,
    alive: (d) => !d.ko, color: M.warna,
  };
}
