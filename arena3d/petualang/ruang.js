// Perabot bersama. Permukaan besar digabung per tekstur dan detail kecil
// di-instans per bentuk. Satu kelompok dapat dipadamkan tanpa memuat sel baru.
import * as T from "three";
import * as L from "../lib.js";
import {eye,hemat} from "./bentang.js";
import {unggun} from "./unggun.js";
import {tangga,kamar} from "./tingkat.js";
const pi=Math.PI,Q=pi/2,M=L.M4,V=L.V3,besi=0x302928,emas=0xd6a55d,putih=0xeed6ab;
const tekstur=new Map();
function tekstil(c){
  return L.canvasTex(512,512,g=>{
    g.fillStyle=c;g.fillRect(0,0,512,512);
    for(let i=0;i<512;i+=3){g.fillStyle="#09060430";g.fillRect(0,i,512,1);g.fillStyle="#fff3c614";g.fillRect(i,0,1,512)}
    for(const i of [9,14,35,39,54]){
      g.strokeStyle="#dabb7b99";g.lineWidth=3;g.strokeRect(i,i,512-i*2,512-i*2);
    }
    for(let i=0;i<4;i++){
      for(let j=0;j<16;j++){
        g.save();g.translate(56+j*26,25);g.rotate(.785);g.fillStyle="#d7be7b94";g.fillRect(-6,-6,12,12);g.restore();
      }
      g.translate(512,0);g.rotate(Q);
    }
    g.translate(256,256);g.scale(1,.8);g.rotate(pi/4);
    for(const d of [96,106,117,165,174,188])g.strokeRect(-d/2,-d/2,d,d);
    L.noise(g,512,512,12000,.16);
  });
}
function kaca(){
  return L.canvasTex(384,384,g=>{
    const r=L.rng(51),l=g.createLinearGradient(0,0,0,384);
    l.addColorStop(0,"#9caebb");l.addColorStop(.67,"#eee9ce");l.addColorStop(1,"#b9aa80");
    g.fillStyle=l;g.fillRect(0,0,384,384);
    for(let i=0;i<60;i++){
      g.fillStyle=i%2?"#818b62":"#73816a";g.beginPath();g.arc(r()*384,154+r()*60,r()*57,0,pi*2);g.fill();
    }
    for(let i=0;i<6;i++){
      const x=i*73-33,y=132+r()*78;
      g.fillStyle="#d8c9a3";g.fillRect(x,y+40,70,120);
      g.fillStyle=i%2?"#845e4b":"#58606a";
      g.beginPath();g.moveTo(x-5,y+49);g.lineTo(x+35,y-18);g.lineTo(x+75,y+49);g.fill();
      for(let j=0;j<4;j++)g.fillRect(x+12+j%2*30,y+62+Math.floor(j/2)*43,14,24);
    }
    for(let i=0;i<70;i++){g.fillStyle=i%2?"#767544":"#858756";g.beginPath();g.arc(r()*384,353+r()*35,15+r()*36,0,pi*2);g.fill()}
    g.fillStyle="#ffffef60";g.fillRect(0,0,384,384);
  });
}
const sumber={
 batu:()=>L.texBlocks({rows:6,cols:3,base:[127,123,108],vary:23,cracks:12,moss:.48,stains:.57}),
 papan:()=>L.texPlanks({base:[127,93,65],n:10,size:512}),
 oak:()=>L.texPlanks({base:[109,72,46],n:7,size:512,vertical:false}),
 tua:()=>L.texPlanks({base:[78,52,36],n:4,vertical:false}),
 tegak:()=>L.texPlanks({base:[91,60,39],n:6}),
 ubin:()=>L.texFlagstone({base:[138,128,108],size:512}),
 plester:()=>L.canvasTex(256,256,g=>{g.fillStyle="#97967b";g.fillRect(0,0,256,256);L.noise(g,256,256,16000,.063);L.noise(g,256,256,15000,.048,false)}),
 hijau:()=>tekstil("#62633e"),merah:()=>tekstil("#7a4137"),anyam:()=>tekstil("#9c7751"),
 kaca,teduh:()=>L.texSoft(0,0,0),
 kertas:()=>L.canvasTex(128,160,g=>{
   g.fillStyle="#d9bd87";g.fillRect(0,0,128,160);g.fillStyle="#583626";
   for(let i=0;i<13;i++)g.fillRect(12,16+10*i,i?73+i*29%34:42,i?2:6);
   g.fillStyle="#7a3524";g.beginPath();g.arc(96,130,13,0,pi*2);g.fill();
 })
};
function bahan(k){
  if(!tekstur.has(k))tekstur.set(k,sumber[k]());
  const map=tekstur.get(k),m=k==="teduh"?new T.MeshBasicMaterial({map,transparent:true,opacity:.65,depthWrite:false}):
    k==="kaca"?new T.MeshBasicMaterial({map,side:T.DoubleSide}):L.lam({map,side:T.DoubleSide});
  m.userData.keepMap=true;return m;
}
export function interior(w){
  const hotel=w.id==="kamar",guild=w.id==="balai",toko=w.id==="kedai",cx=w.sel[0]*48;
  const group=new T.Group(),boxes=[],anim=[],r=L.rng(cx),koleksi=[],pintuKamar=[],isiKamar=[];
  // Warna kontak di pertemuan lantai dan dinding. Posisi absolut
  // direkonstruksi dari koordinat pandang, termasuk untuk instancing.
  function cahayaRuang(m){
    if(!m.isMeshLambertMaterial)return;
    m.customProgramCacheKey=()=>"ruang-"+w.id;
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 posR = cameraPosition - vViewPosition * mat3(viewMatrix);
        vec2 batasR = vec2(${hotel?"5.84,4.84":"7.24,7.84"}) -
          abs(posR.xz-vec2(${cx.toFixed(1)},${hotel?"2.8":"0."}));
        float sisiR = min(batasR.x,batasR.y);
        float alasR = ${hotel?"abs(posR.y - 3.*step(2.85,posR.y))":"posR.y"};
        float aoR = .54+.46*smoothstep(.0,1.3,sisiR);
        aoR *= mix(.64,1.,smoothstep(.0,.72,alasR)+step(.93,abs((normal*mat3(viewMatrix)).y))*(1.-smoothstep(.0,.72,alasR)));
        outgoingLight *= aoR * vec3(.79,.74,.69);
        #include <opaque_fragment>`);
    };
  }
  const geo={box:new T.BoxGeometry(),bola:new T.SphereGeometry(1,hemat?9:13,hemat?6:9),
    sil:new T.CylinderGeometry(1,1,1,12),ring:new T.TorusGeometry(1,.09,hemat?5:7,hemat?16:24),
    lembar:new T.PlaneGeometry()};
  let asal=new T.Matrix4(),lapis=0,lap;
  function bagian(nama,fn){
    const lama=lap,g=new T.Group();g.name=nama;group.add(g);
    lap={g,b:new L.Builder(),inst:new Map()};koleksi.push(lap);fn();lap=lama;return g;
  }
  function lokal(x,y,z,rot,fn){
    const lama=asal;asal=asal.clone().multiply(M(x,y,z,0,rot));fn();asal=lama;
  }
  function buat(k,bentuk,m,uv=false,skala=2.45){
    const mat=asal.clone().multiply(m);
    if(typeof k==="string"){
      if(!lap.b.m.has(k))lap.b.mat(k,bahan(k),false,true);
      lap.b.add(k,geo[bentuk],mat,skala,uv);return;
    }
    if(mat.determinant()<0)mat.scale(V(-1,1,1));
    const id=bentuk+(k===0xffdc85?"cahaya":"");
    if(!lap.inst.has(id))lap.inst.set(id,{bentuk,list:[]});
    lap.inst.get(id).list.push([mat,new T.Color(k)]);
  }
  const b=(k,x,y,z,a,h,d,rz=0,rx=0,ry=0)=>buat(k,"box",M(x,y,z,rx,ry,rz,a,h,d),["hijau","merah","anyam","kertas","kaca"].includes(k));
  const bulat=(k,x,y,z,a,h=a,d=a,rz=0,rx=0,ry=0)=>buat(k,"bola",M(x,y,z,rx,ry,rz,a,h,d));
  const sil=(k,x,y,z,a,h,rx=0,rz=0)=>buat(k,"sil",M(x,y,z,rx,0,rz,a,h,a));
  const ring=(k,x,y,z,a,rx=0,ry=0)=>buat(k,"ring",M(x,y,z,rx,ry,0,a));
  function garis(k,a,c,d=.04){
    const v=V(...a),u=V(...c).sub(v),m=M(...v.addScaledVector(u,.5).toArray());
    m.multiply(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),u.clone().normalize())));
    buat(k,"box",m.scale(V(d,u.length()+.012,d)));
  }
  function batas(x,z,a,d,h=1.4,cam=true,kunci=0){
    const p=V(x,0,z).applyMatrix4(asal);
    if(Math.abs(asal.elements[2])>.7)[a,d]=[d,a];
    boxes.push({x0:p.x-a/2,x1:p.x+a/2,z0:p.z-d/2,z1:p.z+d/2,h:h+lapis*3,cam,lapis,kunci});
  }
  function teduh(x,z,a,d,y=.013){buat("teduh","lembar",M(x,y,z,-Q,0,0,a,d,1),true)}
  function cahaya(x,y,z,c,power,jarak){
    const l=new T.PointLight(c,power,jarak);l.position.set(x,y,z).applyMatrix4(asal);lap.g.add(l);return l;
  }
  function lilin(x,y,z){
    sil(emas,x,y+.025,z,.092,.05);sil(besi,x,y+.112,z,.027,.16);sil(emas,x,y+.17,z,.069,.04);
    sil(putih,x,y+.26,z,.047,.18);bulat(0xffdc85,x,y+.409,z,.035,.086,.036,-.15);
  }
  function lentera(x,y,z){
    sil(0xffdc85,x,y,z,.11,.26);
    for(const a of [-1,1]){sil(besi,x,y+a*.153,z,.14,.047);b(besi,x+a*.094,y,z+.07,.022,.3,.025)}
    sil(emas,x,y+.2,z,.082,.06);ring(besi,x,y+.285,z,.066);
  }
  function tenda(x,z,h,k){
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      bulat(k,x+Math.cos(a)*.21,h-.68,z+Math.sin(a)*.18,.09,.72,.08,.11*Math.cos(a),-.1*Math.sin(a));
    }
    bulat(k,x,h-.12,z,.25,.29,.21);bulat(0x251f18,x,h-.12,z+.117,.177,.222,.11);
    sil(emas,x,h-.34,z+.196,.033,.04,Q);
  }
  function rempah(x,y,z,bawang=false){
    garis(0xa38559,[x,y,z],[x,y-.22,z],.018);
    for(let i=0;i<14;i++){
      const a=2.4*i;
      bulat(bawang?0xd1b183:i%2?0x69662d:0x8b843f,x+.083*Math.cos(a),y-.2-i*.025,z+.074*Math.sin(a),bawang?.054:.037,bawang?.059:.18,.045,.65*Math.cos(a));
    }
  }
  function tong(x,z,y=0){
    sil("tegak",x,y+.47,z,.389,.93);
    for(const h of [.06,.21,.7,.89])sil(besi,x,y+h,z,.41,.045);
    sil("oak",x,y+.94,z,.37,.02);teduh(x,z,1.6,1.5,y+.014);
  }
  function peti(x,z,a=.89){
    b("oak",x,.31,z,a,.61,.62);sil("oak",x,.6,z,.309,a,0,Q);
    for(const s of [-1,1]){
      b(besi,x+s*(a/2-.09),.3,z,.07,.61,.66);
      ring(besi,x+s*(a/2-.09),.59,z,.314,0,Q);
      for(const h of [.09,.57])b(besi,x,h,z,a+.02,.046,.66);
    }
    b(emas,x,.54,z+.34,.123,.176,.042);ring(besi,x,.53,z+.38,.052);
    teduh(x,z,a*2,1.33);
  }
  function buku(x,y,z){
    for(const s of [-1,1]){
      b("tua",x+.172*s,y+.023,z,.35,.04,.44);
      b("kertas",x+.171*s,y+.065,z,.338,.073,.411,-s*.09);
    }
  }
  function bel(x,y,z){
    sil(emas,x,y+.036,z,.135,.07);bulat(emas,x,y+.075,z,.116,.105,.116);
    sil(besi,x,y+.18,z,.013,.09);bulat(emas,x,y+.224,z,.036);
  }
  function kasir(x,z,lebar,arah){
    lokal(x,0,z,arah,()=>{
      b("tegak",0,.52,0,lebar,1.04,.74);
      for(const y of [.1,.89,1.055])b("tua",0,y,0,lebar+.13,.109,.88);
      b("oak",0,1.14,0,lebar+.2,.098,1.02);
      const n=Math.round(lebar/.84);
      for(let i=0;i<=n;i++)b("tua",-lebar/2+i*lebar/n,.51,.395,.085,.82,.09);
      batas(0,0,lebar+.18,.94,1.2,false);teduh(0,0,lebar*1.6,2.45);
    });
  }
  function bangku(x,z,h=.47){
    sil("oak",x,h,z,.274,.093);
    for(let j=0;j<3;j++)sil("tua",x+.165*Math.cos(j*2.094),h/2,z+.165*Math.sin(j*2.094),.046,h);
    ring(besi,x,h*.38,z,.183,Q);teduh(x,z,1,1);batas(x,z,.41,.41,h,false);
  }
  function botol(x,y,z,i){
    const c=[0x506243,0x854336,0x303f45,0x59465d,0x4d6037,0x9d7439][i%6];
    const a=.074+r()*.041,h=.151+r()*.081;
    if(i%3===0)bulat(c,x,y+a,z,a*1.27,a,a*1.27);
    else {sil(c,x,y+h*.5,z,a,h);bulat(c,x,y+h,z,a,i%3===1?.061:.115,a)}
    const top=i%3?h:a*1.65;
    sil(c,x,y+top+.068,z,.037,.151);sil(emas,x,y+top+.142,z,.045,.024);sil(0x865331,x,y+top+.169,z,.029,.036);
    if(i%4!==1)b(putih,x,y+top*.58,z+a*(i%3?1:1.24),.104,.076,.012);
  }
  function jendela(x,y,z,lebar,h,tinggi=false){
    b("tua",x,y,z,lebar+.21,h+.18,.2);
    b("kaca",x,y,z+.111,lebar,h,.04);
    for(let i=-1;i<=1;i++){
      b("tegak",x+i*lebar/2,y,z+.16,.069,h+.16,.092);
      b("tua",x,y+i*h/2,z+.16,lebar+.12,.069,.095);
    }
    b("oak",x,y-h/2-.065,z+.17,lebar+.42,.126,.45);
    if(tinggi){
      const a=L.archShape(lebar,h*.61);
      geo["bogen"+lebar]=new T.ShapeGeometry(a);
      buat(0xffdc85,"bogen"+lebar,M(x,y-h/2,z+.14));
      for(const s of [-1,1])for(let i=0;i<12;i++){
        const v=j=>[x+s*lebar*(Math.cos(j*pi/36)-.5),y+h*.11+lebar*Math.sin(j*pi/36),z+.16];
        garis("tua",v(i),v(i+1),.104)
      }
      b("tua",x,y+.433*lebar-.195*h,z+.18,.077,.866*lebar+.61*h,.078);
    }else for(let i=-3;i<=3;i++)for(const s of [-1,1]){
      const u=i*lebar/7;
      garis(besi,[x+u,y+h*.48,z+.154],[x+u+s*.14,y+h*.48-.226,z+.154],.016);
    }
  }
  function api(x,z,arah,h){
    lokal(x,0,z,arah,()=>{
      b("batu",0,h/2,0,2.58,h,.57);
      b(0x27211b,0,.8,.31,1.67,1.6,.06);
      for(const s of [-1,1])b("batu",s*1.051,.92,.47,.48,1.84,.79);
      for(let i=-6;i<=6;i++){
        const a=i*.223;
        b("batu",Math.sin(a)*.96,1.18+.51*Math.cos(a),.55,.231,.38,.74,-a*.65);
      }
      b("tua",0,1.98,.51,2.84,.21,1.02);
      b("batu",0,.08,.81,2.93,.16,1.56);batas(0,.57,2.8,1.82,h);
      const v=V(0,0,.93).applyMatrix4(asal);
      anim.push(unggun(group,()=>.166,eye,hemat,{x:v.x,z:v.z,scale:.59}));
    });
  }
  function keluar(z){
    lokal(0,0,z,pi,()=>{
      b("tegak",0,1.1,0,1.62,2.2,.14);
      for(const s of [-1,1]){
        b("tua",s*.847,1.15,0,.13,2.3,.25);
        b(besi,0,1.08+s*.78,.088,1.55,.072,.052);
      }
      b("tua",0,2.27,0,1.94,.171,.224);ring(emas,.57,1.04,.132,.092);
    });
  }
  function pagar(a,c,n){
    garis("tua",a,c,.105);
    for(let i=0;i<=n;i++){
      const [x,y,z]=a.map((v,j)=>v+(c[j]-v)*i/n);
      b("tegak",x,y-.47,z,.071,.94,.071);
    }
  }
  function naik(){
    const a=tangga[w.id],v=(t,s)=>[a.x(t)+s*a.lebar/2,3*t,a.pangkal+(a.ujung-a.pangkal)*t];
    const d=(a.pangkal-a.ujung)/a.n;
    for(let i=0;i<a.n;i++){
      const [x,y,z]=v((i+.5)/a.n,0);
      b("tegak",x,y/2,z,a.lebar,y,d+.009);b("oak",x,y,z,a.lebar+.095,.071,d+.042);
      for(const s of [-1,1]){
        const A=v(i/a.n,s),C=v((i+1)/a.n,s);
        garis("tua",A,C,.12);
      }
    }
    const rel=bagian("Susuran",()=>{
      for(const s of [-1,1])for(let i=0;i<=a.n;i++){
        const p=v(i/a.n,s);
        b("tegak",p[0],p[1]+.48,p[2],.075,.96,.075);
        p[1]+=.94;
        if(i<a.n){const q=v((i+1)/a.n,s);q[1]+=.94;garis("oak",p,q,.102)}
        else bulat(emas,...p,.09);
      }
    });
    return rel;
  }
  function selubung(){
    const lebar=hotel?12:14.8,d=hotel?10:16,z=hotel?2.8:0,h=hotel?6:guild?6.7:3.84;
    b(guild?"ubin":"papan",0,-.12,z,lebar,.24,d);
    if(!guild)b("papan",0,h+.1,z,lebar+.3,.22,d+.3);
    for(const s of [-1,1]){
      const x=s*lebar/2,k=hotel?"plester":"batu";
      b(k,x,h/2,z,.32,h,d+.25);b(k,0,h/2,z+s*d/2,lebar,h,.32);
      for(const y of [.37,h-.15]){
        b("tegak",x-s*.17,y,z,.12,.74,d);
        b("tegak",0,y,z+s*(d/2-.17),lebar,.74,.12);
      }
      for(let j=0;j<5;j++){
        const u=z+(j-2)*(d-.76)/4;
        b("tegak",x-s*.3,h/2,u,.27,h,.28);
        if(!hotel)b("tua",s*(lebar/2-1.01),h-.88,u,.19,2,.19,-s*.77);
        if(s>0)b("tua",0,h-.19,u,lebar,.32,.34);
      }
    }
    for(const l of !toko?[0,1]:[0]){
      lapis=l;
      for(const s of [-1,1]){
        batas(s*(lebar/2-.23),z,.39,d,h);batas(0,z+s*(d/2-.2),lebar,.23,h);
      }
    }
    lapis=0;keluar(z+d/2-.24);
  }
  function meja(x,z){
    sil("oak",x,.803,z,.66,.094);sil("tua",x,.405,z,.127,.81);
    for(const y of [.1,.68])sil("oak",x,y,z,.26,.146);
    teduh(x,z,2,2);batas(x,z,1.1,1.1,.84,false);
    lilin(x,.852,z);botol(x+.23,.852,z-.2,2);
    for(const s of [-1,1])bangku(x+s*.37,z+s*.82);
  }
  function kucing(){
    // Seluruh tubuh meringkuk. Hanya rusuk yang bergerak saat bernapas.
    const c=0xb37c4b,gelap=0x583828;
    lokal(-3.32,.049,3.34,-.28,()=>{
      teduh(0,0,1.53,1.03,.01);
      const tubuh=bagian("Kucing belang",()=>{
        bulat(c,0,.14,0,.375,.188,.251);
        for(let i=-2;i<=2;i++)bulat(gelap,i*.092,.245-.017*i*i,0,.026,.085,.19);
      });
      anim.push(t=>{tubuh.scale.y=1+.031*Math.sin(t*2.2)});
      for(let j=0;j<15;j++){
        const a=j*.18-.4;
        bulat(j%3?c:gelap,Math.cos(a)*.349,.076,Math.sin(a)*.235,.061,.062,.06);
      }
      bulat(c,-.25,.166,.165,.16,.137,.143);
      for(let i=-1;i<=1;i++)bulat(gelap,-.25+i*.049,.263,.237,.014,.04,.021);
      bulat(0x463123,-.25,.136,.328,.022);
      for(const s of [-1,1]){
        bulat(c,-.25+s*.095,.262,.153,.055,.091,.041,-s*.33);
        b(besi,-.25+s*.056,.17,.301,.049,.009,.012,-s*.15);
        bulat(putih,-.25+s*.032,.128,.298,.042,.031,.023);
      }
    });
  }
  function ranjang(x,i){
    lokal(x,3,2.77,0,()=>{
      // Sisi kiri pemain ketika masuk menghadap +Z.
      asal.multiply(new T.Matrix4().makeScale(-1,1,1));
      const k=i?"merah":"hijau";
      b("tua",-.62,.32,0,2.36,.3,1.52);
      for(const u of [-1.76,.52])for(const z of [-.727,.727]){
        const h=u<0?1.14:.79;
        sil("tegak",u,h/2,z,.067,h);bulat("oak",u,h,z,.082);
      }
      b("hijau", -1.985,1.72,.03,.041,.84,1.125);
      b("tegak",-1.745,.72,0,.123,.75,1.43);
      b(0xd8c7a5,-.62,.547,0,2.15,.24,1.43);
      for(const s of [-1,1])bulat(0xede0bd,-1.39,.708,s*.343,.234,.134,.357,-.32);
      // Lipatan mengikuti tepi kasur dan menjuntai di kedua sisi.
      const drap=new T.PlaneGeometry(1.52,2.02,26,32),p=drap.attributes.position;
      for(let j=0;j<p.count;j++){
        const u=p.getX(j),v=p.getY(j),bord=Math.max(0,Math.abs(v)-.68);
        p.setXYZ(j,u,.723-bord+.021*Math.sin(u*23+v*2)+.016*Math.sin(v*12+u*5),-Math.sign(v)*(Math.min(.68,Math.abs(v))+Math.sqrt(bord)*.21+.021*Math.sin(24*u)));
      }
      drap.computeVertexNormals();geo.sprei=drap;buat(k,"sprei",M(-.33,0,0),true);
      b(k,-1.06,.742,0,.16,.054,1.49);batas(-.62,0,2.43,1.56,1,false);
      for(const z of [-2.28,1.31]){
        b("tua",0,2.756,z,4.19,.18,.135);
        for(const a of [-1,1]){
          b("tegak",a*1.91,1.4,z,.135,2.79,.155);
          b("tua",a*1.53,2.45,z,1.05,.116,.122,-a*.73);
        }
      }
      b("anyam",0,.019,-1.42,2.66,.028,1.04);
      b("oak",-1.48,.369,-1.28,.67,.73,.64);lilin(-1.57,.754,-1.29);
      bulat(0xb67e50,-1.27,.832,-1.36,.107,.109,.104);batas(-1.48,-1.28,.64,.65,.92);
      b("tua",-1.831,2.04,-1.84,.312,.056,.049);
      tenda(-1.72,-1.84,2.02,0x4c5337);
      b("tegak",1.56,1.03,.55,.72,2.05,1.12);batas(1.56,.55,.8,1.19,2.2);
      b("tua",1.56,2.09,.55,.85,.123,1.27);
      for(const v of [.31,.8]){b("oak",1.18,1.08,v,.06,1.76,.442);bulat(emas,1.108,1,v,.038)}
      peti(1.54,-.85,.79);batas(1.54,-.85,.86,.71,.92);
      b("oak",1.48,.37,-1.93,.71,.74,.6);
      sil(0xbdb2a0,1.37,.8,-1.94,.18,.12);bulat(0x966243,1.67,.89,-1.94,.118,.18,.117);
      sil(0x886344,1.67,1.05,-1.94,.061,.123);ring(emas,1.78,.987,-1.94,.078);
      batas(1.48,-1.93,.72,.63,1);
      lokal(.739,0,1.04,pi-.32,()=>{
        b("oak",0,.48,0,.54,.1,.53);
        for(const s of [-1,1])for(const u of [-1,1]){
          const h=u<0?1.125:.48;b("tegak",s*.218,h/2,u*.23,.061,h,.062);
        }
        b("oak",0,.99,-.23,.5,.17,.064);batas(0,0,.56,.54,1);
      });
      lokal(-.24,1.69,1.426,pi,()=>{
        jendela(0,0,0,1.42,1.36);
        for(const s of [-1,1])for(let j=0;j<5;j++)bulat(k,s*(.714+j*.051),0,.235,.055,.84,.079);
      });
      cahaya(-1.56,1.21,-1.25,0xffb763,2.65,3.3);
    });
  }
  function sumbing(){
    api(-5.52,2.25,Q,2.81);
    b("anyam",-3.29,.027,2.78,2.15,.027,3.06);kucing();
    for(let i=0;i<10;i++)sil("oak",-5.22+.21*(i%3),.117+.193*Math.floor(i/3),4.15,.11,.91,0,Q);
    b("tua",-5.3,1.16,4.62,.86,.11,1.88);batas(-5.3,4.57,.87,1.84,1.25);
    b("tua",-4.81,2.63,2.06,.091,.083,2.14);
    for(let j=0;j<5;j++)rempah(-4.81,2.59,1.36+j*.35,j<2);
    jendela(-1.34,1.58,-1.99,2.55,1.64);
    for(const x of [-3.16,.5]){b("tua",x,1.59,-1.92,.28,.64,.17);lentera(x,1.75,-1.65)}
    meja(-3.51,-.57);meja(-1.15,2.04);meja(-3.4,5.95);
    cahaya(-1.4,2.19,-1.1,0xffedc2,9,6.8);
    kasir(3.55,6.31,1.94,-Q);
    lokal(3.55,1.19,6.31,-Q,()=>{
      buku(0,0,0);bel(-.793,0,.137);lilin(.847,0,.028);
      for(let j=0;j<3;j++){
        const x=.51+j*.216;sil(0x8a8580,x,.113,-.19,.079,.22);ring(0xbdb2a0,x+.09,.128,-.19,.06);
      }
    });
    bangku(2.7,7.04,.723);
    for(const y of [.65,1.19,1.75,2.29]){
      b("oak",5.45,y,5.73,.61,.095,2.51);
      for(let j=0;j<8;j++)lokal(5.44,y+.049,4.67+j*.288,-Q,()=>botol(0,0,0,j));
    }
    for(const z of [4.54,6.96])b("tegak",5.52,1.31,z,.56,2.62,.09);
    batas(5.52,5.81,.7,2.68,2.7);
    lokal(5.25,1.58,6.6,-Q,()=>{
      sil("oak",0,0,0,.329,.68,Q);
      for(const z of [-.27,.27])ring(besi,0,0,z,.32);
      sil(emas,0,-.15,.413,.034,.209,Q);sil(emas,0,-.17,.476,.037,.15);
    });
    b("oak",4.59,1.93,7.49,1.21,.52,.16);
    for(const x of [4.34,4.83]){ring(emas,x,2.042,7.387,.08);b(emas,x,1.874,7.39,.044,.21,.04);b(emas,x+.03,1.8,7.39,.092,.042,.04)}
    cahaya(3.72,2.03,5.9,0xffc37d,5.9,5.5);
    for(const x of [-4.55,1.82]){
      b("tegak",x,1.37,-1.936,.175,2.72,.18);
      b("tua",x-.29,2.418,-1.929,.135,.913,.162,.79);
    }
    for(const j of [-1.79,.3,2.41,4.51,6.61])b("tua",-1.72,2.756,j,8.32,.17,.187);
    for(const x of [-4.06,-.12,2.49])b("tua",x,2.663,2.8,.21,.18,9.96);
    b("papan",-1.7,2.913,2.8,8.58,.174,10);
    for(const z of [-.1,3.62])b("tegak",2.49,1.345,z,.186,2.69,.226);
    b("papan",4.3,2.91,-1.064,3.46,.18,2.335);
    b("papan",4.3,2.91,6.17,3.46,.18,3.42);
    b("tua",4.3,2.78,4.56,3.53,.25,.19);
    batas(4.26,-1.06,3.51,2.29,2.79);
    for(const z of [-1.72,5.86])b("tua",-5.62,1.34,z,.19,2.7,.18);
    b("tegak",4.24,1.38,-.014,3.4,2.78,.16);
    for(const x of [-3.065,1.62]){
      b("tua",x,2.512,1.66,.125,.542,.125);
      lentera(x,2.05,1.66);
    }
    for(const z of [-.13,3.62])batas(2.51,z,.22,.22,2.8);
    susuran=naik();
    lapis=1;
    galeri=bagian("Galeri",()=>{
      for(const x of [-5.16,-1.62,1.993])lentera(x,4.637,-1.776);
      pagar([2.54,3.94,.081],[3.33,3.94,.081],3);pagar([4.58,3.94,.081],[5.77,3.94,.081],4);
      b("anyam",-1.51,3.017,-1.024,7.42,.023,1.12);
      for(const x of [-5.84,-1.67,2.535]){
        b("plester",x,4.5,2.196,.157,3,4.34);batas(x,2.196,.18,4.34,3);
        b("tegak",x,4.5,.044,.24,3,.225);
      }
      b("plester",-1.65,4.5,4.35,8.48,3,.16);batas(-1.65,4.35,8.48,.16,3);
      kamar.forEach((x,i)=>{
        for(const s of [-1,1]){
          b("plester",x+s*1.366,4.5,.115,1.47,3,.172);
          batas(x+s*1.366,.115,1.47,.172,3);
          b("tegak",x+s*.638,4.11,.071,.135,2.22,.248);
        }
        b("tua",x,5.277,.076,1.46,.155,.25);
        b("plester",x,5.68,.11,1.33,.66,.164);
        batas(x,.105,1.26,.166,2.24,true,i+1);
        pintuKamar.push(bagian("Pintu 0"+(i+1),()=>{
          b("tegak",x,4.1,.11,1.26,2.2,.119);
          for(const y of [3.28,4.85])b(besi,x,y,.026,1.27,.06,.05);
          bulat(emas,x+.45,4,.006,.063);
        }));
        const map=L.canvasTex(256,80,g=>{
          g.fillStyle="#392419";g.fillRect(0,0,256,80);g.fillStyle="#ffdc97";g.font="bold 43px serif";g.textAlign="center";g.fillText("Kamar 0"+(i+1),128,55);
        });
        const m=new T.Mesh(new T.PlaneGeometry(1.27,.4),new T.MeshBasicMaterial({map}));
        m.position.set(x,5.59,-.01);m.rotation.y=pi;lap.g.add(m);
        isiKamar.push(bagian("Kamar 0"+(i+1),()=>ranjang(x,i)));
      });
    });
  }
  function gulung(x,y,z,p=.55){
    sil(0xe0c18b,x,y+.08,z,.081,p,0,Q);
    for(const s of [-1,1])ring(0xa67e4d,x+s*p*.5,y+.08,z,.06,0,Q);
    sil(0x7c4b36,x,y+.08,z,.084,.063,0,Q);
  }
  function aula(){
    for(const s of [-1,1]){
      b("papan",s*3.7,7.62,0,7.83,.211,16.06, -s*.27);
      for(const z of [-7.89,7.89])b("batu",s*3.68,7.58,z,7.46,2.25,.204);
      for(const z of [-7.54,-3.8,0,3.8,7.54]){
        b("tua",s*3.68,7.38,z,7.81,.26,.25,-s*.27);
        b("tua",s*3.83,6.8,z,3.51,.178,.184,s*.29);
        if(s>0)b("tegak",0,7.36,z,.24,2.18,.235);
      }
    }
    batas(-5.5,-6.45,3.38,2.94,2.75);
    b("tegak",-5.5,1.4,-6.45,3.38,2.8,2.94);
    for(const x of [-2.2,1.3])jendela(x,4.74,-7.72,1.18,2.02,true);
    for(const z of [-5.59,-1.87])lokal(-7.13,0,z,Q,()=>jendela(0,2.51,0,1.68,3.06,true));
    cahaya(-5,3.22,-2.66,0xfff4d9,22,8);
    b("hijau",-.54,.021,1.76,3.39,.037,9.78);
    lokal(-6.83,0,2.95,Q,()=>{
      b("oak",0,2.19,0,4.71,1.95,.28);
      for(const y of [1.18,3.18])b("tua",0,y,0,4.98,.14,.419);
      for(let j=0;j<18;j++){
        const x=-2.07+(j%9)*.514,y=1.77+Math.floor(j/9)*.79+r()*.1;
        if(Math.abs(x)<.72)continue;
        b("kertas",x,y,.154,.355+r()*.123,.414+r()*.224,.014,.17-r()*.41);
        bulat(emas,x,y+.15,.184,.022);
      }
      b(0xd0ac74,0,2.15,.157,1.42,1,.021);
      rinci(-6.83,2.95,()=>{for(let j=0;j<22;j++){
        const x=j*.055-.61;
        b(0x714733,x,2.14+.191*Math.sin(9*x),.176,.081,.027,.02,Math.cos(9*x));
        if(j%6===0)b(0x774332,x,2.39,.18,.056,.056,.02,.77);
      }});
      for(const s of [-1,1]){
        b("hijau",s*1.72,4.53,0,1.08,2.12,.121);
        b("tua",s*1.72,5.64,0,1.37,.09,.177);
        b(0xbaa572,s*1.72,4.46,.091,.591,.591,.028,pi/4);
        b(0x666442,s*1.72,4.46,.123,.453,.453,.029,pi/4);
      }
      // Tengkorak dengan rongga mata, taring dan tanduk melengkung.
      b("tua",0,4.41,0,1.13,1.31,.26);
      bulat(0xd2bb90,0,4.48,.35,.474,.537,.422);
      bulat(putih,0,4.16,.65,.314,.249,.312);
      for(const s of [-1,1]){
        bulat(0x291f17,s*.237,4.524,.696,.137,.125,.064,-s*.28);
        bulat(0x413229,s*.094,4.226,.941,.061,.043,.026);
        bulat(putih,s*.223,3.97,.79,.059,.182,.068,s*.24);
        for(let i=0;i<9;i++){
          const t=i/8;
          bulat(0xbfa27a,s*(.319+.365*Math.sin(t*1.927)),4.672+t*.656,.369-.117*t,.15-.131*t,.174-.076*t,.145-.11*t,-s*(1.02-t*1.5));
        }
      }
    });
    kasir(-4.35,2.96,5.07,Q);
    lokal(-4.35,1.19,2.96,Q,()=>{
      buku(0,0,0);bel(.74,0,.115);
      for(let i=0;i<3;i++)gulung(-1.87,i===2?.145:0,i===2?0:i*.177-.089);
      gulung(1.66,0,0);
      sil(besi,-.76,.091,0,.096,.173);
      garis(0xe8d9ba,[-.76,.143,0],[-.96,.57,0],.023);
      bulat(putih,-.913,.469,0,.062,.214,.021,.432);
    });
    b("papan",0,2.904,-6.46,14.48,.192,2.98);
    b("tua",0,2.77,-5.061,14.52,.265,.222);
    for(const x of [-3.88,2.61,6.18]){
      b("tegak",x,1.45,-5.144,.242,2.91,.257);
      batas(x,-5.14,.26,.26,2.92);
    }
    pagar([-3.99,3.94,-5.081],[6.91,3.94,-5.081],32);
    pagar([-7,3.94,-5.081],[-5.95,3.94,-5.081],3);
    susuran=naik();
    api(-.61,-7.25,0,2.84);
    geo.pelengkung=new T.ExtrudeGeometry(L.archShape(1.55,1.39),{depth:.13,bevelEnabled:false});
    buat("tegak","pelengkung",M(4.22,0,-7.73));
    for(const s of [-1,1])b("tua",4.22+s*.815,.772,-7.67,.141,1.55,.215);
    for(const y of [.26,1.27])b(besi,4.22,y,-7.565,1.57,.081,.051);
    ring(emas,4.68,1.06,-7.481,.095);
    for(const z of [-2.58,1.81]){
      const y=4.32;
      ring(besi,0,y,z,1.022,Q);ring(besi,0,y-.087,z,1.02,Q);
      for(let i=0;i<10;i++){
        const a=i*pi/5,x=Math.cos(a),u=Math.sin(a);
        lilin(x,y+.031,z+u);
        if(i%2===0){
          for(let j=0;j<14;j++){
            const t=j/14;ring(besi,x*(1-t),y+.166+t*1.665,z+u*(1-t),.086,0,j%2?Q:0);
          }
        }
      }
      sil(besi,0,6.123,z,.043,.547);
      cahaya(0,y+.26,z,0xffcd88,17,7);
      b("oak",4.35,.81,z,3.95,.144,1.12);batas(4.35,z,3.95,1.17,.92,false);
      teduh(4.35,z,6.5,3.1);
      for(const s of [-1,1]){
        b("tegak",4.35+s*1.57,.4,z,.215,.8,.87);
        b("oak",4.35,.455,z+s*.981,3.77,.137,.416);
        for(const a of [-1,1])b("tua",4.35+a*1.43,.207,z+s*.981,.22,.41,.32);
        batas(4.35,z+s*.981,3.77,.42,.56,false);
      }
      lilin(3.63,.89,z);
    }
  }
  function bekal(){
    function karung(x,z){
      bulat(0x9f7f57,x,.335,z,.365,.358,.323,.16);
      bulat(0xb28b61,x-.065,.79,z,.178,.103,.134);
      ring(0x563c29,x-.061,.693,z,.18,Q);
      for(let j=-2;j<=2;j++)bulat(0x96724f,x+j*.079,.564,z+.213,.063,.206,.073,j*.24);
      teduh(x,z,1.41,1.27);batas(x,z,.64,.61,.79,false);
    }
    function tas(x,y,z){
      ring(0x6e4125,x,y+.421,z,.164);
      for(const s of [-1,1])bulat(0x714325,x+s*.279,y,z,.128,.356,.164);
      b("tua",x,y,z,.646,.758,.27);b("oak",x,y+.155,z+.13,.687,.404,.146);
      for(const s of [-1,1]){
        b(0x603523,x+s*.18,y-.014,z+.174,.07,.67,.106);
        b(emas,x+s*.18,y-.022,z+.23,.102,.104,.025);
        b(0x442811,x+s*.18,y-.022,z+.25,.071,.061,.023);
        b("oak",x+s*.371,y-.127,z,.135,.414,.216);
      }
    }
    function rak(x,z,rot){
      lokal(x,0,z,rot,()=>{
        b("tegak",0,1.43,-.29,4.83,2.86,.106);
        for(const u of [-2.4,.67,2.4])b("tua",u,1.44,0,.124,2.88,.667);
        for(let i=0;i<5;i++){
          const y=.32+i*.52;
          b("oak",0,y,0,4.97,.107,.68);
          if(i===1||i===3){
            for(let j=0;j<9;j++)botol(-2.14+.309*j,y+.054,.09+r()*.09,j+i);
          }else{
            for(let j=0;j<6;j++){
              const u=-1.89+(j%3)*.79,v=y+.138+Math.floor(j/3)*.162;
              if(j%3===2){
                b(0x5e5546,u,v,.03,.631,.154,.413);
                b(emas,u,v,.25,.073,.061,.047);
              }else gulung(u,v-.08,.136,.65);
            }
          }
          for(let j=0;j<10;j++)sil(j%3?putih:0xc19b67,.984+j%5*.27,y+.16+Math.floor(j/5)*.18,.052,.091,.473,Q);
        }
        b("tua",0,2.913,0,5.01,.132,.727);
      b("tua",0,3.489,.508,5.01,.142,.175);
        for(const u of [-1.74,-.639])tas(u,2.756,.614);
        for(let i=0;i<6;i++)ring(0xa47c4b,.49,2.61,.53+i*.029,.332-i*.011);
        for(const u of [-1.74,-.639,.49,1.55])garis(besi,[u,3.65,.512],[u,2.925,.512],.028);
        lentera(1.55,2.682,.545);
        bulat(0x86512e,2.08,2.61,.518,.136,.197,.11);
        sil(0x8e5e3d,2.08,2.825,.518,.056,.116);
        ring(0xa68158,2.08,2.982,.49,.142);
        ring(emas,-2.413,1.961,.46,.209);sil(putih,-2.413,1.96,.432,.198,.041,Q);
        for(let j=0;j<8;j++){
          const a=j*pi/4;
          b(besi,-2.413+.15*Math.sin(a),1.96+.15*Math.cos(a),.462,.015,.061,.015,-a);
        }
        b(0x974830,-2.413,1.96,.487,.027,.31,.015,-.53);
        batas(0,0,4.97,.849,3);
      });
    }
    rak(5.84,1.23,-Q);
    lokal(7.13,0,-2.97,-Q,()=>{
      jendela(0,1.893,0,1.697,2.13);
      for(const s of [-1,1])b("batu",s*1.195,1.75,.175,.55,2.76,.64);
      b("batu",0,.421,.18,2.69,.839,.66);
      for(let i=0;i<4;i++)sil(0xc3a673,1.47+i*.13,.618,.684,.085,1.27,0,i*.09);
    });
    tong(5.38,-2.227);tong(4.57,-2.811);batas(4.99,-2.53,1.657,1.36,1.02);
    karung(5.87,-3.776);karung(4.95,-3.53);
    kasir(2.96,1.06,4.27,-Q);
    lokal(2.96,1.19,1.06,-Q,()=>{
      buku(.955,0,-.093);
      const u=-1.18;
      for(const y of [.046,.093,.649,.962])sil(emas,u,y,0,y<.1?.217:.068,.052);
      sil(emas,u,.522,0,.029,.949);
      bulat(emas,u,1.047,0,.063,.099,.063);
      b(emas,u,.883,0,1.158,.04,.04,.047);
      for(const s of [-1,1]){
        const x=u+s*.527,y=.357+s*.025;
        sil(emas,x,y,0,.219,.033);ring(emas,x,y+.021,0,.215,Q);
        for(let j=0;j<3;j++){
          const a=j*pi*2/3;
          garis(emas,[x,y+.515,0],[x+Math.sin(a)*.212,y,Math.cos(a)*.212],.011);
        }
      }
      rinci(2.96,1.06,()=>{for(let i=0;i<42;i++){
        const x=i<21?-.48+r()*.894:i<32?-.44:.213;
        const y=i<21?.013:i<32?(i-20)*.024:(i-31)*.024;
        sil(i%3?0xe4af44:0xbfc1b9,x,y,i<21?r()*.462-.13:-.19,.06,.021);
      }});
      botol(1.64,0,.068,1);lilin(1.908,0,-.136);
    });
    karung(1.97,-.81);karung(1.888,-.168);
    peti(2.02,2.526,.95);batas(2.02,2.526,.96,.71,.96);
    api(3.71,7.265,pi,3.66);
    b("tua",3.77,3.2,6.44,2.49,.18,.17);
    for(const x of [2.7,4.81])b(besi,x,3.48,6.44,.049,.64,.05);
    for(let j=0;j<6;j++)rempah(2.9+j*.347,3.13,6.44,j===2);
    b(besi,1.762,2.474,7.528,.073,.078,.403);
    tenda(1.762,7.351,2.469,0x6e4733);
    peti(1.771,6.749,.91);batas(1.771,6.749,1,.74,1);
    b("ubin",0,.008,6.24,3.06,.019,2.788);
    for(const x of [-2.2,-5.9])b("tegak",x,3.53,6.77,.12,.65,.121);
    b("tua",-3.97,3.221,6.771,4.81,.147,.181);
    for(let i=0;i<2;i++){
      tenda(-2.183-i*.641,6.76,3.018,i?0x444f32:0x684433);
      const x=-3.81-i*.39;
      sil(0x3d2b22,x,2.871,6.665,.126,.644);
      bulat(0x412e22,x,2.59,6.559,.156,.139,.248);
      sil(0x956741,x,2.925,6.665,.139,.076);
    }
    for(const s of [-1,1]){
      lokal(-2.771+s*.536,0,5.72,.22*s,()=>{
        b("oak",0,.96,0,.084,1.957,.08,s*.15);
        const u=-s*.113;
        if(s===1){
          for(const a of [-1,1])bulat(0x77766c,u+a*.187,1.706,0,.106,.299,.057,-a*.369);
        }else for(let i=-4;i<=4;i++)bulat(0x918f85,u+i*.093,1.64-i*i*.01,0,.109,.082-.011*Math.abs(i),.052,-i*.189);
      });
    }
    tong(-2.051,6.84);peti(-3.419,5.238,1.17);peti(-4.77,5.43,1.29);
    batas(-3.51,5.99,4.16,2.54,2);
    for(let x=-4;x<=4;x+=4){
      sil(besi,x,3.156,.076,.019,.967);lentera(x,2.544,.076);
    }
    for(const z of [-5.08,.528,3.711])lokal(-7.1,0,z,Q,()=>jendela(0,1.83,0,1.68,2.058));
    jendela(0,1.76,-7.72,2.41,2.07);
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){tong(s*(2.94+j*.96),-6.77);peti(s*(2.94+j*.96),-5.92)}
      batas(s*3.89,-6.36,3.01,1.92,1.03);
    }
    cahaya(4.258,2.316,-2.3,0xffe3b3,11,6.5);
    cahaya(2.63,2.487,1.347,0xffca84,7,6.27);
    cahaya(-3.592,2.519,.02,0xffdb91,12,8);
  }
  let galeri,susuran;
  const detail=[];
  function rinci(x,z,fn){
    const dekat=bagian("Detail",fn);
    detail.push({dekat,x:cx+x,z});
  }
  bagian("Dasar",()=>{
    selubung();
    if(hotel)sumbing();else if(guild)aula();else bekal();
  });
  for(const {b:batch,g,inst} of koleksi){
    batch.finish(g);
    for(const [id,{bentuk,list}] of inst){
      const m=new T.InstancedMesh(geo[bentuk],id.endsWith("cahaya")?new T.MeshBasicMaterial():L.lam({}),list.length);
      list.forEach(([mat,c],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,c)});
      m.receiveShadow=true;g.add(m);
    }
    for(const m of g.children)cahayaRuang(m.material||{});
  }
  return {group,boxes,circles:[],update(t){for(const f of anim)f(t)},
    pandang(p,tingkat,no){
      for(const q of detail){
        const batas=(hemat?7:11)+(q.dekat.visible?.65:0);
        q.dekat.visible=(p.x-q.x)**2+(p.z-q.z)**2<batas*batas;
      }
      if(susuran)for(const m of susuran.children){
        const bening=tingkat.tangga;
        m.material.transparent=bening;m.material.opacity=bening?.25:1;m.material.depthWrite=!bening;
      }
      if(!hotel)return;
      galeri.visible=tingkat.atas||tingkat.tangga;
      for(let i=0;i<2;i++){
        pintuKamar[i].visible=no!==i+1;
        isiKamar[i].visible=no===i+1&&tingkat.atas;
      }
    }
  };
}
