import * as T from "three";
import {rng,M4,mist,canvasTex,texRock} from "../lib.js";
import {G,jarakLOD} from "./grafis.js";
import {tinggi} from "./medan.js";
import {garis,selatan,utara,bibir,halus,barat,timur,cermin,riam} from "./utara.js";
const {sin,cos,PI,max,min,abs,hypot}=Math;

// Gunakan grid rapat yang sama pada sisi utara. Di belakang kota resolusi
// berkurang mengikuti jarak dari batas, sampai bukit terluar.
function luar(g){
  const hijau=new T.Color(0x72774e),batu=new T.Color(0x777878),es=new T.Color(0xe3ebed);
  const alas=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const pinus=[],r=rng(1204),lapis=[],lereng=[];
  // Hilangkan baris interior saja. Keempat sambungan dan batas dunia tetap rapat.
  const n=384,m=84;
  const indices=[1,2,3,4].map(jarak=>{
    const arr=[];
    for(let j=0;j<m;j+=jarak)for(let i=0;i<n;i++){
      const a=j*(n+1)+i,b=a+jarak*(n+1);
      arr.push(a,b,a+1,b,b+1,a+1);
    }
    return new T.Uint16BufferAttribute(arr,1);
  });
  for(let sisi=0;sisi<4;sisi++){

    const geo=new T.PlaneGeometry(1,1,n,m),p=geo.attributes.position,c=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=384*i/n-192,v=192+139*(j/m)**1.4;
      const a=u*v/192,x=-24+[a,v,-a,-v][sisi],z=-24+[-v,a,v,-a][sisi];
      const q=sin(x*.044+sin(z*.07))+cos(z*.075+x*.04)+sin(x*.22-z*.075)*.44;
      const h=tinggi(x,z),campur=halus((v-266)/49);
      const y=h+(16+6.4*q-h)*campur;
      p.setXYZ(j*(n+1)+i,x,y-.01,z);
      const t=hijau.clone().lerp(batu,halus((y-8)/15)).lerp(es,halus((y-32+q*3)/10)).multiplyScalar(.78+.16*q+.18*r());
      c.push(t.r,t.g,t.b);
      if(j>5&&y>3&&y<22&&q>.62&&r()<.032&&(z> -215||x< -67||x>164||z< -282))pinus.push([x,y,z,2+r()*5]);
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(c,3));geo.computeVertexNormals();
    lereng.push(geo);g.add(new T.Mesh(geo,alas));
  }
  for(let i=0;i<83;i++){
    const x=137+r()*29,z=-164+r()*47,y=tinggi(x,z);
    if(y>3&&y<17&&abs(x-155)>4&&abs(x-146)>4)pinus.push([x,y,z,2.7+r()*3]);
  }
  const pine=new T.InstancedMesh(new T.ConeGeometry(1,1,7),new T.MeshLambertMaterial(),pinus.length*2);
  pinus.forEach(([x,y,z,h],i)=>{
    for(let j=0;j<2;j++){
      pine.setMatrixAt(2*i+j,M4(x,y+h*(.24+j*.37),z,0,i,.045,h*(.25-j*.071),h*.86,h*(.24-j*.07)));
      pine.setColorAt(2*i+j,new T.Color(j?0x465b4d:0x354839));
    }
  });g.add(pine);
  for(let k=0;k<4;k++){
    const n=320,m=15,geo=new T.PlaneGeometry(1,1,n,m),p=geo.attributes.position,c=[];
    const base=new T.Color([0x526153,0x627474,0x768791,0x90a1b1][k]);
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const a=i*2*PI/n,t=j/m,nord=halus((-sin(a)-.34)/.54);
      const d=222+68*k+t*123+nord*62+9*sin(11*a+k)*t;
      const b=a+.041*t*sin(5*a+k)+.017*sin(9*a-6*t+k);
      const q=.22*sin(7*b+3*k)+.13*cos(19*b+k)+.09*sin(37*b-2*k)+.053*cos(75*b+k)+.023*sin(139*b+k+t*7);
      const w=sin(PI*t),y=-16+(39+28*k+31*nord)*(1+q+.08*cos(52*a+16*t+2*k))*w**1.34;
      p.setXYZ(j*(n+1)+i,-24+d*cos(a),y,-24+d*sin(a));
      const neige=.79*nord*halus((y-57-12*k+7*sin(a*107)+3*cos(48*t+82*a))/21);
      const tint=base.clone().multiplyScalar(.84+.12*sin(b*83)+.09*cos(b*129)+.08*w+.14*sin(26*t+a*54))
        .lerp(es,neige*.88).lerp(new T.Color(0xb5c2cd),.09+.1*k+.36*(1-w));
      c.push(tint.r,tint.g,tint.b);
    }
    geo.setAttribute("color",new T.Float32BufferAttribute(c,3));
    const o=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}));
    g.add(o);lapis.push(o);
  }
  return ()=>{
    const index=indices[[3,2,1,1,0][G.gunung]];
    for(const geo of lereng)geo.setIndex(index);
    lapis[1].visible=G.gunung>=1;lapis[2].visible=G.gunung>=2;pine.count=Math.floor(pinus.length*(.47+.13*G.gunung))*2};
}

