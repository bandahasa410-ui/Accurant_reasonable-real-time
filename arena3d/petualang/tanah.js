import {bibir} from "./utara.js";
import {G,jarakLOD} from "./grafis.js";
// Satu permukaan untuk seluruh peta 384 m. Semua sampel memakai koordinat dunia.
import * as T from "three";
import {ruas,plaza} from "./ruas.js";
import {rng,susunan,ubinMeter,texCobble} from "../lib.js";
import {danau,jurang,tinggi,jalan,dekRaja,dekKincir,dekDanau} from "./medan.js";

const {abs,min,max,floor,sqrt}=Math;
export const halus=t=>(t=max(0,min(t,1)),t*t*(3-2*t));
const campur=(a,b,t)=>a+(b-a)*t;
const acak=rng(2931),nilai=Float32Array.from({length:65536},()=>acak()-.5);
function kisi(x,z){return nilai[(x&255)+((z&255)<<8)]}
export function variasi(x,z){
  const i=floor(x),j=floor(z),u=halus(x-i),v=halus(z-j);
  return campur(campur(kisi(i,j),kisi(i+1,j),u),campur(kisi(i,j+1),kisi(i+1,j+1),u),v);
}

// Jarak bertanda ke bahu jalan. Plaza dan keempat jalan berbagi batas dengan batu.
export function batasBata(x,z){
  const u=abs(x),v=abs(z);
  const alun=plaza(x,z);
  const jalan=min(max(u-3,v-48),max(v-2,u-48));
  return min(alun,jalan)-.5*max(0,1-abs(alun-jalan)/2)**2;
}
export function bahuBata(x,z){
  const tepi=batasBata(max(-45,min(45,x)),max(-45,min(45,z)));
  return tepi+.92*variasi(x*.37,z*.37)+.36*variasi(x*1.32,z*1.32);
}
export function batasJalur(x,z,d){
  const a=abs(x),b=abs(z);
  // Jalan utara/selatan menyempit perlahan setelah persimpangan distrik.
  const ns=campur(3,1.75,halus((b-48)/13));
  const lebar=z< -158&&abs(x-96)>5?1.34+.48*max(0,1-min(Math.hypot(x+23,z+179),Math.hypot(x-119,z+161))/5):1.84+.19*variasi(x*.127,z*.127);
  return min(d-lebar,batasBata(x,z),max(a-ns,b-65),
    max(abs(z-86)-1.13,abs(x+4.4)-4.4));
}

// Rasterisasi hanya pita dalam 6 m dari setiap ruas. Tidak ada loop ruas di GPU.
function jarak(n){
  const meter=384/n,grid=new Float32Array(n*n).fill(36);
  const pixel=x=>max(0,min(n-1,floor((x+216)/meter)));
  for(const garis of jalan)for(let i=1;i<garis.length;i++){
    const [x,z]=garis[i-1],[a,b]=garis[i],dx=a-x,dz=b-z,k=1/(dx*dx+dz*dz);
    const kanan=pixel(max(x,a)+6),bawah=pixel(max(z,b)+6);
    for(let j=pixel(min(z,b)-6);j<=bawah;j++)for(let l=pixel(min(x,a)-6);l<=kanan;l++){
      const u=(l+.5)*meter-216-x,v=(j+.5)*meter-216-z,t=max(0,min(1,(u*dx+v*dz)*k));
      const h=j*n+l;
      grid[h]=min(grid[h],(u-t*dx)**2+(v-t*dz)**2);
    }
  }
  return grid;
}

export function bobotTanah(x,z,d){
  const besar=variasi(x*.073,z*.073),sedang=variasi(x*.35,z*.35);
  const tepi=batasJalur(x,z,d)+.83*sedang+.55*besar+.32*variasi(x*.9,z*.9);
  // Lebar campuran 1,6 m. Tanah gembur terkumpul di bahu, kerikil di tepi air.
  const lintasan=1-halus((tepi+.76)/1.6);
  const pasir=halus((1.103-danau(x,z))/.077);
  const batu=max(pasir,halus((1.28-jurang(x,z))/.26),
    halus((-z-164)/3)*halus((bibir(x)+2-z)/3));
  const aus=halus((.58-abs(tepi+.36))/.59);
  const kerikil=max(batu,aus*(.39+.47*besar)+.32*halus((sedang+.9*besar-.29)*3.4));
  const rumput=(1-lintasan)*(1-.55*halus((besar-sedang-.18)*2.1));
  const padat=lintasan*(.72-.28*sedang-.32*aus);
  return [rumput*(1-kerikil),padat*(1-kerikil),(1-rumput-padat)*(1-kerikil),kerikil];
}

