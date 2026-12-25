// Lapisan permanen untuk siluet jauh, jalur dan air. Detail dekat menyusul per sel.
import * as T from "three";
import {rng,canvasTex,noise,M4} from "../lib.js";
import {tinggi,jarakJalan,danau,jurang} from "./medan.js";
const {sin,cos,PI}=Math, TAU=PI*2;
const batu=new T.DodecahedronGeometry(1), kayu=new T.CylinderGeometry(.62,1,1,7),
      kotak=new T.BoxGeometry(), daun=new T.PlaneGeometry(1,1);
const angin={value:0};
function bahanDaun() {
  // Gerombol daun di tepi mahkota. Transparansi dipotong agar urutan gambar tetap benar.
  const random=rng(918);
  const map=canvasTex(256,256,c=>{
    for(let i=0;i<1250;i++){
      const a=random()*TAU,d=Math.sqrt(random())*116;
      const b=129+random()*95+(1-sin(a))*14;
      c.fillStyle="rgb("+b+","+b+","+b+")";
      c.beginPath();c.ellipse(128+d*cos(a),128+d*sin(a),5+random()*8,4+random()*4,a,0,TAU);c.fill();
    }
  });
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.4,map});
  mat.userData.keep=true;
  return mat;
}
let tajuk;
function kelompok(group) {
  const p=new Map();
  function tambah(g,c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
    if(!p.has(g))p.set(g,[]);
    p.get(g).push([M4(x,y,z,rx,ry,rz,w,h,d),c]);
  }
  function selesai(){
    for(const [g,data] of p){
      const mat=g===daun?(tajuk??=bahanDaun()):new T.MeshLambertMaterial();
      const o=new T.InstancedMesh(g.clone(),mat,data.length);
      data.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,new T.Color(c));});
      o.receiveShadow=true;o.castShadow=g!==daun;group.add(o);
    }
  }
  return {tambah,selesai};
}

