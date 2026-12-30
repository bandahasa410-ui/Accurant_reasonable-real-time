// Node 24. Gunakan data sumber yang dipakai render, peta dan collision.
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
registerHooks({resolve(s,c,next){return s==="three"?{url:new URL("../arena3d/three.module.js",import.meta.url).href,shortCircuit:true}:next(s,c)}});
import {tinggi,tepi,dekRaja,lantai,jarakJalan} from "../arena3d/petualang/medan.js";
import {barat,timur,cermin,riam,bibir,penanda,jalanTepi} from "../arena3d/petualang/utara.js";
import {benda,kayu,resetKayu,vertikalPadat} from "../arena3d/petualang/padat.js";
import {panorama} from "../arena3d/petualang/data/panorama.js";
import {G,simpan,preset,pantau,efektif} from "../arena3d/petualang/grafis.js";
const T=await import("three");
const near=(a,b,d=.001)=>assert(Math.abs(a-b)<d,a+" ≠ "+b);
for(const l of [barat,timur,cermin,riam]){
  let len=0;
  for(let j=1;j<l.length;j++){
    const a=l[j-1],b=l[j];assert(b[2]<a[2]);
    len+=Math.hypot(a[0]-b[0],a[1]-b[1]);
    for(let k=0;k<=80;k++){
      const [x,z,y]=a.map((v,i)=>v+(b[i]-v)*k/80);
      const d=y-tinggi(x,z);
      assert(d>0&&d<1.4,[x,z,y,d].join());
    }
  }
  console.log(l[0].slice(0,2),len.toFixed(2)+" m, dasar di bawah muka air");
}
assert.deepEqual(cermin.at(-1),riam[0]);near(riam.at(-1)[2],-2.48);
assert(tinggi(158,-194)>45&&tinggi(158,-194)<52);
for(let j=1;j<jalanTepi.length;j++){
  const a=jalanTepi[j-1],b=jalanTepi[j];
  for(let i=0;i<=100;i++){
    const [x,z]=a.map((v,k)=>v+(b[k]-v)*i/100);
    near(jarakJalan(x,z),0);
    const p={x,z};tepi(p,.32,true);near(x,p.x);near(z,p.z);
    assert(z>bibir(x)+2);
  }
}
for(let x=-213;x<168;x+=.25){
  if(Math.abs(x-96)<4)continue;
  const p={x,z:bibir(x)-.09};tepi(p,.32,true);
  assert(p.z>=bibir(p.x)+.3,JSON.stringify(p));
  assert(Math.abs(p.x-x)<.8);
}
near(lantai(96,-166),2.04);near(lantai(96,-202),5.04);
for(const [u,v,s] of penanda)assert(panorama.find(a=>a[0]==="luar_5_1")[1].some(t=>t[0]===u&&t[1]===v&&t[2]===s));
for(let q=0;q<6;q++){
  simpan(preset(q),false);
  for(let z=-201;z<=-166;z+=.1){
    const p={x:96,y:lantai(96,z),z};
    assert(!benda(p,.32,"uji"));
  }
  for(const sign of [-1,1]){
    const x=96+sign*5.58;
    assert(benda({x,y:6,z:-167},.32,"uji"));
    assert(!benda({x:x+1,y:6,z:-167},.32,"uji"));
    for(const z of [-166.2,-199.4]){
      const y=dekRaja(-184-z),p={x:96+sign*3.63,y:y+6,z};
      assert(vertikalPadat(p,y,.32));near(p.y,y+2.29,.002);
      near(benda(p,.32,"alas"),y+2.29);
    }
  }
}
resetKayu();
const v=(...a)=>new T.Vector3(...a);
kayu({s:1,dx:0,dz:0,matrix:new T.Matrix4()},[[[v(0,0,0),v(0,8,0)],[.5,.24]],[[v(0,5,0),v(4,5,0)],[.25,.21]],[[v(0,7,0),v(4,7,0)],[.04,.01]]]);
const p=v(2,.1,0);assert(vertikalPadat(p,6,.32));near(p.y,5-1.68-.23,.002);
p.y=8;assert(vertikalPadat(p,2,.32));near(p.y,5.23,.002);
assert(!benda(v(2,6,0),.32,"uji"));
assert(benda(v(.22,2,0),.26,"uji",.26));
assert(benda(v(.22,2,0),.32));assert(p.x===2);
const a={...preset(4),dinamis:true,stabil:true};
simpan(a,false);
for(let i=0;i<10;i++){
 for(let j=0;j<81;j++)pantau(.05);
 assert.deepEqual(G,efektif(a,i+1));
}
for(let j=0;j<10000;j++)pantau(1/60);
assert.deepEqual(G,efektif(a,0));
console.log("Tepi, lereng, 4 tungku, 2 tiang, batang, cabang, batas preset dan pemulihan adaptif lulus.");
