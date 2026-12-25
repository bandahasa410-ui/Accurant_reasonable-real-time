/* ============================================
   ACCURANT STAGE - PRATINJAU.JS
   Ruang Preview 3D: halaman sendiri, dibuka dari tombol kanan bawah Kamar.
   Murid berdiri di atas altar batu yang ada di gambar (assets/dunia/ruang-batu.jpg).
   - geser      : memutar murid
   - cubit / roda mouse : mendekat
   - ketuk murid: gerakan sihir
   - deretan potret di bawah: lihat murid mana saja, juga yang belum dimiliki
   Kamera 3D disetel supaya garis lantai dan altar di gambar cocok (PV_*).
   Memakai model & mesin 3D yang sama dengan arena (arena3d/hero.js, three.js).
   Dimuat saat halaman dibuka dan dilepas lagi saat ditutup, supaya memori HP
   kosong untuk arena. Kalau HP tidak mendukung 3D: tampil potret biasa.
   Gaya: css/pratinjau.css.
   ============================================ */

const PV_GAMBAR = { src: "assets/dunia/ruang-batu.jpg", ratio: 2576 / 1154 };
/* Diukur dari gambar (bagian dari tinggi gambar): garis cakrawala, dan kaki murid di atas altar.
   PV_TINGGI = tinggi kamera di atas altar (meter): makin kecil, murid tampak makin besar. */
const PV_CAKRAWALA = 0.461, PV_KAKI = 0.767, PV_TINGGI = 0.88, PV_FOV = 30;

let pjScene = null;   // { setMurid, dispose, ... } selama halaman terbuka
let pjLoad = null;    // pemuatan three.js (sekali saja)
let pvLihat = null;   // id murid yang sedang dilihat

/** Tombol di kanan bawah Kamar (dipanggil renderKamar, v22.js). */
function pratinjauBtn() {
  const m = rtMurid(); // realtime.js
  const b = v22Btn("pj-buka", null, function () { goToPratinjau(); }); // v22.js
  b.style.setProperty("--mc", m.warna);
  const foto = v20El("span", "pj-buka-foto"); // v20.js
  const img = new Image();
  img.src = rtCharOf(m).image; img.alt = "";
  foto.appendChild(img);
  b.appendChild(foto);
  const t = v20El("span", "pj-buka-t");
  t.appendChild(v20El("b", "", "Ruang Preview"));
  t.appendChild(v20El("span", "", "Lihat " + m.nama + " dari dekat"));
  b.appendChild(t);
  return b;
}

function goToPratinjau(id) {
  if (pjScene) { pjScene.dispose(); pjScene = null; }
  pvLihat = id || rtMuridId();
  const s = v20Show("pratinjau-screen");
  s.innerHTML = "";

  const dunia = v20El("div", "pv-dunia"); // gambar + murid, ikut membesar bersama saat dicubit
  const scene = v20Scene(PV_GAMBAR.src, PV_GAMBAR.ratio, "pv-scene");
  const view = v20El("div", "pv-view");
  const img = new Image(); // tampil sampai model 3D siap
  img.alt = ""; img.className = "pv-potret";
  view.appendChild(img);
  scene.appendChild(v20El("span", "pv-obor"));
  scene.appendChild(view);
  dunia.appendChild(scene);
  s.appendChild(dunia);
  s.appendChild(v20El("div", "v20-vignette soft"));
  const top = v22TopBar(s, "Kamar", goToKamar); // v22.js
  const chip = v20El("span", "kr-chip pv-koin");
  chip.appendChild(createCoinLabel(playerAccount.coins)); // emblems.js
  top.appendChild(chip);

  const info = v20El("aside", "pv-info");
  s.appendChild(info);
  const baris = v20El("div", "pv-baris");
  rtMuridList().forEach(function (m) {
    const k = v22Btn("pv-murid" + (isMuridOwned(m.id) ? "" : " kunci"), null, function () { pvPilih(m, s, true); }); // unlocks.js
    k.dataset.id = m.id;
    k.style.setProperty("--mc", m.warna);
    k.setAttribute("aria-label", m.nama + (isMuridOwned(m.id) ? "" : ", belum dimiliki"));
    const p = new Image();
    p.src = rtCharOf(m).image; p.alt = ""; p.loading = "lazy"; p.draggable = false;
    k.appendChild(p);
    baris.appendChild(k);
  });
  s.appendChild(baris);
  s.appendChild(v20El("p", "pv-petunjuk", "Geser: putar. Ketuk: gerakan sihir. Cubit: mendekat."));
  pvPilih(rtMurid(pvLihat), s, false);

  if (!pjLoad) pjLoad = Promise.all([import("../arena3d/three.module.js"), import("../arena3d/hero.js")]);
  pjLoad.then(function (mod) {
    if (!view.isConnected || s.classList.contains("hidden") || pjScene) return;
    pjScene = pjBuild(mod[0], mod[1].buildHero, view, dunia);
    pjScene.setMurid(rtMurid(pvLihat), false);
    s.classList.add("siap");
  }).catch(function (e) { pjLoad = null; console.warn("Pratinjau 3D tidak tersedia:", e); });
  s.classList.remove("siap");
}