function permukaan(group) {
  // Kisi dua meter. Sel lama memakai lapisan lantai sendiri.
  const r=rng(7721), tint=new T.Color(), tanah=new T.Color(0x9e8565);
  const map=canvasTex(512,512,(c,w,h)=>{
    c.fillStyle="#e4e4e4";c.fillRect(0,0,w,h);
    noise(c,w,h,36000,.2,false);noise(c,w,h,27000,.3);
    for(let i=0;i<9500;i++){
      const x=r()*w,y=r()*h;c.strokeStyle=i%3?"#352f1b28":"#fffdea55";
      c.beginPath();c.moveTo(x,y);c.lineTo(x+5*r(),y-r()*8);c.stroke();
    }
  });
  const mat=new T.MeshLambertMaterial({map,vertexColors:true});
  for(let a=-4;a<=3;a+=2)for(let b=-4;b<=3;b+=2){
    const n=48, geo=new T.PlaneGeometry(96,96,n,n).rotateX(-PI/2);
    const pos=geo.attributes.position,col=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)+48*a+24,z=pos.getZ(i)+48*b+24;
      const old=Math.abs(x)<=24 && z>=-168 && z<=120;
      const h=tinggi(x,z),d=jarakJalan(x,z);
      pos.setY(i,h-(old ? .085:.022));
      geo.attributes.uv.setXY(i,x/9,z/9);
      tint.set(z<-75 && x<-65?0x566240:z>76 && x<74 && x>-90?0x969349:0x7b7d53);
      tint.lerp(tanah,Math.max(0,Math.min(1,(2.76-d)*.64)));
      if(danau(x,z)<1.08 || jurang(x,z)<1.22)tint.set(0x675d4b);
      tint.multiplyScalar(.85+.17*sin(x*.19+sin(z*.1))+.12*cos(z*.43+x*.13)+.25*r());
      col.push(tint.r,tint.g,tint.b);
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(col,3));geo.computeVertexNormals();
    const m=new T.Mesh(geo,mat);m.receiveShadow=true;
    m.position.set(48*a+24,0,48*b+24); group.add(m);
  }
}
function gunung(group){
  // Sambungkan pinggir lereng ke kaki pegunungan di luar batas.
  for(const s of [-1,1])for(const swap of [true,false]){
    const g=new T.PlaneGeometry(1,1,192,2),p=g.attributes.position;
    for(let i=0;i<=192;i++)for(let j=0;j<=2;j++){
      const a=-216+i*2,b=-24+192*s,x=swap?a:b,z=swap?b:a;
      p.setXYZ(j*193+i,(x+24)*(1+j*.082)-24,tinggi(x,z)-.022+j*(j===1?1:-6),(z+24)*(1+j*.082)-24);
    }
    g.computeVertexNormals();
    group.add(new T.Mesh(g,new T.MeshLambertMaterial({color:0x666846,side:T.DoubleSide})));
  }
  const r=rng(807);
  for(let k=0;k<4;k++){
    const n=240,m=9,g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position,cols=[];
    const warna=new T.Color([0x4b5947,0x56665e,0x687577,0x899397][k]);
    for(let i=0;i<=n;i++){
      const a=i*TAU/n, tepi=192/Math.max(Math.abs(cos(a)),Math.abs(sin(a)));
      const y=(23+24*k)*(1+.28*sin(a*7+k)+.14*sin(a*19-k)+.23*r());
      for(let j=0;j<=m;j++){
        const t=j/m,d=tepi+3+48*k+t*(45+22*k)+sin(a*19)*t*11;
        p.setXYZ(j*(n+1)+i,-24+cos(a)*d,-7+y*t**1.8*(.86+.14*r()),-24+sin(a)*d);
        const c=warna.clone().multiplyScalar(.8+.42*r()+t*.42);
        cols[3*(j*(n+1)+i)]=c.r;cols[3*(j*(n+1)+i)+1]=c.g;cols[3*(j*(n+1)+i)+2]=c.b;
      }
    }
    for(let j=0;j<=m;j++){
      const i=j*(n+1);p.setXYZ(i+n,p.getX(i),p.getY(i),p.getZ(i));
    }
    g.setAttribute("color",new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
    group.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false,
      emissive: new T.Color(0x9eabb0).multiplyScalar(.34+.17*k),color:0x868686})));
  }
}
function air(group) {
  const m=new T.Mesh(new T.CircleGeometry(1,96),new T.MeshPhongMaterial({color:0x597b79,specular:0x889ea0,shininess:13}));
  m.rotation.x=-PI/2;m.scale.set(32,62,1);m.position.set(112,-2.48,5);group.add(m);
  const r=rng(762), riak=new T.InstancedMesh(kotak.clone(),new T.MeshBasicMaterial({color:0xb9ccbf,transparent:true,opacity:.34}),540);
  for(let i=0;i<540;i++){
    const a=r()*TAU,d=Math.sqrt(r())*.92;
    riak.setMatrixAt(i,M4(112+32*cos(a)*d,-2.46,5+62*sin(a)*d,0,r()*.17,0,.2+1.9*r(),.01,.055));
  }
  group.add(riak);
  // Jembatan tiga lengkung, jalan melintas dari barat ke timur.
  const {tambah:add,selesai}=kelompok(group), abu=0x777466;
  add(kotak,abu,112,-.19,0,68,.51,5);
  for(const s of [-1,1]){
    for(let j=0;j<68;j++) add(kotak,j%3?abu:0x66645a,78.5+j,.36,s*2.48,.98,.77,.42);
    for(let j=0;j<3;j++) for(let k=0;k<27;k++){
      const a=PI*(k+.5)/27;
      add(kotak,k%2?0x8d8672:abu,90+22*j+10.6*cos(a),-2.7+2.31*sin(a),s*2.36,1.42,.65,.64,-.23*cos(a));
    }
  }
  for(let i=0;i<=3;i++) add(kotak,0x655f53,79+22*i,-1.9,0,2.7,3.72,5.55);
  for(let i=0;i<36;i++) add(kotak,i%3?0x796350:0x6a5745,112,0,54.25+i*.5,3.8,.2,.48);
  for(let i=0;i<5;i++) for(const s of [-1,1]) add(kayu,0x4e4235,112+s*1.81,-1.56,54.3+4*i,.17,4.5,.17);
  selesai();
  return t=>{riak.position.x=sin(t*.52)*.64;riak.position.z=cos(t*.6)*.3;};
}
export function cakrawala(){
  const group=new T.Group();
  permukaan(group);gunung(group);const gerak=air(group);
  const tanah=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshLambertMaterial({color:0x55604b}));
  tanah.rotation.x=-PI/2;tanah.position.y=-7;group.add(tanah);
  group.userData.waktu=t=>{angin.value=t;gerak(t);};
  return group;
}