// Satu texel per batu, mengikuti 75 pengulangan atlas. Tidak bergantung LOD.
// Simpan keputusan utuh untuk tiap batu. Hanya batu bernat tanah perlu mesh.
export function bobotSemen(x,z){
  if(z< -10.88 && z>=-54 && abs(x)<5){
    const tepi=variasi(x*.8,z*.8)+.45*variasi(x*2,z*2);
    return halus((.46-bahuBata(x,z))/1.04)*(1-halus((-z-24+tepi*3)/12));
  }
  const {tepi,nat,rapat}=ruas(x,z);
  return tepi<=0 ? nat*rapat:0;
}
let pola;
export function polaRuas(){
  if(pola)return pola;
  const isi=new Uint8Array(900*1200),lepas=[];
  const r=rng(907);
  for(let j=-640;j<350;j++){
    const z=j*.32,baris=susunan[j&15];
    const barat=z< -100?14:-11,timur=z< -100?21:29;
    for(let t=barat;t<timur;t++)for(let i=0;i<12;i++){
      const [a,b]=baris[i],x=t*ubinMeter+(a+b)*.005;
      const {tepi,nat,rapat}=ruas(x,z);
      if(!rapat||tepi>.5)continue;
      const dek=(x>=76.4&&x<=147&&abs(z)<2.61)||(abs(x)<2.58&&z>=90&&z<=102)||
        (abs(x-96)<3.61&&z<=-165);
      const berkas=variasi(x*1.29,z*1.31);
      if(!dek && (tepi+.43*variasi(x*.67,z*.64)+.17*berkas>0 ||
         rapat<max(.025,min(.975,.5+.81*berkas+.44*(r()-.5)))))continue;
      const id=(j+672)*900+(t+42)*12+i;
      if(nat>=.5+.6*berkas+.39*(r()-.5))isi[id]=255;
      else {
        const aus=1-nat;
        if(aus>.66&&berkas>.29)continue;
        lepas.push([x,z,(b-a)*.01,.32,.22+.48*aus+.28*(1-rapat),false]);
      }
    }
  }
  return pola={isi,lepas};
}

function splatMap(n){
  const grid=jarak(n),data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)*384/n-216,z=(j+.5)*384/n-216,h=j*n+i;
    const jarakRuas=sqrt(grid[h]);

    const w=bobotTanah(x,z,jarakRuas),d=max(abs(x),abs(z));
    // Simpan oklusi di jumlah empat kanal. Bahu dan ujung mengikuti pasangan
    // batu yang sama, tanpa batas persegi atau pembacaan tekstur tambahan.
    let cahaya=1;
    if(d<54 && z< -10.88 && abs(x)<5){
      const rapat=halus((.55-bahuBata(x,z))/1.83)*(1-halus((d-46)/7));
      cahaya-=(.44-.32*variasi(x*.81,z*.73))*rapat;
    }
    for(let k=0;k<4;k++)data[h*4+k]=Math.round(w[k]*cahaya*255);
  }
  const tex=new T.DataTexture(data,n,n);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  const mask=new T.DataTexture(polaRuas().isi,900,1200,T.RedFormat);
  mask.magFilter=mask.minFilter=T.NearestFilter;mask.needsUpdate=true;
  return {splat:tex,mask};
}

// Empat tekstur intensitas dalam satu RGBA. Motif melintasi tepi tekstur.
function butir(){
  const r=rng(7752),n=512,A=new Uint8ClampedArray(n*n*4);
  const idx=(x,y)=>4*((x&511)+n*(y&511));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const f=idx(x,y),a=variasi(x/2,y/2),b=r()-.5;
    A[f]=115+65*a+47*b; A[f+1]=127+25*a+41*b;
    A[f+2]=124+67*a+74*b; A[f+3]=98+50*a+33*b;
  }
  for(let j=0;j<26000;j++){
    const x=r()*n,y=r()*n,dx=r()*4-1,dy=r()*5+1,v=75+r()*128;
    for(let k=0;k<5;k++)A[idx(floor(x+dx*k*.25),floor(y+dy*k*.25))]=v-k*4;
  }
  for(let j=0;j<5900;j++){
    const x=floor(n*r()),y=floor(n*r()),a=1+4*r()**2,b=a*(.48+r()*.5),c=104+89*r();
    for(let v=-5;v<=5;v++)for(let u=-5;u<=5;u++){
      if((u/a)**2+(v/b)**2>1)continue;
      const k=idx(x+u,y+v);
      A[k+3]=c-39*v/b-17*u/a;
      if(j%6===0)A[k+2]=A[k+3];
      if(a<2 && j%4===0)A[k+1]=A[k+3];
    }
  }
  const tex=new T.DataTexture(new Uint8Array(A.buffer),n,n);
  tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.needsUpdate=true;return tex;
}

