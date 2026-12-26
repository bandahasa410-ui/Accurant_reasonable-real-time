// Desa Arunika. Semua ukuran dalam meter, posisi relatif ke tengah sel.
// Objek diam disatukan per bahan. Rumput, daun dan batu memakai instancing.
import { tinggi } from "./medan.js";
import { vegetasi,permukaanAir,eye,hemat } from "./bentang.js";
import {balai} from "./balai.js";
import {unggun} from "./unggun.js";
import * as T from "three";
import * as L from "../lib.js";

const PI = Math.PI, V = L.V3, M = L.M4;
const balok = new T.BoxGeometry(), bulat = new T.DodecahedronGeometry(1);
const lancip = new T.ConeGeometry(1, 1, 7);
const batang = new T.CylinderGeometry(0.73, 1, 1, 7);
// Goresan hujan dan noda kapur. Gunakan seed terpisah dari tata letak.
function lapuk(warna,lumut){
  const r=L.rng(5104);
  return {map:L.canvasTex(256,256,g=>{
    g.fillStyle=warna;g.fillRect(0,0,256,256);
    for(let j=0;j<145;j++){
      const x=r()*256,y=r()*256;
      g.fillStyle=j%3?"#4a372514":lumut?"#4b572535":"#fff4d824";
      g.fillRect(x,y,r()*5,r()*37);
    }
    for(let i=0;i<5200;i++){
      g.fillStyle=i%3?"#322a1d20":"#fff6c729";g.fillRect(256*r(),256*r(),1+r()*3,1+r()*2);
    }
  })};
}
const bahan = {
  batu: () => ({ map: L.texBlocks({ size: 512, rows: 8, cols: 4, base: [139,131,114], moss:.59, stains:.55, cracks:12 }) }),
  kayu: () => ({ map: L.texPlanks({ base: [120,83,52] }) }),
  peti: () => ({ map: L.texPlanks({ base: [147,108,68], frame: true }) }),
  jalan: () => ({ map: L.texCobble({ size: 512, rows: 16, base: [142,135,118] }) }),
  genteng: () => ({ map: L.texRoof({ base: [112,60,48] }) }),
  sabak: () => ({ map: L.texRoof({ base: [61,68,69] }) }),
  tanah: () => ({ map: L.canvasTex(256,256,(g,w,h) => {
    g.fillStyle = "#737847"; g.fillRect(0,0,w,h);
    for (let i=0;i<85;i++) L.blob(g,L.rnd()*w,L.rnd()*h, 8+42*L.rnd(),i%2?"rgba(173,150,75,A)":"rgba(58,74,43,A)",.48);
    L.noise(g,w,h,8000,.18,false); L.noise(g,w,h,5000,.15);
  }) }),
  plester: ()=>lapuk("#c4b79b",false), rangka: ()=>({map:L.texPlanks({base:[87,65,48],n:3})}), besi: 0x312c28, lumut: 0x485d50,
  emas: 0xd4a453, kain: 0x814338, air: 0x608583, putih: 0xf4dfb8,
  debu: ()=>lapuk("#9b8265",false), kerak: ()=>lapuk("#696c41",true), biru: 0x384555, kertas: 0xe0c495, arang: 0x242322,
  kaca: () => ({ color: 0xffce74, emissive: 0xee9339, emissiveIntensity: .73 }),
};
// Peta tekstur dipakai ulang saat bolak-balik melalui pintu.
const cache = new Map();
function tulisan(teks) {
  return L.canvasTex(512,108,(g,w,h)=>{
    g.fillStyle="#362a22";g.fillRect(0,0,w,h);
    g.lineWidth=4;g.strokeStyle="#ad8d54";g.strokeRect(6,6,w-12,h-12);
    g.fillStyle="#ecd59e";g.font="bold 48px Georgia,serif";
    g.textAlign="center";g.textBaseline="middle";g.fillText(teks,w/2,h/2+2,w-39);
    for(const x of [21,w-21]){g.beginPath();g.arc(x,h/2,5,0,PI*2);g.fill();}
  });
}
function bangun(w) {
  const group = new T.Group(), boxes = [], circles = [], B = new L.Builder();
  const acak = L.rng(729 + w.sel[0]*71 + w.sel[1]*37), daftar = new Map(), gerak = [];
  const tabung = new Map();
  const tiles=[],weather=L.rng(471+w.sel[0]*151+w.sel[1]);
  function genteng(x,y,angle,span,dep,warna){
    const base=asal.clone().multiply(M(x,y,0,0,0,angle));
    const rows=Math.ceil(span/.48),cols=Math.ceil(dep/.46);
    const step=span/rows,width=dep/cols;
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const z=(j+.5)*width-dep*.5,dx=(i+.5)*step-span*.5;
      const moss=Math.sin(z*1.84+x)+Math.cos(dx*1.55)+weather()*.88>2.31;
      const tint=new T.Color(moss?0x66673e:warna==="genteng"?0x804d3b:0x515456);
      tint.multiplyScalar(.67+weather()*.56);
      tiles.push([base.clone().multiply(M(dx,.154,z,0,0,Math.sign(angle)*.092,step*1.062,1,width*.98)),tint]);
    }
  }
  let asal = new T.Matrix4();
  function lokal(x,y,z,ry,fn) {
    const lama = asal;
    asal = lama.clone().multiply(M(x,y,z,0,ry));
    fn(); asal = lama;
  }
  function bahanAktif(k,buat) {
    if (buat&&!B.m.has(k)) B.mat(k,buat());
    if (!B.m.has(k)) {
      const b = bahan[k];
      if (!cache.has(k)) cache.set(k,typeof b === "function" ? b() : {color:b});
      const opt = cache.get(k);
      const mat = k==="air"?permukaanAir():L.lam({ ...opt, side:T.DoubleSide }); mat.userData.keepMap=true;
      B.mat(k, mat, !["jalan","tanah","debu","air","kaca"].includes(k));
    }
    return B.b(k);
  }
  function bentuk(k,g,m,skala=2.7) { bahanAktif(k).geo(g, asal.clone().multiply(m),skala,k==="peti"); }
  function box(k,x,y,z,a,b,c,rz=0,rx=0,ry=0) {
    bentuk(k,balok,M(x,y,z,rx,ry,rz,a,b,c), k==="jalan"?5.3:k==="tanah"?7:2.6);
  }
  function sil(k,x,y,z,r,h,rt=r,n=12) {
    const id = n + "/" + rt/r;
    if (!tabung.has(id)) tabung.set(id, new T.CylinderGeometry(rt/r,1,1,n));
    bentuk(k,tabung.get(id),M(x,y,z,0,0,0,r,h,r));
  }
  function seri(geo, warna, x,y,z, a,b,c,rz=0,ry=0) {
    if (!daftar.has(geo)) daftar.set(geo,[]);
    daftar.get(geo).push([asal.clone().multiply(M(x,y,z,0,ry,rz,a,b,c)),warna]);
  }
  function batas(x,z,l,d,h=4,cam=true) {
    const v = V(x,0,z).applyMatrix4(asal);
    if (Math.abs(asal.elements[2])>.8) [l,d]=[d,l];
    boxes.push({x0:v.x-l/2,x1:v.x+l/2,z0:v.z-d/2,z1:v.z+d/2,h,cam});
  }
  function selesai() {
    B.finish(group);
    if(tiles.length){
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.Float32BufferAttribute([
        -.5,0,-.5,-.5,.024,0,-.5,0,.5,.5,0,-.5,.5,.024,0,.5,0,.5],3));
      geo.setIndex([0,1,3,1,4,3,1,2,4,2,5,4]);geo.computeVertexNormals();
      const mesh=new T.InstancedMesh(geo,L.lam({side:T.DoubleSide}),tiles.length);
      tiles.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
      mesh.receiveShadow=true;mesh.userData.dekat=true;mesh.name="Genteng";group.add(mesh);
    }
    for (const [g, list] of daftar) {
      const mesh = new T.InstancedMesh(g.clone(),L.lam({}),list.length);
      list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
      mesh.castShadow=g!==lancip; mesh.receiveShadow=true; group.add(mesh);
    }
    return {group,boxes,circles,update(t){ for(const f of gerak) f(t); }};
  }

  const tanda=group.userData.landmarks=[];
  const pepohonan=[];
  function pohon(x,z,s=1,pinus=false) {
    pepohonan.push([x,z,s,pinus?"pinus":"beech"]);
  }
  function rumput(n,lewati) {
    for(let i=0;i<n;i++){
      const x=acak()*47-23.5,z=acak()*47-23.5;
      if(lewati(x,z)) continue;
      const s=.12+acak()*.32;
      for(let j=-1;j<=1;j++) seri(lancip,[0x90954a,0x697630,0xb4a65d][i%3],x+j*.07,s*.36,z,.046,s,.05,j*.48,i);
      if(i%14===0) seri(bulat,i%4?0xecc74b:0xffedcb,x,s*.8,z,.08,.05,.08);
    }
  }
  function nama(teks,x,y,z,lebar) {
    const k="papan_"+teks;
    if(!cache.has(k)) cache.set(k,tulisan(teks));
    const m = L.lam({map:cache.get(k),emissive:0x251a08});
    m.userData.keepMap=true;
    const o=new T.Mesh(new T.PlaneGeometry(lebar,lebar*.211),m);
    o.applyMatrix4(asal.clone().multiply(M(x,y,z)));
    group.add(o);
    box("rangka",x,y,z-.067,lebar+.13,lebar*.211+.1,.12);
  }
  function lampu(x,y,z) {
    box("kaca",x,y,z,.22,.37,.22);
    for(const s of [-1,1]) box("besi",x,y+s*.2,z,.3,.06,.3);
    sil("besi",x,y+.3,z,.22,.16,.04,4);
    for(const a of [-.1,.1]) box("besi",x+a,y,z+.115,.022,.4,.022);
  }
  function tong(x,z) {
    sil("kayu",x,.54,z,.42,1.08);
    for(const y of [.12,.84,1.04]) sil("besi",x,y,z,.44,.057);
  }
  function jendela(x,y,z,besar=1) {
    box("rangka",x,y,z,1.28*besar,1.57*besar,.15);
    box("kaca",x,y,z+.082,.94*besar,1.3*besar,.04);
    for(const sign of [-1,1]){
      box("kayu",x+sign*.574*besar,y,z+.11,.11,1.54*besar,.16);
      box("rangka",x+sign*.29*besar,y+.17*besar,z+.119,.022,1.01*besar,.057);
    }
    box("kayu",x,y-.81*besar,z+.07,1.47*besar,.12,.32);
    box("rangka",x,y,z+.125,.068,1.46*besar,.07);
    for(const s of [-1,1]) box("rangka",x,y+s*.23*besar,z+.13,1.05*besar,.065,.06);
  }
  function pintu(x,z) {
    box("rangka",x,1.29,z,2.18,2.58,.28);
    box("kayu",x,1.17,z+.15,1.79,2.34,.1);
    for (const y of [.34,1.97]) box("besi",x, y,z+.22,1.78,.1,.08);
    box("emas",x+.55,1.05,z+.25,.14,.14,.14);
    lampu(x-1.42,2.01,z+.26);
  }
  function atap(wid,dep,h,naik,warna) {
    const r=wid/2, sudut=Math.atan2(naik,r);
    for(const s of [-1,1]) {
      genteng(s*r/2,h+naik/2,-s*sudut,Math.hypot(r,naik)+1.15,dep+1.1,warna);
      box(warna,s*r/2,h+naik/2,0,Math.hypot(r,naik)+1.15,.23,dep+1.1,-s*sudut);
      box("rangka",0,h+.02,s*dep/2,wid+.65,.23,.32);
      const v=(x,y)=>V(x,y,s*dep/2).applyMatrix4(asal);
      bahanAktif("plester").tri(v(-r,h),v(r,h),v(0,h+naik),[0,0],[1,0],[.5,1]);
      for (const a of [-1,1]) box("rangka",a*r/2,h+naik/2,s*(dep/2+.45),Math.hypot(r,naik)+1.26,.28,.29,-a*sudut);
      for(const a of [-1,0,1]) {
        const t=naik*(1-Math.abs(a)*.53);
        box("rangka",a*r*.53,h+t/2,s*(dep/2+.04),.21,t,.18);
      }
    }
    box("rangka",0,h+naik+.09,0,.33,.25,dep+1.3);
  }
  function rumah(x,z,lebar,dalam,arah,jenis,warna="genteng",h=5.7) {
    tanda.push([x,z,lebar,dalam,arah,h,warna]);
    lokal(x,0,z,arah,()=>{
      const r=lebar/2, f=dalam/2;
      batas(0,0,lebar,dalam,h+2);
      if(jenis==="guild"){
        // Batas kaki serambi dan muatan di titik semula.
        for(const s of [-1,1]) batas(s*2.1,f+1.75,.24,.24,2.8,false);
        batas(-r+1.43,f+.61,1.82,.88,1.03,false);
        balai({box,sil,lokal,nama,lampu,tong,bahanAktif,asal:()=>asal,group,gerak,eye,hemat});
        const asap=L.mist(group,[[x+3.47,10,z-2.3],[x+4.1,10.9,z-2.3]],{opacity:.29,size:2.64});
        gerak.push(t=>asap.update(t));
        // Pertahankan urutan variasi genteng rumah lainnya.
        const n=Math.ceil((Math.hypot(r,lebar*.41)+1.15)/.48)*Math.ceil((dalam+1.1)/.46);
        for(let i=0;i<4*n+75;i++)weather();
        return;
      }
      box("batu",0,1.46,0,lebar,2.92,dalam);
      box(jenis==="lumbung"?"kayu":"plester",0,(h+2.9)/2,0,lebar+.16,h-2.9,dalam+.16);
      for(const y of [.26,2.91,h-.1]) box("rangka",0,y,0,lebar+.35,.24,dalam+.35);
      for(const s of [-1,1]) {
        for(const n of [-1,1]) box("rangka",s*r,h/2,n*f,.28,h,.28);
        for(const a of [-.5,.5]) {
          box("rangka",s*r,h/2,a*f,.24,h,.22);
          box("rangka",a*r,h/2,s*f,.22,h,.26);
        }
        if(h>5) {
          jendela(s*r*.69,4.25,f+.16,.85);
          box("rangka",s*r*.25,4.25,f+.17,2.86,.16,.14,s*.94);
        }
        jendela(s*r*.67,1.63,f,.81);
        lokal(s*(r+.09),0,0,s*PI/2,()=>{jendela(0,1.65,0);if(h>5) jendela(0,4.24,0);});
      }
      atap(lebar,dalam,h,lebar*.41,warna);
      box("batu",r*.63,h+.68,-f*.46,.92,4.6,.89);
      box("rangka",r*.63,h+3,-f*.46,1.15,.28,1.14);
      box("arang",r*.63,h+3.15,-f*.46,.69,.034,.66);
      for(let i=0;i<15;i++){
        const len=.18+weather()*.55;
        box("kerak",(weather()-.5)*lebar,.12+weather()*.13,(i%2?1:-1)*(f+.013),
          len,.075+weather()*.15,.045,weather()*.27);
      }
      if (w.bangun==="desa" || w.id==="nelayan") {
        const p=V(r*.63,h+3.64,-f*.46).applyMatrix4(asal);
        const asap=L.mist(group,[[p.x,p.y,p.z],[p.x+.6,p.y+.91,p.z]],{opacity:.29,size:2.64});
        gerak.push(t=>asap.update(t));
      }
      pintu(0,f);
      if(jenis) {
        box(warna,0,3.12,f+.89,4.9,.17,2.26,0,.28);
        for(const s of [-1,1]) {
          box("rangka",s*2.1,1.39,f+1.75,.21,2.78,.21);
          batas(s*2.1,f+1.75,.24,.24,2.8,false);
          box("rangka",s*1.82,2.51,f+1.75,.12,.87,.14,-s*.76);
        }
        if (jenis!=="lumbung") {
          nama(({hotel:"LENTERA",toko:"TOKO BEKAL"})[jenis],0,2.74,f+2.08,3.4);
          const k=jenis==="hotel"?"biru":"kain";
          box(k,0,4.68,f+.35,1.55,2.34,.12);
          for(const s of [-1,1]) box("emas",s*.66,4.7,f+.43,.045,2.2,.04);
          box("emas",0,4.75,f+.44,.85,.85,.07,PI/4);
          box(k,0,4.75,f+.49,.57,.57,.06,PI/4);
          box("putih",0,4.75,f+.53,.13,1.34,.05,PI/2);
        }
      }
      tong(-r+.95,f+.68); box("peti",-r+1.93,.42,f+.62,.84,.84,.84);
      batas(-r+1.43,f+.61,1.82,.88,1.03,false);
    });
  }
  function pagar(x,z,l,arah,tinggi=1.1) {
    lokal(x,0,z,arah,()=>{
      const n=Math.ceil(l/2.6);
      for(let i=0;i<=n;i++) box("rangka",i*l/n-l/2,tinggi/2,0,.18,tinggi,.18);
      for(const y of [.33,.78]) box("kayu",0,y*tinggi,0,l,.16,.12);
      batas(0,0,l,.19,tinggi,false);
    });
  }
  function pos(x,z) {
    tanda.push([x,z,3,3,0,6.9,"pos"]);
    box("batu",x,2.25,z,2.9,4.5,2.9);
    batas(x,z,3,3,7);
    box("rangka",x,4.45,z,3.45,.23,3.45);
    for(const a of [-1,1]) {
      for(const b of [-1,1]) box("rangka",x+a*1.45,5.72,z+b*1.45,.2,2.5,.2);
      box("kayu",x,4.94,z+a*1.48,3.12,.86,.15);
      box("kayu",x+a*1.48,4.94,z,.15,.86,3.12);
      box("arang",x,3,z+a*1.46,.19,.8,.08);
    }
    lokal(x,0,z,PI/4,()=>sil("sabak",0,8,0,2.95,2.35,.09,4));
    sil("emas",x,9.24,z,.14,.38,0);
  }
  function gerbang(z) {
    for(const s of [-1,1]){
      pos(s*4.35,z);
      box("batu",s*2.69,1.65,z,1.02,3.3,1.23);
      batas(s*2.69,z,1.02,1.23,4.5);
      for(const sisi of [-1,1]) lampu(s*2.69,2.67,z+sisi*.81);
      lokal(s*2.27,0,z+(z<0?1:-1),s*.15,()=>{
        box("kayu",0,1.7,0,.2,3.4,2.2);
        for(const y of [.5,2.9]) box("besi",0,y,0,.27,.16,2.2);
        batas(0,0,.5,2.2,3.4);
      });
      for(let i=0;i<43;i++){
        const x=s*(6+i*.396),h=2.85+acak()*.42;
        seri(batang,i%3?0x71513a:0x644630,x,h/2,z,.27,h,.27);
        seri(lancip,0x886644,x,h+.24,z,.21,.49,.21);
      }
      box("rangka",s*14.3,2.26,z,17.3,.19,.54);
      batas(s*14.3,z,17.3,.58,3.6);
    }
    lokal(0,0,z,z>0 ? PI : 0,()=>{
      box("rangka",0,4.54,0,4.9,.14,.18);
      nama(z>0 ? "LEMBAH KINCIR" : "PADANG GOBLIN",0,4.19,.13,3.68);
    });
    for(let i=0;i<15;i++) {
      const a=PI*(i+.5)/15;
      box(i===7?"plester":"batu",2.67*Math.cos(a),3.19+2.67*Math.sin(a),z,i===7?1.37:1.04,.57,1.36,a);
    }
  }
  function papan(x,z) {
    box("rangka",x,1.72,z,2.5,1.49,.19);
    box("kayu",x,1.72,z+.1,2.25,1.24,.04);
    for(let i=0;i<5;i++) {
      const a=x-.83+i*.41, b=i%2?1.96:1.55;
      box("kertas",a,b,z+.14,.36,.59,.023,.16-i*.08);
      for(let j=0;j<4;j++) box("rangka",a,b+.12-j*.075,z+.16,.22,.014,.02);
      box("kain",a,b+.25,z+.17,.06,.06,.03);
    }
    for(const s of [-1,1]) box("rangka",x+s,1.22,z,.17,2.44,.19);
    box("sabak",x,2.53,z,2.82,.15,.74,0,.22);
    batas(x,z,2.5,.24,2.6);
  }
  function lapak(x,z) {
    lokal(x,0,z,PI/2,()=>{
      box("kayu",0,.46,0,3.83,.92,1.53);
      batas(0,0,3.85,1.55,1,false);
      for(const s of [-1,1]) box("rangka",s*1.83,1.37,0,.16,2.74,.16);
      for(let j=-4;j<=4;j++){
        const k=j%2?"kain":"putih";
        box(k,j*.49,2.66,0,.49,.1,2.76,0,.21);
        box(k,j*.49,2.24,1.31,.49,.37,.09);
      }
      for(let i=0;i<56;i++) seri(bulat,[0xa73c25,0xd59632,0x779239][Math.floor(i/20)],-1.49+i%14*.223,1+(i%3)*.035,-.4+Math.floor(i/14)*.24,.124,.14,.125);
    });
  }
  function desa() {
    box("tanah",0,-.13,0,48,.26,48);
    box("jalan",0,-.083,0,6,.19,48);
    box("jalan",0,-.072,1,25,.19,18);
    for(const s of [-1,1]) {
      for(const t of [-1,1]){
        box("batu",s*22.7,1.4,t*12.7,.55,2.8,19.6);
        batas(s*22.7,t*12.7,.55,19.6);
        lampu(s*22.7,2.4,t*2.75);
      }
      box("rangka",s*22.7,3,0,.85,.44,7.1);
      gerbang(22*s);
      rumah(s*10.1,16,7.4,6,PI,null,s>0?"genteng":"sabak",4.75);
      rumah(s*18,-14,6.5,6,-s*PI/2,null,"sabak",4.6);
      for(const z of [-16,14]) {
        box("rangka",s*3,1.77,z,.18,3.54,.18);
        box("rangka",s*2.67,3.48,z,.93,.12,.12);
        lampu(s*2.36,3.02,z);
        circles.push({x:s*3,z,r:.14,h:3.55});
      }
    }
    rumah(-8,-12,10,9,0,"guild","genteng",6.6);
    rumah(9,-10,8,8,0,"toko","sabak");
    rumah(13,6,9,8,-PI/2,"hotel");
    rumah(-17.5,6,5.8,7,PI/2,null,"genteng");
    rumah(-17.5,13,7,6,PI/2,null,"sabak",4.6);
    papan(-4.4,-5.9);
    lapak(-11.7,5);
    // Mata air di sisi timur jalur utama.
    lokal(3.8,0,0,0,()=>{
      sil("batu",0,.3,0,1.82,.6,1.82,20);
      sil("air",0,.62,0,1.62,.06,1.62,24);
      sil("batu",0,1.08,0,.42,1.22,.25);
      sil("batu",0,1.73,0,.46,.4,.97);
      sil("air",0,1.94,0,.87,.04);
      sil("emas",0,2.28,0,.21,.65,0,6);
      for(let i=0;i<8;i++) {
        const a=i*PI/4;
        sil("air",Math.cos(a)*.96,1.27,Math.sin(a)*.96,.053,1.28,.038,5);
      }
      circles.push({x:3.8,z:0,r:1.83,h:1.9});
    });
    for (const [x,z,s] of [[-8,9,1.25],[-17,-6,.98],[17,-3,1.25],[19,13,1.1],[-18,19,1],[9,-18,.88],[-10,-19,.78]]) pohon(x,z,s);
    box("jalan",0,-.07,0,48,.153,4);
    rumput(540,(x,z)=>Math.abs(x)<3.4 || Math.abs(x)<13&&z<10.5&&z>-8.5);
  }

  function kincir(x,z) {
    tanda.push([x,z,5,5,0,8.8,"kincir"]);
    lokal(x,0,z,0,()=>{
      sil("batu",0,4.4,0,3.4,8.8,2.1,14);
      sil("rangka",0,8.7,0,2.52,.4);
      sil("genteng",0,10.52,0,2.93,3.55,.05);
      lokal(0,0,0,PI,()=>{pintu(0,3.18); jendela(0,5,2.69,.75);});
      circles.push({x,z,r:3.39,h:10});
    });
    const rotor = new T.Group(), kayu=L.lam({color:0x553a2b}), layar=L.lam({color:0xe0c48d});
    const bilah=(m,a,d,r,l,p)=>{
      const b=new T.Mesh(balok.clone(),m);
      b.scale.set(l,p,.14); b.rotation.z=a;
      b.position.set(Math.cos(a)*r-Math.sin(a)*d,Math.sin(a)*r+Math.cos(a)*d,0);rotor.add(b);
    };
    for(let i=0;i<4;i++){
      const a=i*PI/2;
      bilah(kayu,a,0,2.96,6,.16); bilah(layar,a,.67,3.75,4.36,1.14);
      for(let j=0;j<5;j++) bilah(kayu,a,.64,1.6+j*1.07,.073,1.34);
    }
    L.mergeStatic(rotor);
    rotor.position.set(x,7.32,z-3.13);group.add(rotor);gerak.push(t=>rotor.rotation.z=t*.36);
  }
  function setapak(z0,z1,half){
    const path=bahanAktif("debu");
    const edge=(i,side)=>V(side*(half+.12*Math.sin(i*1.2+side)+.065*Math.cos(i*2.8+side)),.012,z0+i);
    for(let i=0;i<z1-z0;i++)path.quad(edge(i,-1),edge(i+1,-1),edge(i+1,1),edge(i,1),
      [0,i*.32],[0,(i+1)*.32],[1,(i+1)*.32],[1,i*.32]);
  }
  function lembah() {
    for(const s of [-1,1]) {
      box("tanah",0,-.21,s*14,48,.42,20);
      setapak(s<0?-24:4,s<0?-4:24,2);
      if(s>0) batas(13.27,0,21.46,8,0,false);
      else {
        batas(-16.45,0,15.1,8,0,false); batas(-3.82,0,2.56,8,0,false);
        batas(-7,.75,3.82,6.5,0,false);
      }
      for(let i=0;i<57;i++){
        const x=acak()*48-24;
        if(Math.abs(x)<3.4 || (s<0 && x>-9 && x<-5))continue;
        const r=.18+acak()*.68;
        seri(bulat,i%2?0x706752:0x777761,x,.01,s*(4+acak()),r,r*.7,r*.91,i,i);
      }
    }
    // Permukaan jembatan setinggi tanah. Sungai hanya bisa dilintasi lewat jembatan.
    box("air",0,-.08,0,48,.12,8.1);
    box("jalan",0,-.2,0,5.3,.43,8.7);
    for(const s of [-1,1]){
      box("batu",s*2.55,.39,0,.33,.79,8.8);
      batas(s*2.55,0,.33,8.8,.82,false);
      for(const z of [-4,0,4]) box("batu",s*2.55,.5,z,.62,1,.61);
    }
    const alir = new T.InstancedMesh(balok.clone(), new T.MeshBasicMaterial({color:0xc2d1ba}),90);
    const riak=Array.from({length:90},()=>[acak()*48,acak()*7.8-3.9,.16+acak()*.75]);
    group.add(alir);alir.frustumCulled=false;
    gerak.push(t=>{
      riak.forEach(([x,z,l],i)=>alir.setMatrixAt(i,M((x+t*.79)%48-24,-.01,z,0,0,0,l,.009,.045)));
      alir.instanceMatrix.needsUpdate=true;
    });
    rumah(-12,-15,9,7,0,"lumbung","sabak",4.15);
    kincir(12,15);
    pos(-14,16);pagar(-12,11,9,0);
    // Dermaga kecil dengan penambat dan jalan tanah ke lumbung.
    box("debu",-5,-.068,-10,7,.16,2.26);
    box("kayu",-7,.047,-3.78,3.75,.12,2.57);
    for(const x of [-8.75,-5.25]) sil("rangka",x,.24,-2.7,.15,1.16);
    for(let i=0;i<44;i++) {
      const x=acak()*44-22;
      if(Math.abs(x)<3.5 || x>-9.6&&x<-4.6) continue;
      const z=i%2?4.16:-4.16;
      for (let j=0;j<4;j++) seri(lancip,0x737738,x+j*.07,.21,z+acak()*.25,.053,.6+acak()*.7,.06,acak()*.4-.2,i);
    }
    for(const z of [-19,-8]) pagar(12,z,15,0);
    for(const x of [4.5,19.5]) pagar(x,-13.5,11,PI/2);
    for(let i=0;i<7;i++){
      const x=6+acak()*11,z=-17.7+acak()*8;
      seri(bulat,0xe6ddbf,x,.7,z,.74,.52,.45);
      seri(bulat,0x483d34,x-.63,.83,z,.27,.33,.29);
      for(const a of [-1,1]) for(const b of [-1,1]) seri(batang,0x443428,x+a*.41,.25,z+b*.21,.08,.52,.08);
    }
    for(let j=0;j<6;j++){
      const x=-19+j*.68;
      box("debu",x,.38,-10,.6,.76,1.2); box("kayu",x,.39,-10,.095,.79,1.22);
    }
    batas(-17.3,-10,4,.95,1,false);
    for (const [x,z,s] of [[-14,-6,.79],[20,9,1],[19,19,1.2],[-10,19,1.42],[-19,7,.87],[7,21,.91]]) pohon(x,z,s);
    rumput(780,(x,z)=>Math.abs(x)<2.2||Math.abs(z)<4.3);
  }
  function rimba() {
    box("tanah",0,-.13,0,48,.26,48);
    setapak(-24,24,1.5);
    for(const s of [-1,1]) for(let i=0;i<10;i++)
      pohon(s*(19+acak()*4),-21+4.6*i,.79+acak()*.65,i%4!==0);
    if(w.id==="sarang_pohon"){
      for(let i=0;i<11;i++){
        const a=-PI*.8+i*PI*.16;
        const x=Math.sin(a)*10,z=-5-Math.cos(a)*12;
        if(Math.abs(x)<4||x>6&&z<-10)continue;
        const h=2+acak()*4.4;
        sil("batu",x,h/2,z,.85,h,.76,8);
        sil("batu",x,h,z,1.07,.38,1.07,8);
        circles.push({x,z,r:.86,h});
      }
    }
    rumput(560,(x,z)=>Math.abs(x)<1.6);
  }
  function ruang() {
    const hotel=w.id==="kamar", guild=w.id==="balai";
    box("kayu",0,-.12,0,15,.24,16);
    box("kayu",0,6.7,0,15,.28,16);
    for(const s of [-1,1]){
      box("batu",7.4*s,3.3,0,.32,6.6,16); batas(7.4*s,0,.4,16,7);
      box("batu",0,3.3,7.93*s,15,6.6,.3); batas(0,7.93*s,15,.3,7);
      for(const y of [.57,5.88]) {
        box("rangka",7.18*s,y,0,.19,1.12,16);
        box("rangka",0,y,7.63*s,15,1.12,.22);
      }
      for (const z of [-7.3,-3,1,5,7.3]) {
        box("rangka",7*s,3.1,z,.43,6.2,.38);
        box("rangka",s*6,5.14,z,.33,3,.35,-s*.82);
        if(s>0) box("rangka",0,6.18,z,14.7,.39,.4);
      }
      for(const z of [-5.1,-1.1,3.1]) lokal(s*7.13,2.93,z,-s*PI/2,()=>jendela(0,0,0,1.72));
      for(const x of [-5.5,5.5]) box("rangka",x,3.1,s*7.62,.36,6.2,.4);
    }
    lokal(0,0,7.72,PI,()=>pintu(0,0));
    const k=guild?"lumut":hotel?"kain":"biru";
    box(k,0,.016,1.5,3.9,.026,10);
    for(const s of [-1,1]) box("emas",s*1.8,.034,1.5,.043,.012,9.75);
    for (const z of [-2,3]) {
      sil("besi",0,5.5,z,.045,1.43);
      sil("rangka",0,4.78,z,1.13,.17);
      for(let j=0;j<6;j++) lampu(1.09*Math.sin(j*PI/3),5.03,z+1.09*Math.cos(j*PI/3));
    }
    // Perapian dan pantulan cahayanya
    lokal(4.43,0,-7,0,()=>{
      box("batu",0,3,0,3.12,6,1.43); batas(0,0,3.22,1.67,6);
      box("arang",0,.85,.74,2.05,1.66,.12);
      box("rangka",0,2,.81,3.34,.25,.53);
      for(let i=0;i<9;i++) seri(lancip,i%2?0xe67a24:0xffc950,(i-4)*.18,.48,.97,.18,.58+acak()*.75,.18,i*.15);
    });
    const api=new T.PointLight(0xff9138,18,8);api.position.set(4.43,1,-5.6);group.add(api);
    gerak.push(t=>api.intensity=19+Math.sin(t*8)*1.3+Math.sin(t*13));
    const hangat=new T.PointLight(0xffda94,48,14); hangat.position.set(0,4,.6);group.add(hangat);
    function meja(x,z,l,h=.88) {
      box("kayu",x,h,z,l,.14,1.23); batas(x,z,l,1.18,h+.1,false);
      for(const a of [-1,1])for(const b of [-1,1])box("rangka",x+a*(l/2-.15),h/2,z+b*.43,.15,h,.15);
      lampu(x-l*.33,h+.28,z);
    }
    function rak(x,z) {
      for(const s of [-1,1])box("rangka",x+s*1.58,1.75,z,.16,3.5,.7);
      for(let i=0;i<5;i++){
        const y=i*.66+.32;
        box("kayu",x,y,z,3.18,.1,.76);
        for(let j=0;j<9;j++){
          const u=x-1.31+.32*j,h=.24+acak()*.29;
          const c=["lumut","kain","biru","kayu","putih"][Math.floor(acak()*5)];
          if(guild) box(c,u,y+h/2+.06,z,.28,h,.5);
          else {
            sil(c,u,y+h*.4+.05,z,.14,h*.8,.094,7);
            sil("emas",u,y+h*.9+.05,z,.065,h*.2,.068,6);
          }
        }
      }
      batas(x,z,3.32,.78,3.5);
    }
    if(hotel) {
      nama("LENTERA   •   01",-.23,3.6,-7.38,3.64);
      box("rangka",-3.3,.4,-4.65,3.4,.8,4.88);
      box("putih",-3.3,.89,-4.65,3.3,.34,4.8);
      box("kain",-3.3,1.07,-4,3.4,.19,3.6);
      box("emas",-3.3,1.17,-2.6,3.4,.018,.13);
      for(const x of [-4.09,-2.51]) box("putih",x,1.2,-6.44,1.36,.28,.75);
      for(const x of [-5,-1.6])for(const z of [-7.02,-2.28])sil("rangka",x,.72,z,.12,1.44);
      box("rangka",-3.3,1.36,-7,3.5,1.5,.22);
      batas(-3.3,-4.65,3.57,5,1.47,false);
      meja(4,-.63,3.5);meja(-5,2.5,2.26);
      box("kertas",4,.96,-.65,.95,.028,.64,.0,0,.19);
      tong(5.7,5.4); batas(5.7,5.4,.84,.84,1,false);
    } else {
      box("kayu",0,.55,-2.54,5.8,1.1,.85);
      box("rangka",0,1.12,-2.54,5.99,.14,.96);
      batas(0,-2.54,5.88,.93,1.19,false);
      for(const x of [-2.5,2.5]) lampu(x,1.4,-2.5);
      for(const x of [-1.34,-.63])box("kertas",x,1.205,-2.47,.68,.03,.63,0,0,.12);
      rak(-4.8,-7);
      if(guild) {
        papan(0,-7.42);
        nama("BALAI GUILD",0,3.26,-7.12,3.67);
        // Balok silang dan rangka atap di atas meja penerima tamu.
        for(const s of [-1,1]) {
          box("rangka",s*2.91,4.84,-6.9,.24,6.22,.21,s*1.18);
          for (const x of [3.5,4.16,4.82,5.48]) box("kayu",s*x,.99,1.34,.45,.055,.34,0,0,-.18);
        }
        for(const x of [-4.5,4.5]) {
          meja(x,1.22,3.24);
          for(const z of [.1,2.34]) {
            box("kayu",x,.43,z,2.98,.16,.49); batas(x,z,2.98,.49,.59,false);
            for(const s of [-1,1]) box("rangka",x+s,.2,z,.17,.4,.35);
          }
        }
        for(const s of [-1,1]) {
          box("lumut",s*2.56,4.21,-7.45,1.72,3.42,.08);
          box("emas",s*2.56,4.21,-7.39,.92,.92,.05,PI/4);
        }
      } else {
        nama("TOKO BEKAL",-.52,4.33,-7.09,3.48);
        rak(-.62,-7);
        for(const s of [-1,1]) {
          lokal(s*6,0,0,-s*PI/2,()=>{rak(0,0);rak(s*3.58,0);});
          tong(s*3.8,-2); batas(s*3.8,-2,.88,.88,1.09,false);
        }
        for(let i=0;i<5;i++) sil(i%2?"lumut":"kain",.61+.31*i,1.36,-2.48,.129,.32,.059,7);
      }
    }
  }
  function pinggir(){
    const [a,b]=w.sel;
    // Setiap distrik memiliki dua jalan tembus. Sisi luar menghadap kebun.
    for(const s of [-1,1]){
      for(const d of [-1,1]){
        if(s===1 && d===-1 && a!==0)continue;
        const x=s*(10+acak()*4),z=d*(12+acak()*3);
        rumah(x,z,6+acak()*2,6.6,d<0?0:PI,null,acak()>.4?"genteng":"sabak",4.4+acak()*2.5);
        if(d===1) pagar(x,20,9,0);
      }
      box("rangka",s*4,1.63,-5,.17,3.26,.17);
      lampu(s*4,2.79,-4.69);batas(s*4,-5,.19,.21);
      pohon(s*19,6.7,.96);
    }
    if(a===1 && b===-1){
      tanda.push([12,-11,6,6,0,16,"menara"]);
      // Menara lonceng dengan ruang terbuka di atas.
      lokal(12,0,-11,0,()=>{
        box("batu",0,6,0,6,12,6);batas(0,0,6.1,6.1,20);
        for(let y=3;y<=12;y+=3)box("rangka",0,y,0,6.4,.22,6.4);
        for(const s of [-1,1]){
          for(const d of [-1,1])box("batu",s*2.58,13.8,d*2.58,.78,4,.78);
          for(let j=0;j<3;j++)box("arang",s*1.5,1.6+j*3,3.04,.48,1.73,.1);
        }
        sil("emas",0,13.94,0,1.43,2,.56);sil("besi",0,13,0,.23,1);
        box("rangka",0,15.9,0,6.62,.38,6.62);
        lokal(0,0,0,PI/4,()=>sil("sabak",0,19,0,4.9,6.4,.1,4));
        sil("emas",0,22.54,0,.14,1.4);
      });
    }else if(a!==0){
      if(!b) {
        lapak(8,-9);lapak(8,-15);
        nama(a<0?"PANDAI BESI":"HERBALIS",8,3.18,-9,3.2);
        if(a<0) {
          box("batu",14,.65,-12,4,1.3,2.8);batas(14,-12,4,2.8);
          for(let i=0;i<11;i++) sil("kaca",13+acak()*2,1.5,-12+acak(),.21,.66,0);
          box("besi",13,1,-8,1.42,.44,.65);box("besi",13,.43,-8,.63,.86,.58);
        } else for(let i=0;i<12;i++){
          const x=11+i%4*1.6,z=-15+Math.floor(i/4)*2;
          sil("genteng",x,.4,z,.34,.8,.53);
          for(let j=0;j<7;j++)seri(bulat,j<5?0x657239:0x987393,x+Math.sin(j)*.26,1+j*.051,z+Math.cos(j)*.26,.19,.29,.16);
        }
      }else{
        for(const s of [-1,1])box("rangka",12+s*4,1.55,-12,.12,3.1,.12);
        box("kayu",12,2.94,-12,8,.055,.055);
        for(let i=0;i<6;i++)box(["putih","biru","lumut"][i%3],9+i*1.16,2.25,-12,.99,1.43,.05,0,.07);
      }
    }
    // Kereta pengangkut dengan roda berjeruji.
    lokal(-5,0,10,0,()=>{
      box("kayu",0,.75,0,1.9,.2,3.2);batas(0,0,2.2,3.2,1.5,false);
      for(const s of [-1,1]){
        box("kayu",s*.91,1.16,0,.13,.86,3.2);
        box("rangka",s*.54,.58,2.4,.1,.12,2.4);
        for(const d of [-1,1])for(let j=0;j<12;j++){
          const t=j*PI/6;
          box("rangka",s*1.06,.64+.59*Math.cos(t),d+.59*Math.sin(t),.17,.096,.36,0,t);
          if(j<6)box("kayu",s*1.06,.64,d,.08,1.14,.08,0,t);
        }
      }
      tong(0,-.76);box("peti",0,1.23,.62,.89,.81,.89);
    });
  }
  function patung(x,y,z,s){
    lokal(x,y,z,0,()=>{
      box("batu",0,.48,0,s*1.5,.96,1.5*s);batas(0,0,1.4*s,1.4*s,y+4);
      sil("batu",0,1+s,0,.61*s,2*s,.39*s,9);
      seri(bulat,0x858173,0,1+2.34*s,0,.34*s,.43*s,.36*s,.17);
      for(const d of [-1,1])box("batu",d*.41*s,1+1.61*s,.21*s,.28*s,1.05*s,.43*s,d*-.29,.38);
      box("batu",0,1+s,.62*s,.12*s,1.94*s,.14*s);
      box("batu",0,1+1.44*s,.62*s,.92*s,.14*s,.17*s);
    });
  }
  function lengkung(x,y,z,r,h){
    for(const s of [-1,1]){
      const width=r*.36;
      box("batu",x+s*r,y+h/2,z,width,h,width*1.24);
      batas(x+s*r,z,width,width*1.24,y+h+2);
      for(const j of [.25,h-.2])box("batu",x+s*r,y+j,z,width*1.38,.48,width*1.52);
      for(let i=0;i<11;i++){
        const t=(i+.5)*PI/33;
        box("batu",x+s*r*(2*Math.cos(t)-1),y+h+2*r*Math.sin(t),z,width*.84,r*.21,width*1.28,s*t);
      }
    }
  }
  function alam(){
    const [a,b]=w.sel, grond=(x,z)=>tinggi(x+a*48,z+b*48);
    if(w.id==="gerbang_lama"){
      for(let j=0;j<15;j++){
        const z=4-j*.44;
        box("batu",0,grond(0,z)-.24,z,10,.57,.48);
      }
      for(const s of [-1,1]){
        patung(s*5.5,0,5,1.56);patung(s*5.5,2,-3,1.3);
        for(let j=0;j<3;j++)lengkung(s*(7+j*4.1),2,-6,1.85,3.3+acak()*2);
        for(let j=0;j<22;j++){
          const x=s*(4+acak()*15);
          const y=2+acak()*3;
          seri(bulat,0x50603a,x,y,-5.56,.82,1.3,.64,.2*j);
        }
        for(let j=0;j<9;j++){
          const z=-7+j*2;
          box("batu",17*s,grond(17*s,z)+.41,z,1.6,1.5,2);
        }
        batas(17*s,1,1.6,18,2);
      }
      lengkung(0,2,-6,3.65,5);
      box("batu",-11,6,-14,5.5,12,5.5);batas(-11,-14,5.5,5.5,14);
      for(let j=0;j<4;j++)for(const s of [-1,1])box("batu",-13.4+j*1.6,12,-14+s*2.44,1,1+acak()*2,.75);
    }else if(w.id==="kuil_lumut"){
      const y=grond(0,-7);
      lengkung(0,y,-6,1.65,2.65);patung(0,y,-7,.95);
      box("batu",0,y+1.9,-8.45,3.5,4,.66);batas(0,-8.45,3.5,.66,y+4);
      for(const s of [-1,1])box("lumut",s*1.17,y+4.5,-7,4,.41,4,-s*.89);
      for(let j=0;j<6;j++)box("batu",0,grond(0,-5+j*.5)-.14,-5+j*.5,4,.45,.6);
      for(let j=0;j<9;j++){
        const x=(j%2?1:-1)*(6+acak()*6),z=j*2-4;
        sil("batu",x,grond(x,z)+.32,z,.62,1.2+acak()*2,.52,8);
        circles.push({x,z,r:.61,h:grond(x,z)+1});
      }
    }else if(w.id==="galian"){
      for(let j=0;j<19;j++){
        const x=j*2.5-22.5;
        seri(bulat,0x6a695f,x,3,-18,4,5+acak()*6,4,.18*j);
      }
      batas(0,-18,47,7,10);
      box("arang",0,2,-13.77,5.3,4.5,.6);batas(0,-13.77,5.3,.6,5);
      box("rangka",0,4.46,-13,6.7,.64,.84);
      for(const s of [-1,1]){
        box("kayu",s*2.67,2,-13,.54,4.6,.6);
        box("kayu",s*2,3.4,-12.8,.38,2.47,.51,-s*.76);
        box("besi",s*.74,.13,-7, .11,.12,12);
        for(const k of [-1,1])sil("besi",s*.69,.43,-6+k*.68,.25,.58);
        box("rangka",s*1.63,.91,6,.075,.1,12.85);
        for(let j=0;j<5;j++)box("kayu",s*1.63,-.07,j*3,.17,2.34,.18);
      }
      for(let j=0;j<12;j++)box("rangka",0,.04,-13+j,2.19,.12,.26);
      box("besi",0,1.09,-6,1.94,1,2.24);batas(0,-6,1.94,2.24,1.5);
      for(let j=0;j<16;j++)seri(bulat,j%2?0x45403c:0x797d79,acak()*1.5-.75,1.58,-6+acak()*1.7-.85,.33,.38,.44,j);
      for(let j=0;j<30;j++)box("kayu",0,0,j*.44-.44,3.34,.17,.42);
      box("air",0,-4.32,6,38,.2,9);
      rumah(12,-5,6,5,0,"lumbung","sabak",3.55);
    }else if(w.id==="nelayan"){
      for(const [x,z] of [[-14,-14],[9,-12],[-10,12],[11,12]])rumah(x,z,6.8,6,z>0?PI:0,"lumbung","sabak",3.75);
      for(let j=0;j<4;j++)tong(7+j,-18);
      for(const s of [-1,1])box("rangka",6+s*4,1.25,-19,.16,2.5,.16);
      for(let j=0;j<32;j++)box("debu",2+j*.25,1.29+.44*Math.cos(j*PI/16),-19,.027,1.24,.027);
      for(let j=0;j<10;j++)for(let k=0;k<8;k++)box("debu",2.5+k,1.05+j*.126+.44*Math.cos((k+.5)*PI/4),-19,1.05,.03,.03,-.34*Math.sin((k+.5)*PI/4));
    }else if(a===2 && b===1){
      for(const [x,z] of [[11,9],[21,6],[4,5]])lokal(x,-2.37,z,.4,()=>{
        seri(bulat,0x624737,0,-.06,0,1.05,.48,2.71);
        for(const s of [-1,1]){
          box("kayu",s*.88,.32,0,.14,.48,3.7);
          for(const d of [-1,1])box("kayu",s*.46,.32,d*2.38,.15,.48,1.48,0,0,-s*d*.65);
          box("rangka",0,.52,s*.81,1.78,.12,.33);
        }
      });
    }else if(w.id==="air_terjun"){
      for(let j=0;j<11;j++){
        const x=2+j*2;
        seri(bulat,0x696954,x,2,-13,3,4+acak()*5,3,.1*j);
      }
      batas(12,-13,23,6,10);
      for(let j=0;j<3;j++){
        const z=-9+j*3,y=5.1-j*2.6;
        box("batu",13,y-4.5,z,16,8,3.3);
        box("air",13,y-.42,z,9,.21,3.5);
        for(let i=0;i<21;i++)box(i%4?"air":"putih",9+i*.4,y-1.74,z+1.86,.43,2.94,.17,0,-.15);
        batas(13,z,16,3.3,y);
      }
    }else if(w.id==="gandum"){
      kincir(12,-9);pagar(-13,-11,15,0);pagar(-13,11,15,0);
      for(let i=0;i<8;i++){
        const x=-18+acak()*7,z=-8+i*2.25,s=i<6?.68:1;
        lokal(x,0,z,acak()*PI,()=>{
          seri(bulat,i<6?0xd1cbb7:0x88654a,0,1*s,0,.63*s,.6*s,1.12*s);
          seri(bulat,0x483e34,0,s,s,.42*s,.45*s,.48*s);
          for(const u of [-1,1])for(const v of [-1,1])sil("rangka",u*.34*s,.36*s,v*.63*s,.09*s,.76*s);
        });
        circles.push({x,z,r:.61*s,h:1.35});
      }
    }else if(w.id==="perkemahan"){
      for(const x of [-8,9]){
        const y=grond(x,-5);
        for(const d of [-1,1])box("debu",x+d*1.27,y+1,-5,3.88,.15,5,-d*.84);
        batas(x,-5,5,5,y+2.6);
      }
      const stone=L.rng(4378);
      for(let j=0;j<16;j++){
        const a=j*PI/8,d=1.15+stone()*.13,x=Math.cos(a)*d,z=6+Math.sin(a)*d;
        seri(bulat,j%3?0x685e53:0x514d44,x,grond(x,z)+.058,z,.21+stone()*.12,.15+stone()*.13,.24+stone()*.093,stone()-.5,a);
      }
      gerak.push(unggun(group,grond,eye,hemat));
    }
  }

  ({desa,lembah,rimba,ruang,pinggir,alam})[w.bangun]();
  if(["kuil","puing","utara","tambang","timur","dusun"].includes(w.bioma)){
    const kabut=L.mist(group,[-15,13].map(x=>[x,1+tinggi(x+48*w.sel[0],48*w.sel[1]),0]),{opacity:.21,size:26});
    gerak.push(t=>kabut.update(t));
  }
  const hasil=selesai();
  if(w.bangun!=="ruang") vegetasi(w,hasil,pepohonan);
  return hasil;
}
export const ARUNIKA = {alam:bangun,pinggir:bangun,desa:bangun,lembah:bangun,rimba:bangun,ruang:bangun};