function pohon(add,r,x,y,z,s,jenis) {
  const pin=jenis==="pinus", willow=jenis==="willow", birch=jenis==="birch", mati=jenis==="mati";
  const kulit=birch?0xd1c6af:pin?0x815139:mati?0x6d5e4b:0x514333;
  const R=birch ? .19:pin ? .31:.55, H=pin?8:birch?6:4.3;
  function bentuk(g,c,u,v,w,a,b,d,rz,ry,rx){
    add(g,c,x+s*u,y+s*v,z+s*w,s*a,s*b,s*d,rz,ry,rx);
  }
  function cabang(a,b,radius,warna=kulit){
    const [u,v,w]=b.map((n,i)=>n-a[i]),l=Math.hypot(u,v,w);
    bentuk(kayu,warna,a[0]+u/2,a[1]+v/2,a[2]+w/2,radius,l*1.08,radius,-Math.acos(v/l),-Math.atan2(w,u));
  }
  const putar=r()*TAU, miring=willow?1.6:birch ? .86:.36;
  const p=[miring*cos(putar),H*.55,miring*sin(putar)], q=[p[0]*.68,H,p[2]*.68];
  cabang([0,-.38,0],p,R*1.34);cabang(p,q,R*.95);
  for(let i=0;i<6;i++){
    const a=i*2.4+putar;
    cabang([0,.51,0],[cos(a)*R*3.8,-.15,sin(a)*R*3.8],R*.53,i%2?kulit:0x534e34);
  }
  const warnaDaun=birch?0x99a455:pin?0x394e40:willow?0x77824d:jenis==="beech"?0x606c41:0x64703d;
  for(let j=0;j<9;j++){
    const a=2.4*j+putar, d=(pin?2.7:birch?2.22:3.75)*(.75+r()*.4)*(1-j*.054);
    const base=p.map((n,i)=>n+(q[i]-n)*(j+.7)/9);
    const mid=[base[0]+cos(a)*d*.6,base[1]+(pin ? .06:.8),base[2]+sin(a)*d*.6];
    const tip=[base[0]+cos(a)*d,base[1]+(pin ? .53:1.37)+r(),base[2]+sin(a)*d];
    cabang(base,mid,R*.51);cabang(mid,tip,R*.32);
    if(mati){
      for(const f of [-1,1])cabang(tip,[tip[0]+cos(a+f)*1.3,tip[1]+r()*1.7,tip[2]+sin(a+f)*1.3],.067);
      continue;
    }
    const [u,v,w]=tip,b=pin?1.58:birch?1.28:2.18;
    const c=new T.Color(warnaDaun).multiplyScalar(.81+.48*r()+.025*j);
    bentuk(batu,c,u,v,w,b*.73,b*(pin ? .29:.54),b*.71,.08,a);
    for(let l=0;l<5;l++){
      const t=l*2.4+a;
      bentuk(daun,c,u+b*.47*cos(t),v+.35*sin(3*t),w+b*.47*sin(t),b*1.53,b*(pin ? .69:1.23),1,.13,t,1-r()*1.8);
      if(willow) bentuk(daun,c,u+cos(t),v-1.34,w+sin(t),.8,4.6,1,.08,t);
    }
  }
}

