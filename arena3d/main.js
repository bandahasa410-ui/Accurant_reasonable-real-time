// ACCURANT-DIAG-FLIGHT • untuk arena3d/main.js versi 384.13 (eaa34f4).
// Pasang sebagai satu commit terpisah [debug-flight]. Lepas dengan git revert SHA_commit_ini.
// Pindahkan perubahan secara selektif jika cabang sudah memperbarui main.js.
import { jedaDasar, arahDada, kena } from "./tembak.js";
import * as THREE from "three";
import * as L from "./lib.js";
import { buildHero } from "./hero.js";
import { buildWorld } from "./world.js";
import { buildLatih } from "./latih.js";
import { buildTutor } from "./tutor.js";
import { buildBenteng } from "./benteng.js";
import { createSkills, makeStatBox } from "./skills.js";
import { createBot } from "./bot.js";
import { aimButton, isAiming } from "./bidik.js";

const Q = new URLSearchParams(location.search);
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
const low = isTouch || Q.has("low");
// ?embed: dibuka dari dalam game (iframe). Tombol Keluar / Esc kembali ke layar game.
const EMBED = Q.has("embed") && window.parent !== window;
if (EMBED) document.body.classList.add("embed");
if (Q.get("arena")==="petualang") document.getElementById("btnExit").remove();
// setelan pemain dari game (js/setelan.js): gambar=hemat|tajam, kamera=0 (tidak ikut), geser=0.5..2, tombol=kecil|besar, fps=1
const CAM_FOLLOW = Q.get("kamera") !== "0", CAM_SENS = Math.min(2, Math.max(0.5, Number(Q.get("geser")) || 1));
if (Q.get("tombol")) document.body.classList.add(Q.get("tombol") === "besar" ? "btn-besar" : "btn-kecil");
if (Q.has("fps")) document.body.classList.add("fps-on");
function tellGame(type, extra) { if (EMBED) { try { window.parent.postMessage(Object.assign({ type }, extra), "*"); } catch (_) { } } }
// ?lawan=<id murid>: duel 1 lawan 1 melawan bot murid di Benteng Arena (tanpa boneka)
const LAWAN = (Q.get("lawan") || "").toLowerCase();
const DUEL = !!LAWAN && (window.ACCURANT_MURID || []).some(m => m.id === LAWAN) && (Q.get("arena") || "benteng") === "benteng";

// ?arena=petualang: mode petualangan (folder petualang/, isi dunianya di petualang/data/). Dimuat hanya kalau dipakai.
const ADV = Q.get("arena") === "petualang";
const ADVM = ADV ? await import("./petualang/petualang.js") : null;
const opsi=ADV?ADVM.bacaOpsi(Q.get("gambar") || (low?"hemat":"tajam")):null;
const audio=ADV?ADVM.buatAudio(opsi):null;
const GAMBAR=opsi?.gambar || Q.get("gambar") || "";
let adv = null;
const ground = (x,z) => ADV ? (x>200 ? adv?.tingkat.tinggi(x,z)??0 : ADVM.lantai(x,z,playerId==="eric")) : 0;

// kabut eksponensial biasa (bukan kuadrat): katedral & kota memudar pelan, tebing dan gunung tetap samar terlihat
THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace("exp( - fogDensity * fogDensity * vFogDepth * vFogDepth )", "exp( - fogDensity * vFogDepth )");

const LEVELS = {
  latih: { name: "Arena Pelatihan", build: buildLatih },
  tutor: { name: "Arena Tutorial", build: buildTutor },
  benteng: { name: "Benteng Arena", build: buildBenteng },
};
if (ADV) LEVELS.petualang = { name: "Petualangan", build: ADVM.bangunLevel };

/* ---------- renderer & scene ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: !ADV, powerPreference: "high-performance", preserveDrawingBuffer: Q.has("shot") });
let tampilan;
function aturGrafis(k){
  if(tampilan)return tampilan.cepat(k);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, k==="hemat"?1:k==="tajam"?2.5:low?1.5:2));
  renderer.shadowMap.enabled=k!=="hemat";
  renderer.shadowMap.needsUpdate=true;
}
aturGrafis(GAMBAR);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById("stage").appendChild(renderer.domElement);

const scene = new THREE.Scene();
const HAZE = 0x5d6473;                 // sama dengan warna cakrawala langit
scene.background = new THREE.Color(HAZE);
scene.fog = new THREE.FogExp2(HAZE, 0.0021);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.15, 2600);

/* ---------- cahaya: langit mendung + matahari redup ---------- */
const hemi = new THREE.HemisphereLight(0xa3acc0, 0x45392e, 1.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xc4cde0, 1.15);
sun.position.set(-14, 32, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
{ const c = sun.shadow.camera; c.left = -24; c.right = 24; c.top = 24; c.bottom = -24; c.near = 1; c.far = 95; }
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
scene.add(sun, sun.target);
if (ADV) {
  hemi.color.set(0xd4dada); hemi.groundColor.set(0x928771); hemi.intensity=1.86;
  sun.color.set(0xffe4b3); sun.intensity=1.94; sun.shadow.radius=2.2;
  scene.fog.color.set(0xa6b8c5); scene.fog.density=.0072;
  // Tambahkan kabut rendah di dasar lembah dan tepian air. Batasi campuran
  // warna agar siluet di ujung peta tetap terbaca.
  const chunks=THREE.ShaderChunk;
  for(const k of ["fog_pars_vertex","fog_pars_fragment"])
    chunks[k]+="\n#ifdef USE_FOG\nvarying float arLow;\n#endif\n";
  chunks.fog_vertex+=`
    #ifdef USE_FOG
      vec3 arPoint=cameraPosition+mvPosition.xyz*mat3(viewMatrix);
      float arLake=1.-smoothstep(.88,1.32,length((arPoint.xz-vec2(112.,5.))/vec2(32.,62.)));
      arLow=(1.-smoothstep(-3.,5.,arPoint.y))*(.16+arLake*.23)+.09*(1.-smoothstep(1.,10.,arPoint.y));
    #endif`;
  chunks.fog_fragment=chunks.fog_fragment.replace("fogColor, fogFactor", 
    "fogColor, min(.78,fogFactor+arLow*smoothstep(8.,85.,vFogDepth)*(1.-fogFactor))");
}

/* ---------- dunia terbuka (dibangun sekali, dipindah sesuai arena) ---------- */
if(ADV)tampilan=ADVM.layar(renderer,camera,scene,sun,GAMBAR);
const gambar=()=>tampilan?tampilan.render():renderer.render(scene,camera);
const world = ADV ? ADVM.buatLangit("tajam") : buildWorld();
scene.add(world.group);
scene.add(world.sky);

/* ---------- murid ---------- */
let muridId = Q.get("murid");
if (!muridId && !EMBED) { try { muridId = localStorage.getItem("accurant3d.murid"); } catch (_) { } }
const playerId = (window.ACCURANT_MURID || []).find(m => m.id === (muridId||"").toLowerCase())?.id || "eric";
const eric = (playerId==="eric" || (DUEL && LAWAN==="eric")) ? await (await import("./eric.js")).siapkanEric() : null;
const hero = (playerId==="eric" && eric || buildHero)(THREE);
hero.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
// ringankan untuk HP: tongkat digabung per bahan, bagian badan berbahan sama digabung jadi satu mesh berkulit
function optimizeHero(h) {
  if (h.skill) return; // GLB sudah digabung, warna disimpan per vertex
  L.mergeStatic(h.staff);
  const sig = (m) => [m.type, m.color && m.color.getHexString(), m.emissive && m.emissive.getHexString(), m.emissiveIntensity, m.side, m.map ? m.map.uuid : "",
    m.transparent, m.opacity, m.flatShading, m.alphaTest, m.vertexColors, m.shininess, m.specular && m.specular.getHexString()].join("|");
  const groups = new Map(), list = [];
  h.group.traverse(o => { if (o.isSkinnedMesh) list.push(o); });
  for (const o of list) {
    const k = sig(o.material) + "|" + o.parent.uuid + "|" + o.skeleton.uuid + "|" + o.bindMatrix.elements.map(v => v.toFixed(5)).join(",");
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  }
  for (const arr of groups.values()) {
    if (arr.length < 2) continue;
    const geos = arr.map(o => o.geometry.index ? o.geometry.toNonIndexed() : o.geometry);
    const names = ["position", "normal", "skinIndex", "skinWeight", "uv"].filter(n => geos.every(g => g.attributes[n] && !g.attributes[n].isInterleavedBufferAttribute));
    if (!names.includes("skinIndex") || !names.includes("normal")) continue;
    const merged = new THREE.BufferGeometry();
    for (const n of names) {
      const a0 = geos[0].attributes[n], total = geos.reduce((s, g) => s + g.attributes[n].array.length, 0);
      const out = new a0.array.constructor(total); let o = 0;
      for (const g of geos) { out.set(g.attributes[n].array, o); o += g.attributes[n].array.length; }
      merged.setAttribute(n, new THREE.BufferAttribute(out, a0.itemSize, a0.normalized));
    }
    const first = arr[0], sm = new THREE.SkinnedMesh(merged, first.material);
    sm.name = arr.map(o => o.name).join("+"); sm.castShadow = first.castShadow; sm.receiveShadow = first.receiveShadow;
    first.parent.add(sm); sm.bind(first.skeleton, first.bindMatrix);
    for (const o of arr) o.parent.remove(o);
  }
}
if (!Q.has("full")) optimizeHero(hero);
if(ADV)hero.group.userData.visual=ADVM.G;
scene.add(hero.group);
let heroYaw = Math.PI;
hero.group.rotation.y = heroYaw;

const mixer = new THREE.AnimationMixer(hero.group);
const ACT = {
  idle: mixer.clipAction(hero.clips.idle),
  run: mixer.clipAction(hero.clips.run),
  jump: mixer.clipAction(hero.clips.jump),
};
if (hero.clips.jog) ACT.jog = mixer.clipAction(hero.clips.jog);
const ATK = hero.attacks.map(a => {
  const act = mixer.clipAction(a.clip);
  act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true;
  return { ...a, act, w: 0 };
});
for (const a of Object.values(ACT)) { a.play(); a.setEffectiveWeight(0); }
for (const a of ATK) { a.act.play(); a.act.paused = true; a.act.setEffectiveWeight(0); }
ACT.idle.setEffectiveWeight(1);

const rig = new THREE.SkeletonHelper(hero.group);
rig.visible = false;
scene.add(rig);

/* ---------- efek sihir (tembakan biasa, tanpa elemen) ---------- */
function radialTex(stops) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const glowTex = radialTex([[0, "rgba(255,255,255,1)"], [0.2, "rgba(190,220,255,0.95)"], [0.5, "rgba(90,150,255,0.45)"], [1, "rgba(40,90,255,0)"]]);
const sparkTex = radialTex([[0, "rgba(255,255,255,1)"], [0.4, "rgba(160,200,255,0.8)"], [1, "rgba(60,120,255,0)"]]);
const addMat = (map, op = 1) => new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op });
let urutanEfek=0;
const cadangan=[];
function lepasEfek(f){
  scene.remove(f.s);
  if(!f.text&&cadangan.length<96){
    cadangan.push(f.s);return;
  }
  if(f.text)f.s.material.map?.dispose();
  f.s.material.dispose();
}
const fx = [];       // partikel sementara
function sprite(map, pos, size, life, vel, op = 1, grow = 0) {
  if(ADV&&vel&&((++urutanEfek*37)%100>=ADVM.G.partikel||(!ADVM.G.bentur&&life===.35)))return;
  const s = cadangan.pop()??new THREE.Sprite(addMat(map, op));
  s.material.map=map;s.material.opacity=op;s.position.copy(pos); s.scale.setScalar(size); scene.add(s);
  fx.push({ s, life, max: life, vel: vel || new THREE.Vector3(), size, grow, op });
  return s;
}
const bolts = [];
const coreMat = new THREE.MeshBasicMaterial({ color: 0xe6f1ff });
const coreGeo = new THREE.SphereGeometry(0.055, 12, 8);
const boltLight = new THREE.PointLight(0x7fb0ff, 0, 6, 2); scene.add(boltLight);
const foeMat = new THREE.MeshBasicMaterial({ color: 0xffe2dc });
const foeGlowTex = radialTex([[0, "rgba(255,255,255,1)"], [0.2, "rgba(255,210,200,0.95)"], [0.5, "rgba(255,110,90,0.45)"], [1, "rgba(255,60,40,0)"]]);
const daunTex=radialTex([[0,"#f6fff0"],[.22,"#aefc57"],[1,"rgba(38,185,75,0)"]]);
const sumbuDaun=new THREE.Vector3(0,1,0);
function fireBolt(from, dir, owner, body, source, target, manual=false) {
  const foe = owner==="bot", leaf=!!source?.createBlade;
  if(target && !target.ko) arahDada(from,target,dir,manual);
  const core=leaf?source.createBlade():new THREE.Mesh(coreGeo,foe?foeMat:coreMat);
  const map=leaf?daunTex:foe?foeGlowTex:glowTex;
  if(leaf)core.quaternion.setFromUnitVectors(sumbuDaun,dir);
  core.position.copy(from); scene.add(core);
  const glow=new THREE.Sprite(addMat(map,leaf ? .42:.95));
  glow.scale.setScalar(leaf ? .16:.55);core.add(glow);
  bolts.push({ core, dir:dir.clone(), x0:body.x,z0:body.z,t:0,owner,leaf,glow,dist:0 });
  sprite(map,from,.27,.18,null,1,4);
}
function burst(pos, n = 14, color = sparkTex) {
  sprite(glowTex, pos, 0.3, 0.25, null, 1, 6);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 - 0.2, Math.random() - 0.5).normalize().multiplyScalar(2 + Math.random() * 3);
    sprite(color, pos, 0.09 + Math.random() * 0.08, 0.35 + Math.random() * 0.25, v, 1, -0.2);
  }
}
function removeBolt(i) { const b = bolts[i]; scene.remove(b.core); b.glow.material.dispose(); bolts.splice(i, 1); }
// angka kerusakan
function dmgText(pos, txt) {
  if(ADV&&!ADVM.G.angka)return;
  const c = document.createElement("canvas"); c.width = 128; c.height = 64;
  const g = c.getContext("2d"); g.font = "800 48px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 7; g.strokeStyle = "rgba(10,14,30,0.9)"; g.strokeText(txt, 64, 34); g.fillStyle = "#cfe3ff"; g.fillText(txt, 64, 34);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false })); s.position.copy(pos); s.scale.set(1.1, 0.55, 1); s.renderOrder = 10; scene.add(s);
  fx.push({ s, life: 0.9, max: 0.9, vel: new THREE.Vector3(0, 0.9, 0), size: 0, grow: 0, op: 1, text: true });
}

