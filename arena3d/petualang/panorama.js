// Transisi tajuk tidak bergantung pada pemuatan sel. Posisi absolut
// berasal dari pembangun yang sama dengan rumah, menara dan pohon dekat.
import * as T from "three";
import {panorama} from "./data/panorama.js";
import {WILAYAH} from "./data/dunia.js";
import {M4,rng} from "../lib.js";
import {tinggi} from "./medan.js";
import {forest} from "./kanopi.js";

import {penanda} from "./utara.js";
const entries=new Map(panorama.map(([id,trees,marks])=>[id,{trees,marks}]));
export function pepohonan(group,quality){
 const list=[],r=rng(368);
 for(const w of WILAYAH){
   const row=entries.get(w.id);
   if(!row)continue;
   for(const [u,v,size,kind] of row.trees){
     const x=w.sel[0]*48+u,z=w.sel[1]*48+v;
     const hero=w.id==="ek_tua"&&u===2&&v===-4;
     const yaw=hero?Math.PI/2:r()*6.28;
     const old=w.id==="luar_5_1"&&penanda.find(t=>t[0]===u&&t[1]===v);
     list.push({x,z,y:tinggi(x,z),type:hero?"tua":kind,a:old?old[3]:yaw,s:size/2.48});
   }
 }
 return forest(group,list,quality);
}
export function garisHutan(scene,daftar){
 const batches=new Map(),box=new T.BoxGeometry(),peak=new T.ConeGeometry(1,1,4);
 const roof=new T.BufferGeometry();
 const pos=[-.5,0,-.5,.5,0,-.5,0,1,-.5,-.5,0,.5,.5,0,.5,0,1,.5];
 roof.setAttribute("position",new T.Float32BufferAttribute(pos,3));
 roof.setIndex([2,1,0,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4]);roof.computeVertexNormals();
 for(const w of daftar){
   const row=entries.get(w.id);
   if(!row)continue;
   for(const [x,z,l,d,yaw,h,k] of row.marks){
     const base=M4(w.sel[0]*48+x,0,w.sel[1]*48+z,0,yaw);
     function add(g,c,x,y,z,a,b,f,r=0,roll=0){
       if(!batches.has(g))batches.set(g,[]);
       batches.get(g).push([w.id,base.clone().multiply(M4(x,y,z,0,r,roll,a,b,f)),c]);
     }
     add(box,0x948775,0,h/2-.11,0,l,h+.2,d);
     if(k==="sabak"||k==="genteng"){
       add(roof,k==="sabak"?0x484344:0x74483a,0,h,0,l+.8,l*.41,d+.9);
       add(box,0x726455,.315*l,h+1,-.23*d,.9,4.4,.87);
       for(const sign of [-1,1]){
         add(box,0x473a32,0,h*.58,sign*d*.5,l,.23,.14);
         for(const side of [-1,1])add(box,0x51463c,side*l*.31,h*.7,sign*d*.5,.95,1.1,.14);
       }
     }else{
       const top=k==="menara"?6.4:k==="pos"?2.35:3.55;
       add(peak,0x49454a,0,h+top/2,0,l*.86,top,l*.86,Math.PI/4);
       add(box,0x473b35,0,h,0,l+.39,.32,d+.39);
       if(k==="kincir")for(const i of [-1,1])add(box,0xd3c6a6,0,7.32,-3.13,12,.84,.16,0,i*.785);
     }
   }
 }
 const slots=new Map(),empty=new T.Matrix4().makeScale(0,0,0);
 for(const [geo,rows] of batches){
   const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),rows.length);
   rows.forEach(([id,m,c],i)=>{
     mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));
     if(!slots.has(id))slots.set(id,[]);
     slots.get(id).push([mesh,i,m]);
   });
   mesh.computeBoundingSphere();scene.add(mesh);
 }
 return (w,on)=>{
   for(const [mesh,i,m] of slots.get(w.id)||[]){
     mesh.setMatrixAt(i,on?m:empty);mesh.instanceMatrix.needsUpdate=true;
   }
 };
}
