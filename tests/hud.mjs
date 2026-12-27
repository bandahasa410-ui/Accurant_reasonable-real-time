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
const {bacaOpsi}=await import("../arena3d/petualang/pengaturan.js");
const t=globalThis.__test,klik=id=>get(id).dispatchEvent(new Event("click"));
const tampil=(id,k="on")=>get(id).classList.contains(k);
const p=t.hero.group.position;
assert(get("btnExit").removed);
assert.deepEqual(get("tools").children.map(el=>el.id),["btnTas","btnPeta","btnSettings"]);
const back=()=>events.dispatchEvent(Object.assign(new Event("message"),{source:parent,data:{type:"accurant3d-back"}}));
assert(!tampil("pPulang"));
t.input.keys.add("KeyW");t.advance(.15);t.tryJump();t.advance(.1);
klik("btnSettings");
assert(t.adv.jeda());assert.equal(t.input.keys.size,0);
const beku=p.clone();t.advance(2);assert(p.equals(beku));
for(const [k,n] of [["musik",21],["efek",36]]){
  const el=get("pVol"+k);el.value=n;el.dispatchEvent(new Event("input"));
}
klik("ptajam");assert.equal(t.renderer.ratio,2);assert(t.renderer.shadowMap.enabled);
assert.deepEqual(bacaOpsi("hemat"),{musik:21,efek:36,gambar:"tajam"});
klik("phemat");assert.equal(t.renderer.ratio,1);assert(!t.renderer.shadowMap.enabled);
back();assert(!t.adv.jeda());assert(!tampil("doorAsk","open"));
klik("btnSettings");klik("pTutupOpsi");t.advance(1);
klik("btnTas");assert(tampil("pTas"));back();klik("btnPeta");assert(tampil("pPeta"));back();
for(const [x,z,on] of [[96,-196.8,false],[96,-197.1,true],[98,-197.1,false],[96,-200,true],[96,-191,false]]){
  t.setHero(x,z);t.step(.03);assert.equal(tampil("pPulang"),on);
}
klik("pPulang");assert(!tampil("doorAsk","open"));
t.setHero(96,-198);t.advance(.3);klik("pPulang");assert(tampil("doorAsk","open"));
klik("doorStay");t.advance(.7);assert(!tampil("doorAsk","open"));assert(!pesan.some(m=>m.type==="accurant3d-exit"));
assert(t.adv.progres.mulaiMisi("ujian_guild"));
klik("pPulang");gagal=true;klik("doorExit");t.advance(1);assert(tampil("doorAsk","open"));
assert(!pesan.some(m=>m.type==="accurant3d-exit"));
gagal=false;klik("doorExit");t.advance(1);
assert.deepEqual(pesan.filter(m=>m.type==="accurant3d-exit"),[{type:"accurant3d-exit",to:"back"}]);
assert(JSON.parse(data.get("accurant_stage_petualang")).misi.ujian_guild);
console.log("HUD, jeda, opsi, radius Pulang, batal, gagal simpan, progres dan kembali ke menu lulus.");
