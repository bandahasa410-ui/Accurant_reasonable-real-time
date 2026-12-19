// Benteng Arena (versi 3D) — dibangun dari bentuk dasar mengikuti gambar "arena-tempur".
// Pusat arena di (0,0,0). Gerbang utama di arah -Z. Sudut a=0 = gerbang, a>0 ke kanan (+X).
// Langit, kota, katedral, dan pegunungan di luar sekarang datang dari world.js (dunia terbuka bersama).
import * as THREE from "three";
import * as Lib from "./lib.js";

export function buildBenteng() {
  Lib.setSeed(1337);
  const low = false;
  const R = 20;               // jari-jari lantai pasir / dinding dalam (diperluas)
  const WALL_H = 3.2;
  const group = new THREE.Group();
  group.name = "BentengArena";
  const fires = [];           // api yang bergoyang
  const cloths = [];          // panji kain (simulasi angin)
  const circles = [];         // penghalang bulat {x,z,r,h}
  const boxes = [];           // penghalang kotak {x0,x1,z0,z1,h,cam}

  const at = (a, r, y = 0) => new THREE.Vector3(Math.sin(a) * r, y, -Math.cos(a) * r);
  const rnd = Lib.rnd;

  /* ---------- tekstur dari kanvas ---------- */
  const { canvasTex, noise, blob, crack } = Lib;
  // batu blok (dinding luar, tribun, menara)
  const stoneTex = (base = [118, 126, 138], bw = 128, bh = 52) => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += bh) {
      const off = (y / bh) % 2 ? bw / 2 : 0;
      for (let x = -bw; x < w + bw; x += bw) {
        const k = (rnd() - 0.5) * 26;
        g.fillStyle = `rgb(${base[0] + k},${base[1] + k},${base[2] + k + 2})`;
        g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
      }
      g.fillStyle = "rgba(30,32,40,0.55)"; g.fillRect(0, y, w, 2);
      for (let x = -bw; x < w + bw; x += bw) g.fillRect(x + off, y, 2, bh);
    }
    noise(g, w, h, 6000, 0.12); noise(g, w, h, 6000, 0.14, false);
    for (let i = 0; i < 5; i++) crack(g, rnd() * w, rnd() * h, 60 + rnd() * 60, 1.2);
    for (let i = 0; i < 6; i++) blob(g, rnd() * w, rnd() * h, 30 + rnd() * 60, "rgba(70,90,60,A)", 0.25);
  });
  // dinding plester retak + bata terkelupas + lumut (keliling arena)
  const wallTex = canvasTex(2048, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#8f98a4"); gr.addColorStop(0.7, "#7b8490"); gr.addColorStop(1, "#5f6670");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    noise(g, w, h, 30000, 0.10); noise(g, w, h, 30000, 0.12, false);
    for (let i = 0; i < 40; i++) blob(g, rnd() * w, rnd() * h, 20 + rnd() * 70, "rgba(60,66,76,A)", 0.25);
    // bata terkelupas
    for (let i = 0; i < 5; i++) {
      const x0 = rnd() * (w - 200), y0 = 30 + rnd() * 160, bw = 90 + rnd() * 120, bh = 50 + rnd() * 70;
      g.save(); g.beginPath();
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.lineTo(x0 + bw / 2 + Math.cos(a) * bw / 2 * (0.75 + rnd() * 0.3), y0 + bh / 2 + Math.sin(a) * bh / 2 * (0.75 + rnd() * 0.3)); }
      g.closePath(); g.clip();
      g.fillStyle = "#5d5f66"; g.fillRect(x0 - 10, y0 - 10, bw + 20, bh + 20);
      for (let y = y0 - 10; y < y0 + bh + 10; y += 13) for (let x = x0 - 10 + ((y / 13) % 2) * 14; x < x0 + bw + 10; x += 28) {
        const k = (rnd() - 0.5) * 22; g.fillStyle = `rgb(${120 + k},${122 + k},${128 + k})`; g.fillRect(x, y, 26, 11);
      }
      g.restore();
      g.strokeStyle = "rgba(40,44,52,0.6)"; g.lineWidth = 2; g.stroke();
    }
    for (let i = 0; i < 28; i++) crack(g, rnd() * w, 20 + rnd() * (h - 60), 50 + rnd() * 120, 1.8);
    // noda air & lumut mengalir dari atas
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, len = 60 + rnd() * 180;
      const lg = g.createLinearGradient(0, 0, 0, len);
      lg.addColorStop(0, "rgba(64,92,58,0.45)"); lg.addColorStop(1, "rgba(64,92,58,0)");
      g.fillStyle = lg; g.fillRect(x, 0, 6 + rnd() * 26, len);
    }
    for (let i = 0; i < 20; i++) blob(g, rnd() * w, h - rnd() * 40, 20 + rnd() * 50, "rgba(70,96,58,A)", 0.4);
    // garis panel horizontal
    g.fillStyle = "rgba(40,44,52,0.35)"; g.fillRect(0, 6, w, 3);
  }, [11, 1]);
  // lantai pasir + lempeng batu retak
  const floorTex = canvasTex(2048, 2048, (g, w, h) => {
    g.fillStyle = "#6e604e"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) blob(g, rnd() * w, rnd() * h, 40 + rnd() * 160, rnd() < 0.5 ? "rgba(90,78,62,A)" : "rgba(122,108,88,A)", 0.35);
    noise(g, w, h, 140000, 0.10); noise(g, w, h, 140000, 0.14, false);
    // noda gelap / bekas basah
    for (let i = 0; i < 90; i++) blob(g, rnd() * w, rnd() * h, 10 + rnd() * 50, "rgba(36,30,24,A)", 0.55);
    // bekas seret
    g.strokeStyle = "rgba(40,34,28,0.35)";
    for (let i = 0; i < 30; i++) { g.lineWidth = 2 + rnd() * 4; g.beginPath(); const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 140, y + Math.sin(a) * 140); g.stroke(); }
    // kelompok lempeng batu
    const clusters = Array.from({ length: 17 }, () => { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.4; return [0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d]; });
    for (const [cx, cy] of clusters) {
      const n = 8 + Math.floor(rnd() * 12);
      for (let i = 0; i < n; i++) {
        const x = cx * w + (rnd() - 0.5) * 230, y = cy * h + (rnd() - 0.5) * 150;
        const sw = 38 + rnd() * 44, sh = 24 + rnd() * 24, rot = (rnd() - 0.5) * 0.3;
        g.save(); g.translate(x, y); g.rotate(rot);
        g.beginPath();
        const pts = [[-sw / 2, -sh / 2], [sw / 2, -sh / 2], [sw / 2, sh / 2], [-sw / 2, sh / 2]].map(([px, py]) => [px + (rnd() - 0.5) * 12, py + (rnd() - 0.5) * 10]);
        pts.forEach(([px, py], k) => k ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath();
        const k = (rnd() - 0.5) * 24;
        g.fillStyle = `rgb(${118 + k},${121 + k},${126 + k})`; g.fill();
        g.lineWidth = 3; g.strokeStyle = "rgba(48,44,40,0.85)"; g.stroke();
        g.clip(); noise(g, sw, sh, 300, 0.15, false);
        if (rnd() < 0.6) crack(g, (rnd() - 0.5) * sw, (rnd() - 0.5) * sh, sw * 0.8, 1.5);
        g.restore();
      }
    }
    // tepi dekat dinding lebih gelap
    const rg = g.createRadialGradient(w / 2, h / 2, w * 0.36, w / 2, h / 2, w * 0.5);
    rg.addColorStop(0, "rgba(30,26,22,0)"); rg.addColorStop(1, "rgba(30,26,22,0.55)");
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  });
  /* ---------- bahan ---------- */
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const M = {
    wall: lam({ map: wallTex, side: THREE.BackSide }),
    stone: lam({ map: stoneTex() }),
    stoneLight: lam({ map: stoneTex([150, 156, 164], 96, 40) }),
    stoneDark: lam({ map: stoneTex([96, 102, 112]) }),
    trim: lam({ color: 0x8c949f }),
    iron: lam({ color: 0x2a2c31 }),
    dark: new THREE.MeshBasicMaterial({ color: 0x0a0b0f }),
    darkSide: new THREE.MeshBasicMaterial({ color: 0x0a0b0f, side: THREE.BackSide }),
    wood: lam({ color: 0x4a3626 }),
    copper: lam({ color: 0x4f8a77 }),
    window: new THREE.MeshBasicMaterial({ color: 0x15171d }),
  };

  function add(geo, mat, pos, rotY = 0, cast = true, recv = true) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.copy(pos);
    m.rotation.y = rotY;
    m.castShadow = cast && !low; m.receiveShadow = recv;
    group.add(m);
    return m;
  }
  const flat = (geo) => { const g = geo.toNonIndexed(); g.computeVertexNormals(); return g; };

  /* ---------- lantai ---------- */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 0.05, 160), lam({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = "lantai";
  group.add(floor);

  /* ---------- dinding dalam ---------- */
  add(new THREE.CylinderGeometry(R, R, WALL_H, 192, 1, true), M.wall, new THREE.Vector3(0, WALL_H / 2, 0), 0, false, true);
  // alas dinding + bibir atas (profil lathe)
  const lathe = (pts, seg = 192) => flat(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg));
  // permukaan putar (lathe) arah sisinya campur: pakai bahan dua sisi supaya tidak ada bagian yang tembus pandang
  const trimL = lam({ color: 0x8c949f, side: THREE.DoubleSide });
  add(lathe([[R - 0.16, 0], [R - 0.16, 0.32], [R - 0.02, 0.32], [R - 0.02, 0.33]]), trimL, null, 0, false);
  add(lathe([[R + 0.02, WALL_H - 0.1], [R - 0.22, WALL_H - 0.1], [R - 0.22, WALL_H + 0.05], [R - 0.3, WALL_H + 0.05], [R - 0.3, WALL_H + 0.28], [R + 0.2, WALL_H + 0.28]]), trimL, null, 0, false);

  // tiang (pilaster) di dinding
  const GATE_SIDE = 1.33;
  const PIL = 32;
  for (let i = 0; i < PIL; i++) {
    const a = (i + 0.5) / PIL * Math.PI * 2 - Math.PI;
    if (Math.abs(a) < 0.2 || Math.abs(Math.abs(a) - GATE_SIDE) < 0.11) continue;
    const p = at(a, R - 0.12, WALL_H / 2);
    add(new THREE.BoxGeometry(0.46, WALL_H, 0.3), M.stoneLight, p, -a);
    add(new THREE.BoxGeometry(0.58, 0.3, 0.4), M.trim, at(a, R - 0.15, 0.15), -a);
  }

  /* ---------- tribun bertingkat ---------- */
  const STEPS = low ? 12 : 15, SD = 0.55, SH = 0.38;
  const S0 = R + 0.8, Y0 = WALL_H + 0.28;
  const prof = [[R + 0.2, Y0], [S0, Y0]];
  let r = S0, y = Y0;
  for (let i = 0; i < STEPS; i++) { prof.push([r, y + SH]); y += SH; prof.push([r + SD, y]); r += SD; }
  const TOP_R = r, TOP_Y = y;
  prof.push([TOP_R + 1.1, TOP_Y]);
  const stands = add(lathe(prof, 160), lam({ map: stoneTex([128, 134, 144], 160, 40), side: THREE.DoubleSide }), null, 0, false, true);
  stands.material.map.repeat.set(64, 4);
  // dinding pembatas tangga miring (radial)
  const slope = Math.atan2(TOP_Y - Y0, TOP_R - S0), slen = Math.hypot(TOP_Y - Y0, TOP_R - S0);
  const ribGeo = new THREE.BoxGeometry(0.36, 0.55, slen + 0.4);
  for (let i = 0; i < 18; i++) {
    const a = (i + 0.5) / 18 * Math.PI * 2 - Math.PI;
    if (Math.abs(a) < 0.2) continue;
    const m = add(ribGeo, M.stone, at(a, (S0 + TOP_R) / 2, (Y0 + TOP_Y) / 2 + 0.3), 0, false);
    m.rotation.set(-slope, Math.PI - a, 0, "YXZ");
    // blok penahan di kaki tangga
    add(new THREE.BoxGeometry(0.9, 0.9, 0.9), M.stone, at(a, S0 + 0.1, Y0 + 0.4), -a, false);
  }
  // tembok pagar atas + benteng bergerigi
  const PR = TOP_R + 1.1;
  add(lathe([[PR, TOP_Y], [PR, TOP_Y + 1.1], [PR + 0.55, TOP_Y + 1.1], [PR + 0.55, TOP_Y - 0.4]], 160), lam({ map: M.stone.map, side: THREE.DoubleSide }), null, 0, false);
  {
    const N = low ? 70 : 90;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 1.0, 0.7), M.stone, N);
    const o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * Math.PI * 2 - Math.PI;
      if (Math.abs(a) < 0.07) continue;
      o.position.copy(at(a, PR + 0.28, TOP_Y + 1.6)); o.rotation.set(0, -a, 0); o.updateMatrix();
      im.setMatrixAt(k++, o.matrix);
    }
    im.count = k; group.add(im);
  }

  /* ---------- bentuk lengkung runcing (gothic) ---------- */
  function archPath(w, spring, path = new THREE.Path(), x0 = 0) {
    path.moveTo(x0 - w / 2, 0);
    path.lineTo(x0 - w / 2, spring);
    path.absarc(x0 + w / 2, spring, w, Math.PI, Math.PI * 2 / 3, true);
    path.absarc(x0 - w / 2, spring, w, Math.PI / 3, 0, true);
    path.lineTo(x0 + w / 2, 0);
    path.closePath();
    return path;
  }
  const archHalf = (w, spring, yy) => yy <= spring ? w / 2 : Math.max(0, Math.sqrt(Math.max(0, w * w - (yy - spring) ** 2)) - w / 2);
  function frameWithArch(W2, H2, w, spring, depth) {
    const s = new THREE.Shape();
    s.moveTo(-W2 / 2, 0); s.lineTo(W2 / 2, 0); s.lineTo(W2 / 2, H2); s.lineTo(-W2 / 2, H2); s.closePath();
    s.holes.push(archPath(w, spring));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
    return g;
  }
  function portcullis(w, spring, bars, rows, spikes) {
    const parts = [];
    const top = spring + w * 0.866;
    for (let i = 0; i < bars; i++) {
      const x = -w / 2 + (i + 0.5) / bars * w;
      const hh = spring + Math.sqrt(Math.max(0, w * w - (Math.abs(x) + w / 2) ** 2)) - 0.02;
      const g = new THREE.BoxGeometry(0.045, hh, 0.045); g.translate(x, hh / 2, 0); parts.push(g);
      if (spikes) { const c = new THREE.ConeGeometry(0.035, 0.14, 4); c.rotateX(Math.PI); c.translate(x, 0.02, 0); parts.push(c); }
    }
    for (let j = 0; j < rows; j++) {
      const yy = 0.25 + j / (rows - 1) * (top - 0.45);
      const hw = archHalf(w, spring, yy);
      if (hw < 0.05) continue;
      const g = new THREE.BoxGeometry(hw * 2, 0.04, 0.05); g.translate(0, yy, 0.02); parts.push(g);
    }
    return mergeGeos(parts);
  }
  function mergeGeos(list) {
    // gabung geometri sederhana (posisi + normal + uv)
    const P = [], N = [], U = [], I = []; let off = 0;
    for (let g of list) {
      if (!g.index) g = g; // non-indexed ok
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + off);
      else for (let i = 0; i < p.count; i++) I.push(i + off);
      off += p.count;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    out.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    out.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    out.setIndex(I);
    return out;
  }

  /* ---------- panji kain: angin dari satu arah dunia ---------- */
  const WIND = [0.55, 0.835];  // arah angin (x, z) di ruang arena
  // panji di tiang: arah angin diubah ke ruang lokal tiang (diputar -a)
  const windLocal = (a) => [WIND[0] * Math.cos(a) + WIND[1] * Math.sin(a), -WIND[0] * Math.sin(a) + WIND[1] * Math.cos(a)];

  /* ---------- api (sprite + cahaya) ---------- */
  function fire(pos, size, lightPower) {
    const f = Lib.makeFire(group, pos, size, lightPower, 11);
    fires.push(f);
    return f;
  }

  /* ---------- gerbang utama + balkon ---------- */
  {
    const G = new THREE.Group(); G.position.set(0, 0, -R); group.add(G);
    const GW = 3.0, front = 0.55;      // muka depan menonjol 0.55 m ke dalam arena
    // badan bangunan (masuk ke tribun)
    const body = new THREE.Mesh(new THREE.BoxGeometry(GW, 7.4, 3.0), M.stoneLight); body.position.set(0, 3.7, front - 1.5 - 0.36); G.add(body);
    // muka bawah dengan lengkung gerbang
    const lowerFront = new THREE.Mesh(frameWithArch(GW, 3.7, 1.36, 1.55, 0.36), M.stoneLight); lowerFront.position.set(0, 0, front - 0.36); G.add(lowerFront);
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 2.85, 2.2), M.darkSide); tunnel.position.set(0, 1.42, front - 1.3); G.add(tunnel);
    const pc = new THREE.Mesh(portcullis(1.32, 1.55, 9, 7, false), M.iron); pc.position.set(0, 0, front - 0.2); G.add(pc);
    // bingkai lengkung + tiang setengah di kiri-kanan
    const archTrim = new THREE.Mesh(frameWithArch(1.62, 2.95, 1.36, 1.55, 0.08), M.trim); archTrim.position.set(0, 0, front); G.add(archTrim);
    for (const s of [-1, 1]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 12), M.trim); col.position.set(s * 1.28, 1.85, front + 0.02); G.add(col);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.42), M.trim); base.position.set(s * 1.28, 0.15, front); G.add(base);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, 0.4), M.trim); cap.position.set(s * 1.28, 3.6, front); G.add(cap);
    }
    // balkon
    const slab = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.4, 0.24, 1.25), M.trim); slab.position.set(0, 3.82, front + 0.32); G.add(slab);
    for (const s of [-1, 1]) {
      const cb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.45, 0.7), M.trim); cb.position.set(s * 1.3, 3.5, front + 0.3); G.add(cb);
    }
    const balGeo = flat(new THREE.LatheGeometry([[0.06, 0], [0.09, 0.08], [0.05, 0.25], [0.1, 0.45], [0.05, 0.62], [0.08, 0.7], [0.06, 0.72]].map(([a, b]) => new THREE.Vector2(a, b)), 8));
    for (let i = 0; i < 11; i++) {
      const b = new THREE.Mesh(balGeo, M.trim); b.position.set(-1.5 + i * 0.3, 3.94, front + 0.82); G.add(b);
    }
    for (const s of [-1, 1]) { const b = new THREE.Mesh(balGeo, M.trim); b.position.set(s * 1.65, 3.94, front + 0.4); G.add(b); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.35, 0.1, 0.18), M.trim); rail.position.set(0, 4.7, front + 0.82); G.add(rail);
    for (const s of [-1, 1]) { const rr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.9), M.trim); rr.position.set(s * 1.65, 4.7, front + 0.4); G.add(rr); }
    // lorong atas (3 lengkung)
    const upS = new THREE.Shape(); upS.moveTo(-GW / 2, 0); upS.lineTo(GW / 2, 0); upS.lineTo(GW / 2, 2.9); upS.lineTo(-GW / 2, 2.9); upS.closePath();
    for (const x of [-0.92, 0, 0.92]) {
      const hp = new THREE.Path(); hp.moveTo(x - 0.36, 0.15); hp.lineTo(x + 0.36, 0.15); hp.lineTo(x + 0.36, 1.75);
      hp.absarc(x, 1.75, 0.36, 0, Math.PI, false); hp.lineTo(x - 0.36, 0.15); upS.holes.push(hp);
    }
    const upper = new THREE.Mesh(new THREE.ExtrudeGeometry(upS, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }), M.stoneLight);
    upper.position.set(0, 3.94, front - 0.55); G.add(upper);
    const upDark = new THREE.Mesh(new THREE.BoxGeometry(GW - 0.2, 2.5, 1.2), M.darkSide); upDark.position.set(0, 5.3, front - 1.2); G.add(upDark);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.4), lam({ color: 0x3c3f47 })); door.position.set(0, 4.65, front - 1.7); G.add(door);
    // atap & hiasan ukir
    const friezeTex = canvasTex(512, 96, (g, w, h) => {
      g.fillStyle = "#9aa2ad"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(50,55,64,0.7)"; g.lineWidth = 3;
      for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, h / 2, 12, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x, 10); g.quadraticCurveTo(x + 16, h / 2, x + 32, 10); g.stroke(); }
      g.fillStyle = "#9aa2ad"; g.beginPath(); g.arc(w / 2, h / 2, 40, 0, Math.PI * 2); g.fill();
      g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, 34, 0, Math.PI * 2); g.stroke();
      g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = i % 2 ? 10 : 28; g.lineTo(w / 2 + Math.cos(a) * rr, h / 2 + Math.sin(a) * rr); } g.closePath(); g.stroke();
      noise(g, w, h, 3000, 0.12, false);
    });
    friezeTex.wrapS = friezeTex.wrapT = THREE.ClampToEdgeWrapping;
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.3, 0.62, 0.5), [M.trim, M.trim, M.trim, M.trim, lam({ map: friezeTex }), M.trim]);
    frieze.position.set(0, 7.16, front - 0.45); G.add(frieze);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.6, 0.22, 0.8), M.trim); cornice.position.set(0, 7.58, front - 0.55); G.add(cornice);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(GW + 0.2, 0.4, 3.2), M.stone); roof.position.set(0, 7.85, front - 1.9); G.add(roof);
    for (const s of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.2, 0.42), M.trim); pil.position.set(s * 1.42, 5.55, front - 0.4); G.add(pil);
    }
    // panji di balkon: menggantung di depan pagar balkon, kain menempel ke pagar & lantai balkon (tidak menembus)
    cloths.push(Lib.wallBanner(G, 0, 4.78, front + 0.935, 0.95, 1.85, { wallZ: 0, ny: 11 }));
    G.traverse(o => { if (o.isMesh) { o.castShadow = !low; o.receiveShadow = true; } });

    // anglo api kiri-kanan gerbang
    for (const s of [-1, 1]) {
      const x = s * 2.05, z = -R + front + 0.75;
      add(new THREE.BoxGeometry(0.62, 0.22, 0.62), M.trim, new THREE.Vector3(x, 0.11, z));
      add(new THREE.BoxGeometry(0.46, 1.25, 0.46), M.stoneLight, new THREE.Vector3(x, 0.84, z));
      add(new THREE.BoxGeometry(0.58, 0.14, 0.58), M.trim, new THREE.Vector3(x, 1.52, z));
      const bowl = flat(new THREE.LatheGeometry([[0.07, 0], [0.12, 0.05], [0.3, 0.18], [0.34, 0.26], [0.3, 0.26]].map(([a, b]) => new THREE.Vector2(a, b)), 16));
      add(bowl, M.iron, new THREE.Vector3(x, 1.59, z));
      const coal = add(new THREE.CircleGeometry(0.29, 16), new THREE.MeshBasicMaterial({ color: 0xff6a20 }), new THREE.Vector3(x, 1.83, z), 0, false, false);
      coal.rotation.x = -Math.PI / 2;
      fire(new THREE.Vector3(x, 1.8, z), 0.55, 9);
      circles.push({ x, z, r: 0.45, h: 2.2 });
    }
    // badan gerbang + tiang setengah (penghalang kotak)
    boxes.push({ x0: -1.75, x1: 1.75, z0: -R - 3, z1: -R + front + 0.25, h: 7.9, cam: true });
  }

  /* ---------- gerbang samping + obor ---------- */
  for (const sgn of [-1, 1]) {
    const a = sgn * GATE_SIDE;
    const G = new THREE.Group(); G.position.copy(at(a, R)); G.rotation.y = -a; group.add(G);
    const fr = new THREE.Mesh(frameWithArch(2.0, 3.05, 1.18, 1.35, 0.34), M.stoneLight); fr.position.z = -0.1; G.add(fr);
    const trimA = new THREE.Mesh(frameWithArch(1.42, 2.55, 1.18, 1.35, 0.06), M.trim); trimA.position.z = 0.24; G.add(trimA);
    const dk = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.4, 1.4), M.darkSide); dk.position.set(0, 1.2, -0.75); G.add(dk);
    const pc = new THREE.Mesh(portcullis(1.14, 1.35, 8, 7, true), M.iron); pc.position.set(0, 0.06, 0.05); G.add(pc);
    G.traverse(o => { if (o.isMesh) { o.castShadow = !low; o.receiveShadow = true; } });
    // obor di sisi yang menghadap gerbang utama
    const tx = -sgn * 1.45;
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.1), M.iron); br.position.set(tx, 1.75, 0.05); G.add(br);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.55, 8), M.wood); stick.position.set(tx, 1.98, 0.22); stick.rotation.x = 0.35; G.add(stick);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.12, 8), M.iron); cup.position.set(tx, 2.25, 0.31); G.add(cup);
    G.updateMatrixWorld(true);
    const fp = new THREE.Vector3(tx, 2.3, 0.33).applyMatrix4(G.matrixWorld);
    fire(fp, 0.32, 5);
  }

  /* ---------- tiang panji di tribun atas ---------- */
  const poles = [[-1.62, -0.25], [-1.05, 0], [-0.55, 0.04], [0.55, -0.04], [1.05, 0], [1.62, 0.25], [-2.3, 0], [2.3, 0], [3.14, 0.05]];
  for (const [a, lean] of poles) {
    const P = new THREE.Group(); P.position.copy(at(a, TOP_R + 0.4, TOP_Y)); P.rotation.y = -a; group.add(P);
    const Hh = 6.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, Hh, 8), M.wood); pole.position.y = Hh / 2;
    const tilt = new THREE.Group(); tilt.rotation.z = lean; tilt.rotation.x = -0.05; P.add(tilt); tilt.add(pole);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 4), M.iron); tip.position.y = Hh + 0.2; tilt.add(tip);
    const [wx, wz] = windLocal(a);
    cloths.push(Lib.wallBanner(tilt, 0.6, Hh - 0.35, 0, 1.1, 2.6, { free: true, dir: [wx, wz], wind: 1.15 }));
  }

  /* ---------- menara kembar + tembok di belakang gerbang ---------- */
  const towerZ = -(PR + 5.5);
  for (const s of [-1, 1]) {
    const x = s * 10, h = 18.5, tr = 3.0;
    const tm = lam({ map: stoneTex([140, 146, 154], 110, 46) }); tm.map.repeat.set(4, 6);
    add(new THREE.CylinderGeometry(tr, tr + 0.2, h, 28), tm, new THREE.Vector3(x, h / 2 - 1, towerZ), 0, true, true);
    add(new THREE.CylinderGeometry(tr + 0.35, tr, 0.6, 28), M.trim, new THREE.Vector3(x, h - 1, towerZ));
    add(new THREE.CylinderGeometry(tr + 0.35, tr + 0.35, 0.9, 28, 1, true), M.stoneLight, new THREE.Vector3(x, h, towerZ));
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      add(new THREE.BoxGeometry(0.85, 0.8, 0.45), M.stoneLight, new THREE.Vector3(x + Math.sin(a) * (tr + 0.25), h + 0.85, towerZ + Math.cos(a) * (tr + 0.25)), a);
    }
    for (const yy of [8, 12.5]) add(new THREE.PlaneGeometry(0.28, 0.9), M.window, new THREE.Vector3(x - s * 0.9, yy, towerZ + tr * 0.85), -s * 0.33, false, false);
  }
  {
    const cw = add(new THREE.BoxGeometry(17.5, 13.5, 1.6), lam({ map: stoneTex([132, 138, 147]) }), new THREE.Vector3(0, 6.75, towerZ + 0.6));
    cw.material.map.repeat.set(5, 5);
    for (let i = 0; i < 11; i++) add(new THREE.BoxGeometry(0.9, 0.8, 1.6), M.stoneLight, new THREE.Vector3(-7 + i * 1.4, 13.9, towerZ + 0.6));
  }

  /* ---------- pintu keluar ke Ruang Pelatihan (seberang gerbang utama) ---------- */
  let exit;
  {
    const a = Math.PI, G = new THREE.Group(); G.position.copy(at(a, R)); G.rotation.y = -a; group.add(G);
    const door = Lib.exitDoor(G, { w: 1.5, spring: 1.3, frameW: 2.3, frameH: 2.95, depth: 0.32, frameMat: M.stoneLight, signY: 2.8, signW: 1.45, viewZ: 0.08 });
    const ep = at(a, R - 0.32 - 1.35), ip = at(a, R + 0.8);
    exit = { x: ep.x, z: ep.z, r: 1.5, yaw: Math.atan2(Math.sin(a), -Math.cos(a)), inX: ip.x, inZ: ip.z, door };
  }

  Lib.mergeStatic(group);

  /* ---------- batas & data level ---------- */
  const boundary = [];
  const BR = R - 0.3;          // permukaan kaki tiang dinding
  for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; boundary.push([Math.sin(a) * BR, -Math.cos(a) * BR]); }

  return {
    key: "benteng", name: "Benteng Arena", group, cloths,
    boundary, boxes, circles, exit,
    spawn: { x: 0, z: 9, yaw: Math.PI, camYaw: 0 },
    dummies: [[0, -6], [-6.5, -2.5], [6.8, -1.5], [-11, 5], [10.5, 7.5]].map(([x, z]) => ({ x, z, type: "straw" })),
    update(t, dt) {
      for (const f of fires) Lib.updateFire(f, t);
      for (const c of cloths) c.step(dt, t);
      exit.door.update(t, exit.near);
    },
  };
}
