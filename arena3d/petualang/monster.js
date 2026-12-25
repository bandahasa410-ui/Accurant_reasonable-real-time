import { lantai } from "./medan.js";
/* ============================================
   OTAK MONSTER: diam/keliling -> mengejar -> menyerang -> pulang.
   Angka tiap monster ada di data/monster.js. Setiap monster juga jadi "unit" di daftar sasaran
   skills.js, jadi keempat skill semua murid dan efek statusnya langsung berlaku.
   Semua serangan memberi tanda merah dulu (ancang), supaya bisa dihindari.
   ============================================ */
import * as THREE from "three";
import { MONSTER, PER_LEVEL } from "./data/monster.js";
import { MODEL } from "./model.js";
import { disposeTree } from "../lib.js";

const sudut = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const acak = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));

/* ---------- tanda bahaya di tanah & duri akar ---------- */
const lingkaran = new THREE.CircleGeometry(1, 40), kerucut = new THREE.ConeGeometry(0.13, 1.5, 5);
function tanda(scene, x, z, r, busur, yaw) {
  const geo = busur ? new THREE.CircleGeometry(1, 20, Math.PI / 2 - busur / 2, busur) : lingkaran;   // tengah busur = depan monster
  const g = new THREE.Group(), warna = { color: 0xff3a24, transparent: true, depthWrite: false };
  const luar = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ ...warna, opacity: 0.22 })), isi = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ ...warna, opacity: 0.34 }));
  luar.scale.setScalar(r); isi.position.z = 0.005; g.add(luar, isi);
  g.rotation.set(-Math.PI / 2, 0, busur ? yaw + Math.PI : 0); g.position.set(x, lantai(x,z)+0.05, z); g.renderOrder = 2; scene.add(g);
  return {
    set(k) { isi.scale.setScalar(Math.max(0.01, r * Math.min(1, k))); },
    buang() { scene.remove(g); luar.material.dispose(); isi.material.dispose(); if (busur) geo.dispose(); },
  };
}

/**
 * env: { scene, murid() -> posisi, hidup() murid masih berdiri?, kena(monster, dmg, efek) serangan mengenai murid,
 *        tahan(p, r) dorong keluar dari tembok & batas wilayah, terhalang(p) lemparan menabrak sesuatu,
 *        faktorDmg() pengali damage murid dari level, tumbang(monster) }
 */
