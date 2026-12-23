/* ============================================
   BENTUK 3D MONSTER, PETI, PINTU (dibuat dari kode, tanpa file model).
   Tiap model mengembalikan { g, mats, gerak(p) }:
     g    : grup, menghadap +Z, kaki di y = 0
     mats : bahan yang berkedip saat terkena serangan
     gerak: { t, jalan 0-1, ancang 0-1, pukul 0-1, mati 0-1 } -> pose
   Nanti bisa diganti model GLB: cukup buat isian baru di MODEL dengan bentuk balasan yang sama.
   ============================================ */
import * as THREE from "three";
import * as L from "../lib.js";

const bola = (r, a = 12, b = 9) => new THREE.SphereGeometry(r, a, b);
const tabung = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
const kotak = (x, y, z) => new THREE.BoxGeometry(x, y, z);

function alat() {
  const g = new THREE.Group(), badan = new THREE.Group(), mats = [];
  badan.userData.dynamic = true; g.add(badan);
  const sendi = [badan];
  return {
    g, badan, mats,
    warna(hex, extra) { const m = L.lam({ color: hex, ...extra }); mats.push(m); return m; },
    sendi(induk, x, y, z) { const s = new THREE.Group(); s.position.set(x, y, z); s.userData.dynamic = true; induk.add(s); sendi.push(s); return s; },
    taruh(induk, geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.castShadow = true; induk.add(m); return m;
    },
    selesai() { for (const s of sendi) L.mergeStatic(s); },   // satu mesh per bahan tiap sendi: ringan di HP
  };
}
/** Gerakan dasar makhluk berkaki dua. */
function pose(o, p, { ayun = 0.7, tinggi = 0.05 }) {
  const f = p.t * 9, s = Math.sin(f) * p.jalan;
  o.kakiL.rotation.x = s * ayun; o.kakiR.rotation.x = -s * ayun;
  o.badan.position.y = Math.abs(Math.cos(f)) * tinggi * p.jalan + Math.sin(p.t * 2.2) * 0.012;
  o.tanganL.rotation.x = -s * ayun * 0.7;
  const angkat = p.ancang > 0 ? -2.5 * Math.min(1, p.ancang * 1.6) : 0;
  o.tanganR.rotation.x = p.pukul > 0 ? -2.5 + 3.4 * Math.min(1, (1 - p.pukul) * 3) : angkat || s * ayun * 0.7;
  o.badan.rotation.x = p.mati * -1.5 + (p.pukul > 0 ? 0.25 * p.pukul : -0.12 * p.ancang) + 0.1 * p.jalan;
  if (p.mati) o.badan.position.y = 0.12 * p.mati;
}

