import {G,jarakLOD} from "./grafis.js";
// Bentuk ek Bukit Ek Tua. Satu geometri per spesies dan tingkat detail.
// Batang, daun dan kartu digambar berkelompok untuk semua sel sekaligus.
import * as T from "three";
import {rng,V3 as V,Batch} from "../lib.js";
import {tinggi} from "./medan.js";
const {PI,sin,cos,max,min}=Math, tau=2*PI;
function canvas(w,h,paint){
  const c=document.createElement("canvas"); c.width=w;c.height=h;paint(c.getContext("2d"));return c;
}
function texture(c,repeat=false){
  const m=new T.CanvasTexture(c);m.flipY=false;m.colorSpace=T.SRGBColorSpace;
  if(repeat)m.wrapS=m.wrapT=T.RepeatWrapping;
  return m;
}
function frame(x,y,p,meta=V()){
  return new T.Matrix4().makeBasis(x,y,meta).setPosition(p);
}
// UV origin at stem. Blunt oak lobes on both sides of a long midrib.
function oakLeaf(){
  return canvas(192,384,g=>{
    const r=rng(337);
    g.translate(96,0);g.lineJoin='round';
    g.beginPath();g.moveTo(-4,1);g.lineTo(-4,51);
    for(const s of [-1,1]){
      if(s===1)g.lineTo(4,51);
      for(const [i,w] of [46,68,85,90,81,59].entries()){
        let y=52+i*46, d=s*w;
        g.bezierCurveTo(d*.64,y-8,d*1.2,y+20,d*.94,y+40);
        g.bezierCurveTo(d*.74,y+55,d*.45,y+27,d*.39,y+46);
      }
      g.bezierCurveTo(s*43,350,s*22,376,0,382);
      if(s<0){g.lineTo(0,1);g.closePath();g.moveTo(0,1)}
    }
    g.closePath();let l=g.createLinearGradient(-95,0,95,0);
    ['#ecebaf','#bdc48d','#98a474','#e5ebc7','#b4c08c','#ced6a2'].forEach((c,i)=>l.addColorStop([0,.28,.492,.51,.8,1][i],c));
    g.fillStyle=l;g.fill();g.lineWidth=2;g.strokeStyle='#f6e5a6';g.stroke();g.clip();
    for(let i=0;i<5000;i++){
      g.fillStyle=i%2?'#efe6a834':'#454f3226';g.fillRect(r()*192-96,r()*390,1+r()*3,1+r()*4)
    }
    for(const s of [-1,1])for(let i=0;i<7;i++){
      const y=54+44*i+(s>0?6:0),w=s*[45,62,81,86,75,57,23][i];
      for(let j=0;j<7;j++){
        let t=j/8;g.beginPath();g.moveTo(w*t,y+36*t);g.lineTo(w*(t+.27),y+36*t+24);
        g.strokeStyle='#fff5b380';g.lineWidth=1.76;g.stroke()
      }
      g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(w*.62,y+19,w,y+42);
      g.strokeStyle='#fffbb3ff';g.lineWidth=4.8;g.stroke();
    }
    g.beginPath();g.moveTo(-6,0);g.lineTo(0,382);g.lineTo(6,0);g.fillStyle='#fff1a6';g.fill();
  });
}
function bark(){
  const r=rng(700);
  return texture(canvas(512,1024,g=>{
    g.fillStyle='#806b59';g.fillRect(0,0,512,1024);
    for(let i=0;i<2200;i++){
      const x=r()*512,y=r()*1024,w=.35+10*(r()**4),h=11+w*22,dx=19*r()-9;
      for(const offset of [-1024,0,1024]){
        g.beginPath();g.moveTo(x,y+offset);
        for(let k=1;k<=10;k++)g.lineTo(x+dx*k/10+sin(k*.63)*w*.45+r()*2,y+offset+h*k/10);
        g.strokeStyle=i%2?'#cdbb9577':'#47372e85';g.lineWidth=w;g.stroke();
        g.strokeStyle=i%2?'#fff7c939':'#241f1caf';g.lineWidth=w*.28;g.stroke();
      }
    }
  }),true)
}

