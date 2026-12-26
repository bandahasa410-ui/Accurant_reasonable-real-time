// Lapisan permanen untuk siluet jauh, jalur dan air. Detail dekat menyusul per sel.
import {langitGLSL} from "../world.js";
import {pepohonan} from "./panorama.js";
import * as T from "three";
import {rng,canvasTex,noise,M4,mist} from "../lib.js";
import {benteng} from "./kerajaan.js";
import {jembatan} from "./jembatan.js";
import {tinggi,dekDanau,jarakJalan,danau,jurang} from "./medan.js";
const {sin,cos,PI}=Math, TAU=PI*2;
const batu=new T.DodecahedronGeometry(1), kayu=new T.CylinderGeometry(.62,1,1,7),
      kotak=new T.BoxGeometry();
const angin={value:0};
function kelompok(group) {
  const p=new Map();
  function tambah(g,c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
    if(!p.has(g))p.set(g,[]);
    p.get(g).push([M4(x,y,z,rx,ry,rz,w,h,d),c]);
  }
  function selesai(){
    for(const [g,data] of p){
      const mat=new T.MeshLambertMaterial();
      const o=new T.InstancedMesh(g.clone(),mat,data.length);
      data.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,new T.Color(c));});
      o.receiveShadow=true;o.castShadow=true;group.add(o);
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
    for(let i=0;i<23000;i++){
      const x=r()*w,y=r()*h;c.strokeStyle=i%3?"#352f1b28":"#fffdea55";
      c.beginPath();c.moveTo(x,y);c.lineTo(x+2+r()*3,y-2-r()*8);c.stroke();
    }
  });
  const mat=new T.MeshLambertMaterial({map,vertexColors:true});
  for(let a=-4;a<=3;a+=2)for(let b=-4;b<=3;b+=2){
    const n=hemat?48:72, geo=new T.PlaneGeometry(96,96,n,n).rotateX(-PI/2);
    const pos=geo.attributes.position,col=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i)+48*a+24,z=pos.getZ(i)+48*b+24;
      const old=Math.abs(x)<=24 && z>=-168 && z<=120;
      const h=tinggi(x,z),d=jarakJalan(x,z)+.31*sin(x*2.8+z*1.7)+.18*cos(z*3.6-x);
      const dasar=Math.abs(x)<=24&&Math.abs(z-96)<4?.97*(1-Math.abs(z-96)/4):0;
      pos.setY(i,h-(old ? .085:.022)-dasar);
      geo.attributes.uv.setXY(i,x/9,z/9);
      tint.set(z<-75 && x<-65?0x566240:z>76 && x<74 && x>-90?0x86804d:0x71754c);
      tint.lerp(tanah,Math.max(0,Math.min(1,(2.76-d)*.64)));
      if(danau(x,z)<1.08 || jurang(x,z)<1.22)tint.set(0x675d4b);
      if(z<-164 && Math.abs(x-96)<44)tint.lerp(new T.Color(0x494952),Math.min(1,(-z-164)*.4));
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
    const n=hemat?480:720,m=hemat?6:10,g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position,cols=[];
    const warna=new T.Color([0x53604d,0x586a61,0x718086,0x88979e][k]);
    const kabut=new T.Color(0xb1c0ca);
    for(let i=0;i<=n;i++){
      const a=i*TAU/n, tepi=192/Math.max(Math.abs(cos(a)),Math.abs(sin(a)));
      const y=(19+23*k)*(1+.29*sin(a*7+k)+.11*sin(a*19-k)+.054*cos(a*47+2*k)
                          +.024*sin(a*93-k)+(.02+.009*k)*r());
      for(let j=0;j<=m;j++){
        const t=j/m,d=tepi+3+48*k+t*(49+22*k)+sin(a*19)*t*11;
        const fold=sin(a*39+k+t*2)*.065+sin(a*108+t*7)*.024;
        p.setXYZ(j*(n+1)+i,-24+cos(a)*d,-7+y*t**1.39*(.95+fold+.04*r()),-24+sin(a)*d);
        const c=warna.clone().multiplyScalar(.81+.24*r()+fold*1.7+.19*t);
        c.lerp(kabut,.12+.11*k+.42*(1-t)**2);
        cols[3*(j*(n+1)+i)]=c.r;cols[3*(j*(n+1)+i)+1]=c.g;cols[3*(j*(n+1)+i)+2]=c.b;
      }
    }
    for(let j=0;j<=m;j++){
      const i=j*(n+1);p.setXYZ(i+n,p.getX(i),p.getY(i),p.getZ(i));
    }
    g.setAttribute("color",new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
    group.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})));
  }
}
let skyUniforms,hemat=false;
const eye=new T.Vector3();
export {eye,hemat};
function detailDekat(o,x,z,limit){
  const update=o.update;
  const fine=o.group.children.filter(obj=>obj.userData.dekat);
  o.update=(time,dt)=>{
    update(time,dt);
    const d=Math.hypot(Math.max(0,Math.abs(eye.x-x)-24),Math.max(0,Math.abs(eye.z-z)-24));
    for(const obj of fine)obj.visible=d<(hemat?limit*.56:limit);
  };
}
export function permukaanAir(lake=false,sungai=false){
  const m=new T.MeshPhongMaterial({color:0x445d56,specular:0x747e76,shininess:48,side:T.DoubleSide});
  if(lake||sungai){m.transparent=true;m.depthWrite=false;m.side=T.FrontSide}
  m.customProgramCacheKey=()=>"air"+hemat+lake+sungai;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,skyUniforms);
    s.vertexShader="varying vec3 arWater;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n arWater=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader=(hemat?langitGLSL.replace("i < 5","i < 2"):langitGLSL)+"\nvarying vec3 arWater;\n"+
      s.fragmentShader.replace("#include <opaque_fragment>",`
        vec2 p=arWater.xz;
        vec2 drift=vec2(uTime*.23,-uTime*.17);
        vec2 swirl=vec2(noise(p*.44+drift),noise(p*.77-drift));
        vec2 v=p*vec2(2.9,4.7)+swirl*1.37;
        float a=noise(v+drift*2.)-.5;
        float b=noise(v.yx*1.51-drift*3.+7.8)-.5;
        vec3 n=normalize(vec3(a*.17+swirl.x*.025,1.,b*.168+a*.07));
        vec3 eye=normalize(cameraPosition-arWater);
        vec3 reflected=reflect(-eye,n);
        float fresnel=.23+.6*pow(1.-clamp(dot(eye,n),.0,1.),3.);
        outgoingLight=mix(outgoingLight,langitArah(reflected),fresnel);
        outgoingLight+=vec3(.49,.42,.31)*pow(max(0.,dot(reflected,normalize(vec3(-.45,.9,.54)))),92.);
        ${lake||sungai?`
        float bank=${sungai?"abs(p.y-96.)*.25":"length((p-vec2(112.,5.))/vec2(32.,62.))"};
        float edge=smoothstep(.87,.965,bank+.009*a);
        float froth=smoothstep(.926,.963,bank+.024*b+.022*(swirl.x-.5));
        outgoingLight=mix(outgoingLight,vec3(.14,.20,.148),edge*.44);
        outgoingLight+=vec3(.38,.43,.39)*froth*smoothstep(.30,.67,swirl.y+.52*a);
        diffuseColor.a=mix(.93,.37,edge)+froth*.18;
        `:""}
        #include <opaque_fragment>
      `);
  };
  return m;
}
function air(group) {
  const m=new T.Mesh(new T.CircleGeometry(1,128),permukaanAir(true));
  m.rotation.x=-PI/2;m.scale.set(33,64,1);m.renderOrder=1;m.position.set(112,-2.48,5);m.receiveShadow=true;group.add(m);
  jembatan(group,112,0,0,70,5.2,3,dekDanau,-3.93);
  const {tambah:add,selesai}=kelompok(group);
  for(let i=0;i<36;i++) add(kotak,i%3?0x796350:0x6a5745,112,0,54.25+i*.5,3.8,.2,.48);
  for(let i=0;i<5;i++) for(const s of [-1,1]) add(kayu,0x4e4235,112+s*1.81,-1.56,54.3+4*i,.17,4.5,.17);
  selesai();

}
export function cakrawala(quality,uniforms){
  skyUniforms=uniforms;hemat=quality==="hemat";
  const group=new T.Group();
  permukaan(group);gunung(group);air(group);
  const tanah=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.MeshLambertMaterial({color:0x55604b}));
  tanah.rotation.x=-PI/2;tanah.position.y=-7;group.add(tanah);
  const istana=benteng(group,hemat);
  const trees=pepohonan(group,quality);
  const layers=mist(group,[[95,-1.75,24],[119,-1.4,-26],[128,-1.6,32],[12,.5,48],[-14,.75,48]],
    {size:33,opacity:.14});
  group.userData.waktu=(t,camera)=>{eye.copy(camera.position);group.visible=eye.x<200;if(!group.visible)return;istana(t,eye);layers.update(t);angin.value=t;trees(t,camera);};
  return group;
}

