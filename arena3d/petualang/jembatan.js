import * as T from "three";
import {Batch, M4, V3, rng, texBlocks, texCobble, ubinMeter} from "../lib.js";

// Kurva yang sama dipakai telapak kaki, lantai, pagar dan ujung lengkung batu.
export function jembatan(group,x,z,arah,panjang,lebar,jumlah,profil,dasar,istana=false,ubin,asal=[x,z]){
  // Asal absolut untuk sel yang belum terpasang, termasuk Kincir dan Raja.
  const uv=(u,v)=>[(asal[0]+u*Math.cos(arah)+v*Math.sin(arah))/ubinMeter,
                   (asal[1]-u*Math.sin(arah)+v*Math.cos(arah)+.16)/ubinMeter];
  const root=new T.Group();root.name="Jembatan batu";
  root.position.set(x,0,z);root.rotation.y=arah;group.add(root);
  const r=rng(831),a=panjang/2,w=lebar/2,span=panjang/jumlah;
  const dek=new Batch(),badan=new Batch(),list=[];
  const stone=(x,y,z,l,h,d,roll=0)=>list.push([M4(x,y,z,0,0,roll,l,h,d),
    new T.Color(istana?0x838995:r()<.085?0x777950:0x938b79).multiplyScalar(.68+r()*.48)]);
  function lantai(u,v){
    dek.quad(V3(u,profil(u),w),V3(v,profil(v),w),V3(v,profil(v),-w),V3(u,profil(u),-w),
      uv(u,w),uv(v,w),uv(v,-w),uv(u,-w));
  }
  const n=Math.ceil(panjang/.79),step=panjang/n;
  for(let i=0;i<n;i++){
    const u=i*step-a,v=u+step,theta=Math.atan2(profil(v)-profil(u),step);
    lantai(u,v);
    for(const s of [-1,1]){
      const y=(profil(u)+profil(v))*.5;
      if(istana){
        stone(u+step*.5,y+.08,s*w,step*1.06,.21,.49,theta);
        stone(u+step*.5,y+.425,s*w,.225,.57,.226);
        for(const dy of [.22,.606]) stone(u+step*.5,y+dy,s*w,.34,.15,.36);
      }else stone(u+step*.5,y+.32,s*w,step*1.04,.68,.38,theta);
      stone(u+step*.5,y+.721,s*w,step*1.05,.14,.48,theta);
      if(i%5===0||i===n-1)stone(u+step*.5,y+.436,s*w,.52,.91,.53);
    }
  }
  for(let i=0;i<=jumlah;i++){
    // Kepala penyangga harus berada di bawah sisi terendah dek yang miring.
    const x=i*span-a,l=Math.min(span*.15,2.55);
    const h=Math.min(profil(Math.max(-a,x-l/2)),profil(Math.min(a,x+l/2)))-dasar;
    stone(x,dasar+h/2-.05,0,l,h-.09,lebar+.56);
    stone(x,dasar+.85,0,Math.min(span*.19,3.05),.41,lebar+.83);
  }
  for(let j=0;j<jumlah;j++){
    const mid=(j+.5)*span-a,ns=32;
    function titik(i){
      const angle=Math.PI*i/ns,u=mid-.456*span*Math.cos(angle);
      return [u,dasar+.32+(profil(mid)-dasar-1.04)*Math.sin(angle)];
    }
    for(let i=0;i<ns;i++){
      const [u,y]=titik(i),[v,b]=titik(i+1);
      for(const s of [-1,1]){
        const k=w*s,h=profil(u),g=profil(v);
        badan.quad(V3(u,y,k),V3(v,b,k),V3(v,g,k),V3(u,h,k),[u/3,y/3],[v/3,b/3],[v/3,g/3],[u/3,h/3]);
        stone((u+v)/2,(y+b)/2,k,Math.hypot(v-u,b-y)*1.05,.59,.53,Math.atan2(b-y,v-u));
      }
      badan.quad(V3(u,y,w),V3(v,b,w),V3(v,b,-w),V3(u,y,-w),[u/3,0],[v/3,0],[v/3,2],[u/3,2]);
    }
  }
  const batu=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),list.length);
  list.forEach(([m,c],i)=>{batu.setMatrixAt(i,m);batu.setColorAt(i,c)});
  const mesh=(g,map)=>new T.Mesh(g.build(),new T.MeshLambertMaterial({map,side:T.DoubleSide}));
  for(const o of [batu,mesh(badan,texBlocks({size:256,base:[119,113,100],moss:istana?0:.62})),mesh(dek,ubin??texCobble({bersih:true}))]){
    o.receiveShadow=o.castShadow=true;root.add(o);
  }
  root.children[2].material.userData.keepMap=true;
  return root;
}
