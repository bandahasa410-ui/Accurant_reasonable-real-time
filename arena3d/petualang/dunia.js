import {G,jarakLOD} from "./grafis.js";
/* ============================================
   PEMUAT DUNIA: membaca data/dunia.js, memuat wilayah di dekat murid, melepas yang jauh,
   dan menjaga murid tetap di dalam wilayah yang terbuka.

   MEMBUAT PEMANDANGAN BARU (desa, hutan, gua, kota):
   tambah satu fungsi di PEMBANGUN, lalu tulis namanya di "bangun" pada wilayahnya. Fungsi menerima
   (wilayah, lebar, panjang) dalam meter dan mengembalikan:
     { group,                    THREE.Group, titik 0,0,0 = tengah wilayah
       boxes:   [{x0,x1,z0,z1,h,cam}],   tembok/rumah yang tidak bisa ditembus (posisi dari tengah wilayah)
       circles: [{x,z,r,h}],             tiang/pohon
       update(t, dt) }           boleh kosong
   Memori dibersihkan otomatis saat wilayah dilepas.
   ============================================ */
import * as THREE from "three";
import * as L from "../lib.js";
import { tepi } from "./medan.js";
import { garisHutan } from "./bentang.js";
import { ARUNIKA } from "./arunika.js";
import { DUNIA, WILAYAH } from "./data/dunia.js";

const S = DUNIA.sel;
export const PEMBANGUN = {
  ...ARUNIKA,
  // Pembangun cadangan untuk wilayah uji.
  lapangan(w, lebar, panjang) {
    const group = new THREE.Group(), [r, g0, b] = w.warna || [70, 82, 58];
    const tex = L.canvasTex(256, 256, (g, W, H) => {
      g.fillStyle = `rgb(${r},${g0},${b})`; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) L.blob(g, L.rnd() * W, L.rnd() * H, 12 + L.rnd() * 34, L.rnd() < 0.5 ? `rgba(${r - 16},${g0 - 14},${b - 14},A)` : `rgba(${r + 16},${g0 + 14},${b + 8},A)`, 0.4);
      L.noise(g, W, H, 9000, 0.1); L.noise(g, W, H, 9000, 0.12, false);
    }, [lebar / 8, panjang / 8]);
    const tanah = new THREE.Mesh(new THREE.PlaneGeometry(lebar, panjang), L.lam({ map: tex }));
    tanah.rotation.x = -Math.PI / 2; tanah.receiveShadow = true; group.add(tanah);
    const kayu = L.lam({ color: 0x5b4330 }), geo = new THREE.CylinderGeometry(0.07, 0.09, 1.1, 6), titik = [];
    for (let x = -lebar / 2; x <= lebar / 2; x += 6) titik.push([x, -panjang / 2], [x, panjang / 2]);
    for (let z = -panjang / 2 + 6; z < panjang / 2; z += 6) titik.push([-lebar / 2, z], [lebar / 2, z]);
    const patok = new THREE.InstancedMesh(geo, kayu, titik.length), m = new THREE.Matrix4();
    titik.forEach(([x, z], i) => patok.setMatrixAt(i, m.makeTranslation(x, 0.5, z)));
    patok.castShadow = true; group.add(patok);
    return { group, boxes: [], circles: [] };
  },
};

/** Kotak wilayah di dunia (meter) dan titik tengahnya. Sel [0,0] berpusat di titik 0,0. */
export function kotak(w) {
  const [x, z, lw, lh] = w.sel, x0 = (x - 0.5) * S, z0 = (z - 0.5) * S;
  return { x0, z0, x1: x0 + lw * S, z1: z0 + lh * S, cx: x0 + lw * S / 2, cz: z0 + lh * S / 2 };
}
const K = new Map(WILAYAH.map(w => [w.id, kotak(w)]));
export const wilayah = (id) => WILAYAH.find(w => w.id === id);
/** Posisi di dalam wilayah -> posisi dunia. */
export const keDunia = (w, o) => { const k = K.get(w.id); return { x: k.cx + o.x, z: k.cz + o.z }; };
export function wilayahDi(x, z) { return WILAYAH.find(w => { const k = K.get(w.id); return x >= k.x0 && x < k.x1 && z >= k.z0 && z < k.z1; }) || null; }
const jarakKotak = (k, x, z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));

/**
 * env: { scene, level (daftar tembok dipakai main.js), terbuka(w) wilayah boleh dimasuki?,
 *        isi(w, slot) memasang NPC/monster/peti/pintu, kosongkan(slot) melepasnya }
 */
