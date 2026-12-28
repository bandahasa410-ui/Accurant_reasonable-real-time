/* ============================================
   PROGRES PETUALANGAN: level, misi, tas, peti, dan simpanan.
   Tidak menyentuh layar atau 3D sama sekali, jadi bisa diuji sendiri.
   Setiap perubahan langsung disimpan ke HP (localStorage, kunci SIMPAN).
   ============================================ */
import { MISI } from "./data/misi.js";
import { ITEM } from "./data/item.js";
import { BEKAL } from "./data/dialog.js";
import { WILAYAH, DUNIA } from "./data/dunia.js";

export const SIMPAN = "accurant_stage_petualang";
const VERSI = 1;
export const expNaik = (level) => level * 100;                       // EXP untuk naik ke level berikutnya
export const bonusLevel = (level) => ({ hp: 1 + 0.04 * (level - 1), dmg: 1 + 0.03 * (level - 1) });

const kosong = () => ({ v: VERSI, level: 1, exp: 0, misi: {}, selesai: [], tas: {}, peti: [], mati: [], wilayah: DUNIA.mulai });
const bulat = (v, min, max, ganti) => (Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : ganti);
const punya = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/** Data simpanan dicek satu per satu: id yang sudah tidak ada dibuang, angka aneh diganti. */
export function rapikan(d) {
  const s = kosong();
  if (!d || typeof d !== "object" || d.v !== VERSI) return s;
  if(d.kamar===1||d.kamar===2)s.kamar=d.kamar;
  if(s.kamar && d.menginap===s.kamar)s.menginap=s.kamar;
  s.level = bulat(d.level, 1, 999, 1);
  s.exp = bulat(d.exp, 0, expNaik(s.level) - 1, 0);
  const daftar = (a) => [...new Set((Array.isArray(a) ? a : []).filter(x => typeof x === "string"))];
  s.selesai = daftar(d.selesai).filter(id => punya(MISI, id));
  s.peti = daftar(d.peti);
  s.mati = daftar(d.mati);
  for (const [id, m] of Object.entries(d.misi || {})) {
    if (!punya(MISI, id) || s.selesai.includes(id) || !m || typeof m !== "object") continue;
    const tahap = bulat(m.tahap, 0, MISI[id].tahap.length - 1, 0), hitung = {};
    for (const k in m.hitung || {}) hitung[k] = bulat(m.hitung[k], 0, 9999, 0);
    s.misi[id] = { tahap, hitung };
  }
  for (const [id, n] of Object.entries(d.tas || {})) if (punya(ITEM, id)) { const b = bulat(n, 0, ITEM[id].maks, 0); if (b) s.tas[id] = b; }
  if (WILAYAH.some(w => w.id === d.wilayah)) s.wilayah = d.wilayah;
  return s;
}

/**
 * simpanan: { getItem, setItem } (localStorage) atau null.
 * kabar(jenis, data): dipanggil saat ada yang perlu ditampilkan:
 *   "misiMulai" | "tahap" | "hitung" | "misiSelesai" | "level" | "item" | "koin" | "gagalSimpan"
 */
