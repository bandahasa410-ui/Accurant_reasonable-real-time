// Jalankan dengan Node 24. Gunakan simulasi arena asli, tanpa layar atau GPU.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import fs from "node:fs";

const three = new URL("../arena3d/three.module.js", import.meta.url).href;
registerHooks({
  resolve(spec, ctx, next) {
    return spec === "three" ? {url:"test:three", shortCircuit:true} : next(spec,ctx);
  },
  load(url, ctx, next) {
    if (url !== "test:three") return next(url,ctx);
    return {shortCircuit:true,format:"module",source:`
      export * from "${three}";
      export class WebGLRenderer {
        domElement=document.createElement("canvas");
        shadowMap={}; info={render:{}};
        setSize(){} setPixelRatio(r){this.ratio=r} render(){} setAnimationLoop(){}
      }`};
  }
});
const ctx=new Proxy({measureText:()=>({width:35})},{get:(o,k)=>o[k]??(()=>ctx)});
const els=new Map(),get=id=>els.get(id)||element("div",id);
function element(tag,id){
  const kelas=new Set(),sub=new Map();
  const e=Object.assign(new EventTarget(),{
    getContext:()=>ctx,querySelector(s){if(!sub.has(s))sub.set(s,element());return sub.get(s)},
    querySelectorAll:()=>[],setAttribute(n,v){this[n]=v},children:[],append(){},
    appendChild(o){o.parentNode=this;this.children.push(o);if(o.id)els.set(o.id,o)},
    remove(){this.removed=true;if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this)},style:{setProperty(){}},dataset:{},
    classList:{add(...names){names.forEach(n=>kelas.add(n))},remove(n){kelas.delete(n)},contains(n){return kelas.has(n)},
      toggle(n,on=!kelas.has(n)){if(on)kelas.add(n);else kelas.delete(n)}},
    getBoundingClientRect:()=>({width:44,height:44,left:0,top:0})
  });
  Object.defineProperty(e,"firstChild",{get:()=>e.children[0]});
  if(id){e.id=id;els.set(id,e)}
  return e;
}
const events=new EventTarget(),data=new Map(),pesan=[];
let gagal=false;
Object.assign(globalThis,{
  window:globalThis,addEventListener:events.addEventListener.bind(events),
  parent:{postMessage:m=>pesan.push(m)},innerWidth:844,innerHeight:390,devicePixelRatio:2,
  location:{search:"?arena=petualang&murid=eric&embed=1&shot=1&gambar=hemat"},
  matchMedia:()=>({matches:true}),requestAnimationFrame(){},
  localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){if(gagal)throw Error("penuh");data.set(k,v)}},
  fetch:async url=>new Response(fs.readFileSync(url)),
  document:Object.assign(element(),{documentElement:element(),head:element(),body:element(),createElement:element,
    createTextNode:element,createElementNS:element,getElementById:get})
});
await import("../arena3d/murid.js");
await import("../arena3d/main.js");
const t=globalThis.__test;
const tampil=(id,k="on")=>get(id).classList.contains(k);
const p=t.hero.group.position;
const {buatProgres}=await import("../arena3d/petualang/progres.js");
const {kamar,tangga,bagian}=await import("../arena3d/petualang/tingkat.js");
const A=t.adv,S=A.tingkat;
const diam=(x,z)=>{
  t.input.keys.clear();t.setHero(x,z);t.advance(.33);t.setHero(x,z);t.advance(.14)
};
const jalan=(key,selesai,run=false,cek=()=>{})=>{
  t.setSprint(run);t.input.keys.add(key);
  for(let frame=0;frame<110&&!selesai();frame++){
    t.setCam(0,.18,4.7);t.step(1/30);cek();
  }
  t.input.keys.clear();t.setSprint(false);
  assert(selesai(),key+" macet di "+p.toArray());
};
async function pilih(teks){
  assert(tampil("pDialog"),"dialog "+teks+" "+p.toArray());
  const bar=get("pDialog").children[2];
  const b=bar.children.findLast(e=>e.textContent.includes(teks));
  assert(b,teks);await new Promise(r=>setTimeout(r,191));b.dispatchEvent(new Event("click"));
}
function cekTangga(){
  assert(Number.isFinite(t.camera.position.y));
  if(!S.tangga)return;
  const a=tangga.kamar,u=bagian(a,p.z);
  assert(Math.abs(p.x-528-a.x(u))<.25);
  assert(Math.abs(p.y-u*3)<.001);
}
gagal=true;assert(!A.progres.kunci(2));assert(!A.progres.data.kamar);gagal=false;
diam(7.76,6);A.aksi();t.advance(.4);assert(A.dunia.aktif.has("kamar"));
diam(531.53,4.69);
for(let j=0;j<10;j++){
  jalan("KeyW",()=>p.z<-.45,!!(j%2),cekTangga);
  assert(S.atas&&p.y===3);
  jalan("KeyS",()=>p.z>4.58,!!(j%2),cekTangga);
  assert(!S.atas&&p.y===0);
}
for(let i=0;i<2;i++){
  diam(530.57,5.86);A.aksi();await pilih("0"+(i+1)+" ·");
  assert.equal(buatProgres(localStorage).data.kamar,i+1);
  diam(531.56,4.67);jalan("KeyW",()=>p.z<-.61,true,cekTangga);
  jalan("KeyA",()=>p.x<=528+kamar[1-i]+.053);
  assert(p.y===3,"galeri");jalan("KeyS",()=>p.z>-.43);
  t.input.keys.add("KeyS");t.advance(.39);t.input.keys.clear();assert(p.z<0,"kamar lain terkunci");
  jalan("KeyW",()=>p.z<-.71);
  jalan(i?"KeyD":"KeyA",()=>Math.abs(p.x-528-kamar[i])<.105);
  jalan("KeyS",()=>p.z>1.17);
  t.sk.H.hp=10;t.sk.H.mp=5;t.advance(.08);A.aksi();await pilih("Tidur");
  await new Promise(r=>setTimeout(r,1150));
  assert.equal(t.sk.H.hp,t.sk.H.maxHp);assert.equal(t.sk.H.mp,t.sk.H.maxMp);
  assert.equal(buatProgres(localStorage).data.menginap,i+1);
  jalan("KeyW",()=>p.z<-.39);jalan("KeyD",()=>p.x>531.88);
  jalan("KeyS",()=>p.z>4.57,false,cekTangga);
  diam(530.57,5.86);A.aksi();await pilih("Kembalikan kunci");assert(!buatProgres(localStorage).data.kamar);
  assert(!buatProgres(localStorage).data.menginap);
}
diam(528,6.9);A.aksi();t.advance(.38);assert(A.dunia.aktif.has("lapangan_uji"));
console.log("Hotel Sumbing • 10 kali naik turun, dua kunci, pintu terkunci, tidur dan pengembalian lulus");
diam(-8,-6.15);A.aksi();t.advance(.4);assert(A.dunia.aktif.has("balai"));
diam(236.57,2.73);A.aksi();await pilih("Lanjut");await pilih("Aku ikut");await pilih("Selesai");
assert(A.progres.data.misi.ujian_guild);
diam(234.48,.01);
jalan("KeyW",()=>p.z<-5.54,true);assert.equal(p.y,3);
jalan("KeyS",()=>p.z>-.31);assert.equal(p.y,0);
diam(240,6.91);A.aksi();t.advance(.33);assert(A.dunia.aktif.has("lapangan_uji"));
diam(9,-4.77);A.aksi();t.advance(.36);assert(A.dunia.aktif.has("kedai"));
diam(386.06,1.07);
const tas=A.progres.data.tas;
tas.taring_goblin=1;tas.bijih_besi=1;
const obat=tas.perban;
A.aksi();await pilih("taring");assert.equal(tas.perban,obat+1);
A.aksi();await pilih("bijih");assert.equal(tas.inti_mana,1);
diam(384,6.97);A.aksi();t.advance(.34);
assert(A.dunia.aktif.has("lapangan_uji"));
assert(buatProgres(localStorage).data.misi.ujian_guild);
assert.equal(A.dunia.aktif.size,[...A.dunia.aktif.values()].filter(a=>a.w.bangun!=="ruang").length);
console.log("Daftar Guild, balkon, tukar taring dan bijih dengan Ranu, tiga pintu keluar dan pemuatan ulang lulus");