function bahan(hemat,ubin=texCobble({bersih:true})){
  const mat=new T.MeshLambertMaterial({map:butir(),vertexColors:true});
  const {splat,mask}=splatMap(hemat?512:768);
  mat.userData.splat=splat;
  mat.addEventListener("dispose",()=>{splat.dispose();mask.dispose()});
  mat.onBeforeCompile=s=>{
    s.vertexShader="varying vec2 geologi;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n geologi=vec2(position.y,normal.y);");
    s.uniforms.splat={value:splat};
    s.uniforms.biasTanah={get value(){return (3-G.tanah)*.65}};s.uniforms.biasJalan={get value(){return (3-G.jalan)*.65}};
    s.uniforms.semen={value:mask};s.uniforms.ubin={value:ubin};
    s.fragmentShader="varying vec2 geologi;uniform float biasTanah,biasJalan;uniform sampler2D splat, semen, ubin;\n"+s.fragmentShader.replace("#include <map_fragment>",`
      vec2 meter=vMapUv;
      vec4 lebar=texture2D(map,meter*.038);
      vec2 uv=meter+(lebar.rb-.5)*.94;
      vec4 w=texture2D(splat,(uv+216.)/384.);
      vec4 grain=texture2D(map,meter*.221,biasTanah)*.64+
                 texture2D(map,mat2(.256,.181,-.181,.256)*meter)*.36;
      vec4 k=w*(.98+1.64*(grain-.49)+.63*(lebar-.46));
      vec3 base=k.r*vec3(.147,.166,.066)+k.g*vec3(.299,.207,.123)
               +k.b*vec3(.195,.131,.075)+k.a*vec3(.192,.169,.132);
      // Alfa LOD 0 menyatakan kolom utuh, juga saat kamera menjauh.
      vec2 posisi=(meter+vec2(0.,.16))/${ubinMeter};
      ivec2 sel=ivec2(floor(fract(posisi)*512.));
      int kolom=int(round(texelFetch(ubin,sel,0).a*255.))-1;
      ivec2 id=(ivec2(floor(posisi))+42)*ivec2(12,16)+ivec2(kolom,sel.y/32);
      float bobot=texelFetch(semen,clamp(id,ivec2(0),ivec2(899,1199)),0).r;
      vec3 batu=texture2D(ubin,posisi,biasJalan).rgb;
      if(meter.y< -10.88 && meter.y> -54. && abs(meter.x)<5.){
        bobot=(1.-smoothstep(24.,36.,-meter.y+(grain.g-.5)*2.))*
              (1.-smoothstep(2.5,3.46,abs(meter.x)+(lebar.r-.5)));
        batu=vec3(.108,.103,.093)*(.8+.4*grain.b);
      }else{
        // Netralisir warna rumput/lembah pada ubin, tanpa menyentuh cahaya dan bayangan.
        batu/=max(vColor.rgb,vec3(.05));
      }
      diffuseColor.rgb*=mix(base,batu,bobot);
      if(meter.y< -46.){
        float h=geologi.x,up=geologi.y;
        float rock=max(1.-smoothstep(.53,.88,up),smoothstep(12.,23.,h));
        float grainRock=grain.r*.49+lebar.g*.41+.32+.062*sin(h*.87+meter.x*.84+grain.b*9.+lebar.b*11.);
        vec3 mineral=mix(vec3(.18,.166,.144),vec3(.26,.296,.33),smoothstep(8.,30.,h));
        float snow=smoothstep(24.,38.,h+lebar.r*8.-grain.g*5.)*smoothstep(.06,.67,up+.21*grain.r);
        diffuseColor.rgb=mix(diffuseColor.rgb,mineral*grainRock,rock);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.65,.72,.78)*(.83+.3*grain.r),snow);
      }
    `);
  };
  return mat;
}

