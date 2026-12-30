import * as T from "three";
import {M4,rng,frameWithArch,texBlocks,texRoof} from "../lib.js";
import {tinggi} from "./medan.js";
import {G,jarakLOD} from "./grafis.js";
import {jembatan} from "./jembatan.js";
const {PI,sin,cos,hypot,atan2}=Math;

export function kota(group,ubin){
  const acak=rng(5964),blok=new T.BoxGeometry(),sil=new T.CylinderGeometry(1,1,1,12);
  const puncak=new T.ConeGeometry(1,1,8),bukaan=frameWithArch(1.06,1, .61,.36,.22);
  const bata=texBlocks({size:256,base:[182,174,162],rows:8,cols:5,vary:23});
  const batu=new T.MeshLambertMaterial({map:bata}),polos=new T.MeshLambertMaterial();
  const atap=new T.MeshLambertMaterial({map:texRoof()}),kaca=new T.MeshBasicMaterial();
  const daftar=new Map(),update=[];
  function tambah(geo,mat,warna,m,lod=4){
    const id=[geo.id,mat.id,lod].join("/");
    if(!daftar.has(id))daftar.set(id,{geo,mat,lod,data:[]});
    daftar.get(id).data.push([m,warna]);
  }
  const box=(c,x,y,z,w,h,d,a=0,l=4,mat=polos,roll=0)=>tambah(blok,mat,c,M4(x,y,z,0,a,roll,w,h,d),l);
  function selesai(x,z,nama){
    const batch=[];
    for(const {geo,mat,lod,data} of daftar.values()){
      const mesh=new T.InstancedMesh(geo,mat,data.length);
      mesh.name=nama+" "+lod;
      data.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
      mesh.receiveShadow=true;group.add(mesh);batch.push([mesh,lod]);
    }
    daftar.clear();
    let level=0;
    update.push(eye=>{
      const d=jarakLOD(hypot(eye.x-x,eye.z-z),G.arsitektur),r=G.bangunan;
      const b=[.32*r,.52*r,.8*r,1.26*r];
      while(level<4&&d>b[level]+3)level++;
      while(level&&d<b[level-1]-3)level--;
      for(const [mesh,lod] of batch){
        mesh.visible=level<=lod;
        mesh.castShadow=G.gedung&&level<2&&lod>=2;
      }
    });
  }
  // Tribun terbuka. Setiap bentang menghadap normal elips, panji utama menghadap A.
  const ax=-38,az=-223;
  tambah(new T.CylinderGeometry(1,1.04,1,56),batu,0xc2b59b,M4(ax,6,az,0,0,0,20,12,15));
  tambah(new T.CylinderGeometry(1,1,1,56),polos,0xb4966b,M4(ax,12.05,az,0,0,0,12,.13,8));
  for(let i=0;i<36;i++){
    const a=(i+2)*PI/18,u=sin(a),v=cos(a),angle=atan2(15*u,20*v);
    const x=ax+19.41*u,z=az+14.4*v,w=hypot(20*v,15*u)*PI/18;
    for(let j=0;j<9;j++){
      const rad=12.37+j*.8;
      box(j%2?0x838078:0x756d65,ax+rad*u,12+j*.41,az+(8.37+j*.7)*v,w*(.69+j*.041),.53,.98,angle,4);
    }
    for(let j=0;j<3;j++){
      const y=12+j*3.25;
      tambah(bukaan,batu,j%2?0xc2bec0:0xdad6cf,M4(x,y,z,0,angle,0,w*1.01,3.28,3.07));
      box(0xaaa59b,x,y+3.21,z,w*1.13,.24,1.42,angle);
      box(0x938f85,x+cos(angle)*w*.49+sin(angle)*.65,y+1.55,z-sin(angle)*w*.49+cos(angle)*.65,.36,3.13,.57,angle,3);
    }
    for(const j of [-1,1])box(0x8f897e,x+j*w*.24*cos(angle),22.2,z-j*w*.24*sin(angle),w*.29,.89,.74,angle,3);
    if(i%3===0){
      box(0x513d2b,x,23.24,z,.115,3.76,.115);
      box(0x8b2434,x+.74,24.34,z,1.54,.9,.08,0,4,polos,-.13);
      box(0x761f30,x+u,19.41,z+v,1.35,4.15,.11,angle);
      box(0xd5a257,x+u*1.09,20.03,z+v*1.09,.67,.67,.09,angle,2,polos,.785);
    }
  }
  selesai(ax,az,"Arena turnamen");
  jembatan(group,-9,-228,0,22,4,1,u=>14.27+.81*(1-(u/11)**2),6,true,ubin);
  function menara(x,z,y,r,h){
    tambah(sil,batu,0xaaa8a5,M4(x,(y-4)/2,z,0,0,0,r,y+4,r));
    tambah(sil,polos,0x8e8983,M4(x,y-.4,z,0,0,0,r*1.13,.92,r*1.13));
    tambah(puncak,atap,0xc4cee0,M4(x,y+h/2,z,0,0,0,r*1.22,h,r*1.22));
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      box(0xe3b773,x+sin(a)*r,y-2,z+cos(a)*r,.37,1.09,.15,a,2,kaca);
    }
  }
  for(const [a,b] of [[[0,-225],[2,-206]],[[2,-206],[53,-205]],[[2,-232],[5,-267]],[[5,-267],[52,-275]],[[52,-275],[107,-267]],[[107,-267],[114,-215]]]){
    const dx=b[0]-a[0],dz=b[1]-a[1],angle=atan2(-dz,dx),d=hypot(dx,dz),n=Math.ceil(d/5);
    for(let i=0;i<n;i++){
      const x=a[0]+(i+.5)*dx/n,z=a[1]+(i+.5)*dz/n,y=tinggi(x,z)+3.6;
      box(0xb5b4b3,x,(y-3)/2,z,d/n+.14,y+3,1.65,angle,4,batu);
      box(0x989893,x,y,z,d/n+.2,.46,2.17,angle,3);
      if(i%4===0)menara(x,z,y+4,2.1,5.4);
    }
  }
  selesai(41,-231,"Benteng bertingkat");
  function rumah(x,z,w,d,h,y,a){
    const c=[0xe1d7c4,0xb5b8ba,0xc9beb4,0xbec2c5][Math.floor(acak()*4)];
    box(0x8e8c88,x,y/2-1,z,w+.48,y+2,d+.55,a,4,batu);
    box(c,x,y+h*.5,z,w,h,d,a,4,batu);
    for(const s of [-1,1]){
      box(0xaab2bf,x+s*w*.245*cos(a),y+h+w*.208,z-s*w*.245*sin(a),w*.79,.46,d+.67,a,4,atap,-s*.76);
      for(const k of [-1,0,1]){
        const u=k*w*.28,v=s*(d/2+.08);
        box(k||s<0?0xedbc76:0xffda90,x+cos(a)*u+sin(a)*v,y+h*.64,z-sin(a)*u+cos(a)*v,.61,1.15,.15,a,2,kaca);
      }
    }
    box(0x655e55,x,y+h*.95,z,w+.18,.27,d+.21,a,3);
    box(0x73695e,x+.9,y+h+w*.32,z+1,.68,2.7,.75,a,1);
    for(const s of [-1,1])tambah(newGable,batu,c,M4(x+s*d*.5*sin(a),y+h,z+s*d*.5*cos(a),0,a,0,w,w*.48,1));
  }
  const triangle=new T.Shape();triangle.moveTo(-.5,0);triangle.lineTo(0,1);triangle.lineTo(.5,0);triangle.closePath();
  const newGable=new T.ExtrudeGeometry(triangle,{depth:.12,bevelEnabled:false});
  for(let blok=0;blok<3;blok++){
    for(let j=0;j<7;j++)for(let i=0;i<4;i++){
      const x=8+blok*35+i*8.65+acak()*1.5,z=-212-j*8.6+acak()*1.2;
      if((x<38&&z< -231&&z> -253)||(x>56&&z> -257&&x<89)||(x>54&&z> -225)||(x>103&&z> -229)||x<16&&j===2)continue;
      const y=Math.max(tinggi(x,z)+.56,13+j*1.2);
      rumah(x,z,4.7+acak()*1.68,5+acak(),3.4+acak()*3.9,y,(acak()-.5)*.42);
    }
    selesai(20+blok*35,-239,"Permukiman "+blok);
  }
  rumah(24,-242,19,11,8.4,17.2,0);
  menara(16,-237,29,2.5,8.5);menara(32,-237,29,2.5,8.5);
  for(let i=-3;i<=3;i++)box(0xdba566,24+i*1.8,21.8,-236.33,.81,4,.22,0,3,kaca);
  box(0xb0a99d,78,9,-221,20,10,11);
  const langkah=[[96,-205,5.04],[88,-209,7],[97,-215,10],[85,-217,12.4],[78,-220,14]];
  for(let i=1;i<langkah.length;i++){
    const [x,z,y]=langkah[i-1],[a,b,h]=langkah[i],n=Math.ceil((h-y)/.19);
    for(let j=1;j<=n;j++){
      const k=j/n,t=y+(h-y)*k;
      box(0xaaa395,x+(a-x)*k,t/2,z+(b-z)*k,4,t,hypot(a-x,b-z)/n+.12,atan2(a-x,b-z),4,batu);
    }
  }
  selesai(49,-225,"Balai dan pelataran");
  return eye=>{for(const f of update)f(eye);kaca.color.setScalar(G.obor?1:.23)};
}