/* ---------- kendali (variabel dipakai juga oleh loadLevel) ---------- */
const input = { jx: 0, jy: 0, keys: new Set(), atkHeld: false };
let camYaw = 0, camPitch = 0.2, camDist = 5.4, camCur = 5.4;
let camHold = 0;                       // detik tersisa kamera tidak ikut berputar (baru digeser pemain / baru menyerang)
let atk = null;                        // { i, t, released, aimYaw }
let basicCd = 0;                       // jeda antar serangan dasar
let queued = null;                     // serangan yang diminta saat gerakan sebelumnya belum selesai { yaw, t }
let runW = 0, speed = 0, time = 0, yawVel = 0, lean = 0;
let vy = 0, airW = 0, sprintOn = false, sprintAcc = 0;   // lompat & lari
let bot = null, duel = null, playerKO = false, playerUnit = null;   // duel 1 lawan 1 (?lawan=)
const slide = new THREE.Vector3();     // dorongan dari skill lawan yang belum dijalankan
const camTarget = new THREE.Vector3(0, 1.5, 0);

/* ---------- arena (level) ---------- */
let SK = null;                         // skill murid (skills.js), dibuat sebelum arena pertama dimuat
let level = null, levelKey = null;
const dummies = [];
const edges = [];                      // tepi batas arena {ax,az,nx,nz} dengan normal menghadap ke dalam
function setBoundary(poly) {
  edges.length = 0;
  let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x; cz += z; } cx /= poly.length; cz /= poly.length;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const len = Math.hypot(bx - ax, bz - az); let nx = -(bz - az) / len, nz = (bx - ax) / len;
    if ((cx - ax) * nx + (cz - az) * nz < 0) { nx = -nx; nz = -nz; }
    edges.push({ ax, az, nx, nz });
  }
}
function loadLevel(key) {
  if (terbang) statusTerbang(false);
  if (!LEVELS[key]) key = "latih";
  // bersihkan arena lama
  if (level) { scene.remove(level.group); L.disposeTree(level.group); }
  for (const d of dummies) { scene.remove(d.g); L.disposeTree(d.g); }
  dummies.length = 0;
  for (let i = bolts.length - 1; i >= 0; i--) removeBolt(i);
  for (const f of fx) lepasEfek(f);
  fx.length = 0;
  // bangun arena baru
  level = LEVELS[key].build(); levelKey = key;
  scene.add(level.group);
  world.place(key);
  setBoundary(level.boundary);
  for (const dd of (DUEL ? [] : level.dummies)) {
    const d = L.makeDummy(dd.type);
    d.pivot.userData.dynamic = true; L.mergeStatic(d.g); L.mergeStatic(d.pivot);   // satu mesh per bahan
    d.g.position.set(dd.x, 0, dd.z);
    const f = dd.face || [level.spawn.x, level.spawn.z];
    d.g.lookAt(f[0], 0, f[1]);
    d.g.traverse(o => { if (o.isMesh) o.receiveShadow = true; });
    scene.add(d.g); dummies.push(d);
  }
  // murid kembali ke titik mulai
  const sp = level.spawn;
  hero.group.position.set(sp.x, 0, sp.z);
  heroYaw = sp.yaw; hero.group.rotation.y = heroYaw;
  camYaw = sp.camYaw; camPitch = 0.2; camDist = 5.4; camCur = camDist;
  camTarget.set(sp.x, 1.5, sp.z);
  atk = null; speed = 0; runW = 0; basicCd = 0; queued = null; camHold = 0; vy = 0;
  if (typeof closeAsk === "function") { closeAsk(); exiting = null; doorArmed = true; fadeEl.style.opacity = "0"; }
  for (const a of ATK) { a.w = 0; a.fadeOut = false; a.act.paused = true; a.act.setEffectiveWeight(0); }
  document.getElementById("arenaName").textContent = LEVELS[key].name.toUpperCase();
  document.querySelectorAll("#arenaMenu [data-k]").forEach(b => b.classList.toggle("on", b.dataset.k === key));
  if (!EMBED && !ADV) { try { localStorage.setItem("accurant3d.arena", key); } catch (_) { } }
  if (SK) SK.onLevel();
}