export function buatMonster(jenis, spot, asal, env) {
  const D = MONSTER[jenis], lv = spot.level || 1, naik = lv - 1;
  const M = MODEL[D.model](), g = M.g;
  g.position.set(asal.x, lantai(asal.x,asal.z), asal.z);
  let yaw = Math.random() * 6.28; g.rotation.y = yaw;
  env.scene.add(g);

  const unit = {
    g, pivot: new THREE.Object3D(), mats: M.mats, r: D.r, type: "monster", mobile: true, tinggi: D.tinggi, headY: D.tinggi + 0.35, monster: true,
    vx: 0, vz: 0, ax: 0, az: 0, hits: 0, flash: 0,
    maxHp: Math.round(D.hp * (1 + PER_LEVEL.hp * naik)), maxMp: D.mp, mp: D.mp,
    ext: {
      defend: (v) => { marah = true; return Math.max(1, Math.round(v * env.faktorDmg())); },
      push: (dir, m) => { const v = dir.clone(); v.y = 0; if (v.lengthSq() < 1e-6) return; geser.add(v.setLength(D.bos ? m * 0.25 : m)); },
      pullTo: (P, dt) => { const v = P.clone().sub(g.position).setY(0), l = v.length(); if (l > 0.05) g.position.addScaledVector(v.normalize(), Math.min(l, (D.bos ? 1.2 : 3.2) * dt)); },
      onKO: () => { batal(); env.tumbang(api); },
    },
  };
  unit.hp = unit.maxHp;
  const geser = new THREE.Vector3(), cd = D.serangan.map(() => 0.4 + Math.random() * 0.6);
  let mode = "diam", marah = false, t = Math.random() * 9, jalan = 0, mati = 0, pukul = 0;
  let aksi = null;                      // serangan yang sedang diancang { s, i, t, x, z, yaw, tanda }
  let jelajah = null, jelajahT = 1 + Math.random() * 4;
  const lemparan = [], duri = [];

  function batal() { if (aksi) { aksi.tanda && aksi.tanda.buang(); aksi = null; } }
  const dmg = (s) => Math.round(acak(s.dmg) * (1 + PER_LEVEL.dmg * naik) * (unit.st.weak > 0 ? 1 - (unit.stp.weak || 0) / 100 : 1));

  function mulai(i, jarak, arah) {
    const s = D.serangan[i], p = env.murid();
    // buta: serangan meleset jauh dari sasaran
    const meleset = unit.st.blind > 0 ? 2.5 : 0;
    aksi = { s, i, t: 0, yaw: arah + (meleset ? (Math.random() - 0.5) * 2 : 0), x: p.x + (Math.random() - 0.5) * 2 * meleset, z: p.z + (Math.random() - 0.5) * 2 * meleset, tanda: null };
    const q = g.position;
    if (s.jenis === "pukul") aksi.tanda = tanda(env.scene, q.x, q.z, s.jangkau + D.r, s.sudut * Math.PI / 180, aksi.yaw);
    else if (s.jenis === "hantam") aksi.tanda = tanda(env.scene, q.x, q.z, s.jangkau);
    else if (s.jenis === "akar") aksi.tanda = tanda(env.scene, aksi.x, aksi.z, s.lebar / 2);
  }
  function lepas() {
    const { s, i } = aksi, q = g.position, p = env.murid(), dx = p.x - q.x, dz = p.z - q.z, jarak = Math.hypot(dx, dz);
    cd[i] = s.jeda; pukul = 1;
    if (s.jenis === "pukul") { if (jarak <= s.jangkau + D.r + 0.3 && Math.abs(sudut(Math.atan2(dx, dz), aksi.yaw)) <= s.sudut / 2 * Math.PI / 180 + 0.1) env.kena(api, dmg(s), s.efek); }
    else if (s.jenis === "hantam") { if (jarak <= s.jangkau + 0.25 && p.y-lantai(p.x,p.z) < 0.45) env.kena(api, dmg(s), s.efek); env.getar(0.12); }
    else if (s.jenis === "akar") {
      if (Math.hypot(p.x - aksi.x, p.z - aksi.z) <= s.lebar / 2 + 0.2) env.kena(api, dmg(s), s.efek);
      const m = new THREE.MeshLambertMaterial({ color: 0x3a2d21, flatShading: true }), grup = new THREE.Group();
      for (let k = 0; k < 9; k++) { const a = k * 2.4, r = s.lebar / 2 * Math.sqrt(k / 9); const c = new THREE.Mesh(kerucut, m); c.position.set(Math.sin(a) * r, 0.4, Math.cos(a) * r); c.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); c.castShadow = true; grup.add(c); }
      const base=lantai(aksi.x,aksi.z); grup.position.set(aksi.x, base-1.4, aksi.z); env.scene.add(grup); duri.push({ grup, m, t: 0, base });
    } else if (s.jenis === "lempar") {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), new THREE.MeshLambertMaterial({ color: 0x8b8d92, flatShading: true }));
      b.position.set(q.x + Math.sin(aksi.yaw) * 0.4, q.y+1.1, q.z + Math.cos(aksi.yaw) * 0.4); b.castShadow = true; env.scene.add(b);
      lemparan.push({ b, vx: Math.sin(aksi.yaw) * s.laju, vz: Math.cos(aksi.yaw) * s.laju, t: 0, s, dmg: dmg(s) });
    }
    batal();
  }
  function buangLempar(i) { const l = lemparan[i]; env.scene.remove(l.b); l.b.geometry.dispose(); l.b.material.dispose(); lemparan.splice(i, 1); }
  function buangDuri(i) { const d = duri[i]; env.scene.remove(d.grup); d.m.dispose(); duri.splice(i, 1); }

  function update(dt) {
    t += dt; pukul = Math.max(0, pukul - dt * 3);
    const p = env.murid();
    for (let i = lemparan.length - 1; i >= 0; i--) {
      const l = lemparan[i]; l.t += dt; l.b.position.x += l.vx * dt; l.b.position.z += l.vz * dt; l.b.position.y=lantai(l.b.position.x,l.b.position.z)+1.1; l.b.rotation.x += dt * 9; l.b.rotation.y += dt * 5;
      const kena = env.hidup() && Math.hypot(l.b.position.x - p.x, l.b.position.z - p.z) < 0.42 && p.y-lantai(p.x,p.z) < 1.0;
      if (kena) env.kena(api, l.dmg, l.s.efek);
      if (kena || l.t * l.s.laju > l.s.jangkau + 4 || env.terhalang(l.b.position)) buangLempar(i);
    }
    for (let i = duri.length - 1; i >= 0; i--) { const d = duri[i]; d.t += dt; d.grup.position.y = d.base+(d.t < 0.12 ? -1.4 + 1.4 * d.t / 0.12 : d.t > 0.8 ? -(d.t - 0.8) * 3 : 0); if (d.t > 1.3) buangDuri(i); }

    if (unit.ko) { mati = Math.min(1, mati + dt * 2.4); api.sisa -= dt; if (api.sisa < 0.6) g.position.y = lantai(g.position.x,g.position.z)-(0.6 - api.sisa) * D.tinggi; M.gerak({ t, jalan: 0, ancang: 0, pukul: 0, mati }); return; }

    const st = unit.st, kunci = st.stunT > 0 || st.freeze > 0 || st.cage > 0 || st.sleep > 0 || st.sealed > 0 || st.bhHeld > 0 || !!unit.wrap;
    for (let i = 0; i < cd.length; i++) cd[i] -= dt;
    const q = g.position, dx = p.x - q.x, dz = p.z - q.z, jarak = Math.hypot(dx, dz), arah = Math.atan2(dx, dz);
    const jauhRumah = Math.hypot(q.x - asal.x, q.z - asal.z);
    if (mode !== "pulang" && env.hidup() && (jarak < D.lihat || (marah && jarak < 24))) mode = "kejar";
    if (mode === "kejar" && (!env.hidup() || jauhRumah > D.kejar || jarak > 26)) { mode = "pulang"; marah = false; if (!aksi) batal(); }
    if (mode === "pulang") { unit.hp = Math.min(unit.maxHp, unit.hp + unit.maxHp * 0.25 * dt); if (jauhRumah < 0.8) { mode = "diam"; marah = false; } }

    let ax = 0, az = 0, laju = 0;
    if (kunci) batal();
    else if (aksi) {
      aksi.t += dt; if (aksi.tanda) aksi.tanda.set(aksi.t / aksi.s.ancang);
      if (aksi.s.jenis === "lempar" && !(st.blind > 0)) aksi.yaw = arah;
      yaw += sudut(aksi.s.jenis === "akar" ? arah : aksi.yaw, yaw) * Math.min(1, dt * 12);
      if (aksi.t >= aksi.s.ancang) lepas();
    } else if (mode === "kejar") {
      const i = D.serangan.findIndex((s, k) => cd[k] <= 0 && jarak <= s.jangkau + (s.jenis === "pukul" ? D.r : 0) && jarak >= (s.dekat || 0) && !(st.silence > 0 && s.jenis === "akar"));
      if (i >= 0 && pukul <= 0) mulai(i, jarak, arah);
      else {
        const mau = D.jaga || D.r + 0.95, s = jarak > mau + 0.3 ? 1 : (D.jaga && jarak < mau - 1.5 ? -0.8 : 0);
        ax = dx / jarak * s; az = dz / jarak * s; laju = s ? D.laju : 0;
        yaw += sudut(arah, yaw) * Math.min(1, dt * 7);
      }
    } else {
      let ke = mode === "pulang" ? asal : jelajah;
      if (mode === "diam" && (jelajahT -= dt) <= 0) { jelajahT = 3 + Math.random() * 5; const a = Math.random() * 6.28, r = Math.random() * 3; jelajah = jelajah ? null : { x: asal.x + Math.sin(a) * r, z: asal.z + Math.cos(a) * r }; ke = jelajah; }
      if (ke) { const ex = ke.x - q.x, ez = ke.z - q.z, l = Math.hypot(ex, ez); if (l > 0.3) { ax = ex / l; az = ez / l; laju = D.laju * (mode === "pulang" ? 1.4 : 0.35); yaw += sudut(Math.atan2(ax, az), yaw) * Math.min(1, dt * 5); } }
    }
    if (st.root > 0) laju = 0;
    if (st.slow > 0) laju *= 1 - (unit.stp.slow || 0) / 100;
    q.x += ax * laju * dt; q.z += az * laju * dt;
    if (geser.lengthSq() > 1e-6) { const s = geser.clone().multiplyScalar(Math.min(1, dt * 8)); q.add(s); geser.sub(s); }
    env.tahan(q, D.r);
    { const ex = q.x - p.x, ez = q.z - p.z, l = Math.hypot(ex, ez), m = D.r + 0.32; if (l < m && l > 1e-4) { q.x = p.x + ex / l * m; q.z = p.z + ez / l * m; env.tahan(q, D.r); } }
    q.y=lantai(q.x,q.z);
    g.rotation.y = yaw;
    jalan += ((laju > 0.1 ? Math.min(1, laju / D.laju + 0.2) : 0) - jalan) * Math.min(1, dt * 9);
    if (!(st.freeze > 0)) M.gerak({ t, jalan, ancang: aksi ? aksi.t / aksi.s.ancang : 0, pukul, mati: 0 });
  }
  function buang() {
    batal(); for (let i = lemparan.length - 1; i >= 0; i--) buangLempar(i); for (let i = duri.length - 1; i >= 0; i--) buangDuri(i);
    env.scene.remove(g); disposeTree(g); unit.ko = 1e9;
  }
  const api = { jenis, D, spot, level: lv, unit, g, update, buang, sisa: 1.7, get mode() { return mode; }, get aksi() { return aksi; }, hadiah: 1 + PER_LEVEL.hadiah * naik };
  return api;
}
