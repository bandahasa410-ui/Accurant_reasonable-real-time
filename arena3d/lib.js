// Bahan bersama untuk semua arena 3D Accurant: tekstur kanvas, penggabung geometri,
// api, kain panji (simulasi angin + menempel di tembok), lingkaran sihir berdenyut, kabut, properti, boneka.
import * as THREE from "three";

export const D2R = Math.PI / 180;
export function rng(seed = 1) {
  let s = Math.floor(seed) % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
let R = rng(1337);
export const setSeed = (s) => { R = rng(s); };
export const rnd = () => R();
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function M4(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), V3(sx, sy, sz));
}

/* ================= tekstur kanvas ================= */
export function canvasTex(w, h, draw, rep = [1, 1], color = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = 4;
  return t;
}
export function noise(g, w, h, n, alpha, light = true) {
  const v = light ? 255 : 0;
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${v},${v},${v},${(rnd() * alpha).toFixed(3)})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
  }
}
export function blob(g, x, y, r, color, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color.replace("A", a)); gr.addColorStop(1, color.replace("A", 0));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
}
export function crack(g, x, y, len, width = 1.6, depth = 0) {
  g.strokeStyle = "rgba(25,28,34,0.75)"; g.lineWidth = width; g.beginPath(); g.moveTo(x, y);
  let a = rnd() * Math.PI * 2;
  for (let i = 0; i < 8; i++) {
    a += (rnd() - 0.5) * 1.2; x += Math.cos(a) * len / 8; y += Math.sin(a) * len / 8; g.lineTo(x, y);
    if (depth < 2 && rnd() < 0.2) { g.stroke(); crack(g, x, y, len * 0.4, width * 0.7, depth + 1); g.beginPath(); g.moveTo(x, y); }
  }
  g.stroke();
}
const rgb = (c, k = 0) => `rgb(${Math.max(0, Math.min(255, c[0] + k)) | 0},${Math.max(0, Math.min(255, c[1] + k)) | 0},${Math.max(0, Math.min(255, c[2] + k + 2)) | 0})`;