/* ---------- tabrakan: murid tidak menembus tembok, tiang, peti, boneka ---------- */
const HR = 0.32;                       // jari-jari badan murid
function pushWalls(p, r, ujiDarat=false) {
  if (terbang && p===hero.group.position) return;
  for (const e of edges) {
    const d = (p.x - e.ax) * e.nx + (p.z - e.az) * e.nz;
    if (d < r) { p.x += e.nx * (r - d); p.z += e.nz * (r - d); }
  }
  if (adv) {adv.tahan(p, r,playerId==="eric" && (ujiDarat || p===hero.group.position));if(p===hero.group.position)adv.tingkat.batas(p,r);}            // petualangan: tetap di wilayah yang terbuka
}
function pushOut(p, r, ujiDarat=false) {
  const pemain=adv && (ujiDarat||p===hero.group.position) && p.x<200;
  if (terbang && p===hero.group.position) {
    if(pemain){
      for(let i=0;i<2;i++){
        ADVM.benda(p,r);
        for(const b of level.boxes){
          if(!b.cam||p.y>b.h||b.khususEric||b.airKincir)continue;
          const x=p.x-THREE.MathUtils.clamp(p.x,b.x0,b.x1),z=p.z-THREE.MathUtils.clamp(p.z,b.z0,b.z1),d=Math.hypot(x,z);
          if(d>0&&d<r){p.x+=x*(r/d-1);p.z+=z*(r/d-1)}
        }
      }
    }
    return;
  }
  for (let it = 0; it < 3; it++) {
    pushWalls(p, r, ujiDarat);
    for (const b of level.boxes) {
      if(adv && (b.airKincir || b.khususEric)){
        const bebas=playerId==="eric" && (ujiDarat || p===hero.group.position);
        if(b.airKincir?bebas:!bebas)continue;
      }
      if(adv&&adv.tingkat.lewati(b,adv.progres.data.kamar))continue;
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-5) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else {          // di dalam kotak: keluar lewat sisi terdekat
        const o = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((u, v) => u[0] - v[0])[0];
        p.x += o[1] * (o[0] + r); p.z += o[2] * (o[0] + r);
      }
    }
    if(pemain)ADVM.benda(p,r);
    for (const c of level.circles) {
      if(pemain&&c.pohon)continue;
      const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d < m && d > 1e-5) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; }
    }
    for (const dm of dummies) {
      if (dm.monster && dm.ko) continue;   // monster tumbang tidak menghalangi
      const dx = p.x - dm.g.position.x, dz = p.z - dm.g.position.z, d = Math.hypot(dx, dz), m = dm.r + r;
      if (d < m && d > 1e-5) { p.x = dm.g.position.x + dx / d * m; p.z = dm.g.position.z + dz / d * m; }
    }
  }
  pushWalls(p, r, ujiDarat);                     // tembok selalu menang: tidak pernah terdorong keluar arena
}
// titik kamera boleh di sini? (di dalam batas arena, tidak di dalam tembok/menara)
function camFree(p, m) {
  // Jarak aman near-plane dari plafon, balok dan kusen interior.
  if (ADV && p.x>200) {
    const u=p.x-48*Math.round(p.x/48);
    const hotel=p.x>500,kedai=p.x>350&&!hotel;
    if(hotel){
      if(Math.abs(u)>5.56||p.z< -1.74||p.z>7.25||p.y>5.48)return false;
      if(adv?.tingkat.tangga){
        if(u<2.88||p.z<.24||p.z>4.27)return false;
      }else if(adv?.tingkat.atas?p.y<3.28:p.y>2.42)return false;
    }else if(!kedai&&p.z<-4.78&&p.y>2.45&&p.y<3.28)return false;
    else if(p.y>(kedai?3.16:5.49)||Math.abs(u)>6.74||Math.abs(p.z)>7.32)return false;
  }
  if (p.y < ground(p.x,p.z)+0.3) return false;
  if(adv&&p.x<200){
    if(ADVM.benda(p,m,"uji",m))return false;
    for(const c of level.circles)if(!c.pohon&&p.y<c.h+m&&Math.hypot(c.x-p.x,c.z-p.z)<c.r+m)return false;
  }
  for (const e of edges) if ((p.x - e.ax) * e.nx + (p.z - e.az) * e.nz < m) return false;
  for (const b of level.boxes) if (b.cam && !adv?.tingkat.lewati(b,adv.progres.data.kamar) && p.y < b.h + m && p.x > b.x0 - m && p.x < b.x1 + m && p.z > b.z0 - m && p.z < b.z1 + m) return false;
  return true;
}
// peluru menabrak sesuatu?
function boltBlocked(p) {
  if (adv && adv.luar(p)) return true;
  for (const e of edges) if ((p.x - e.ax) * e.nx + (p.z - e.az) * e.nz < 0.06) return true;
  for (const b of level.boxes) if ((b.lapis!==1 || p.y>=3) && p.y < b.h && !(b.kunci && b.kunci===adv?.progres.data.kamar) && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return true;
  for (const c of level.circles) if (p.y < (c.h ?? 2) && Math.hypot(p.x - c.x, p.z - c.z) < c.r) return true;
  return false;
}

/* ---------- input sentuh / mouse / keyboard ---------- */
const joy = document.getElementById("joy"), knob = document.getElementById("knob");
const pointers = new Map();
const JR = 52;
const BASIC_RANGE = 5;                 // serangan dasar: 5 meter (pemain dan bot)
const stageEl = renderer.domElement;
stageEl.addEventListener("contextmenu",e=>e.preventDefault());
let mouseFire=null;
stageEl.addEventListener("pointerdown", e => {
  if(askFrom || adv?.jeda() || exiting)return;
  if(e.pointerType==="mouse"){
    if(SK.keyboardAim()){if(e.button===2)SK.cancelAim();return;}
    if(e.button===0){
      e.preventDefault();
      try{stageEl.setPointerCapture(e.pointerId);}catch(_){}
      mouseFire=e.pointerId; input.atkHeld=true;tryAttack();return;
    }
  }
  try { stageEl.setPointerCapture(e.pointerId); } catch (_) { }
  const isJoy = e.pointerType !== "mouse" && e.clientX < innerWidth * 0.45 && ![...pointers.values()].some(p => p.joy);
  pointers.set(e.pointerId, { joy: isJoy, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
  if (isJoy) { const jh = document.getElementById("joyHint"); if (jh) jh.remove(); joy.style.left = e.clientX + "px"; joy.style.top = e.clientY + "px"; joy.classList.add("on"); knob.style.transform = "translate(-50%,-50%)"; }
});
stageEl.addEventListener("pointermove", e => {
  const p = pointers.get(e.pointerId); if (!p) return;
  if (p.joy) {
    let dx = e.clientX - p.x0, dy = e.clientY - p.y0; const l = Math.hypot(dx, dy);
    if (l > JR) { dx *= JR / l; dy *= JR / l; }
    input.jx = dx / JR; input.jy = dy / JR;
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  } else {
    camYaw -= (e.clientX - p.x) * 0.0065 * CAM_SENS;
    camHold = CAM_HOLD;
    camPitch = Math.min(1.15, Math.max(-0.12, camPitch + (e.clientY - p.y) * 0.0045 * CAM_SENS));
  }
  p.x = e.clientX; p.y = e.clientY;
});
const endPtr = e => {
  if(mouseFire===e.pointerId){mouseFire=null;input.atkHeld=false;}
  const p = pointers.get(e.pointerId); if (!p) return;
  if (p.joy) { input.jx = input.jy = 0; joy.classList.remove("on"); }
  pointers.delete(e.pointerId);
};
stageEl.addEventListener("lostpointercapture",endPtr);
stageEl.addEventListener("pointerup", endPtr);
stageEl.addEventListener("pointercancel", endPtr);
stageEl.addEventListener("wheel", e => { camDist = Math.min(10, Math.max(2.6, camDist + e.deltaY * 0.004)); e.preventDefault(); }, { passive: false });
const moveCodes = new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowLeft","ArrowDown","ArrowRight"]);
let keyboardMoving = false;
function movementPaused() {
  return !!(askFrom || menu.classList.contains("open") || adv?.jeda());
}
addEventListener("keydown", e => {
  if(e.code==="Escape" && SK?.keyboardAim()){e.preventDefault();SK.cancelAim();return;}
  if (e.key === "Escape") { if (!(adv && adv.ui.kembali())) toggleAsk(); return; }
  if (adv && (adv.ui.mengatur() || askFrom || exiting)) return;
  if (e.code==="KeyV" && !e.altKey && !e.metaKey && !e.ctrlKey) {
    e.preventDefault(); if (!e.repeat) gantiTerbang(); return;
  }
  if (terbang && (e.code==="Space" || e.code==="KeyC")) {
    e.preventDefault();
    if (!e.repeat && siapTerbang()) vertikal.set(e.code,e.code==="Space"?1:-1);
    return;
  }
  if (adv && !e.repeat) { if (!terbang && e.code === "KeyT") adv.aksi(); if (e.code === "KeyM") adv.ui.bukaPeta(); if (e.code === "KeyB" && !adv.ui.kembali()) adv.ui.bukaTas(); if (e.code === "KeyH") adv.pakaiItem("perban"); }
  if (moveCodes.has(e.code)) {
    if (e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) ctrlStart=null; // Ctrl + arah hanya lari selama ditahan.
    if (!exiting && !movementPaused() && !e.repeat) input.keys.add(e.code);
    return;
  }
  if(e.code==="ControlLeft"||e.code==="ControlRight"){
    e.preventDefault();
    if(!e.repeat)ctrlStart=keyboardMoving ? null : performance.now();
  }
  if (/^(Control|Shift)(Left|Right)$/.test(e.code)) input.keys.add(e.code);
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) tryJump(); }
  if(e.code==="KeyK"&&!e.repeat&&!askFrom&&!adv?.jeda()){input.atkHeld=true;tryAttack();}
  if (e.code === "KeyJ" && !e.repeat) tryJump();
});
let ctrlStart=null;
addEventListener("keyup",e=>{
  vertikal.delete(e.code); input.keys.delete(e.code);
  if(e.code==="KeyK")input.atkHeld=false;
  if(ctrlStart!==null && (e.code==="ControlLeft"||e.code==="ControlRight")){
    if(performance.now()-ctrlStart<190 && !askFrom && !adv?.jeda())setSprint(!sprintOn);
    ctrlStart=null;
  }
});
function resetInput(){
  vertikal.clear();
  input.keys.clear();input.atkHeld=false;mouseFire=ctrlStart=null;pointers.clear();
  input.jx=input.jy=0;joy.classList.remove("on");queued=null;setSprint(false);
  speed=0; keyboardMoving=false;
  SK?.cancelAim();
}
addEventListener("blur",resetInput);
document.addEventListener("visibilitychange",()=>{ if(document.hidden) resetInput(); });
// LOMPAT (gratis) & LARI (nyala/mati, makan 1 MP tiap 2 meter)
const btnJump = document.getElementById("btnJump"), btnRun = document.getElementById("btnRun");
btnJump.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); tryJump(); });
btnRun.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); setSprint(!sprintOn); });
function setSprint(on) {
  if (!terbang && on && SK && SK.H.mp < 1) { runMsg("MP habis, belum bisa lari"); on = false; }
  sprintOn = on; btnRun.classList.toggle("on", on);
}
function runMsg(t) { const el = document.getElementById("castName"); if (!el) return; el.textContent = t; el.classList.add("on", "warn"); clearTimeout(runMsg.t); runMsg.t = setTimeout(() => el.classList.remove("on", "warn"), 1100); }
// ACCURANT-DIAG-FLIGHT • kontrol lokal, selalu mati saat mulai bermain.
// V = terbang / mendarat, Spasi = naik, C = turun, Ctrl = cepat.
// Tidak ada penulisan konfigurasi terbang ke data simpanan.
let terbang = false;
const asalTerbang = new THREE.Vector3();
const vertikal = new Map();
const gayaTerbang = document.createElement("style");
gayaTerbang.textContent = `
  .accFly { position:fixed; z-index:3; touch-action:none; user-select:none; cursor:pointer;
    -webkit-tap-highlight-color:transparent; box-sizing:border-box; color:#ffeac0;
    border:1.5px solid #d5ac72; font:700 11px system-ui,sans-serif; padding:0;
    background:linear-gradient(#463729ee,#1e1919f5); letter-spacing:.04em;
    box-shadow:inset 0 0 0 2px #241b16,inset 0 0 0 3px #b387504f,0 2px 7px #0006 }
  #accFlight {left:calc(max(22px,env(safe-area-inset-left)) + 114px);
    bottom:max(24px,calc(env(safe-area-inset-bottom) + 10px));width:84px;height:46px;border-radius:23px}
  #accFlight::before {content:"✧";display:block;font-size:17px;line-height:16px}
  #accFlight[aria-pressed=true],.accFly:active {color:#edffef;border-color:#a4e3c1;
    background:linear-gradient(#286553,#0e3029);box-shadow:inset 0 0 0 2px #172720,0 1px 10px #65ecb263}
  #accRise,#accDive {border-radius:50%;font-size:10px;display:none}
  #accRise::before,#accDive::before {content:"▲";display:block;font-size:14px}
  #accDive::before {content:"▼"}
  body.accFlying :is(#accRise,#accDive){display:block}
  body.accFlying :is(#btnJump,#pAksi,#pPulang),
  body:is(.pJeda,.pKonfirmasi,.duel-end) .accFly {visibility:hidden}
  @media(max-width:580px){#accFlight{width:72px;left:max(12px,env(safe-area-inset-left));bottom:32px}
    body:not(.portrait) #joyHint{display:none}}
`;
document.head.appendChild(gayaTerbang);
function tombolTerbang(id, label, hint) {
  const el = document.createElement("button");
  el.type = "button"; el.className = "accFly"; el.id = id;
  el.textContent = label; el.title = hint; el.setAttribute("aria-label",hint);
  el.addEventListener("contextmenu", e => e.preventDefault());
  document.body.appendChild(el);
  return el;
}
const sakelar = tombolTerbang("accFlight","TERBANG","Terbang dan tembus batas (V)");
const naik = tombolTerbang("accRise","NAIK","Tahan untuk naik (Spasi)");
const turun = tombolTerbang("accDive","TURUN","Tahan untuk turun (C)");
sakelar.setAttribute("aria-pressed","false");
function tataTerbang() {
  if (!terbang) return;
  // Ikuti skala dan inset tombol lompat milik game.
  const b = btnJump.getBoundingClientRect(), d = Math.max(44,b.width);
  for (const el of [naik,turun]) {
    el.style.width = el.style.height = d+"px";
    el.style.left = b.left+(b.width-d)/2+"px";
    el.style.top = b.top+(b.height-d)/2-(el===naik ? d+7 : 0)+"px";
  }
}
addEventListener("resize",tataTerbang);
function siapTerbang() {
  return !exiting && !playerKO && (!duel || duel.running) && !movementPaused();
}
function statusTerbang(on) {
  terbang = on;
  vertikal.clear();
  vy = 0;
  if (!on && sprintOn && SK?.H.mp < 1) setSprint(false);
  document.body.classList.toggle("accFlying",on);
  sakelar.textContent = on ? "DARAT" : "TERBANG";
  sakelar.setAttribute("aria-pressed",String(on));
  sakelar.title = on ? "Mendarat atau kembali ke titik lepas landas (V)" : "Terbang dan tembus batas (V)";
  sakelar.setAttribute("aria-label",sakelar.title);
  tataTerbang();
}
function daratAman(p) {
  // Lantai interior bertumpuk memakai pemilih tingkat sendiri.
  // Jangan mengubah tingkat atau melompat langsung ke ruangan dari luar.
  if (adv && (asalTerbang.x>200 || p.x>200 || adv.luar(p) ||
      ADVM.airTerbuka(p.x,p.z)!==null)) return false;
  if (adv) adv.dunia.update(p,time,0,true);
  const cek = p.clone();
  cek.y=tanahKaki(p);
  pushOut(cek,HR,true);
  if (Math.hypot(cek.x-p.x,cek.z-p.z)>.001) return false;
  if (level.circles.some(c=>!c.pohon&&Math.hypot(c.x-p.x,c.z-p.z)<c.r+HR-.001)) return false;
  return !dummies.some(d=>!d.ko && Math.hypot(d.g.position.x-p.x,d.g.position.z-p.z)<d.r+HR-.001);
}
function akhiriTerbang(paksaAsal=false) {
  if (!terbang) return;
  const p = hero.group.position;
  const kembali = paksaAsal || !daratAman(p);
  statusTerbang(false);
  if (kembali) {
    p.copy(asalTerbang);
    if (!paksaAsal) runMsg("Pijakan tidak aman · kembali ke awal terbang");
  }
  if (adv && !paksaAsal && kembali) adv.dunia.update(p,time,0,true);
  p.y = tanahKaki(p);
  camTarget.set(p.x,p.y+1.5,p.z);
  speed = 0; slide.set(0,0,0);
}
function gantiTerbang() {
  if (!siapTerbang()) return;
  if (terbang) { akhiriTerbang(); return; }
  const p=hero.group.position;
  if (vy!==0 || (adv && (adv.luar(p) || ADVM.airTerbuka(p.x,p.z)!==null))) {
    runMsg("Berpijak dulu untuk lepas landas"); return;
  }
  asalTerbang.copy(p);
  statusTerbang(true);
  const naik=Math.max(p.y,ground(p.x,p.z))+1;
  if(adv&&p.x<200)ADVM.vertikalPadat(p,naik,HR);
  else p.y=naik;
  camCur = camDist;
}
sakelar.addEventListener("click",()=>{sakelar.blur?.(); gantiTerbang();});
for (const [el,arah] of [[naik,1],[turun,-1]]) {
  el.addEventListener("pointerdown",e=>{
    e.preventDefault(); e.stopPropagation();
    if (!terbang || !siapTerbang()) return;
    try { el.setPointerCapture?.(e.pointerId); } catch { return; }
    vertikal.set(e.pointerId,arah);
  });
  for (const jenis of ["pointerup","pointercancel","lostpointercapture"])
    el.addEventListener(jenis,e=>vertikal.delete(e.pointerId));
}
function gerakTerbang(p,dt,diam) {
  if (diam) {vertikal.clear(); return;}
  let arah=0;
  for (const v of vertikal.values()) arah+=v;
  const cepat=sprintOn || input.keys.has("ControlLeft") || input.keys.has("ControlRight");
  const lantai = adv && p.x<=200 ? ADVM.airTerbuka(p.x,p.z) ?? ground(p.x,p.z) : 0;
  let target=Math.max(lantai+.35, p.y+Math.sign(arah)*dt*(cepat?12:5));
  if(adv&&p.x<200)for(const b of level.boxes){
    if(!b.cam||b.airKincir||b.khususEric||p.y<b.h)continue;
    if(p.x>b.x0-HR&&p.x<b.x1+HR&&p.z>b.z0-HR&&p.z<b.z1+HR)target=Math.max(target,b.h+.015);
  }
  if(adv&&p.x<=200)ADVM.vertikalPadat(p,target,HR);
  else p.y=target;
}
// Akhir kontrol ACCURANT-DIAG-FLIGHT