// Atlas rumput liar, bunga padang, pakis, gandum dan ekor kucing.
let semak;
function herba(){
  const r=rng(842);
  const map=canvasTex(1224,256,g=>{
    function oval(x,y,w,h,a,c){
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill();
    }
    // Semak berdaun pada cabang kecil, kolom terakhir atlas.
    for(let i=0;i<18;i++){
      const dx=r()*142-71,dy=65+r()*155;
      g.strokeStyle="#54422c";g.lineWidth=2;g.beginPath();g.moveTo(1122,256);g.lineTo(1122+dx,256-dy);g.stroke();
      for(let j=0;j<26;j++){
        const f=.24+r()*.76,x=1122+dx*f,y=256-dy*f;
        const a=r()*TAU,w=7+r()*12;
        oval(x+cos(a)*w*.65,y+sin(a)*w*.65,w,5,a,["#464e28","#5c6533","#7e8648","#888d54"][j%4]);
      }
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
      const u=k/6;
      uv.push(u+.002,.002,u+.164,.002,u+.164,.999,u+.002,.999);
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
  const trees=o.group.userData.trees=[];
  function tree(x,z,s,jenis){
    trees.push([x,z,s,jenis]);
    // Langkah generator lama memengaruhi penempatan pohon dan tabrakan berikutnya.
    const langkah=1+9*(jenis==="mati"?4:8);
    for(let i=0;i<langkah;i++)r();
    o.circles.push({x,z,r:(jenis==="birch" ? .26:jenis==="pinus" ? .43:.69)*s,h:h(x,z)+5*s});
  }
  function boleh(x,z,f){
    return !(Z+z < -165 && Math.abs(X+x-96)<45) && !o.boxes.some(v=>x>v.x0-f && x<v.x1+f && z>v.z0-f && z<v.z1+f)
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
  for(let i=0;i<(lawas?470:hemat?1190:1650);i++){
    const x=r()*47.9-23.95,z=r()*47.9-23.95,u=X+x,v=Z+z,d=danau(u,v);
    if(d<.976 || jurang(u,v)<1.19 || jarakJalan(u,v)<1.7+r()*.7 || !boleh(x,z,.22))continue;
    if(w.bangun==="lembah" && Math.abs(z)<5 || w.bangun==="desa" && Math.abs(x)<14 && Math.abs(z)<11)continue;
    const y=h(x,z);
    if(i%33===0 && !lawas && d>1.06){
      const f=.23+r()*.71;
      add(batu,i%2?0x706d60:0x777760,x,y-.09,z,f,f*.61,f*.79,.14,i);
      if(i%2)herbs.push([x,y,z,.63+f,5]);
    }else{
      const k=d<1.043?4:ladang && Math.abs(x)>6 && Math.abs(z)<16?3:hutan && r()<.3?2:r()<.12?1:0;
      herbs.push([x,y,z,(k===3?1.22:k===4?1.64:k===2 ? .88:.42)*(.74+.63*r()),k]);
    }
  }
  rumpun(o.group,r,herbs);selesai();
  detailTanah(o.group,herbs,trees,h,r,X,Z);
  detailDekat(o,X,Z,24);
}

export { garisHutan } from "./panorama.js";

// Helai rumput melengkung dan serasah. Data baru per sel, bahan dipakai ulang.
let grassMat,litterMat;
function detailTanah(group,herbs,trees,h,r,X,Z){
  if(!grassMat){
    grassMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
    grassMat.userData.keep=true;
    grassMat.onBeforeCompile=s=>{
      s.uniforms.breeze=angin;
      s.vertexShader="uniform float breeze;\n"+s.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        vec3 origin=(modelMatrix*instanceMatrix)[3].xyz;
        transformed.x+=.21*position.y*position.y*sin(breeze*1.75+origin.x*.94+origin.z*1.45);
      `);
    };
    litterMat=new T.MeshLambertMaterial({side:T.DoubleSide});
    litterMat.userData.keep=true;
  }
  const pts=[],colors=[],idx=[];
  for(let j=0;j<(hemat?4:6);j++){
    const a=j*2.4,x=.24*cos(a),z=.24*sin(a),w=.049,k=pts.length/3;
    pts.push(x-w,0,z,x+w,0,z,x+.05,.49,z+.04,x+.11,.49,z+.04,x+.26,.65+.33*r(),z+.14);
    colors.push(.32,.36,.21,.32,.36,.21,.75,.79,.62,.86,.82,.68,1.26,1.2,.99);
    idx.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pts,3));
  g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  g.setIndex(idx);g.computeVertexNormals();
  const blades=new T.InstancedMesh(g,grassMat,hemat?Math.min(375,herbs.length):herbs.length);
  let n=0;
  for(const [x,y,z,size,k] of herbs){
    if(k>2||hemat&&n>=375)continue;
    const f=size*(.45+r()*.55);
    blades.setMatrixAt(n,M4(x,y-.04,z,0,r()*TAU,0,f,f,f));
    blades.setColorAt(n++,new T.Color(k===2?0x637340:r()<.27?0xb1a468:0x79804a));
  }
  blades.count=n;blades.receiveShadow=true;blades.userData.dekat=true;
  group.add(blades);
  const leaf=new T.BufferGeometry();
  leaf.setAttribute("position",new T.Float32BufferAttribute([0,0,-1,-.48,0,-.1,0,.15,.07,.48,0,-.1,0,.03,1],3));
  leaf.setIndex([0,1,2,2,1,4,0,2,3,2,4,3]);leaf.computeVertexNormals();
  const litter=new T.InstancedMesh(leaf,litterMat,trees.length*(hemat?10:26));
  n=0;
  for(const [u,v,scale] of trees)for(let j=0;j<(hemat?10:26);j++){
    const a=r()*TAU,d=scale*(.66+r()*2.1),x=u+cos(a)*d,z=v+sin(a)*d;
    if(jarakJalan(x+X,z+Z)<.7||danau(x+X,z+Z)<1)continue;
    const tilt=h(x,z+.5)-h(x,z-.5),roll=h(x+.5,z)-h(x-.5,z);
    const factor=.046+r()*.086;
    litter.setMatrixAt(n,M4(x,h(x,z)+.019,z,-tilt,0,roll,factor).multiply(new T.Matrix4().makeRotationY(a)));
    litter.setColorAt(n++,new T.Color([0x936635,0x715137,0xaca050,0x925f33][j%4]));
  }
  litter.count=n;litter.userData.dekat=true;litter.receiveShadow=true;group.add(litter);
}
