// Dunia terbuka di luar tembok arena: langit berawan yang bergerak, kota ibu kota, Katedral Agung,
// Menara Akademi, tembok kota, tebing utara + air terjun, pegunungan bersalju, hutan pinus.
// Semua arena berada di satu dunia ini; pemain tetap tidak bisa keluar dari arenanya.
import * as THREE from "three";
import * as L from "./lib.js";

// letak tiap arena di dunia (meter). h = arah "depan" arena (sumbu -Z lokal), derajat searah jarum jam dari utara.
export const SITES = {
  latih: { x: 0, z: 0, h: 0, rect: [-29, 29, -26, 26] },
  tutor: { x: -70, z: -30, h: 18, rect: [-21, 20, -19, 21] },
  benteng: { x: 110, z: -10, h: -50, rect: [-44, 44, -44, 44], clear: 108 },   // alun-alun bundar: rumah tidak menyembul di atas tribun
};
const CATH = { x: -55, z: -125 };
const TOWER = { x: 35, z: -95 };

function toLocal(site, x, z) {
  const a = site.h * L.D2R, dx = x - site.x, dz = z - site.z;
  return [dx * Math.cos(a) + dz * Math.sin(a), -dx * Math.sin(a) + dz * Math.cos(a)];
}

// Fungsi arah yang sama dipakai air Arunika dan langit, tanpa render scene kedua.
export const langitGLSL = `uniform float uTime; uniform vec3 uZen, uHor, uCl, uCd, uGr;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
        for (int i = 0; i < 5; i++){ v += a * noise(p); p = m * p; a *= 0.53; } return v; }
      vec3 langitArah(vec3 vDir){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(uHor, uZen, smoothstep(0.0, 0.55, h));
        if (h > 0.0) {
          vec2 uv = d.xz/(h+.28)*1.38;
          vec2 wind = vec2(uTime * 0.010, uTime * 0.0035);
          uv+=.51*vec2(noise(uv*.7+wind),noise(uv*.91-wind+91.));
          float n = fbm(uv * 1.4 + wind);
          float n2 = fbm(uv * 3.1 - wind * 1.8 + n * 0.8);
          float c = smoothstep(0.32, 0.8, n * 0.75 + n2 * 0.4);
          vec3 cc = mix(uCd, uCl, smoothstep(0.35, 0.95, n2 * 1.1 + 0.1 * n));
          col = mix(col, cc, c * 0.92);
          col = mix(uHor, col, smoothstep(0.0, 0.2, h));
        } else {
          col = mix(uHor, uGr, 1.0-smoothstep(-0.15,0.0,h));
        }
        return col;
      }`;