function tanahKaki(p){
  const y=ground(p.x,p.z);
  return adv&&p.x<200?Math.max(y,ADVM.benda(p,HR,"alas")):y;
}
function tryJump() {
  if (terbang) return;
  if (exiting || askFrom || hero.group.position.y > tanahKaki(hero.group.position)+0.01 || vy !== 0 || (adv && adv.jeda())) return;
  if (SK && (SK.locked() || SK.rooted())) return;
  if (duel && !duel.running) return;
  if (ACT.jog) ACT.jump.reset().play();
  vy = JUMP_V;
}
// SERANG: ketuk = ke lawan terdekat, tahan = menembak terus, tahan lalu geser = pilih arah sendiri (bidik.js)
if(playerId==="eric") {
  const shoot=document.getElementById("shoot");
  shoot.classList.add("ikon");shoot.textContent="";
  shoot.title="Serangan dasar · Klik kiri atau K";shoot.setAttribute("aria-label",shoot.title);
}
const BASIC_AIM = { k: "line", r: BASIC_RANGE, w: 0.6 };
aimButton(document.getElementById("shoot"), {
  camYaw: () => camYaw,
  onTap: () => requestAttack(null),
  onHold: () => { input.atkHeld = true; tryAttack(); },
  onHoldEnd: () => { input.atkHeld = false; },
  onAim: (aim) => SK.setAim(BASIC_AIM, aim),
  onFire: (aim) => requestAttack(aim.yaw),
  onEnd: () => SK.setAim(null, null),
  onCancel: () => runMsg("Serangan dibatalkan"),
});
document.getElementById("btnRig").addEventListener("click", e => {
  rig.visible = !rig.visible; e.currentTarget.classList.toggle("on", rig.visible);
});
let slow = 1;
document.getElementById("btnSlow").addEventListener("click", e => {
  slow = slow === 1 ? 0.25 : 1; e.currentTarget.classList.toggle("on", slow !== 1);
});
/* ---------- keluar: pintu ke Ruang Pelatihan, tombol Keluar, Esc, tombol back HP ---------- */
const askEl = document.getElementById("doorAsk"), askTitle = document.getElementById("doorAskTitle"), fadeEl = document.getElementById("fade");
let askMenuTitle = "Keluar dari arena?";
let askFrom = null;                    // "door" | "menu" | null
let doorArmed = true;                  // pintu baru bertanya lagi setelah murid menjauh
let exiting = null;                    // { kind, t }
function openAsk(from) {
  if (exiting || adv?.ui.terbuka() || adv?.mati) return;
  if(adv){
    resetInput();
    document.body.classList.add("pKonfirmasi");
    document.querySelector("#doorAsk p").textContent=EMBED?"Progres akan disimpan sebelum kembali ke pemilihan murid.":"Progres akan disimpan sebelum kembali ke titik aman.";
  }
  askFrom = from;
  askTitle.textContent = from === "door" ? "Pintu ke Ruang Pelatihan" : askMenuTitle;
  askEl.classList.add("open");
  if(adv)document.getElementById("doorStay").focus?.({preventScroll:true});
}
function closeAsk() {
  askEl.classList.remove("open");askFrom=null;
  if(adv){ document.body.classList.remove("pKonfirmasi");resetInput(); }
}
function toggleAsk() { if (askFrom) closeAsk(); else openAsk("menu"); }
function startExit() {
  if (exiting || !askFrom) return;
  if(adv && !adv.progres.simpan()){
    document.querySelector("#doorAsk p").textContent="Progres gagal disimpan. Periksa penyimpanan browser lalu coba lagi.";
    return;
  }
  akhiriTerbang(true);
  const kind = askFrom === "door" && level.exit ? "door" : "menu";
  closeAsk();
  exiting = { kind, t: 0 };
  input.jx = input.jy = 0; input.atkHeld = false; input.keys.clear(); joy.classList.remove("on");
  pointers.clear();
}
function finishExit() {
  const kind = exiting.kind;
  if (EMBED) { tellGame("accurant3d-exit", { to: kind === "door" ? "pelatihan" : "back" }); return; }
  // dibuka sendiri (bukan dari game): kembali ke titik mulai
  exiting = null; doorArmed = false;
  if (level.exit) level.exit.door.setOpen(0);
  if(adv) { adv.kembali(); fadeEl.style.opacity = "0"; return; }
  const sp = level.spawn; hero.group.position.set(sp.x, 0, sp.z); heroYaw = sp.yaw; camYaw = sp.camYaw; camPitch = 0.2; camDist = 5.4; camCur = camDist;
  camTarget.set(sp.x, 1.5, sp.z); speed = 0;
  fadeEl.style.opacity = "0";
}
if(!ADV)document.getElementById("btnExit").addEventListener("click", () => openAsk("menu"));
document.getElementById("doorStay").addEventListener("click", closeAsk);
document.getElementById("doorExit").addEventListener("click", startExit);
addEventListener("message", e => {
  if (e.source !== window.parent || !e.data) return;
  if (e.data.type === "accurant3d-back" && !(adv && adv.ui.kembali())) toggleAsk();   // tombol back HP (diteruskan game)
});