// batu blok (bisa disambung tanpa garis sambungan)
export function texBlocks({ size = 512, base = [118, 126, 138], rows = 13, cols = 6, vary = 26, moss = 0.3, cracks = 5, stains = 0.3 } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = "rgb(40,43,50)"; g.fillRect(0, 0, w, h);
    const bh = h / rows, bw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) ? bw / 2 : 0, ks = [];
      for (let c = 0; c < cols; c++) ks.push((rnd() - 0.5) * vary);
      for (let c = -1; c <= cols; c++) {
        const k = ks[(c + cols) % cols], x = c * bw + off;
        g.fillStyle = rgb(base, k); g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
        g.fillStyle = "rgba(255,255,255,0.07)"; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, 2);
        g.fillStyle = "rgba(0,0,0,0.13)"; g.fillRect(x + 1.5, r * bh + bh - 4.5, bw - 3, 3);
      }
    }
    noise(g, w, h, size * 14, 0.10); noise(g, w, h, size * 14, 0.13, false);
    for (let i = 0; i < cracks; i++) crack(g, rnd() * w, rnd() * h, 40 + rnd() * 60, 1.2);
    for (let i = 0; i < 10 * moss; i++) blob(g, rnd() * w, rnd() * h, 16 + rnd() * 46, "rgba(66,92,58,A)", 0.32);
    for (let i = 0; i < 10 * stains; i++) blob(g, rnd() * w, rnd() * h, 20 + rnd() * 60, "rgba(30,32,38,A)", 0.25);
  });
}
// batu jalan bulat (cobblestone) basah
export function texCobble({ size = 1024, rows = 24, base = [104, 110, 122] } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = "#23262c"; g.fillRect(0, 0, w, h);
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const widths = []; let x = 0;
      while (x < w - rh * 0.8) { const cw = rh * (0.85 + rnd() * 0.75); widths.push(cw); x += cw; }
      const scale = w / x; x = (r % 2) * rh * 0.3;
      for (let i = 0; i < widths.length; i++) {
        const cw = widths[i] * scale, y = r * rh;
        for (const dx of [0, -w]) {
          const xx = x + dx; if (xx > w || xx + cw < 0) continue;
          const k = (rnd() - 0.5) * 30;
          g.fillStyle = rgb(base, k);
          g.beginPath();
          if (g.roundRect) g.roundRect(xx + 2.5, y + 2.5, cw - 5, rh - 5, rh * 0.28); else g.rect(xx + 2.5, y + 2.5, cw - 5, rh - 5);
          g.fill();
          const gr = g.createLinearGradient(0, y, 0, y + rh);
          gr.addColorStop(0, "rgba(255,255,255,0.12)"); gr.addColorStop(0.45, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(0,0,0,0.22)");
          g.fillStyle = gr; g.fill();
        }
        x += cw;
      }
    }
    noise(g, w, h, 60000, 0.08); noise(g, w, h, 60000, 0.12, false);
    for (let i = 0; i < 26; i++) blob(g, rnd() * w, rnd() * h, 40 + rnd() * 120, "rgba(150,160,178,A)", 0.12);   // kilap basah
    for (let i = 0; i < 30; i++) blob(g, rnd() * w, rnd() * h, 20 + rnd() * 70, "rgba(20,22,26,A)", 0.3);
    for (let i = 0; i < 14; i++) blob(g, rnd() * w, rnd() * h, 20 + rnd() * 50, "rgba(60,84,52,A)", 0.25);
  });
}
// lempeng batu besar retak (lantai tutorial)
export function texFlagstone({ size = 1024, base = [96, 100, 108] } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    g.fillStyle = "#1f2126"; g.fillRect(0, 0, w, h);
    const rows = 6, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = 0; const ws = []; while (x < w - 60) { const cw = rh * (0.8 + rnd() * 0.9); ws.push(cw); x += cw; }
      const sc = w / x; x = 0;
      for (const cw0 of ws) {
        const cw = cw0 * sc, y = r * rh, k = (rnd() - 0.5) * 26;
        g.fillStyle = rgb(base, k);
        g.beginPath();
        const j = () => (rnd() - 0.5) * 8;
        g.moveTo(x + 4 + j(), y + 4 + j()); g.lineTo(x + cw - 4 + j(), y + 4 + j()); g.lineTo(x + cw - 4 + j(), y + rh - 4 + j()); g.lineTo(x + 4 + j(), y + rh - 4 + j()); g.closePath();
        g.fill();
        g.save(); g.clip();
        noise(g, cw, rh, 400, 0.1, false);
        if (rnd() < 0.55) crack(g, x + cw * (0.2 + rnd() * 0.6), y + rh * (0.2 + rnd() * 0.6), cw * 0.7, 1.6);
        blob(g, x + rnd() * cw, y + rnd() * rh, rh * 0.6, "rgba(160,168,182,A)", 0.12);
        g.restore();
        x += cw;
      }
    }
    noise(g, w, h, 60000, 0.07); noise(g, w, h, 60000, 0.1, false);
    for (let i = 0; i < 30; i++) blob(g, rnd() * w, rnd() * h, 30 + rnd() * 100, "rgba(16,17,20,A)", 0.3);
    for (let i = 0; i < 10; i++) blob(g, rnd() * w, rnd() * h, 20 + rnd() * 50, "rgba(60,84,52,A)", 0.22);
  });
}
// papan kayu (pintu, peti, bangku)
export function texPlanks({ size = 256, base = [92, 64, 42], n = 5, vertical = true, frame = false } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      const k = (rnd() - 0.5) * 24;
      g.fillStyle = rgb(base, k); g.fillRect(i * pw, 0, pw, h);
      g.strokeStyle = "rgba(30,18,10,0.35)"; g.lineWidth = 1;
      for (let l = 0; l < 6; l++) { g.beginPath(); const x0 = i * pw + rnd() * pw; g.moveTo(x0, 0); g.bezierCurveTo(x0 + (rnd() - 0.5) * 8, h * 0.3, x0 + (rnd() - 0.5) * 8, h * 0.7, x0 + (rnd() - 0.5) * 6, h); g.stroke(); }
      g.fillStyle = "rgba(20,12,6,0.7)"; g.fillRect(i * pw, 0, 2, h);
    }
    if (frame) {
      g.strokeStyle = "rgba(40,26,14,0.95)"; g.lineWidth = w * 0.09; g.strokeRect(0, 0, w, h);
      g.lineWidth = w * 0.07; g.beginPath(); g.moveTo(0, h); g.lineTo(w, 0); g.stroke();
    }
    noise(g, w, h, 3000, 0.12, false);
  });
}
// atap genteng batu (slate) / genteng tanah liat
export function texRoof({ size = 256, base = [58, 64, 78], rows = 8 } = {}) {
  return canvasTex(size, size, (g, w, h) => {
    const rh = h / rows, tw = w / 6;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * tw / 2;
      for (let c = -1; c <= 6; c++) {
        const k = (rnd() - 0.5) * 22;
        g.fillStyle = rgb(base, k); g.fillRect(c * tw + off + 1, r * rh, tw - 2, rh);
        g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(c * tw + off + 1, r * rh + rh - 3, tw - 2, 3);
      }
    }
    noise(g, w, h, 4000, 0.1); noise(g, w, h, 4000, 0.12, false);
  });
}
// dinding rumah kayu-plester (half-timber) / batu, 4 kolom x 4 lantai, tiap sel = 3 m x 3 m
export function texHouse({ stone = false, seed = 1 } = {}) {
  const lit = [];
  const color = canvasTex(512, 512, (g, w, h) => {
    const cs = 128;
    if (stone) {
      g.fillStyle = "#6f737c"; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) for (let x = ((y / 16) % 2) * 14 - 28; x < w; x += 28) { const k = (rnd() - 0.5) * 22; g.fillStyle = rgb([112, 116, 124], k); g.fillRect(x + 1, y + 1, 26, 14); }
    } else {
      g.fillStyle = "#cbbfa6"; g.fillRect(0, 0, w, h);
      noise(g, w, h, 20000, 0.12, false);
    }
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * cs, y = h - (row + 1) * cs;      // baris 0 = lantai dasar (bawah)
      if (!stone) {
        g.fillStyle = "#3b2a1e";
        g.fillRect(x, y, 10, cs); g.fillRect(x, y + cs - 10, cs, 10); g.fillRect(x, y, cs, 8);
        g.save(); g.strokeStyle = "#3b2a1e"; g.lineWidth = 8;
        if ((row + col) % 3 === 0) { g.beginPath(); g.moveTo(x + 8, y + cs - 10); g.lineTo(x + 40, y + 52); g.stroke(); g.beginPath(); g.moveTo(x + cs - 4, y + cs - 10); g.lineTo(x + cs - 36, y + 52); g.stroke(); }
        g.restore();
      }
      const door = row === 0 && col % 2 === 1;
      if (door) {
        g.fillStyle = "#2e2118"; g.fillRect(x + 40, y + 46, 48, 82);
        g.fillStyle = "#4a3424"; g.fillRect(x + 44, y + 50, 40, 78);
      } else {
        const on = rnd() < 0.24; if (on) lit.push([x + 38, y + 36, 52, 54]);
        g.fillStyle = "#2a2622"; g.fillRect(x + 34, y + 32, 60, 62);
        g.fillStyle = on ? "#f2b45e" : "#1a1d24"; g.fillRect(x + 38, y + 36, 52, 54);
        g.fillStyle = "#2a2622"; g.fillRect(x + 62, y + 36, 4, 54); g.fillRect(x + 38, y + 60, 52, 4);
        g.fillStyle = "#4b3a2c"; g.fillRect(x + 30, y + 94, 68, 6);
      }
    }
    for (let i = 0; i < 12; i++) blob(g, rnd() * w, rnd() * h, 30 + rnd() * 60, "rgba(40,40,40,A)", 0.18);
  });
  const emissive = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    for (const [x, y, ww, hh] of lit) {
      g.fillStyle = "#ffb35a"; g.fillRect(x, y, ww, hh);
      g.fillStyle = "#000"; g.fillRect(x + 24, y, 4, hh); g.fillRect(x, y + 24, ww, 4);
    }
  });
  return { color, emissive };
}
// batu tebing bergaris tegak
export function texRock() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#5d5a57"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = rnd() * w, k = (rnd() - 0.5) * 40; g.fillStyle = rgb([92, 88, 84], k); g.fillRect(x, 0, 3 + rnd() * 14, h); }
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(20,20,22,0.35)"; g.fillRect(rnd() * w, 0, 2 + rnd() * 3, h); }
    noise(g, w, h, 30000, 0.12); noise(g, w, h, 30000, 0.16, false);
    for (let i = 0; i < 18; i++) blob(g, rnd() * w, rnd() * h, 30 + rnd() * 70, "rgba(60,70,52,A)", 0.25);
  });
}
// atap tembaga hijau (katedral)
export function texCopper() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#4b8574"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = "rgba(20,50,40,0.45)"; g.fillRect(x, 0, 2, h); g.fillStyle = "rgba(190,230,210,0.12)"; g.fillRect(x + 2, 0, 2, h); }
    for (let i = 0; i < 40; i++) { const x = rnd() * w; const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(30,60,50,0)"); gr.addColorStop(1, "rgba(30,60,50,0.4)"); g.fillStyle = gr; g.fillRect(x, rnd() * h * 0.5, 3 + rnd() * 6, h); }
    noise(g, w, h, 4000, 0.1); noise(g, w, h, 4000, 0.1, false);
  });
}
// panji merah tua: bintang 8 di lingkaran, ujung bawah compang-camping
export function texBanner(seed = 7) {
  const r0 = R; R = rng(seed);
  const t = canvasTex(256, 768, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * 0.8);
    const pts = 10;
    for (let i = pts; i >= 0; i--) g.lineTo(i / pts * w, h * (0.8 + rnd() * 0.19));
    g.closePath(); g.save(); g.clip();
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "#4a1520"); gr.addColorStop(0.18, "#6f2433"); gr.addColorStop(0.82, "#6f2433"); gr.addColorStop(1, "#4a1520");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(180,120,110,0.5)"; g.lineWidth = 5; g.strokeRect(12, -10, w - 24, h);
    noise(g, w, h, 6000, 0.1, false);
    const cy = h * 0.28;
    g.strokeStyle = "rgba(214,182,176,0.85)"; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, cy, 72, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(222,192,186,0.9)"; g.beginPath();
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 16 : 64; g.lineTo(w / 2 + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
    g.closePath(); g.fill();
    for (let i = 0; i < 6; i++) blob(g, rnd() * w, h * 0.45 + rnd() * h * 0.4, 20 + rnd() * 34, "rgba(20,8,10,A)", 0.45);
    // lubang sobek kecil
    for (let i = 0; i < 2; i++) { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); const x = 40 + rnd() * (w - 80), y = h * (0.55 + rnd() * 0.2); g.ellipse(x, y, 6 + rnd() * 8, 10 + rnd() * 16, rnd(), 0, Math.PI * 2); g.fill(); g.restore(); }
    g.restore();
  });
  R = r0;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