// Hitung normal dari posisi dunia agar pencahayaan menyambung di tepi sel.
export function elevasi(x,z){
  if(abs(x-96)<=6 && z===-166)return dekRaja(-18);
  if(abs(x)<=4 && abs(z-96)===5)return dekKincir(z-96);
  if(abs(z)<=4 && abs(x-112)===35)return dekDanau(x-112);
  const dasar=halus((4.2-abs(z-96))/3.3)*halus((24-abs(x))/2);
  return tinggi(x,z)-.008-.96*dasar;
}
export function permukaan(group,hemat,ubin,n=hemat?48:72){
  const mat=bahan(hemat,ubin),N=new T.Vector3(),potongan=[];
  // Indeks kasar memakai simpul tepi resolusi penuh, tanpa celah di antara LOD.
  const indeks=new Map();
  function ringkas(k){
    if(indeks.has(k))return indeks.get(k);
    const arr=[],id=(x,z)=>z*(n+1)+x;
    for(let j=0;j<n;j+=k)for(let i=0;i<n;i+=k){
      const a=id(i,j),b=id(i+k,j),c=id(i+k,j+k),d=id(i,j+k);
      if(i*j&&i+k<n&&j+k<n){arr.push(a,d,b,b,d,c);continue}
      const u=id(i+k/2,j+k/2);
      for(const [v,w,langkah] of [[a,d,i===0?n+1:d-a],[d,c,j+k===n?1:k],[c,b,i+k===n?-n-1:b-c],[b,a,j===0?-1:-k]]){
        for(let p=v;p!==w;p+=langkah)arr.push(u,p,p+langkah);
      }
    }
    const index=new T.Uint16BufferAttribute(arr,1);
    indeks.set(k,index);return index;
  }
  for(let a=-4;a<=3;a+=2)for(let b=-4;b<=3;b+=2){

    const geo=new T.PlaneGeometry(96,96,n,n).rotateX(-Math.PI/2);
    const {position:p,uv,normal}=geo.attributes,col=[];
    const X=48*a+24,Z=48*b+24;
    for(let i=0;i<p.count;i++){
      let x=p.getX(i)+X,z=p.getZ(i)+Z;
      // Geser satu baris simpul grid ke tepi dek, bahkan pada grid 4/3 m.
      const snap=(v,b)=>abs(v-Math.round(b*n/96)*96/n)<.001?b:v;
      if(abs(x-96)<=6)z=snap(z,-166);
      if(abs(x)<=4)z=snap(snap(z,91),101);
      if(abs(z)<=4)x=snap(snap(x,77),147);
      p.setX(i,x-X);p.setZ(i,z-Z);
      p.setY(i,elevasi(x,z));uv.setXY(i,x,z);
      N.set(elevasi(x-.6,z)-elevasi(x+.6,z),1.2,elevasi(x,z-.6)-elevasi(x,z+.6)).normalize();
      if((z===-166&&abs(x-96)<=6)||(abs(z-96)===5&&abs(x)<=4)||(abs(z)<=4&&abs(x-112)===35))N.set(0,1,0);
      normal.setXYZ(i,N.x,N.y,N.z);
      const v=1+.37*variasi(x*.14,z*.14)+.28*variasi(x*.46,z*.46);
      const barat=halus((-x-53)/22)*halus((-z-63)/23);
      const selatan=halus((z-60)/39)*halus((91-abs(x))/26);
      const dingin=halus((p.getY(i)-18)/12)*halus((-z-130)/34);
      const snow=halus((p.getY(i)-31+3*variasi(x*.5,z*.5))/10)*halus((N.y-.38)/.45)*dingin;
      const rock=max(dingin,halus((.9-N.y)/.42),halus((-z-155)/30)*.3);
      const padang=halus((-z-100)/14)*halus((x+28)/15);
      col.push(v*(1-.29*barat+.24*selatan+.09*padang+.19*rock+3.64*snow),
        v*(1-.15*barat+.1*selatan+.13*padang+.23*rock+3.54*snow),
        v*(1-.14*barat+1.48*rock+7.9*snow));
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(col,3));
    const m=new T.Mesh(geo,mat);m.name="Medan Arunika";m.receiveShadow=true;
    m.position.set(X,0,Z);group.add(m);
    if(n===96)potongan.push({geo,X,Z,asli:geo.index});
  }
  return eye=>{
    for(const {geo,X,Z,asli} of potongan){
      const d=Math.hypot(Math.max(0,abs(eye.x-X)-48),Math.max(0,abs(eye.z-Z)-48));
      const k=d>120+22*G.medan?4:d>34+18*G.medan?2:1;
      geo.setIndex(k===1?asli:ringkas(k));
    }
  };
}