// menu pilih arena
const menu = document.getElementById("arenaMenu"), loadingEl = document.getElementById("loading");
document.getElementById("btnArena").addEventListener("click", () => menu.classList.toggle("open"));
menu.addEventListener("click", e => {
  const b = e.target.closest("[data-k]");
  if (!b) { if (e.target === menu) menu.classList.remove("open"); return; }
  menu.classList.remove("open");
  if (b.dataset.k === levelKey) return;
  switchLevel(b.dataset.k);
});
function switchLevel(key) {
  loadingEl.textContent = "Memuat " + LEVELS[key].name + "…";
  loadingEl.classList.add("show");
  input.jx = input.jy = 0; input.atkHeld = false;
  setTimeout(() => {
    loadLevel(key);
    renderer.compile(scene, camera);
    last = performance.now();
    requestAnimationFrame(() => loadingEl.classList.remove("show"));
  }, 40);
}

/* ---------- arah gerak dari joystick / keyboard (relatif kamera) ---------- */
function moveInput(paused=movementPaused()) {
  if (paused) return {dir:new THREE.Vector3(), mag:0, keyboard:false};
  const left  = input.keys.has("KeyA") || input.keys.has("ArrowLeft");
  const right = input.keys.has("KeyD") || input.keys.has("ArrowRight");
  const up    = input.keys.has("KeyW") || input.keys.has("ArrowUp");
  const down  = input.keys.has("KeyS") || input.keys.has("ArrowDown");
  const keyboard = left || right || up || down;
  const mx = keyboard ? right-left : input.jx;
  const my = keyboard ? down-up : input.jy;
  let mag = Math.min(1, Math.hypot(mx, my));
  if (mag < 0.15) mag = 0;
  const dir = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)).multiplyScalar(-my)
    .add(new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw)).multiplyScalar(mx));
  if (dir.lengthSq() > 1e-6) dir.normalize();
  return { dir, mag, keyboard };
}

/* ---------- serangan dasar: satu tembakan lurus, jangkauan 5 meter ---------- */
const AUTO_R = 16;                     // ketuk: menghadap lawan terdekat sampai sejauh ini
// range: jangkauan serangan / skill (sasaran di dalam jangkauan didahulukan)
function pilihDasar(range, manual=null) {
  const { dir, mag } = moveInput();
  const yaw = mag > 0 ? Math.atan2(dir.x, dir.z) : heroYaw;   // arah joystick, kalau diam: arah hadap
  const hp = hero.group.position;
  // lawan terdekat (yang searah joystick sedikit didahulukan); tidak ada lawan: lurus ke depan
  let best = null, bestS = Infinity;
  for (const d of dummies) {
    if (d.ko) continue;
    const dx = d.g.position.x - hp.x, dz = d.g.position.z - hp.z, dist = Math.hypot(dx, dz);
    if (dist > AUTO_R) continue;
    const to = Math.atan2(dx, dz), a = Math.abs(angDiff(to, yaw));
    if(manual!==null && (Math.abs(angDiff(to,manual))>.22 || dist>range+d.r))continue;
    const sc = manual!==null ? Math.abs(angDiff(to,manual))*20+dist : dist * (1 + a / Math.PI) + (range && dist > range + 0.5 ? 40 : 0);
    if (sc < bestS) { bestS = sc; best = d; }
  }
  return {target:best, yaw:best?Math.atan2(best.g.position.x-hp.x,best.g.position.z-hp.z):yaw};
}
function aimYawFor(range){ return pilihDasar(range).yaw; }
/** yaw: arah pilihan pemain (geser tombol SERANG); kosong = lawan terdekat. */
function tryAttack(yaw = null) {
  if (exiting || askFrom || menu.classList.contains("open") || SK?.keyboardAim() || basicCd > 1e-8 || (adv && adv.jeda())) return false;
  if (SK && SK.actBlocked()) return false;
  if (duel && !duel.running) return false;
  if (atk && (atk.skill ? atk.t < ATK[atk.i].chain : !atk.released)) return false;     // gerakan sebelumnya belum selesai
  if (atk) ATK[atk.i].fadeOut = true;
  const i = hero.basic?.() ?? 0, a = ATK[i];
  a.act.reset(); a.act.paused = false; a.act.play(); a.fadeOut = false;
  const lock=pilihDasar(BASIC_RANGE,yaw), blind=SK && SK.blind();
  atk = { i,t:0,released:false,target:lock.target,manual:yaw!==null||blind,
          aimYaw:(yaw??lock.yaw)+(blind?(Math.random()-.5)*.9:0) };
  basicCd = jedaDasar + (input.atkHeld ? Math.min(0,basicCd) : 0);
  return true;
}
/** Ketukan yang datang sedikit terlalu cepat tidak hilang: dijalankan begitu gerakan sebelumnya selesai. */
function requestAttack(yaw) { if (!tryAttack(yaw)) queued = { yaw, t: 0.45 }; }

/* ---------- gerakan skill: pakai klip serangan / angkat tongkat / tancap tongkat ---------- */
const CAST_IDX = { shot: 0, sweep: 1, slam: 2, raise: 3, plant: 4 };
function startCast(name, yaw, fn, slot) {
  const i = hero.skill?.(slot) ?? CAST_IDX[name] ?? 0;
  if (atk) ATK[atk.i].fadeOut = true;
  const a = ATK[i];
  a.act.reset(); a.act.paused = false; a.act.play(); a.fadeOut = false;
  atk = { i, t: 0, released: false, aimYaw: yaw, skill: fn };
  queued = null;
}

/* ---------- loop ---------- */
let last = performance.now(), hilang=false, ditutup=false;
renderer.domElement.addEventListener("webglcontextlost",e=>{
  if(ditutup)return;
  e.preventDefault();
  hilang=true;
  loadingEl.classList.add("show");
});
renderer.domElement.addEventListener("webglcontextrestored",()=>{
  if(ditutup)return;
  // Listener internal Three sudah membangun ulang state dan cache WebGL.
  const bahan=new Set();
  scene.traverse(o=>{
    if(o.instanceMatrix)o.instanceMatrix.needsUpdate=true;
    if(o.instanceColor)o.instanceColor.needsUpdate=true;
    for(const m of [o.material,o.customDepthMaterial].flat())if(m)bahan.add(m);
  });
  for(const m of bahan){
    for(const t of Object.values(m))if(t?.isTexture&&t.image)t.needsUpdate=true;
    m.needsUpdate=true;
  }
  renderer.shadowMap.needsUpdate=true;
  renderer.compile(scene,camera);
  last=performance.now();
  hilang=false;
  loadingEl.classList.remove("show");
  gambar();
});
const tmp = new THREE.Vector3(), off = new THREE.Vector3(), probe = new THREE.Vector3();
const RUN_SPEED = 4.0;                 // jalan cepat / jogging
const SPRINT_SPEED = 6.6;              // LARI: lebih cepat, makan MP
const SPRINT_MP_PER_M = 0.5;           // 1 MP tiap 2 meter
const CAM_HOLD = 1.4;                  // setelah kamera digeser, tunggu segini sebelum ikut lagi
const CAM_FIGHT = 0.5;                 // setelah menyerang, kamera tetap ke sasaran sebentar
const CAM_TURN = 1.25;                 // kecepatan putar kamera mengikuti belokan (radian/detik)
const JUMP_V = 5.3, GRAV = 15;         // lompat setinggi ~0,9 m
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }

// jalan otomatis saat keluar: pintu terbuka, murid berbalik ke pintu lalu melangkah masuk, layar menggelap
function exitMove(dtReal) {
  const e = exiting, ex = level.exit;
  e.t += dtReal;
  const none = { dir: new THREE.Vector3(), mag: 0 };
  if (e.kind !== "door") {
    fadeEl.style.opacity = String(Math.min(1, e.t / 0.45));
    if (e.t > 0.55 && !e.done) { e.done = true; finishExit(); }
    return none;
  }
  ex.door.setOpen(e.t / 0.9);
  heroYaw += angDiff(ex.yaw, heroYaw) * Math.min(1, dtReal * 7);
  camYaw += angDiff(ex.yaw + Math.PI, camYaw) * Math.min(1, dtReal * 3.5);
  camPitch += (0.14 - camPitch) * Math.min(1, dtReal * 3);
  camDist += (4.3 - camDist) * Math.min(1, dtReal * 3);
  fadeEl.style.opacity = String(Math.max(0, Math.min(1, (e.t - 1.05) / 0.85)));
  if (e.t > 2.05 && !e.done) { e.done = true; finishExit(); }
  if (e.t < 0.75) return none;
  const hp = hero.group.position, dx = ex.inX - hp.x, dz = ex.inZ - hp.z, len = Math.hypot(dx, dz);
  if (len < 0.15) return none;
  return { dir: new THREE.Vector3(dx / len, 0, dz / len), mag: 0.62 };
}

