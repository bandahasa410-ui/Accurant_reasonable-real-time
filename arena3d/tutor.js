// Arena Tutorial versi 3D: halaman latihan berlantai lempeng batu, tembok bergerigi berpanji,
// menara beratap runcing, gerbang kayu di antara dua anglo, api unggun + bangku, boneka berzirah,
// sasaran panah, dua lingkaran sihir. Tembok belakang rendah: kota & katedral terlihat di baliknya.
import * as THREE from "three";
import * as L from "./lib.js";

export function buildTutor() {
  L.setSeed(919);
  const group = new THREE.Group(); group.name = "ArenaTutorial";
  const X0 = -15, X1 = 14, Z0 = -14, Z1 = 14;
  const B = new L.Builder();
  const wallTex = L.texBlocks({ base: [104, 112, 126], rows: 13, cols: 6, moss: 0.5, stains: 0.7, cracks: 8 });
  const trimTex = L.texBlocks({ base: [120, 126, 138], rows: 8, cols: 4, moss: 0.25, cracks: 3 });
  const floorTex = L.texFlagstone({ base: [92, 97, 106] });
  const crateTex = L.texPlanks({ base: [104, 76, 50], frame: true });
  const woodTex = L.texPlanks({ base: [86, 60, 40], n: 3 });
  const roofTex = L.texRoof({ base: [52, 58, 72] });
  B.mat("wall", L.lam({ map: wallTex }))
    .mat("trim", L.lam({ map: trimTex }))
    .mat("stone", L.lam({ map: trimTex }))
    .mat("floor", L.lam({ map: floorTex }), false, true)
    .mat("wood", L.lam({ map: woodTex }))
    .mat("iron", L.lam({ color: 0x2b2d32 }))
    .mat("crate", L.lam({ map: crateTex }))
    .mat("roof", L.lam({ map: roofTex }));
  const box = (key, w, h, d, x, y, z, s = 4, ry = 0) => B.add(key, new THREE.BoxGeometry(w, h, d), L.M4(x, y, z, 0, ry, 0), s);
  const boxes = [], circles = [];
  const AB = (x0, x1, z0, z1, h = 9, cam = true) => boxes.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), h, cam });
  const CI = (x, z, r, h = 2) => circles.push({ x, z, r, h });

  /* lantai */
  B.add("floor", new THREE.PlaneGeometry(X1 - X0 + 0.2, Z1 - Z0 + 0.2), L.M4((X0 + X1) / 2, 0, (Z0 + Z1) / 2, -Math.PI / 2, 0, 0), 8);

  /* tembok */
  const crenel = (len, x, y, z, rot, outer) => {
    box("wall", len, 1.0, 0.55, x, y + 0.5, z, 4, rot);
    const n = Math.floor(len / 1.7);
    for (let i = 0; i < n; i++) { const t = -len / 2 + (i + 0.5) * len / n; box("trim", 0.9, 0.8, 0.6, x + Math.cos(rot) * t, y + 1.4, z - Math.sin(rot) * t, 3, rot); }
    void outer;
  };
  // timur (kanan) tinggi
  const EH = 7.2, ET = 2.2;
  box("wall", ET, EH, Z1 - Z0 + 2 * ET, X1 + ET / 2, EH / 2, 0);
  crenel(Z1 - Z0 + 2 * ET, X1 + ET - 0.28, EH, 0, Math.PI / 2);
  box("trim", 0.45, 0.32, Z1 - Z0, X1, EH - 0.16, 0, 3);
  box("trim", 0.42, 0.45, Z1 - Z0, X1, 0.225, 0, 3);
  // barat (kiri) + selatan (depan)
  const WH = 6.2, WT = 2;
  box("wall", WT, WH, Z1 - Z0 + 2 * WT, X0 - WT / 2, WH / 2, 0);
  crenel(Z1 - Z0 + 2 * WT, X0 - WT + 0.28, WH, 0, Math.PI / 2);
  box("trim", 0.45, 0.32, Z1 - Z0, X0, WH - 0.16, 0, 3);
  box("wall", X1 - X0 + 2 * WT, WH, WT, (X0 + X1) / 2, WH / 2, Z1 + WT / 2);
  crenel(X1 - X0 + 2 * WT, (X0 + X1) / 2, WH, Z1 + WT - 0.28, 0);
  box("trim", X1 - X0, 0.32, 0.45, (X0 + X1) / 2, WH - 0.16, Z1, 3);
  // utara (belakang) rendah, dengan gerbang di tengah-kiri
  const NH = 2.6, NT = 1.2, GX = -2.6, GW = 3.6;
  for (const [a, b] of [[X0, GX - GW / 2 - 0.65], [GX + GW / 2 + 0.65, X1]]) {
    box("wall", b - a, NH, NT, (a + b) / 2, NH / 2, Z0 - NT / 2);
    box("trim", b - a + 0.1, 0.24, NT + 0.3, (a + b) / 2, NH + 0.12, Z0 - NT / 2, 3);
  }
  for (const s of [-1, 1]) {
    const px = GX + s * (GW / 2 + 0.65);
    box("trim", 1.3, 4.2, 1.6, px, 2.1, Z0 - 0.6, 3);
    box("trim", 1.55, 0.3, 1.85, px, 4.35, Z0 - 0.6, 3);
    AB(px - 0.65, px + 0.65, Z0 - 1.4, Z0 + 0.2, 4.5, true);
  }
  // lengkung batu di atas gerbang + pintu kayu ganda
  {
    const sh = new THREE.Shape(); sh.moveTo(-GW / 2 - 0.05, 0); sh.lineTo(GW / 2 + 0.05, 0); sh.lineTo(GW / 2 + 0.05, 4.9); sh.lineTo(-GW / 2 - 0.05, 4.9); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-GW / 2, 0); hole.lineTo(-GW / 2, 2.4); hole.absarc(0, 2.4, GW / 2, Math.PI, 0, true); hole.lineTo(GW / 2, 0); hole.closePath();
    sh.holes.push(hole);
    B.add("trim", new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false, curveSegments: 12 }), L.M4(GX, 0, Z0 - 1.25), 3);
    const ds = new THREE.Shape(); ds.moveTo(-GW / 2, 0); ds.lineTo(GW / 2, 0); ds.lineTo(GW / 2, 2.4); ds.absarc(0, 2.4, GW / 2, 0, Math.PI, false); ds.closePath();
    const dg = new THREE.ShapeGeometry(ds, 12), uv = dg.attributes.uv, ps = dg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + GW / 2) / GW, ps.getY(i) / 4.2);
    const dtex = L.texPlanks({ base: [92, 64, 42], n: 8 }); dtex.wrapS = dtex.wrapT = THREE.ClampToEdgeWrapping;
    const door = new THREE.Mesh(dg, L.lam({ map: dtex })); door.position.set(GX, 0, Z0 - 0.62); door.receiveShadow = true; group.add(door);
    const iron = L.lam({ color: 0x24262a });
    for (const y of [0.6, 1.8, 3.0]) { const h = new THREE.Mesh(new THREE.BoxGeometry(GW - 0.3, 0.09, 0.05), iron); h.position.set(GX, y, Z0 - 0.58); group.add(h); }
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 4.1, 0.05), iron); seam.position.set(GX, 2.05, Z0 - 0.58); group.add(seam);
    for (const s of [-1, 1]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 16), iron); ring.position.set(GX + s * 0.3, 1.5, Z0 - 0.55); group.add(ring); }
    AB(GX - GW / 2, GX + GW / 2, Z0 - 1.3, Z0, 5, true);
  }

  /* menara beratap runcing */
  const winTex = L.canvasTex(64, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#2b2520"; g.fillRect(4, 10, w - 8, h - 14);
    g.fillStyle = "#f5b55e"; g.fillRect(10, 16, w - 20, h - 26);
    g.fillStyle = "#2b2520"; g.fillRect(w / 2 - 2, 10, 4, h); g.fillRect(8, h / 2, w - 16, 4);
  });
  winTex.wrapS = winTex.wrapT = THREE.ClampToEdgeWrapping;
  B.mat("win", new THREE.MeshBasicMaterial({ map: winTex, alphaTest: 0.5 }), false, false);
  const tower = (cx, cz, w, h, faces) => {
    box("wall", w, h, w, cx, h / 2, cz, 4);
    box("trim", w + 0.5, 0.45, w + 0.5, cx, h - 0.22, cz, 3);
    B.add("roof", new THREE.ConeGeometry(w * 0.76, w * 1.15, 4), L.M4(cx, h + w * 0.575, cz, 0, Math.PI / 4, 0), 2.5);
    const wb = B.b("win");
    for (const [nx, nz] of faces) for (const [y, ww, hh] of [[h - 3.4, 0.9, 1.4], [h - 6.6, 0.75, 1.2]]) {
      const px = cx + nx * (w / 2 + 0.03), pz = cz + nz * (w / 2 + 0.03), tx = nz, tz = -nx;
      wb.quad(L.V3(px - tx * ww / 2, y, pz - tz * ww / 2), L.V3(px + tx * ww / 2, y, pz + tz * ww / 2), L.V3(px + tx * ww / 2, y + hh, pz + tz * ww / 2), L.V3(px - tx * ww / 2, y + hh, pz - tz * ww / 2));
    }
    AB(cx - w / 2, cx + w / 2, cz - w / 2, cz + w / 2, h, true);
  };
  tower(13.2, -13.2, 6, 13.5, [[-1, 0], [0, 1]]);
  tower(-14.2, -12.6, 5.4, 12, [[1, 0], [0, 1]]);

  /* bingkai sisi tembok (+Z lokal ke dalam halaman) */
  const frames = { right: { pos: [X1, 0], rot: -Math.PI / 2 }, left: { pos: [X0, 0], rot: Math.PI / 2 }, front: { pos: [0, Z1], rot: Math.PI } };
  const G = {};
  for (const [k, f] of Object.entries(frames)) { const g = new THREE.Group(); g.position.set(f.pos[0], 0, f.pos[1]); g.rotation.y = f.rot; group.add(g); G[k] = g; g.updateMatrix(); }

  /* anglo di atas tiang gerbang, obor, api unggun */
  const fires = [];
  for (const s of [-1, 1]) {
    const px = GX + s * (GW / 2 + 0.65);
    const bowl = new THREE.LatheGeometry([[0.07, 0], [0.12, 0.05], [0.34, 0.2], [0.38, 0.3], [0.33, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 16);
    B.add("iron", bowl, L.M4(px, 4.5, Z0 - 0.6), 1);
    fires.push(L.makeFire(group, L.V3(px, 4.72, Z0 - 0.6), 0.6, 0));
  }
  { const Lg = new THREE.PointLight(0xff8a3c, 6, 12, 1.6); Lg.position.set(GX, 5.3, Z0 + 0.4); group.add(Lg); fires[0].light = Lg; fires[0].power = 6; }
  fires.push(L.wallTorch(G.right, -1.5, 2.6, 0, 5, B), L.wallTorch(G.right, 4.5, 2.6, 0, 5, B));
  fires.push(L.wallTorch(G.left, -0.5, 2.5, 0, 0, B), L.wallTorch(G.front, -5, 2.5, 0, 0, B), L.wallTorch(G.front, 5, 2.5, 0, 0, B));
  const FX = -1.6, FZ = -8.4;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, s = 0.15 + L.rnd() * 0.08; B.add("stone", new THREE.DodecahedronGeometry(s, 0), L.M4(FX + Math.cos(a) * 0.72, s * 0.6, FZ + Math.sin(a) * 0.72, L.rnd() * 3, L.rnd() * 3, 0, 1, 0.7, 1), 1); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; B.add("wood", new THREE.CylinderGeometry(0.06, 0.07, 1.0, 6), L.M4(FX + Math.cos(a) * 0.2, 0.32, FZ + Math.sin(a) * 0.2, 0, -a, 0.75), 1); }
  { const coal = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); coal.rotation.x = -Math.PI / 2; coal.position.set(FX, 0.03, FZ); group.add(coal); }
  fires.push(L.makeFire(group, L.V3(FX, 0.12, FZ), 0.95, 8));
  CI(FX, FZ, 1.0, 1.2);
  // bangku di sekeliling api
  for (const [x, z, r] of [[FX, FZ - 2.0, 0], [FX - 2.2, FZ + 0.5, 1.25], [FX + 2.2, FZ + 0.7, -1.2]]) {
    B.add("wood", new THREE.BoxGeometry(2.0, 0.12, 0.42), L.M4(x, 0.46, z, 0, r, 0), 1);
    for (const s of [-1, 1]) B.add("wood", new THREE.BoxGeometry(0.12, 0.42, 0.36), L.M4(x + Math.cos(r) * s * 0.75, 0.21, z - Math.sin(r) * s * 0.75, 0, r, 0), 1);
    for (const s of [-1, 1]) CI(x + Math.cos(r) * s * 0.55, z - Math.sin(r) * s * 0.55, 0.42, 0.5);
  }

  /* peti, kotak harta, rak senjata, sasaran panah */
  for (const [x, z, s, r, y = 0] of [[1.4, -13.1, 1.0, 0.1], [2.45, -13.2, 0.9, -0.2], [1.9, -13.1, 0.8, 0.35, 1.0], [-9.8, -13.2, 0.9, 0.2], [12.6, 11.6, 1.0, 0.4]]) {
    L.crate(B, x, y, z, s, r); if (!y) AB(x - s / 2 - 0.1, x + s / 2 + 0.1, z - s / 2 - 0.1, z + s / 2 + 0.1, s, false);
  }
  {
    const x = -7.1, z = -13.0;
    B.add("wood", new THREE.BoxGeometry(1.05, 0.55, 0.66), L.M4(x, 0.275, z), 0.6);
    B.add("wood", new THREE.CylinderGeometry(0.33, 0.33, 1.05, 12, 1, false, 0, Math.PI), L.M4(x, 0.55, z, 0, 0, Math.PI / 2), 0.6);
    for (const dx of [-0.35, 0.35]) B.add("iron", new THREE.BoxGeometry(0.07, 0.6, 0.7), L.M4(x + dx, 0.31, z), 1);
    AB(x - 0.6, x + 0.6, z - 0.4, z + 0.4, 0.9, false);
  }
  const toWorld = (side, lx, lz) => { const f = frames[side], c = Math.cos(f.rot), s = Math.sin(f.rot); return [f.pos[0] + lx * c + lz * s, f.pos[1] - lx * s + lz * c]; };
  const rack = (side, lx, len = 2.2) => {
    const [x, z] = toWorld(side, lx, 0.55); L.weaponRack(B, x, z, frames[side].rot, len);
    const [a, b] = toWorld(side, lx - len / 2 - 0.1, 0.1), [c, d] = toWorld(side, lx + len / 2 + 0.1, 1.0); AB(a, c, b, d, 1.3, false);
  };
  rack("right", 10.2); rack("left", -8.5, 2.6); rack("left", -2.8);
  const ringTex = L.canvasTex(256, 256, (g, w, h) => {
    const cols = ["#e8dcc0", "#2a2a2a", "#3d6fb0", "#b23a2e", "#e0b040"];
    for (let i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.beginPath(); g.arc(w / 2, h / 2, w / 2 * (1 - i * 0.19), 0, Math.PI * 2); g.fill(); }
    L.noise(g, w, h, 3000, 0.18, false);
  });
  ringTex.wrapS = ringTex.wrapT = THREE.ClampToEdgeWrapping;
  const toWorldF = (lx, lz) => [-lx, Z1 - lz];   // bingkai "front": rot = PI
  const exitDoor = L.exitDoor(G.front, { x: 7, w: 2.0, spring: 2.1, frameW: 3.1, frameH: 4.2, depth: 0.36, frameMat: B.m.get("trim").material, signY: 4.75, signW: 2.4 });
  { const [a, b] = toWorldF(7 - 1.55, 0), [c, d] = toWorldF(7 + 1.55, 0.66); AB(a, c, b, d, 4.2, false); }
  const [exX, exZ] = toWorldF(7, 0.36 + 1.35), [inX, inZ] = toWorldF(7, -0.8);
  const exit = { x: exX, z: exZ, r: 1.5, yaw: frames.front.rot + Math.PI, inX, inZ, door: exitDoor };

  for (const [x, z] of [[12.3, -6.8], [12.6, -3.0]]) {
    const r = -Math.PI / 2;
    for (const s of [-1, 1]) B.add("wood", new THREE.BoxGeometry(0.08, 1.5, 0.08), L.M4(x + 0.18, 0.72, z + s * 0.42, 0, 0, -0.18), 1);
    B.add("wood", new THREE.BoxGeometry(0.08, 1.4, 0.08), L.M4(x + 0.55, 0.65, z, 0, 0, 0.42), 1);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 24), L.lam({ color: 0xa88a52 })); disc.rotation.z = Math.PI / 2; disc.position.set(x, 1.25, z); disc.castShadow = true; group.add(disc);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), L.lam({ map: ringTex })); face.position.set(x - 0.085, 1.25, z); face.rotation.y = r; group.add(face);
    CI(x + 0.2, z, 0.7, 1.9);
  }

  /* panji kain */
  const cloths = [];
  for (const lx of [-4.5, 1.5, 7.5]) cloths.push(L.wallBanner(G.right, lx, 6.7, 0, 1.2, 3.3, { wallZ: 0, B }));
  for (const lx of [-6, 2]) cloths.push(L.wallBanner(G.left, lx, 5.7, 0, 1.1, 3.0, { wallZ: 0, B }));
  cloths.push(L.wallBanner(G.front, 0, 5.7, 0, 1.1, 3.0, { wallZ: 0, B }));

  B.finish(group);
  L.mergeStatic(group);

  const circleA = L.magicCircle(group, -7, 5.5, 3.3, { period: 7 });
  const circleB = L.magicCircle(group, -6, -5.6, 1.7, { period: 7, phase: 2.6, light: false });
  const fog = L.mist(group, [[-10, 0.6, -12], [-3, 0.5, -12.5], [6, 0.6, -12], [12, 0.6, -2], [12, 0.6, 7], [-13, 0.5, 2], [-12, 0.5, 10], [2, 0.5, 12.5], [4, 0.5, -4]], { opacity: 0.17, size: 10 });

  const dummies = [[9.4, 8.6], [8.1, 4.5], [6.8, 0.4], [5.5, -3.7], [4.3, -7.6]].map(([x, z]) => ({ x, z, type: "armor", face: [-7, 5.5] }));
  return {
    key: "tutor", name: "Arena Tutorial", group, cloths,
    boundary: [[X0, Z0], [X1 - 0.22, Z0], [X1 - 0.22, Z1], [X0, Z1]],   // tembok timur punya kaki tembok 0.21 m
    boxes, circles, exit,
    spawn: { x: -7, z: 5.5, yaw: Math.PI, camYaw: 0 },
    dummies,
    update(t, dt) {
      for (const f of fires) L.updateFire(f, t);
      for (const c of cloths) c.step(dt, t);
      circleA.update(t, dt); circleB.update(t, dt);
      fog.update(t);
      exitDoor.update(t, exit.near);
    },
  };
}
