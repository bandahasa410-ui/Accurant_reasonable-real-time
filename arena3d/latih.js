// Arena Pelatihan (halaman Berlatih) versi 3D: halaman kastil berlantai batu bulat,
// tembok tinggi bergerigi, menara sudut, pintu kayu lengkung, panji kain, obor, rak senjata, lingkaran sihir.
import * as THREE from "three";
import * as L from "./lib.js";

export function buildLatih() {
  L.setSeed(777);
  const group = new THREE.Group(); group.name = "ArenaPelatihan";
  const W = 20, D = 17, H = 8, T = 2.4;
  const B = new L.Builder();
  const wallTex = L.texBlocks({ base: [108, 117, 132], rows: 13, cols: 6, moss: 0.45, stains: 0.6 });
  const trimTex = L.texBlocks({ base: [124, 131, 144], rows: 8, cols: 4, moss: 0.2, cracks: 2 });
  const floorTex = L.texCobble({ base: [98, 105, 118] });
  const crateTex = L.texPlanks({ base: [104, 76, 50], frame: true });
  const woodTex = L.texPlanks({ base: [86, 60, 40], n: 3 });
  B.mat("wall", L.lam({ map: wallTex }))
    .mat("trim", L.lam({ map: trimTex }))
    .mat("stone", L.lam({ map: trimTex }))
    .mat("floor", L.lam({ map: floorTex }), false, true)
    .mat("wood", L.lam({ map: woodTex }))
    .mat("iron", L.lam({ color: 0x2b2d32 }))
    .mat("crate", L.lam({ map: crateTex }));
  const box = (key, w, h, d, x, y, z, s = 4, ry = 0) => B.add(key, new THREE.BoxGeometry(w, h, d), L.M4(x, y, z, 0, ry, 0), s);
  const boxes = [];   // penghalang AABB {x0,x1,z0,z1,h,cam}
  const AB = (x0, x1, z0, z1, h = 9, cam = true) => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h, cam });

  /* lantai */
  B.add("floor", new THREE.PlaneGeometry(2 * W + 0.2, 2 * D + 0.2), L.M4(0, 0, 0, -Math.PI / 2, 0, 0), 5);

  /* tembok keliling */
  const LX = 2 * W + 2 * T, LZ = 2 * D;
  box("wall", LX, H, T, 0, H / 2, -D - T / 2); box("wall", LX, H, T, 0, H / 2, D + T / 2);
  box("wall", T, H, LZ, -W - T / 2, H / 2, 0); box("wall", T, H, LZ, W + T / 2, H / 2, 0);
  // pagar luar + gerigi (crenellation)
  const para = (len, x, z, rot) => {
    box("wall", len, 1.1, 0.6, x, H + 0.55, z, 4, rot);
    const n = Math.floor(len / 1.75);
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + (i + 0.5) * len / n;
      box("trim", 0.95, 0.85, 0.64, x + Math.cos(rot) * t, H + 1.52, z - Math.sin(rot) * t, 3, rot);
    }
  };
  para(LX, 0, -D - T + 0.3, 0); para(LX, 0, D + T - 0.3, 0);
  para(LZ + 2 * T, -W - T + 0.3, 0, Math.PI / 2); para(LZ + 2 * T, W + T - 0.3, 0, Math.PI / 2);
  // list atas + kaki tembok (sisi dalam). Tidak ada list di tengah supaya panji bisa menempel rata ke tembok
  for (const [len, x, z, rot] of [[2 * W, 0, -D, 0], [2 * W, 0, D, 0], [2 * D, -W, 0, Math.PI / 2], [2 * D, W, 0, Math.PI / 2]]) {
    box("trim", len, 0.34, 0.5, x, H - 0.17, z, 3, rot);
    box("trim", len, 0.45, 0.42, x, 0.225, z, 3, rot);
  }

  /* bingkai tiap sisi tembok: +Z lokal menghadap ke dalam halaman */
  const frames = {
    back: { pos: [0, -D], rot: 0 }, front: { pos: [0, D], rot: Math.PI },
    left: { pos: [-W, 0], rot: Math.PI / 2 }, right: { pos: [W, 0], rot: -Math.PI / 2 },
  };
  const G = {};
  for (const [k, f] of Object.entries(frames)) { const g = new THREE.Group(); g.position.set(f.pos[0], 0, f.pos[1]); g.rotation.y = f.rot; group.add(g); G[k] = g; g.updateMatrix(); }
  const toWorld = (side, lx, lz) => { const f = frames[side], c = Math.cos(f.rot), s = Math.sin(f.rot); return [f.pos[0] + lx * c + lz * s, f.pos[1] - lx * s + lz * c]; };

  /* tiang penopang (pilaster) */
  const pil = { back: [-9.8, -3.4, 3.4, 9.8], front: [-9.8, -3.4, 3.4, 9.8], left: [-10, -3.5, 3.5, 10], right: [-10, -3.5, 3.5, 10] };
  for (const [side, xs] of Object.entries(pil)) for (const lx of xs) {
    const rot = frames[side].rot;
    const [x, z] = toWorld(side, lx, 0.375), [xb, zb] = toWorld(side, lx, 0.47), [xc, zc] = toWorld(side, lx, 0.45);
    box("trim", 1.1, 6.4, 0.75, x, 3.2, z, 3, rot);
    box("trim", 1.32, 0.5, 0.95, xb, 0.25, zb, 3, rot);
    box("trim", 1.26, 0.36, 0.9, xc, 6.56, zc, 3, rot);
    B.add("trim", new THREE.ConeGeometry(0.82, 0.55, 4), L.M4(xc, 7.0, zc, 0, rot + Math.PI / 4, 0), 3);
    const [a, b] = toWorld(side, lx - 0.66, 0), [c, d] = toWorld(side, lx + 0.66, 0.95);
    AB(a, c, b, d, 7, true);
  }

  /* menara sudut */
  const winTex = L.canvasTex(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#2b2520"; g.beginPath(); g.moveTo(4, h); g.lineTo(4, 30); g.arc(w / 2, 30, w / 2 - 4, Math.PI, 0); g.lineTo(w - 4, h); g.fill();
    g.fillStyle = "#f5b55e"; g.beginPath(); g.moveTo(10, h - 6); g.lineTo(10, 32); g.arc(w / 2, 32, w / 2 - 10, Math.PI, 0); g.lineTo(w - 10, h - 6); g.fill();
    g.fillStyle = "#2b2520"; g.fillRect(w / 2 - 2, 20, 4, h); g.fillRect(8, 70, w - 16, 4);
  });
  winTex.wrapS = winTex.wrapT = THREE.ClampToEdgeWrapping;
  B.mat("win", new THREE.MeshBasicMaterial({ map: winTex, alphaTest: 0.5 }), false, false);
  const TW = 7, TH = 13.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * (W - 0.5), cz = sz * (D - 0.5);
    box("wall", TW, TH, TW, cx, TH / 2, cz, 4);
    box("trim", TW + 0.6, 0.5, TW + 0.6, cx, TH - 0.25, cz, 3);
    box("trim", TW + 0.3, 0.45, TW + 0.3, cx, 0.225, cz, 3);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      for (let k = 0; k < 4; k++) {
        const t = -2.7 + k * 1.8, ox = Math.sin(a) * (TW / 2 + 0.05) + Math.cos(a) * t, oz = Math.cos(a) * (TW / 2 + 0.05) - Math.sin(a) * t;
        box("trim", 1.0, 0.9, 0.7, cx + ox, TH + 0.45, cz + oz, 3, a);
      }
    }
    // jendela menyala di dua sisi yang menghadap halaman
    const wb = B.b("win");
    const face = (nx, nz, y, w, h) => {
      const px = cx + nx * (TW / 2 + 0.03), pz = cz + nz * (TW / 2 + 0.03), tx = nz, tz = -nx;
      wb.quad(L.V3(px - tx * w / 2, y, pz - tz * w / 2), L.V3(px + tx * w / 2, y, pz + tz * w / 2), L.V3(px + tx * w / 2, y + h, pz + tz * w / 2), L.V3(px - tx * w / 2, y + h, pz - tz * w / 2));
    };
    face(-sx, 0, 9.2, 0.8, 1.5); face(0, -sz, 9.2, 0.8, 1.5); face(-sx, 0, 4.6, 0.5, 1.0);
    AB(cx - TW / 2, cx + TW / 2, cz - TW / 2, cz + TW / 2, TH, true);
  }

  /* pintu kayu lengkung di belakang; pintu depan = pintu keluar ke Ruang Pelatihan */
  const doorTex = L.texPlanks({ base: [96, 66, 42], n: 6 });
  doorTex.wrapS = doorTex.wrapT = THREE.ClampToEdgeWrapping;
  for (const side of ["back"]) {
    const g = G[side];
    const fr = new THREE.Mesh(L.frameWithArch(3.2, 4.4, 2.0, 2.3, 0.36), B.m.get("trim").material); fr.castShadow = fr.receiveShadow = true; g.add(fr);
    const dg = new THREE.ShapeGeometry(L.archShape(2.0, 2.3), 10);
    const uv = dg.attributes.uv, pos = dg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 1) / 2, pos.getY(i) / 4.04);
    const door = new THREE.Mesh(dg, L.lam({ map: doorTex })); door.position.z = 0.06; door.receiveShadow = true; g.add(door);
    const iron = L.lam({ color: 0x24262a });
    for (const y of [0.7, 2.4]) { const h = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.04), iron); h.position.set(0, y, 0.09); g.add(h); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 6, 16), iron); ring.position.set(0.42, 1.45, 0.12); g.add(ring);
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 0.7), B.m.get("trim").material); step.position.set(0, 0.08, 0.35); step.receiveShadow = true; g.add(step);
    const [a, b] = toWorld(side, -1.6, 0), [c, d] = toWorld(side, 1.6, 0.72); AB(a, c, b, d, 4.4, false);   // termasuk anak tangga
  }

  const exitDoor = L.exitDoor(G.front, { w: 2.0, spring: 2.3, frameW: 3.2, frameH: 4.4, depth: 0.36, frameMat: B.m.get("trim").material, signY: 4.95, signW: 2.5 });
  { const [a, b] = toWorld("front", -1.6, 0), [c, d] = toWorld("front", 1.6, 0.66); AB(a, c, b, d, 4.4, false); }
  const [exX, exZ] = toWorld("front", 0, 0.36 + 1.35), [inX, inZ] = toWorld("front", 0, -0.8);
  const exit = { x: exX, z: exZ, r: 1.5, yaw: frames.front.rot + Math.PI, inX, inZ, door: exitDoor };

  /* obor */
  const fires = [];
  fires.push(L.wallTorch(G.back, -2.4, 2.55, 0, 5, B), L.wallTorch(G.back, 2.4, 2.55, 0, 5, B));
  fires.push(L.wallTorch(G.left, -2.2, 2.55, 0, 5, B), L.wallTorch(G.right, 2.2, 2.55, 0, 5, B));
  fires.push(L.wallTorch(G.front, -2.4, 2.55, 0, 0, B), L.wallTorch(G.front, 2.4, 2.55, 0, 0, B));

  /* panji kain yang tertiup angin dan menempel ke tembok */
  const cloths = [];
  const BW = 1.25, BH = 3.6, BY = 7.35;
  for (const lx of [-12.9, -6.6, 6.6, 12.9]) cloths.push(L.wallBanner(G.back, lx, BY, 0, BW, BH, { wallZ: 0, B }));
  for (const lx of [-6.6, 6.6]) cloths.push(L.wallBanner(G.front, lx, BY, 0, BW, BH, { wallZ: 0, B }));
  for (const lx of [-6.75, 6.75]) { cloths.push(L.wallBanner(G.left, lx, BY, 0, BW, BH, { wallZ: 0, B })); cloths.push(L.wallBanner(G.right, lx, BY, 0, BW, BH, { wallZ: 0, B })); }

  /* rak senjata, peti, tong, puing */
  const rack = (side, lx, len = 2.2) => {
    const [x, z] = toWorld(side, lx, 0.55);
    L.weaponRack(B, x, z, frames[side].rot, len);
    const [a, b] = toWorld(side, lx - len / 2 - 0.1, 0.1), [c, d] = toWorld(side, lx + len / 2 + 0.1, 1.0); AB(a, c, b, d, 1.3, false);
  };
  rack("back", -7.4); rack("back", 11.6); rack("left", 0.2, 2.6); rack("right", -0.2, 2.6);
  const crates = [[-12.6, -16.25, 1.0, 0.1], [-11.5, -16.3, 0.9, -0.15], [-12.1, -15.95, 0.8, 0.4, 1.0], [8.6, -16.2, 1.0, 0.05], [9.7, -16.3, 0.85, 0.3], [-17.4, 12.4, 0.9, 0.2], [16.9, -9.6, 0.9, 0.5]];
  for (const [x, z, s, r, y = 0] of crates) { L.crate(B, x, y, z, s, r); if (!y) AB(x - s / 2 - 0.1, x + s / 2 + 0.1, z - s / 2 - 0.1, z + s / 2 + 0.1, s, false); }
  for (const [x, z] of [[-15.4, -9.4], [-14.7, -8.7], [15.3, 12.2]]) { L.barrel(B, x, z); AB(x - 0.36, x + 0.36, z - 0.36, z + 0.36, 1, false); }
  L.rubble(B, -14.2, -16.3, 8, 1.4); L.rubble(B, 13.5, -16.3, 6, 1.0);
  for (let i = 0; i < 4; i++) B.add("wood", new THREE.BoxGeometry(1.4 + L.rnd(), 0.05, 0.18), L.M4(10.9 + L.rnd() * 0.8, 0.06 + i * 0.05, -15.6 + L.rnd() * 0.4, 0, L.rnd() * 1.2, 0), 1);

  B.finish(group);
  L.mergeStatic(group);

  /* lingkaran sihir + kabut */
  const circle = L.magicCircle(group, 0, 2.5, 4.4, { period: 7 });
  const fog = L.mist(group, [[-12, 0.7, -14], [-2, 0.6, -14.5], [9, 0.7, -14], [-17, 0.7, -4], [17, 0.7, 2], [-16, 0.6, 9], [15, 0.6, -6], [4, 0.6, 14.5], [-8, 0.6, 14]], { opacity: 0.15, size: 10 });

  return {
    key: "latih", name: "Arena Pelatihan", group, cloths,
    boundary: [[-W + 0.22, -D + 0.22], [W - 0.22, -D + 0.22], [W - 0.22, D - 0.22], [-W + 0.22, D - 0.22]],   // permukaan kaki tembok
    boxes, circles: [], exit,
    spawn: { x: 0, z: 2.5, yaw: Math.PI, camYaw: 0 },
    dummies: [{ x: -6, z: -9, type: "straw" }, { x: 0, z: -10.5, type: "straw" }, { x: 6, z: -9, type: "straw" }],
    circlesFx: [circle],
    update(t, dt) {
      for (const f of fires) L.updateFire(f, t);
      for (const c of cloths) c.step(dt, t);
      circle.update(t, dt);
      fog.update(t);
      exitDoor.update(t, exit.near);
    },
  };
}
