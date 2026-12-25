// Jalankan dari root dengan Node 24. Tidak memakai simpanan asli pemain.
import assert from "node:assert/strict";
import { WILAYAH, DUNIA } from "../arena3d/petualang/data/dunia.js";
import { buatProgres } from "../arena3d/petualang/progres.js";
import { cekData } from "../arena3d/petualang/cek.js";
import { ITEM } from "../arena3d/petualang/data/item.js";

assert.deepEqual(cekData(), []);
const desa = WILAYAH.find(w => w.id === DUNIA.mulai);
assert.equal(desa.id, "lapangan_uji");
const tempat = id => WILAYAH.find(w => w.id === id);
for (const pintu of desa.pintu) {
  const tujuan = tempat(pintu.ke[0]);
  assert.equal(tujuan.bangun, "ruang");
  assert.equal(tujuan.pintu[0].ke[0], desa.id);
}
const salinan = new Map(), hadiah = [];
const buat = () => buatProgres({
  getItem: k => salinan.get(k), setItem: (k,v) => salinan.set(k,v)
}, (jenis,d) => { if (jenis === "koin") hadiah.push(d.jumlah); });
let p = buat();
assert(p.tukar("taring_goblin"));
assert(p.mulaiMisi("ujian_guild"));
assert(p.mulaiMisi("kiriman"));
const kiriman = tempat("lembah").peti[0], sarang = tempat("sarang_pohon");
assert(!p.cekSyarat(sarang.syarat));
assert(!p.bukaPeti(sarang.peti[0]));
assert(p.bukaPeti(kiriman));
p = buat();
assert(!p.bukaPeti(kiriman));
p.bicara("mira");
assert(!p.mulaiMisi("kiriman"));
for (const jenis of ["goblin","goblin","goblin","kurcaci","kurcaci"]) {
  p.kalahkan(jenis, {item: jenis==="goblin" ? {taring_goblin:1} : {bijih_besi:1}});
}
assert(p.cekSyarat(sarang.syarat));
assert.equal(p.tukar("bijih_besi"), null);
assert.equal(p.tukar("taring_goblin"), null);
assert.equal(buat().data.tas.bijih_besi,1);
assert.equal(buat().data.tas.taring_goblin,2);
p.kalahkan("monster_pohon",{kunci:"sarang_pohon/pohon"});
assert(p.bukaPeti(sarang.peti[0]));
p.bicara("penjaga_guild");
p=buat();
assert.deepEqual(p.data.selesai,["kiriman","ujian_guild"]);
assert.equal(p.data.tas.lencana_guild,1);
assert.deepEqual(hadiah,[25,40,100]);
p.data.tas.perban=ITEM.perban.maks;
assert(p.tukar("taring_goblin"));
assert.equal(p.data.tas.taring_goblin,2);
console.log("Arunika • pintu, barter, misi, hadiah, dan pemuatan ulang lulus.");