function step(dtReal) {
  if(adv && (adv.ui.mengatur() || askFrom)){
    world.update(time,camera);
    return;
  }
  const dt = Math.min(dtReal, 0.05) * slow;
  time += dt;
  const paused = !exiting && movementPaused();
  if (paused && (input.keys.size || vertikal.size)) resetInput();
  const { dir, mag, keyboard=false } = exiting ? exitMove(dtReal) : moveInput(paused);

  // serangan berjalan?
  let rooted = false;
  if (atk) {
    const a = ATK[atk.i];
    atk.t += dt;
    rooted = atk.t < a.cancel;
    if(!atk.skill && !atk.manual && !atk.released){
      if(!atk.target || atk.target.ko || !dummies.includes(atk.target)) atk.target=pilihDasar(BASIC_RANGE).target;
      if(atk.target) {
        const p=atk.target.g.position, me=hero.group.position;
        atk.aimYaw=Math.atan2(p.x-me.x,p.z-me.z);
      }
    }
    heroYaw += angDiff(atk.aimYaw, heroYaw) * Math.min(1, dt * 22);
    if (!atk.released && atk.t >= a.release) {
      atk.released = true;
      if (atk.skill) atk.skill();            // skill murid (skills.js)
      else {
        hero.group.updateMatrixWorld(true);
        const from = hero.staffTip.getWorldPosition(new THREE.Vector3());
        fireBolt(from, new THREE.Vector3(Math.sin(atk.aimYaw), 0, Math.cos(atk.aimYaw)), "player", hero.group.position,hero,atk.target,atk.manual);
      }
    }
    const done = atk.t >= a.clip.duration;
    const cancel = !rooted && mag > 0;                   // gerak membatalkan sisa animasi (seperti game MOBA)
    if (done || cancel) { a.fadeOut = true; atk = null; }
  }
  basicCd = basicCd>0 ? basicCd-dt : 0;
  document.getElementById("shoot").style.setProperty("--cd", Math.max(0,basicCd)/jedaDasar*360+"deg");
  if (queued) { queued.t -= dt; if (tryAttack(queued.yaw) || queued.t <= 0) queued = null; }
  else if (input.atkHeld) tryAttack();

  // gerak dengan percepatan halus; LARI lebih cepat (makan MP)
  const locked = SK && (SK.locked() || SK.rooted() || (duel && !duel.running && !exiting));
  const sprinting = (sprintOn || input.keys.has("ControlLeft") || input.keys.has("ControlRight") || input.keys.has("ShiftLeft") || input.keys.has("ShiftRight")) && mag > 0 && !(SK && SK.heavy()) && (terbang || !(SK && SK.H.mp < 1));
  if (!terbang && sprintOn && SK && SK.H.mp < 1) { setSprint(false); runMsg("MP habis, lari berhenti"); }
  const want = rooted || atk || locked ? 0 : (mag > 0 ? (terbang ? (sprinting ? 22 : 9) : sprinting ? SPRINT_SPEED : RUN_SPEED) * (SK ? SK.speedMul() : 1) * Math.max(0.55, mag) : 0);
  // Keyboard berhenti saat tombol dilepas. Joystick tetap punya perlambatan halus.
  if (!want && (keyboard || keyboardMoving || paused)) speed=0;
  else speed += (want - speed) * Math.min(1, dt * (want > speed ? 9 : 12));
  keyboardMoving = keyboard;
  const prevYaw = heroYaw;
  if (!atk && !locked && mag > 0) heroYaw += angDiff(Math.atan2(dir.x, dir.z), heroYaw) * Math.min(1, dt * 11);
  yawVel = angDiff(heroYaw, prevYaw) / Math.max(dt, 1e-4);
  hero.group.rotation.y = heroYaw;
  const hp = hero.group.position;
  const px = hp.x, pz = hp.z;
  // Langkah WASD mengikuti kamera langsung, walau tubuh masih berputar.
  if (speed > 0.02) hp.addScaledVector(keyboard ? dir : tmp.set(Math.sin(heroYaw), 0, Math.cos(heroYaw)), speed * dt);
  if (!exiting || exiting.kind !== "door"){
    const dx=hp.x-px,dz=hp.z-pz,n=adv?Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18)):1;
    hp.x=px;hp.z=pz;
    for(let i=0;i<n;i++){hp.x+=dx/n;hp.z+=dz/n;pushOut(hp,HR)}
  }   // keluar lewat pintu: boleh masuk ke lengkung pintu
  // menabrak tembok: langkah melambat (tidak berlari di tempat sambil menembus tembok)
  if (speed > 0.02 && dt > 0) {
    const moved = Math.hypot(hp.x - px, hp.z - pz) / dt;
    if (moved < speed * 0.35) speed = Math.max(moved, speed * 0.6);
  }
  if (slide.lengthSq() > 1e-6) { const sl = slide.clone().multiplyScalar(Math.min(1, dt * 8)); hp.add(sl); slide.sub(sl); pushOut(hp, HR); }   // terdorong skill lawan
  // lari: 1 MP tiap 2 meter yang benar-benar ditempuh
  if (!terbang && sprinting && SK && !exiting) {
    sprintAcc += Math.hypot(hp.x - px, hp.z - pz) * SPRINT_MP_PER_M;
    if (sprintAcc >= 1) { const n = Math.floor(sprintAcc); sprintAcc -= n; SK.H.mp = Math.max(0, SK.H.mp - n); }
  }
  // lompat
  const air=!terbang&&adv&&playerId==="eric"?ADVM.airTerbuka(hp.x,hp.z):null;
  const floorY=air??tanahKaki(hp);
  if (terbang) gerakTerbang(hp,dt,paused || locked || rooted);
  else if (air!==null || vy !== 0 || ((!adv || hp.x<=200) && hp.y > ground(px,pz)+.001)) {
    vy -= GRAV * dt;
    const targetY=Math.max(floorY,hp.y+vy*dt);
    if(adv&&hp.x<=200&&vy!==0&&air===null){
      if(ADVM.vertikalPadat(hp,targetY,HR))vy=0;
    }else hp.y=targetY;
    if(air!==null && hp.y<=air){
      vy=0;
      if(!adv.mati){
        slide.set(0,0,0);speed=0;
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6;
          sprite(sparkTex,hp.clone(),.14,.32+.08*(j%3),
            new THREE.Vector3(Math.cos(a)*1.8,1.1+j%3,Math.sin(a)*1.8),.85,.12);
        }
        adv.kenaAir();
      }
    }
    if(adv&&hp.x>500&&hp.y>floorY+.68){hp.y=floorY+.68;vy=Math.min(0,vy)}
    if(air===null && hp.y<=floorY){
      if(vy < -3) sprite(sparkTex,tmp.copy(hp).setY(floorY+.05),.5,.25,null,.5,3);
      vy=0;
    }
  } else hp.y=floorY;

  // bobot animasi (semua dicampur halus)
  runW += ((terbang ? 0 : Math.min(1, speed / (RUN_SPEED * 0.5))) - runW) * Math.min(1, dt * 12);
  let atkSum = 0;
  for (const a of ATK) {
    const target = atk && ATK[atk.i] === a && !a.fadeOut ? 1 : 0;
    const rate = target > a.w ? 1 / 0.07 : 1 / 0.18;
    a.w = target > a.w ? Math.min(target, a.w + dt * rate) : Math.max(target, a.w - dt * rate);
    if (a.w === 0 && !(atk && ATK[atk.i] === a)) a.act.paused = true;
    a.act.setEffectiveWeight(a.w); atkSum += a.w;
  }
  const loco = Math.max(0, 1 - atkSum);
  airW += ((terbang ? 0 : hp.y > floorY + 0.05 ? 1 : 0) - airW) * Math.min(1, dt * 14);
  ACT.jump.setEffectiveWeight(loco * airW);
  ACT.idle.setEffectiveWeight(loco * (1 - airW) * (1 - runW));
  const stride = loco * (1 - airW) * runW;
  const sprintMix = ACT.jog ? THREE.MathUtils.smoothstep(speed, RUN_SPEED, SPRINT_SPEED) : 1;
  ACT.jog?.setEffectiveWeight(stride * (1-sprintMix)).setEffectiveTimeScale(Math.max(.6,speed/RUN_SPEED));
  ACT.run.setEffectiveWeight(stride * sprintMix);
  ACT.run.setEffectiveTimeScale(Math.max(0.6, speed / (ACT.jog ? SPRINT_SPEED : RUN_SPEED)));
  mixer.update(playerKO ? 0 : dt);
  hero.bones.root.rotation.x += ((playerKO ? -1.45 : terbang ? Math.min(.32,speed*.022) : 0) - hero.bones.root.rotation.x) * Math.min(1, dt * 4);   // kalah: rebah

  // condong ke arah belokan saat lari
  const leanT = Math.max(-0.16, Math.min(0.16, -yawVel * 0.045)) * runW;
  lean += (leanT - lean) * Math.min(1, dt * 8);
  hero.bones.root.rotation.z = lean;

  // kristal bercahaya saat mengayun
  const charge = atk ? Math.min(1, atk.t / ATK[atk.i].release) : 0;
  if (hero.crystalMat) hero.crystalMat.emissiveIntensity = 0.55 + charge * 2.2;

  // peluru sihir (lurus, tanpa mengejar): pecah saat kena boneka, tembok, tiang, atau peti
  boltLight.intensity = 0;
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i];
    b.t += dt;
    // Sapuan pendek mencegah bilah melewati musuh kecil atau tembok pada FPS rendah.
    let hit=null,spent=false;
    const part=Math.ceil(16*dt/.085),pos=b.core.position;
    for(let k=0;k<part;k++){
      const ds=16*dt/part;
      b.dist+=ds;pos.addScaledVector(b.dir,ds);
      if(Math.hypot(pos.x-b.x0,pos.z-b.z0)>BASIC_RANGE || b.dist>BASIC_RANGE*2 ||
         boltBlocked(pos) || pos.y<ground(pos.x,pos.z)-.03){spent=true;break;}
      hit=b.owner==="bot"?(!playerKO&&kena(pos,playerUnit)?playerUnit:null):dummies.find(d=>kena(pos,d));
      if(hit)break;
    }
    if(b.leaf)b.core.rotateY(dt*9);
    boltLight.color.set(b.leaf?0xafff62:0x7fb0ff);
    boltLight.position.copy(pos); boltLight.intensity = 3;
    if(Math.random()<.9&&(!ADV||ADVM.G.jejak))sprite(b.leaf?daunTex:sparkTex,pos,.14,.18,b.dir.clone().multiplyScalar(-.5),.8,-.5);
    const bdmg=11+Math.floor(Math.random()*6);
    const absorbed=SK?.absorb(pos,bdmg)||bot?.sk.absorb(pos,bdmg);
    if(hit||spent||absorbed){
      burst(pos,hit?14:5,b.leaf?daunTex:sparkTex);
      if(hit&&!absorbed){
        const push=b.dir.clone().setY(0).normalize();
        if(b.owner==="bot")bot.sk.hitBasic(playerUnit,bdmg,push,2.6);
        else {
          hit.hits++;
          SK.hitBasic(hit,bdmg,push,2.6*(hit.type==="armor" ? .7:1));
        }
      }
      removeBolt(i);
    }
  }

  // partikel
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.life -= dt;
    if (f.life <= 0) { lepasEfek(f); fx.splice(i, 1); continue; }
    const k = f.life / f.max;
    f.s.position.addScaledVector(f.vel, dt);
    if (!f.text) f.s.scale.setScalar(Math.max(0.01, f.size * (1 + f.grow * (1 - k))));
    f.s.material.opacity = f.op * (f.text ? Math.min(1, k * 2) : k);
  }

  // boneka: pegas goyang + kilatan
  for (const d of dummies) {
    d.vx += (-d.ax * 60 - d.vx * 5) * dt; d.vz += (-d.az * 60 - d.vz * 5) * dt;
    d.ax += d.vx * dt; d.az += d.vz * dt;
    d.pivot.rotation.x = d.ax; d.pivot.rotation.z = d.az;
    d.flash = Math.max(0, d.flash - dt);
    const f = d.flash > 0 ? 1 : 0;
    for (const m of d.mats) m.emissive.setRGB(0.25 * f, 0.4 * f, 0.9 * f);
  }

  if (SK) SK.update(dt);
  if (bot) bot.update(dt);
  if(adv){
    boltLight.visible=ADVM.G.sinar;
    if(hero.group.userData.bayang!==ADVM.G.karakter){
      hero.group.userData.bayang=ADVM.G.karakter;
      hero.group.traverse(o=>{if(o.isMesh){o.userData.caster??=o.castShadow;o.castShadow=o.userData.caster&&ADVM.G.karakter}});
    }
  }
  if (adv) { adv.update(dt, dtReal, camYaw); sun.position.set(hp.x - 14, 32+floorY, hp.z + 18); sun.target.position.set(hp.x, floorY, hp.z); }   // bayangan ikut murid di dunia luas
  if (duel) duelStep(dtReal);

  // pintu keluar: dekat lingkaran di depan pintu -> tanya dulu
  const ex = level.exit;
  if (ex) {
    const d = Math.hypot(hp.x - ex.x, hp.z - ex.z);
    ex.near = !terbang && d < ex.r && !exiting;
    if (!exiting) {
      if (!terbang && d < ex.r) { if (doorArmed && !askFrom) { openAsk("door"); doorArmed = false; } }
      else if (d > ex.r + 0.6) { doorArmed = true; if (askFrom === "door") closeAsk(); }
    }
  }

  level.update(time, dt);

  // kamera ikut berputar ke belakang murid, jadi yang dibidik selalu terlihat di depan.
  // Tidak berputar selama pemain menggeser kamera atau sedang membidik (arah bidikan tetap).
  camHold = Math.max(0, camHold - dtReal);
  if (CAM_FOLLOW && !keyboard && !exiting && !isAiming() && !SK?.keyboardAim()) {
    const behind = angDiff(heroYaw + Math.PI, camYaw);
    if (atk) { if (camHold <= CAM_FIGHT) { camYaw += behind * Math.min(1, dt * 3.4); camHold = CAM_FIGHT; } }   // menghadap ke sasaran
    else if (camHold <= 0 && speed > 0.4) camYaw += Math.sin(behind) * CAM_TURN * Math.min(1, speed / RUN_SPEED) * dt;   // lari ke arah kamera: tidak berbalik mendadak
  }
  // kamera orang ketiga: mengikuti halus, tidak pernah masuk ke tembok/menara
  camTarget.lerp(tmp.copy(hp).setY((!terbang && air===null?floorY:hp.y)+1.5), Math.min(1, dtReal * 9));
  if (!terbang && ADV && hp.x>200) {
    const mid=Math.round(hp.x/48)*48;
    if(mid===528){
      camTarget.x=THREE.MathUtils.clamp(camTarget.x,mid-5.55,mid+5.55);
      camTarget.z=THREE.MathUtils.clamp(camTarget.z,-1.73,7.2);
    }
    if(mid===240&&adv?.tingkat.tangga){
      camTarget.z=Math.max(-5.15,camTarget.z);
    }
    camTarget.x=mid+THREE.MathUtils.clamp(camTarget.x-mid,-6.69,6.69);
    camTarget.z=THREE.MathUtils.clamp(camTarget.z,-7.22,7.22);
  }
  const cp = Math.cos(camPitch);
  off.set(Math.sin(camYaw) * cp, Math.sin(camPitch), Math.cos(camYaw) * cp);
  let allow = camDist;
  if(adv&&hp.x<200&&!camFree(camTarget,.19))camTarget.copy(hp).y+=1.46;
  const M = 0.26, N = Math.max(24,Math.ceil(camDist/.18));
  for (let k = 1; (!terbang||adv) && k <= N; k++) {
    const s = k / N * camDist;
    if (!camFree(probe.copy(camTarget).addScaledVector(off, s), M)) {
      let lo = (k - 1) / N * camDist, hi = s;
      for (let j = 0; j < 8; j++) { const m = (lo + hi) / 2; if (camFree(probe.copy(camTarget).addScaledVector(off, m), M)) lo = m; else hi = m; }
      allow = lo; break;
    }
  }
  // Pindah ke sudut yang bebas sebelum masuk ke tubuh karakter.
  if(adv&&hp.x<200&&allow<.85){
    for(const v of [.48,.86,1.24]){
      const u=Math.cos(v);
      tmp.set(Math.sin(camYaw)*u,Math.sin(v),Math.cos(camYaw)*u);
      let s=0;
      while(s<Math.min(2.2,camDist)&&camFree(probe.copy(camTarget).addScaledVector(tmp,s+.13),M))s+=.13;
      if(s>allow){off.copy(tmp);allow=s}
      if(s>=1.36)break;
    }
  }
  const jarakAman=allow<camDist?Math.max(.05,allow-.17):allow;
  camCur=Math.min(allow,camCur+(jarakAman-camCur)*(1-Math.exp(-dtReal*(allow<camCur?15:5))));
  camera.position.copy(camTarget).addScaledVector(off, camCur);
  hero.group.visible = camCur > 0.6;           // kamera terjepit tembok: murid disembunyikan, kamera tidak masuk ke tembok
  if(ADV&&camCur<.01)camera.lookAt(probe.copy(camTarget).sub(off));else camera.lookAt(camTarget);
  camera.rotateX(0.12 * (1 - Math.min(1, Math.max(0, camPitch) / 0.9)));
  if (SK) SK.camShake(camera,ADVM?.G.guncang!==false);
  if (bot) placeTag();
  if (adv) { camera.updateMatrixWorld(); adv.papanNama(); }

  world.update(time, camera);
}

