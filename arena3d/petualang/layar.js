import * as T from "three";
import {G,mulai,simpan,preset} from "./grafis.js";

// Hanya kanvas 3D yang melewati penyaring. DOM HUD memakai resolusi layar.
export function layar(renderer,camera,scene,sun,k){
  let target,quad,post,cam;
  mulai(k,g=>{
    renderer.setPixelRatio((devicePixelRatio||1)*g.res/100);
    renderer.domElement.style.filter="brightness("+g.terang+"%) contrast("+g.kontras+"%)";
    camera.fov=g.fov;camera.updateProjectionMatrix();
    document.body.classList.toggle("fps-on",g.monitor||new URLSearchParams(location.search).has("fps"));
    scene.fog.density=.0072*g.kabut/100*(.64+52/g.jarak);
    const s=sun.shadow,c=s.camera,d=g.jangkau;
    renderer.shadowMap.enabled=g.bayang>0;
    renderer.shadowMap.autoUpdate=g.bayang!==1;
    renderer.shadowMap.needsUpdate=true;
    sun.shadow.radius=1+g.bayang*.44;
    const n=Math.min(g.peta,renderer.capabilities?.maxTextureSize||4096);
    if(s.mapSize.x!==n){s.map?.dispose();s.map=null;s.mapSize.set(n,n)}
    c.left=c.bottom=-d;c.top=c.right=d;c.updateProjectionMatrix();
    if(!g.aa&&!g.tajam){target?.dispose();target=null}
  });
  const size=new T.Vector2();
  function render(){
    if((!G.aa&&!G.tajam)||!renderer.setRenderTarget)return renderer.render(scene,camera);
    renderer.getDrawingBufferSize(size);
    if(!target)target=new T.WebGLRenderTarget(size.x,size.y);
    target.setSize(size.x,size.y);
    if(!quad){
      post=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
      quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
        uniforms:{tex:{value:null},px:{value:new T.Vector2()},aa:{value:0},sharp:{value:0}},
        vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader:`uniform sampler2D tex;uniform vec2 px;uniform float aa,sharp;varying vec2 v;
        float l(vec3 c){return dot(c,vec3(.299,.587,.114));}
        void main(){
          vec3 c=texture2D(tex,v).rgb;
          vec3 a=texture2D(tex,v+px*vec2(-1,-1)).rgb,b=texture2D(tex,v+px*vec2(1,-1)).rgb,
               d=texture2D(tex,v+px*vec2(-1,1)).rgb,e=texture2D(tex,v+px).rgb;
          vec2 dir=vec2(l(d+e-a-b),l(a+d-b-e));
          float m=max(max(l(a),l(b)),max(l(d),l(e))),n=min(min(l(a),l(b)),min(l(d),l(e)));
          vec3 outC=c;
          if(aa>0.&&m-n>max(.012,m*.1)){
            dir=px*clamp(dir/(min(abs(dir.x),abs(dir.y))+.03*l(a+b+d+e)+.006),-aa*3.,aa*3.);
            vec3 f=.5*(texture2D(tex,v-dir/6.).rgb+texture2D(tex,v+dir/6.).rgb);
            if(aa>1.){
              vec3 q=.5*f+.25*(texture2D(tex,v-dir*.5).rgb+texture2D(tex,v+dir*.5).rgb);
              if(l(q)>=n&&l(q)<=m)f=q;
            }
            outC=mix(c,f,.85);
          }
          gl_FragColor=vec4(max(vec3(0.),outC+sharp*(c-.25*(a+b+d+e))),1.);
          #include <colorspace_fragment>
        }`
      }));post.add(quad);
    }
    const u=quad.material.uniforms;
    u.tex.value=target.texture;u.px.value.set(1/size.x,1/size.y);u.aa.value=G.aa;u.sharp.value=G.tajam/150;
    renderer.setRenderTarget(target);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.info.autoReset=false;
    renderer.render(post,cam);renderer.info.autoReset=true;
  }
  return {render,cepat:k=>simpan(preset(k==="hemat"?0:3)),lepas(){target?.dispose();quad?.geometry.dispose();quad?.material.dispose()}};
}
