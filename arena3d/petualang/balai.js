// Fasad saja. Sumbu +Z menghadap alun-alun, origin di tengah bangunan.
import * as T from "three";
import {rng,canvasTex,M4,V3} from "../lib.js";

const {PI,sin,cos}=Math;
const kedua=[-1,1];
function panji(g){
  const garis=(warna,w,...p)=>{
    g.strokeStyle=warna;g.lineWidth=w;g.beginPath();
    for(const [x,y] of p)g.lineTo(x,y);g.stroke();
  };
  g.fillStyle="#124442";g.beginPath();g.moveTo(0,0);g.lineTo(256,0);
  g.lineTo(256,410);g.lineTo(128,507);g.lineTo(0,410);g.fill();
  for(const d of [10,21])garis("#edbd67",d===10?6:2,[d,0],[d,410-d/2],[128,507-d],[256-d,410-d/2],[256-d,0]);
  for(const s of kedua){
    g.save();g.translate(128,240);g.scale(s,1);
    garis("#ecbd65",4,[0,111],[50,77],[78,35],[82,-30]);
    for(let i=0;i<6;i++){
      g.fillStyle="#ebc770";g.beginPath();
      g.ellipse(33+sin(i*.35)*50,82-i*25,8,19,-.8+i*.08,0,PI*2);g.fill();
    }
    g.rotate(.61);g.fillStyle="#e8ba60";g.fillRect(-5,56,10,60);g.fillRect(-25,64,50,8);
    g.fillStyle="#fff0c6";g.beginPath();g.moveTo(-9,63);g.lineTo(-9,-88);g.lineTo(0,-120);g.lineTo(9,-88);g.lineTo(9,63);g.fill();g.restore();
  }
  for(const y of [81,408]){
    g.fillStyle="#f9d580";g.beginPath();g.moveTo(128,y-32);g.lineTo(140,y);
    g.lineTo(128,y+32);g.lineTo(116,y);g.fill();
  }
  for(let x=0;x<256;x++){
    g.fillStyle="rgba(0,0,0,"+(.17+.14*sin(x*.108)+.03*cos(x*.45))+")";g.fillRect(x,0,1,393);
  }
}
function vitrail(g){
  const fill=g.createRadialGradient(125,308,10,125,308,320);
  fill.addColorStop(0,"#ffe4a1");fill.addColorStop(.67,"#ec9746");fill.addColorStop(1,"#a94917");
  g.fillStyle=fill;g.fillRect(0,0,256,512);
  g.lineWidth=5;g.strokeStyle="#522c14";
  for(let i=-9;i<10;i++)for(const s of kedua){
    g.beginPath();g.moveTo(0,i*90+125);g.lineTo(256,i*90+125+s*333);g.stroke();
  }
}
function luntur(g){
  const r=rng(5187);
  g.fillStyle="#cbb58f";g.fillRect(0,0,512,512);
  for(let i=0;i<115;i++){
    const x=r()*512,h=r()**3*466;
    const drip=g.createLinearGradient(x,0,x,h+1);
    drip.addColorStop(0,"#36270fb0");drip.addColorStop(1,"#65431200");
    g.fillStyle=drip;g.fillRect(x,0,r()*14,h);
  }
  for(let j=0;j<3;j++){
    let x=r()*512;
    g.strokeStyle="#3d230d88";g.lineWidth=1.7;g.beginPath();g.moveTo(x,0);
    for(let i=1;i<18;i++)g.lineTo(x+=r()*18-9,i*7);g.stroke();
  }
  for(let i=0;i<17000;i++){
    g.fillStyle=i%2?"#fffdd025":"#4322131f";g.fillRect(r()*512,r()*512,r()*6,1+r()*5);
  }
}
export function balai({box,sil,lokal,nama,lampu,tong,bahanAktif,asal,group,gerak,eye,hemat}){
  const r=rng(4647),tile=[],ivy=[];
  const mat=(w,h,draw,opt={})=>{
    const map=canvasTex(w,h,draw);
    return new T.MeshLambertMaterial({map,side:T.DoubleSide,...opt});
  };
  // Tekstur khusus digabung per bahan bersama geometri desa.
  const kapur=bahanAktif("kapurBalai",()=>mat(512,512,luntur));
  const kain=bahanAktif("panjiBalai",()=>mat(256,512,panji,{alphaTest:.5}));
  const kaca=bahanAktif("kacaBalai",()=>{
    const m=mat(256,512,vitrail);
    m.emissiveMap=m.map;m.emissive.setHex(0xffd19a);m.emissiveIntensity=.81;return m;
  });
  const v=(x,y,z)=>V3(x,y,z).applyMatrix4(asal());
  const garis=(k,x,y,u,w,z,t,d=t)=>box(k,(x+u)/2,(y+w)/2,z,Math.hypot(u-x,w-y)+.025,t,d,Math.atan2(w-y,u-x));
  function atap(x,b,top,R,front,back){
    const dy=top-b,dep=front-back,th=Math.atan2(dy,R),len=Math.hypot(dy,R);
    const cols=Math.ceil(dep/.345),rows=Math.ceil(len/.38),dl=len/rows,dd=dep/cols;
    for(const s of kedua){
      const a=-s*th;
      box("sabak",x+s*R/2,(b+top)/2,front-dep/2,len+.22,.17,dep,a);
      for(const z of [front,back]){
        garis("rangka",x,top+.09,x+s*R,b+.09,z,.25,.27);
        garis("kayu",x,top+.15,x+s*R,b+.15,z+.148,.066,.045);
      }
      box("rangka",x+s*R,b,front-dep/2,.18,.23,dep+.14);
      for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
        const q=(i+.5)/rows,z=back+(j+.5+.17*(i%2))*dd;
        const moss=Math.sin(z*1.38+q)+Math.cos(q*11)+r()*.65>2.07;
        tile.push([asal().clone().multiply(M4(x+s*(q*R+.106*sin(th)),top-q*dy+.11*cos(th)+r()*.024,z,
          .035*r(),0,a+s*(.10+r()*.052),dl*1.12,1,dd*.992)),
          new T.Color(moss?0x62643b:0x48515c).multiplyScalar(.64+r()*.81)]);
      }
    }
    box("rangka",x,top+.12,front-dep/2,.25,.24,dep+.52);
    box("emas",x,top+.38,front,.07,.55,.07,PI/4);
    box("emas",x,top+.38,front,.07,.55,.07,-PI/4);
  }
  // Sayap pendek mengapit aula tinggi, masing-masing dengan gevel sendiri.
  for(const [x,radius,eave,peak,f] of [[0,2.42,6.94,10.63,5.18],[-3.69,1.39,5.64,7.72,4.76],[3.69,1.39,5.64,7.72,4.76]]){
    box("kapurBalai",x,(eave+3)/2,0,radius*2,eave-3,(f-.17)*2);
    for(const s of kedua){
      const z=s*(f-.17);
      kapur.tri(v(x-radius,eave,z),v(x+radius,eave,z),v(x,peak,z),[0,0],[1,0],[.5,1]);
      for(const y of [3.08,eave])box("rangka",x,y,z,radius*2+.15,.22,.28);
      for(const k of kedua){
        const a=x+k*(radius-.11);
        box("rangka",a,(eave+3)/2,z,.19,eave-3,.28);
        garis("rangka",a,eave,x+k*radius*.51,eave+(peak-eave)*.45,z,.148,.22);
        box("rangka",x+k*radius*.52,eave+(peak-eave)*.22,z,.12,(peak-eave)*.49,.23);
        garis("rangka",a,3.19,a-k*.63,3.96,z,.14,.25);
        if(!x)garis("rangka",a,eave,a-k*.72,eave-.84,z,.15,.26);
        if(x)garis("rangka",x,eave+.14,a,eave+.79,z,.13,.24);
      }
      box("rangka",x,(eave+peak)/2,z,.185,peak-eave,.25);
    }
    atap(x,eave-.23,peak+.14,radius+.38,f+.27,-f-.1);
  }
  box("batu",0,1.52,0,10,3.05,9);
  for(const s of kedua){
    for(let j=-2;j<=2;j++)box("rangka",s*5.08,4.28,j*2.18,.21,2.75,.23);
    for(const h of [.21,2.86,5.5])box("rangka",0,h,0,10.49,.24,9.45);
    for(let j=0;j<8;j++)box("batu",s*4.86,j*.364+.18,4.46,.46+(j%2)*.22,.353,.3);
  }
  box("batu",3.47,7.53,-2.3,.98,4.07,.91);
  for(const y of [8.75,9.43])box("batu",3.47,y,-2.3,1.22,.22,1.15);
  for(const u of [3.22,3.72])sil("arang",u,9.76,-2.3,.19,.48);
  // Daun pintu dan jendela lengkung dengan kusen bertingkat.
  function busur(x,y,z,width,h,door=false,shutters=true){
    const rad=width/2,n=12,base=y+h;
    const panel=door?bahanAktif("kayu"):kaca;
    panel.quad(v(x-rad,y,z),v(x+rad,y,z),v(x+rad,base,z),v(x-rad,base,z),[0,0],[1,0],[1,.71],[0,.71]);
    for(let j=0;j<n;j++){
      const a=j*PI/n,b=(j+1)*PI/n;
      const tepi=u=>v(x+rad*cos(u),base+rad*sin(u),z);
      const uv=u=>[.5+.5*cos(u),.71+.29*sin(u)];
      panel.tri(v(x,base,z),tepi(a),tepi(b),[.5,.71],uv(a),uv(b));
      for(const [k,d,t] of [["rangka",.024,.095],[door?"batu":"kayu",door ? .18:.10,door ? .26:.09]]){
        const q=(a+b)/2;
        box(k,x+(rad+d)*cos(q),base+(rad+d)*sin(q),z+.06,t,(rad+d)*PI/n*.983,door ? .275:.18,q);
      }
    }
    for(const s of kedua){
      box("rangka",x+s*(rad+.071),y+h/2,z+.065,.18,h+.05,.24);
      if(door){
        for(let j=0;j<5;j++)box("batu",x+s*(rad+.207),y+(j+.5)*h/5,z+.067,.24,h/5-.009,.34);
        for(const a of [.45,1.31])box("besi",x+s*.525,y+a,z+.039,.63,.09,.085);
        box("emas",x+s*.183,y+.92,z+.055,.072,.24,.08);
      }else if(shutters){
        const a=x+s*(rad+.322);
        box("kayu",a,y+h/2,z,.31,h,.095);
        for(const q of [.18,.82])box("besi",a,y+h*q,z+.065,.32,.046,.045);
      }
    }
    box("rangka",x,y+h/2+rad/2,z+.041,.058,h+rad,.079);
    if(!door){
      box("rangka",x,base,z+.037,width,.069,.091);
      box("kayu",x,y-.068,z+.12,width+.52,.136,.4);
    }
  }
  busur(0,.105,4.67,1.77,1.72,true);
  for(const s of kedua){
    busur(3.6*s,1.09,4.55,1.02,1.02);
    busur(3.69*s,3.54,4.65,1,1.03);
    busur(s*.67,4.36,5.055,.84,1.43,false,false);
    lokal(s*5.12,0,0,s*PI/2,()=>{
      for(const u of [-3.24,-1.08,1.08,3.24]){
        busur(u,1,0,.92,.98);busur(u,3.54,0,.9,1);
      }
    });
    box("emas",s*1.81,6.73,5.43,1.21,.063,.08);
    box("rangka",s*1.81,6.73,5.22,.09,.1,.55);
    for(let i=0;i<12;i++){
      const p=i=>v(s*1.81+(i-6)*.081,3.82,5.406+.045*sin(i*1.4));
      const a=p(i),b=p(i+1),d=V3(0,2.9,0);
      kain.quad(a,b,b.clone().add(d),a.clone().add(d),[i/12,0],[(i+1)/12,0],[(i+1)/12,1],[i/12,1]);
    }
  }
  // Jendela mawar dengan roda kuningan di puncak.
  for(let j=0;j<24;j++){
    const a=j*PI/12,b=(j+1)*PI/12;
    const pt=t=>v(cos(t)*.796,8.22+sin(t)*.796,5.21);
    const uv=t=>[.5+.49*cos(t),.5+.245*sin(t)];
    kaca.tri(v(0,8.22,5.21),pt(a),pt(b),[.5,.5],uv(a),uv(b));
    for(const [q,t,k] of [[.87,.16,"rangka"],[.76,.041,"emas"]])
      garis(k,q*cos(a),8.22+q*sin(a),q*cos(b),8.22+q*sin(b),5.25,t,.13);
    if(j%3===0)garis("rangka",0,8.22,.77*cos(a),8.22+.77*sin(a),5.26,.067);
  }
  box("emas",0,8.22,5.33,.26,.26,.075,PI/4);
  // Serambi rendah, tetap rata dengan titik interaksi lama.
  for(let j=0;j<3;j++)box("batu",0,.048+j*.041,5.63,4.41-j*.39,.064,2.94-j*.49);
  for(const s of kedua){
    box("rangka",s*2.1,1.48,6.25,.245,2.88,.25);
    for(const h of [.29,2.8])box("batu",s*2.1,h,6.25,.39,.36,.396);
    garis("rangka",s*2.1,2.13,s*1.38,2.94,6.25,.18);
    lampu(s*1.515,2.057,5.13);
    box("besi",s*1.515,2.45,4.82,.063,.07,.73);
  }
  box("rangka",0,3.07,6.24,4.65,.25,.23);
  box("sabak",0,3.425,5.74,4.94,.2,2.35,0,.32);
  nama("BALAI GUILD",0,2.93,6.97,3.08);
  tong(-4.05,5.18);box("peti",-3.07,.42,5.12,.84,.84,.84);
  // Tumpukan kayu pendek di atas peti, tidak memperluas tapak.
  const log=new T.CylinderGeometry(.09,.105,.58,7);
  for(let j=0;j<6;j++){
    const row=j<3?0:j<5?1:2;
    const x=-3.3+(j-(row===0?0:row===1?3:5))*.216+row*.105;
    bahanAktif("kayu").geo(log,asal().clone().multiply(M4(x,.958+row*.185,5.16+r()*.06,PI/2,.10*r())),.52);
  }
  // Cahaya kaca dan lampu serambi, satu batch aditif tanpa lampu tambahan.
  const haze=canvasTex(64,64,g=>{
    const k=g.createRadialGradient(32,32,0,32,32,32);
    k.addColorStop(0,"#ffba63ed");k.addColorStop(.29,"#ff85265d");
    k.addColorStop(.63,"#fd6c2318");k.addColorStop(1,"#ef671700");
    g.fillStyle=k;g.fillRect(0,0,64,64);
  });
  const halos=[];
  for(const s of kedua){
    halos.push(M4(s*1.515,2.08,5.34,0,0,0,1.92,2.31,1),
      M4(s*1.515,1.93,4.742,0,0,0,2.94,3.31,1),
      M4(s*1.28,.169,5.78,-PI/2,0,0,2.67,2.04,1),
      M4(s*3.69,4.31,4.9,0,0,0,2.78,2.98,1),
      M4(s*.67,5.19,5.22,0,0,0,2.04,3,1));
  }
  halos.push(M4(0,8.22,5.39,0,0,0,3.25,3.25,1));
  const glow=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:haze,opacity:.56,blending:T.AdditiveBlending,depthWrite:false,transparent:true
  }),halos.length);
  halos.forEach((m,i)=>glow.setMatrixAt(i,asal().clone().multiply(m)));
  glow.name="Pijar Balai";glow.renderOrder=3;group.add(glow);
  // Daun rambat yang menggantung di sisi teras dan sambungan fasad.
  for(const s of kedua)for(const [a,b,z,n] of [[4.88,5.43,4.87,34],[2.63,3.08,4.89,24],[4.83,2.96,4.76,32],[2.55,6.85,5.29,23]]){
    for(let j=0;j<6;j++){
      const len=n*(.3+.7*r()),offset=r()*.41;
      for(let i=0;i<len;i++){
        const x=s*(a-offset+.16*sin(i*.34+j)+r()*.19);
        const size=.084+r()*.119;
        ivy.push([asal().clone().multiply(M4(x,b-i*.088,z+r()*.102,r()*.87-.58,r()-.5,r()*1.56-.78,size)),
          new T.Color(i%3?0x4c602d:0x758039).multiplyScalar(.56+r()*.69)]);
      }
    }
  }
  function instances(name,list,points,index){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(points,3));geo.setIndex(index);geo.computeVertexNormals();
    const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide}),list.length);
    mesh.receiveShadow=true;mesh.name=name;
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});group.add(mesh);
    return mesh;
  }
  const slate=instances("Sabak Balai",tile,[-.5,0,-.5,-.5,.032,0,-.5,0,.5,.45,0,-.5,.54,.036,0,.45,0,.5],
    [0,1,3,1,4,3,1,2,4,2,5,4]);
  const vines=instances("Sulur Balai",ivy,[0,-.64,0,.54,.14,0,.21,.47,-.11,0,.32,.16,-.24,.45,-.1,-.5,.19,0],
    [0,1,3,1,2,3,0,3,5,3,4,5]);
  gerak.push(()=>{
    const d=Math.hypot(eye.x+8,eye.z+12);
    glow.visible=d<36;
    slate.visible=d<(hemat?27:47);vines.visible=d<(hemat?23:38);
  });
}
