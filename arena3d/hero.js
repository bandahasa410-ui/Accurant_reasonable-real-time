// Murid Akademi: karakter 3D + rig lengkap + tongkat Aether-Lux-Terra + animasi (diam, jalan, tembak).
// Semua bentuk dibuat dari kode (tanpa file model). Pose ikat (bind pose): A-pose, menghadap +Z, tinggi ±1,66 m.
export function buildHero(THREE, opt = {}) {
  const toon = opt.toon !== false;
  const D = Math.PI / 180;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- bahan (material) ---------- */
  let grad = null;
  if (toon) {
    grad = new THREE.DataTexture(new Uint8Array([135, 135, 135, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
    grad.minFilter = grad.magFilter = THREE.NearestFilter;
    grad.needsUpdate = true;
    var gradSoft = new THREE.DataTexture(new Uint8Array([200, 200, 200, 255, 232, 232, 232, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
    gradSoft.minFilter = gradSoft.magFilter = THREE.NearestFilter;
    gradSoft.needsUpdate = true;
  }
  const mat = (hex, extra = {}) => toon
    ? new THREE.MeshToonMaterial({ color: hex, gradientMap: hex === C.skin ? gradSoft : grad, ...extra })
    : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, metalness: 0, ...extra });
  const C = {
    skin: 0xf7dccb, hair: 0x3d302b, robe: 0x272b40, lining: 0x6e2236, vest: 0x7d7f87,
    shirt: 0xf2f2f0, tie: 0x7a2233, pants: 0x1d2030, boot: 0x1e1e23, sole: 0x111114, lace: 0x5a5a64,
    btn: 0x3a3b42
  };

  /* ---------- tulang (rig) ---------- */
  const group = new THREE.Group();
  group.name = "MuridAkademi";
  const B = {}, bones = [];
  const W = {}; // posisi dunia saat bind
  function bone(name, parent, wx, wy, wz) {
    const b = new THREE.Bone();
    b.name = name;
    W[name] = V(wx, wy, wz);
    if (parent) { b.position.copy(W[name]).sub(W[parent]); B[parent].add(b); }
    else b.position.copy(W[name]);
    B[name] = b; bones.push(b);
    return b;
  }
  const ARM = 22 * D, UA = 0.26, FA = 0.23;
  bone("root", null, 0, 0, 0);
  bone("hips", "root", 0, 0.92, 0);
  bone("spine", "hips", 0, 1.02, 0);
  bone("chest", "spine", 0, 1.16, 0);
  bone("neck", "chest", 0, 1.36, 0);
  bone("head", "neck", 0, 1.43, 0);
  for (const s of [1, -1]) {
    const n = s > 0 ? "L" : "R";
    const sh = V(0.17 * s, 1.31, 0);
    const dir = V(Math.sin(ARM) * s, -Math.cos(ARM), 0);
    const el = sh.clone().addScaledVector(dir, UA);
    const wr = el.clone().addScaledVector(dir, FA);
    bone("shoulder_" + n, "chest", 0.05 * s, 1.30, 0);
    bone("upperArm_" + n, "shoulder_" + n, sh.x, sh.y, sh.z);
    bone("forearm_" + n, "upperArm_" + n, el.x, el.y, el.z);
    bone("hand_" + n, "forearm_" + n, wr.x, wr.y, wr.z);
    bone("thigh_" + n, "hips", 0.09 * s, 0.86, 0);
    bone("shin_" + n, "thigh_" + n, 0.09 * s, 0.48, 0);
    bone("foot_" + n, "shin_" + n, 0.09 * s, 0.08, 0);
    bone("toe_" + n, "foot_" + n, 0.09 * s, 0.02, 0.10);
  }
  group.add(B.root);
  group.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const idx = (name) => bones.indexOf(B[name]);

  /* ---------- alat bantu bentuk ---------- */
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion();
  function place(geo, pos, quat, scale) {
    tmpM.compose(pos || V(0, 0, 0), quat || new THREE.Quaternion(), scale || V(1, 1, 1));
    geo.applyMatrix4(tmpM);
    return geo;
  }
  const qFromTo = (a, b) => new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  const qE = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D, y * D, z * D, "XYZ"));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  // bobot kulit: fn(p) -> [[nama, bobot], ...]
  function skin(geo, fn) {
    geo = geo.index ? geo : geo;
    const pos = geo.attributes.position, n = pos.count;
    const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(pos, i);
      let w = fn(p).filter(e => e[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = w.reduce((s, e) => s + e[1], 0) || 1;
      w.forEach((e, k) => { si[i * 4 + k] = idx(e[0]); sw[i * 4 + k] = e[1] / sum; });
    }
    geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    return geo;
  }
  const rigid = (name) => () => [[name, 1]];
  const parts = [];
  let crysMat = null;
  function add(geo, material, fn, name) {
    skin(geo, fn);
    const m = new THREE.SkinnedMesh(geo, material);
    m.name = name || "bagian";
    m.castShadow = true;
    m.frustumCulled = false;
    m.bind(skeleton, new THREE.Matrix4());
    group.add(m);
    parts.push(m);
    return m;
  }
  function merge(list) { // gabung geometri sederhana (posisi + normal + uv)
    const g = new THREE.BufferGeometry();
    const P = [], N = [], U = [], I = [];
    let off = 0;
    for (let geo of list) {
      geo = geo.index ? geo : geo;
      const p = geo.attributes.position, nn = geo.attributes.normal, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i));
        N.push(nn.getX(i), nn.getY(i), nn.getZ(i));
        U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      }
      if (geo.index) for (let i = 0; i < geo.index.count; i++) I.push(geo.index.getX(i) + off);
      else for (let i = 0; i < p.count; i++) I.push(i + off);
      off += p.count;
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  }
  // bentuk "loft": cincin elips bertumpuk; rows = [{y, rx, rz, g}] (g = setengah celah depan, radian)
  function loft(rows, cols, opts = {}) {
    const P = [], U = [], I = [];
    const nr = rows.length;
    rows.forEach((r, j) => {
      const g = r.g || 0, a0 = g, a1 = Math.PI * 2 - g;
      for (let i = 0; i <= cols; i++) {
        const t = i / cols, a = a0 + (a1 - a0) * t;
        P.push(r.rx * Math.sin(a) + (r.x || 0), r.y, r.rz * Math.cos(a) + (r.z || 0));
        U.push(t, 1 - j / (nr - 1));
      }
    });
    for (let j = 0; j < nr - 1; j++) for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + cols + 1;
      // urutan sisi: normal menghadap ke luar
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }
  function lerpRows(keys, count) { // haluskan baris profil
    const out = [];
    for (let k = 0; k < count; k++) {
      const t = k / (count - 1) * (keys.length - 1), i = Math.min(Math.floor(t), keys.length - 2), f = t - i;
      const a = keys[i], b = keys[i + 1], s = f * f * (3 - 2 * f) * 0.5 + f * 0.5;
      const r = {};
      for (const key of Object.keys(a)) r[key] = a[key] + (b[key] - a[key]) * (key === "y" ? f : s);
      out.push(r);
    }
    return out;
  }

  /* ---------- tekstur gambar (kanvas) ---------- */
  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const faceTex = canvasTex(512, 288, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const eye = (cx, flip) => {
      const cy = 118;
      g.save(); g.translate(cx, cy); g.scale(1.35, 1.4); g.translate(-cx, -cy);
      // putih mata
      g.fillStyle = "#fbfbfb";
      g.beginPath(); g.ellipse(cx, cy + 6, 30, 26, 0, 0, Math.PI * 2); g.fill();
      // iris hijau
      const ir = g.createLinearGradient(0, cy - 26, 0, cy + 30);
      ir.addColorStop(0, "#1f3a2c"); ir.addColorStop(0.45, "#3f7a55"); ir.addColorStop(1, "#8cc79a");
      g.fillStyle = ir;
      g.beginPath(); g.ellipse(cx + 2 * flip, cy + 8, 19, 25, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#14231a";
      g.beginPath(); g.ellipse(cx + 2 * flip, cy + 9, 8, 12, 0, 0, Math.PI * 2); g.fill();
      // kilau
      g.fillStyle = "#ffffff";
      g.beginPath(); g.ellipse(cx - 7 * flip + 2, cy - 2, 6, 7, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(cx + 9 * flip, cy + 20, 3, 3, 0, 0, Math.PI * 2); g.fill();
      // garis bulu mata atas (tebal)
      g.strokeStyle = "#1e1512"; g.lineCap = "round";
      g.lineWidth = 9;
      g.beginPath(); g.moveTo(cx - 34 * flip, cy - 8); g.quadraticCurveTo(cx - 4 * flip, cy - 30, cx + 34 * flip, cy - 16); g.stroke();
      g.lineWidth = 4;
      g.beginPath(); g.moveTo(cx + 30 * flip, cy - 16); g.lineTo(cx + 40 * flip, cy - 8); g.stroke();
      // garis bawah tipis
      g.lineWidth = 2.5; g.strokeStyle = "#6b4a40";
      g.beginPath(); g.moveTo(cx - 22 * flip, cy + 34); g.quadraticCurveTo(cx, cy + 38, cx + 24 * flip, cy + 31); g.stroke();
      // alis
      g.lineWidth = 5; g.strokeStyle = "#3a2a24";
      g.beginPath(); g.moveTo(cx - 30 * flip, cy - 48); g.quadraticCurveTo(cx, cy - 56, cx + 32 * flip, cy - 52); g.stroke();
      g.restore();
    };
    eye(w / 2 - 88, 1);
    eye(w / 2 + 88, -1);
    // hidung & mulut kecil
    g.strokeStyle = "#c79a86"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2 + 2, 188); g.lineTo(w / 2 - 3, 196); g.stroke();
    g.strokeStyle = "#8a4a44"; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(w / 2 - 14, 232); g.quadraticCurveTo(w / 2, 236, w / 2 + 14, 231); g.stroke();
    // rona pipi
    for (const cx of [w / 2 - 92, w / 2 + 92]) {
      const r = g.createRadialGradient(cx, 190, 2, cx, 190, 34);
      r.addColorStop(0, "rgba(240,140,130,0.35)"); r.addColorStop(1, "rgba(240,140,130,0)");
      g.fillStyle = r; g.fillRect(cx - 40, 150, 80, 80);
    }
  });
  const crestTex = canvasTex(128, 160, (g) => {
    g.clearRect(0, 0, 128, 160);
    g.beginPath(); g.moveTo(14, 12); g.lineTo(114, 12); g.lineTo(114, 80); g.quadraticCurveTo(110, 124, 64, 142); g.quadraticCurveTo(18, 124, 14, 80); g.closePath();
    g.fillStyle = "#c9a24b"; g.fill();
    g.save(); g.clip();
    g.fillStyle = "#7a2233"; g.fillRect(18, 16, 44, 62); g.fillRect(66, 80, 46, 66);
    g.fillStyle = "#d9b56a"; g.fillRect(66, 16, 44, 62); g.fillRect(18, 80, 44, 66);
    g.fillStyle = "#7a2233"; g.font = "bold 34px serif"; g.textAlign = "center"; g.fillText("✦", 88, 60); g.fillText("✦", 40, 124);
    g.restore();
    g.lineWidth = 5; g.strokeStyle = "#5a3a1a"; g.stroke();
  });
  const runeTex = canvasTex(1024, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#2b2521"); gr.addColorStop(0.5, "#463c35"); gr.addColorStop(1, "#2b2521");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(15,10,8,0.5)"; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y); g.stroke(); }
  });
  const runeGlow = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * 0.62, h / 2); g.scale(1, -1); g.rotate(0);
    g.restore();
    g.font = "bold 46px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#6aa2ff";
    g.save(); g.translate(w * 0.64, h / 2); g.fillText("ΛΣTHΣR · LUX · TΣRRΛ", 0, 2); g.restore();
  });
  const wrapTex = canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = "#7a6150"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#4e3c30"; g.lineWidth = 3;
    for (let x = -h; x < w + h; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.6, h); g.stroke(); }
    g.fillStyle = "rgba(255,240,220,0.08)";
    for (let i = 0; i < 300; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  });

  /* ---------- KEPALA ---------- */
  const HC = V(0, 1.535, 0.006), HR = 0.118;
  function headShape(geo, r) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      x *= 0.94; z *= 0.98;
      if (y < 0) { const k = clamp(-y / r, 0, 1); x *= 1 - 0.38 * k * k; z = z * (1 - 0.12 * k) + (z > 0 ? 0.012 * k : 0); }
      p.setXYZ(i, x + HC.x, y + HC.y, z + HC.z);
    }
    geo.computeVertexNormals();
    return geo;
  }
  const headGeo = headShape(new THREE.SphereGeometry(HR, 32, 24), HR);
  add(merge([headGeo,
    place(new THREE.SphereGeometry(0.03, 10, 8), V(0.108, 1.525, -0.004), null, V(0.45, 0.95, 0.7)),
    place(new THREE.SphereGeometry(0.03, 10, 8), V(-0.108, 1.525, -0.004), null, V(0.45, 0.95, 0.7))
  ]), mat(C.skin), rigid("head"), "kepala");
  const faceGeo = headShape(new THREE.SphereGeometry(HR * 1.006, 40, 20, Math.PI / 2 - 0.95, 1.9, 1.02, 1.05), HR);
  const faceMat = mat(0xffffff, { map: faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  add(faceGeo, faceMat, rigid("head"), "wajah").castShadow = false;

  /* ---------- RAMBUT ---------- */
  const hairList = [];
  const HCC = V(0, 1.548, -0.006);
  hairList.push(place(new THREE.SphereGeometry(0.132, 28, 16, 0, Math.PI * 2, 0, 1.2), HCC, null, V(0.97, 1, 1.02)));
  hairList.push(place(new THREE.SphereGeometry(0.13, 28, 18, Math.PI / 2 + 0.85, Math.PI * 2 - 1.7, 0, 2.05), HCC, null, V(0.97, 1, 1.02)));
  function tuft(base, dir, len, rad, flat = 0.55) {
    const g = new THREE.ConeGeometry(rad, len, 7, 1);
    g.scale(1, 1, flat);
    const y = dir.clone().normalize();
    const out = base.clone().sub(HCC).normalize();
    const z = out.clone().addScaledVector(y, -out.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    hairList.push(place(g, base.clone().addScaledVector(y, len * 0.45).addScaledVector(out, -0.004), q));
  }
  // poni depan (menutup dahi sampai alis)
  [-0.08, -0.05, -0.02, 0.01, 0.04, 0.07, 0.095].forEach((x, i) => {
    const zf = Math.sqrt(Math.max(0, 0.0169 - x * x - 0.006)) * 0.95;
    const base = V(x, 1.63, zf);
    tuft(base, V(x * 0.8 + (i % 2 ? 0.05 : -0.04), -1, 0.22), (i === 2 ? 0.07 : 0.082) + (i % 3) * 0.01, 0.03);
  });
  // samping (menutup telinga sebagian)
  for (const s of [1, -1]) {
    tuft(V(0.118 * s, 1.6, 0.035), V(0.12 * s, -1, 0.1), 0.1, 0.03);
    tuft(V(0.124 * s, 1.59, -0.025), V(0.18 * s, -1, -0.05), 0.105, 0.033);
    tuft(V(0.108 * s, 1.6, -0.08), V(0.25 * s, -1, -0.3), 0.1, 0.036);
  }
  // belakang (tengkuk)
  [-0.07, -0.035, 0, 0.035, 0.07].forEach(x => tuft(V(x, 1.54, -0.118), V(x * 1.2, -1, -0.25), 0.09, 0.034));
  // atas acak-acakan (rebah, bukan berdiri)
  [[0.07, 0.05], [-0.075, 0.03], [0.035, -0.075], [-0.04, -0.07], [0.1, -0.02], [-0.1, -0.03], [0.0, 0.06], [0.06, -0.04], [-0.06, -0.01]].forEach(([x, z]) => {
    const base = V(x, 1.655 - (Math.abs(x) + Math.abs(z)) * 0.25, z - 0.006);
    tuft(base, V(x * 6, -0.25, z * 6), 0.07, 0.034, 0.5);
  });
  {
    const curve = new THREE.QuadraticBezierCurve3(V(0.0, 1.672, 0.01), V(0.01, 1.73, 0.03), V(0.045, 1.715, 0.07));
    hairList.push(new THREE.TubeGeometry(curve, 10, 0.009, 6, false));
  }
  add(merge(hairList), mat(C.hair), rigid("head"), "rambut");

  /* ---------- LEHER, BADAN, KEMEJA, DASI ---------- */
  add(place(new THREE.CylinderGeometry(0.042, 0.046, 0.12, 14, 2, true), V(0, 1.405, -0.005)), mat(C.skin),
    p => p.y > 1.43 ? [["head", 0.5], ["neck", 0.5]] : [["neck", 1]], "leher");
  const torsoRows = lerpRows([
    { y: 0.90, rx: 0.145, rz: 0.10, g: 0 }, { y: 1.00, rx: 0.138, rz: 0.095, g: 0 }, { y: 1.10, rx: 0.145, rz: 0.10, g: 0 },
    { y: 1.20, rx: 0.158, rz: 0.106, g: 0 }, { y: 1.28, rx: 0.163, rz: 0.10, g: 0 }, { y: 1.335, rx: 0.135, rz: 0.085, g: 0 },
    { y: 1.37, rx: 0.06, rz: 0.055, g: 0 }
  ], 16);
  const torsoW = p => {
    if (p.y > 1.2) return [["chest", 1]];
    if (p.y > 1.04) return [["chest", smooth(1.04, 1.2, p.y)], ["spine", 1 - smooth(1.04, 1.2, p.y)]];
    return [["spine", smooth(0.92, 1.04, p.y)], ["hips", 1 - smooth(0.92, 1.04, p.y)]];
  };
  add(loft(torsoRows, 28), mat(C.vest), torsoW, "rompi");
  const rzAt = (y) => { // kedalaman depan rompi pada ketinggian y
    for (let i = 0; i < torsoRows.length - 1; i++) {
      const a = torsoRows[i], b = torsoRows[i + 1];
      if (y >= a.y && y <= b.y) return a.rz + (b.rz - a.rz) * (y - a.y) / (b.y - a.y);
    }
    return 0.1;
  };
  { // kemeja (V di leher) + kerah
    const sh = new THREE.Shape();
    sh.moveTo(-0.055, 1.355); sh.lineTo(0.055, 1.355); sh.lineTo(0, 1.215); sh.closePath();
    const g = new THREE.ShapeGeometry(sh);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, rzAt(p.getY(i)) + 0.004);
    g.computeVertexNormals();
    const collar = [];
    for (const s of [1, -1]) {
      const c = new THREE.BufferGeometry();
      const pts = [0.012 * s, 1.36, 0.068, 0.05 * s, 1.39, 0.05, 0.052 * s, 1.335, 0.078, 0.012 * s, 1.36, 0.068, 0.052 * s, 1.335, 0.078, 0.05 * s, 1.39, 0.05];
      if (s < 0) { for (let k = 0; k < 2; k++) { /* balik urutan supaya menghadap depan */ } }
      c.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      c.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
      c.computeVertexNormals();
      collar.push(c);
    }
    collar.push(place(new THREE.CylinderGeometry(0.05, 0.054, 0.045, 16, 1, true), V(0, 1.372, -0.004)));
    add(merge([g, ...collar]), mat(C.shirt, { side: THREE.DoubleSide }), p => p.y > 1.37 ? [["neck", 1]] : [["chest", 1]], "kemeja");
    // dasi
    const tie = new THREE.Shape();
    tie.moveTo(-0.016, 1.338); tie.lineTo(0.016, 1.338); tie.lineTo(0.024, 1.24); tie.lineTo(0, 1.222); tie.lineTo(-0.024, 1.24); tie.closePath();
    const tg = new THREE.ShapeGeometry(tie);
    const tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) tp.setZ(i, rzAt(tp.getY(i)) + 0.008);
    tg.computeVertexNormals();
    const knot = place(new THREE.SphereGeometry(0.014, 10, 8), V(0, 1.348, rzAt(1.34) + 0.006), null, V(1.1, 0.9, 0.6));
    add(merge([tg, knot]), mat(C.tie, { side: THREE.DoubleSide }), rigid("chest"), "dasi");
    // kancing rompi
    const btns = [1.17, 1.11, 1.05, 0.99].map(y => place(new THREE.SphereGeometry(0.008, 8, 6), V(0, y, rzAt(y) + 0.002)));
    add(merge(btns), mat(C.btn), p => torsoW(p), "kancing");
  }

  /* ---------- CELANA (panggul + kaki) ---------- */
  const legW = (n) => (p) => {
    if (p.y > 0.86) return [["hips", 1]];
    const k = smooth(0.44, 0.52, p.y);
    return [["thigh_" + n, k * (1 - smooth(0.8, 0.88, p.y) * 0.5)], ["hips", k * smooth(0.8, 0.88, p.y) * 0.5], ["shin_" + n, 1 - k]];
  };
  add(loft(lerpRows([{ y: 0.78, rx: 0.15, rz: 0.1 }, { y: 0.86, rx: 0.152, rz: 0.104 }, { y: 0.95, rx: 0.146, rz: 0.1 }], 5), 24),
    mat(C.pants), p => {
      if (p.y > 0.84) return [["hips", 1]];
      const s = 0.5 + 0.5 * clamp(p.x / 0.08, -1, 1);
      return [["hips", 0.5], ["thigh_L", 0.5 * s], ["thigh_R", 0.5 * (1 - s)]];
    }, "panggul");
  for (const s of [1, -1]) {
    const n = s > 0 ? "L" : "R";
    const g = new THREE.CylinderGeometry(0.066, 0.05, 0.78, 14, 16, true);
    place(g, V(0.09 * s, 0.86 - 0.39 + 0.02, 0));
    add(g, mat(C.pants), legW(n), "celana_" + n);
  }

  /* ---------- SEPATU BOT ---------- */
  for (const s of [1, -1]) {
    const n = s > 0 ? "L" : "R", x = 0.09 * s;
    const list = [
      place(new THREE.CylinderGeometry(0.06, 0.058, 0.2, 14, 4, false), V(x, 0.165, -0.005)),
      place(new THREE.SphereGeometry(0.06, 16, 12), V(x, 0.05, 0.05), null, V(1.05, 0.82, 2.0)),
      place(new THREE.SphereGeometry(0.058, 14, 10), V(x, 0.06, -0.02), null, V(1.05, 0.95, 1.1))
    ];
    add(merge(list), mat(C.boot), p => {
      if (p.y > 0.12) return [["shin_" + n, 1]];
      if (p.z > 0.07) return [["toe_" + n, smooth(0.07, 0.11, p.z)], ["foot_" + n, 1 - smooth(0.07, 0.11, p.z)]];
      return [["foot_" + n, 1]];
    }, "bot_" + n);
    add(place(new THREE.BoxGeometry(0.13, 0.022, 0.28), V(x, 0.011, 0.04)), mat(C.sole), p => p.z > 0.09 ? [["toe_" + n, 1]] : [["foot_" + n, 1]], "sol_" + n);
    // tali sepatu (silang)
    const laces = [];
    for (let k = 0; k < 5; k++) {
      const y = 0.1 + k * 0.035, z = 0.058 + (k < 1 ? 0.01 : 0);
      for (const r of [1, -1]) laces.push(place(new THREE.BoxGeometry(0.05, 0.005, 0.005), V(x, y, z), qE(0, 0, 32 * r)));
    }
    add(merge(laces), mat(C.lace), p => p.y > 0.12 ? [["shin_" + n, 1]] : [["foot_" + n, 1]], "tali_" + n);
  }

  /* ---------- JUBAH ---------- */
  const robeRows = lerpRows([
    { y: 1.385, rx: 0.075, rz: 0.07, g: 0.95, z: -0.01 },
    { y: 1.345, rx: 0.175, rz: 0.12, g: 0.72, z: -0.005 },
    { y: 1.29, rx: 0.205, rz: 0.13, g: 0.76, z: 0 },
    { y: 1.15, rx: 0.192, rz: 0.13, g: 0.76, z: 0 },
    { y: 1.0, rx: 0.188, rz: 0.13, g: 0.64, z: 0 },
    { y: 0.84, rx: 0.205, rz: 0.145, g: 0.5, z: 0 },
    { y: 0.58, rx: 0.235, rz: 0.165, g: 0.42, z: -0.005 },
    { y: 0.30, rx: 0.27, rz: 0.19, g: 0.4, z: -0.01 }
  ], 30);
  const robeW = (p) => {
    const out = [];
    let top = 1;
    if (p.y > 1.18) {
      const sh = smooth(0.12, 0.2, Math.abs(p.x)) * smooth(1.18, 1.3, p.y) * 0.35;
      if (sh > 0) out.push([p.x > 0 ? "upperArm_L" : "upperArm_R", sh]);
      out.push(["chest", 1 - sh]);
      return out;
    }
    if (p.y > 1.0) return [["chest", smooth(1.0, 1.18, p.y)], ["spine", 1 - smooth(1.0, 1.18, p.y)]];
    if (p.y > 0.88) return [["spine", smooth(0.88, 1.0, p.y)], ["hips", 1 - smooth(0.88, 1.0, p.y)]];
    const leg = clamp((0.88 - p.y) / 0.55, 0, 0.62);
    const s = 0.5 + 0.5 * clamp(p.x / 0.16, -1, 1);
    const knee = clamp((0.5 - p.y) / 0.25, 0, 0.35) * leg;
    return [["hips", 1 - leg], ["thigh_L", (leg - knee) * s], ["thigh_R", (leg - knee) * (1 - s)], ["shin_L", knee * s], ["shin_R", knee * (1 - s)]];
  };
  const robeGeo = loft(robeRows, 44);
  add(robeGeo, mat(C.robe), robeW, "jubah");
  add(robeGeo.clone(), mat(C.lining, { side: THREE.BackSide }), robeW, "jubah_dalam");
  { // pinggiran merah tua di tepi depan
    const trim = [];
    for (const side of [0, 1]) {
      const rows = robeRows.map(r => {
        const g0 = side === 0 ? r.g : Math.PI * 2 - r.g - 0.09;
        return { ...r, rx: r.rx * 1.012, rz: r.rz * 1.012, a0: g0 };
      });
      const P = [], U = [], I = [];
      rows.forEach((r, j) => { for (let i = 0; i <= 2; i++) { const a = r.a0 + 0.09 * i / 2; P.push(r.rx * Math.sin(a) + (r.x || 0), r.y, r.rz * Math.cos(a) + (r.z || 0)); U.push(i / 2, j / rows.length); } });
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i, b = a + 3; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(I); g.computeVertexNormals();
      trim.push(g);
    }
    add(merge(trim), mat(C.lining, { side: THREE.DoubleSide }), robeW, "jubah_tepi");
  }
  { // tudung di punggung + kerah merah tua
    const hood = place(new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI, 0, Math.PI * 0.55), V(0, 1.215, -0.095), qE(12, 180, 0), V(1.0, 0.95, 0.42));
    add(hood, mat(C.robe, { side: THREE.DoubleSide }), rigid("chest"), "tudung");
    const collar = place(new THREE.TorusGeometry(0.09, 0.022, 8, 20, Math.PI * 1.15), V(0, 1.37, -0.012), qE(90, 0, 0).multiply(qE(0, 0, 167)), V(1.05, 1, 1));
    add(collar, mat(C.lining), rigid("chest"), "kerah_jubah");
    // lambang sekolah di dada kiri
    const ph = 0.98, ry = 1.205, rx = 0.193, rz = 0.13;
    const pos = V(rx * Math.sin(ph) * 1.02, ry, rz * Math.cos(ph) * 1.02);
    const nrm = V(Math.sin(ph) / rx, 0, Math.cos(ph) / rz).normalize();
    const badge = place(new THREE.PlaneGeometry(0.045, 0.056), pos, qFromTo(V(0, 0, 1), nrm));
    add(badge, mat(0xffffff, { map: crestTex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }), rigid("chest"), "lambang").castShadow = false;
  }

  /* ---------- LENGAN BAJU (lonceng) + TANGAN ---------- */
  for (const s of [1, -1]) {
    const n = s > 0 ? "L" : "R";
    const S = W["upperArm_" + n], E = W["forearm_" + n], Wr = W["hand_" + n];
    const dir = Wr.clone().sub(S).normalize();
    const len = UA + FA + 0.03;
    const axisUp = dir.clone().negate();
    const mid = S.clone().addScaledVector(dir, len / 2 - 0.02);
    const armW = (p) => {
      const t = p.clone().sub(S).dot(dir) / (UA + FA);
      const k = smooth(0.4, 0.6, t);
      const sh = 1 - smooth(-0.05, 0.12, t);
      return [["upperArm_" + n, (1 - k) * (1 - sh * 0.4)], ["chest", (1 - k) * sh * 0.4], ["forearm_" + n, k]];
    };
    const sl = place(new THREE.CylinderGeometry(0.068, 0.13, len, 18, 10, true), mid, qFromTo(V(0, 1, 0), axisUp));
    add(sl, mat(C.robe), armW, "lengan_" + n);
    add(sl.clone(), mat(C.lining, { side: THREE.BackSide }), armW, "lengan_dalam_" + n);
    // manset kemeja
    add(place(new THREE.CylinderGeometry(0.036, 0.04, 0.05, 12, 1, true), Wr.clone().addScaledVector(dir, -0.015), qFromTo(V(0, 1, 0), axisUp)),
      mat(C.shirt, { side: THREE.DoubleSide }), rigid("forearm_" + n), "manset_" + n);
    // tangan: kanan menggenggam (kepalan), kiri terbuka
    const q = qFromTo(V(0, -1, 0), dir);
    const hand = [];
    if (n === "R") {
      hand.push(place(new THREE.SphereGeometry(0.036, 14, 10), Wr.clone().addScaledVector(dir, 0.045), q, V(1.0, 1.2, 1.05)));
      hand.push(place(new THREE.SphereGeometry(0.016, 8, 6), Wr.clone().addScaledVector(dir, 0.04).add(V(0.01 * s, 0, 0.03)), q, V(1, 1.6, 1)));
    } else {
      hand.push(place(new THREE.SphereGeometry(0.034, 14, 10), Wr.clone().addScaledVector(dir, 0.04), q, V(0.75, 1.25, 1.05)));
      hand.push(place(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), Wr.clone().addScaledVector(dir, 0.095), q, V(0.75, 1, 1.15)));
      hand.push(place(new THREE.CapsuleGeometry(0.011, 0.035, 4, 6), Wr.clone().addScaledVector(dir, 0.05).add(V(0, 0, 0.03)), q.clone().multiply(qE(25, 0, 0))));
    }
    add(merge(hand), mat(C.skin), rigid("hand_" + n), "tangan_" + n);
  }

  /* ---------- TONGKAT Aether · Lux · Terra ---------- */
  const staff = new THREE.Group();
  staff.name = "Tongkat_AetherLuxTerra";
  const L = 0.86;
  {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, y = 0.02 + t * 0.72;
      const w = t > 0.3 ? Math.sin((t - 0.3) * Math.PI * 3.2) * 0.012 : 0;
      pts.push(V(w, y, w * 0.4));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const shaft = new THREE.TubeGeometry(curve, 80, 0.0125, 10, false);
    runeGlow.flipY = true;
    const shaftMat = mat(0xffffff, { map: runeTex, emissive: 0x4f86ff, emissiveMap: runeGlow, emissiveIntensity: 1.4 });
    staff.add(new THREE.Mesh(shaft, shaftMat));
    // ujung bawah bercabang patah
    const wood = mat(0x2f2925);
    for (const s of [1, -1]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.06, 6), wood);
      f.position.set(0.006 * s, 0.0, 0);
      f.rotation.set(0, 0, Math.PI + s * 0.18);
      staff.add(f);
    }
    // bebat kain
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.22, 12, 1, false), mat(0xffffff, { map: wrapTex }));
    wrap.position.y = 0.15;
    staff.add(wrap);
    const frayMat = mat(0x6d5545, { side: THREE.DoubleSide });
    for (const y of [0.04, 0.26]) for (let k = 0; k < 7; k++) {
      const fr = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.022, 3), frayMat);
      const a = k / 7 * Math.PI * 2;
      fr.position.set(Math.cos(a) * 0.018, y, Math.sin(a) * 0.018);
      fr.rotation.set(Math.sin(a) * 0.9 * (y > 0.1 ? 1 : -1), 0, -Math.cos(a) * 0.9 * (y > 0.1 ? 1 : -1));
      staff.add(fr);
    }
    // kawat perak melilit
    const silver = mat(0xbfc4cc, toon ? {} : { metalness: 0.8, roughness: 0.35 });
    for (const off of [0, Math.PI]) {
      const hp = [];
      for (let i = 0; i <= 40; i++) { const t = i / 40, a = off + t * Math.PI * 4.2; hp.push(V(Math.cos(a) * (0.022 + Math.sin(t * Math.PI) * 0.008), 0.66 + t * 0.15, Math.sin(a) * (0.022 + Math.sin(t * Math.PI) * 0.008))); }
      staff.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp), 60, 0.0026, 6, false), silver));
    }
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0025, 6, 16, Math.PI * 1.6), silver);
    curl.position.set(0.03, 0.72, 0); curl.rotation.y = Math.PI / 2;
    staff.add(curl);
    // kristal biru
    const crys = crysMat = mat(0x5f93e6, { emissive: 0x2d63ff, emissiveIntensity: 0.55 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.08, 6), crys);
    body.position.y = 0.775; staff.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 6), crys);
    tip.position.y = 0.835; staff.add(tip);
  }
  staff.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const staffTip = new THREE.Object3D();
  staffTip.name = "UjungTongkat";
  staffTip.position.y = L - 0.005;
  staff.add(staffTip);
  // pegang di tangan kanan: tongkat condong ke depan-bawah
  const dirR = W.hand_R.clone().sub(W.forearm_R).normalize();
  const STAFF_DIR = V(0.05, -0.97, 0.2).normalize();
  const STAFF_SCALE = 0.55;   // tongkat diperkecil (panjang ±0,47 m)
  staff.scale.setScalar(STAFF_SCALE);
  staff.quaternion.copy(qFromTo(V(0, 1, 0), STAFF_DIR));
  staff.position.copy(dirR.clone().multiplyScalar(0.045)).addScaledVector(STAFF_DIR, -0.15 * STAFF_SCALE);
  B.hand_R.add(staff);

  /* ---------- ANIMASI ---------- */
  // Pose kunci dihaluskan dengan kurva Hermite (Catmull-Rom) lalu dicuplik 60 fps:
  // gerakan mengalir tanpa berhenti kaku di tiap kunci.
  const FPS = 60;
  const toQ = (k) => k instanceof THREE.Quaternion ? k.clone() : qE(k[0], k[1], k[2]);
  function hermite(times, vals, t, loop, dur) {
    const n = times.length;
    let j = 0;
    while (j < n - 2 && t > times[j + 1]) j++;
    const t0 = times[j], t1 = times[j + 1], h = Math.max(1e-6, t1 - t0);
    const u = Math.min(1, Math.max(0, (t - t0) / h));
    const tan = (i) => {
      let pi, ni, pt, nt;
      if (i > 0 && i < n - 1) { pi = i - 1; ni = i + 1; pt = times[pi]; nt = times[ni]; }
      else if (loop) return vals[i].map((_, c) => (vals[1][c] - vals[n - 2][c]) / Math.max(1e-6, times[1] + dur - times[n - 2]));
      else return vals[i].map(() => 0);
      return vals[i].map((_, c) => (vals[ni][c] - vals[pi][c]) / Math.max(1e-6, nt - pt));
    };
    const m0 = tan(j), m1 = tan(j + 1);
    const u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    return vals[j].map((p0, c) => h00 * p0 + h10 * h * m0[c] + h01 * vals[j + 1][c] + h11 * h * m1[c]);
  }
  function smoothClip(name, dur, keys, posKeys, loop) {
    const tracks = [];
    const n = Math.max(2, Math.round(dur * FPS));
    const sampleT = Array.from({ length: n + 1 }, (_, i) => i / n * dur);
    for (const [bn, ks] of Object.entries(keys)) {
      const times = ks.map(k => k[0]);
      const qs = ks.map(k => toQ(k.length === 2 ? k[1] : k.slice(1)));
      for (let i = 1; i < qs.length; i++) if (qs[i].dot(qs[i - 1]) < 0) qs[i].set(-qs[i].x, -qs[i].y, -qs[i].z, -qs[i].w);
      const vals = qs.map(q => [q.x, q.y, q.z, q.w]);
      const out = [];
      for (const t of sampleT) {
        const v = hermite(times, vals, t, loop, dur);
        const q = new THREE.Quaternion(v[0], v[1], v[2], v[3]).normalize();
        out.push(q.x, q.y, q.z, q.w);
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(bn + ".quaternion", sampleT, out));
    }
    for (const [bn, ks] of Object.entries(posKeys || {})) {
      const base = B[bn].position, times = ks.map(k => k[0]), vals = ks.map(k => k.slice(1));
      const out = [];
      for (const t of sampleT) { const v = hermite(times, vals, t, loop, dur); out.push(base.x + v[0], base.y + v[1], base.z + v[2]); }
      tracks.push(new THREE.VectorKeyframeTrack(bn + ".position", sampleT, out));
    }
    return new THREE.AnimationClip(name, dur, tracks);
  }

  const ARMIN = 13; // lengan didekatkan ke badan
  // --- Diam (napas pelan) ---
  const idle = smoothClip("Diam", 2.4, {
    chest: [[0, -1, 0, 0], [1.2, 1.2, 0, 0], [2.4, -1, 0, 0]],
    head: [[0, 2, 0, 0], [1.2, 0, 2, 0], [2.4, 2, 0, 0]],
    upperArm_L: [[0, 0, 0, -ARMIN], [1.2, -2, 0, -ARMIN + 1.5], [2.4, 0, 0, -ARMIN]],
    upperArm_R: [[0, -8, 0, ARMIN], [1.2, -10, 0, ARMIN - 1.5], [2.4, -8, 0, ARMIN]],
    forearm_L: [[0, -10, 0, 0], [1.2, -12, 0, 0], [2.4, -10, 0, 0]],
    forearm_R: [[0, -28, 0, 0], [1.2, -30, 0, 0], [2.4, -28, 0, 0]]
  }, { hips: [[0, 0, 0, 0], [1.2, 0, -0.006, 0], [2.4, 0, 0, 0]] }, true);

  // --- Lari santai / jogging (1 siklus = 2 langkah = 0,66 dtk) ---
  const RUN = 0.66;
  const T = [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(x => x * RUN);
  const thighL = [-26, -10, 6, 18, 22, 2, -26, -36, -26];
  const shinL = [10, 16, 14, 26, 44, 78, 70, 30, 10];
  const footL = [-4, 4, 8, -8, -28, -30, -6, 8, -4];
  const half = (a) => a.slice(4, 8).concat(a.slice(0, 5));
  const thighR = half(thighL), shinR = half(shinL), footR = half(footL);
  const ph = (i) => i / 8 * Math.PI * 2;
  const kk = (fn) => T.map((t, i) => [t, ...fn(i)]);
  const run = smoothClip("Lari", RUN, {
    thigh_L: kk(i => [thighL[i], 0, -2]), thigh_R: kk(i => [thighR[i], 0, 2]),
    shin_L: kk(i => [shinL[i], 0, 0]), shin_R: kk(i => [shinR[i], 0, 0]),
    foot_L: kk(i => [footL[i], 0, 0]), foot_R: kk(i => [footR[i], 0, 0]),
    hips: kk(i => [4, Math.sin(ph(i)) * 8, Math.cos(ph(i)) * 2.5]),
    spine: kk(i => [8, -Math.sin(ph(i)) * 7, 0]),
    chest: kk(i => [3, -Math.sin(ph(i)) * 5, 0]),
    neck: kk(() => [-6, 0, 0]),
    head: kk(i => [-8, Math.sin(ph(i)) * 4, 0]),
    // tangan kiri: siku menekuk, ayun berlawanan dengan kaki kiri
    upperArm_L: kk(i => [thighR[i] * 0.75 - 4, 0, -ARMIN - 6]),
    forearm_L: kk(i => [-78 + Math.min(0, thighR[i]) * 0.5, 0, 0]),
    hand_L: kk(() => [0, 0, -10]),
    // tangan kanan memegang tongkat: ayun lebih kecil, tongkat menunjuk ke bawah-belakang
    upperArm_R: kk(i => [thighL[i] * 0.55 - 6, 0, ARMIN + 4]),
    forearm_R: kk(i => [-62 + Math.min(0, thighL[i]) * 0.3, 0, 0]),
    hand_R: kk(() => [58, 0, 0])
  }, { hips: kk(i => [0, -0.035 - 0.028 * (0.5 + 0.5 * Math.cos(ph(i) * 2 - 0.9)) + 0.02, 0]) }, true);

  // --- 3 serangan dasar (combo) ---
  // Setiap frame kunci = pose siap + perubahan. Tangan kanan bisa "mengarah" (aim) supaya ujung tongkat menunjuk arah tertentu.
  const READY = {
    upperArm_L: [0, 0, -ARMIN], forearm_L: [-10, 0, 0], upperArm_R: [-8, 0, ARMIN], forearm_R: [-28, 0, 0],
    hips: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], hand_R: [0, 0, 0], hand_L: [0, 0, 0],
    thigh_L: [0, 0, 0], thigh_R: [0, 0, 0], shin_L: [0, 0, 0], shin_R: [0, 0, 0], foot_L: [0, 0, 0], foot_R: [0, 0, 0]
  };
  const chainR = ["hips", "spine", "chest", "shoulder_R", "upperArm_R", "forearm_R"];
  function resolve(pose) {
    const p = { ...READY, ...pose };
    if (p.hand_R && p.hand_R.aim) {
      const par = new THREE.Quaternion();
      for (const bn of chainR) par.multiply(p[bn] ? toQ(p[bn]) : new THREE.Quaternion());
      p.hand_R = qFromTo(STAFF_DIR, p.hand_R.aim.clone().normalize().applyQuaternion(par.invert()));
    }
    return p;
  }
  function attackClip(name, dur, frames) {
    const fr = frames.map(([t, pose, pos]) => [t, resolve(pose), pos || [0, 0, 0]]);
    const keys = {};
    for (const bn of Object.keys(READY)) keys[bn] = fr.map(([t, p]) => [t, toQ(p[bn])]);
    return smoothClip(name, dur, keys, { hips: fr.map(([t, , pos]) => [t, ...pos]) }, false);
  }
  const FWD = V(0, 0.04, 1);
  // 1) sentakan cepat satu tangan dari kanan
  const atk1 = attackClip("Serangan1", 0.6, [
    [0, {}],
    [0.1, { hips: [0, -8, 0], spine: [0, -6, 0], chest: [2, -14, 0], head: [0, 22, 0],
      upperArm_R: [-35, 0, -52], forearm_R: [-80, 0, 0], hand_R: { aim: V(-0.35, 0.75, -0.55) },
      upperArm_L: [12, 0, -24], forearm_L: [-30, 0, 0], thigh_L: [-5, 0, 0], thigh_R: [6, 0, 0] }, [0, -0.01, -0.01]],
    [0.2, { hips: [0, 7, 0], spine: [4, 6, 0], chest: [4, 9, 0], head: [-4, -18, 0],
      upperArm_R: [-86, 0, 8], forearm_R: [-6, 0, 0], hand_R: { aim: FWD },
      upperArm_L: [24, 0, -30], forearm_L: [-42, 0, 0],
      thigh_L: [-16, 0, -2], shin_L: [10, 0, 0], thigh_R: [10, 0, 2], shin_R: [6, 0, 0], foot_R: [-12, 0, 0] }, [0, -0.025, 0.04]],
    [0.3, { hips: [0, 10, 0], spine: [5, 8, 0], chest: [5, 13, 0], head: [-3, -24, 0],
      upperArm_R: [-74, 0, 24], forearm_R: [-14, 0, 0], hand_R: { aim: V(0.3, -0.12, 1) },
      upperArm_L: [26, 0, -30], forearm_L: [-45, 0, 0],
      thigh_L: [-16, 0, -2], shin_L: [12, 0, 0], thigh_R: [10, 0, 2], shin_R: [8, 0, 0], foot_R: [-12, 0, 0] }, [0, -0.028, 0.045]],
    [0.6, {}]
  ]);
  // 2) sapuan balik dari kiri ke kanan
  const atk2 = attackClip("Serangan2", 0.62, [
    [0, {}],
    [0.12, { hips: [0, 10, 0], spine: [2, 8, 0], chest: [2, 16, 0], head: [0, -28, 0],
      upperArm_R: [-64, 0, 66], forearm_R: [-58, 0, 0], hand_R: { aim: V(0.85, 0.35, 0.3) },
      upperArm_L: [16, 0, -30], forearm_L: [-60, 0, 0], thigh_L: [-8, 0, 0], thigh_R: [8, 0, 0], foot_R: [-6, 0, 0] }, [0, -0.015, 0]],
    [0.24, { hips: [0, 0, 0], spine: [3, 0, 0], chest: [3, 0, 0], head: [-2, 0, 0],
      upperArm_R: [-86, 0, 6], forearm_R: [-8, 0, 0], hand_R: { aim: FWD },
      upperArm_L: [10, 0, -36], forearm_L: [-50, 0, 0], thigh_L: [-12, 0, 0], shin_L: [8, 0, 0], thigh_R: [10, 0, 0], shin_R: [6, 0, 0], foot_R: [-10, 0, 0] }, [0, -0.025, 0.02]],
    [0.36, { hips: [0, -11, 0], spine: [3, -8, 0], chest: [2, -14, 0], head: [-2, 26, 0],
      upperArm_R: [-58, 0, -46], forearm_R: [-10, 0, 0], hand_R: { aim: V(-0.9, -0.08, 0.45) },
      upperArm_L: [6, 0, -40], forearm_L: [-44, 0, 0], thigh_L: [-12, 0, 0], shin_L: [8, 0, 0], thigh_R: [10, 0, 0], shin_R: [6, 0, 0], foot_R: [-10, 0, 0] }, [0, -0.028, 0.02]],
    [0.62, {}]
  ]);
  // 3) hantaman dua tangan dari atas kepala + langkah maju (penutup combo)
  const atk3 = attackClip("Serangan3", 0.88, [
    [0, {}],
    [0.2, { hips: [-4, 0, 0], spine: [-10, 0, 0], chest: [-8, 0, 0], neck: [-4, 0, 0], head: [-6, 0, 0],
      upperArm_R: [-160, 0, 20], forearm_R: [-38, 0, 0], hand_R: { aim: V(0, 0.55, -0.85) },
      upperArm_L: [-152, 0, -24], forearm_L: [-52, 0, 0], thigh_L: [-6, 0, 0], thigh_R: [4, 0, 0] }, [0, 0.02, -0.03]],
    [0.33, { hips: [6, 0, 0], spine: [10, 0, 0], chest: [8, 0, 0], neck: [-6, 0, 0], head: [-14, 0, 0],
      upperArm_R: [-88, 0, 16], forearm_R: [-8, 0, 0], hand_R: { aim: V(0, -0.04, 1) },
      upperArm_L: [-82, 0, -24], forearm_L: [-30, 0, 0],
      thigh_L: [-42, 0, 0], shin_L: [38, 0, 0], foot_L: [6, 0, 0], thigh_R: [22, 0, 0], shin_R: [30, 0, 0], foot_R: [-24, 0, 0] }, [0, -0.1, 0.13]],
    [0.5, { hips: [7, 0, 0], spine: [11, 0, 0], chest: [9, 0, 0], neck: [-6, 0, 0], head: [-15, 0, 0],
      upperArm_R: [-82, 0, 18], forearm_R: [-12, 0, 0], hand_R: { aim: V(0, -0.1, 1) },
      upperArm_L: [-76, 0, -24], forearm_L: [-34, 0, 0],
      thigh_L: [-42, 0, 0], shin_L: [40, 0, 0], foot_L: [6, 0, 0], thigh_R: [22, 0, 0], shin_R: [32, 0, 0], foot_R: [-24, 0, 0] }, [0, -0.105, 0.13]],
    [0.88, {}]
  ]);
  // --- 2 gerakan skill ---
  // 4) angkat tongkat ke atas kepala dengan dua tangan (skill langit, heal, shield, pamungkas)
  const UP = { hips: [-3, 0, 0], spine: [-9, 0, 0], chest: [-7, 0, 0], neck: [-6, 0, 0], head: [-16, 0, 0],
    upperArm_R: [-166, 0, 12], forearm_R: [-16, 0, 0], hand_R: { aim: V(0, 1, 0.12) },
    upperArm_L: [-150, 0, -18], forearm_L: [-42, 0, 0], thigh_L: [-4, 0, 0], thigh_R: [4, 0, 0] };
  const cast1 = attackClip("SkillAngkat", 0.95, [
    [0, {}],
    [0.18, { ...UP, upperArm_R: [-120, 0, 20], forearm_R: [-60, 0, 0], hand_R: { aim: V(0, 0.7, 0.6) } }, [0, -0.02, 0]],
    [0.36, UP, [0, 0.03, 0]],
    [0.56, { ...UP, head: [-20, 0, 0], upperArm_R: [-170, 0, 10] }, [0, 0.035, 0]],
    [0.95, {}]
  ]);
  // 5) tancapkan tongkat ke tanah sambil berlutut sedikit (zona, duri, bambu, ranjau)
  const DOWN = { hips: [6, 0, 0], spine: [16, 0, 0], chest: [10, 0, 0], neck: [-6, 0, 0], head: [-12, 0, 0],
    upperArm_R: [-46, 0, 8], forearm_R: [-14, 0, 0], hand_R: { aim: V(0, -1, 0.32) },
    upperArm_L: [-10, 0, -34], forearm_L: [-40, 0, 0],
    thigh_L: [-38, 0, 0], shin_L: [42, 0, 0], foot_L: [-4, 0, 0], thigh_R: [18, 0, 0], shin_R: [36, 0, 0], foot_R: [-20, 0, 0] };
  const cast2 = attackClip("SkillTancap", 0.85, [
    [0, {}],
    [0.17, { hips: [-3, 0, 0], spine: [-6, 0, 0], head: [-6, 0, 0], upperArm_R: [-128, 0, 22], forearm_R: [-46, 0, 0], hand_R: { aim: V(0, 0.75, 0.5) },
      upperArm_L: [-30, 0, -26], forearm_L: [-40, 0, 0] }, [0, 0.015, -0.02]],
    [0.3, DOWN, [0, -0.13, 0.07]],
    [0.52, DOWN, [0, -0.135, 0.07]],
    [0.85, {}]
  ]);
  // 6) melompat: lutut ditekuk, lengan sedikit naik (dipakai selama di udara)
  const AIR = { hips: [-4, 0, 0], spine: [8, 0, 0], chest: [4, 0, 0], head: [-6, 0, 0],
    thigh_L: [-62, 0, -4], shin_L: [84, 0, 0], foot_L: [-12, 0, 0], thigh_R: [-24, 0, 4], shin_R: [52, 0, 0], foot_R: [-18, 0, 0],
    upperArm_L: [-34, 0, -38], forearm_L: [-52, 0, 0], upperArm_R: [-38, 0, ARMIN + 14], forearm_R: [-46, 0, 0], hand_R: { aim: V(0, -0.3, 1) } };
  const jump = attackClip("Lompat", 0.6, [[0, AIR, [0, 0.04, 0]], [0.6, AIR, [0, 0.04, 0]]]);
  const attacks = [
    { clip: atk1, release: 0.2, chain: 0.4, cancel: 0.3, power: 1 },
    { clip: atk2, release: 0.24, chain: 0.44, cancel: 0.34, power: 1 },
    { clip: atk3, release: 0.33, chain: 0.7, cancel: 0.5, power: 2 },
    { clip: cast1, release: 0.38, chain: 0.7, cancel: 0.6, power: 0, name: "raise" },
    { clip: cast2, release: 0.3, chain: 0.62, cancel: 0.55, power: 0, name: "plant" }
  ];

  return { group, skeleton, bones: B, staff, staffTip, clips: { idle, run, jump, atk1, atk2, atk3, cast1, cast2 }, attacks, parts, crystalMat: crysMat };
}
