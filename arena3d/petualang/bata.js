// Satu hamparan batu dengan lebar acak dan baris bergelombang.
// Batu dan kerikil memakai satu atlas dan satu material di kedua LOD.
import * as T from "three";
import {M4,rng} from "../lib.js";
import {bahuBata,halus,variasi,bobotSemen,polaRuas} from "./tanah.js";
const {abs,max,min,floor}=Math;
const warna=[0x948d79,0x8e887d,0x9b9283,0x827e71,0x918775,0xa39b87,0x847d73];
const skala=(x,z)=>max(0,(max(abs(x),abs(z))-48)/5.35);

// Posisi yang sama untuk hemat dan tajam, termasuk lubang tempat rumput tumbuh.
export function polaBata(pasang,celah){
  for(const batu of polaRuas().lepas)pasang(...batu);
  // Pertahankan penempatan lama pada cabang abu-abu ke utara plaza.
  const r=rng(72842);
  for(let j=-168;j<=-33;j++){
    const baris=rng(985741+137*j),v=j*.32;
    let kiri=-54+baris()*.42;
    while(kiri<54){
      const lebar=.302+baris()*.239,u=kiri+lebar*.5;
      kiri+=lebar;
      if(abs(u)>14 && abs(v)>11)continue;
      const x=u+.055*(r()-.5);
      const z=v+.38*variasi(u*.61,v*.36)+.31*variasi(u*.22,v*.2)+.073*(r()-.5);
      const t=skala(x,z),tepi=bahuBata(x,z);
      if(tepi>1 || t>=1)continue;
      const bahu=halus((tepi+.92)/1.81);
      // Tanah mengisi beberapa cekungan berdekatan, terutama di sela batu.
      const cekung=halus((variasi(x*.81,z*.73)+.42*variasi(x*1.41,z*1.53)-.09)*2.8);
      const aus=max(t,bahu,.58*cekung);
      const ujung=halus(t+.36*t*(1-t)*variasi(x*1.7,z*1.7));
      if(r()<max(bahu,ujung)){
        if(tepi<.55 && r()<.24){if(z< -11 && abs(x)<5)celah(x,z)}
        else if(r()<.35){const w=.054+r()*.105,h=.05+r()*.074;if(z< -11 && abs(x)<5)pasang(x,z,w,h,.81,true)}
        continue;
      }
      const k=1.035-aus*(.11+.24*r());
      const h=(.289+.065*r())*k;
      if(z< -11 && abs(x)<5)pasang(x,z,lebar*k,h,aus,false);
    }
  }
}

function keping(dekat){
  const g=new T.BufferGeometry(),p=[],uv=[],idx=[],col=[];
  if(!dekat){
    // Impostor mendatar dengan siluet utuh dan pinggiran dari tekstur yang sama.
    const bidang=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    bidang.setAttribute("color",new T.Float32BufferAttribute(new Array(12).fill(.91),3));
    return bidang;
  }
  const sisi=[[-.5,-.32],[-.49,.27],[-.34,.49],[.29,.5],[.49,.31],[.5,-.27],[.35,-.49],[-.29,-.5]];
  for(const [x,z] of sisi){
    const k=.84;
    p.push(x*k,0,z*k);uv.push(.5+x*k,.5-z*k);col.push(1,1,1);
  }
  for(let i=1;i<7;i++)idx.push(0,i,i+1);
  for(let i=0;i<8;i++){
    const [x,z]=sisi[i],j=(i+1)%8;
    p.push(x,-.036,z);uv.push(.5+x,.5-z);col.push(.48,.39,.30);
    idx.push(i,i+8,j,j,i+8,j+8);
  }
  for(const [k,data,n] of [["position",p,3],["uv",uv,2],["color",col,3]])
    g.setAttribute(k,new T.Float32BufferAttribute(data,n));
  g.setIndex(idx);g.computeVertexNormals();
  return g;
}

function andesit(){
  // Seperempat sisi atlas per keping. Kontur dibentuk sebelum render,
  // lalu diuji secara biner. Tidak ada bidang transparan di ujung jalan.
  const r=rng(142),n=96,N=4*n,a=new Uint8ClampedArray(N*N*4);
  for(let k=0;k<16;k++){
    const p=1.82+r()*1.13,geser=r()*.32-.16;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=i+(k%4)*n,z=j+floor(k/4)*n;
      const u=(i-47.5)/44,v=(j-47.5)/44;
      const kasar=variasi(x*.081,z*.081),bintik=variasi(x*.34,z*.34);
      const d=(abs(u+v*geser)**p+abs(v)**p)**(1/p)+.19*kasar+.055*bintik;
      const debu=halus((d+.34*kasar+.14*bintik-.49)/.5);
      const c=215+68*kasar+63*bintik+61*(r()-.5);
      const id=4*(x+z*N);
      a[id]=c*(1-.13*debu);a[id+1]=c*(1-.24*debu);
      a[id+2]=c*(1-.34*debu);a[id+3]=d<1?255:0;
    }
  }
  const map=new T.DataTexture(new Uint8Array(a.buffer),N,N);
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
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace("#include <uv_vertex>",`
      #include <uv_vertex>
      vec2 asal=instanceMatrix[3].xz;
      vec2 petak=floor(fract(mat2(3.12,7.28,5.47,1.84)*asal)*4.);
      vMapUv=(petak+vMapUv)*.25;
    `);
  };
  const daftar=[],tanah=new T.Color(0x9d815f);
  polaBata((x,z,w,h,k,kecil)=>{
    const a=floor((x+6)/12),b=floor((z+6)/12),id=a+13*b;
    if(!petak.has(id))petak.set(id,[]);
    const acak=()=>r()-.5;
    const lama=z< -11 && abs(x)<5;
    const miring=lama ? .048+.102*k : .026+.045*k;
    const putar=(r()<.5?Math.PI:0)+acak()*(lama ? .54+k*.73 : .07+.34*k);
    const y=lama ? .013+.009*acak()-k*(.008+.016*r()) : .017-.011*k+.008*acak();
    if(!lama){w*=1.055;h*=1.04}
    const m=M4(x+.018*acak(),kecil ? .004+r()*.009:y,z+.014*acak(),
      miring*acak(),putar,miring*acak(),w,kecil ? .48:1,h);
    const c=new T.Color(warna[floor(r()*warna.length)]).multiplyScalar(.97+.16*acak()+.21*variasi(x*.59,z*.59));
    // Debu makin tebal di bahu dan di ujung yang terbenam.
    if(lama)c.lerp(tanah,(1-bobotSemen(x,z))*(.12+.58*k+.21*variasi(x*.8,z*.8)));
    else c.multiplyScalar(1.32).lerp(tanah,.15*k);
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