export function texSoft(r = 255, g0 = 255, b = 255) {
  const t = canvasTex(128, 128, (g, w, h) => {
    for (let i = 0; i < 9; i++) blob(g, 32 + rnd() * 64, 32 + rnd() * 64, 20 + rnd() * 30, `rgba(${r},${g0},${b},A)`, 0.35);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/* ================= penggabung geometri (sedikit draw call) ================= */
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3();
export class Batch {
  constructor() { this.P = []; this.N = []; this.U = []; }
  // tambahkan geometri three.js; UV dibuat ulang dengan "box mapping" (skala tekstur sama di semua bagian)
  geo(src, m, s = 2, keepUV = false) {
    const g = src.index ? src.toNonIndexed() : src.clone();
    if (m) g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array, UV = g.attributes.uv ? g.attributes.uv.array : null;
    const su = Array.isArray(s) ? s[0] : s, sv = Array.isArray(s) ? s[1] : s;
    for (let i = 0; i < P.length; i += 9) {
      const ux = P[i + 3] - P[i], uy = P[i + 4] - P[i + 1], uz = P[i + 5] - P[i + 2];
      const vx = P[i + 6] - P[i], vy = P[i + 7] - P[i + 1], vz = P[i + 8] - P[i + 2];
      const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
      for (let k = 0; k < 3; k++) {
        const o = i + 3 * k, x = P[o], y = P[o + 1], z = P[o + 2];
        this.P.push(x, y, z); this.N.push(N[o], N[o + 1], N[o + 2]);
        if (keepUV && UV) { const j = (o / 3) * 2; this.U.push(UV[j], UV[j + 1]); }
        else if (ny >= nx && ny >= nz) this.U.push(x / su, z / sv);
        else if (nx >= nz) this.U.push(z / su, y / sv);
        else this.U.push(x / su, y / sv);
      }
    }
    g.dispose();
    return this;
  }
  tri(a, b, c, ua, ub, uc) {
    _n.subVectors(b, a).cross(_c.subVectors(c, a)).normalize();
    for (const [p, u] of [[a, ua], [b, ub], [c, uc]]) { this.P.push(p.x, p.y, p.z); this.N.push(_n.x, _n.y, _n.z); this.U.push(u[0], u[1]); }
    return this;
  }
  // a,b,c,d berlawanan arah jarum jam dilihat dari depan
  quad(a, b, c, d, ua = [0, 0], ub = [1, 0], uc = [1, 1], ud = [0, 1]) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); return this; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.U, 2));
    g.computeBoundingSphere();
    return g;
  }
}
export class Builder {
  constructor() { this.m = new Map(); }
  mat(key, material, cast = true, recv = true) { this.m.set(key, { material, batch: new Batch(), cast, recv }); return this; }
  b(key) { return this.m.get(key).batch; }
  add(key, geo, m, s, keepUV) { this.m.get(key).batch.geo(geo, m, s, keepUV); return this; }
  finish(parent) {
    for (const [k, o] of this.m) {
      if (!o.batch.P.length) continue;
      const mesh = new THREE.Mesh(o.batch.build(), o.material);
      mesh.castShadow = o.cast; mesh.receiveShadow = o.recv; mesh.name = k;
      parent.add(mesh);
    }
  }
}
export const lam = (o) => new THREE.MeshLambertMaterial(o);

/* ================= bentuk lengkung runcing (gothic) ================= */
export function archPath(w, spring, path = new THREE.Path(), x0 = 0, y0 = 0) {
  path.moveTo(x0 - w / 2, y0);
  path.lineTo(x0 - w / 2, y0 + spring);
  path.absarc(x0 + w / 2, y0 + spring, w, Math.PI, Math.PI * 2 / 3, true);
  path.absarc(x0 - w / 2, y0 + spring, w, Math.PI / 3, 0, true);
  path.lineTo(x0 + w / 2, y0);
  path.closePath();
  return path;
}
export function archShape(w, spring) { return archPath(w, spring, new THREE.Shape()); }
export const archHalf = (w, spring, yy) => yy <= spring ? w / 2 : Math.max(0, Math.sqrt(Math.max(0, w * w - (yy - spring) ** 2)) - w / 2);
export function frameWithArch(W2, H2, w, spring, depth) {
  const s = new THREE.Shape();
  s.moveTo(-W2 / 2, 0); s.lineTo(W2 / 2, 0); s.lineTo(W2 / 2, H2); s.lineTo(-W2 / 2, H2); s.closePath();
  s.holes.push(archPath(w, spring));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
}

