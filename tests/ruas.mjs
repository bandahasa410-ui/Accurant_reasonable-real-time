// Node 24. Periksa sampel sumbu dan keputusan tiap batu di tekstur sebenarnya.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(s,c,next){return s==="three"?{url:new URL("../arena3d/three.module.js",import.meta.url).href,shortCircuit:true}:next(s,c)}});
const T=await import("three");
const {ruas}=await import("../arena3d/petualang/ruas.js");
const {polaRuas,elevasi}=await import("../arena3d/petualang/tanah.js");
const {jembatan}=await import("../arena3d/petualang/jembatan.js");
const {dekDanau,dekRaja,dekKincir,lantai,airTerbuka,tepi}=await import("../arena3d/petualang/medan.js");
const {texCobble}=await import("../arena3d/lib.js");
const {isi,lepas}=polaRuas();
const ubin=texCobble({bersih:true});
assert.equal(ubin,texCobble({bersih:true}));
const sel=(x,z)=>{
  const u=Math.floor(x*100),v=Math.floor((z+.16)*100);
  const c=ubin.image.data[4*((u&511)+512*(v&511))+3]-1;
  return Math.floor(v/32+672)*900+(Math.floor(u/512)+42)*12+c;
};
const B=new Set(lepas.map(([x,z])=>sel(x,z)));
for(const id of B)assert.equal(isi[id],0);
function cek(x,z,k){
  const id=sel(x,z);
  assert.equal(isi[id]?"A":B.has(id)?"B":"C",k,x+","+z);
}
for(const p of [[-8,-7.2],[9,-5.7],[8.7,6],[0,0],[48,-48],[48,0],[0,48],[-48,4]])cek(...p,"A");
for(let x=-42;x<146.9;x+=.09)cek(x,0,"A");
for(let z=-54;z<55.8;z+=.09)cek(48,z,"A");
for(let z=0;z<105.9;z+=.09)cek(0,z,"A");
for(let z=4;z<47.6;z+=.09)cek(-48,z,"A");
for(let z=-202;z<=-122.1;z+=.09)cek(96-Math.max(0,z+138)*5/16,z,"A");
for(let x=-45;x< -3.45;x+=.09)cek(x,48,"C");
for(let x=8.5;x<40.8;x+=.09)cek(x,48,"C");
for(let z=3;z<42;z+=.12){
  cek(78-8*z/42,-z,"C");cek(78-8*z/43,z,"C");
}
for(const p of [[-6,86],[148,0],[48,-61],[47.3,68],[0,113],[-55,0],[76,-106],[96,-99],[30,-48],[-48,-8]])cek(...p,"C");
for(const [x,z,n,k] of [[48,-57,1,.5],[47.66,58,.5,1],[47.4,61,0,1],[47.4,65,0,.5],[0,109,1,.5],[-45,0,.5,1],[-49,0,0,1],[-52,0,0,.5]]){
  const r=ruas(x,z);assert.equal(r.nat,n);assert.equal(r.rapat,k);
}
for(const [x,z] of [[47.5,61],[-49,0],[4,48],[45,48]]){
  let n=0;
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const id=sel(x+i*.14,z+j*.14);assert(!isi[id]);if(B.has(id))n++;
  }
  assert(n>25,x+","+z);
}
const ctx=new Proxy({},{get:()=>()=>ctx});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
for(const [x,z,yaw,l,w,f] of [[96,-184,Math.PI/2,36,7.2,dekRaja],[112,0,0,70,5.2,dekDanau],[0,96,-Math.PI/2,10,5.13,dekKincir]]){
  const m=jembatan(new T.Group(),x,z,yaw,l,w,1,f,-4).children[2];
  assert.equal(m.material.map,ubin);m.updateWorldMatrix(true,false);
  const {uv,position}=m.geometry.attributes;
  for(let j=0;j<position.count;j++){
    const p=new T.Vector3().fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld);
    assert(Math.abs(uv.getX(j)*5.12-p.x)<.0001&&Math.abs(uv.getY(j)*5.12-p.z-.16)<.0001);
  }
}
for(const [x,z] of [[96,-166],[77,0],[147,0],[0,91],[0,101]])assert(Math.abs(elevasi(x,z)-lantai(x,z,true))<.0001);
for(const s of [-1,1]){
  const p={x:77.01,z:2.52*s};tepi(p,.32,true);assert(Math.abs(p.z)<2.1);
  const q={x:83,z:4*s};tepi(q,.32,true);assert.equal(q.x,83);assert.equal(q.z,4*s);
  tepi(q,.32);assert(q.x!==83||q.z!==4*s);
}
assert.equal(airTerbuka(-7,93.5),null);assert.equal(airTerbuka(-7,93.51),-.02);
assert.equal(airTerbuka(0,0),null);assert.equal(airTerbuka(-140,102),null);
console.log("Sumbu jalan, batas T1–T4, setapak, pangkal dan UV ketiga dek lulus");
