import {G,jarakLOD} from "./grafis.js";
import * as T from "three";
import * as L from "../lib.js";
import {jembatan} from "./jembatan.js";
import {kerajaan,dekRaja} from "./medan.js";
import {matahari} from "./matahari.js";
const {PI,sin,cos}=Math;

// Posisi lokal dari ambang gerbang. Siluet dan detail dibatch terpisah.
export function benteng(group,hemat,ubin){
  const root=new T.Group(),dekat=new T.Group();
  root.position.set(kerajaan.x,0,kerajaan.z);root.name="Kerajaan Accurant";
  group.add(root);root.add(dekat);
  const acak=L.rng(971),b=new L.Builder(),detail=new L.Builder();
  const bahan={
    andesit:{map:L.texBlocks({base:[103,111,121],size:256,rows:10,cols:5,vary:19})},
    sisi:{map:L.texBlocks({base:[139,144,145],rows:7,cols:3,size:256})},
    sabak:{map:L.texRoof()}, besi:{color:0x29242a}, jati:{map:L.texPlanks({base:[87,58,43]})},
    gunung:{map:L.texRock(),color:0x777e86,flatShading:true},
    emas:{color:0xd9a04e}, kaca:{color:0xffc164,emissive:0xea8039,emissiveIntensity:.8}
  };
  for(const [key,m] of Object.entries(bahan)){
    const mat=L.lam({...m,side:T.DoubleSide});
    b.mat(key,mat);detail.mat(key,mat,false);
  }
  const cube=new T.BoxGeometry(),rock=new T.DodecahedronGeometry();
  let batch=b;
  function box(k,x,y,z,w,h,d,angle=0,rz=0){
    batch.add(k,cube,L.M4(x,y,z,0,angle,rz,w,h,d),4);
  }
  function sil(k,x,y,z,r,h,r2=r,n=16){
    batch.add(k,new T.CylinderGeometry(r2,r,h,n),L.M4(x,y,z),4);
  }
  function arch(k,x,y,z,w,h){
    batch.add(k,new T.ShapeGeometry(L.archShape(w,h),6),L.M4(x,y,z),3);
  }
  function menara(x,z,h,r){
    sil("andesit",x,h/2-4,z,r*1.09,h+8,r);
    sil("sisi",x,h-.66,z,r,1.35,r*1.22);
    for(const y of [5.4,h*.56,h-1.33,h+1.43])sil("sisi",x,y,z,r*(y<h-1?1.105:1.26),.31);
    sil("andesit",x,h+.73,z,r*1.21,1.46);
    for(let i=0;i<16;i++){
      const a=i*PI/8,s=sin(a),c=cos(a);
      box("andesit",x+s*r*1.1,h+2,z+c*r*1.1,r*.253,1.18,.8,a);
      batch=detail;
      box("sisi",x+s*r*1.051,h-1.08,z+c*r*1.051,.44,1.49,.57,a);
      if(i%2===0 && c>-.1)for(const y of [h-4.14,h-9.12]){
        box("sisi",x+s*r*1.043,y,z+c*r*1.043,.83,2.31,.21,a);
        box("besi",x+s*r*1.053,y,z+c*r*1.053,.57,2.04,.22,a);
        if(i%4===0||y<h-5)box("kaca",x+s*r*1.064,y,z+c*r*1.064,.145,1.38,.19,a);
      }
      batch=b;
    }
  }
  // Tebing, tirai batu dan lintasan atas.
  for(let i=-10;i<=10;i++){
    const x=i*4.1,z=Math.abs(i)<2?-5:1+acak()*1.7;
    b.add("gunung",rock,L.M4(x,-6,z,acak(),i,.26,4+acak()*2,9+acak()*3,4.3),5);
    if(Math.abs(i)>1)b.add("gunung",rock,L.M4(x,-6,6+acak()*3,.2,i,.25,3.7,6+acak()*3,3.5),5);
  }
  box("andesit",0,3,-2,84,22,7);
  for(let i=-6;i<=6;i++){
    if(!i)continue;
    const x=i*6;
    b.add("gunung",rock,L.M4(x,-4,4,.12,i,.21,5.6,11+acak()*3,5.3),4);
    const h=7+acak()*4;
    box("andesit",x,14,-8,5.7,h,8);
    const gable=new T.Shape();
    gable.moveTo(-3,-.13);gable.lineTo(0,2.64);gable.lineTo(3,-.13);gable.closePath();
    b.add("andesit",new T.ShapeGeometry(gable),L.M4(x,14+h/2,-4),4);
    for(const s of [-1,1])box("sabak",x+1.5*s,15.34+h/2,-8,4.5,.38,8.66,0,-s*.72);
  }
  box("sisi",0,13,1.58,84,.61,.66);
  for(let i=-22;i<=22;i++){
    const x=i*1.85;
    box("andesit",x,14.56,1,1.04,1.26,1.14);
    if(Math.abs(x)<10)continue;
    if(i%3===0){
      box("sisi",x,6.5,1.73,1.19,13,1.23);
      box("sisi",x,12.36,1.8,1.42,.47,1.48);
    }else{
      arch("besi",x,8.13,1.54,.55,1.46);
      arch("kaca",x,8.32,1.56,.2,1.22);
    }
  }
  box("andesit",0,10.2,2,12,11.3,2.9);
  for(let i=-3;i<=3;i++)box("andesit",i*1.44,16.3,3,.84,1.23,.86);
  for(const s of [-1,1]){
    menara(7.6*s,1,21,3.65);menara(33*s,-1,17,3.12);
    menara(22*s,-11,19,2.73);
    box("andesit",s*33,5,-18,4,16,33);
  }
  // Lapisan bingkai pintu lengkung.
  for(let i=0;i<6;i++)arch(["sisi","besi","andesit","sisi","besi","jati"][i],0,5,3.47+.079*i,8.35-.48*i,3.24);
  box("besi",0,9.07,3.92,.062,8.14,.15);
  for(const s of [-1,1])for(const y of [5.91,7.96,9.73]){
    box("besi",1.88*s,y,3.94,1.84,.15,.13);
    for(let j=0;j<3;j++)box("emas",s*(1.19+.62*j),y,4.02,.068,.068,.068);
  }
  for(let j=0;j<3;j++)box("sisi",0,4.84-j*.11,4.22+j*.57,7.1,.48,.65);

  // Akademi di punggung tebing, di belakang tembok utara.
  const ax=-25,az=-23;
  for(let i=0;i<12;i++)b.add("gunung",rock,L.M4(ax+(i%6-2.5)*6,6,az-7*Math.floor(i/6),.29,i,-.22,7,14+acak()*5,8),6);
  box("andesit",ax,24,az-11,16,16,24);
  for(const s of [-1,1]){
    box("sabak",ax+4*s,35,az-11,10.62,.72,25,0,-s*.69);
    for(let i=0;i<5;i++){
      const x=ax+8.47*s,z=az-4.62*i;
      box("sisi",x,24,z,1.08,17,1.07);
      sil("sabak",x,35,z,1.24,6,0,6);
    }
    for(const x of [ax+7*s,ax+10*s]){
      sil("andesit",x,25,az+1,1.75,17);
      sil("sabak",x,37,az+1,2,9,0,8);
    }
    for(let i=1;i<=3;i++)arch("kaca",ax+s*(1.48*i),21,az+1.06,.7,3.68);
  }
  for(const s of [-1,1])box("sisi",ax+s*3.69,34.46,az+1.16,10.47,.42,.48,0,-s*.784);
  for(let j=0;j<9;j++)box("sisi",j*1.17-4.68,14.61,3.48,.42,1.61,.5);
  box("sisi",0,15.51,3.5,11,.34,.82);
  arch("andesit",ax,18,az+1.01,14,8.3);
  sil("andesit",ax+4,34,az-12,3,14);
  sil("sabak",ax+4,48,az-12,3.52,15,0,8);
  for(let j=0;j<8;j++)sil("sisi",ax+4+3*sin(j*PI/4),37.6,az-12+3*cos(j*PI/4),.55,11,.07,6);
  b.add("kaca",new T.CircleGeometry(2.55,28),L.M4(ax,29,az+1.09));
  for(const r of [.72,2.55])b.add("besi",new T.TorusGeometry(r,.16,5,22),L.M4(ax,29,az+1.18));
  for(let i=0;i<8;i++)box("besi",ax,29,az+1.23,.13,5.06,.1,0,i*PI/8);

  const bridge=jembatan(root,0,22,PI/2,36,7.2,3,dekRaja,-8,true,ubin,[kerajaan.x,kerajaan.z+22]);
  const pos=new T.Vector3(),flags=[],fires=[];
  const panji=L.canvasTex(192,384,g=>{
    g.fillStyle="#931b28";g.fillRect(0,0,192,384);
    g.strokeStyle="#dea355";g.lineWidth=3;g.strokeRect(7,5,178,366);
    matahari(g,96,157,82,"#ffe1a1");L.noise(g,192,384,9207,.14,false);
  });
  const kain=L.lam({map:panji,side:T.DoubleSide});
  for(const s of [-1,1]){
    for(const z of [39.8,6.6]){
      const x=3.63*s,y=dekRaja(22-z);
      box("andesit",x,y+.61,z,1.15,1.56,1.15);
      box("sisi",x,y+1.4,z,1.39,.23,1.39);
      sil("besi",x,y+1.74,z,.39,.54,.82);
      sil("emas",x,y+2,z,.82,.07);
      for(let j=0;j<4;j++)box("jati",x,y+2.03+j*.06,z,1.11,.16,.15,j*2);
      fires.push(L.makeFire(root,L.V3(x,y+1.91,z),1.18,22,9));
    }
    for(const z of [5,39]){
      const x=(z===5?7.6:5.58)*s,y=z===5?17.85:10.33;
      box("besi",x,y,z,3.06,.112,.13);
      if(z===39) sil("besi",x,6.03,z,.088,9);
      else box("besi",x,y,4.53,.2,.2,1.19);
      const geo=new T.PlaneGeometry(2.49,5,7,12).translate(0,-2.5,0);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++)if(p.getY(i)<-4.95)p.setY(i,-4.54-acak()*.78);
      const cloth=new T.Mesh(geo,kain);cloth.position.set(x,y,z+.09);root.add(cloth);
      flags.push({p,x,base:p.array.slice()});
    }
  }
  b.finish(root);detail.finish(dekat);
  const kabut=L.mist(root,[[-11,-2,20],[11,-3,27],[24,-1,17],[-25,-1,16]],{opacity:.32,size:32});
  return (t,eye)=>{
    const d=Math.hypot(eye.x-kerajaan.x,eye.z-kerajaan.z);
    root.visible=d<(hemat?149:195);if(!root.visible)return;
    dekat.visible=d<(hemat?61:88);bridge.visible=d<115;
    kabut.update(t);
    const lokal=pos.copy(eye).sub(root.position);
    for(const f of fires){
      f.light.visible=f.light.position.distanceToSquared(lokal)<14**2;
      L.updateFire(f,t);
    }
    if(!dekat.visible)return;
    for(const {p,x,base} of flags){
      for(let i=0;i<p.count;i++){
        const u=base[3*i],v=-base[3*i+1],a=v*1.89-t*3+x+u;
        p.setXYZ(i,u+v*(.069+.057*sin(a)),-v+.05*v*cos(a),.083*v*(1+cos(a))+.11*sin(6*u+t)*v/5);
      }
      p.needsUpdate=true;
    }
  };
}