function goblin() {
  const a = alat(), { badan } = a;
  const kulit = a.warna(0x5f7a3c), gelap = a.warna(0x465c2d), kain = a.warna(0x5b4330), kayu = a.warna(0x4a3524), gigi = a.warna(0xd9cfa8);
  const mata = new THREE.MeshBasicMaterial({ color: 0xe8c84a });
  a.taruh(badan, bola(0.2), kulit, 0, 0.62, 0, 1, 1.15, 0.85);
  a.taruh(badan, bola(0.17), gelap, 0, 0.5, 0.03, 1.05, 0.8, 0.95);
  a.taruh(badan, tabung(0.17, 0.25, 0.22, 9), kain, 0, 0.42, 0);
  const kepala = a.sendi(badan, 0, 0.9, 0.07);
  a.taruh(kepala, bola(0.19), kulit, 0, 0.08, 0, 1.08, 0.95, 1);
  a.taruh(kepala, new THREE.ConeGeometry(0.045, 0.17, 6), kulit, 0, 0.05, 0.22, 1, 1, 1, Math.PI / 2 + 0.25);
  for (const s of [-1, 1]) {
    a.taruh(kepala, new THREE.ConeGeometry(0.07, 0.34, 5), kulit, s * 0.29, 0.13, -0.02, 1, 1, 0.45, 0, 0, -s * 1.25);
    a.taruh(kepala, bola(0.034, 8, 6), mata, s * 0.08, 0.12, 0.165);
    a.taruh(kepala, kotak(0.1, 0.025, 0.04), gelap, s * 0.08, 0.165, 0.17, 1, 1, 1, 0, 0, s * 0.35);
    a.taruh(kepala, new THREE.ConeGeometry(0.016, 0.06, 5), gigi, s * 0.05, -0.01, 0.17);
  }
  const kaki = (s) => { const k = a.sendi(badan, s * 0.1, 0.4, 0); a.taruh(k, tabung(0.06, 0.045, 0.34), kulit, 0, -0.17, 0); a.taruh(k, kotak(0.1, 0.07, 0.2), gelap, 0, -0.365, 0.04); return k; };
  const tangan = (s) => { const k = a.sendi(badan, s * 0.22, 0.76, 0.02); a.taruh(k, tabung(0.045, 0.04, 0.38), kulit, s * 0.03, -0.19, 0); a.taruh(k, bola(0.055, 8, 6), gelap, s * 0.03, -0.4, 0); return k; };
  const o = { badan, kakiL: kaki(1), kakiR: kaki(-1), tanganL: tangan(1), tanganR: tangan(-1) };
  // gada kayu berpaku di tangan kanan
  a.taruh(o.tanganR, tabung(0.075, 0.03, 0.5, 7), kayu, -0.03, -0.4, 0.24, 1, 1, 1, Math.PI / 2);
  for (let i = 0; i < 4; i++) a.taruh(o.tanganR, new THREE.ConeGeometry(0.016, 0.07, 4), gigi, -0.03 + Math.cos(i * 1.57) * 0.08, -0.4 + Math.sin(i * 1.57) * 0.08, 0.4, 1, 1, 1, 0, 0, i * 1.57 - 1.57);
  a.selesai();
  return { g: a.g, mats: a.mats, gerak(p) { pose(o, p, { ayun: 0.75 }); kepala.rotation.x = -0.1 * p.jalan; } };
}

function kurcaci() {
  const a = alat(), { badan } = a;
  const kulit = a.warna(0xb98a6a), baju = a.warna(0x4d4038), kulitJaket = a.warna(0x6a4a30), jenggot = a.warna(0x8a4a26), besi = a.warna(0x6c7178), gelap = a.warna(0x2b2622);
  const mata = new THREE.MeshBasicMaterial({ color: 0x1a1410 });
  a.taruh(badan, bola(0.25), baju, 0, 0.55, 0, 1.08, 1, 0.9);
  a.taruh(badan, tabung(0.25, 0.27, 0.16, 12), kulitJaket, 0, 0.4, 0, 1, 1, 0.88);
  a.taruh(badan, kotak(0.1, 0.08, 0.04), besi, 0, 0.42, 0.235);
  const kepala = a.sendi(badan, 0, 0.82, 0.03);
  a.taruh(kepala, bola(0.17), kulit, 0, 0.07, 0);
  a.taruh(kepala, bola(0.05, 8, 6), kulit, 0, 0.05, 0.17);
  a.taruh(kepala, new THREE.ConeGeometry(0.17, 0.4, 9), jenggot, 0, -0.14, 0.1, 1, 1, 0.6, Math.PI - 0.15);
  for (const s of [-1, 1]) {
    a.taruh(kepala, bola(0.024, 8, 6), mata, s * 0.065, 0.1, 0.152);
    a.taruh(kepala, kotak(0.09, 0.03, 0.04), jenggot, s * 0.065, 0.145, 0.15, 1, 1, 1, 0, 0, -s * 0.2);
    a.taruh(kepala, kotak(0.12, 0.035, 0.05), jenggot, s * 0.06, 0.0, 0.17, 1, 1, 1, 0, 0, -s * 0.35);
  }
  a.taruh(kepala, new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), besi, 0, 0.12, 0);
  a.taruh(kepala, new THREE.TorusGeometry(0.187, 0.02, 5, 16), gelap, 0, 0.125, 0, 1, 1, 1, Math.PI / 2);
  const kaki = (s) => { const k = a.sendi(badan, s * 0.12, 0.34, 0); a.taruh(k, tabung(0.08, 0.075, 0.24), baju, 0, -0.12, 0); a.taruh(k, kotak(0.14, 0.1, 0.24), gelap, 0, -0.29, 0.04); return k; };
  const tangan = (s) => { const k = a.sendi(badan, s * 0.27, 0.7, 0); a.taruh(k, tabung(0.065, 0.055, 0.34), baju, s * 0.03, -0.16, 0); a.taruh(k, bola(0.065, 8, 6), kulit, s * 0.03, -0.35, 0); return k; };
  const o = { badan, kakiL: kaki(1), kakiR: kaki(-1), tanganL: tangan(1), tanganR: tangan(-1) };
  // beliung di tangan kanan
  a.taruh(o.tanganR, tabung(0.02, 0.022, 0.62, 6), kulitJaket, -0.03, -0.35, 0.2, 1, 1, 1, Math.PI / 2);
  a.taruh(o.tanganR, new THREE.ConeGeometry(0.03, 0.24, 5), besi, -0.03, -0.24, 0.48);
  a.taruh(o.tanganR, new THREE.ConeGeometry(0.03, 0.24, 5), besi, -0.03, -0.46, 0.48, 1, 1, 1, Math.PI);
  a.selesai();
  return { g: a.g, mats: a.mats, gerak(p) { pose(o, p, { ayun: 0.6, tinggi: 0.035 }); } };
}