function leafShape(type){
 if(type==="ek"||type==="tua")return oakLeaf();
 return canvas(128,256,g=>{
   g.translate(64,0);
   g.strokeStyle="#ddcc87";g.lineWidth=3;
   g.beginPath();g.moveTo(0,0);g.lineTo(0,235);g.stroke();
   if(type==="pinus"){
     for(let j=0;j<36;j++){
       const x=(j%2?-1:1)*(58-j*.91);
       g.strokeStyle=j%3?"#b2bf9c":"#d5dabb";
       g.beginPath();g.moveTo(0,16+j*5);g.lineTo(x,77+j*5);g.stroke();
     }
     return;
   }
   const birch=type==="birch",slim=type==="willow";
   const width=t=>(birch?55*(t<.32?t/.32:(1-t)/.68):slim?23*sin(t*PI)**.9:56*sin(t*PI)**.73);
   g.beginPath();g.moveTo(0,24);
   for(let j=0;j<=100;j++){
     const u=j<=50?j:100-j;
     g.lineTo((j<=50?1:-1)*width(u/50)*(j%2&&birch?.86:1),24+u*4.6);
   }
   const gradient=g.createLinearGradient(-57,0,57,0);
   for(const [u,c] of [[0,"#dce4b5"],[.49,"#aeb888"],[.51,"#e6ebcc"],[1,"#cdd4a4"]])gradient.addColorStop(u,c);
   g.fillStyle=gradient;g.fill();g.clip();
   g.lineWidth=1.8;
   for(let j=0;j<10;j++)for(const sign of [-1,1]){
     let y=30+j*21;g.beginPath();g.moveTo(0,y);g.lineTo(sign*width((y-4)/230),y+29);g.stroke();
   }
   g.lineWidth=3;g.beginPath();g.moveTo(0,22);g.lineTo(0,250);g.stroke();
 });
}
// A spray is a local coordinate frame. Its card is painted from the same
// leaf positions and veins as the close geometry, with four different patterns.
function patterns(leaf){
 const r=rng(883), arr=[];
 const atlas=canvas(512,512,g=>{
  for(let n=0;n<4;n++){
   const leaves=[],lines=[];arr.push({leaves,lines});
   g.save();g.scale(.5,.5);g.translate(n%2*512+256,(n>>1)*512);g.scale(512,512);
   function shoot(x,y,angle,len,count){
    let u=sin(angle),v=cos(angle);
    lines.push([x,y,x+u*len,y+v*len]);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+u*len,y+v*len);g.lineWidth=.009;g.strokeStyle='#8a6e45';g.stroke();
    for(let j=0;j<count;j++){
      let t=(j+1)/count,a=angle+(j===count-1?0:(j%2?-1:1)*(.73+r()*.61));
      let h=.146+r()*.095,w=h*(.46+.18*r());
      const X=x+t*u*len,Y=y+t*v*len;
      leaves.push([X,Y,a,w,h]);g.save();g.translate(X,Y);g.rotate(-a);
      g.drawImage(leaf,-w/2,0,w,h);g.restore();
    }
   }
   shoot(0,0,0,.74,9);
   for(let s of [-1,1])shoot(0,.26+.10*r(),s*(.68+r()*.29),.32+r()*.035,6);
   g.restore();
  }
 });
 return {arr,atlas};
}