/* ================= api (sprite + cahaya) ================= */
let FM = null;
function fireMats() {
  if (FM) return FM;
  const flame = canvasTex(128, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.72, 4, w / 2, h * 0.62, h * 0.55);
    gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.25, "rgba(255,200,90,0.95)"); gr.addColorStop(0.55, "rgba(255,110,30,0.55)"); gr.addColorStop(1, "rgba(255,60,10,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2, 0);
    g.bezierCurveTo(w * 0.85, h * 0.35, w * 0.95, h * 0.7, w / 2, h * 0.98);
    g.bezierCurveTo(w * 0.05, h * 0.7, w * 0.15, h * 0.35, w / 2, 0); g.fill();
  });
  const glow = canvasTex(128, 128, (g, w, h) => blob(g, w / 2, h / 2, w / 2, "rgba(255,140,60,A)", 0.9));
  for (const t of [flame, glow]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  FM = {
    fire: new THREE.SpriteMaterial({ map: flame, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    glow: new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }),
  };
  FM.fire.userData.keep = FM.glow.userData.keep = true;
  return FM;
}
export function makeFire(parent, pos, size, power = 0, dist = 11) {
  const m = fireMats();
  const f = { pos: pos.clone(), size, sprites: [], ph: rnd() * 10, power };
  for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(m.fire); s.center.set(0.5, 0.05); s.position.copy(pos); parent.add(s); f.sprites.push(s); }
  f.glow = new THREE.Sprite(m.glow); f.glow.position.copy(pos).add(V3(0, size * 0.4, 0)); f.glow.scale.setScalar(size * 4); parent.add(f.glow);
  if (power > 0) { f.light = new THREE.PointLight(0xff8a3c, power, dist, 1.6); f.light.position.copy(pos).add(V3(0, size * 0.6, 0)); parent.add(f.light); }
  return f;
}
export function updateFire(f, t) {
  const k = 0.85 + Math.sin(t * 11 + f.ph) * 0.07 + Math.sin(t * 23.7 + f.ph * 2) * 0.05;
  if (f.light) f.light.intensity = f.power * k;
  f.sprites.forEach((s, i) => {
    const w = f.size * (0.75 - i * 0.12) * (0.9 + Math.sin(t * (9 + i * 3) + f.ph + i) * 0.12);
    s.scale.set(w, w * 1.6 * (0.92 + Math.sin(t * (13 + i * 2) + i) * 0.1), 1);
    s.position.set(f.pos.x + Math.sin(t * 7 + i * 2 + f.ph) * f.size * 0.06, f.pos.y, f.pos.z + Math.cos(t * 6 + i) * f.size * 0.05);
  });
}
// obor dinding: penyangga besi + kayu + api. parent = grup yang +Z-nya menghadap keluar dari tembok
// B (opsional) = Builder level: besi & kayu digabung ke batch "iron"/"wood" (lebih sedikit draw call)
export function wallTorch(parent, x, y, z, power = 0, B = null) {
  const parts = [
    ["iron", new THREE.BoxGeometry(0.08, 0.32, 0.1), M4(x, y, z + 0.05)],
    ["iron", new THREE.BoxGeometry(0.05, 0.05, 0.28), M4(x, y - 0.08, z + 0.16)],
    ["wood", new THREE.CylinderGeometry(0.035, 0.025, 0.55, 8), M4(x, y + 0.18, z + 0.27, 0.3)],
    ["iron", new THREE.CylinderGeometry(0.075, 0.045, 0.12, 8), M4(x, y + 0.45, z + 0.35)],
  ];
  if (B) {
    parent.updateMatrix();
    for (const [k, g, m] of parts) B.add(k, g, parent.matrix.clone().multiply(m), 0.5);
  } else {
    const mats = { iron: lam({ color: 0x26282c }), wood: lam({ color: 0x4a3626 }) };
    for (const [k, g, m] of parts) { const o = new THREE.Mesh(g, mats[k]); o.applyMatrix4(m); parent.add(o); }
  }
  return makeFire(parent, V3(x, y + 0.5, z + 0.37), 0.32, power, 9);
}

