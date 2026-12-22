/* ============================================
   ACCURANT STAGE - PRATINJAU.JS
   Muridmu dalam 3D di Kamar, berdiri di atas batu melayang (sisi kanan layar).
   - geser      : memutar murid
   - ketuk murid: gerakan sihir
   - ‹ ›        : ganti murid yang dipakai (hanya yang dimiliki)
   Memakai model & mesin 3D yang sama dengan arena (arena3d/hero.js, three.js).
   Dimuat saat Kamar dibuka dan dilepas lagi saat Kamar ditutup, supaya memori
   HP kosong untuk arena. Kalau HP tidak mendukung 3D: tampil potret biasa.
   Gaya: css/pratinjau.css.
   ============================================ */

let pjScene = null;   // { setMurid, dispose } selama Kamar terbuka
let pjLoad = null;    // pemuatan three.js (sekali saja)

function pratinjauNode() { // dipanggil renderKamar (v22.js)
  if (pjScene) { pjScene.dispose(); pjScene = null; }
  const m = rtMurid(); // realtime.js
  const box = v20El("aside", "pj"); // v20.js
  const view = v20El("div", "pj-view");
  const img = new Image(); // tampil sampai model 3D siap
  img.src = rtCharOf(m).image; img.alt = ""; img.className = "pj-potret";
  view.appendChild(img);
  box.appendChild(view);

  const plat = v20El("div", "pj-plat");
  const punya = rtMuridList().filter(function (x) { return isMuridOwned(x.id); }); // unlocks.js
  const nama = v20El("div", "pj-nama");
  const isi = function (x) {
    box.style.setProperty("--mc", x.warna);
    nama.innerHTML = "";
    nama.appendChild(v20El("b", "", x.nama));
    nama.appendChild(v20El("span", "", x.sihir));
    img.src = rtCharOf(x).image;
  };
  const ganti = function (d) {
    const i = punya.findIndex(function (x) { return x.id === rtMuridId(); });
    const x = punya[(i + d + punya.length) % punya.length];
    rtSetMurid(x.id);
    isi(x);
    if (pjScene) pjScene.setMurid(x, true);
  };
  const kiri = v22Btn("pj-nav", "‹", function () { ganti(-1); }), kanan = v22Btn("pj-nav", "›", function () { ganti(1); }); // v22.js
  kiri.setAttribute("aria-label", "Murid sebelumnya"); kanan.setAttribute("aria-label", "Murid berikutnya");
  if (punya.length > 1) plat.appendChild(kiri);
  plat.appendChild(nama);
  if (punya.length > 1) plat.appendChild(kanan);
  box.appendChild(plat);
  isi(m);

  if (!pjLoad) pjLoad = Promise.all([import("../arena3d/three.module.js"), import("../arena3d/hero.js")]);
  pjLoad.then(function (mod) {
    if (!view.isConnected || document.getElementById("kamar-screen").classList.contains("hidden")) return;
    pjScene = pjBuild(mod[0], mod[1].buildHero, view);
    pjScene.setMurid(rtMurid(), false);
    box.classList.add("siap");
  }).catch(function (e) { pjLoad = null; console.warn("Pratinjau 3D tidak tersedia:", e); });
  return box;
}

