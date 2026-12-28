import * as T from "three";
import {M4,V3} from "../lib.js";

// Kurva balistik tetap, butiran dan riak berjalan di atasnya.
export function pancuran(group,gerak,hemat,eye,{x,z}){
  const root=new T.Group();root.position.set(x,0,z);group.add(root);
  const paths=[],streams=[],mats=new T.MeshPhongMaterial({color:0x94c9d3,emissive:0x254653,shininess:90});
  for(let i=0;i<12;i++){
    const a=i*Math.PI/3+(i>=6?.49:0),hi=i<6;
    const point=(t,b=0)=>{const d=hi?.08+.68*t:.69+.65*t;
      return V3(d*Math.sin(a+b),hi?2.56+.93*t-1.86*t*t:1.67+.44*t-1.53*t*t,d*Math.cos(a+b))};
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:13},(_,j)=>point(j/12))),14,hi?.031:.047,5,false);
    paths.push(point);streams.push(g.toNonIndexed());
  }
  const geo=new T.BufferGeometry();
  for(const key of ["position","normal"]){
    const data=streams.flatMap(g=>Array.from(g.attributes[key].array));
    geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
  }
  root.add(new T.Mesh(geo,mats));
  const n=hemat?8:15;
  const drops=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshBasicMaterial({color:0xe3f7f5}),n*12);
  const ripple=new T.InstancedMesh(new T.TorusGeometry(1,.035,4,20),mats,12);
  for(const o of [drops,ripple]){o.boundingSphere=new T.Sphere(V3(0,1.42,0),2.6);root.add(o)}
  gerak.push(t=>{
    drops.visible=ripple.visible=Math.hypot(eye.x-x,eye.z-z)<(hemat?18:36);
    if(!drops.visible)return;
    paths.forEach((p,i)=>{
      const k=(t*1.61+i*.27)%1,q=p(1);
      ripple.setMatrixAt(i,M4(q.x,q.y+(i<6?.051:.061),q.z,Math.PI/2,0,0,.04+.22*k,.04+.22*k,.08));
      for(let j=0;j<n;j++){
        const u=(t*1.12+i*.154+j*.381)%1,splash=j<n*.6;
        const f=splash?p(1,.21*u*Math.sin(i+j*2)):p(u,.059*Math.cos(j));
        if(splash)f.y+=u*(1-u)*(.44+.51*Math.sin(j)**2);
        drops.setMatrixAt(i*n+j,M4(f.x,f.y,f.z,0,0,0,.019,splash?.027:.068,.019));
      }
    });
    drops.instanceMatrix.needsUpdate=ripple.instanceMatrix.needsUpdate=true;
  });
}