function onResize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = ADV ? ADVM.G.fov : camera.aspect < 1 ? 70 : 55;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  document.body.classList.toggle("portrait", innerHeight > innerWidth);
}
addEventListener("resize", onResize); onResize();

/* ---------- skill murid (data arena3d/murid.js) ---------- */

SK = createSkills({
  scene, hero, dummies, muridId, camera, ground, lights: { hemi, sun },
  self: () => (bot || ADV ? playerUnit : null), foe: () => (bot ? bot.unit : null),
  blocked: (p) => boltBlocked(p),
  pushWalls: (p, r) => pushWalls(p, r),
  moveHero: (p, wallsOnly) => { hero.group.position.set(p.x, terbang ? hero.group.position.y : ground(p.x,p.z), p.z); if (wallsOnly) pushWalls(hero.group.position, HR); else pushOut(hero.group.position, HR); },
  getYaw: () => heroYaw,
  setYaw: (y) => { heroYaw = y; hero.group.rotation.y = y; },
  camYaw: () => camYaw,
  aimYaw: (range) => aimYawFor(range),
  busy: () => !!(exiting || askFrom || menu.classList.contains("open") || (adv && adv.jeda()) || (duel && !duel.running)),
  casting: () => !!(atk && atk.skill && !atk.released),
  playCast: startCast,
  makeGhost: () => {          // bayangan Julian: murid kedua tembus pandang yang meniru gerak
    const g = buildHero(THREE);
    const mat = new THREE.MeshBasicMaterial({ color: 0xcfd6ea, transparent: true, opacity: 0.36, depthWrite: false });
    g.group.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; } });
    g.group.visible = false; scene.add(g.group); return g;
  },
});
// kristal tongkat berwarna sihir murid (tembakan biasa tetap tanpa elemen)
if (hero.crystalMat) { hero.crystalMat.emissive = new THREE.Color(SK.murid.warna); hero.crystalMat.color = new THREE.Color(SK.murid.warna).lerp(new THREE.Color(0xffffff), 0.4); }
if (!EMBED) { try { localStorage.setItem("accurant3d.murid", SK.murid.id); } catch (_) { } }