/* ================= kain panji (simulasi Verlet) ================= */
// Ruang lokal kain: x = lebar, y ke bawah negatif (baris atas dipaku), z = keluar dari tembok.
export class Cloth {
  constructor({ w, h, nx = 7, ny = 13, wallZ = null, material, ph = 0, free = false, wind = 1, dir = [0, 1] }) {
    const dl = Math.hypot(dir[0], dir[1]) || 1;
    Object.assign(this, { w, h, nx, ny, wallZ, ph, free, wind, acc: 0, dx: dir[0] / dl, dz: dir[1] / dl });
    const N = nx * ny;
    this.p = new Float32Array(N * 3); this.o = new Float32Array(N * 3); this.pin = new Uint8Array(N);
    const z0 = wallZ === null ? 0 : wallZ + 0.002;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 3;
      this.p[k] = this.o[k] = (i / (nx - 1) - 0.5) * w;
      this.p[k + 1] = this.o[k + 1] = -j / (ny - 1) * h;
      this.p[k + 2] = this.o[k + 2] = z0;
      if (j === 0) this.pin[j * nx + i] = 1;
    }
    const C = [];
    const link = (a, b) => { const dx = this.p[a * 3] - this.p[b * 3], dy = this.p[a * 3 + 1] - this.p[b * 3 + 1]; C.push(a, b, Math.hypot(dx, dy)); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (i < nx - 1) link(k, k + 1);
      if (j < ny - 1) link(k, k + nx);
      if (i < nx - 1 && j < ny - 1) { link(k, k + nx + 1); link(k + 1, k + nx); }
      if (i < nx - 2) link(k, k + 2);
      if (j < ny - 2) link(k, k + 2 * nx);
    }
    this.c = new Float32Array(C);
    this.geo = new THREE.PlaneGeometry(w, h, nx - 1, ny - 1);
    this.geo.translate(0, -h / 2, 0);
    this.mesh = new THREE.Mesh(this.geo, material);
    this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.userData.dynamic = true;
    this.sync();
  }
  gust(t) {
    const ph = this.ph;
    const g = (0.5 + 0.5 * Math.sin(t * 0.83 + ph)) * (0.55 + 0.45 * Math.sin(t * 0.31 + ph * 1.7));
    return Math.pow(g, 1.6);
  }
  step(dt, t) {
    this.acc += Math.min(dt, 0.1);
    const H = 1 / 60;
    while (this.acc >= H) { this.acc -= H; this.sub(H, t); t += H; }
    this.sync();
  }
  sub(dt, t) {
    const { p, o, pin, nx, ny, w, h } = this, dt2 = dt * dt, G = this.gust(t) * this.wind;
    for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, q = k * 3;
      const x = p[q], y = p[q + 1], z = p[q + 2];
      const depth = -y / h;                                     // 0 di atas, 1 di bawah
      const wave = 0.5 + 0.5 * Math.sin(t * 4.6 - y * 3.1 + x * 2.3 + this.ph);
      let ax, ay, az;
      if (this.free) {      // panji di tiang: angin dari satu arah (dx,dz) + kibaran ke samping
        const along = (1.6 + 7.5 * G * wave) * (0.35 + depth);
        const side = 2.2 * Math.sin(t * 1.7 + this.ph + y * 0.8) * (0.3 + G) * (0.3 + depth);
        ax = this.dx * along + this.dz * side;
        az = this.dz * along - this.dx * side + 0.9 * Math.sin(t * 3.1 + x * 2 + this.ph) * depth;
        ay = 1.2 * G * depth;
      } else {              // panji di tembok: angin sesekali mengangkat, lalu jatuh dan menempel lagi ke tembok
        az = -1.4 + 11 * G * wave * depth;
        ax = 3.2 * G * Math.sin(t * 1.3 + this.ph + y) * depth;
        ay = 2.0 * G * depth;
      }
      const vx = (x - o[q]) * 0.985, vy = (y - o[q + 1]) * 0.985, vz = (z - o[q + 2]) * 0.985;
      o[q] = x; o[q + 1] = y; o[q + 2] = z;
      p[q] = x + vx + ax * dt2; p[q + 1] = y + vy + (ay - 9.8) * dt2; p[q + 2] = z + vz + az * dt2;
    }
    const C = this.c;
    for (let it = 0; it < 5; it++) {
      for (let m = 0; m < C.length; m += 3) {
        const a = C[m] * 3, b = C[m + 1] * 3, rest = C[m + 2];
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        const diff = (d - rest) / d;
        const pa = pin[C[m]], pb = pin[C[m + 1]];
        if (pa && pb) continue;
        const sa = pa ? 0 : pb ? 1 : 0.5, sb = pb ? 0 : pa ? 1 : 0.5;
        p[a] += dx * diff * sa; p[a + 1] += dy * diff * sa; p[a + 2] += dz * diff * sa;
        p[b] -= dx * diff * sb; p[b + 1] -= dy * diff * sb; p[b + 2] -= dz * diff * sb;
      }
      if (this.wallZ !== null) {
        // tabrakan dengan tembok: kain berhenti tepat di permukaan, tidak menembus
        const zw = this.wallZ;
        for (let k = nx; k < nx * ny; k++) {
          const q = k * 3;
          if (p[q + 2] < zw) {
            p[q + 2] = zw;
            o[q + 2] = zw;                                  // hilangkan pantulan
            o[q] += (p[q] - o[q]) * 0.35; o[q + 1] += (p[q + 1] - o[q + 1]) * 0.35;   // gesekan dengan tembok
          }
        }
      }
    }
  }
  sync() {
    this.geo.attributes.position.array.set(this.p);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
}
// panji tembok lengkap: tongkat penggantung + kain. parent = grup tembok (+Z keluar dari tembok)
let bannerTexCache = null;
export function wallBanner(parent, x, y, z, w, h, opt = {}) {
  if (!bannerTexCache) bannerTexCache = texBanner(11);
  const mat = new THREE.MeshLambertMaterial({ map: bannerTexCache, side: THREE.DoubleSide, alphaTest: 0.5 });
  const G = new THREE.Group(); G.position.set(x, y, z); parent.add(G);
  const wz = opt.wallZ ?? 0;
  // tongkat penggantung: di tembok dipasang 6 cm di depan permukaan; di tiang, kain membungkus tongkat
  const rodZ = opt.free ? 0 : wz + 0.06;
  const parts = [["iron", new THREE.CylinderGeometry(0.025, 0.025, w + 0.16, 6), M4(0, 0.02, rodZ, 0, 0, Math.PI / 2)]];
  for (const s of [-1, 1]) {
    if (!opt.free) parts.push(["iron", new THREE.BoxGeometry(0.04, 0.04, 0.1), M4(s * (w / 2 + 0.04), 0.02, wz + 0.03)]);
    parts.push(["iron", new THREE.SphereGeometry(0.035, 8, 6), M4(s * (w / 2 + 0.09), 0.02, rodZ)]);
  }
  if (opt.B) {
    parent.updateMatrix();
    const base = parent.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    for (const [k, g, m] of parts) opt.B.add(k, g, base.clone().multiply(m), 0.5);
  } else {
    const iron = lam({ color: 0x2a2c31 });
    for (const [, g, m] of parts) { const o = new THREE.Mesh(g, iron); o.applyMatrix4(m); o.castShadow = true; G.add(o); }
  }
  const cloth = new Cloth({ w, h, wallZ: opt.free ? null : wz + 0.02, material: mat, ph: opt.ph ?? rnd() * 10, free: !!opt.free, wind: opt.wind ?? 1, nx: opt.nx || 7, ny: opt.ny || 13, dir: opt.dir || [0, 1] });
  G.add(cloth.mesh);
  return cloth;
}

