// Satu unggun di Kemah Pemburu. Satu bidang untuk nyala, asap dan pijar.
// Semua variasi mengikuti waktu shader, tanpa membuat objek per bingkai.
import * as T from "three";
import {M4,rng,canvasTex} from "../lib.js";

import {vertexShader,fragmentShader} from "../nyala.js";
export function unggun(group,grond,eye,hemat,{x=0,z=6,scale=1}={}){
  const y=grond(0,6);
  const bed=new T.Group();
  bed.rotation.set(Math.atan((grond(0,5)-grond(0,7))/2),0,Math.atan((grond(1,6)-grond(-1,6))/2));
  const root=new T.Group();root.position.set(x,y,z);root.scale.setScalar(scale);root.name="Unggun Pemburu";group.add(root);
  const r=rng(777);
  // Alur kulit terbakar dan retakan menyala di sela arang.
  const bark=canvasTex(128,256,g=>{
    g.fillStyle="#271713";g.fillRect(0,0,128,256);
    for(let j=0;j<460;j++){
      let x=r()*128,z=r()*256;
      g.lineWidth=.7+2*r();
      g.strokeStyle=j%19===0&&z>43&&z<174?"#fc5409":j%4===0?"#79472c":"#150e0c";
      g.beginPath();g.moveTo(x,z);
      for(let k=0;k<8;k++)g.lineTo(x+=r()*3-1.5,z+=r()*5);
      g.stroke();
    }
  });
  const ash=new T.Mesh(new T.CircleGeometry(1.19,23),new T.MeshLambertMaterial({color:0x31251e,side:T.DoubleSide}));
  ash.geometry.rotateX(-Math.PI/2);
  const pos=ash.geometry.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,grond(pos.getX(i),6+pos.getZ(i))-y+.036);
  ash.geometry.computeVertexNormals();ash.receiveShadow=true;root.add(ash);
  const logs=new T.InstancedMesh(new T.CylinderGeometry(.107,.142,1.47,8),
    new T.MeshLambertMaterial({map:bark,emissiveMap:bark,emissive:0xff7923,emissiveIntensity:.83}),9);
  for(let j=0;j<9;j++){
    const a=j*Math.PI*2/9;
    logs.setMatrixAt(j,M4(.26*Math.sin(a),.248+r()*.109,.26*Math.cos(a),1.37+r()*.34,a,.21));
  }
  logs.receiveShadow=true;bed.add(logs);root.add(bed);
  const coals=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshBasicMaterial(),54);
  for(let j=0;j<54;j++){
    const a=j*2.4,d=.12+.68*r(),k=.032+r()*.054;
    coals.setMatrixAt(j,M4(Math.sin(a)*d,.08+r()*.095,Math.cos(a)*d,r(),a,0,k,.74*k,k));
    coals.setColorAt(j,new T.Color([0xf54609,0xfb8f24,0x842810,0x451b0c][j%4]));
  }
  bed.add(coals);
  const waktu={value:0},dekat={value:1};
  const uniforms={waktu,dekat};
  const material=new T.ShaderMaterial({uniforms,defines:hemat?{}:{BIAS:1},
    vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const flame=new T.Mesh(new T.PlaneGeometry(3.4,3.7).translate(0,1.85,0),material);
  flame.renderOrder=4;root.add(flame);
  if(!hemat){
    const tex=new T.FramebufferTexture(128,128),asal=new T.Vector2(),size=new T.Vector2(),p=new T.Vector3();
    uniforms.latar={value:tex};uniforms.asal={value:asal};uniforms.siap={value:0};
    material.addEventListener("dispose",()=>tex.dispose());
    flame.onBeforeRender=(renderer,scene,camera)=>{
      uniforms.siap.value=0;
      if(dekat.value<=0||renderer.getRenderTarget())return;
      renderer.getDrawingBufferSize(size);
      p.setFromMatrixPosition(root.matrixWorld);p.y+=1.51;p.project(camera);
      asal.set(Math.floor((p.x+1)*size.x*.5)-64,Math.floor((p.y+1)*size.y*.5)-64);
      if(p.z>1||p.z< -1||asal.x<0||asal.y<0||asal.x+128>size.x||asal.y+128>size.y)return;
      renderer.copyFramebufferToTexture(tex,asal);uniforms.siap.value=1;
    };
  }
  const n=hemat?13:27;
  const ember=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{waktu},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
    uniform float waktu;
    varying float fade;
    varying vec2 st;
    void main(){
      vec3 seed=instanceMatrix[3].xyz;
      float a=fract(waktu*(.46+.46*seed.y)+seed.z);
      vec3 pos=vec3(seed.x+.10*sin(a*10.+seed.y*11.)+a*.43,.32+a*(1.5+1.42*seed.y),seed.z-.5);
      vec4 v=modelViewMatrix*vec4(pos,1.);
      v.xy+=position.xy*vec2(.014+.017*seed.z,.044+.054*seed.y);
      gl_Position=projectionMatrix*v;st=uv;fade=(1.-a*a);
    }`,
    fragmentShader:`varying float fade;varying vec2 st;void main(){
      gl_FragColor=vec4(1.,.35+.42*fade,.16,fade*(1.-smoothstep(.1,.5,length(st-.5))));
    }`
  }),n);
  for(let i=0;i<n;i++)ember.setMatrixAt(i,M4(r()-.5,r(),r()));
  ember.boundingSphere=new T.Sphere(new T.Vector3(0,1.5,0),2.5);
  ember.renderOrder=5;root.add(ember);
  const light=new T.PointLight(0xff802b,0,7,2);
  light.position.y=1.07;root.add(light);
  return t=>{
    const d=Math.hypot(eye.x-group.position.x-x,eye.z-group.position.z-z);
    waktu.value=t;
    dekat.value=1-T.MathUtils.smoothstep(d,hemat?8:14,hemat?14:25);
    ember.visible=coals.visible=d<(hemat?17:32);
    ember.count=Math.ceil(n*(.25+.75*dekat.value));
    light.visible=d<(hemat?14:25);
    light.intensity=(14+1.5*Math.sin(5.3*t)+.83*Math.sin(13.1*t)+.56*Math.sin(18*t))*dekat.value;
  };
}
