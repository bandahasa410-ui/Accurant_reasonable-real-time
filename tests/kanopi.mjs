// Uji geometri, bayangan dan kesinambungan transisi tanpa layar.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(s,c,next){return s==="three"?{url:new URL("../arena3d/three.module.js",import.meta.url).href,shortCircuit:true}:next(s,c)}});
const T=await import("three");
const ctx=new Proxy({measureText:()=>({width:32})},{get:(t,k)=>t[k]??(()=>ctx)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const {forest}=await import("../arena3d/petualang/kanopi.js");
const {MODEL}=await import("../arena3d/petualang/model.js");
const {panorama}=await import("../arena3d/petualang/data/panorama.js");
function valid(root) {
  root.traverse(o=>{
    if(!o.isMesh)return;
    assert(!o.geometry.isIcosahedronGeometry&&o.geometry.type!=="IcosahedronGeometry");
    for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite),o.name);
    const index=o.geometry.index;
    if(index)assert(index.array.every(i=>i<o.geometry.attributes.position.count),o.name);
  });
}
const monster=MODEL.pohon();
valid(monster.g);
const camera=new T.PerspectiveCamera(55,16/9,.15,2600);
const kinds=["ek","beech","birch","willow","pinus","mati","tua"];
const locations=kinds.map(type=>({type,x:0,y:0,z:0,s:.5,a:.35}));
assert.equal(panorama.length,64);
for(const quality of ["hemat","tajam"]){
  const group=new T.Group(),update=forest(group,locations,quality);
  valid(group);
  const seen=new Set();
  for(let i=1;i<=400;i++){
    const d=i*.19,a=i*.05;
    camera.position.set(d*Math.cos(a),2,d*Math.sin(a));
    camera.lookAt(0,2,0);camera.updateMatrixWorld();update(i/30,camera);
    const pieces=new Map(kinds.map(k=>[k,[]]));
    for(const m of group.children){
      assert(m.isInstancedMesh);
      assert(m.count<=m.instanceMatrix.count);
      if(!m.visible)continue;
      assert(m.instanceMatrix.array.every(Number.isFinite),m.name);
      const [kind,part]=m.name.split("/");
      seen.add(part);
      if(part==="blades")assert.equal(m.castShadow,quality==="tajam");
      if(part==="fine"||(part==="wood"&&kind!=="mati"))continue;
      const ratio=m.geometry.attributes.rangeLOD;
      for(let j=0;j<m.count;j++)pieces.get(kind).push([ratio.getX(j),ratio.getY(j)]);
    }
    for(const [kind,values] of pieces){
      let end=0;
      for(const [lo,hi] of values.sort((a,b)=>a[0]-b[0])){
        assert.equal(lo,end,kind+" @ "+d);assert(hi>=lo);end=hi;
      }
      assert.equal(end,1,kind+" @ "+d);
    }
  }
  assert.deepEqual([...seen].sort(),["blades","cards","far","fine","wood"]);
  console.log(quality,"• 400 posisi dan sudut kamera, 7 jenis pohon, transisi utuh");
}
