// Node 24. Uji model, sambungan wilayah dan akses peti tanpa GPU.
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import fs from 'node:fs';
import {WILAYAH} from '../arena3d/petualang/data/dunia.js';
import {tepi,lantai} from '../arena3d/petualang/medan.js';
import {bacaEric} from '../arena3d/eric.js';
registerHooks({resolve(s,c,next){return s==='three'?{shortCircuit:true,url:new URL('../arena3d/three.module.js',import.meta.url).href}:next(s,c)}});
const T=await import('three');
const ctx=new Proxy({measureText:()=>({width:30})},{get:(o,k)=>o[k]??(()=>ctx)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const {PEMBANGUN,kotak,keDunia}=await import('../arena3d/petualang/dunia.js');
const eric=bacaEric(fs.readFileSync(new URL('../arena3d/eric.glb',import.meta.url)).buffer)(T);
assert.equal(eric.skeleton.bones.length,32);
const mixer=new T.AnimationMixer(eric.group);
const clips=[eric.clips.idle,eric.clips.jog,eric.clips.run,eric.clips.jump,...eric.attacks.map(a=>a.clip)];
assert.equal(new Set(clips.map(c=>c.name)).size,11);
for(const c of clips){
  assert(c.validate());
  mixer.stopAllAction();mixer.clipAction(c).play();
  for(let i=0;i<6;i++){
    mixer.update(c.duration/6);eric.group.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(eric.group,true);
    assert(box.max.y>1 && box.max.y<2.55 && box.min.y>-.38,c.name);
  }
}
console.log('Eric • rig dan 11 klip lulus');
const luar=WILAYAH.filter(w=>w.bangun!=='ruang');
assert.equal(luar.length,64);
const N=384, mask=new Uint8Array(N*N), idx=(x,z)=>x+216+(z+216)*N;
for(const w of WILAYAH){
  const {cx,cz}=kotak(w), area=PEMBANGUN[w.bangun](w,48,48);
  area.update(1,1/30);
  area.group.traverse(o=>{
    if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite),w.id);
    if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite),w.id);
  });
  if(w.bangun==='ruang')continue;
  for(let x=-24;x<24;x++)for(let z=-24;z<24;z++){
    const X=cx+x,Z=cz+z,p={x:X,z:Z};tepi(p,.32);
    assert(Number.isFinite(p.x+p.z+lantai(p.x,p.z)),w.id);
    if(w.syarat || Math.hypot(p.x-X,p.z-Z)>.01 ||
       area.boxes.some(b=>x>b.x0-.32&&x<b.x1+.32&&z>b.z0-.32&&z<b.z1+.32) ||
       area.circles.some(o=>Math.hypot(x-o.x,z-o.z)<o.r+.32))mask[idx(X,Z)]=1;
  }
}
const queue=[idx(-1,9)];
for(const i of queue)for(const j of [i-1,i+1,i-N,i+N]){
  if(mask[j]===0 && Math.abs(i%N-j%N)<=1){mask[j]=2;queue.push(j)}
}
let peti=0;
for(const w of luar.filter(w=>!w.syarat)){
  let lewati=false;
  const {cx,cz}=kotak(w);
  for(let x=-24;x<24;x++)for(let z=-24;z<24;z++)if(mask[idx(cx+x,cz+z)]===2)lewati=true;
  assert(lewati,w.id);
  for(const o of [...w.peti||[],...w.pintu||[],...w.npc||[],...w.layanan||[]]){
    const {x,z}=keDunia(w,o);
    assert(queue.some(i=>Math.hypot(i%N-216-x,Math.floor(i/N)-216-z)<=2.25),o.id);
    if(w.bioma && w.peti?.includes(o))peti++;
  }
}
assert.equal(peti,8);
for(let x=76;x<=148;x++)assert.equal(mask[idx(x,0)],2);
for(let z=95;z<=109;z++)assert.equal(mask[idx(-144,z)],2);
console.log('Arunika • 64 sel, 3 interior, akses 8 peti baru dan kedua jembatan lulus');
for(let z=-201;z<=-139;z++)assert.equal(mask[idx(96,z)],2,"Jalur Kerajaan "+z);
const {jalurRaja}=await import('../arena3d/petualang/medan.js');
for(let i=2;i<jalurRaja.length;i++){
  const [x,z]=jalurRaja[i-1],[a,b]=jalurRaja[i];
  for(let j=0;j<=100;j++){
    const u=Math.round(x+(a-x)*j/100),v=Math.round(z+(b-z)*j/100);
    // Sejak 384.12 pusat plaza ditempati kolam (r=1,83 m).
    if(u===0 && Math.abs(v)<=2){
      assert.equal(mask[idx(u,v)],1,"Kolam harus tetap padat");
      for(const sisi of [-3,3])assert.equal(mask[idx(sisi,v)],2,"Lintasan mengitari kolam");
    }else assert.equal(mask[idx(u,v)],2,"Jalan ke desa "+u+","+v);
  }
}