/* ---------- duel 1 lawan 1 melawan bot murid (Benteng Arena, ?lawan=) ---------- */
// murid pemain sebagai "unit" di daftar sasaran bot: HP/MP milik pemain, serangan bot lewat SK.defend
playerUnit = {
  g: hero.group, pivot: new THREE.Object3D(), mats: [], r: HR, type: "murid", mobile: true,
  vx: 0, vz: 0, ax: 0, az: 0, hits: 0, flash: 0, isPlayer: true,
  get hp() { return SK.H.hp; }, set hp(v) { SK.H.hp = Math.max(0, v); },
  get mp() { return SK.H.mp; }, set mp(v) { SK.H.mp = Math.max(0, v); },
  get maxHp() { return SK.H.maxHp; }, set maxHp(v) { },
  get maxMp() { return SK.H.maxMp; }, set maxMp(v) { },
  ext: {
    defend: (v, o) => SK.defend(v, o),
    push: (dir, m) => { const v = dir.clone(); v.y = 0; if (v.lengthSq() < 1e-6) return; v.setLength(m); slide.add(v); },
    pullTo: (P, dt) => { const hp = hero.group.position, v = P.clone().sub(hp).setY(0), l = v.length(); if (l > 0.05) { hp.addScaledVector(v.normalize(), Math.min(l, 3.2 * dt)); pushWalls(hp, HR); } },
    onKO: () => { if (!ADV) duelOver(false); },
  },
};
const duelUI = {};
function setupDuel() {
  const sp = level.spawn;
  const foeSpot = { x: -sp.x * 0.85, z: -sp.z * 0.85 };     // seberang titik mulai pemain
  bot = createBot({
    scene, buildEric: eric, foeId: LAWAN, pos: foeSpot, yaw: Math.atan2(sp.x - foeSpot.x, sp.z - foeSpot.z),
    playerUnit, playerPos: () => hero.group.position,
    blocked: (p) => boltBlocked(p), pushWalls: (p, r) => pushWalls(p, r), pushOut: (p, r) => pushOut(p, r),
    optimize: Q.has("full") ? null : optimizeHero,
    makeGhost: () => { const g = buildHero(THREE); const mat = new THREE.MeshBasicMaterial({ color: 0xffd6cf, transparent: true, opacity: 0.36, depthWrite: false }); g.group.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; } }); g.group.visible = false; scene.add(g.group); return g; },
    running: () => !!(duel && duel.running),
    basicRange: BASIC_RANGE,
    onBasic: (from,dir,source) => fireBolt(from,dir,"bot",bot.group.position,source,playerUnit,true),
    onKO: () => duelOver(true),
  });
  dummies.push(bot.unit); SK.initUnit(bot.unit);
  // HUD lawan (kanan atas) + papan nama kecil di atas kepala
  duelUI.stat = makeStatBox("eStat", bot.murid, "foe");
  duelUI.tag = document.createElement("div"); duelUI.tag.className = "hud etag";
  duelUI.tag.innerHTML = `<b></b><span class="hp"><i></i></span><span class="mp"><i></i></span>`;
  duelUI.tag.querySelector("b").textContent = bot.murid.nama;
  duelUI.tag.style.setProperty("--c", bot.murid.warna);
  document.body.appendChild(duelUI.tag);
  duelUI.count = document.getElementById("countdown");
  document.getElementById("resAgain").addEventListener("click", () => { hideResult(); restartDuel(); });
  document.getElementById("resExit").addEventListener("click", () => { hideResult(); askFrom = "menu"; startExit(); });
  document.getElementById("arenaName").textContent = "DUEL · " + SK.murid.nama.toUpperCase() + " VS " + bot.murid.nama.toUpperCase();
  restartDuel();
}
function restartDuel() {
  if (terbang) statusTerbang(false);
  const sp = level.spawn, foeSpot = { x: -sp.x * 0.85, z: -sp.z * 0.85 };
  hero.group.position.set(sp.x, 0, sp.z); heroYaw = sp.yaw; hero.group.rotation.y = heroYaw;
  camYaw = sp.camYaw; camPitch = 0.2; camDist = 5.4; camTarget.set(sp.x, 1.5, sp.z);
  for (let i = bolts.length - 1; i >= 0; i--) removeBolt(i);
  atk = null; queued = null; basicCd = 0; camHold = 0; speed = 0; vy = 0; slide.set(0, 0, 0); playerKO = false; setSprint(false);
  hero.bones.root.rotation.x = 0;
  SK.reset();
  bot.reset(foeSpot, Math.atan2(sp.x - foeSpot.x, sp.z - foeSpot.z));
  SK.initUnit(bot.unit);
  duel = { running: false, t: 0, count: 3.2, over: null, overT: 0 };
}
function duelStep(dtReal) {
  const d = duel;
  if (d.count > 0) {
    d.count -= dtReal;
    const n = Math.ceil(d.count - 0.2);
    const txt = d.count <= 0.2 ? "MULAI!" : String(Math.max(1, n));
    if (duelUI.count.textContent !== txt) { duelUI.count.textContent = txt; duelUI.count.classList.remove("pop"); void duelUI.count.offsetWidth; duelUI.count.classList.add("pop"); }
    duelUI.count.classList.add("show");
    if (d.count <= 0) { d.running = true; setTimeout(() => duelUI.count.classList.remove("show"), 650); }
  } else if (d.running) d.t += dtReal;
  if (d.over && !d.shown) { d.overT += dtReal; if (d.overT > 1.4) { d.shown = true; showResult(d.over === "win"); } }
  const H = bot.sk.H; duelUI.stat.set(H.hp, H.maxHp, H.mp, H.maxMp, H.shieldT > 0 ? (H.blocks ? "Tahan " + H.blocks + "x" : H.shield > 0 ? "Shield " + Math.round(H.shield) : "") : "");
}
function duelOver(won) {
  if (!duel || duel.over) return;
  akhiriTerbang(true);
  duel.running = false; duel.over = won ? "win" : "lose"; duel.overT = 0;
  if (!won) { playerKO = true; atk = null; setSprint(false); }
  tellGame("accurant3d-result", { won, foe: LAWAN, murid: SK.murid.id, time: Math.round(duel.t) });
}
function showResult(won) {
  const el = document.getElementById("duelResult");
  el.classList.toggle("win", won); el.classList.toggle("lose", !won);
  document.getElementById("resTitle").textContent = won ? "MENANG!" : "KALAH";
  document.getElementById("resSub").textContent = SK.murid.nama + " vs " + bot.murid.nama + " · " + Math.round(duel.t) + " detik" +
    (won ? " · sisa HP " + Math.round(SK.H.hp) + "/" + SK.H.maxHp : " · HP " + bot.murid.nama + " tersisa " + Math.round(bot.sk.H.hp));
  document.getElementById("resNote").textContent = "Hadiah duel real-time menyusul.";
  el.classList.add("open"); document.body.classList.add("duel-end");
}
function hideResult() { document.getElementById("duelResult").classList.remove("open"); document.body.classList.remove("duel-end"); }
const tagV = new THREE.Vector3();
function placeTag() {
  const t = duelUI.tag; if (!t) return;
  tagV.copy(bot.group.position).setY(bot.group.position.y + 2.0).project(camera);
  const on = tagV.z < 1 && !bot.unit.ko && !(duel && duel.count > 0.2) && Math.abs(tagV.x) < 1.1 && Math.abs(tagV.y) < 1.1;
  t.style.display = on ? "" : "none"; if (!on) return;
  t.style.transform = `translate(${((tagV.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - tagV.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
  const H = bot.sk.H;
  t.querySelector(".hp i").style.width = Math.max(0, H.hp / H.maxHp * 100).toFixed(1) + "%";
  t.querySelector(".mp i").style.width = Math.max(0, H.mp / H.maxMp * 100).toFixed(1) + "%";
}

/* ---------- mulai ---------- */
let startKey = Q.get("arena");
if (!LEVELS[startKey]) { try { startKey = localStorage.getItem("accurant3d.arena"); } catch (_) { startKey = null; } }
if (DUEL) startKey = "benteng";
loadLevel(LEVELS[startKey] ? startKey : "latih");
if (DUEL) { document.body.classList.add("duel"); setupDuel(); }
if (ADV) {
  document.body.classList.add("duel","petualangan");
  document.getElementById("doorStay").textContent="Batal";
  document.getElementById("doorExit").textContent="Pulang";
  askMenuTitle="Pulang dari petualangan?";
  document.addEventListener("click",e=>{
    if(e.target.closest?.("button"))audio.ketuk();
  },true);
  let simpanan = null; try { simpanan = window.localStorage; } catch (_) { }
  adv = ADVM.buatPetualang({
    scene, camera, SK, hero, unit: playerUnit, dummies, simpanan,
    beranda(){
      if(EMBED)tellGame("accurant3d-exit",{to:"beranda"});
      else location.assign("../index.html");
    },
    opsi,audio,grafis:aturGrafis,reset:resetInput,pulang:()=>openAsk("menu"),
    optimize: Q.has("full") ? null : optimizeHero,
    pushOut: (p, r) => pushOut(p, r), terhalang: (p) => boltBlocked(p), kirim: tellGame, sibuk: () => !!(exiting || askFrom),
    tumbang: (on) => { if (on) akhiriTerbang(true); playerKO = on; if (on) { atk = null; input.atkHeld = false; setSprint(false); } else hero.bones.root.rotation.x = 0; },
    pindah: (x, z, yaw) => {
      if (terbang) statusTerbang(false);
      hero.group.position.set(x, ground(x,z), z); heroYaw = yaw; hero.group.rotation.y = yaw; camYaw = yaw + Math.PI; camPitch = 0.2; camDist = 5.4; camCur = camDist;
      camTarget.set(x, 1.5+ground(x,z), z); atk = null; queued = null; camHold = 0; speed = 0; vy = 0; slide.set(0, 0, 0);
      for (let i = bolts.length - 1; i >= 0; i--) removeBolt(i);
    },
  });
}

const fpsEl = document.getElementById("fps");
let fc = 0, ft = 0;
let batasFrame=0;
if (!Q.has("shot")) renderer.setAnimationLoop(() => {
  if(hilang||ditutup)return;
  const now=performance.now(),cap=ADVM?.G.fps;
  if(cap&&now+.45<batasFrame)return;
  batasFrame=cap?(now-batasFrame>1000/cap?now:batasFrame)+1000/cap:0;
  const elapsed=(now-last)/1000,dt=Math.min(.1,elapsed);last=now;
  if(adv&&!document.hidden&&!adv.ui.mengatur())ADVM.pantau(elapsed);
  if(adv&&ADVM.G.bayang===1){
    const p=hero.group.position,k=Math.floor(p.x/10)+1024*Math.floor(p.z/10);
    if(sun.userData.sel!==k){sun.userData.sel=k;renderer.shadowMap.needsUpdate=true}
  }
  step(dt);
  gambar();
  if(adv){ADVM.statistik.frame++;ADVM.statistik.calls=renderer.info.render.calls}
  fc++; ft += elapsed; if (ft > 1) { fpsEl.textContent = Math.round(fc / ft) + " fps"; fc = 0; ft = 0; }
});
loadingEl.classList.remove("show");
requestAnimationFrame(() => tellGame("accurant3d-ready"));
if (EMBED) addEventListener("load", () => { try { window.focus(); } catch (_) { } });

// dipanggil game sebelum iframe ditutup: hentikan loop & lepaskan WebGL
window.__rtDispose = () => {
  ditutup=true; tampilan?.lepas();
  for(const s of cadangan)s.material.dispose();cadangan.length=0;
  if (terbang) statusTerbang(false);
  audio?.tutup();
  renderer.setAnimationLoop(null);
  try { renderer.dispose(); renderer.forceContextLoss(); } catch (_) { }
};

// untuk uji otomatis
window.__test = {
  grafis:ADVM,input, tryAttack, bolts, hero, dummies, loadLevel, world, scene, camera, renderer,
  get sk() { return SK; }, cast: (i, aim) => SK.cast(i, aim),
  get bot() { return bot; }, get duel() { return duel; }, get playerUnit() { return playerUnit; }, tryJump: () => tryJump(), setSprint: (on) => setSprint(on), aimYawFor: (r) => aimYawFor(r),
  get level() { return level; }, get adv() { return adv; },
  get camYaw() { return camYaw; }, get heroYaw() { return heroYaw; },
  setCam: (y, p, d) => { camYaw = y; camPitch = p; camDist = d; camCur = d; },
  setHero: (x, z, yaw) => { hero.group.position.set(x, ground(x,z), z); if (yaw !== undefined) { heroYaw = yaw; hero.group.rotation.y = yaw; } camTarget.set(x, 1.5+ground(x,z), z); },
  setSlow: v => slow = v, step, render: () => gambar(),
  advance(sec) { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) step(1 / 30); gambar(); },
  state: () => ({ level: levelKey, atk: atk && { i: atk.i, t: +atk.t.toFixed(2) }, speed: +speed.toFixed(2), pos: [+hero.group.position.x.toFixed(2), +hero.group.position.z.toFixed(2)], cam: [+camera.position.x.toFixed(2), +camera.position.y.toFixed(2), +camera.position.z.toFixed(2)], calls: renderer.info.render.calls, tris: renderer.info.render.triangles }),
};
if (Q.has("shot")) { step(1 / 30); gambar(); }
window.done = true;
