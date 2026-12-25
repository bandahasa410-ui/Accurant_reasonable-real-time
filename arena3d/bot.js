import { jedaDasar } from "./tembak.js";
/* ============================================
   ACCURANT STAGE - BOT LAWAN (duel 1 lawan 1, Benteng Arena)
   Murid lawan dikendalikan komputer, memakai model 3D yang sama dengan
   pemain (warna sihir sesuai muridnya) dan keempat skill dari murid.js
   lewat mesin skill yang sama (skills.js, mode ai).

   Otak bot (sederhana, tanpa curang):
   - menjaga jarak sesuai jangkauan skill-nya, mendekat kalau terlalu jauh,
     mundur kalau terlalu dekat, bergerak menyamping supaya tidak diam
   - lari (makan 1 MP per 2 meter, sama seperti pemain) kalau jauh dan MP cukup
   - pakai skill kalau pemain dalam jangkauan, bidikan sedikit meleset (manusiawi)
   - skill bertahan (heal, shield, cermin, pantul, bayangan) saat HP turun
   - serangan dasar (tembakan polos 11-16, jangkauan 5 m) kalau tidak ada skill yang siap
   - kena stun/beku/kurung/tidur/segel: diam; tertahan: tidak bisa jalan; bisu: tanpa skill
   ============================================ */
import * as THREE from "three";
import { buildHero } from "./hero.js";
import { createSkills } from "./skills.js";

const RUN_SPEED = 4.0, SPRINT_SPEED = 6.6, SPRINT_MP_PER_M = 0.5;
const BR = 0.34;                      // jari-jari badan bot
const SELF_KINDS = ["heal", "shield", "mirror", "reflect", "clone"];
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

/** Jangkauan efektif satu skill (meter) untuk keputusan bot. */
function reach(sk) {
  switch (sk.k) {
    case "nova": return sk.d / 2;
    case "zone": return sk.at === "self" ? sk.d / 2 : (sk.r || 5);
    case "global": return 99;
    case "multi": return Math.max(...sk.pts.map(p => p[0])) + (sk.d || 1) / 2 - 0.4;
    case "dash": return (sk.dist || 5) + 2.5;
    case "wall": return (sk.at || 2) + 1.5;
    case "tele": return sk.mode === "behind" ? (sk.r || 6) : 5;
    case "reflect": return sk.d ? sk.d / 2 : 4;
    default: return sk.r || 5;
  }
}

/**
 * env: { scene, foeId, pos:{x,z}, yaw, playerUnit, playerPos(), blocked(p), pushWalls(p,r),
 *        pushOut(p,r), optimize(hero), makeGhost(), running(), onBasic(from, dir), basicRange }
 */
