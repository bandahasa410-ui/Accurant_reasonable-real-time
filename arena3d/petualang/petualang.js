export {statistik} from "./menuGrafis.js";
/* ============================================
   ACCURANT STAGE - MODE PETUALANGAN
   Menyambungkan slot dunia, monster, NPC, misi, tas, dan simpanan ke arena 3D (main.js, ?arena=petualang).
     data/*      isi permainan (dunia, monster, item, misi, dialog)
     dunia.js    pemuat wilayah        monster.js  otak monster      model.js  bentuk 3D
     progres.js  misi, tas, level, simpanan        ui.js  tampilan   cek.js    pemeriksa isi data
   ============================================ */
import * as THREE from "three";
import * as L from "../lib.js";
import { buildHero } from "../hero.js";
import { cakrawala } from "./bentang.js";
import { airTerbuka,lantai, awal, jalurRaja } from "./medan.js";
import {buatTingkat,kamar} from "./tingkat.js";
export { airTerbuka,lantai };
import {G} from "./grafis.js";
export {G,pantau,simpan,preset} from "./grafis.js";
export {layar} from "./layar.js";
export {benda,vertikalPadat} from "./padat.js";
export {bacaOpsi,buatAudio} from "./pengaturan.js";
// Ujung jalur di muka daun pintu. Pusat bangunan berada 4 m di belakangnya.
const [pintuX,pintuZ]=jalurRaja[0];
export const dekatGerbang=p=>(p.x-pintuX)**2+(p.z-pintuZ)**2<=25;
import { makeSky } from "../world.js";
import { buatDunia, keDunia, wilayah, wilayahDi, kotak, PEMBANGUN } from "./dunia.js";
import { buatMonster } from "./monster.js";
import { MODEL, peti as modelPeti, pintu as modelPintu } from "./model.js";
import { buatProgres, bonusLevel, expNaik } from "./progres.js";
import { buatUI } from "./ui.js";
import { cekData } from "./cek.js";
import { DUNIA, WILAYAH } from "./data/dunia.js";
import { MONSTER } from "./data/monster.js";
import { ITEM } from "./data/item.js";
import { MISI } from "./data/misi.js";
import { NPC } from "./data/dialog.js";

const DEKAT = 2.3;                 // jarak untuk bicara / membuka (meter)
const D2R = Math.PI / 180;

/** Pengganti kota (world.js): langit saja. Kotanya tidak dimuat supaya ringan. */
export function buatLangit(quality) {
  const sky = makeSky(), group = cakrawala(quality,sky.material.uniforms);
  const u = sky.material.uniforms;
  u.uZen.value.set(0x798999); u.uHor.value.set(0xb7c3ca);
  u.uCd.value.set(0x78858a); u.uCl.value.set(0xe2dfcf);
  return { group, sky, place() { }, update(t, camera) { group.userData.waktu(t,camera); sky.material.uniforms.uTime.value = t; sky.position.copy(camera.position); } };
}

/** Arena kosong untuk loadLevel di main.js. Tembok diisi pemuat dunia. */
const level = { key: "petualang", name: "Petualangan", group: new THREE.Group(), boundary: [], boxes: [], circles: [], dummies: [], spawn: { x: 0, z: 0, yaw: Math.PI, camYaw: 0 }, update() { } };
export const bangunLevel = () => level;

/**
 * env: { scene, camera, SK, hero, unit (unit murid), dummies (daftar sasaran), optimize, pushOut(p, r), terhalang(p),
 *        pindah(x, z, yaw), tumbang(bool), kirim(jenis, data) ke layar game, simpanan, sibuk() sedang keluar arena? }
 */