/** Ganti murid yang dilihat: keterangan kiri, potret terpilih, dan warna sihir di altar. */
function pvPilih(m, s, anim) {
  pvLihat = m.id;
  const c = rtCharOf(m), punya = isMuridOwned(m.id);
  s.style.setProperty("--mc", m.warna);
  s.querySelector(".pv-potret").src = c.image;
  const baris = s.querySelector(".pv-baris");
  baris.querySelectorAll(".pv-murid").forEach(function (k) {
    const on = k.dataset.id === m.id;
    k.classList.toggle("on", on);
    k.setAttribute("aria-pressed", String(on));
    if (on) baris.scrollTo({ left: k.offsetLeft - (baris.clientWidth - k.offsetWidth) / 2, behavior: anim ? "smooth" : "auto" });
  });

  const info = s.querySelector(".pv-info");
  info.innerHTML = "";
  info.appendChild(v20El("span", "pv-peran", m.peran));
  info.appendChild(v20El("h2", "pv-nama", m.nama));
  info.appendChild(v20El("span", "pv-sihir", m.sihir));
  info.appendChild(v20El("p", "pv-gaya", m.gaya));
  const angka = v20El("div", "pv-angka");
  [["HP", m.hp], ["MP", m.mp], ["Regen", m.regen]].forEach(function (x) {
    const a = v20El("span");
    a.appendChild(v20El("b", "", String(x[1])));
    a.appendChild(document.createTextNode(x[0]));
    angka.appendChild(a);
  });
  info.appendChild(angka);
  const pakai = punya && rtMuridId() === m.id;
  const b = v22Btn("pv-aksi" + (pakai ? " dipakai" : punya ? "" : " beli"), null, function () {
    if (punya) { rtSetMurid(m.id); pvPilih(m, s, true); return; }
    dfState.selected = "char_" + m.id; // daftar.js: beli di halaman Daftar
    goToDaftarScreen(); // main.js
  });
  b.disabled = pakai;
  b.appendChild(v20El("span", "", pakai ? "✓ Sedang dipakai" : punya ? "Pakai " + m.nama : "Beli di Daftar"));
  if (!punya) b.appendChild(createCoinLabel(c.price)); // emblems.js
  info.appendChild(b);
  if (pjScene) pjScene.setMurid(m, anim);
}