export function createBot(env) {
  const hero = (env.foeId==="eric" && env.buildEric || buildHero)(THREE);
  hero.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  if (env.optimize) env.optimize(hero);
  env.scene.add(hero.group);
  const g = hero.group;
  g.position.set(env.pos.x, 0, env.pos.z);
  let yaw = env.yaw; g.rotation.y = yaw;

  // animasi (sama seperti murid pemain)
  const mixer = new THREE.AnimationMixer(g);
  const ACT = { idle: mixer.clipAction(hero.clips.idle), run: mixer.clipAction(hero.clips.run), jump: mixer.clipAction(hero.clips.jump) };
  const ATK = hero.attacks.map(a => { const act = mixer.clipAction(a.clip); act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; return { ...a, act, w: 0 }; });
  for (const a of Object.values(ACT)) { a.play(); a.setEffectiveWeight(0); }
  for (const a of ATK) { a.act.play(); a.act.paused = true; a.act.setEffectiveWeight(0); }
  ACT.idle.setEffectiveWeight(1);
  const CAST_IDX = { shot: 0, sweep: 1, slam: 2, raise: 3, plant: 4 };

  let atk = null, speed = 0, runW = 0, airW = 0, vy = 0, sprint = false, sprintAcc = 0;
  let think = 0.6, castGap = 1.2, basicCd = 0.8, strafe = Math.random() < 0.5 ? 1 : -1, strafeT = 1.5;
  let aimErr = 0, moveDir = new THREE.Vector3();

  // unit bot di daftar sasaran pemain (HP/MP = milik bot)
  let SKB = null;
  const unit = {
    g, pivot: new THREE.Object3D(), mats: [], r: BR, type: "murid", mobile: true,
    vx: 0, vz: 0, ax: 0, az: 0, hits: 0, flash: 0, isBot: true,
    get hp() { return SKB.H.hp; }, set hp(v) { SKB.H.hp = Math.max(0, v); },
    get mp() { return SKB.H.mp; }, set mp(v) { SKB.H.mp = Math.max(0, v); },
    get maxHp() { return SKB.H.maxHp; }, set maxHp(v) { },
    get maxMp() { return SKB.H.maxMp; }, set maxMp(v) { },
    ext: {
      defend: (v, o) => SKB.defend(v, o),
      push: (dir, m) => { const v = dir.clone(); v.y = 0; if (v.lengthSq() < 1e-6) return; v.setLength(m); slide.add(v); },
      pullTo: (P, dt) => { const v = P.clone().sub(g.position).setY(0); const l = v.length(); if (l > 0.05) { g.position.addScaledVector(v.normalize(), Math.min(l, 3.2 * dt)); } },
      onKO: () => { if (env.onKO) env.onKO(); },
    },
  };
  const slide = new THREE.Vector3();    // dorongan yang belum dijalankan (terdorong skill)

  SKB = createSkills({
    scene: env.scene, hero, dummies: [env.playerUnit], muridId: env.foeId, lights: null, ai: true,
    self: () => unit, foe: () => env.playerUnit,
    blocked: env.blocked, pushWalls: env.pushWalls,
    moveHero: (p, wallsOnly) => { g.position.set(p.x, g.position.y, p.z); if (wallsOnly) env.pushWalls(g.position, BR); else env.pushOut(g.position, BR); },
    getYaw: () => yaw, setYaw: (y) => { yaw = y; g.rotation.y = y; },
    camYaw: () => yaw, aimYaw: () => aimYawToPlayer(),
    busy: () => !env.running(), casting: () => !!(atk && atk.skill && !atk.released),
    playCast: (name, y, fn, slot) => startAnim(hero.skill?.(slot) ?? CAST_IDX[name] ?? 0, y, fn),
    makeGhost: env.makeGhost,
  });
  SKB.onLevel();
  const M = SKB.murid;
  if (hero.crystalMat) { hero.crystalMat.emissive = new THREE.Color(M.warna); hero.crystalMat.color = new THREE.Color(M.warna).lerp(new THREE.Color(0xffffff), 0.4); }

  // cincin merah di kaki: penanda lawan
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 40), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.65, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; ring.renderOrder = 3; g.add(ring);

  const prefer = (() => {   // jarak bertarung yang disukai: rata-rata jangkauan skill serang
    const r = M.skill.filter(s => !SELF_KINDS.includes(s.k) && s.k !== "global").map(reach);
    return Math.max(3, Math.min(10, (r.reduce((a, b) => a + b, 0) / Math.max(1, r.length)) - 1));
  })();

  function aimYawToPlayer() {
    const p = env.playerPos();
    return Math.atan2(p.x - g.position.x, p.z - g.position.z) + aimErr;
  }
  function startAnim(i, y, fn) {
    if (atk) ATK[atk.i].fadeOut = true;
    const a = ATK[i];
    a.act.reset(); a.act.paused = false; a.act.play(); a.fadeOut = false;
    atk = { i, t: 0, released: false, aimYaw: y, skill: fn || null };
  }
  function basic() {
    aimErr = (Math.random() - 0.5) * (SKB.blind() ? 0.9 : 0.16);
    startAnim(hero.basic?.() ?? 0, aimYawToPlayer(), null);
    basicCd = jedaDasar + Math.max(-.05,basicCd);
  }

  function chooseSkill(dist) {
    const H = SKB.H, hpK = H.hp / H.maxHp;
    const ready = M.skill.map((sk, i) => ({ sk, i })).filter(({ sk, i }) => H.cd[i] <= 0 && H.mp >= (sk.k === "blackhole" ? sk.mpMin : sk.mp) && !SKB.ccName(i));
    if (!ready.length) return null;
    // bertahan dulu kalau terdesak
    const def = ready.filter(({ sk }) => SELF_KINDS.includes(sk.k));
    if (def.length && (hpK < 0.55 || (dist < 4 && hpK < 0.8 && Math.random() < 0.35))) {
      const heal = def.find(({ sk }) => sk.k === "heal");
      if (heal && hpK < 0.6) return heal;
      const other = def.filter(({ sk }) => sk.k !== "heal");
      if (other.length) return other[(Math.random() * other.length) | 0];
    }
    const off = ready.filter(({ sk }) => !SELF_KINDS.includes(sk.k) && dist <= reach(sk) + 0.2 &&
      !(sk.k === "dash" && dist < 4.5) && !(sk.k === "wall" && hpK > 0.7));
    if (!off.length) return null;
    const ult = off.find(({ i }) => i === 3);
    if (ult && Math.random() < 0.7) return ult;
    return off[(Math.random() * off.length) | 0];
  }

  // jangkauan terjauh dari skill serang yang siap dipakai (0 = tidak ada)
  function readyOffReach() {
    const H = SKB.H; let best = 0;
    M.skill.forEach((sk, i) => {
      if (SELF_KINDS.includes(sk.k) || H.cd[i] > 0 || SKB.ccName(i)) return;
      if (H.mp < (sk.k === "blackhole" ? sk.mpMin : sk.mp)) return;
      best = Math.max(best, reach(sk));
    });
    return best;
  }
  let goal = prefer;
  const tmp = new THREE.Vector3();
  function update(dt) {
    const run = env.running() && !unit.ko;
    const pp = env.playerPos();
    const dx = pp.x - g.position.x, dz = pp.z - g.position.z, dist = Math.hypot(dx, dz);
    const toYaw = Math.atan2(dx, dz);
    const locked = SKB.locked(), rooted = SKB.rooted(), noAct = SKB.actBlocked();

    // animasi serangan / skill yang sedang berjalan
    let hold = false;
    if (atk) {
      const a = ATK[atk.i]; atk.t += dt;
      hold = atk.t < a.cancel;
      yaw += angDiff(atk.aimYaw, yaw) * Math.min(1, dt * 20);
      if (!atk.released && atk.t >= a.release) {
        atk.released = true;
        if (atk.skill) atk.skill();
        else if (run) { g.updateMatrixWorld(true); env.onBasic(hero.staffTip.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(Math.sin(atk.aimYaw), 0, Math.cos(atk.aimYaw)),hero); }
      }
      if (atk.t >= a.clip.duration || (noAct && !atk.released)) { a.fadeOut = true; atk = null; }
    }

    // keputusan
    let want = 0; moveDir.set(0, 0, 0);
    if (run && !locked) {
      think -= dt; castGap -= dt; basicCd = Math.max(0,basicCd) - dt; strafeT -= dt;
      if (strafeT <= 0) { strafe = -strafe; strafeT = 1.1 + Math.random() * 1.8; }
      if (!atk && think <= 0) {
        think = 0.22 + Math.random() * 0.18;
        if (castGap <= 0) {
          const pick = chooseSkill(dist);
          if (pick) {
            aimErr = (Math.random() - 0.5) * (SKB.blind() ? 0.8 : 0.14);
            const y = aimYawToPlayer();
            if (SKB.cast(pick.i, { yaw: y, dist: Math.min(1, dist / Math.max(1, pick.sk.r || 5)) })) castGap = 0.9 + Math.random() * 0.9;
          }
        }
        // skill serang siap tapi lawan di luar jangkauan: kejar dulu, jarang menembak
        const wr = readyOffReach();
        goal = wr > 0 && dist > wr + 0.2 ? Math.max(1.8, wr - 0.7) : wr > 0 ? prefer : Math.min(prefer, env.basicRange - 1);   // tidak ada skill siap: masuk jarak serangan dasar
        const chase = goal < prefer - 0.1 || (wr > 0 && dist > wr + 0.2);
        if ((!atk || (!atk.skill && atk.released)) && !noAct && basicCd <= 0 && dist < env.basicRange && Math.abs(angDiff(toYaw, yaw)) < 0.6 && !(chase && Math.random() < 0.8)) basic();
      }
      // gerak: dekati / mundur / menyamping
      if (!atk && !rooted) {
        const fwdV = tmp.set(dx, 0, dz).normalize().clone(), side = new THREE.Vector3(fwdV.z, 0, -fwdV.x).multiplyScalar(strafe);
        if (dist > goal + 1.2) moveDir.copy(fwdV).addScaledVector(side, 0.25);
        else if (dist < goal - 1.6) moveDir.copy(fwdV).multiplyScalar(-1).addScaledVector(side, 0.5);
        else moveDir.copy(side).addScaledVector(fwdV, (dist - goal) * 0.35);
        if (moveDir.lengthSq() > 1e-4) moveDir.normalize();
        sprint = dist > goal + 5 && SKB.H.mp > SKB.H.maxMp * 0.45 && !SKB.heavy();
        want = (sprint ? SPRINT_SPEED : RUN_SPEED * 0.85) * SKB.speedMul();
      }
    }
    if (!(want > 0)) sprint = false;
    speed += (want - speed) * Math.min(1, dt * (want > speed ? 8 : 12));
    if (!atk && moveDir.lengthSq() > 0 && !locked) {
      // menghadap arah lari; kalau dekat & menyamping, tetap menoleh ke pemain
      const faceYaw = dist < prefer + 2 && Math.abs(angDiff(Math.atan2(moveDir.x, moveDir.z), toYaw)) > 1.2 ? toYaw : Math.atan2(moveDir.x, moveDir.z);
      yaw += angDiff(faceYaw, yaw) * Math.min(1, dt * 9);
    } else if (!atk && run && !locked) yaw += angDiff(toYaw, yaw) * Math.min(1, dt * 6);
    g.rotation.y = yaw;
    const px = g.position.x, pz = g.position.z;
    if (speed > 0.02 && moveDir.lengthSq() > 0) g.position.addScaledVector(moveDir, speed * dt);
    if (slide.lengthSq() > 1e-6) { const s = slide.clone().multiplyScalar(Math.min(1, dt * 8)); g.position.add(s); slide.sub(s); }
    env.pushOut(g.position, BR);
    // jangan menembus pemain
    const qx = g.position.x - pp.x, qz = g.position.z - pp.z, qd = Math.hypot(qx, qz), mm = BR + 0.32;
    if (qd < mm && qd > 1e-4) { g.position.x = pp.x + qx / qd * mm; g.position.z = pp.z + qz / qd * mm; env.pushWalls(g.position, BR); }
    const moved = Math.hypot(g.position.x - px, g.position.z - pz);
    if (sprint && moved > 0) {   // lari: 1 MP tiap 2 meter
      sprintAcc += moved * SPRINT_MP_PER_M;
      if (sprintAcc >= 1) { const n = Math.floor(sprintAcc); sprintAcc -= n; SKB.H.mp = Math.max(0, SKB.H.mp - n); }
    }
    // lompat kecil sesekali saat menyamping (hidup, tidak kaku)
    if (run && !locked && g.position.y <= 0 && !atk && Math.random() < dt * 0.12) vy = 4.6;
    if (vy !== 0 || g.position.y > 0) { vy -= 15 * dt; g.position.y = Math.max(0, g.position.y + vy * dt); if (g.position.y <= 0) vy = 0; }

    // bobot animasi
    const realSpeed = moved / Math.max(dt, 1e-4);
    runW += (Math.min(1, realSpeed / (RUN_SPEED * 0.5)) - runW) * Math.min(1, dt * 10);
    airW += ((g.position.y > 0.05 ? 1 : 0) - airW) * Math.min(1, dt * 14);
    let atkSum = 0;
    for (const a of ATK) {
      const target = atk && ATK[atk.i] === a && !a.fadeOut ? 1 : 0;
      const rate = target > a.w ? 1 / 0.07 : 1 / 0.18;
      a.w = target > a.w ? Math.min(target, a.w + dt * rate) : Math.max(target, a.w - dt * rate);
      if (a.w === 0 && !(atk && ATK[atk.i] === a)) a.act.paused = true;
      a.act.setEffectiveWeight(a.w); atkSum += a.w;
    }
    const loco = Math.max(0, 1 - atkSum);
    ACT.jump.setEffectiveWeight(loco * airW);
    ACT.idle.setEffectiveWeight(loco * (1 - airW) * (1 - runW));
    ACT.run.setEffectiveWeight(loco * (1 - airW) * runW);
    ACT.run.setEffectiveTimeScale(Math.max(0.6, realSpeed / RUN_SPEED));
    mixer.update(unit.ko ? 0 : dt);
    if (hero.crystalMat) hero.crystalMat.emissiveIntensity = 0.55 + (atk ? Math.min(1, atk.t / ATK[atk.i].release) : 0) * 2.2;
    // kalah: rebah pelan
    hero.bones.root.rotation.x += ((unit.ko ? -1.45 : 0) - hero.bones.root.rotation.x) * Math.min(1, dt * 4);
    ring.material.opacity = unit.ko ? 0 : 0.5 + 0.2 * Math.sin(performance.now() / 250);
    SKB.update(dt);
  }

  function reset(pos, y) {
    g.position.set(pos.x, 0, pos.z); yaw = y; g.rotation.y = y; vy = 0; slide.set(0, 0, 0);
    atk = null; speed = 0; sprint = false; think = 0.8; castGap = 1.5; basicCd = 1.0;
    for (const a of ATK) { a.w = 0; a.fadeOut = false; a.act.paused = true; a.act.setEffectiveWeight(0); }
    SKB.reset();
    hero.bones.root.rotation.x = 0;
  }

  function dispose() {
    env.scene.remove(g);
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); });
  }

  return { hero, group: g, unit, sk: SKB, murid: M, update, reset, dispose, prefer, get atk() { return atk; } };
}
