// Node 24. Kedua kualitas harus memakai koordinat dan isi jalan yang sama.
import {registerHooks} from "node:module";
import assert from "node:assert/strict";
registerHooks({resolve(s,c,next){return s==="three"?{url:new URL("../arena3d/three.module.js",import.meta.url).href,shortCircuit:true}:next(s,c)}});
const T=await import("three");
const {bobotTanah,bobotSemen,permukaan}=await import("../arena3d/petualang/tanah.js");
const {jarakJalan}=await import("../arena3d/petualang/medan.js");
const {polaBata,pasangBata}=await import("../arena3d/petualang/bata.js");

for(let x=-216;x<168;x+=2.7)for(let z=-216;z<168;z+=2.7){
  const w=bobotTanah(x,z,jarakJalan(x,z));
  assert(w.every(v=>v>=-1e-7&&v<=1));
  assert(Math.abs(w.reduce((a,b)=>a+b)-1)<1e-6);
}

const jalur=[0,0,0,0];
const titik=new Set();
polaBata((x,z,w,h,k,kecil)=>{
  assert(!titik.has(x+","+z));titik.add(x+","+z);
  if(kecil)return;
  const a=Math.abs(x),b=Math.abs(z),d=Math.max(a,b);
  // Hanya jalan utara plaza yang masih memakai transisi awal.
  // Ruas timur, barat, selatan dan simpang luar diuji per arah di ruas.mjs.
  if(z< -11&&a<5){
    assert(d<53.36);
    if(d>=46.4)jalur[d<48?0:d<49.6?1:d<51.2?2:3]++;
  }else assert((a>=42&&a<=54&&b<68)||(x>2&&x<47&&Math.abs(z-48)<2.4));
},()=>{});
const [a,b,c,d]=jalur;
assert(a>=39 && b>.72*a && b>c && c>d && d>0,JSON.stringify(jalur));
console.log("Kepadatan ujung utara",jalur);
for(const hemat of [true,false]){
  const g=new T.Group(),tepi=new Map();
  permukaan(g,hemat,new T.Texture());
  let sama=0;
  for(const m of g.children){
    assert.equal(m.material,g.children[0].material);
    const {position:p,color,normal,uv}=m.geometry.attributes;
    for(let i=0;i<p.count;i++){
      if(Math.max(Math.abs(p.getX(i)),Math.abs(p.getZ(i)))<47.99)continue;
      const x=p.getX(i)+m.position.x,z=p.getZ(i)+m.position.z;
      assert(Math.abs(uv.getX(i)-x)<.00002 && Math.abs(uv.getY(i)-z)<.00002);
      const id=x.toFixed(4)+","+z.toFixed(4);
      const data=[p.getY(i),...new T.Vector3().fromBufferAttribute(normal,i),...new T.Vector3().fromBufferAttribute(color,i)];
      if(tepi.has(id)){
        assert(tepi.get(id).every((v,k)=>Math.abs(data[k]-v)<1e-6),id);
        sama++;
      }else tepi.set(id,data);
    }
  }
  assert.equal(sama,24*((hemat?48:72)+1)-9);
  const jalan=new T.Group(),ubah=pasangBata(jalan,hemat);
  assert.equal(jalan.children.reduce((a,m)=>a+m.count,0),titik.size);
  assert(jalan.children.every(m=>m.isInstancedMesh&&m.instanceMatrix.array.every(Number.isFinite)));
  ubah(new T.Vector3(47,2,61));
  assert(jalan.children.some(m=>m.geometry.index.count>6));
  ubah(new T.Vector3(140,2,90));
  assert(jalan.children.every(m=>m.geometry.index.count===6));
  console.log(hemat?"hemat":"tajam",sama,"titik tepi identik,",titik.size,"batu dan kerikil");
}
const w=(x,z)=>bobotSemen(x,z,jarakJalan(x,z));
for(const p of [[96,-166],[96,-138],[91,-122],[0,0],[0,24],[0,40],[48,0],[0,31]])assert(w(...p)>.97);
for(const p of [[76,-106],[96,-99],[0,113],[48,-61]])assert.equal(w(...p),0);
for(const p of [[86,-116.67],[92.5,-115.1],[0,109]])assert(w(...p)>0&&w(...p)<1);

const {pancuran}=await import("../arena3d/petualang/pancuran.js");
for(const hemat of [true,false]){
  const group=new T.Group(),gerak=[],eye=new T.Vector3();
  pancuran(group,gerak,hemat,eye,{x:0,z:0});
  const air=group.children[0];
  assert.equal(air.position.length(),0);
  gerak[0](2);
  assert(air.children[1].visible);
  eye.x=hemat?19:37;
  gerak[0](3);
  assert(!air.children[1].visible);
}