function pohon() {
  const a = alat(), { badan } = a;
  const kulit = a.warna(0x4a3a2c, { flatShading: true }), tua = a.warna(0x33281f, { flatShading: true }), daun = a.warna(0x3d4a26, { flatShading: true }), lumut = a.warna(0x55652f, { flatShading: true });
  const roh = new THREE.MeshBasicMaterial({ color: 0x9fe08a }), lubang = new THREE.MeshBasicMaterial({ color: 0x0d0b08 });
  L.setSeed(913);
  a.taruh(badan, tabung(0.42, 0.68, 1.3, 9), kulit, 0, 0.75, 0);
  a.taruh(badan, tabung(0.34, 0.43, 1.0, 9), kulit, 0.03, 1.85, 0.02, 1, 1, 1, 0.05, 0.4, -0.05);
  for (let i = 0; i < 7; i++) { const r = i / 7 * Math.PI * 2; a.taruh(badan, new THREE.ConeGeometry(0.17, 1.05, 5), tua, Math.sin(r) * 0.66, 0.17, Math.cos(r) * 0.66, 1, 1, 1, Math.cos(r) * 1.25, 0, -Math.sin(r) * 1.25); }
  // muka: rongga mata dan mulut dengan cahaya roh
  for (const s of [-1, 1]) {
    a.taruh(badan, bola(0.12, 9, 7), lubang, s * 0.17, 1.78, 0.32, 1.1, 0.8, 0.5, 0, 0, s * 0.35);
    a.taruh(badan, bola(0.05, 8, 6), roh, s * 0.165, 1.77, 0.375);
    a.taruh(badan, kotak(0.3, 0.08, 0.12), tua, s * 0.18, 1.92, 0.34, 1, 1, 1, 0, 0, s * 0.4);
  }
  a.taruh(badan, bola(0.2, 10, 7), lubang, 0, 1.38, 0.36, 1.1, 0.5, 0.5);
  for (let i = -2; i <= 2; i++) a.taruh(badan, new THREE.ConeGeometry(0.03, 0.12, 4), tua, i * 0.075, 1.42, 0.46, 1, 1, 1, Math.PI);
  a.taruh(badan, new THREE.ConeGeometry(0.07, 0.3, 5), kulit, 0, 1.62, 0.43, 1, 1, 1, 1.75);
  // dahan & gumpalan daun
  for (let i = 0; i < 6; i++) {
    const r = i / 6 * Math.PI * 2 + 0.3, m = 0.5 + L.rnd() * 0.3;
    a.taruh(badan, tabung(0.04, 0.1, 0.9, 5), kulit, Math.sin(r) * 0.32, 2.55, Math.cos(r) * 0.32, 1, 1, 1, Math.cos(r) * 0.65, 0, -Math.sin(r) * 0.65);
    a.taruh(badan, new THREE.IcosahedronGeometry(0.42 * (0.8 + m * 0.4), 0), i % 2 ? daun : lumut, Math.sin(r) * 0.62, 2.85 + L.rnd() * 0.25, Math.cos(r) * 0.62, 1, 0.75, 1, L.rnd(), L.rnd() * 3, 0);
  }
  a.taruh(badan, new THREE.IcosahedronGeometry(0.55, 0), daun, 0, 3.1, 0, 1, 0.75, 1);
  const tangan = (s) => {
    const k = a.sendi(badan, s * 0.4, 1.95, 0.05);
    a.taruh(k, tabung(0.1, 0.15, 0.85, 6), kulit, s * 0.2, -0.35, 0.05, 1, 1, 1, 0, 0, s * 0.45);
    a.taruh(k, tabung(0.13, 0.09, 0.75, 6), kulit, s * 0.4, -1.05, 0.12, 1, 1, 1, -0.2);
    for (let i = -1; i <= 1; i++) a.taruh(k, new THREE.ConeGeometry(0.045, 0.34, 4), tua, s * 0.4 + i * 0.08, -1.5, 0.2, 1, 1, 1, Math.PI - 0.2, 0, i * 0.3);
    return k;
  };
  const tl = tangan(1), tr = tangan(-1);
  a.selesai();
  return {
    g: a.g, mats: a.mats,
    gerak(p) {
      const s = Math.sin(p.t * 4.5) * p.jalan;
      badan.rotation.z = s * 0.07 + Math.sin(p.t * 1.1) * 0.015; badan.position.y = Math.abs(s) * 0.05;
      const k = p.pukul > 0 ? -2.3 + 2.7 * Math.min(1, (1 - p.pukul) * 4) : -2.3 * Math.min(1, p.ancang * 1.5);
      tl.rotation.x = k + s * 0.3; tr.rotation.x = k - s * 0.3;
      badan.rotation.x = -1.45 * p.mati + (p.pukul > 0 ? 0.22 * p.pukul : -0.14 * p.ancang);
      roh.color.setHex(p.mati > 0.5 ? 0x26301f : 0x9fe08a);
    },
  };
}