/* ================= lingkaran sihir: menyala pelan lalu redup pelan ================= */
function glyph(g, x, y, s, r) {
  // huruf rune acak dari garis lurus
  g.beginPath();
  g.moveTo(x, y - s / 2); g.lineTo(x, y + s / 2);
  const n = 1 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const yy = y - s / 2 + r() * s, d = r() < 0.5 ? -1 : 1, len = s * (0.3 + r() * 0.35);
    g.moveTo(x, yy); g.lineTo(x + d * len * 0.8, yy + (r() < 0.5 ? -1 : 1) * len * 0.6);
  }
  if (r() < 0.3) { g.moveTo(x - s * 0.3, y); g.lineTo(x + s * 0.3, y); }
  g.stroke();
}
function circleTex(layer) {
  const r = rng(layer === 0 ? 91 : 57);
  const t = canvasTex(1024, 1024, (g, w, h) => {
    const C = w / 2, U = w * 0.48;
    g.translate(C, C);
    g.strokeStyle = "rgba(240,232,255,0.95)"; g.lineCap = "round";
    g.shadowColor = "rgba(190,160,255,0.9)"; g.shadowBlur = 14;
    const ring = (rr, lw) => { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rr * U, 0, Math.PI * 2); g.stroke(); };
    const band = (r0, r1, n, size) => {
      g.lineWidth = 3;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        g.save(); g.rotate(a); glyph(g, 0, -(r0 + r1) / 2 * U, size * U, r); g.restore();
      }
    };
    const star = (rr, n, step, lw) => {
      g.lineWidth = lw; g.beginPath();
      for (let i = 0; i <= n; i++) { const a = (i * step) / n * Math.PI * 2 - Math.PI / 2; const x = Math.cos(a) * rr * U, y = Math.sin(a) * rr * U; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    };
    if (layer === 0) {          // lapisan luar
      ring(1.0, 7); ring(0.955, 3.5);
      band(0.955, 0.86, 56, 0.06);
      ring(0.86, 3.5); ring(0.835, 2);
      star(0.835, 7, 3, 3);
      g.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(Math.cos(a) * 0.835 * U, Math.sin(a) * 0.835 * U, 0.03 * U, 0, Math.PI * 2); g.stroke(); }
    } else {                    // lapisan dalam
      ring(0.62, 5); ring(0.595, 2.5);
      band(0.595, 0.52, 40, 0.05);
      ring(0.52, 3);
      star(0.52, 5, 2, 4);
      ring(0.2, 3); ring(0.06, 2.5);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
let CT = null;
export function magicCircle(parent, x, z, radius, { phase = 0, period = 7, light = true, color = 0xd8ccff } = {}) {
  if (!CT) { CT = [circleTex(0), circleTex(1)]; }
  const G = new THREE.Group(); G.position.set(x, 0, z); parent.add(G);
  const mk = (tex, y) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2;
    const spin = new THREE.Group(); spin.add(m); G.add(spin); m.userData.dynamic = true;
    m.material.map = tex; m.material.userData.keepMap = true;
    return { spin, mat: m.material };
  };
  const outer = mk(CT[0], 0.025), inner = mk(CT[1], 0.03);
  // tirai cahaya tipis naik dari tepi lingkaran
  const veilTex = canvasTex(256, 128, (g, w, h) => {
    for (let i = 0; i < 40; i++) {
      const x = rnd() * w, ww = 3 + rnd() * 14;
      const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, `rgba(220,205,255,${0.25 + rnd() * 0.4})`); gr.addColorStop(0.6 + rnd() * 0.3, "rgba(200,180,255,0)");
      g.fillStyle = gr; g.fillRect(x, 0, ww, h);
    }
  });
  veilTex.wrapT = THREE.ClampToEdgeWrapping;
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.99, radius * 0.99, radius * 0.55, 48, 1, true),
    new THREE.MeshBasicMaterial({ map: veilTex, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  veil.position.y = radius * 0.275; G.add(veil);
  // butiran cahaya kecil yang naik
  const glowT = canvasTex(64, 64, (g, w, h) => blob(g, w / 2, h / 2, w / 2, "rgba(225,210,255,A)", 1));
  glowT.wrapS = glowT.wrapT = THREE.ClampToEdgeWrapping;
  const NM = 22, mp = new Float32Array(NM * 3), mc = new Float32Array(NM * 3), mv = new Float32Array(NM);
  for (let i = 0; i < NM; i++) {
    const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * radius * 0.95;
    mp[i * 3] = Math.cos(a) * rr; mp[i * 3 + 1] = rnd() * 2.4; mp[i * 3 + 2] = Math.sin(a) * rr; mv[i] = 0.2 + rnd() * 0.35;
  }
  const mg = new THREE.BufferGeometry();
  mg.setAttribute("position", new THREE.BufferAttribute(mp, 3)); mg.setAttribute("color", new THREE.BufferAttribute(mc, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: glowT, size: 0.13, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  motes.frustumCulled = false; G.add(motes);
  const mcol = new THREE.Color(color);
  let L = null;
  if (light) { L = new THREE.PointLight(0xb79cff, 0, radius * 2.6, 2); L.position.y = 1.1; G.add(L); }
  const obj = {
    group: G, x, z, radius, glow: 0,
    update(t, dt) {
      const p = 0.5 - 0.5 * Math.cos((t + phase) / period * Math.PI * 2);   // 0..1 perlahan
      const e = p * p * (3 - 2 * p);
      obj.glow = e;
      outer.mat.opacity = 0.14 + 0.86 * e;
      inner.mat.opacity = 0.18 + 0.82 * Math.pow(e, 1.3);
      outer.spin.rotation.y = t * 0.05;
      inner.spin.rotation.y = -t * 0.08;
      veil.material.opacity = 0.05 + 0.4 * e;
      veil.material.map.offset.x = t * 0.01;
      for (let i = 0; i < NM; i++) {
        let y = mp[i * 3 + 1] + mv[i] * dt; if (y > 2.6) y = 0.05; mp[i * 3 + 1] = y;
        const k = e * Math.min(1, (2.6 - y) / 1.2, y / 0.3) * 0.95;
        mc[i * 3] = mcol.r * k; mc[i * 3 + 1] = mcol.g * k; mc[i * 3 + 2] = mcol.b * k;
      }
      mg.attributes.position.needsUpdate = true; mg.attributes.color.needsUpdate = true;
      if (L) L.intensity = 7 * e;
    }
  };
  return obj;
}

/* ================= kabut tanah ================= */
let MT = null;
export function mist(parent, spots, { opacity = 0.16, size = 9 } = {}) {
  if (!MT) MT = texSoft(200, 206, 220);
  const list = [];
  for (const [x, y, z] of spots) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: MT, transparent: true, depthWrite: false, opacity, fog: true }));
    s.position.set(x, y, z); s.scale.set(size * (0.8 + rnd() * 0.5), size * 0.35, 1);
    s.userData = { x, z, ph: rnd() * 10 }; s.renderOrder = 3; s.material.userData.keepMap = true;
    parent.add(s); list.push(s);
  }
  return {
    update(t) { for (const s of list) { s.position.x = s.userData.x + Math.sin(t * 0.07 + s.userData.ph) * 1.6; s.position.z = s.userData.z + Math.cos(t * 0.05 + s.userData.ph) * 0.8; } }
  };
}

/* ================= properti ================= */
// rak senjata: kayu + pedang + tombak. Dipasang lewat Builder (kunci "wood" & "iron")
export function weaponRack(B, x, z, rotY, len = 2.2) {
  const m = (lx, ly, lz, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeTranslation(x, 0, z).multiply(M4(0, 0, 0, 0, rotY, 0)).multiply(M4(lx, ly, lz, rx, ry, rz));
  for (const s of [-1, 1]) {
    B.add("wood", new THREE.BoxGeometry(0.1, 1.25, 0.1), m(s * len / 2, 0.62, 0.18, -0.28));
    B.add("wood", new THREE.BoxGeometry(0.1, 1.25, 0.1), m(s * len / 2, 0.62, -0.18, 0.28));
  }
  B.add("wood", new THREE.BoxGeometry(len + 0.2, 0.08, 0.08), m(0, 1.12, 0));
  B.add("wood", new THREE.BoxGeometry(len + 0.1, 0.06, 0.06), m(0, 0.35, 0.3));
  const n = Math.max(3, Math.round(len / 0.38));
  for (let i = 0; i < n; i++) {
    const lx = -len / 2 + 0.25 + i * (len - 0.5) / (n - 1), lean = 0.22;
    if (i % 3 === 2) {     // tombak
      B.add("wood", new THREE.CylinderGeometry(0.022, 0.022, 2.0, 6), m(lx, 1.0, 0.12, -lean));
      B.add("iron", new THREE.ConeGeometry(0.045, 0.24, 4), m(lx, 2.07, -0.12, -lean));
    } else {               // pedang
      B.add("iron", new THREE.BoxGeometry(0.06, 0.95, 0.012), m(lx, 0.74, 0.2, -lean));
      B.add("iron", new THREE.BoxGeometry(0.22, 0.03, 0.05), m(lx, 1.22, 0.07, -lean));
      B.add("wood", new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), m(lx, 1.34, 0.04, -lean));
    }
  }
}
export function crate(B, x, y, z, s = 1, rotY = 0) {
  B.add("crate", new THREE.BoxGeometry(s, s, s), M4(x, y + s / 2, z, 0, rotY, 0), s, true);
}
export function barrel(B, x, z, rotY = 0) {
  B.add("wood", new THREE.CylinderGeometry(0.34, 0.3, 0.95, 12), M4(x, 0.475, z, 0, rotY, 0), 0.6);
  for (const y of [0.15, 0.8]) B.add("iron", new THREE.CylinderGeometry(0.345, 0.345, 0.05, 12, 1, true), M4(x, y, z));
}
export function rubble(B, x, z, n = 7, spread = 1.2) {
  for (let i = 0; i < n; i++) {
    const s = 0.18 + rnd() * 0.3;
    B.add("stone", new THREE.DodecahedronGeometry(s, 0), M4(x + (rnd() - 0.5) * spread, s * 0.5, z + (rnd() - 0.5) * spread * 0.6, rnd() * 3, rnd() * 3, rnd() * 3, 1, 0.6 + rnd() * 0.4, 1), 1);
  }
}