// Kartu dan helai berbagi titik tumbuh. Komponen ketiga menyimpan warna dan nomor kartu.
function sheets(items,card,type){
 const p=[],uv=[],colors=[],index=[],a=V(),b=V(),v=V();
 const base=type==="pinus"?0x40543a:type==="birch"?0x98a758:type==="willow"?0x819449:0x647836;
 for(const m of items){
   const e=m.elements,k=p.length/3,n=e[10],shade=e[8],gain=e[9];
   const tint=new T.Color(shade>1?0xc69442:base);
   if(shade<=1)tint.lerp(new T.Color(0xbac568),shade*(type==="pinus"?.21:.53));
   tint.multiplyScalar(gain*(.52+.52*min(1,e[13]/12)));
   a.setFromMatrixColumn(m,0);b.setFromMatrixColumn(m,1);
   for(let j=0;j<4;j++){
     const x=j===1||j===2?1:0,y=j>1?1:0;
     v.setFromMatrixPosition(m).addScaledVector(a,x-.5).addScaledVector(b,y);
     p.push(v.x,v.y,v.z);
     if(card)uv.push((n%2+.004+.992*x)*.5,((n>>1)+.004+.992*y)*.5);else uv.push(x,y);
     const f=y?1.24:.77;colors.push(tint.r*f,tint.g*f,tint.b*f);
   }
   index.push(k,k+1,k+2,k,k+2,k+3);
 }
 const g=new T.BufferGeometry();
 for(const [key,data,size] of [["position",p,3],["uv",uv,2],["color",colors,3]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
 g.setIndex(index);g.computeVertexNormals();return g;
}
function tree(type){
 const hero=type==="tua",pine=type==="pinus",willow=type==="willow",birch=type==="birch",dead=type==="mati";
 const leaf=dead?null:leafShape(type),{arr,atlas}=dead?{}:patterns(leaf);
 const stroke=[];
 let seed=21663;
 const r=hero?()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296):rng(21663),rand=(a,b)=>a+(b-a)*r();
 const sprays=[],leaves=[],wood={p:[],n:[],uv:[],idx:[]},fine={p:[],n:[],uv:[],idx:[]};
 const up=V(0,1,0),unit=a=>V(cos(a),0,sin(a));
 function branch(points,radii,side,target=wood){
   if(side===3 && target===wood){
     // Titik cabang yang tetap menopang ranting.
     const keep=[0,2,3,4,5];
     points=keep.map(j=>points[j]);radii=keep.map(j=>radii[j]);
   }
   if(side>=10){
     const curve=new T.CatmullRomCurve3(points),n=points.length-1;
     points=curve.getPoints(n*2);
     radii=points.map((_,i)=>T.MathUtils.lerp(radii[Math.floor(i/2)],radii[min(n,Math.floor(i/2)+1)],(i%2)/2));
   }
   if(target===wood)stroke.push([points,radii]);
   let last,dist=0,prev,base=target.p.length/3;
   const perimeter=max(1,Math.round(tau*radii[0]));
   for(let i=0;i<points.length;i++){
    let p=points[i],axis=points[min(i+1,points.length-1)].clone().sub(points[max(i-1,0)]).normalize();
    if(last)dist+=p.distanceTo(last);
    const A=prev?prev.addScaledVector(axis,-prev.dot(axis)).normalize():V().crossVectors(axis,Math.abs(axis.y)>.95?V(0,0,1):up).normalize();
    const B=V().crossVectors(axis,A);prev=A;
    for(let j=0;j<=side;j++){
     let a=tau*j/side+.06*dist,flute=sin(7*a+dist)*.094+.06*cos(a*12.-dist*1.3)+.055*sin(a*4.+dist);
     const n=A.clone().multiplyScalar(cos(a)).addScaledVector(B,sin(a));
     let v=p.clone().addScaledVector(n,radii[i]*(1+flute+.047*sin(29*a+2*dist)));
     target.p.push(...v.toArray());target.n.push(...n.toArray());target.uv.push(j/side*perimeter,dist);
     if(i&&j){let k=base+i*(side+1)+j;target.idx.push(k-1,k,k-side-1,k-1,k-side-1,k-side-2)}
    }
    last=p;
   }
 }
 function spray(pos,dir){
   const n=Math.floor(r()*4),sz=hero?rand(.8,1.37):rand(1.08,1.63)*(pine?1.49:willow?1.72:1.44);
   if(willow)dir.y=-rand(1.5,4.4);
   const Y=dir.clone().normalize(),X=V().crossVectors(Y,V(rand(-1,1),rand(-.3,1),rand(-1,1))).normalize(),Z=V().crossVectors(X,Y);
   const q=(x,y)=>pos.clone().addScaledVector(X,x*sz).addScaledVector(Y,y*sz);
   const light=rand(.83,1.16),tint=rand(.08,.78);
   sprays.push(frame(X.clone().multiplyScalar(sz),Y.clone().multiplyScalar(sz),pos,V(tint,light,n)));
   for(const [x,y,u,v] of arr[n].lines)branch([q(x,y),q(u,v)],[.007,.002],3,fine);
   for(const [x,y,a,w,h] of arr[n].leaves){
     const axis=Y.clone().multiplyScalar(cos(a)).addScaledVector(X,sin(a)).addScaledVector(Z,rand(-.35,.35)).normalize();
     const across=V().crossVectors(axis,Z).applyAxisAngle(axis,rand(-.86,.86));
     leaves.push(frame(across.multiplyScalar(w*sz),axis.multiplyScalar(h*sz),q(x,y),V(r()<.027?1.1:min(1,max(0,tint+rand(-.32,.32))),light*rand(.83,1.17),0)));
   }
 }
 function fork(p,a,len,radius,rise,depth){
   let path=[p],rad=[radius],d=unit(a),side=unit(a+PI/2),steps=depth===3?9:5;
   let phase=r()*tau;
   for(let i=1;i<=steps;i++){
     let t=i/steps,pt=p.clone().addScaledVector(d,t*len).addScaledVector(side,len*(.11*sin(t*5+phase)-.11*sin(phase)+rand(-.04,.04)));
     pt.y+=rise*t+len*(.105*(sin(t*6.5+phase)-sin(phase))+rand(-.045,.045));
     path.push(pt);rad.push(radius*(1-.83*t)*rand(.85,1.1));
   }
   branch(path,rad,[3,4,6,10][depth]);
   if(!depth){
     if(dead)return;
     for(let j=0;j<(hero?4:3);j++){
       let v=unit(a+rand(-1.5,1.5));v.y=rand(-.22,1.24);
       spray(path[j+2],v);
     }
     return;
   }
   for(let j=0;j<(hero?3:2);j++){
     let i=Math.round(steps*(hero?[.45,.73,1]:[.54,1])[j]),s=j===2?rand(-.36,.36):(j?1:-1)*rand(.49,1.26);
     fork(path[i],a+s,len*rand(.47,.74),rad[i]*(j===2?.99:.64),(pine?.04:rand(-.15,.57))*len+.32,depth-1);
   }
 }
 const trunk=[[-.15,-1.2,0,1.83],[0,.15,0,1.32],[-.09,.83,.06,1.11],[-.12,1.66,.05,1.06],[.13,2.5,0,1.05],[.2,3.2,-.15,1.16],[.08,3.79,-.16,.94],[-.29,4.4,-.15,.8],[-.4,5.26,.1,.68],[-.07,5.98,.17,.55],[.55,6.7,-.04,.42],[.65,7.63,-.25,.31],[.94,8.32,-.36,.19],[.68,9.3,-.28,.09]];
 const narrow=birch?.42:pine?.56:type==="beech"?.79:1;
 const pts=trunk.map(([x,y,z],i)=>V(x*narrow+(willow?i*.115:0),y*(pine?1.92:birch?1.36:1),z*narrow));
 branch(pts,trunk.map(p=>p[3]*narrow),hero?38:12);
 const roots=hero?13:7;
 for(let i=0;i<roots;i++){
   let a=tau*i/roots,len=rand(2.6,4.8)*narrow,path=[],rad=[];
   for(let j=0;j<=8;j++){
    let t=j/8,p=unit(a+.13*sin(i+6*t)).multiplyScalar(.33+(len+.19)*t**.79);
    p.y=(hero?tinggi(-142+p.z,-4-p.x)-tinggi(-142,-4):0)+(1-t)**4*1.91-t**5*.39;
    path.push(p);rad.push(narrow*(.39*(1-t)**1.32+.045+.18*sin(3.14*t)));
   }
   branch(path,rad,hero?10:5);
 }
 if(pine){
   for(let j=0;j<23;j++){
     const i=5+Math.floor(j*8/23),t=j*8/23%1;
     const p=pts[i].clone().lerp(pts[i+1],t);
     fork(p,j*2.4,4.5-j*.151,.26-j*.008,.48,1);
   }
 }else for(const [idx,a,len,radius,h] of [
 [5,.13,5.3,.63,1.06],[6,3.28,4.7,.58,1.22],[6,-1.26,4.68,.6,1.83],[7,1.79,3.75,.52,1.26],
 [8,2.54,4.7,.47,1.89],[8,-.63,4.4,.43,1.31],[9,.75,3.9,.39,1.57],[10,-2.38,3.67,.36,1.62],
 [11,.24,2.94,.27,1.87],[11,2.94,3.41,.28,1.37],[12,1.52,2.37,.21,1.65],[13,-1.38,2.31,.12,1.14]
 ])fork(pts[idx],a,len*(birch?.73:1),radius*narrow,h*(willow?.46:hero?1:1.18),hero?3:2);

 function tubes(b){
   const g=new T.BufferGeometry();
   for(const [k,x,n] of [["position",b.p,3],["normal",b.n,3],["uv",b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(x,n));
   g.setIndex(b.idx);return g;
 }
 const result={wood:tubes(wood),stroke};
 if(!dead)Object.assign(result,{fine:tubes(fine),cards:sheets(sprays,true,type),blades:sheets(leaves,false,type),
   leaf: texture(leaf),card:texture(atlas)});
 return result;
}

// Empat proyeksi ortografis dari rangka dan kartu yang sama. Potong hanya
// bagian transparan. Satu atlas dipakai oleh seluruh populasi satu spesies.
function impostor(shape,type,low){
 const size=low?192:320, width=28,height=type==="pinus"?24:20,foot=2;
 const image=canvas(size*4,size,g=>{
   for(let j=0;j<4;j++){
     const a=j*PI/2,C=cos(a),S=sin(a);
     const px=p=>C*p.x-S*p.z;
     g.save();g.translate((j+.5)*size,size*(1-foot/height));g.scale(size/width,-size/height);
     g.lineCap="round";g.strokeStyle=type==="birch"?"#aea899":"#504437";
     for(const [path,r] of shape.stroke){
       for(let i=1;i<path.length;i++){
         const p=path[i-1],q=path[i];
         g.beginPath();g.moveTo(px(p),p.y);g.lineTo(px(q),q.y);
         g.lineWidth=max(.044,r[i]+r[i-1]);g.stroke();
       }
     }
     // Rasterisasi proyeksi daun ke atlas sekali. Kelompokkan per rona
     // agar tidak perlu menyalin kanvas sumber pada setiap ranting.
     if(shape.blades){
       const {position:p,color:c}=shape.blades.attributes;
       const X=i=>C*p.getX(i)-S*p.getZ(i),Y=i=>p.getY(i);
       const palette=type==="pinus"?["#263932","#344b39","#435941","#5e7147"]:
         ["#354129","#505d2e","#66733e","#84904b"];
       for(let shade=0;shade<4;shade++){
         g.fillStyle=palette[shade];g.beginPath();
         for(let i=0;i<p.count;i+=4){
           if(min(3,Math.floor(c.getY(i+2)*7))!==shade)continue;
           const x=(X(i)+X(i+1))*.5,y=(Y(i)+Y(i+1))*.5;
           const u=(X(i+2)+X(i+3))*.5,v=(Y(i+2)+Y(i+3))*.5;
           const dx=(y-v)*.28,dy=(u-x)*.28;
           g.moveTo(x,y);g.lineTo((x+u)*.5+dx,(y+v)*.5+dy);
           g.lineTo(u,v);g.lineTo((x+u)*.5-dx,(y+v)*.5-dy);g.closePath();
         }
         g.fill();
       }
     }
     g.restore();
   }
 });
 const geo=new T.PlaneGeometry(width,height).translate(0,height/2-foot,0);
 const u=geo.attributes.uv;
 for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.25,1-u.getY(i));
 return {geo,map:texture(image)};
}
const clock={value:0};
const wind=`
 vec3 q=(instanceMatrix*vec4(position,1.)).xyz;
 float phase=1.39*uWind+.72*q.x+.53*q.z;
 float wave=sin(phase)+.32*sin(phase*1.94+q.y)+.22*sin(3.2*uWind+q.x*2.1);
 float bend=smoothstep(2.,7.,position.y);
 transformed.x+=.061*wave*bend;
 transformed.y+=.019*sin(phase*1.83+q.y)*bend;
`;
// Dither layar komplementer, termasuk pada shadow pass. Tanpa alpha blending/urutan transparan.
function animate(m,kind){
 m.customProgramCacheKey=()=>"arunika-forest-"+kind;
 m.onBeforeCompile=s=>{
   s.uniforms.uWind=clock;
   s.vertexShader="uniform float uWind; attribute vec4 rangeLOD; varying vec2 intervalLOD;\n"+s.vertexShader
     .replace("#include <begin_vertex>","#include <begin_vertex>\n intervalLOD=rangeLOD.xy;\n"+wind+
       (kind==="wood"?"transformed.y+=dot(position.xz,rangeLOD.zw)*(1.-smoothstep(.0,1.8,position.y));":"")+
       (kind==="far"?"vMapUv.x+=rangeLOD.z;":""));
   s.fragmentShader="varying vec2 intervalLOD;\n"+s.fragmentShader.replace("#include <alphatest_fragment>",`
     #include <alphatest_fragment>
     float dotLOD=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     if(dotLOD<intervalLOD.x || dotLOD>=intervalLOD.y)discard;
   `);
   if(kind==="blades"||kind==="cards")s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>",`
      float throughLeaf=max(0.,dot(-normal,normalize(mat3(viewMatrix)*vec3(-.42,.9,.48))));
      outgoingLight+=diffuseColor.rgb*(.24+throughLeaf*.45)*vec3(1.,.94,.68);
      #include <opaque_fragment>
   `);
 };
 return m;
}
function batch(group,kind,type,geo,map,color,count,low){
 const foliage=kind==="blades"||kind==="cards",far=kind==="far";
 const opt={map,color,side:T.DoubleSide,alphaTest:foliage?.32:far?.22:0};
 const mat=animate(far?new T.MeshBasicMaterial(opt):new T.MeshLambertMaterial({...opt,vertexColors:foliage}),kind);
 const range=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute("rangeLOD",range);
 const mesh=new T.InstancedMesh(geo,mat,count);
 mesh.name=type+"/"+kind;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=!far;
 mesh.castShadow=!far&&!low&&kind!=="fine";
 if(mesh.castShadow)mesh.customDepthMaterial=animate(new T.MeshDepthMaterial({
   depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map,alphaTest:opt.alphaTest
 }),kind);
 group.add(mesh);return mesh;
}
function put(mesh,m,lo,hi,x=0,y=0){
 if(!mesh||hi<=lo)return;
 const i=mesh.count++;
 mesh.setMatrixAt(i,m);
 mesh.geometry.attributes.rangeLOD.setXYZW(i,lo,hi,x,y);
}
let timber;
import {kayu,resetKayu} from "./padat.js";
export function forest(group,locations,quality){
 resetKayu();
 const low=quality==="hemat",sharp=quality==="tajam",families=new Map();
 for(const p of locations){
   if(!families.has(p.type))families.set(p.type,[]);
   families.get(p.type).push(p);
 }
 timber??=bark();
 const pool=[];
 for(const [type,items] of families){
   const shape=tree(type),far=impostor(shape,type,low);
   const add=(k,g,m,c=0xffffff)=>batch(group,k,type,g,m,c,items.length*(k==="far"?2:1),low);
   const wood=add("wood",shape.wood,timber,type==="pinus"?0xf8ad7b:type==="birch"?0xfffbee:0xbdb9a9);
   if(type==="birch")wood.material.color.multiplyScalar(3.6);
   const set={wood,far:add("far",far.geo,far.map,0xffffff)};
   if(type!=="mati"){
     set.fine=add("fine",shape.fine,timber,0xb3a48b);
     set.blades=add("blades",shape.blades,shape.leaf);
     set.cards=add("cards",shape.cards,shape.card);
   }
   for(const p of items){
     const {x,y,z,a,s}=p;
     p.bound=new T.Sphere(V(x,y+8*s,z),16*s);
     p.matrix=new T.Matrix4().makeRotationY(a).scale(V(s,s,s)).setPosition(x,y,z);
     const slope=(dx,dz)=>type==="tua"?0:(tinggi(x+dx,z+dz)-tinggi(x-dx,z-dz))*.5;
     p.dx=slope(cos(a),-sin(a));p.dz=slope(sin(a),cos(a));
     kayu(p,shape.stroke);
   }
   pool.push({items,set,meshes:Object.values(set)});
 }
 const m=new T.Matrix4(),scale=V(),smooth=T.MathUtils.smoothstep;
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 const near=low?5:sharp?10:7,mid=low?15:sharp?31:23;
 return (t,camera)=>{
   if(G.angin)clock.value=t;
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const {items,set,meshes} of pool){
     for(const mesh of meshes)mesh.count=0;
     for(const p of items){
       const x=camera.position.x-p.x,z=camera.position.z-p.z;
       const d=Math.hypot(x,z),boost=p.type==="tua"?1.4:1;
       // Batang di belakang kamera masih dapat menaungi tanah yang tampak.
       if((low||d>32)&&!frustum.intersectsSphere(p.bound))continue;
       if(d>G.jarak+20)continue;
       const a=smooth(jarakLOD(d/boost,G.daun),near,near+4),b=smooth(jarakLOD(d/boost,G.batang),mid,mid+10);
       put(set.wood,p.matrix,0,1-b,p.dx,p.dz);
       put(set.fine,p.matrix,0,1-a);put(set.blades,p.matrix,0,1-a);
       put(set.cards,p.matrix,1-a,1-b);
       if(b>0){
         const yaw=Math.atan2(x,z),view=(yaw-p.a)*2/PI+8,j=Math.floor(view);
         const split=1-b*smooth(view-j,.26,.74);
         m.makeRotationY(yaw).scale(scale.setScalar(p.s)).setPosition(p.x,p.y,p.z);
         put(set.far,m,1-b,split,(j%4)*.25);put(set.far,m,split,1,((j+1)%4)*.25);
       }
     }
     for(const mesh of meshes){
       mesh.castShadow=G.pohon&&!!mesh.customDepthMaterial;mesh.visible=mesh.count>0;
       if(!mesh.visible)continue;
       for(const attribute of [mesh.instanceMatrix,mesh.geometry.attributes.rangeLOD]){
         attribute.clearUpdateRanges();attribute.addUpdateRange(0,attribute.itemSize*mesh.count);
         attribute.needsUpdate=true;
       }
     }
   }
 };
}

// Tajuk monster ikut transform dan animasi badan. Semua daun disatukan dalam satu batch.
let monsterMap;
export function monsterLeaves(body,points,material){
 monsterMap??=texture(oakLeaf());
 const r=rng(812),items=[];
 const twigs=new Batch(),twig=new T.CylinderGeometry(.004,.013,.25,3),twigColor=new T.MeshLambertMaterial({color:0x563d2c});
 for(const p of points)for(let i=0;i<18;i++){
   const a=r()*tau,axis=V(cos(a),r()*1.8-.31,sin(a)).normalize();
   const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis));
   twigs.geo(twig,m.setPosition(p.clone().addScaledVector(axis,.12)));
   const side=V().crossVectors(axis,V(0,1,0)).normalize().applyAxisAngle(axis,r()*PI);
   for(let j=0;j<5;j++){
     const pos=p.clone().addScaledVector(axis,.058*j);
     const y=axis.clone().addScaledVector(side,j===4?0:j%2?1:-1).normalize();
     items.push(frame(V().crossVectors(y,side).multiplyScalar(.13),y.multiplyScalar(.23+r()*.12),pos,V(r(),1,0)));
   }
 }
 twig.dispose();
 body.add(new T.Mesh(twigs.build(),twigColor));
 material.color.set(0xffffff);material.flatShading=false;material.map=monsterMap;
 material.side=T.DoubleSide;material.vertexColors=true;material.alphaTest=.33;material.userData.keepMap=true;
 const mesh=new T.Mesh(sheets(items,false,"ek"),material);
 mesh.userData.dynamic=true;mesh.castShadow=true;mesh.receiveShadow=true;
 material.onBeforeCompile=s=>{
   s.uniforms.uWind=clock;
   s.vertexShader="uniform float uWind;\n"+s.vertexShader.replace("#include <begin_vertex>",
     "#include <begin_vertex>\n transformed.x+=uv.y*.027*sin(uWind*2.23+position.x*5.+position.z*2.);");
 };
 body.add(mesh);
}
