// Batu utuh di atas tanah. Satu kisi berselang-seling juga meliputi alun-alun,
// sehingga tidak ada dua lapis batu yang tumpang tindih di persimpangan.
import * as T from "three";
import {M4,rng} from "../lib.js";
import {batasBata,variasi} from "./tanah.js";
const {abs,max,min,floor}=Math;
const jepit=x=>max(-45,min(45,x));
const warna=[0x948d79,0x8e887d,0x9b9283,0x827e71,0x918775,0xa39b87,0x847d73];
const skala=(x,z)=>max(0,(max(abs(x),abs(z))-48)/5.35);

// Posisi yang sama untuk hemat dan tajam, termasuk lubang tempat rumput tumbuh.
export function polaBata(pasang,celah){
  const r=rng(72842);
  for(let j=-167;j<=167;j++)for(let i=-125;i<=125;i++){
    const x=(i+(j&1)*.5)*.43,z=j*.32,t=skala(x,z);
    const d=batasBata(jepit(x),jepit(z));
    if(d>1 || t>=1)continue;
    const tepi=d+.54*variasi(.49*x,.49*z)+.22*(r()-.5);
    const aus=max(t,min(1,(tepi+.38)*1.5));
    if(tepi>0 && (tepi>.62 || r()>.12) || r()<t*t*(3-2*t)){
      if(tepi<.52 && r()<.25)celah(x,z);
      else if(r()<.32)pasang(x,z,.064+r()*.095,.055+r()*.065,.73,true);
      continue;
    }
    const k=1-.19*aus*r();
    pasang(x,z,(.405+.018*r())*k,(.295+.018*r())*k,aus,false);
  }
}

function keping(dekat){
  const g=new T.BufferGeometry(),p=[],uv=[],idx=[],col=[];
  if(!dekat){
    // Impostor mendatar dengan siluet utuh dan pinggiran dari tekstur yang sama.
    const bidang=new T.PlaneGeometry(.945,.945).rotateX(-Math.PI/2);
    bidang.setAttribute("color",new T.Float32BufferAttribute(new Array(12).fill(.91),3));
    return bidang;
  }
  const sisi=[[-.5,-.32],[-.49,.27],[-.34,.49],[.29,.5],[.49,.31],[.5,-.27],[.35,-.49],[-.29,-.5]];
  for(const [x,z] of sisi){
    const k=.87;
    p.push(x*k,0,z*k);uv.push(.5+x*k,.5+z*k);col.push(1,1,1);
  }
  for(let i=1;i<7;i++)idx.push(0,i,i+1);
  for(let i=0;i<8;i++){
    const [x,z]=sisi[i],j=(i+1)%8;
    p.push(x,-.059,z);uv.push(.5+x,.5+z);col.push(.19,.16,.14);
    idx.push(i,i+8,j,j,i+8,j+8);
  }
  for(const [k,data,n] of [["position",p,3],["uv",uv,2],["color",col,3]])
    g.setAttribute(k,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

function andesit(){
  const r=rng(142),a=new Uint8ClampedArray(128*128*4);
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const v=211+50*variasi(i*.063,j*.063)+43*variasi(i*.32,j*.32)+41*(r()-.5);
    const u=max(0,abs(i-63.5)-43),w=max(0,abs(j-63.5)-42);
    const jarak=Math.hypot(u,w);
    const k=1-.26*max(0,(max(abs(i-63.5),abs(j-63.5))-56)/8);
    a.set([v*k,v*k,v*k,jarak>21?0:255],4*(j*128+i));
  }
  const map=new T.DataTexture(new Uint8Array(a.buffer),128,128);
  map.generateMipmaps=true;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map;
}

// Celah hanya dipakai di sekitar desa. Saring menurut sel saat vegetasi dimuat.
let sela;
export function tumbuhDiSela(X,Z,herbs){
  if(abs(X)>48 || abs(Z)>48)return;
  if(!sela){
    const r=rng(392);
    sela=[];
    polaBata(()=>{},(x,z)=>sela.push([x,z,.16+.16*r()]));
  }
  for(const [x,z,s] of sela)if(x>=X-24 && x<X+24 && z>=Z-24 && z<Z+24)
    herbs.push([x-X,0,z-Z,s,0]);
}

export function pasangBata(group,hemat){
  const r=rng(9351),petak=new Map(),dekat=keping(true),jauh=keping(false);
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:andesit(),alphaTest:.48});
  const daftar=[];
  polaBata((x,z,w,h,k,kecil)=>{
    const a=floor((x+6)/12),b=floor((z+6)/12),id=a+13*b;
    if(!petak.has(id))petak.set(id,[]);
    const acak=()=>r()-.5;
    const miring=.023+.139*k,putar=(r()<.5?Math.PI:0)+acak()*(.07+k*.52);
    const y=.018+.009*acak()-k*r()*.027;
    const m=M4(x+.018*acak(),kecil ? .004+r()*.009:y,z+.014*acak(),
      miring*acak(),putar,miring*acak(),w,kecil ? .48:1,h);
    const c=new T.Color(warna[floor(r()*warna.length)]).multiplyScalar(.97+.16*acak()+.21*variasi(x*.59,z*.59));
    petak.get(id).push([m,c]);
  },()=>{});
  for(const isi of petak.values()){
    const mesh=new T.InstancedMesh(dekat,mat,isi.length);
    isi.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
    mesh.computeBoundingSphere();mesh.name="Jalan batu Arunika";
    mesh.receiveShadow=true;group.add(mesh);daftar.push(mesh);
  }
  // Ganti hanya sisi miring yang sudah subpiksel. Posisi dan warna tidak berubah.
  return eye=>{
    for(const mesh of daftar){
      const d=eye.distanceTo(mesh.boundingSphere.center)-mesh.boundingSphere.radius;
      mesh.geometry=d<(hemat?7:16)?dekat:jauh;
    }
  };
}