/* ================= boneka latihan ================= */
export function makeDummy(type = "straw") {
  const g = new THREE.Group();
  const pivot = new THREE.Group(); g.add(pivot);
  const wood = lam({ color: 0x5b4330 });
  const straw = lam({ color: 0xb59559 });
  const mats = [wood, straw];
  const mk = (geo, m, px, py, pz, parent = pivot) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; parent.add(o); return o; };
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.16), wood); base1.position.y = 0.05; g.add(base1);
  const base2 = base1.clone(); base2.rotation.y = Math.PI / 2; g.add(base2);
  if (type === "armor") {
    const metal = new THREE.MeshPhongMaterial({ color: 0x6e5a4a, specular: 0x7a6a5a, shininess: 38 });
    const dark = new THREE.MeshPhongMaterial({ color: 0x3e342e, specular: 0x554a40, shininess: 30 });
    mats.push(metal, dark);
    mk(new THREE.CylinderGeometry(0.055, 0.065, 1.9, 8), wood, 0, 0.95, 0);
    // rok jerami
    const skirt = mk(new THREE.CylinderGeometry(0.2, 0.34, 0.5, 14, 1, true), straw, 0, 0.95, 0); skirt.material = straw;
    // badan jerami + pelindung dada
    mk(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 12), straw, 0, 1.38, 0);
    const chest = mk(new THREE.SphereGeometry(0.27, 14, 10, 0, Math.PI * 2, Math.PI * 0.18, Math.PI * 0.55), metal, 0, 1.38, 0.02); chest.scale.set(1, 1.25, 0.82);
    for (const s of [-1, 1]) { const pa = mk(new THREE.SphereGeometry(0.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), metal, s * 0.3, 1.6, 0); pa.rotation.z = -s * 0.5; }
    const belt = mk(new THREE.TorusGeometry(0.215, 0.025, 6, 16), dark, 0, 1.13, 0); belt.rotation.x = Math.PI / 2;
    // lengan palang
    const arm = mk(new THREE.CylinderGeometry(0.035, 0.035, 1.05, 6), wood, 0, 1.55, 0); arm.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) mk(new THREE.CylinderGeometry(0.07, 0.06, 0.28, 8), straw, s * 0.5, 1.55, 0).rotation.z = Math.PI / 2;
    // kepala + helm
    mk(new THREE.SphereGeometry(0.14, 12, 10), straw, 0, 1.86, 0);
    mk(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), metal, 0, 1.87, 0);
    const brim = mk(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 14, 1, true), metal, 0, 1.82, 0);
    const slit = mk(new THREE.BoxGeometry(0.2, 0.025, 0.02), dark, 0, 1.85, 0.165); void brim; void slit;
    return { g, pivot, mats, vx: 0, vz: 0, ax: 0, az: 0, flash: 0, hits: 0, r: 0.4, type };
  }
  const sack = lam({ color: 0x9c7f55 }), rope = lam({ color: 0x4a3a28 }), red = lam({ color: 0x8a2a2a });
  mats.push(sack);
  mk(new THREE.CylinderGeometry(0.05, 0.06, 1.75, 8), wood, 0, 0.88, 0);
  mk(new THREE.CylinderGeometry(0.21, 0.24, 0.66, 12), straw, 0, 1.18, 0);
  for (const yy of [0.93, 1.18, 1.42]) { const b = mk(new THREE.TorusGeometry(0.222, 0.018, 6, 16), rope, 0, yy, 0); b.rotation.x = Math.PI / 2; }
  const arm = mk(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6), wood, 0, 1.38, 0); arm.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.07, 8, 6), straw, s * 0.5, 1.38, 0);
  mk(new THREE.SphereGeometry(0.15, 14, 10), sack, 0, 1.68, 0);
  mk(new THREE.CircleGeometry(0.1, 20), red, 0, 1.2, 0.243);
  mk(new THREE.CircleGeometry(0.05, 16), lam({ color: 0xe8dcc0 }), 0, 1.2, 0.245);
  return { g, pivot, mats, vx: 0, vz: 0, ax: 0, az: 0, flash: 0, hits: 0, r: 0.35, type };
}

/* ================= gabungkan mesh diam per bahan (draw call jauh lebih sedikit di HP) ================= */
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map(), victims = [];
  root.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.dynamic) return;
    if (o.material.transparent || !o.geometry.attributes.normal) return;
    let p = o.parent, dyn = false; while (p && p !== root) { if (p.userData.dynamic) dyn = true; p = p.parent; }
    if (dyn) return;
    const key = o.material.uuid + (o.castShadow ? "c" : "") + (o.receiveShadow ? "r" : "");
    let g = groups.get(key);
    if (!g) { g = { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, batch: new Batch() }; groups.set(key, g); }
    g.batch.geo(o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), 1, true);
    victims.push(o);
  });
  for (const o of victims) { o.parent.remove(o); o.geometry.dispose(); }
  for (const g of groups.values()) {
    const mesh = new THREE.Mesh(g.batch.build(), g.mat);
    mesh.castShadow = g.cast; mesh.receiveShadow = g.recv; mesh.name = "gabungan";
    root.add(mesh);
  }
  return victims.length;
}

/* ================= bersihkan memori saat ganti arena ================= */
export function disposeTree(root) {
  root.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (m.userData && m.userData.keep) continue;
      for (const k of ["map", "emissiveMap", "alphaMap"]) if (m[k] && !(m.userData && m.userData.keepMap) && m[k] !== bannerTexCache) m[k].dispose();
      m.dispose();
    }
  });
}

/* ================= pintu keluar ke Ruang Pelatihan =================
   Pintu kayu ganda di lengkung batu, menempel di tembok (+Z lokal = ke arah halaman).
   Tertutup selama bermain; saat keluar daun pintu terbuka ke arah halaman dan aula
   Ruang Pelatihan (gambar halaman game) terlihat di baliknya. */
