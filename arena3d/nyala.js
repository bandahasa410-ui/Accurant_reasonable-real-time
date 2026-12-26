// Satu shader untuk anglo, obor dan perapian.
import * as T from "three";
export const vertexShader=`
varying vec2 st;
void main(){
  st=uv;
  vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
  p.xyz+=vec3(position.x*length(modelViewMatrix[0].xyz),0.,0.)+modelViewMatrix[1].xyz*position.y;
  gl_Position=projectionMatrix*p;
}`;
export const fragmentShader=`
varying vec2 st;
uniform float waktu;
uniform float dekat;
#ifdef BIAS
  uniform sampler2D latar;
  uniform vec2 asal;
  uniform float siap;
#endif
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float derau(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float lidah(vec2 p,float phase,float tinggi,float lebar){
  float y=p.y/tinggi;
  float geser=.096*sin(y*7.-waktu*4.+phase)+.077*sin(5.*y-5.7*waktu+phase*3.);
  float sisi=abs(p.x-geser*(.47+y))/lebar;
  return 1.-length(vec2(sisi*(.78+.41*y),y));
}
void main(){
  vec2 p=st*vec2(3.4,3.7)-vec2(1.7,.15);
  float y=max(p.y,0.),t=waktu;
  vec2 stream=vec2(p.x*3.1,y*1.66-t*2.35);
  float n=derau(stream)*.59+derau(stream*2.14+13.)*.29+derau(stream*4.18)*.12;
  float swirl=derau(stream*1.34+4.2)-.5;
  vec2 q=p+vec2((n-.46)*(.22+.39*y)-.09*y,swirl*.38);
  float h=1.26+.16*sin(t*5.3)+.08*sin(t*8.1);
  float s=lidah(q,2.,h,.39);
  s=max(s,lidah(q-vec2(.285,0.),1.,.87+.18*cos(t*6.),.225)*.89);
  s=max(s,lidah(q+vec2(.35,0.),4.,.88+.16*sin(t*5.),.19)*.86);
  s+=.63*(n-.51)+.24*swirl;
  float edge=smoothstep(-.093,.097,s)*smoothstep(-.11,.12,p.y);
  vec3 fire=mix(vec3(.86,.105,.016),vec3(1.,.47,.036),smoothstep(.01,.29,s));
  fire=mix(fire,vec3(1.,.806,.20),smoothstep(.26,.47,s));
  fire=mix(fire,vec3(1.,.996,.795),smoothstep(.415,.67,s));
  float glow=exp(-2.7*length(vec2(p.x,(y-.46)*.85)))*(.84+.19*n);
  float trail=p.x-y*.19-swirl*.44;
  float smoke=(.08+.225*n)*smoothstep(.5,1.6,y)*(1.-smoothstep(.04,.39+y*.17,abs(trail)))
              *(1.-smoothstep(1.71,3.44,y))*dekat;
  float a=glow+smoke;
  vec3 c=vec3(.58,.535,.48)*smoke+vec3(1.,.365,.052)*glow;
  #ifdef BIAS
    // Salin hanya petak 128 px di belakang udara panas. Warna sudah sRGB.
    vec2 uv=(gl_FragCoord.xy-asal)/128.;
    vec2 d=abs(uv-.5);
    float mask=(1.-smoothstep(.32,.47,max(d.x,d.y)))*siap*dekat;
    vec3 bg=texture2D(latar,uv+vec2(swirl,n-.5)*.035).rgb;
    c+=bg*mask*(1.-a);a+=mask*(1.-a);
  #endif
  #ifdef OBOR
    for(int j=0;j<5;j++){
      float k=float(j),lift=fract(t*.61+k*.217);
      vec2 delta=p-vec2(.38*sin(k*42.+lift*3.)+lift*.33,.3+lift*1.96);
      float spark=(1.-smoothstep(.006,.034,length(delta*vec2(1.,.46))))*(1.-lift);
      c+=spark*vec3(1.,.66,.1);a+=spark;
    }
  #endif
  c=mix(c,fire,edge);a=mix(a,1.,edge);
  gl_FragColor=vec4(c/max(.001,a),a*smoothstep(0.,.06,st.y)*(1.-smoothstep(.76,1.,abs(2.*st.x-1.))));
}`;


export function obor(parent,pos,size){
  const waktu={value:0};
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,defines:{OBOR:1},
    uniforms:{waktu,dekat:{value:1}},transparent:true,depthWrite:false});
  const o=new T.Mesh(new T.PlaneGeometry(3.4,3.7).translate(0,1.85,0),mat);
  o.scale.setScalar(size);o.position.copy(pos);o.renderOrder=4;parent.add(o);
  return waktu;
}
