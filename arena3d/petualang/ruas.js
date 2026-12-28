// Jarak dalam meter. Nat dan kepadatan terpisah supaya ruas B bisa kehilangan
// semennya sebelum ada batu yang hilang. Titik acuan selalu di sumbu jalan.
import {jalurRaja,jalan} from "./medan.js";
const {abs,min,max}=Math;
const turun=(s,a,b)=>max(0,min(1,(b-s)/(b-a)));
const [sx,sz]=jalurRaja[3];
const jalurTimur=jalan.find(j=>j.at(-1)[0]===sx && j.at(-1)[1]===sz);
const cabang=[jalurRaja[4],jalurTimur.at(-2)].map(([x,z])=>{
  const [a,b]=jalurRaja[3],n=Math.hypot(x-a,z-b);
  return [(x-a)/n,(z-b)/n];
});
export function plaza(x,z){
  const a=abs(x)-10.8,b=abs(z-1)-7.3;
  return min(0,max(a,b))+Math.hypot(max(a,0),max(b,0))-1.7;
}

// tepi < 0 di dalam bahu. Hanya gabungkan bagian yang saling bertemu.
export function ruas(x,z){
  const u=abs(x),v=abs(z);
  let tepi=99,nat=0,rapat=0;
  function isi(d,n=1,k=1){
    if(d<tepi){tepi=d;nat=n;rapat=k}
  }
  if(z< -100){
    if(z>=-203 && z<=-109 && x>78 && x<104){
      const [a,b]=jalurRaja[3],dx=x-a,dz=z-b;
      if(z<=b){
        const t=max(0,min(1,(z+138)/16));
        isi(abs(x-96+5*t)/ (t>0&&t<1?1.048:1) - (1.86+1.74*turun(z,-166,-142)));
      }
      for(const [i,j] of cabang){
        const s=max(0,dx*i+dz*j);
        isi(Math.hypot(dx-s*i,dz-s*j)-1.86,1,turun(s,0,13));
      }
    }
  }else if(x>=-55 && x<=147 && z>=-61 && z<=112){
    if(u<15&&v<13)isi(plaza(x,z));
    if(u<5&&z>=-11){
      const w=3-1.16*(1-turun(z,48,61))+.725*(1-turun(z,82,91))*turun(z,101,106);
      isi(u-w,1,turun(z,106,112));
    }
    if(v<4 && x>=-54){
      const w=2+.6*(1-turun(x,68,77));
      isi(v-w,turun(-x,43,47),turun(-x,50,54));
      // Lengkung pendek antara jalan utama dan deretan rumah timur.
      const a=abs(x-48)-1.84,b=v-w;
      if(a>0&&b>0&&a<1.35&&b<1.35)isi(1.35-Math.hypot(a-1.35,b-1.35));
    }
    if(abs(x-48)<4&&z>=-60&&z<=67){
      const dx=x-48+max(0,z-48)*2/59;
      const d=abs(dx)-1.84;
      // Leher simpang menyatu, jangan timpa jalur utama dengan bibir samping.
      isi(d,turun(z,56,60),min(1-turun(z,-60,-54),turun(z,63,67)));
    }
    if(abs(x+48)<4&&z>=0&&z<=48){
      // Belokan dari selatan menutup sisi dalam, nat memudar ke arah barat.
      const bahu=abs(x+48)-1.84;
      isi(max(bahu,-z),max(turun(-x,43,47),1-turun(z,0,3)));
    }
    if(z>2 && z<3.84 && x>=-46.16 && x< -44.32)
      isi(1.84-Math.hypot(x+44.32,z-3.84),1);
    if(abs(z-48)<3 && x>0 && x<48){
      const s=min(x-3,46.16-x);
      if(s>0)isi(abs(z-48)-1.84,0,turun(s,0,5));
    }
    if(abs(z-48)<3 && x< -3 && x> -46.16)tepi=99;
  }
  if(tepi>=99||rapat<=0)return {tepi:99,nat:0,rapat:0};
  return {tepi,nat,rapat};
}