export function buatDunia(env) {
  const siluet=garisHutan(env.scene,WILAYAH);
  const aktif = new Map();     // id -> { w, k, bangunan, segel, terisi, ... }


  function hitungTembok() {
    const { boxes, circles } = env.level; boxes.length = 0; circles.length = 0;
    for (const a of aktif.values()) {
      const { cx, cz } = a.k;
      for (const b of a.bangunan.boxes || []) boxes.push({ ...b, x0: b.x0 + cx, x1: b.x1 + cx, z0: b.z0 + cz, z1: b.z1 + cz });
      for (const c of a.bangunan.circles || []) circles.push({ ...c, x: c.x + cx, z: c.z + cz });
      boxes.push(...(a.boxes || []));
    }
  }
  // dinding cahaya di sekeliling wilayah yang masih terkunci
  function buatSegel(k) {
    const g = new THREE.Group(), tex = L.canvasTex(16, 64, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#000"); gr.addColorStop(1, "#fff"); c.fillStyle = gr; c.fillRect(0, 0, w, h); }, [1, 1], false);
    const m = new THREE.MeshBasicMaterial({ color: 0x8fb06a, alphaMap: tex, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
    const sisi = (len, x, z, ry) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 3.2), m); p.position.set(x, 1.6, z); p.rotation.y = ry; g.add(p); };
    const lx = k.x1 - k.x0, lz = k.z1 - k.z0;
    sisi(lx, k.cx, k.z0, 0); sisi(lx, k.cx, k.z1, 0); sisi(lz, k.x0, k.cz, Math.PI / 2); sisi(lz, k.x1, k.cz, Math.PI / 2);
    env.scene.add(g); return { g, m };
  }
  function lepasSegel(a) { if (!a.segel) return; env.scene.remove(a.segel.g); L.disposeTree(a.segel.g); a.segel = null; }
  function cocokkan(a) {        // terkunci / terbuka
    const buka = env.terbuka(a.w);
    if (!buka && !a.segel) a.segel = buatSegel(a.k);
    if (buka) { lepasSegel(a); if (!a.terisi) { a.terisi = true; env.isi(a.w, a); hitungTembok(); } }
  }
  function muat(w) {
    const k = K.get(w.id), bangunan = PEMBANGUN[w.bangun](w, k.x1 - k.x0, k.z1 - k.z0);
    bangunan.group.position.set(k.cx, 0, k.cz); env.scene.add(bangunan.group);
    const casters=[];
    bangunan.group.traverse(o=>{if(o.castShadow)casters.push(o)});
    const a = { casters,w, k, bangunan, segel: null, terisi: false, boxes: [] };
    aktif.set(w.id, a); cocokkan(a); hitungTembok(); siluet(w,false);
  }
  function lepas(a) {
    siluet(a.w,true);
    if (a.terisi) env.kosongkan(a);
    lepasSegel(a); env.scene.remove(a.bangunan.group);
    L.disposeTree(a.bangunan.group);
    aktif.delete(a.w.id); hitungTembok();
  }

  /** Panggil tiap frame. semua = muat semua yang dekat sekaligus (saat mulai / pindah lewat pintu). */
  function update(p, t, dt, semua) {

    for (const a of [...aktif.values()]) if (jarakKotak(a.k, p.x, p.z) > DUNIA.radiusLepas) lepas(a);
    const antre = WILAYAH.filter(w => !aktif.has(w.id) && jarakKotak(K.get(w.id), p.x, p.z) < DUNIA.radiusMuat).sort((a, b) => jarakKotak(K.get(a.id), p.x, p.z) - jarakKotak(K.get(b.id), p.x, p.z));
    for (const w of semua ? antre : antre.slice(0, Math.max(1,antre.filter(w=>jarakKotak(K.get(w.id),p.x,p.z)<2).length))) muat(w);    // satu wilayah per frame supaya tidak tersendat
    for (const a of aktif.values()) { if(a.bayang!==G.gedung){a.bayang=G.gedung;for(const o of a.casters)o.castShadow=G.gedung} if (a.bangunan.update) a.bangunan.update(t, dt); if (a.segel) a.segel.m.opacity = 0.34 + 0.1 * Math.sin(t * 2); }
  }
  /** Setelah progres berubah: buka wilayah yang syaratnya sudah terpenuhi. */
  const segarkan = () => { for (const a of aktif.values()) cocokkan(a); };

  const boleh = (x, z) => { const w = wilayahDi(x, z); return !!w && env.terbuka(w); };
  /** Dorong p kembali ke wilayah yang terbuka. */
  function tahan(p, r, eric=false) {
    tepi(p,r,eric);
    let w = wilayahDi(p.x, p.z);
    if (!w || !env.terbuka(w)) {
      let dekat = Infinity; w = null;
      for (const v of WILAYAH) { if (!env.terbuka(v)) continue; const d = jarakKotak(K.get(v.id), p.x, p.z); if (d < dekat) { dekat = d; w = v; } }
      const k = K.get(w.id); p.x = Math.min(k.x1 - 0.001, Math.max(k.x0, p.x)); p.z = Math.min(k.z1 - 0.001, Math.max(k.z0, p.z));
    }
    const k = K.get(w.id);
    if (p.x - r < k.x0 && !boleh(k.x0 - 0.01, p.z)) p.x = k.x0 + r; else if (p.x + r > k.x1 && !boleh(k.x1 + 0.01, p.z)) p.x = k.x1 - r;
    if (p.z - r < k.z0 && !boleh(p.x, k.z0 - 0.01)) p.z = k.z0 + r; else if (p.z + r > k.z1 && !boleh(p.x, k.z1 + 0.01)) p.z = k.z1 - r;
  }
  /** Wilayah terkunci yang sedang didekati murid (untuk pesan), atau null. */
  function terkunciDekat(p, r) { for (const a of aktif.values()) if (a.segel && jarakKotak(a.k, p.x, p.z) < r) return a.w; return null; }

  return { update, segarkan, tahan, terkunciDekat, aktif, luar: (p) => !boleh(p.x, p.z), hitungTembok };
}