export function makeSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uZen: { value: new THREE.Color(0x262b37) }, uHor: { value: new THREE.Color(0x5d6473) },
      uCl: { value: new THREE.Color(0x8b919e) }, uCd: { value: new THREE.Color(0x30353f) }, uGr: { value: new THREE.Color(0x3d4148) },
    },
    vertexShader: `varying vec3 vDir;
      void main(){
        vec2 ndc=position.xy;
        vDir=vec3(ndc.x/projectionMatrix[0][0],ndc.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
        gl_Position=vec4(ndc,1.,1.);
      }`,
    fragmentShader: `${langitGLSL}
      varying vec3 vDir;
      void main(){
        vec3 col=langitArah(vDir);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    depthWrite:false,depthTest:false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2,2), mat);
  m.frustumCulled = false; m.renderOrder = -10; m.name = "langit";
  return m;
}

export function buildWorld() {
  L.setSeed(4242);
  const group = new THREE.Group(); group.name = "DuniaLuar";
  group.matrixAutoUpdate = false;
  const sky = makeSky();
  const B = new L.Builder();
  const houseA = L.texHouse({ stone: false }), houseB = L.texHouse({ stone: true });
  const roofSlate = L.texRoof({ base: [56, 62, 76] }), roofTile = L.texRoof({ base: [112, 66, 52] });
  const cityStone = L.texBlocks({ base: [128, 132, 140], rows: 16, cols: 6, moss: 0.4 });
  const cathStone = L.texBlocks({ base: [158, 160, 165], rows: 16, cols: 5, moss: 0.15, cracks: 2, stains: 0.5 });
  const copper = L.texCopper();
  const rock = L.texRock();
  B.mat("houseA", L.lam({ map: houseA.color, emissiveMap: houseA.emissive, emissive: 0xffbe70, emissiveIntensity: 0.95 }), false, false)
    .mat("houseB", L.lam({ map: houseB.color, emissiveMap: houseB.emissive, emissive: 0xffbe70, emissiveIntensity: 0.95 }), false, false)
    .mat("slate", L.lam({ map: roofSlate, side: THREE.DoubleSide }), false, false)
    .mat("tile", L.lam({ map: roofTile, side: THREE.DoubleSide }), false, false)
    .mat("stone", L.lam({ map: cityStone }), false, false)
    .mat("cath", L.lam({ map: cathStone }), false, false)
    .mat("copper", L.lam({ map: copper, side: THREE.DoubleSide }), false, false)
    .mat("rock", L.lam({ map: rock }), false, false);
  const V = L.V3;

  /* ---------- tanah ---------- */
  const groundTex = L.canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#3b3e3b"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) L.blob(g, L.rnd() * w, L.rnd() * h, 20 + L.rnd() * 60, L.rnd() < 0.5 ? "rgba(52,62,48,A)" : "rgba(70,68,62,A)", 0.5);
    L.noise(g, w, h, 30000, 0.1); L.noise(g, w, h, 30000, 0.12, false);
  }, [160, 160]);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1300, 64), L.lam({ map: groundTex }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; ground.receiveShadow = false;
  group.add(ground);

  /* ---------- rumah-rumah kota ---------- */
  const excluded = (x, z, pad = 0) => {
    for (const s of Object.values(SITES)) {
      const [lx, lz] = toLocal(s, x, z), r = s.rect;
      if (lx > r[0] - pad && lx < r[1] + pad && lz > r[2] - pad && lz < r[3] + pad) return true;
      if (s.clear && Math.hypot(x - s.x, z - s.z) < s.clear + pad) return true;
    }
    if (x > CATH.x - 75 && x < CATH.x + 46 && z > CATH.z - 36 && z < CATH.z + 36) return true;   // halaman katedral
    if (Math.hypot(x - TOWER.x, z - TOWER.z) < 14) return true;
    // alun-alun dari gerbang Arena Tutorial ke katedral: pandangan ke katedral tidak tertutup rumah
    { const ax = -68, az = -45, bx = -58, bz = -100, ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez)));
      if (Math.hypot(x - ax - ex * t, z - az - ez * t) < 17) return true; }
    return false;
  };
  const S = 3;  // 1 sel jendela = 3 m
  const TS = 12; // 1 ulangan tekstur rumah = 4 sel = 12 m
  function house(cx, cz, w, d, h, rot, wallKey, roofKey) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const P = (x, y, z) => V(cx + x * c + z * s, y, cz - x * s + z * c);
    const wb = B.b(wallKey), rb = B.b(roofKey);
    const uo = Math.floor(L.rnd() * 4) / 4, hw = w / 2, hd = d / 2;
    const wall = (a, b, len) => wb.quad(P(...a), P(...b), P(b[0], h, b[2]), P(a[0], h, a[2]), [uo, 0], [uo + len / TS, 0], [uo + len / TS, h / TS], [uo, h / TS]);
    wall([-hw, 0, hd], [hw, 0, hd], w);
    wall([hw, 0, -hd], [-hw, 0, -hd], w);
    wall([hw, 0, hd], [hw, 0, -hd], d);
    wall([-hw, 0, -hd], [-hw, 0, hd], d);
    const rh = hd * (0.8 + L.rnd() * 0.5), ov = 0.45, e = ov * rh / hd;
    // ujung atap segitiga (gable)
    wb.tri(P(hw, h, hd), P(hw, h, -hd), P(hw, h + rh, 0), [uo, h / TS], [uo + d / TS, h / TS], [uo + d / 2 / TS, (h + rh) / TS]);
    wb.tri(P(-hw, h, -hd), P(-hw, h, hd), P(-hw, h + rh, 0), [uo, h / TS], [uo + d / TS, h / TS], [uo + d / 2 / TS, (h + rh) / TS]);
    const sl = Math.hypot(hd + ov, rh + e) / S, ux = (w + 2 * ov) / S;
    rb.quad(P(-hw - ov, h - e, hd + ov), P(hw + ov, h - e, hd + ov), P(hw + ov, h + rh, 0), P(-hw - ov, h + rh, 0), [0, 0], [ux, 0], [ux, sl], [0, sl]);
    rb.quad(P(hw + ov, h - e, -hd - ov), P(-hw - ov, h - e, -hd - ov), P(-hw - ov, h + rh, 0), P(hw + ov, h + rh, 0), [0, 0], [ux, 0], [ux, sl], [0, sl]);
    if (L.rnd() < 0.6) {
      const px = (L.rnd() - 0.5) * (w - 1.5), pz = (L.rnd() < 0.5 ? -1 : 1) * hd * 0.45;
      const p = P(px, 0, pz);
      B.add("stone", new THREE.BoxGeometry(0.7, rh + 1.4, 0.7), L.M4(p.x, h + (rh + 1.4) / 2 + 0.2, p.z, 0, rot, 0), 2);
    }
  }
  function roundTower(x, z, r, h, roofKey = "slate", key = "stone") {
    B.add(key, new THREE.CylinderGeometry(r, r * 1.05, h, 12), L.M4(x, h / 2, z), 3);
    B.add(key, new THREE.CylinderGeometry(r + 0.35, r, 0.6, 12), L.M4(x, h - 0.3, z), 3);
    B.add(roofKey, new THREE.ConeGeometry(r + 0.6, r * 2.4, 12), L.M4(x, h + r * 1.2, z), 3);
  }
  function squareTower(x, z, w, h, rot, roofKey = "slate") {
    B.add("houseB", new THREE.BoxGeometry(w, h, w), L.M4(x, h / 2, z, 0, rot, 0), [TS, TS]);
    B.add(roofKey, new THREE.ConeGeometry(w * 0.78, w * 1.3, 4), L.M4(x, h + w * 0.65, z, 0, rot + Math.PI / 4, 0), 3);
  }
  const SP = 12;
  for (let gx = -228; gx <= 228; gx += SP) for (let gz = -228; gz <= 228; gz += SP) {
    const x = gx + (L.rnd() - 0.5) * 3, z = gz + (L.rnd() - 0.5) * 3;
    if (Math.hypot(x, z) > 232) continue;
    if (excluded(x, z, 4)) continue;
    const roll = L.rnd();
    if (roll < 0.1) continue;                          // halaman / taman kecil
    const rot = (L.rnd() < 0.5 ? 0 : Math.PI / 2) + (L.rnd() - 0.5) * 0.25;
    const nearArena = Math.hypot(x - SITES.benteng.x, z - SITES.benteng.z) < 175;   // menara tinggi jangan menyembul di atas tribun
    if (roll < 0.17 && nearArena) { house(x, z, 6, 6, 6, rot, "houseA", "slate"); continue; }
    if (roll < 0.14) { roundTower(x, z, 2.4 + L.rnd() * 1.2, 13 + L.rnd() * 10, L.rnd() < 0.5 ? "slate" : "tile"); continue; }
    if (roll < 0.17) { squareTower(x, z, 5, 14 + L.rnd() * 8, rot); continue; }
    const w = L.rnd() < 0.5 ? 6 : 9, d = L.rnd() < 0.6 ? 6 : 9, h = [6, 6, 9, 9, 12][Math.floor(L.rnd() * 5)];
    house(x, z, w, d, h, rot, L.rnd() < 0.62 ? "houseA" : "houseB", L.rnd() < 0.68 ? "slate" : "tile");
  }

  /* ---------- tembok kota melingkar ---------- */
  {
    const RW = 246, N = 40;
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2, am = (a0 + a1) / 2;
      const x0 = Math.sin(a0) * RW, z0 = -Math.cos(a0) * RW, x1 = Math.sin(a1) * RW, z1 = -Math.cos(a1) * RW;
      const len = Math.hypot(x1 - x0, z1 - z0);
      B.add("stone", new THREE.BoxGeometry(len, 11, 3.2), L.M4((x0 + x1) / 2, 5.5, (z0 + z1) / 2, 0, -am, 0), 3);
      for (let k = 0; k < 8; k++) {
        const t = (k + 0.5) / 8, mx = x0 + (x1 - x0) * t, mz = z0 + (z1 - z0) * t;
        B.add("stone", new THREE.BoxGeometry(1.4, 1.1, 0.9), L.M4(mx + Math.sin(am) * 1.1, 11.5, mz - Math.cos(am) * 1.1, 0, -am, 0), 3);
      }
      roundTower(x0, z0, 4.2, 17, "slate");
    }
  }

  /* ---------- Katedral Agung ---------- */
  {
    const cx = CATH.x, cz = CATH.z;
    const at = (x, y, z) => V(cx + x, y, cz + z);
    const box = (key, w, h, d, x, y, z, s = 6) => B.add(key, new THREE.BoxGeometry(w, h, d), L.M4(cx + x, y, cz + z), s);
    // atap pelana: punggung atap sepanjang sumbu x (axis "x") atau z
    const gable = (axis, a0, a1, half, yE, rise, ov = 0.8) => {
      const rb = B.b("copper"), wb = B.b("cath");
      const P = axis === "x" ? (u, y, v) => at(u, y, v) : (u, y, v) => at(v, y, u);
      const flip = axis === "x" ? 1 : -1;
      const len = a1 - a0 + 2 * ov, sl = Math.hypot(half + ov, rise + ov * rise / half) / 6, e = ov * rise / half;
      const A = [a0 - ov, a1 + ov];
      if (flip === 1) {
        rb.quad(P(A[0], yE - e, half + ov), P(A[1], yE - e, half + ov), P(A[1], yE + rise, 0), P(A[0], yE + rise, 0), [0, 0], [len / 6, 0], [len / 6, sl], [0, sl]);
        rb.quad(P(A[1], yE - e, -half - ov), P(A[0], yE - e, -half - ov), P(A[0], yE + rise, 0), P(A[1], yE + rise, 0), [0, 0], [len / 6, 0], [len / 6, sl], [0, sl]);
        wb.tri(P(a1, yE, half), P(a1, yE, -half), P(a1, yE + rise, 0), [0, yE / 6], [2 * half / 6, yE / 6], [half / 6, (yE + rise) / 6]);
        wb.tri(P(a0, yE, -half), P(a0, yE, half), P(a0, yE + rise, 0), [0, yE / 6], [2 * half / 6, yE / 6], [half / 6, (yE + rise) / 6]);
      } else {
        rb.quad(P(A[1], yE - e, half + ov), P(A[0], yE - e, half + ov), P(A[0], yE + rise, 0), P(A[1], yE + rise, 0), [0, 0], [len / 6, 0], [len / 6, sl], [0, sl]);
        rb.quad(P(A[0], yE - e, -half - ov), P(A[1], yE - e, -half - ov), P(A[1], yE + rise, 0), P(A[0], yE + rise, 0), [0, 0], [len / 6, 0], [len / 6, sl], [0, sl]);
        wb.tri(P(a1, yE, -half), P(a1, yE, half), P(a1, yE + rise, 0), [0, yE / 6], [2 * half / 6, yE / 6], [half / 6, (yE + rise) / 6]);
        wb.tri(P(a0, yE, half), P(a0, yE, -half), P(a0, yE + rise, 0), [0, yE / 6], [2 * half / 6, yE / 6], [half / 6, (yE + rise) / 6]);
      }
    };
    // nave, lorong samping, transept, choir, apse
    box("cath", 43, 24, 18, -28.5, 12, 0);
    gable("x", -50, -7, 9, 24, 11);
    for (const s of [-1, 1]) {
      box("cath", 43, 12, 6, -28.5, 6, s * 12);
      const rb = B.b("copper"), y0 = 12, y1 = 16.5, zo = s * 15.6, zi = s * 9;
      if (s > 0) rb.quad(at(-50.5, y0, zo), at(-6.5, y0, zo), at(-6.5, y1, zi), at(-50.5, y1, zi), [0, 0], [7.3, 0], [7.3, 1.3], [0, 1.3]);
      else rb.quad(at(-6.5, y0, zo), at(-50.5, y0, zo), at(-50.5, y1, zi), at(-6.5, y1, zi), [0, 0], [7.3, 0], [7.3, 1.3], [0, 1.3]);
      // penopang + penopang terbang + menara kecil runcing
      for (const x of [-46, -39, -32, -25, -18, -11]) {
        box("cath", 1.5, 15, 2.6, x, 7.5, s * 16.4);
        B.add("cath", new THREE.ConeGeometry(0.75, 4.5, 4), L.M4(cx + x, 17.2, cz + s * 16.4, 0, Math.PI / 4, 0), 4);
        const len = 7.6, ang = Math.atan2(5.5, 6.5);
        B.add("cath", new THREE.BoxGeometry(0.9, 0.9, len), L.M4(cx + x, 17.8, cz + s * 12.6, s * ang, 0, 0), 4);
      }
    }
    box("cath", 14, 24, 52, 0, 12, 0);
    gable("z", -26, 26, 7, 24, 9);
    box("cath", 23, 22, 16, 18.5, 11, 0);
    gable("x", 7, 30, 8, 22, 9.5);
    B.add("cath", new THREE.CylinderGeometry(8, 8, 22, 14, 1, false, 0, Math.PI), L.M4(cx + 30, 11, cz), 6);
    B.add("copper", new THREE.ConeGeometry(8.8, 9.5, 14, 1, false, 0, Math.PI), L.M4(cx + 30, 26.6, cz), 6);
    // menara persilangan + menara runcing tertinggi
    box("cath", 12, 20, 12, 0, 34, 0);
    B.add("cath", new THREE.CylinderGeometry(5.4, 5.4, 6, 8), L.M4(cx, 47, cz, 0, Math.PI / 8, 0), 4);
    B.add("copper", new THREE.ConeGeometry(5.6, 44, 8), L.M4(cx, 72, cz, 0, Math.PI / 8, 0), 6);
    for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) B.add("copper", new THREE.ConeGeometry(0.8, 8, 6), L.M4(cx + dx, 48, cz + dz), 4);
    // dua menara barat + menara runcing
    for (const s of [-1, 1]) {
      box("cath", 12, 50, 12, -56, 25, s * 9);
      box("cath", 12.8, 1.2, 12.8, -56, 50.6, s * 9);
      B.add("copper", new THREE.ConeGeometry(6.2, 30, 8), L.M4(cx - 56, 66, cz + s * 9, 0, Math.PI / 8, 0), 6);
      for (const [dx, dz] of [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]]) B.add("copper", new THREE.ConeGeometry(0.7, 7, 6), L.M4(cx - 56 + dx, 54.5, cz + s * 9 + dz), 4);
    }
    box("cath", 12, 34, 6, -56, 17, 0);
    B.b("cath").tri(at(-62, 34, 3), at(-62, 34, -3), at(-62, 40, 0), [0, 0], [1, 0], [0.5, 1]);
    // jendela kaca patri bercahaya (dari dalam)
    const glassTex = L.canvasTex(128, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.save(); g.beginPath(); g.moveTo(8, h); g.lineTo(8, h * 0.35); g.quadraticCurveTo(8, 6, w / 2, 4); g.quadraticCurveTo(w - 8, 6, w - 8, h * 0.35); g.lineTo(w - 8, h); g.closePath(); g.clip();
      for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { const r = L.rnd(); g.fillStyle = r < 0.55 ? "#f3b45a" : r < 0.75 ? "#d77a3a" : r < 0.9 ? "#7c8fd6" : "#c4503e"; g.fillRect(x, y, 16, 16); }
      g.strokeStyle = "#2a2420"; g.lineWidth = 3; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
      g.restore();
    });
    glassTex.wrapS = glassTex.wrapT = THREE.ClampToEdgeWrapping;
    B.mat("glass", new THREE.MeshBasicMaterial({ map: glassTex, alphaTest: 0.5, color: 0xd9b48a, side: THREE.DoubleSide }), false, false);
    const gw = B.b("glass");
    const win = (x, y, z, w, h, nx, nz) => {
      const tx = -nz, tz = nx;  // arah mendatar sepanjang dinding
      const p = at(x + nx * 0.06, y, z + nz * 0.06);
      gw.quad(V(p.x - tx * w / 2, y, p.z - tz * w / 2), V(p.x + tx * w / 2, y, p.z + tz * w / 2), V(p.x + tx * w / 2, y + h, p.z + tz * w / 2), V(p.x - tx * w / 2, y + h, p.z - tz * w / 2));
    };
    for (const s of [-1, 1]) {
      for (const x of [-42.5, -35.5, -28.5, -21.5, -14.5]) { win(x, 17.5, s * 9, 2.2, 5.6, 0, s); win(x, 3.5, s * 15, 2, 6, 0, s); }
      for (const x of [12, 18.5, 25]) win(x, 9, s * 8, 2.2, 9, 0, s);
      win(0, 6, s * 26, 5, 13, 0, s);                               // ujung transept
      for (const y of [12, 26, 38]) win(-56, y, s * 9 + s * 6, 1.6, 5, 0, s);
    }
    win(-62, 1, 0, 3.6, 8.5, -1, 0);                                  // pintu utama
    // jendela mawar
    const roseTex = L.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#f0b05a"; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? "#7c8fd6" : "#c4503e"; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w * 0.42, i / 12 * Math.PI * 2, (i + 0.5) / 12 * Math.PI * 2); g.fill(); }
      g.strokeStyle = "#2a2420"; g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * w / 2, h / 2 + Math.sin(a) * h / 2); g.stroke(); }
      g.beginPath(); g.arc(w / 2, h / 2, w * 0.22, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2); g.stroke();
    });
    const rose = new THREE.Mesh(new THREE.CircleGeometry(3.4, 24), new THREE.MeshBasicMaterial({ map: roseTex, color: 0xd9b48a }));
    rose.position.set(cx - 62.08, 25, cz); rose.rotation.y = -Math.PI / 2; group.add(rose);
  }

  /* ---------- Menara Akademi ---------- */
  {
    const towTex = L.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#8a8f98"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 12) for (let x = ((y / 12) % 2) * 16 - 32; x < w; x += 32) { const k = (L.rnd() - 0.5) * 22; g.fillStyle = `rgb(${132 + k},${137 + k},${146 + k})`; g.fillRect(x + 1, y + 1, 30, 10); }
      L.noise(g, w, h, 6000, 0.1, false);
      g.fillStyle = "#3a3630"; g.fillRect(w / 2 - 22, h * 0.3, 44, 78);
      g.fillStyle = "#f2b45e"; g.fillRect(w / 2 - 16, h * 0.3 + 8, 32, 66);
      g.beginPath(); g.arc(w / 2, h * 0.3 + 8, 16, Math.PI, 0); g.fill();
    });
    const towEm = L.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffb35a"; g.fillRect(w / 2 - 16, h * 0.3 + 8, 32, 66); g.beginPath(); g.arc(w / 2, h * 0.3 + 8, 16, Math.PI, 0); g.fill();
    });
    B.mat("tower", L.lam({ map: towTex, emissiveMap: towEm, emissive: 0xffc078, emissiveIntensity: 0.9 }), false, false);
    const tb = B.b("tower"), x = TOWER.x, z = TOWER.z, hw = 5.5, H = 52, rep = H / 8;
    const face = (ax, az, bx, bz) => tb.quad(V(ax, 0, az), V(bx, 0, bz), V(bx, H, bz), V(ax, H, az), [0, 0], [1, 0], [1, rep], [0, rep]);
    face(x - hw, z + hw, x + hw, z + hw); face(x + hw, z - hw, x - hw, z - hw); face(x + hw, z + hw, x + hw, z - hw); face(x - hw, z - hw, x - hw, z + hw);
    B.add("stone", new THREE.BoxGeometry(12.6, 1.4, 12.6), L.M4(x, H + 0.7, z), 3);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) {
      const t = -5.4 + k * 2.7, a = i * Math.PI / 2;
      B.add("stone", new THREE.BoxGeometry(1.3, 1.3, 0.8), L.M4(x + Math.cos(a) * t + Math.sin(a) * 5.9, H + 2.05, z - Math.sin(a) * t + Math.cos(a) * 5.9, 0, a, 0), 3);
    }
    B.add("stone", new THREE.BoxGeometry(11.2, 0.8, 11.2), L.M4(x, H + 1.6, z), 3);
  }

  /* ---------- tebing utara (punggung batu bergerigi) + air terjun ---------- */
  // Dibuat seperti medan: muka tebing curam di depan, puncak bergerigi, lekukan dan tonjolan batu.
  const FALL_DEG = 24;
  const ridgeR0 = (deg) => 335 + 22 * Math.sin(deg * 0.11 + 1.3) + 9 * Math.sin(deg * 0.37 + 0.4);
  const ridgeH = (deg) => {
    const a = Math.abs(deg);
    const taper = 1 - THREE.MathUtils.smoothstep(a, 62, 92);
    let h = 92 + 38 * Math.sin(deg * 0.07 + 2.1) + 16 * Math.sin(deg * 0.23 + 0.7) + 9 * Math.abs(Math.sin(deg * 0.61 + 1.9));
    h -= 22 * Math.exp(-(((deg - FALL_DEG) / 5) ** 2));                 // celah tempat air terjun
    return Math.max(8, h * (0.12 + 0.88 * taper));
  };
  {
    const NA = 240, A0 = -100, A1 = 100;
    const rows = [[-3, 0, 0], [1.5, 0.62, 2.5], [5, 0.93, 3], [16, 1.0, 6], [45, 0.86, 10], [120, 1.12, 18], [260, 0.7, 25], [420, -0.02, 0]];
    const pos = [], col = [], uv = [];
    const rockA = new THREE.Color(0x80858d), rockB = new THREE.Color(0x5c6068), moss = new THREE.Color(0x4f5a47), tmp = new THREE.Color();
    const grid = [];
    for (let i = 0; i <= NA; i++) {
      const deg = A0 + (A1 - A0) * i / NA, a = deg * L.D2R, H = ridgeH(deg), r0 = ridgeR0(deg);
      const notch = Math.exp(-(((deg - FALL_DEG) / 3.2) ** 2)) * 14;      // muka tebing mundur di air terjun
      const col_ = [];
      rows.forEach(([dr, hf, jit], k) => {
        const jr = jit * (L.rnd() - 0.5) * 2 + (k >= 1 && k <= 3 ? notch : 0);
        const y = k === 0 || k === rows.length - 1 ? hf * 100 - 3 : H * hf * (0.9 + L.rnd() * 0.18) + (k === 3 ? (L.rnd() - 0.4) * 14 : 0);
        const rr = r0 + dr + jr;
        col_.push([Math.sin(a) * rr, y, -Math.cos(a) * rr, deg * L.D2R * r0 / 16]);
      });
      grid.push(col_);
    }
    for (let i = 0; i < NA; i++) {
      const shade = 0.78 + L.rnd() * 0.34;
      for (let k = 0; k < rows.length - 1; k++) {
        const q = [grid[i][k], grid[i + 1][k], grid[i + 1][k + 1], grid[i][k + 1]];
        for (const idx of [0, 2, 1, 0, 3, 2]) {
          const p = q[idx]; pos.push(p[0], p[1], p[2]); uv.push(p[3], p[1] / 16);
          tmp.copy(rockB).lerp(rockA, Math.min(1, Math.max(0, p[1] / 120))).multiplyScalar(shade);
          if (p[1] < 14) tmp.lerp(moss, 0.45 * (1 - p[1] / 14));
          col.push(tmp.r, tmp.g, tmp.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const cliff = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: rock, vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
    cliff.name = "tebing"; group.add(cliff);
  }
  // air terjun jatuh dari celah tebing
  let fallTex;
  {
    const a = FALL_DEG * L.D2R, H = ridgeH(FALL_DEG) * 0.93, r = ridgeR0(FALL_DEG) + 4;
    const fx = Math.sin(a) * r, fz = -Math.cos(a) * r;
    fallTex = L.canvasTex(128, 512, (g, w, h) => {
      g.fillStyle = "rgba(210,220,232,0.5)"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(245,250,255,${0.2 + L.rnd() * 0.6})`; g.fillRect(L.rnd() * w, L.rnd() * h, 2 + L.rnd() * 5, 30 + L.rnd() * 120); }
    });
    fallTex.repeat.set(1, 2);
    const fm = new THREE.Mesh(new THREE.PlaneGeometry(13, H), new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, depthWrite: false, color: 0xc8d0dc }));
    fm.position.set(fx, H / 2 - 1, fz); fm.rotation.y = -a; group.add(fm);
    const mistT = L.texSoft(220, 226, 236);
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistT, transparent: true, depthWrite: false, opacity: 0.45 }));
      const rr = r - 6 - i * 3;
      s.position.set(Math.sin(a) * rr + (L.rnd() - 0.5) * 8, 4 + i * 2.5, -Math.cos(a) * rr); s.scale.set(28, 13, 1); group.add(s);
    }
  }

  /* ---------- pegunungan bersalju ---------- */
  {
    const seg = 220, rows = 7, r0 = 560, r1 = 1100;
    const ph = Array.from({ length: 8 }, () => L.rnd() * 6.28);
    const H = (a) => {
      let n = 0; for (let k = 1; k <= 6; k++) n += Math.sin(a * (k * 2 + 1) + ph[k]) / (k * 0.8);
      const north = Math.max(0, Math.cos(a));
      return Math.max(28, (90 + 35 * n) * (0.5 + 1.3 * north * north));
    };
    const pos = [], col = [];
    const rock = new THREE.Color(0x4b515c), snow = new THREE.Color(0xdde3ea), tmp = new THREE.Color();
    const grid = [];
    for (let k = 0; k < rows; k++) {
      const row = [], prof = Math.pow(Math.sin(Math.PI * k / (rows - 1)), 0.7), rr = r0 + (r1 - r0) * k / (rows - 1);
      for (let i = 0; i <= seg; i++) {
        const a = i / seg * Math.PI * 2 + k * 0.013;
        const y = k === 0 || k === rows - 1 ? -4 : H(a + k * 0.05) * prof * (0.8 + L.rnd() * 0.35);
        row.push([Math.sin(a) * rr, y, -Math.cos(a) * rr]);
      }
      grid.push(row);
    }
    for (let k = 0; k < rows - 1; k++) for (let i = 0; i < seg; i++) {
      const q = [grid[k][i], grid[k][i + 1], grid[k + 1][i + 1], grid[k + 1][i]];
      for (const idx of [0, 1, 2, 0, 2, 3]) {
        const p = q[idx]; pos.push(...p);
        const sn = THREE.MathUtils.smoothstep(p[1], 150, 230);
        tmp.copy(rock).lerp(snow, sn); col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })));
  }

  /* ---------- hutan pinus ---------- */
  {
    const N = 420;
    const fol = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 9, 7), L.lam({ color: 0x223326 }), N);
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.4, 2.4, 5), L.lam({ color: 0x3a2c22 }), N);
    const o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < N * 3 && k < N; i++) {
      const a = L.rnd() * Math.PI * 2, r = 258 + L.rnd() * 290;
      const x = Math.sin(a) * r, z = -Math.cos(a) * r;
      const an = a > Math.PI ? a - Math.PI * 2 : a;
      if (Math.abs(an) < 1.75 && r > 300) continue;   // tempat tebing
      const s = 0.7 + L.rnd() * 0.8;
      o.position.set(x, 4.5 * s + 1.8 * s, z); o.scale.setScalar(s); o.rotation.set(0, L.rnd() * 6, 0); o.updateMatrix(); fol.setMatrixAt(k, o.matrix);
      o.position.y = 1.2 * s; o.updateMatrix(); trunk.setMatrixAt(k, o.matrix);
      k++;
    }
    fol.count = trunk.count = k;
    group.add(fol, trunk);
  }

  B.finish(group);

  return {
    group, sky,
    place(siteKey) {
      const s = SITES[siteKey];
      const m = new THREE.Matrix4().makeTranslation(s.x, 0, s.z).multiply(new THREE.Matrix4().makeRotationY(-s.h * L.D2R));
      group.matrix.copy(m.invert());
      group.matrixWorldNeedsUpdate = true;
    },
    update(t, camera) {
      sky.material.uniforms.uTime.value = t;
      sky.position.copy(camera.position);
      fallTex.offset.y = -t * 0.55;
    },
  };
}
