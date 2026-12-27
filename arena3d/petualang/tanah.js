// Satu permukaan untuk seluruh peta 384 m. Semua sampel memakai koordinat dunia.
import * as T from "three";
import {rng} from "../lib.js";
import {danau,jurang,tinggi,jalan} from "./medan.js";

const {abs,min,max,floor,sqrt}=Math;
const halus=t=>(t=max(0,min(t,1)),t*t*(3-2*t));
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
  return min(max(u-12.5,abs(z-1)-9),max(u-3,v-48),max(v-2,u-48));
}
export function batasJalur(x,z,d){
  const a=abs(x),b=abs(z);
  // Jalan utara/selatan menyempit perlahan setelah persimpangan distrik.
  const ns=campur(3,1.75,halus((b-48)/13));
  const lebar=1.84+.19*variasi(x*.127,z*.127);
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
    halus((-z-164)/3)*halus((45-abs(x-96))/5));
  const aus=halus((.58-abs(tepi+.36))/.59);
  const kerikil=max(batu,aus*(.39+.47*besar)+.32*halus((sedang+.9*besar-.29)*3.4));
  const rumput=(1-lintasan)*(1-.55*halus((besar-sedang-.18)*2.1));
  const padat=lintasan*(.72-.28*sedang-.32*aus);
  return [rumput*(1-kerikil),padat*(1-kerikil),(1-rumput-padat)*(1-kerikil),kerikil];
}

function splatMap(n){
  const grid=jarak(n),data=new Uint8Array(n*n*4);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const h=j*n+i,w=bobotTanah((i+.5)*384/n-216,(j+.5)*384/n-216,sqrt(grid[h]));
    for(let k=0;k<4;k++)data[h*4+k]=Math.round(w[k]*255);
  }
  const tex=new T.DataTexture(data,n,n);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
  return tex;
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

function bahan(hemat){
  const mat=new T.MeshLambertMaterial({map:butir(),vertexColors:true});
  const splat=splatMap(hemat?512:768);
  mat.userData.splat=splat;
  mat.addEventListener("dispose",()=>splat.dispose());
  mat.onBeforeCompile=s=>{
    s.uniforms.splat={value:splat};
    s.fragmentShader="uniform sampler2D splat;\n"+s.fragmentShader.replace("#include <map_fragment>",`
      vec2 meter=vMapUv;
      vec4 lebar=texture2D(map,meter*.038);
      vec2 uv=meter+(lebar.rb-.5)*.94;
      vec4 w=texture2D(splat,(uv+216.)/384.);
      vec4 grain=texture2D(map,meter*.221)*.64+
                 texture2D(map,mat2(.256,.181,-.181,.256)*meter)*.36;
      vec4 k=w*(.98+1.64*(grain-.49)+.63*(lebar-.46));
      vec3 base=k.r*vec3(.147,.166,.066)+k.g*vec3(.299,.207,.123)
               +k.b*vec3(.195,.131,.075)+k.a*vec3(.192,.169,.132);
      // Oklusi lembut di sela pasangan batu, mengikuti tepi dan kepadatan batu.
      vec2 q=abs(uv);
      float bahu=min(min(q.x-3.,q.y-2.),max(q.x-12.5,abs(uv.y-1.)-9.));
      float sela=(1.-smoothstep(-.68,.22,bahu))*(1.-smoothstep(47.,52.7,max(q.x,q.y)));
      diffuseColor.rgb*=base*mix(1.,.28,sela);
    `);
  };
  return mat;
}

// Hitung normal dari posisi dunia agar pencahayaan menyambung di tepi sel.
export function elevasi(x,z){
  const dasar=halus((4.2-abs(z-96))/3.3)*halus((24-abs(x))/2);
  return tinggi(x,z)-.008-.96*dasar;
}
export function permukaan(group,hemat){
  const mat=bahan(hemat),n=hemat?48:72,N=new T.Vector3();
  for(let a=-4;a<=3;a+=2)for(let b=-4;b<=3;b+=2){
    const geo=new T.PlaneGeometry(96,96,n,n).rotateX(-Math.PI/2);
    const {position:p,uv,normal}=geo.attributes,col=[];
    const X=48*a+24,Z=48*b+24;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)+X,z=p.getZ(i)+Z;
      p.setY(i,elevasi(x,z));uv.setXY(i,x,z);
      N.set(elevasi(x-.6,z)-elevasi(x+.6,z),1.2,elevasi(x,z-.6)-elevasi(x,z+.6)).normalize();
      normal.setXYZ(i,N.x,N.y,N.z);
      const v=1+.37*variasi(x*.14,z*.14)+.28*variasi(x*.46,z*.46);
      const barat=halus((-x-53)/22)*halus((-z-63)/23);
      const selatan=halus((z-60)/39)*halus((91-abs(x))/26);
      const gelap=halus((-z-164)/3)*halus((45-abs(x-96))/5);
      col.push(v*(1-.29*barat+.24*selatan-.61*gelap),v*(1-.15*barat+.1*selatan-.53*gelap),v*(1-.14*barat-.4*gelap));
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(col,3));
    const m=new T.Mesh(geo,mat);m.name="Medan Arunika";m.receiveShadow=true;
    m.position.set(X,0,Z);group.add(m);
  }
}
