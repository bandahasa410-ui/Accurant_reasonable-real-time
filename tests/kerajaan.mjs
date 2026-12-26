// Node 24. Jalur, arah HUD, tinggi lantai dan batas pagar tanpa GPU.
import assert from "node:assert/strict";
import {awal,kerajaan,jalurRaja,lantai,tepi,jarakJalan} from "../arena3d/petualang/medan.js";
import {posisi,tataHuruf} from "../arena3d/petualang/kompas.js";
assert(kerajaan.z<awal.z && awal.x===kerajaan.x && awal.z>-166);
for(const [x,z] of jalurRaja)assert.equal(jarakJalan(x,z),0);
for(const [n,a,b] of [[70,u=>lantai(77+u,0),"Cermin"],[10,u=>lantai(0,91+u),"Kincir"],[36,u=>lantai(96,-166-u),"Kerajaan"]]){
  assert(a(n/2)>(a(0)+a(n))/2,b);
  for(let j=1;j<=20*n;j++)assert(Math.abs(a(j/20)-a((j-1)/20))<.03,b);
}
for(const s of [-1,1]){
  const p={x:96+s*3.45,z:-178};
  tepi(p,.32);assert(Math.abs(p.x-96)<=3.03);
}
for(let i=-180;i<=180;i++){
  const a=i*Math.PI/180;
  assert.equal(posisi(a,a),500);
  assert(posisi(a+.1,a)>500 && posisi(a-.1,a)<500);
  assert(Math.abs(posisi(a+2*Math.PI,a)-500)<1e-6);
}
console.log("Gerbang, 3 profil jembatan, pagar dan putaran kompas lulus.");
for(let i=0;i<360;i++){
  const a=i*Math.PI/180;
  for(let j=0;j<360;j+=3){
    const m=posisi(j*Math.PI/180,a),r=posisi(0,a);
    const icons=[m,Math.abs(m-r)<42?m+(m>830?-42:m<170?42:r<m?-42:42):r];
    const labels=tataHuruf(a,icons);
    let kiri=111;
    for(const h of labels){
      assert(h.x-h.r>=kiri-.0001 && h.x+h.r<=889.001);
      for(const p of icons)assert(Math.abs(h.x-p)>=h.r+20.999);
      kiri=h.x+h.r;
    }
  }
}
console.log("43.200 susunan kompas lulus.");