let ruangTex = null;
function ruangPelatihanTex() {
  if (!ruangTex) {
    ruangTex = new THREE.TextureLoader().load(new URL("./ruang_pelatihan.jpg", import.meta.url).href);
    ruangTex.colorSpace = THREE.SRGBColorSpace;
  }
  return ruangTex;
}
const signTexCache = {};
function signTex(text) {
  if (signTexCache[text]) return signTexCache[text];
  const t = canvasTex(512, 112, (g, w, h) => {
    g.fillStyle = "#2c2119"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.08})`; g.fillRect(0, rnd() * h, w, 1 + rnd() * 2); }
    g.strokeStyle = "#b8955a"; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, h - 14);
    g.strokeStyle = "rgba(184,149,90,0.45)"; g.lineWidth = 2; g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = "#e9cf94"; g.font = "bold 50px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 4; g.fillText(text, w / 2, h / 2 + 3);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1, 1);
  signTexCache[text] = t;
  return t;
}
let markerTex = null;
function doorMarkerTex() {
  if (markerTex) return markerTex;
  markerTex = canvasTex(256, 256, (g, w, h) => {
    const c = w / 2;
    g.clearRect(0, 0, w, h);
    const rg = g.createRadialGradient(c, c, 20, c, c, c);
    rg.addColorStop(0, "rgba(190,170,255,0.0)"); rg.addColorStop(0.55, "rgba(170,150,255,0.18)"); rg.addColorStop(0.82, "rgba(200,185,255,0.55)"); rg.addColorStop(0.9, "rgba(200,185,255,0.15)"); rg.addColorStop(1, "rgba(200,185,255,0)");
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(225,215,255,0.8)"; g.lineWidth = 2;
    g.beginPath(); g.arc(c, c, c * 0.72, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.6, c + Math.sin(a) * c * 0.6); g.lineTo(c + Math.cos(a) * c * 0.68, c + Math.sin(a) * c * 0.68); g.stroke(); }
  });
  markerTex.wrapS = markerTex.wrapT = THREE.ClampToEdgeWrapping; markerTex.repeat.set(1, 1);
  return markerTex;
}
function leafShape(W, spring, side) {   // separuh lengkung; side -1 = daun kiri, +1 = daun kanan
  const s = new THREE.Shape(), apex = spring + W * Math.sin(Math.PI / 3), N = 12;
  s.moveTo(0, 0); s.lineTo(side * W / 2, 0); s.lineTo(side * W / 2, spring);
  for (let i = 1; i <= N; i++) { const y = spring + (apex - spring) * i / N; s.lineTo(side * archHalf(W, spring, y), y); }
  s.lineTo(0, apex); s.closePath();
  return s;
}
export function exitDoor(parent, { x = 0, w = 2.0, spring = 2.3, frameW = 3.2, frameH = 4.4, depth = 0.36, frameMat, sign = "RUANG PELATIHAN", signY = null, signW = 1.7, viewZ = 0.05 } = {}) {
  const root = new THREE.Group(); root.position.x = x; parent.add(root);
  const apex = spring + w * Math.sin(Math.PI / 3);
  const fm = frameMat || lam({ color: 0x8c949f });
  const fr = new THREE.Mesh(frameWithArch(frameW, frameH, w, spring, depth), fm); fr.castShadow = fr.receiveShadow = true; root.add(fr);
  const step = new THREE.Mesh(new THREE.BoxGeometry(frameW - 0.3, 0.14, 0.7), fm); step.position.set(0, 0.07, depth + 0.3); step.receiveShadow = true; root.add(step);

  // aula Ruang Pelatihan di balik pintu (tidak kena kabut, selalu terang)
  const vg = new THREE.ShapeGeometry(archShape(w, spring), 12);
  const vuv = vg.attributes.uv, vp = vg.attributes.position;
  for (let i = 0; i < vuv.count; i++) vuv.setXY(i, (vp.getX(i) + w / 2) / w, vp.getY(i) / apex);
  const vm = new THREE.MeshBasicMaterial({ map: ruangPelatihanTex(), fog: false });
  vm.userData.keepMap = true;
  const view = new THREE.Mesh(vg, vm); view.position.z = viewZ; view.userData.dynamic = true; root.add(view);

  // daun pintu ganda di muka lengkung, membuka ke arah halaman
  const W = w + 0.12, wApex = spring + W * Math.sin(Math.PI / 3);
  const planks = texPlanks({ base: [92, 63, 41], n: 4 }); planks.wrapS = planks.wrapT = THREE.ClampToEdgeWrapping;
  const wood = lam({ map: planks }), iron = lam({ color: 0x24262a });
  const leaves = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * W / 2, 0, depth + 0.005); root.add(pivot);
    const g = new THREE.ExtrudeGeometry(leafShape(W, spring, side), { depth: 0.07, bevelEnabled: false, curveSegments: 6 });
    const uv = g.attributes.uv, ps = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + W / 2) / W, ps.getY(i) / wApex);
    const leaf = new THREE.Mesh(g, wood); leaf.position.x = -side * W / 2; leaf.castShadow = true; leaf.receiveShadow = true; pivot.add(leaf);
    for (const y of [0.55, Math.min(spring, 2.0)]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.14, 0.07, 0.03), iron);
      band.position.set(-side * (W / 4 + 0.02), y, 0.085); pivot.add(band);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.017, 6, 16), iron); ring.position.set(-side * (W / 2 - 0.22), Math.min(1.25, spring * 0.6), 0.1); pivot.add(ring);
    pivot.traverse(o => { if (o.isMesh) o.userData.dynamic = true; });
    leaves.push({ pivot, side });
  }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.05, apex - 0.1, 0.02), iron); seam.position.set(0, (apex - 0.1) / 2, depth + 0.085); seam.userData.dynamic = true; root.add(seam);

  // papan nama di atas lengkung
  if (sign) {
    const sh = signW * 112 / 512;
    const sm = new THREE.MeshLambertMaterial({ map: signTex(sign) }); sm.userData.keepMap = true;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(signW, sh, 0.06), [lam({ color: 0x2c2119 }), lam({ color: 0x2c2119 }), lam({ color: 0x2c2119 }), lam({ color: 0x2c2119 }), sm, lam({ color: 0x2c2119 })]);
    plate.position.set(0, signY == null ? apex + (frameH - apex) / 2 : signY, depth + 0.04); root.add(plate);
  }

  // lingkaran bercahaya di lantai depan pintu: tempat berdiri untuk keluar
  const mk = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: doorMarkerTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  mk.material.userData.keepMap = true;
  mk.rotation.x = -Math.PI / 2; mk.position.set(0, 0.025, depth + 1.35); mk.renderOrder = 2; root.add(mk);

  let openK = 0;
  return {
    root, apex, markerZ: depth + 1.35,
    setOpen(k) {
      openK = Math.max(0, Math.min(1, k));
      const e = openK * openK * (3 - 2 * openK);
      for (const l of leaves) l.pivot.rotation.y = l.side * e * 1.7;   // kiri: putar negatif, kanan: positif -> keduanya ke arah halaman
      seam.visible = openK < 0.02;
    },
    update(t, near) {
      mk.material.opacity = (near ? 0.85 : 0.45) + Math.sin(t * 2.2) * (near ? 0.15 : 0.12);
    },
  };
}