export const MODEL = { goblin, kurcaci, pohon };

/** Peti kayu. buka(k): 0 tertutup, 1 terbuka. */
export function peti() {
  const g = new THREE.Group(), kayu = L.lam({ color: 0x6b4a2e }), besi = L.lam({ color: 0x3a3d43 }), emas = L.lam({ color: 0xc9a24b });
  const mk = (geo, m, x, y, z, induk = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; induk.add(o); return o; };
  mk(kotak(0.9, 0.42, 0.56), kayu, 0, 0.23, 0);
  const tutup = new THREE.Group(); tutup.position.set(0, 0.44, -0.28); tutup.userData.dynamic = true; g.add(tutup);
  const t = mk(tabung(0.28, 0.28, 0.9, 12), kayu, 0, 0, 0.28, tutup); t.rotation.z = Math.PI / 2; t.scale.set(0.7, 1, 1);
  for (const x of [-0.32, 0.32]) { mk(kotak(0.08, 0.44, 0.59), besi, x, 0.23, 0); const p = mk(tabung(0.292, 0.292, 0.08, 12), besi, x, 0, 0.28, tutup); p.rotation.z = Math.PI / 2; p.scale.set(0.7, 1, 1); }
  mk(kotak(0.13, 0.16, 0.05), emas, 0, 0.4, 0.3);
  L.mergeStatic(g); L.mergeStatic(tutup);
  return { g, buka(k) { tutup.rotation.x = -1.75 * k; } };
}

/** Pintu batu berdiri sendiri. */
export function pintu() {
  const g = new THREE.Group();
  const batu = L.lam({ map: L.texBlocks({ base: [118, 122, 130], rows: 8, cols: 4, moss: 0.3 }) }), kayu = L.lam({ map: L.texPlanks({ base: [96, 66, 42], n: 6 }) });
  const r = new THREE.Mesh(L.frameWithArch(2.6, 3.4, 1.5, 1.7, 0.5), batu); r.castShadow = true; g.add(r);
  const d = new THREE.Mesh(new THREE.ShapeGeometry(L.archShape(1.5, 1.7), 8), kayu); d.material.side = THREE.DoubleSide; d.position.z = 0.15; g.add(d);
  return { g };
}