// Tekstur aliran memakai jarak sepanjang pita, sehingga arus tidak berbalik di kelokan.
function sungai(group,l,jatuh=false,dasar=false){
  const rows=[],pos=[],uv=[],idx=[],warna=[];
  let s=0;
  for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],len=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=Math.ceil(len/.6);
    for(let j=i===1?0:1;j<=n;j++)rows.push([...a.map((v,k)=>v+(b[k]-v)*j/n),s+len*j/n]);
    s+=len;
  }
  const N=8;
  rows.forEach(([x,z,y,w,d],i)=>{
    const a=rows[max(i-2,0)],b=rows[min(rows.length-1,i+2)];
    const ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
    for(let j=0;j<=N;j++){
      const t=j*2/N-1,k=pos.length/3;
      const v=t*w*(1+.034*sin(3*t+2*d));
      const foam=jatuh?(.71+.13*sin(j*11+d*.72)+.09*sin(j*5)):abs(t)**4*.26;
      pos.push(x+v*cos(ang),y+.018*sin(d*4+t*10)*(jatuh?1:0),z-v*sin(ang));
      uv.push(t*w,d);warna.push(foam,abs(t),d);
      if(i&&j)idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1);
    }
  });
  const geo=new T.BufferGeometry();
  for(const [key,v,n] of [["position",pos,3],["uv",uv,2],["color",warna,3]])geo.setAttribute(key,new T.Float32BufferAttribute(v,n));
  geo.setIndex(idx);geo.computeVertexNormals();
  const u={value:0},mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  mat.customProgramCacheKey=()=>"aliran"+jatuh+dasar;
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{detik:u,putih:{get value(){return G.buih*.25}},detailAir:{get value(){return (jatuh?G.terjun:G.arus)*.25}}});
    sh.vertexShader="varying vec2 al;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nal=uv;");
    sh.fragmentShader="varying vec2 al;uniform float detik,putih,detailAir;\n"+sh.fragmentShader.replace("#include <color_fragment>",`
      float a=al.x,b=al.y-detik*${jatuh?"6.7":dasar?"1.9":"1.2"};
      float n=sin(8.*a+sin(b*1.3)+cos(a*4.+b*.63))*.5+.5;
      float f=sin(27.*a+sin(b*2.9)+cos(51.*a-b*.9))*.5+.5;
      float r=detailAir*(n*.11+f*.16+.36*smoothstep(.71,.97,n*f)*putih);
      vec3 water=${dasar?"vec3(.034,.076,.085)":"vec3(.079,.185,.199)"};
      diffuseColor.rgb=mix(water,vec3(.76,.84,.84),clamp(vColor.r*(.75+f*.18)+r*(.28+vColor.r),0.,1.));
    `);
  };
  const tingkat=[1,2,4].map(k=>{
    const a=[];
    for(let i=1;i<rows.length;i++)for(let j=k;j<=N;j+=k){
      const n=i*(N+1)+j;
      a.push(n-N-1-k,n-k,n,n-N-1-k,n,n-N-1);
    }
    return new T.Uint16BufferAttribute(a,1);
  });
  const o=new T.Mesh(geo,mat);o.name=jatuh?"Tirai air":"Sungai";group.add(o);
  return t=>{u.value=t;geo.setIndex(tingkat[2-G.permukaan])};
}
export function lanskap(group){
  const pegunungan=luar(group),r=rng(704),air=[],rocks=[],kerikil=[],percikan=[],busa=[];
  const add=(x,y,z,w,h,d,k=0,angle=0)=>{
    (w<.56?kerikil:rocks).push([M4(x,y,z,r()*.42-.21,angle+r()*.46,(r()-.5)*.4,w,h,d),[0x797569,0x696d65,0x5d5c54,0x474f4b][k]]);
  };
  for(let x=-96;x<140;x+=1.2+r()*1.8){
    for(const sisi of [-1,1]){
      const z=sisi===1?garis(utara,x):bibir(x);
      if(x>128||abs(x-96)<5||sisi===1&&(abs(x+10)<5||abs(x-126)<3))continue;
      const h=tinggi(x,z-sisi),a=r()*PI;
      for(let i=0;i<4;i++){
        const w=1.36+r()*2.73;
        const v=(i+r()*.78)/4;
        const u=x+r(),b=z+sisi*(.34+3.45*v);
        const t=2.15+r()*2.47;
        add(u,min(tinggi(u,b)+.45,h-(h+10)*v-t*.67),b,w,t,2.55+r(),i%3,a);
      }
    }
  }
  // Bukaan hulu dan bongkah di bahu jeram.
  for(const l of [barat,timur,cermin])for(let i=0;i<32;i++){
    const [x,z,y]=l[0],a=PI*.55+PI*.92*i/32;
    const u=x+2.2*cos(a),v=z+3.1*sin(a);
    add(u,tinggi(u,v)-.6,v,1.18,1.24+r(),.9,i%3,a);
  }
  const dasar=[];
  for(let x=132;x>=-95;x-=2){
    const a=garis(utara,x),b=bibir(x);
    dasar.push([x,(a+b)*.5,-8.55+(x-132)*.005,max(1,(b-a)*.5-1)]);
  }
  air.push(sungai(group,dasar,false,true));
  for(const l of [barat,timur,cermin]){
    air.push(sungai(group,l));
    for(let i=1;i<l.length;i++){
      const a=l[i-1],b=l[i],ang=Math.atan2(b[0]-a[0],b[1]-a[1]);
      for(let j=0;j<36;j++){
        const t=r(),[x,z,y,w]=a.map((v,k)=>v+(b[k]-v)*t),s=(j%2?1:-1)*(w+r()*.95);
        const f=j%8===0?.56+r()*.52:.09+r()*.27;
        add(x+s*cos(ang),y+.04,z-s*sin(ang),f,f*.76,f*1.3,j%2?3:1,ang);
      }
    }
  }
  air.push(sungai(group,riam,true));
  for(const [x,z,y,w] of [barat.at(-1),timur.at(-1)]){
    const h=-8.55+(x-132)*.005;
    air.push(sungai(group,[[x,z-.1,y+.02,w],[x,z+1,y-.16,w],[x,z+2,y-1.18,w*.97],[x,z+4,h,w*1.14]],true));
    busa.push([x,h,z+4,w]);
  }
  add(-10.4,-4,-198.8,1.32,3,1.51,3);
  for(const j of [2,4,6]){
    const [x,z,y,w]=riam[j];busa.push([x,y,z,w]);
    for(let k=0;k<48;k++){
      const a=(k%2?1:-1)*(w+.16+r()*4.1),f=.21+r()**2*1.4;
      add(x+a,y-.32+r(),z-r()*2,f,f*1.28,f*.89,k%4);
    }
  }
  const geo=new T.DodecahedronGeometry(1,0);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    p.setXYZ(i,x*(1+.17*sin(z*14+y*17)),y*(1+.27*cos(z*9+x*11)),z+.15*sin(y*5));
  }
  geo.computeVertexNormals();
  const map=texRock(),mat=new T.MeshLambertMaterial({map,flatShading:true,color:0xffffff});
  const bebatuan=[rocks,kerikil].map(list=>{
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c).multiplyScalar(6.4))});
    group.add(mesh);mesh.receiveShadow=true;return mesh;
  });
  const embun=new T.Group();group.add(embun);
  const kabut=mist(embun,busa.map(([x,y,z])=>[x,y+.96,z]),{size:12,opacity:.41});
  const tex=canvasTex(128,128,c=>{
    for(let j=0;j<600;j++){
      const t=r()*PI*2,d=59*Math.sqrt(r());
      c.fillStyle="rgba(219,236,232,"+(.66*(1-d/62))+")";
      c.beginPath();c.arc(64+d*sin(t),64+d*cos(t),1+r()*6,0,PI*2);c.fill();
    }
  });
  const foam=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),busa.length*7);
  group.add(foam);foam.renderOrder=2;
  for(let i=0;i<280;i++){
    const [x,y,z,w]=busa[i%busa.length];
    percikan.push([x+(r()*2-1)*w,y,z,r(),r(),r()]);
  }
  const pg=new T.BufferGeometry(),coord=new T.Float32BufferAttribute(new Float32Array(percikan.length*3),3);
  pg.setAttribute("position",coord);
  const drops=new T.Points(pg,new T.PointsMaterial({size:.09,color:0xcde1df,transparent:true,opacity:.83}));
  drops.frustumCulled=false;group.add(drops);
  return (t,eye)=>{
    pegunungan();air.forEach(f=>f(t));
    embun.visible=G.uap;if(G.uap)kabut.update(t);
    bebatuan[1].count=Math.floor(kerikil.length*(.18+G.batu*.205));
    foam.count=0;
    for(const [x,y,z,w] of busa)for(let i=0;i<3+G.buih;i++){
      const f=1+.16*sin(t*2+i);
      foam.setMatrixAt(foam.count++,M4(x+(i/(2+G.buih)-.5)*w*2,y+.087+i*.014,z+.34,-PI/2,0,t*.14+i,w*f,2.1*f,1));
    }
    foam.instanceMatrix.needsUpdate=true;
    let n=0;
    for(let i=0;i<percikan.length*G.percik/100;i++){
      const [x,y,z,a,b,c]=percikan[i];
      if(hypot(x-eye.x,z-eye.z)>min(85,G.jarak))continue;
      const u=(t*(1.2+a)+c)%1;
      coord.setXYZ(n++,x+.46*u*sin(72*a),y+u*(1-u)*(1+5*b),z+u*1.93);
    }
    pg.setDrawRange(0,n);coord.needsUpdate=true;
  };
}