function pjBuild(THREE, buildHero, view) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  view.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 40);

  // cahaya: lilin hangat dari meja (kiri), langit dingin dari jendela, cahaya sihir dari bawah
  scene.add(new THREE.HemisphereLight(0xb9c4dc, 0x4a3524, 1.0));
  const key = new THREE.DirectionalLight(0xffdcae, 1.3); key.position.set(-2.4, 2.6, 3.4); scene.add(key);
  const magic = new THREE.PointLight(0xffffff, 3, 5, 1.6); magic.position.set(0, 0.35, 0.9); scene.add(magic);

  /* batu melayang: bongkah bersudut, atas rata, bawah meruncing */
  const stage = new THREE.Group(); scene.add(stage);
  let seed = 7; const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const batu = function (r, h, seg, rings) {
    const pos = [], idx = [], jit = [];
    for (let k = 0; k < seg; k++) jit.push(0.88 + rnd() * 0.24);
    for (let j = 0; j <= rings; j++) for (let k = 0; k < seg; k++) {
      const t = j / rings, a = k / seg * Math.PI * 2;
      const rr = r * jit[k] * (j === 0 ? 0.93 : (1 - Math.pow(t, 1.7) * 0.86) * (0.9 + rnd() * 0.2));
      pos.push(Math.cos(a) * rr, j === 0 ? 0 : -h * (t * 0.98 + 0.02) + (rnd() - 0.5) * h * 0.09, Math.sin(a) * rr);
    }
    const top = pos.length / 3; pos.push(0, 0, 0); const bot = top + 1; pos.push(0, -h * 1.08, 0);
    for (let k = 0; k < seg; k++) {
      const n = (k + 1) % seg;
      idx.push(top, n, k);
      for (let j = 0; j < rings; j++) { const a = j * seg + k, b = j * seg + n, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
      idx.push(rings * seg + k, rings * seg + n, bot);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose(); return f;
  };
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x77736f, roughness: 0.95, flatShading: true });
  const rock = new THREE.Mesh(batu(0.86, 0.72, 13, 4), rockMat); stage.add(rock);
  const serpih = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(batu(0.07 + rnd() * 0.07, 0.14 + rnd() * 0.1, 7, 2), rockMat);
    const a = i / 6 * Math.PI * 2 + rnd(); s.position.set(Math.cos(a) * (0.95 + rnd() * 0.2), -0.35 - rnd() * 0.4, Math.sin(a) * (0.7 + rnd() * 0.3));
    s.userData = { y: s.position.y, p: rnd() * 6 }; stage.add(s); serpih.push(s);
  }

  /* lingkaran sihir di permukaan batu + butir cahaya yang naik */
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d"); g.translate(128, 128); g.strokeStyle = "#fff"; g.lineWidth = 3;
  [118, 104, 58].forEach(function (r) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); });
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * Math.PI * 2); g.beginPath(); g.moveTo(0, -104); g.lineTo(0, i % 3 ? -110 : -118); g.stroke(); g.restore(); }
  for (let q = 0; q < 2; q++) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = (i / 3 + q / 6) * Math.PI * 2; g.lineTo(Math.sin(a) * 104, -Math.cos(a) * 104); } g.stroke(); }
  const ringTex = new THREE.CanvasTexture(cv);
  const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 1.46), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; stage.add(ring);

  const N = 26, mp = new Float32Array(N * 3), md = [];
  for (let i = 0; i < N; i++) md.push({ a: rnd() * 6.28, r: 0.35 + rnd() * 0.5, v: 0.16 + rnd() * 0.25, o: rnd() * 2 });
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const moteMat = new THREE.PointsMaterial({ size: 0.032, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
  const motes = new THREE.Points(mg, moteMat); motes.frustumCulled = false; stage.add(motes);

  const hero = buildHero(THREE); stage.add(hero.group);
  const mixer = new THREE.AnimationMixer(hero.group);
  const idle = mixer.clipAction(hero.clips.idle); idle.play();
  const casts = [hero.clips.cast1, hero.clips.atk2, hero.clips.cast2].map(function (c) { const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce, 1); return a; });
  let nextCast = 0, flare = 0;
  mixer.addEventListener("finished", function (e) { idle.reset().play(); e.action.crossFadeTo(idle, 0.2, false); });
  function gaya() {
    if (casts.some(function (a) { return a.isRunning(); })) return;
    const a = casts[nextCast++ % casts.length];
    a.reset().play(); idle.crossFadeTo(a, 0.12, false); flare = 1;
  }

  /* geser = putar, ketuk = gerakan sihir */
  let yaw = -0.35, spin = 0, drag = null;
  const el = renderer.domElement;
  el.addEventListener("pointerdown", function (e) { el.setPointerCapture(e.pointerId); drag = { x: e.clientX, x0: e.clientX }; spin = 0; });
  el.addEventListener("pointermove", function (e) { if (!drag) return; const d = (e.clientX - drag.x) * 0.012; yaw += d; spin = d * 30; drag.x = e.clientX; });
  el.addEventListener("pointerup", function (e) { if (drag && Math.abs(e.clientX - drag.x0) < 6) gaya(); drag = null; });
  el.addEventListener("pointercancel", function () { drag = null; });

  function size() {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // murid (tinggi ~1,8 m) + batu harus muat, menurut tinggi maupun lebar kotaknya
    const t = Math.tan(cam.fov / 2 * Math.PI / 180), z = Math.max(1.42 / t, 1.02 / (t * cam.aspect));
    cam.position.set(0, 1.25, z); cam.lookAt(0, 0.62, 0); cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(view); size();

  let raf = 0, last = performance.now(), time = 0, dead = false;
  function step(dt) {
    time += dt;
    if (!drag) { yaw += spin * dt; spin *= Math.exp(-dt * 3); }
    hero.group.rotation.y = yaw;
    stage.position.y = Math.sin(time * 1.1) * 0.03;
    serpih.forEach(function (s) { s.position.y = s.userData.y + Math.sin(time * 1.3 + s.userData.p) * 0.05; s.rotation.y += dt * 0.25; });
    ring.rotation.z += dt * (0.15 + flare * 2.5);
    flare = Math.max(0, flare - dt * 1.1);
    ringMat.opacity = 0.62 + Math.sin(time * 2) * 0.1 + flare * 0.3;
    magic.intensity = 2.6 + flare * 7;
    for (let i = 0; i < N; i++) { const d = md[i], y = (d.o + time * d.v * (1 + flare)) % 2; mp[i * 3] = Math.cos(d.a + time * 0.2) * d.r; mp[i * 3 + 1] = y; mp[i * 3 + 2] = Math.sin(d.a + time * 0.2) * d.r; }
    mg.attributes.position.needsUpdate = true;
    mixer.update(dt);
    renderer.render(scene, cam);
  }
  function loop(now) {
    if (dead) return;
    if (!view.isConnected || document.getElementById("kamar-screen").classList.contains("hidden")) { dispose(); pjScene = null; return; }
    raf = requestAnimationFrame(loop);
    if (now - last < 30 || document.hidden) return; // ~30 gambar/detik cukup, hemat baterai
    step(Math.min(0.1, (now - last) / 1000)); last = now;
  }
  raf = requestAnimationFrame(loop);

  function dispose() {
    if (dead) return; dead = true;
    cancelAnimationFrame(raf); ro.disconnect();
    scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
    });
    renderer.dispose(); renderer.forceContextLoss(); el.remove();
  }
  function setMurid(m, anim) {
    const c = new THREE.Color(m.warna), terang = c.clone().lerp(new THREE.Color(0xffffff), 0.35);
    if (hero.crystalMat) { hero.crystalMat.emissive = c; hero.crystalMat.color = terang; hero.crystalMat.emissiveIntensity = 1.2; }
    magic.color.copy(terang); ringMat.color.copy(terang); moteMat.color.copy(terang);
    if (anim) gaya();
  }
  return { setMurid: setMurid, dispose: dispose, step: step, gaya: gaya };
}