// Atlas rumput liar, bunga padang, pakis, gandum dan ekor kucing.
let semak;
function herba(){
  const r=rng(842);
  const map=canvasTex(1024,256,g=>{
    function oval(x,y,w,h,a,c){
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill();
    }
    for(let k=0;k<5;k++){
      const u=k*204+102;
      for(let i=0;i<65;i++){
        const x=u+90*(r()-.5),d=(r()-.4)*76,y=253-r()*(k===3?201:149)-18;
        g.fillStyle=k===3?["#b19150","#d3b877","#927539"][i%3]:["#586034","#737b42","#a39e61","#86884e"][i%4];
        g.beginPath();g.moveTo(x-4,256);g.quadraticCurveTo(x,y+23,x+d,y);
        g.quadraticCurveTo(x+6,y+24,x+4,256);g.fill();
        if(k===3)oval(x+d,y,3.2,17,d*.012,"#ddc37c");
      }
      for(let i=0;i<9;i++){
        const x=u-76+i*19,y=30+r()*100;
        if(k===1||k===4){
          g.strokeStyle="#7e843b";g.lineWidth=3;g.beginPath();g.moveTo(u+(x-u)*.73,256);g.lineTo(x,y);g.stroke();
          if(k===4) oval(x,y,6,23,.05,"#65432c");
          else {
            for(let j=0;j<7;j++)oval(x+8*cos(j*.898),y+8*sin(j*.898),6,3,j*.898,["#f0e8cd","#dab353","#9682b6"][i%3]);
            oval(x,y,5,5,0,"#ad7d32");
          }
        }else if(k===2){
          for(let j=0;j<16;j++)for(const s of [-1,1]){
            const t=j/16;
            oval(u+(x-u)*t+s*9,242+(y-242)*t,17-t*9,4.5,-s*.57,i%2?"#8a974e":"#67763c");
          }
        }
      }
    }
  });
  const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.34});
  m.userData.keep=true;
  m.onBeforeCompile=s=>{
    s.uniforms.musim=angin;
    s.vertexShader="uniform float musim;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n transformed.x += uv.y * uv.y * (.052*sin(1.9*musim+position.x*.66+position.z*.42)+.028*sin(musim*3.1+position.z));");
  };
  return m;
}
function rumpun(group,r,items){
  const pos=[],uv=[],idx=[];
  for(const [x,y,z,h,k] of items){
    const a=r()*PI;
    for(const b of [a,a+PI/2]){
      const dx=.58*h*cos(b),dz=.58*h*sin(b),l=pos.length/3;
      pos.push(x-dx,y-.09,z-dz,x+dx,y-.09,z+dz,x+dx,y+h,z+dz,x-dx,y+h,z-dz);
      const u=k*204/1024;
      uv.push(u+.002,.002,u+.197,.002,u+.197,.999,u+.002,.999);
      idx.push(l,l+1,l+2,l,l+2,l+3);
    }
  }
  if(!items.length)return;
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,semak??=herba());mesh.receiveShadow=true;group.add(mesh);
}

