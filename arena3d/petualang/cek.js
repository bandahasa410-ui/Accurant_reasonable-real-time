/* Pemeriksa isi slot dunia. Jalan otomatis saat mode petualangan dibuka (kesalahan muncul di konsol),
   atau dari komputer: node arena3d/petualang/cek.js */
import { DUNIA, WILAYAH } from "./data/dunia.js";
import { MONSTER } from "./data/monster.js";
import { ITEM } from "./data/item.js";
import { MISI } from "./data/misi.js";
import { NPC, BEKAL } from "./data/dialog.js";

export function cekData(pembangun, model) {
  const salah = [], ada = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const S = DUNIA.sel, wil = new Map(), sel = new Map(), petiId = new Set(), npcAda = new Set(), jenisAda = new Set();
  const item = (o, di) => { for (const k in o || {}) if (!ada(ITEM, k)) salah.push(`${di}: item "${k}" tidak ada di item.js`); };
  const syarat = (q, di) => {
    if (!q) return;
    for (const m of [q.misi, q.selesai]) if (m && !ada(MISI, m)) salah.push(`${di}: misi "${m}" tidak ada di misi.js`);
    if (q.misi && ada(MISI, q.misi) && (q.tahapMin || 0) >= MISI[q.misi].tahap.length) salah.push(`${di}: tahapMin melebihi jumlah tahap misi`);
    item(q.punya, di);
  };
  for (const w of WILAYAH) {
    if (wil.has(w.id)) salah.push(`wilayah "${w.id}" ditulis dua kali`);
    wil.set(w.id, w);
    const [sx, sz, lw, lh] = w.sel;
    for (let x = sx; x < sx + lw; x++) for (let z = sz; z < sz + lh; z++) {
      const k = x + "," + z;
      if (sel.has(k)) salah.push(`${w.id}: sel ${k} sudah dipakai ${sel.get(k)}`);
      sel.set(k, w.id);
      if (Math.min(x, z) < DUNIA.batas[0] || Math.max(x, z) > DUNIA.batas[1]) salah.push(`${w.id}: sel ${k} di luar batas dunia`);
    }
    if (pembangun && !ada(pembangun, w.bangun)) salah.push(`${w.id}: pembangun "${w.bangun}" tidak ada di dunia.js`);
    syarat(w.syarat, w.id);
    const dalam = (o, nama) => { if (Math.abs(o.x) > lw * S / 2 - 1 || Math.abs(o.z) > lh * S / 2 - 1) salah.push(`${w.id}: ${nama} berada di luar wilayah`); };
    for (const o of [...w.pintu || [], ...w.layanan || []]) dalam(o, o.id);
    if (w.titikAman) dalam(w.titikAman, "titikAman");
    for (const n of w.npc || []) { dalam(n, n.id); npcAda.add(n.id); if (!ada(NPC, n.id)) salah.push(`${w.id}: NPC "${n.id}" tidak ada di dialog.js`); }
    const mid = new Set();
    for (const m of w.monster || []) {
      dalam(m, m.id); jenisAda.add(m.jenis);
      if (mid.has(m.id)) salah.push(`${w.id}: id monster "${m.id}" ditulis dua kali`); mid.add(m.id);
      if (!ada(MONSTER, m.jenis)) salah.push(`${w.id}: monster "${m.jenis}" tidak ada di monster.js`);
    }
    for (const p of w.peti || []) { dalam(p, p.id); if (petiId.has(p.id)) salah.push(`peti "${p.id}" ditulis dua kali`); petiId.add(p.id); item(p.isi, p.id); syarat(p.syarat, p.id); }
  }
  for (const w of WILAYAH) for (const p of w.pintu || []) {
    syarat(p.syarat,p.id);
    const [id,x,z] = p.ke || [], tujuan = wil.get(id);
    if (!tujuan) salah.push(w.id + ": tujuan pintu " + p.id + " tidak ada");
    else if (!Number.isFinite(x) || !Number.isFinite(z) ||
      Math.abs(x) >= tujuan.sel[2]*S/2 || Math.abs(z) >= tujuan.sel[3]*S/2) {
      salah.push(w.id + ": titik kedatangan " + p.id + " di luar " + id);
    }
  }
  const mulai = wil.get(DUNIA.mulai);
  if (!mulai || !mulai.titikAman) salah.push("DUNIA.mulai harus wilayah yang punya titikAman");
  for (const [id, m] of Object.entries(MONSTER)) { if (model && !ada(model, m.model)) salah.push(`${id}: model "${m.model}" tidak ada di model.js`); for (const j of m.jatuhan || []) item({ [j.item]: 1 }, id); }
  for (const [id, m] of Object.entries(MISI)) {
    item((m.hadiah || {}).item, id);
    m.tahap.forEach((t, i) => {
      const di = `${id} tahap ${i}`;
      if (t.jenis === "kalahkan") { for (const k in t.target) if (!jenisAda.has(k)) salah.push(`${di}: tidak ada "${k}" di dunia`); }
      else if (t.jenis === "kumpulkan") item(t.target, di);
      else if (t.jenis === "buka") { if (!petiId.has(t.target)) salah.push(`${di}: peti "${t.target}" tidak ada`); }
      else if (t.jenis === "bicara") { if (!npcAda.has(t.target)) salah.push(`${di}: NPC "${t.target}" tidak ada di dunia`); }
      else if (t.jenis === "datangi") { if (!wil.has(t.target)) salah.push(`${di}: wilayah "${t.target}" tidak ada`); }
      else salah.push(`${di}: jenis "${t.jenis}" tidak dikenal`);
    });
  }
  for (const [id, n] of Object.entries(NPC)) for (const d of n.dialog) { syarat(d.jika, id); for (const p of d.pilihan || []) if (p.aksi && p.aksi.mulaiMisi && !ada(MISI, p.aksi.mulaiMisi)) salah.push(`${id}: misi "${p.aksi.mulaiMisi}" tidak ada`); }
  for (const id in BEKAL) item(BEKAL[id], "BEKAL " + id);
  return salah;
}

if (typeof process !== "undefined" && process.argv && /petualang[\\/]cek\.js$/.test(process.argv[1] || "")) {
  const s = cekData();
  console.log(s.length ? s.join("\n") : "Isi dunia aman, tidak ada kesalahan.");
  process.exitCode = s.length ? 1 : 0;
}

