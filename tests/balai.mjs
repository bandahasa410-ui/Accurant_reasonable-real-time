import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {WILAYAH} from "../arena3d/petualang/data/dunia.js";
registerHooks({resolve(s,c,n){
  return s==="three"?{url:new URL("../arena3d/three.module.js",import.meta.url).href,shortCircuit:true}:n(s,c);
}});
const ctx=new Proxy({measureText:()=>({width:32})},{get:(t,k)=>t[k]??(()=>ctx)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const {ARUNIKA}=await import("../arena3d/petualang/arunika.js");
const {unggun}=await import("../arena3d/petualang/unggun.js");
const T=await import("three");
const {eye}=await import("../arena3d/petualang/bentang.js");
const desa=WILAYAH.find(w=>w.id==="lapangan_uji");
const d=ARUNIKA.desa(desa);
const door=desa.pintu.find(p=>p.id==="guild");
assert.deepEqual([door.x,door.z,door.ke],[-8,-7.2,["balai",0,4]]);
assert(d.boxes.some(b=>b.x0===-13&&b.x1===-3&&b.z1===-7.5&&b.z0===-16.5));
for(const s of [-1,1])assert(d.boxes.some(b=>Math.abs(b.x0-(-8+2.1*s-.12))<1e-6&&b.z1===-5.63));
for(const near of [true,false]){
  eye.set(near?-8:48,2,-5);d.update(1);
  for(const name of ["Sabak Balai","Sulur Balai"]){
    const m=d.group.getObjectByName(name);
    assert(m.isInstancedMesh&&m.count>0&&m.instanceMatrix.array.every(Number.isFinite));
    assert.equal(m.visible,near);
  }
}
for(const low of [true,false]){
  const parent=new T.Group();parent.position.set(-48,0,-144);
  const tick=unggun(parent,(x,z)=>2-.09*x-.2*z,eye,low);
  const fire=parent.getObjectByName("Unggun Pemburu");
  const lights=fire.children.filter(m=>m.isPointLight);
  assert.equal(lights.length,1);
  const [lamp]=lights;
  eye.set(-48,3,-137);tick(.2);
  const a=lamp.intensity;tick(.54);
  assert(a>0&&lamp.intensity!==a&&lamp.visible);
  assert.equal(fire.children.at(-2).count,low?13:27);
  eye.set(0,0,0);tick(1);
  assert.equal(lamp.visible,false);assert.equal(lamp.intensity,0);
}
console.log("Balai dan Kemah Pemburu • pintu, LOD, batas partikel dan lampu lulus");