export function vegetasi(w,o,pepohonan) {
  const [a,b]=w.sel,X=a*48,Z=b*48, r=rng(201552+11117*a+1213*b), herbs=[];
  const {tambah:add,selesai}=kelompok(o.group);
  const h=(x,z)=>tinggi(x+X,z+Z);
  const hutan=["kuil","utara"].includes(w.bioma), ladang=w.bioma==="selatan";
  const lawas=w.bangun!=="alam";
  function tree(x,z,s,jenis){
    pohon(add,r,x,h(x,z),z,s,jenis);
    o.circles.push({x,z,r:(jenis==="birch" ? .26:jenis==="pinus" ? .43:.69)*s,h:h(x,z)+5*s});
  }
  function boleh(x,z,f){
    return !o.boxes.some(v=>x>v.x0-f && x<v.x1+f && z>v.z0-f && z<v.z1+f)
      && !o.circles.some(v=>Math.hypot(x-v.x,z-v.z)<v.r+f)
      && !(w.peti||[]).some(v=>Math.hypot(x-v.x,z-v.z)<f+1.6);
  }
  for(const p of pepohonan)tree(...p);
  if(w.id==="ek_tua") tree(2,-4,2.48,"ek");
  if(w.id==="kuil_lumut") tree(-6,-6,1.94,"ek");
  if(w.id==="gerbang_lama") tree(-14,9,1.22,"mati");
  if(a===2 && b===0) tree(-18,9,1.25,"willow");
  for(let i=0;i<(lawas?0:hutan?35:w.bioma==="barat"?3:11);i++){
    const x=42*r()-21,z=42*r()-21,d=danau(X+x,Z+z);
    if(!boleh(x,z,3)||jarakJalan(X+x,Z+z)<4||d<1.1||jurang(X+x,Z+z)<1.4)continue;
    const jenis=d<1.3 ? (i%2?"willow":"birch") : hutan?(i%5===0?"mati":i%3?"pinus":"beech")
      : w.bioma==="tambang"?"pinus":i%6===0?"mati":i%3?"ek":"beech";
    tree(x,z,.75+r()*.76,jenis);
  }
  for(let i=0;i<(lawas?375:1150);i++){
    const x=r()*47.9-23.95,z=r()*47.9-23.95,u=X+x,v=Z+z,d=danau(u,v);
    if(d<.976 || jurang(u,v)<1.19 || jarakJalan(u,v)<1.7+r()*.7 || !boleh(x,z,.22))continue;
    if(w.bangun==="lembah" && Math.abs(z)<5 || w.bangun==="desa" && Math.abs(x)<14 && Math.abs(z)<11)continue;
    const y=h(x,z);
    if(i%33===0 && !lawas && d>1.06){
      const f=.23+r()*.71;
      add(batu,i%2?0x706d60:0x777760,x,y-.09,z,f,f*.61,f*.79,.14,i);
      if(i%2)for(let j=0;j<4;j++)add(batu,j%2?0x4a552d:0x5c6739,x+sin(j)*f*.49,y+f*.55,z+cos(j)*f*.49,f*.67,f*.61,f*.68,.2,j);
    }else{
      const k=d<1.043?4:ladang && Math.abs(x)>6 && Math.abs(z)<16?3:hutan && r()<.3?2:r()<.12?1:0;
      herbs.push([x,y,z,(k===3?1.22:k===4?1.64:k===2 ? .88:.42)*(.74+.63*r()),k]);
    }
  }
  rumpun(o.group,r,herbs);selesai();
}

// Garis hutan di kejauhan. Satu batch untuk semua sel, diganti pepohonan
// berakar dan bercabang ketika sel dimuat. Hanya matriks sel terkait yang berubah.
export function garisHutan(scene,daftar){
  const data=[],slots=new Map(),r=rng(3892);
  for(const w of daftar){
    if(w.bangun==="ruang") continue;
    const [a,b]=w.sel, awal=data.length, hutan=["kuil","utara"].includes(w.bioma)||w.bangun==="rimba";
    const desa=w.bangun==="pinggir"||w.id==="nelayan"||w.bangun==="desa";
    for(let i=0;i<(hutan?50:desa?5:w.bioma==="barat"?3:9);i++){
      const x=a*48+42*r()-21,z=b*48+42*r()-21;
      if(danau(x,z)<1.08||jarakJalan(x,z)<3.7) continue;
      const s=2+r()*2.2,h=tinggi(x,z);
      data.push([M4(x,h+2.36,z,0,0,0,.49,3,.49),0x504331],
        [M4(x,h+5,z,0,i,0,s,hutan?5.2:s*.84,s),i%2?0x4a5935:0x485739]);
    }
    if(desa)for(const sx of [-12,12])for(const sz of [-12,12]){
      const x=48*a+sx,z=48*b+sz;
      data.push([M4(x,2.34,z,0,0,0,5.35,5.7,5.35),0x827663],[M4(x,5.6,z,0,0,0,5.75,2.62,5.75),0x54463f]);
    }
    slots.set(w.id,[awal,data.length]);
  }
  const o=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),data.length);
  const kosong=new T.Matrix4().makeTranslation(0,-200,0);
  data.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,new T.Color(c));});
  o.computeBoundingSphere();scene.add(o);
  return (w,on)=>{
    if(!slots.has(w.id))return;
    const [start,end]=slots.get(w.id);
    for(let i=start;i<end;i++)o.setMatrixAt(i,on?data[i][0]:kosong);
    o.instanceMatrix.needsUpdate=true;
  };
}