// Ulang dengan jalan, lari, dan lompat sambil bergerak. Uji fisika memakai
// input asli agar dorongan tepi tidak tersembunyi oleh setHero setiap frame.
function gerak(key,n,mode){
  t.input.keys.add(key);t.setSprint(mode===1);
  if(mode===2)t.tryJump();
  for(let j=0;j<n;j++){t.setCam(0,.18,4.7);t.step(1/30)}
  t.input.keys.clear();t.setSprint(false);
}
for(const mode of [0,1,2]){
  for(const [x,z,key] of [[77.1,0,"KeyD"],[0,92,"KeyS"],[102,0,"KeyS"],[77.5,0,"KeyW"],[0,96,"KeyA"]]){
    diam(x,z);gerak(key,25,mode);
    assert(!A.mati);
    if(x>70)assert(Math.abs(p.z)<2.1);
    else assert(Math.abs(p.x)<2.1);
  }
}
diam(-7,93.5);
assert.equal(p.y,.107);
diam(-7,90.6);gerak("KeyS",21,2);
assert(p.z>92 && p.z<=93.505 && !A.mati);
t.advance(.3);assert.equal(p.y,.107);
// Lompat diagonal melintasi air terbuka di samping dermaga, bukan berjalan
// di atas papan sepanjang lompatan.
const {airTerbuka}=await import("../arena3d/petualang/medan.js");
diam(-9.95,91.7);t.tryJump();t.input.keys.add("KeyW");
let melintas=false;
for(let i=0;i<20;i++){
  t.setCam(-2.16,.25,4.7);t.step(1/30);
  if(airTerbuka(p.x,p.z)!==null)melintas=true;
  assert(!A.mati);
}
t.input.keys.clear();t.advance(.24);
assert(melintas && p.y===.107,p.toArray().join(","));
diam(-8.75,92);gerak("KeyS",17,1);
assert(p.z<93.1&&!A.mati);
const P=A.progres;
assert(P.kunci(1));assert(!P.data.menginap);
gagal=true;assert(!P.menginap(1));assert(!P.data.menginap);gagal=false;
assert(P.menginap(1));gagal=true;assert(!P.kunci(0));gagal=false;
assert.equal(P.data.menginap,1);
const keluar=()=>pesan.filter(e=>e.type==="accurant3d-exit");
for(const mode of [0,1,2]){
  for(const [x,z,key,y] of [[-7,93.1,"KeyS",-.02],[76.5,5,"KeyD",-2.48]]){
    diam(x,z);
    gerak(key,3,mode);
    if(mode===2)assert(!A.mati && p.y>.1);
    gerak(key,mode===1?31:45,mode===1?1:0);
    assert(A.mati,"Jatuh di "+p.toArray());
    assert.equal(p.y,y);
    t.advance(2.3);
    assert(!A.mati && p.x===528 && p.y===0 && t.sk.H.hp>0);
    assert.equal(keluar().length,0);
  }
}
assert(P.kunci(0));assert(P.kunci(2)); // Pesan tanpa tidur
diam(-7,93.1);gerak("KeyS",20,0);assert(A.mati);
t.advance(4);
assert.equal(keluar().length,1);assert.equal(keluar()[0].to,"beranda");
const simpan=buatProgres(localStorage).data;
assert.equal(simpan.kamar,2);assert(!simpan.menginap);
assert.deepEqual(simpan.tas,tas);assert(simpan.misi.ujian_guild);
console.log("Eric • pagar, tiang, lompat ke papan, enam kali kembali ke hotel dan satu kali ke beranda lulus");

// Alamat beranda harus ditangani juga oleh induk iframe.
const {runInNewContext}=await import("node:vm");
let keBeranda=0,terima;
const iframe=element();iframe.contentWindow={};
const induk={window:{addEventListener:(n,cb)=>{if(n==="message")terima=cb}},
  document:{body:element(),getElementById:get,createElement:tag=>tag==="iframe"?iframe:element()},
  setelanArena:()=>"",goToHomeScreen:()=>keBeranda++};
runInNewContext(fs.readFileSync(new URL("../js/realtime.js",import.meta.url),"utf8"),induk);
induk.window.AccurantRealtime.open("petualang");
terima({source:iframe.contentWindow,data:keluar()[0]});
assert.equal(keBeranda,1);assert(!induk.window.AccurantRealtime.isOpen());