export function buatPetualang(env) {
  const { SK, scene, hero, unit, dummies } = env, hp = hero.group.position;
  for (const s of cekData(PEMBANGUN, MODEL)) console.error("[petualang] " + s);

  let koinBaru = 0;
  const ui = buatUI({ opsi:env.opsi,audio:env.audio,grafis:env.grafis,reset:env.reset,
    pulang:()=>{if(!mati && !env.sibuk() && !ui.terbuka() && dekatGerbang(hp))env.pulang()},
    lokasi: () => ({ x: hp.x, z: hp.z, w: wilayahDi(hp.x,hp.z) }), aksi, obat: () => pakaiItem("perban"), pakaiItem, bangun });
  const P = buatProgres(env.simpanan, kabar);
  const tingkat=buatTingkat();
  const dasar = { hp: SK.murid.hp, mp: SK.murid.mp };
  const monster = [], tamu = [];         // tamu: NPC, peti, pintu yang sedang dimuat
  const tag = new Map();
  let dekat = null, mati = 0, waktu = 0, pesanT = 0, wilKini = null, perluSegar = false, tandaT = 0, tujuan = null;

  function kabar(jenis, d) {
    if (jenis === "misiMulai") ui.kabar("Misi baru: " + MISI[d.id].nama, true);
    else if (jenis === "misiSelesai") { ui.kabar("Misi selesai!", true); const h = d.hadiah, isi = [h.exp && h.exp + " EXP", ...Object.keys(h.item || {}).map(k => ITEM[k].nama + " ×" + h.item[k])].filter(Boolean); if (isi.length) ui.kabar("Hadiah: " + isi.join(" · ")); }
    else if (jenis === "level") { ui.kabar("Naik ke level " + d.level + "!", true); }
    else if (jenis === "item") ui.kabar(ITEM[d.id].ikon + " " + ITEM[d.id].nama + " ×" + d.jumlah);
    else if (jenis === "koin") { koinBaru += d.jumlah; ui.kabar("+" + d.jumlah + " koin"); }
    else if (jenis === "gagalSimpan") ui.kabar("Progres tidak bisa disimpan di browser ini");
    perluSegar = true;                   // dipasang setelah perubahan selesai (lihat segar)
  }
  function segar() {
    perluSegar = false;
    const s = P.data, b = bonusLevel(s.level), H = SK.H, naik = Math.round(dasar.hp * b.hp) - H.maxHp;
    if (naik) { H.maxHp += naik; if (naik > 0 && !mati) H.hp = Math.min(H.maxHp, H.hp + naik); H.maxMp = Math.round(dasar.mp * b.hp); }
    ui.level(s.level, s.exp, expNaik(s.level)); ui.tas(s.tas);
    const id = Object.keys(s.misi)[0];
    if (id) {
      const t = P.tahapKini(id), h = s.misi[id].hitung;
      const hitung = t.jenis === "kalahkan" ? Object.keys(t.target).map(k => MONSTER[k].nama + " " + (h[k] || 0) + "/" + t.target[k]).join(" · ")
        : t.jenis === "kumpulkan" ? Object.keys(t.target).map(k => ITEM[k].nama + " " + (s.tas[k] || 0) + "/" + t.target[k]).join(" · ") : "";
      ui.misi(MISI[id].nama, t.teks + (hitung ? " (" + hitung + ")" : ""));
    } else ui.misi(s.selesai.includes("ujian_guild") ? (s.selesai.includes("kiriman") ? "Penjelajahan bebas" : "Temui Mira") : "Cari Penjaga Guild",
      s.selesai.includes("ujian_guild") ? (s.selesai.includes("kiriman") ? "" : "Lumbung di selatan desa") : "Masuki Balai Guild di barat laut desa");
    dunia.segarkan(); tujuan = cariTujuan();
    if (koinBaru) { env.kirim("accurant3d-koin", { koin: koinBaru }); koinBaru = 0; }
  }

  /* ---------- isi wilayah ---------- */
  const envMonster = {
    scene, murid: () => hp, hidup: () => !mati && !wilayahDi(hp.x,hp.z)?.aman, tahan: (p, r) => env.pushOut(p, r), terhalang: env.terhalang, getar: SK.shake,
    faktorDmg: () => bonusLevel(P.data.level).dmg,
    kena(m, dmg, efek) {
      if (mati || env.sibuk() || wilayahDi(hp.x,hp.z)?.aman) return;
      const v = SK.hitMe(m.unit, dmg, efek);
      if (v > 0 && SK.H.hp <= 0) tumbang();
    },
    tumbang(m) {
      const D = m.D, isi = {};
      for (const j of D.jatuhan || []) if (Math.random() < j.peluang) isi[j.item] = (isi[j.item] || 0) + (j.jumlah || 1);
      P.kalahkan(m.jenis, { exp: Math.round(D.exp * m.hadiah), koin: Math.round((D.koin[0] + Math.random() * (D.koin[1] - D.koin[0])) * m.hadiah), item: isi, kunci: m.spot.sekali ? m.kunci : null });
      m.slot.tunggu.push({ spot: m.spot, t: m.spot.sekali ? 4 : m.spot.muncul || 60 });
    },
  };
  function munculkan(slot, spot) {
    const kunci = slot.w.id + "/" + spot.id;
    if (spot.sekali && P.sudahMati(kunci, spot.jenis)) return false;
    const m = buatMonster(spot.jenis, spot, keDunia(slot.w, spot), envMonster);
    m.slot = slot; m.kunci = kunci; monster.push(m); dummies.push(m.unit); SK.initUnit(m.unit);
    const tg = ui.tag(m.D.nama + " Lv. " + m.level, m.D.bos ? "bos" : "", true); tag.set(m, tg);
    return true;
  }
  function hapus(m) {
    m.buang(); monster.splice(monster.indexOf(m), 1); const i = dummies.indexOf(m.unit); if (i >= 0) dummies.splice(i, 1);
    tag.get(m).buang(); tag.delete(m);
  }
  function buatNpc(n) {
    const h = buildHero(THREE);
    // baju guild: cokelat tanah & hijau lumut, rambut kelabu, tanpa tongkat
    const ganti = { "272b40": 0x4a3827, "6e2236": 0x4f5a34, "7a2233": 0x4f5a34, "7d7f87": 0x6b5a42, "1d2030": 0x2f2820, "3d302b": 0x77736d };
    if(n.id==="mira") Object.assign(ganti, {"272b40":0x46564b, "3d302b":0x894628});
    if(n.id==="saudagar") Object.assign(ganti, {"272b40":0x773838, "3d302b":0x302423});
    h.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; const c = o.material.color && ganti[o.material.color.getHexString()]; if (c) o.material.color.setHex(c); } });
    h.staff.visible = false; if (env.optimize) env.optimize(h);
    const mx = new THREE.AnimationMixer(h.group); mx.clipAction(h.clips.idle).play();
    return { g: h.group, r: 0.35, update: (dt) => mx.update(dt) };
  }
  const envDunia = {
    scene, level, terbuka: (w) => P.cekSyarat(w.syarat),
    isi(w, slot) {
      slot.tunggu = []; slot.tamu = [];
      const taruh = (jenis, o, m, tinggi) => { const p = keDunia(w, o); m.g.position.set(p.x, lantai(p.x,p.z), p.z); m.g.rotation.y = (o.hadap || 0) * D2R; scene.add(m.g); const t = { jenis, o, w, m, x: p.x, z: p.z, tinggi }; slot.tamu.push(t); tamu.push(t); return t; };
      const kotakan = (t, lx, lz, h) => slot.boxes.push({ x0: t.x - lx, x1: t.x + lx, z0: t.z - lz, z1: t.z + lz, h:h+t.m.g.position.y, cam: false, lapis:t.w.bangun==="ruang"?0:undefined });
      for (const n of w.npc || []) { const t = taruh("npc", n, buatNpc(n), 1.95); kotakan(t, 0.3, 0.3, 1.7); tag.set(t, ui.tag(NPC[n.id].nama, "npc")); }
      for (const p of w.peti || []) { const t = taruh("peti", p, modelPeti(), 0.9); t.k = P.petiDibuka(p.id) ? 1 : 0; t.m.buka(t.k); kotakan(t, 0.45, 0.3, 0.6); }
      // Pintu yang sudah tergambar pada fasad hanya memerlukan titik interaksi.
      for (const p of w.pintu || []) {
        const t = taruh("pintu", p, p.terpasang ? {g:new THREE.Group()} : modelPintu(), p.terpasang ? 2.69 : 3.6);
        if (!p.terpasang) {
          const samping = Math.abs(Math.sin((p.hadap || 0)*D2R)) > .7;
          kotakan(t, samping ? .3 : 1.3, samping ? 1.3 : .3, 3.4);
        }
        tag.set(t,ui.tag(p.nama, "tempat"));
      }
      for(const p of w.layanan || []) {
        const t = taruh("layanan",p,{g:new THREE.Group()},p.id==="tidur" ? 1.64 : 2.92);
        tag.set(t,ui.tag(p.nama,"tempat"));
      }
      if(w.id==="kamar")kamar.forEach((x,i)=>{
        for(const tidur of [false,true]){
          const o={kamar:i+1,tidur,x:x+(tidur?.56:0),z:tidur?2.86:.1,aksi:tidur?"Tidur":"Periksa pintu"};
          taruh("layanan",o,{g:new THREE.Group()},0);
        }
      });
      for (const s of w.monster || []) munculkan(slot, s);
    },
    kosongkan(slot) {
      for (const m of [...monster]) if (m.slot === slot) hapus(m);
      for (const t of slot.tamu) { scene.remove(t.m.g); L.disposeTree(t.m.g); tamu.splice(tamu.indexOf(t), 1); if (tag.has(t)) { tag.get(t).buang(); tag.delete(t); } if (dekat === t) dekat = null; }
      slot.boxes.length = 0;
    },
  };
  const dunia = buatDunia(envDunia);

  /* ---------- aksi: bicara, buka, masuk ---------- */
  function aksi() {
    if (!dekat || ui.terbuka() || mati || env.sibuk()) return;
    const t = dekat, o = t.o;
    if (t.jenis === "layanan") {
      if(o.kamar){
        if(o.kamar!==P.data.kamar)ui.kabar("Kamar terkunci. Pesan di meja penjaga hotel.");
        else if(o.tidur)ui.dialog("Kamar 0"+o.kamar,["Tidur untuk memulihkan seluruh HP dan MP?"],
          [{teks:"Tidur",ya:true},{teks:"Batal"}],p=>{
            if(!p?.ya)return;
            env.reset();
            ui.istirahat(()=>{
              const h=SK.H;
              h.hp=h.maxHp;h.mp=h.maxMp;
              const tersimpan=P.menginap(o.kamar);
              ui.kabar(tersimpan ? "HP dan MP pulih. Titik kembali tersimpan di hotel."
                : "HP dan MP pulih, tetapi titik kembali gagal disimpan.",true);
            });
          });
      } else {
        ui.dialog("Papan pengumuman", [
          "Ujian Masuk Guild • Daftar di balai sebelah papan ini. Ikuti jalan utara untuk mencapai Padang Goblin.",
          "Kiriman di Seberang • Mira menunggu di dekat lumbung, di selatan desa.",
          "Tukar taring dan bijih di Toko Bekal. Murid Akademi boleh menginap gratis di Hotel Sumbing."
        ], null, ()=>{});
      }
    } else if (t.jenis === "npc") {
      if(o.id==="penjaga_hotel"){
        const no=P.data.kamar;
        ui.dialog(NPC[o.id].nama, no?["Kembalikan kunci Kamar 0"+no+" dan akhiri masa menginap?"]:NPC[o.id].dialog[0].baris,
          [...(no?[{teks:"Kembalikan kunci",no:0}]:[{teks:"01 · Hijau",no:1},{teks:"02 · Merah",no:2}]),{teks:"Batal"}],
          p=>{
            if(p?.no==null)return;
            if(!P.kunci(p.no)){ui.kabar("Pesanan gagal disimpan.");return}
            ui.kabar(p.no?"Kunci Kamar 0"+p.no+" diterima. Naik ke galeri.":"Kunci dikembalikan.",true);
          });
        return;
      }
      const n = NPC[o.id], d = n.dialog.find(x => P.cekSyarat(x.jika)); if (!d) return;
      const baris = o.id === "saudagar" ? [d.baris[0] + " Taring ×" + (P.data.tas.taring_goblin||0) + " · Bijih ×" + (P.data.tas.bijih_besi||0)] : d.baris;
      ui.dialog(n.nama, baris, d.pilihan, (p) => {
        if (p && p.balas) ui.dialog(n.nama, p.balas, null, () => jalankan(p.aksi, o.id)); else jalankan(p && p.aksi, o.id);
      });
    } else if (!P.cekSyarat(o.syarat)) ui.kabar(o.pesanKunci || "Masih terkunci.");
    else if (t.jenis === "peti") P.bukaPeti(o);
    else if (t.jenis === "pintu") {
      const w = wilayah(o.ke[0]);
      if (P.cekSyarat(w.syarat)) pergi(keDunia(w, { x:o.ke[1], z:o.ke[2] }), (o.yaw ?? 180)*D2R);
      else ui.kabar(w.pesanKunci || "Masih terkunci.");
    }
    if (perluSegar) segar();
  }
  function jalankan(a, npc) {
    if (a?.tukar) {
      const pesan = P.tukar(a.tukar);
      if (pesan) ui.kabar(pesan);
    } else if (a && a.mulaiMisi) P.mulaiMisi(a.mulaiMisi); else P.bicara(npc);
    if (perluSegar) segar();
  }
  function pakaiItem(id) {
    if (mati || env.sibuk()) return;
    const e = ITEM[id].pakai, H = SK.H;
    if (!P.data.tas[id]) { ui.kabar(ITEM[id].nama + " habis"); return; }
    if ((!e.hp || H.hp >= H.maxHp) && (!e.mp || H.mp >= H.maxMp)) { ui.kabar(e.hp ? "HP masih penuh" : "MP masih penuh"); return; }
    if (e.hp && unit.st.antiheal > 0) { ui.kabar("Sedang tidak bisa heal"); return; }
    P.pakai(id);
    if (e.hp) SK.heal(e.hp);
    if (e.mp) { H.mp = Math.min(H.maxMp, H.mp + e.mp); ui.kabar("+" + e.mp + " MP"); }
    ui.tas(P.data.tas);
  }

  /* ---------- pindah, tumbang, bangun ---------- */
  function pergi(p, yaw) { tingkat.batas(p,.32); env.pindah(p.x, p.z, yaw); dunia.update(hp, waktu, 0, true); }
  function keTitikAman() { const w = wilayah(P.data.wilayah), a = w.titikAman && P.cekSyarat(w.syarat) ? w : wilayah(DUNIA.mulai); pergi(keDunia(a, a.titikAman), (a.titikAman.yaw || 0) * D2R); }
  let tenggelam=false;
  function tumbang(air=false) { if (mati) return; tenggelam=air; mati = 0.001; SK.H.hp = 0; unit.ko = 1e9; env.tumbang(true); }
  function kenaAir(){
    if(mati)return;
    env.reset();
    tumbang(true);
  }
  function bangun() {
    if(!mati)return;
    const hotel=tenggelam && P.data.kamar && P.data.menginap===P.data.kamar;
    if(tenggelam && !hotel){
      if(!P.simpan()){ui.tumbang("Coba simpan dan kembali ke beranda");return}
      tenggelam=false;
      env.beranda();
      return;
    }
    tenggelam=false;
    mati = 0; unit.ko = 0; env.tumbang(false);
    for (const m of [...monster]) { const { slot, spot } = m; if (m.unit.ko) continue; hapus(m); munculkan(slot, spot); }   // musuh kembali ke tempatnya dengan HP penuh
    const ko = monster.filter(m => m.unit.ko);
    SK.clearSelf(); SK.reset(); for (const m of ko) m.unit.ko = 1e9;
    SK.initUnit(unit);
    if(hotel){
      const [,x,z]=wilayah("lapangan_uji").pintu.find(p=>p.id==="hotel").ke;
      pergi(keDunia(wilayah("kamar"),{x,z}),Math.PI);
    }else keTitikAman();
  }

  /* ---------- penunjuk arah ke tujuan misi ---------- */
  function cariTujuan() {
    const id = Object.keys(P.data.misi)[0];
    const semua = (jenis, cocok) => WILAYAH.flatMap(w => (w[jenis] || []).filter(cocok).map(o => ({ ...keDunia(w, o), w, o })));
    if (!id) return !P.data.selesai.includes("ujian_guild") ? semua("npc",o=>o.id==="penjaga_guild")
      : P.data.selesai.includes("kiriman") ? [] : semua("npc",o=>o.id==="mira");
    const t = P.tahapKini(id), h = P.data.misi[id].hitung;
    if (t.jenis === "kalahkan") return semua("monster", o => t.target[o.jenis] > (h[o.jenis] || 0));
    if (t.jenis === "buka") return semua("peti", o => o.id === t.target);
    if (t.jenis === "bicara") return semua("npc", o => o.id === t.target);
    if (t.jenis === "datangi") { const k = kotak(wilayah(t.target)); return [{ x: k.cx, z: k.cz, w: wilayah(t.target) }]; }
    return [];
  }
  // Arahkan ke pintu, gerbang atau jembatan dahulu jika tujuan ada di seberang.
  function lintasan(q) {
    const sini = wilayahDi(hp.x,hp.z);
    if (!sini || (sini===q.w && sini.id!=="lembah")) return q;
    if (sini.bangun==="ruang") return keDunia(sini,sini.pintu[0]);
    const desa = wilayah(DUNIA.mulai);
    const tujuan = q.w.bangun==="ruang" ? keDunia(desa,desa.pintu.find(p=>p.ke[0]===q.w.id)) : q;
    if(hp.x>37 && hp.z<-75 && tujuan.z>-75){
      for(const [x,z] of jalurRaja) if(z>hp.z+3) return {x,z};
    }
    if(hp.x>5 && hp.z>=-75 && hp.z<-38 && tujuan.z>-38) return hp.z<-51?{x:48,z:-48}:{x:0,z:-48};
    if(q.w.bangun==="ruang" && hp.z<-6 && Math.abs(hp.x)<=6)return {x:0,z:-4};
    if (hp.x>78 && hp.x<150 && Math.abs(hp.z)<2.6) return {x:76,z:0};
    if (hp.x>144 && hp.z>-55 && hp.z<65) return Math.abs(hp.z)>1.8 ? {x:153,z:0} : {x:76,z:0};
    if (Math.abs(hp.x)>24 && Math.abs(hp.z)<21) return {x:Math.sign(hp.x)*20,z:0};
    for (const z of [96]) {
      if ((hp.z-z)*(tujuan.z-z)<0 && Math.abs(hp.z-z)>1.5) return {x:0,z:z+Math.sign(tujuan.z-hp.z)*2};
    }
    return tujuan;
  }
  let bidik=null;
  function tunjuk(camYaw) {
    let b = null, bd = Infinity;
    for (const q of tujuan || []) {
      let x = q.x, z = q.z;
      const a = dunia.aktif.get(q.w.id);
      if (q.o && q.o.jenis && a && a.terisi) { const m = monster.find(m => m.spot === q.o && !m.unit.ko); if (!m) continue; x = m.g.position.x; z = m.g.position.z; }
      ({x,z} = lintasan({...q,x,z}));
      const d = Math.hypot(x - hp.x, z - hp.z); if (d < bd) { bd = d; b = { x, z }; }
    }
    bidik=bd>=2.3?b:null;
    if (!b || bd < 2.3) { ui.arah(null); return; }
    ui.arah(camYaw - Math.atan2(b.x - hp.x, b.z - hp.z) + Math.PI - Math.PI / 2, bd);     // panah ➤ menghadap kanan; atas layar = arah kamera
  }

  /* ---------- papan nama ---------- */
  const v = new THREE.Vector3();
  function letak(tg, x, y, z, maks) {
    const jauh = Math.hypot(x - hp.x, z - hp.z) > maks; v.set(x, y, z).project(env.camera);
    const ada = !jauh && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    tg.e.style.display = ada ? "" : "none";
    if (ada) tg.e.style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px, ${((1 - v.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
  }

  function update(dt, dtNyata, camYaw) {
    if (mati) {
      const lama=mati;
      mati+=dtNyata;
      if(lama<=1.6 && mati>1.6){
        if(tenggelam)bangun();else ui.tumbang();
      }
    }
    const jeda = ui.terbuka() || env.sibuk();
    if (!jeda || mati) {
      waktu += dt;
      SK.tickSelf(dt);                   // efek status di badan murid (tertahan, lambat, ...)
      for (const m of [...monster]) { if (Math.hypot(m.g.position.x - hp.x, m.g.position.z - hp.z) < 42) m.update(dt); if (m.unit.ko && m.sisa <= 0) hapus(m); }
      for (const a of dunia.aktif.values()) for (let i = (a.tunggu || []).length - 1; i >= 0; i--) {
        const q = a.tunggu[i], p = keDunia(a.w, q.spot); q.t -= dt;
        if (q.t <= 0 && Math.hypot(p.x - hp.x, p.z - hp.z) > 8) { a.tunggu.splice(i, 1); munculkan(a, q.spot); }   // tidak muncul tepat di depan murid
      }
    }
    dunia.update(hp, waktu, dt);
    for(const a of dunia.aktif.values())a.bangunan.pandang?.(hp,tingkat,P.data.kamar);
    const w = wilayahDi(hp.x, hp.z);
    if (w && w !== wilKini) { if(wilKini?.nama!==w.nama) ui.kabar(w.nama, true); wilKini = w; if (w.titikAman) P.titik(w.id); P.datangi(w.id); }
    if (w && w.aman && !mati && SK.H.hp < SK.H.maxHp) SK.H.hp = Math.min(SK.H.maxHp, SK.H.hp + SK.H.maxHp * 0.06 * dt);

    dekat = null; let bd = DEKAT;
    for (const t of tamu) {
      if(t.jenis==="npc"){
        const d=Math.hypot(t.x-hp.x,t.z-hp.z);
        t.m.g.visible=d<G.npc;
        if(!jeda){
          t.tunda=(t.tunda||0)+dt;
          if(t.m.g.visible&&(d<9||t.tunda>=1/[6,10,15,30,120][G.anim])){
            t.m.update(t.tunda);t.tunda=0;
          }
        }
      }else if (t.m.update && !jeda) t.m.update(dt);
      if (t.jenis === "peti") { const buka = P.petiDibuka(t.o.id); if (buka && t.k < 1) { t.k = Math.min(1, t.k + dt * 2.2); t.m.buka(t.k); } if (buka) continue; }
      if(t.w.bangun==="ruang"){
        if(tingkat.tangga||!!t.o.kamar!==tingkat.atas)continue;
        const o=t.o;
        if(o.kamar){
          if(o.tidur?(hp.z<.24||P.data.kamar!==o.kamar):(P.data.kamar===o.kamar||hp.z>.18))continue;
          if(Math.abs(hp.x-t.x)>(o.tidur?1.67:1.1))continue;
        }
      }
      const d = Math.hypot(t.x - hp.x, t.z - hp.z); if (d < bd) { bd = d; dekat = t; }
    }
    const pulang=!jeda && !mati && dekatGerbang(hp);
    ui.pulang(pulang);
    ui.aksi(!pulang && dekat && !jeda && !mati ? (dekat.jenis === "npc" ? "Bicara" : dekat.jenis === "peti" ? "Buka peti" : dekat.jenis === "layanan" ? dekat.o.aksi : dekat.w.bangun==="ruang" ? "Keluar" : "Masuk") : "");
    if (perluSegar) segar();
    const kunci = dunia.terkunciDekat(hp, 1.2); pesanT -= dtNyata;
    if (kunci && pesanT <= 0) { pesanT = 5; ui.kabar(kunci.pesanKunci || "Wilayah ini masih terkunci."); }
    if ((tandaT -= dtNyata) <= 0) { tandaT = 0.1; tunjuk(camYaw); }
  }
  const arahKamera=new THREE.Vector3();
  function papanNama() {      // setelah kamera bergerak
    env.camera.getWorldDirection(arahKamera);
    ui.kompas(Math.atan2(arahKamera.x,-arahKamera.z),hp,bidik);
    for (const m of monster) { const tg = tag.get(m); if (m.unit.ko) { tg.e.style.display = "none"; continue; } letak(tg, m.g.position.x, m.g.position.y + m.D.tinggi + 0.25, m.g.position.z, m.D.bos ? 30 : 16); tg.set(m.unit.hp / m.unit.maxHp); }
    for (const t of tamu) if(tag.has(t)){
      const tg=tag.get(t),hotel=t.o.id==="hotel";
      // Di depan serambi nama sudah terbaca di papan gantung.
      if(tingkat.atas || tingkat.tangga || (hotel && Math.hypot(t.x-hp.x,t.z-hp.z)<7)){
        tg.e.style.display="none";continue;
      }
      letak(tg,t.x,hotel?5.95:t.tinggi,t.z,hotel?16:t.jenis==="pintu"?9:t.jenis==="layanan"?5:14);
    }
  }

  SK.initUnit(unit); segar(); SK.H.hp = SK.H.maxHp; SK.H.mp = SK.H.maxMp; pergi(awal,0);
  return { tingkat, kenaAir, update, kembali:keTitikAman, papanNama, aksi, pakaiItem, ui, dunia, monster, tamu, progres: P, tahan: dunia.tahan, luar: dunia.luar, jeda: () => ui.terbuka() || !!mati, get mati() { return mati > 0; } };
}