function pjBuild(THREE, buildHero, view, dunia) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  view.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(PV_FOV, 1, 0.1, 40);

  // cahaya mengikuti gambar: bulan dingin dari jendela kiri, obor hangat dari kanan, cahaya sihir dari bawah
  scene.add(new THREE.HemisphereLight(0xaebcd8, 0x2c2f3a, 1.15));
  const bulan = new THREE.DirectionalLight(0xbdd0f5, 1.5); bulan.position.set(-3, 3.2, 2.6); scene.add(bulan);
  const obor = new THREE.DirectionalLight(0xff9a4a, 1.1); obor.position.set(3.6, 1.8, 0.8); scene.add(obor);
  const magic = new THREE.PointLight(0xffffff, 2, 5, 1.6); magic.position.set(0, 0.35, 0.9); scene.add(magic);

  /* lingkaran sihir di permukaan altar + butir cahaya yang naik */
  const stage = new THREE.Group(); scene.add(stage);
  const rnd = Math.random;
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d"); g.translate(128, 128); g.strokeStyle = "#fff"; g.lineWidth = 3;
  [118, 104, 58].forEach(function (r) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); });
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * Math.PI * 2); g.beginPath(); g.moveTo(0, -104); g.lineTo(0, i % 3 ? -110 : -118); g.stroke(); g.restore(); }
  for (let q = 0; q < 2; q++) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = (i / 3 + q / 6) * Math.PI * 2; g.lineTo(Math.sin(a) * 104, -Math.cos(a) * 104); } g.stroke(); }
  const ringTex = new THREE.CanvasTexture(cv);
  const ringMat = new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; stage.add(ring);

  const N = 26, mp = new Float32Array(N * 3), md = [];
  for (let i = 0; i < N; i++) md.push({ a: rnd() * 6.28, r: 0.35 + rnd() * 0.5, v: 0.16 + rnd() * 0.25, o: rnd() * 2 });
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mp, 3));
  const moteMat = new THREE.PointsMaterial({ size: 0.032, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
  const motes = new THREE.Points(mg, moteMat); motes.frustumCulled = false; stage.add(motes);

  let hero, mixer, idle, casts, nextCast=0, flare=0, selected;
  function model(make) {
    const hero=make(THREE), mixer=new THREE.AnimationMixer(hero.group);
    hero.group.visible=false;
    stage.add(hero.group);
    const idle=mixer.clipAction(hero.clips.idle).play();
    const casts=[hero.clips.cast1,hero.clips.atk2,hero.clips.cast2].map(c=>mixer.clipAction(c).setLoop(THREE.LoopOnce,1));
    mixer.addEventListener("finished", e=>{idle.reset().play(); e.action.crossFadeTo(idle,.2,false);});
    return {hero,mixer,idle,casts};
  }
  const standar=model(buildHero);
  let daun;
  function tampilkan(data) {
    if(hero) hero.group.visible=false;
    ({hero,mixer,idle,casts}=data);
    hero.group.visible=true;
    hero.group.rotation.y=yaw;
  }
  function gaya() {
    if (casts.some(function (a) { return a.isRunning(); })) return;
    const a = casts[nextCast++ % casts.length];
    a.reset().play(); idle.crossFadeTo(a, 0.12, false); flare = 1;
  }

  /* bayangan lembut di bawah kaki supaya murid menapak di altar */
  const bc = document.createElement("canvas"); bc.width = bc.height = 128;
  const bg = bc.getContext("2d"), gr = bg.createRadialGradient(64, 64, 6, 64, 64, 64);
  gr.addColorStop(0, "rgba(4,5,10,.85)"); gr.addColorStop(0.45, "rgba(4,5,10,.45)"); gr.addColorStop(1, "rgba(4,5,10,0)");
  bg.fillStyle = gr; bg.fillRect(0, 0, 128, 128);
  const teduh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), transparent: true, depthWrite: false }));
  teduh.rotation.x = -Math.PI / 2; teduh.position.y = 0.006; stage.add(teduh);

  /* geser = putar, ketuk = gerakan sihir, cubit / roda = mendekat */
  let yaw = -0.35, spin = 0, zoom = 1, moved = 0, jarak = 0;
  const jari = new Map(), el = renderer.domElement;
  const setZoom = function (z) { zoom = Math.min(2, Math.max(1, z)); dunia.style.setProperty("--z", zoom.toFixed(3)); };
  const lebar = function () { const p = Array.from(jari.values()); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
  el.addEventListener("pointerdown", function (e) {
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* abaikan */ }
    if (!jari.size) moved = 0;
    jari.set(e.pointerId, { x: e.clientX, y: e.clientY }); spin = 0;
    if (jari.size === 2) { jarak = lebar(); moved = 99; }
  });
  el.addEventListener("pointermove", function (e) {
    const p = jari.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x; p.x = e.clientX; p.y = e.clientY;
    if (jari.size >= 2) { const j = lebar(); if (jarak > 0) setZoom(zoom * j / jarak); jarak = j; return; }
    moved += Math.abs(dx); yaw += dx * 0.012; spin = dx * 0.36;
  });
  const lepas = function (e) {
    if (!jari.delete(e.pointerId)) return;
    if (e.type === "pointerup" && moved < 6) gaya();
    if (!jari.size) size(); // ketajaman mengikuti pembesaran
  };
  el.addEventListener("pointerup", lepas);
  el.addEventListener("pointercancel", lepas);
  let rodaTimer = 0;
  el.addEventListener("wheel", function (e) { e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY * 0.0012)); clearTimeout(rodaTimer); rodaTimer = setTimeout(size, 160); }, { passive: false });

  function size() {
    const w = view.clientWidth, h = view.clientHeight; if (dead || !w || !h) return;
    renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * zoom, 2.5));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // kamera datar setinggi PV_TINGGI; jaraknya membuat y = 0 jatuh tepat di PV_KAKI
    const f = 0.5 / Math.tan(PV_FOV / 2 * Math.PI / 180); // panjang fokus dalam satuan tinggi gambar
    cam.position.set(0, PV_TINGGI, f * PV_TINGGI / (PV_KAKI - PV_CAKRAWALA));
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9] = -(1 - 2 * PV_CAKRAWALA); // geser lensa: cakrawala di tempat yang sama dengan gambar
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  let raf = 0, last = performance.now(), time = 0, dead = false;
  const ro = new ResizeObserver(size); ro.observe(view); size();

  function step(dt) {
    time += dt;
    if (!jari.size) { yaw += spin * dt; spin *= Math.exp(-dt * 3); }
    hero.group.rotation.y = yaw;
    ring.rotation.z += dt * (0.15 + flare * 2.5);
    flare = Math.max(0, flare - dt * 1.1);
    ringMat.opacity = 0.75 + Math.sin(time * 2) * 0.1 + flare * 0.4;
    magic.intensity = 1.8 + flare * 7;
    obor.intensity = 1.05 + Math.sin(time * 9) * 0.08 + Math.sin(time * 23) * 0.05; // api obor bergoyang
    for (let i = 0; i < N; i++) { const d = md[i], y = (d.o + time * d.v * (1 + flare)) % 2; mp[i * 3] = Math.cos(d.a + time * 0.2) * d.r; mp[i * 3 + 1] = y; mp[i * 3 + 2] = Math.sin(d.a + time * 0.2) * d.r; }
    mg.attributes.position.needsUpdate = true;
    mixer.update(dt);
    renderer.render(scene, cam);
  }
  function loop(now) {
    if (dead) return;
    if (!view.isConnected || document.getElementById("pratinjau-screen").classList.contains("hidden")) { dispose(); pjScene = null; return; }
    raf = requestAnimationFrame(loop);
    if (now - last < 30 || document.hidden) return; // ~30 gambar/detik cukup, hemat baterai
    step(Math.min(0.1, (now - last) / 1000)); last = now;
  }
  raf = requestAnimationFrame(loop);

  function dispose() {
    if (dead) return; dead = true;
    cancelAnimationFrame(raf); clearTimeout(rodaTimer); ro.disconnect();
    scene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
    });
    daun?.hero.skeleton.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove();
  }
  function setMurid(m, anim) {
    selected=m.id;
    tampilkan(selected==="eric" && daun || standar);
    if(selected==="eric" && !daun) {
      import("../arena3d/eric.js").then(mod=>mod.siapkanEric()).then(make=>{
        if(dead || !make || daun) return;
        daun=model(make);
        if(selected==="eric") { tampilkan(daun); if(anim) gaya(); }
      });
    }
    const c = new THREE.Color(m.warna), terang = c.clone().lerp(new THREE.Color(0xffffff), 0.35);
    if (hero.crystalMat) { hero.crystalMat.emissive = c; hero.crystalMat.color = terang; hero.crystalMat.emissiveIntensity = 1.2; }
    magic.color.copy(terang); ringMat.color.copy(terang); moteMat.color.copy(terang);
    if (anim) gaya();
  }
  return { setMurid: setMurid, dispose: dispose, step: step, gaya: gaya, zoom: setZoom, yaw: function () { return yaw; } };
}