export function buatProgres(simpanan, kabar = () => { }) {
  let s = kosong(), gagal = false;
  try { s = rapikan(JSON.parse(simpanan.getItem(SIMPAN))); } catch (_) { /* belum ada / rusak: mulai baru */ }

  function simpan() {
    try { simpanan.setItem(SIMPAN, JSON.stringify(s)); gagal = false; }
    catch (_) { if (!gagal) { gagal = true; kabar("gagalSimpan"); } }
    return !gagal;
  }

  /** Semua isian harus terpenuhi: { misi, tahapMin, tahapMaks } | { selesai } | { level } | { punya: { item: n } }.
      Misi yang sudah selesai dianggap melewati semua tahapMin. */
  function cekSyarat(q) {
    if (!q) return true;
    if (q.selesai && !s.selesai.includes(q.selesai)) return false;
    if (q.level && s.level < q.level) return false;
    if (q.misi) {
      const tamat = s.selesai.includes(q.misi), m = s.misi[q.misi];
      if (tamat) { if (q.tahapMaks !== undefined) return false; }
      else if (!m || m.tahap < (q.tahapMin || 0) || (q.tahapMaks !== undefined && m.tahap > q.tahapMaks)) return false;
    }
    for (const id in q.punya || {}) if ((s.tas[id] || 0) < q.punya[id]) return false;
    return true;
  }

  function tambahItem(isi, diam) {
    for (const id in isi || {}) {
      const ada = s.tas[id] || 0, jadi = Math.min(ITEM[id].maks, ada + isi[id]);
      s.tas[id] = jadi;
      if (jadi > ada && !diam) kabar("item", { id, jumlah: jadi - ada });
    }
  }
  function tambahExp(n) {
    s.exp += Math.round(n);
    while (s.exp >= expNaik(s.level)) { s.exp -= expNaik(s.level); s.level++; kabar("level", { level: s.level }); }
  }
  const tahapKini = (id) => MISI[id].tahap[s.misi[id].tahap];

  /** Tahap ini sudah terpenuhi? */
  function tuntas(id) {
    const t = tahapKini(id), h = s.misi[id].hitung;
    if (t.jenis === "kalahkan") return Object.keys(t.target).every(k => (h[k] || 0) >= t.target[k]);
    if (t.jenis === "kumpulkan") return Object.keys(t.target).every(k => (s.tas[k] || 0) >= t.target[k]);
    if (t.jenis === "buka") return s.peti.includes(t.target);
    return !!h.ok;                                   // bicara, datangi
  }
  function maju(id) {
    while (s.misi[id] && tuntas(id)) {
      const m = s.misi[id];
      if (m.tahap + 1 < MISI[id].tahap.length) { m.tahap++; m.hitung = {}; kabar("tahap", { id, tahap: m.tahap }); continue; }
      delete s.misi[id]; s.selesai.push(id);
      const h = MISI[id].hadiah || {};
      kabar("misiSelesai", { id, hadiah: h });
      if (h.koin) kabar("koin", { jumlah: h.koin });
      tambahItem(h.item, true);
      if (h.exp) tambahExp(h.exp);
    }
  }
  const majuSemua = () => { for (const id of Object.keys(s.misi)) maju(id); };

  function mulaiMisi(id) {
    if (!punya(MISI, id) || s.misi[id] || s.selesai.includes(id)) return false;
    s.misi[id] = { tahap: 0, hitung: {} };
    kabar("misiMulai", { id });
    tambahItem(BEKAL[id]);
    maju(id); simpan();
    return true;
  }
  /** Monster tumbang. kunci diisi untuk monster yang hanya muncul sekali. */
  function kalahkan(jenis, { exp = 0, koin = 0, item = {}, kunci = null } = {}) {
    if (kunci && !s.mati.includes(kunci)) s.mati.push(kunci);
    for (const id of Object.keys(s.misi)) {
      const t = tahapKini(id), m = s.misi[id];
      if (t.jenis !== "kalahkan" || !t.target[jenis] || (m.hitung[jenis] || 0) >= t.target[jenis]) continue;
      m.hitung[jenis] = (m.hitung[jenis] || 0) + 1; kabar("hitung", { id });
    }
    tambahExp(exp); tambahItem(item); if (koin) kabar("koin", { jumlah: koin });
    majuSemua(); simpan();
  }
  function tandai(jenis, target) {
    for (const id of Object.keys(s.misi)) { const t = tahapKini(id); if (t.jenis === jenis && t.target === target) s.misi[id].hitung.ok = 1; }
    majuSemua(); simpan();
  }
  function bukaPeti(p) {
    if (s.peti.includes(p.id) || !cekSyarat(p.syarat)) return false;
    s.peti.push(p.id);
    if (p.koin) kabar("koin", { jumlah: p.koin });
    tambahItem(p.isi); majuSemua(); simpan();
    return true;
  }
  function tukar(bahan) {
    const hasil = bahan === "taring_goblin" ? "perban" : bahan === "bijih_besi" ? "inti_mana" : null;
    if (!hasil || !s.tas[bahan]) return "Bahan tidak cukup. Cari di Padang Goblin.";
    if ((s.tas[hasil] || 0) >= ITEM[hasil].maks) return "Tas sudah penuh untuk " + ITEM[hasil].nama;
    if (--s.tas[bahan] === 0) delete s.tas[bahan];
    tambahItem({ [hasil]: 1 }); majuSemua(); simpan();
    return null;
  }
  function pakai(id) {
    if (!s.tas[id] || !ITEM[id].pakai) return null;
    if (--s.tas[id] === 0) delete s.tas[id];
    simpan(); return ITEM[id].pakai;
  }
  /** Monster "sekali" sudah tumbang dan tidak sedang dicari misi? Kalau sedang dicari, ia muncul lagi. */
  function sudahMati(kunci, jenis) {
    return s.mati.includes(kunci) && !Object.keys(s.misi).some(id => { const t = tahapKini(id); return t.jenis === "kalahkan" && t.target[jenis] > (s.misi[id].hitung[jenis] || 0); });
  }

  return {
    get data() { return s; },
    menginap(no) {
      if(!no||no!==s.kamar)return false;
      const lama=s.menginap;
      s.menginap=no;
      if(simpan())return true;
      if(lama)s.menginap=lama;else delete s.menginap;
      return false;
    },
    kunci(no) {
      if(![0,1,2].includes(no)||(no&&s.kamar))return false;
      const lama=s.kamar,inap=s.menginap;
      delete s.menginap;
      if(no)s.kamar=no;else delete s.kamar;
      if(simpan())return true;
      if(inap)s.menginap=inap;
      if(lama)s.kamar=lama;else delete s.kamar;
      return false;
    }, simpan, tukar, cekSyarat, mulaiMisi, kalahkan, bukaPeti, pakai, sudahMati, tahapKini,
    bicara: (npc) => tandai("bicara", npc),
    datangi: (w) => tandai("datangi", w),
    titik: (w) => { if (s.wilayah !== w) { s.wilayah = w; simpan(); } },
    petiDibuka: (id) => s.peti.includes(id),
  };
}

