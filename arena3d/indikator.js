// Pola dasar disimpan sebagai tekstur putih. Warna mengikuti elemen dan keadaan bidikan.
export function penunjuk(T,scene,ground) {
  const root=new T.Group(), pool={};
  root.name="Indikator bidik"; root.visible=false; scene.add(root);
  const white="#fff", tau=2*Math.PI;
  function paint(kind) {
    const c=document.createElement("canvas"); c.width=c.height=512;
    const g=c.getContext("2d"); g.translate(256,256);
    g.lineCap="round";g.lineJoin="round";g.strokeStyle=g.fillStyle=white;
    g.shadowColor="#ddfff8";g.shadowBlur=6;
    function arc(r,w,a=0,b=tau,alpha=1) {
      g.globalAlpha=alpha;g.lineWidth=w;g.beginPath();g.arc(0,0,r,a,b);g.stroke();
    }
    function shape(coords,alpha=1,w=0) {
      g.globalAlpha=alpha;g.beginPath();g.moveTo(coords[0],coords[1]);
      for(let i=2;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);
      if(w){g.lineWidth=w;g.stroke();}else{g.closePath();g.fill();}
    }
    function radial(r,opacity) {
      g.globalAlpha=opacity;
      const grad=g.createRadialGradient(0,0,r*.12,0,0,r);
      grad.addColorStop(0,"#ffffff05");grad.addColorStop(.8,"#ffffff40");grad.addColorStop(1,white);
      g.fillStyle=grad;g.beginPath();g.arc(0,0,r,0,tau);g.fill();g.fillStyle=white;
    }
    if(kind==="path") {
      shape([-108,253,-108,-142,-208,-110,0,-247,208,-110,108,-142,108,253],.18);
      for(const k of [-1,1]){
        shape([k*107,236,k*107,-144,k*194,-116,0,-244],.94,8);
        shape([k*82,218,k*82,-121],.52,3);
      }
      shape([-136,-136,0,-227,136,-136,0,-182],1);
      for(let n=0;n<4;n++){const y=n*75-83;shape([-53,y+19,0,y,53,y+19,0,y-13],.95-n*.16);}
    }else if(kind==="lock"){
      arc(161,4,0,tau,.66);
      for(let i=0;i<4;i++){
        arc(184,13,.12,1.45,.97);
        shape([-33,-242,0,-167,33,-242,0,-225]);
        shape([-10,-136,0,-110,10,-136]);
        g.rotate(tau/4);
      }
    }else if(kind==="crest"){
      shape([-106,-100,0,-28,106,-100,0,63]);
      shape([0,-192,37,-130,0,-74,-37,-130]);
    }else{
      const healing=kind==="heal", storm=kind==="storm";
      radial(245,storm ? .38:.25);
      arc(244,3.5,0,tau,.94);arc(222,1.5,0,tau,.6);
      for(let i=0;i<48;i++){
        shape([0,215,0,i%3?220:228],.63,i%3?2:4);
        g.rotate(tau/48);
      }
      for(let i=0;i<8;i++){
        arc(234,5,.07,tau/8-.07,.9);
        shape([0,-250,8,-234,0,-211,-8,-234]);
        if(healing) {
          g.globalAlpha=.72;g.beginPath();g.moveTo(0,-80);
          g.bezierCurveTo(-46,-116,-23,-156,0,-187);g.bezierCurveTo(36,-127,27,-110,0,-80);
          g.stroke();shape([0,-82,0,-154],.65,3);
        }
        if(storm){
          g.globalAlpha=.74;g.beginPath();g.moveTo(-20,-198);
          g.quadraticCurveTo(118,-165,102,-44);g.quadraticCurveTo(101,-143,-20,-198);g.fill();
        }
        g.rotate(tau/8);
      }
    }
    return new T.CanvasTexture(c);
  }
  function show(kind,x,z,w,h,angle,color,opacity){
    let o=pool[kind];
    if(!o){
      const marker=kind==="crest", mat=new T.MeshBasicMaterial({map:paint(kind),transparent:true,
        depthTest:!marker,depthWrite:false,side:T.DoubleSide,toneMapped:false,fog:false});
      mat.forceSinglePass=true;
      o=pool[kind]=marker?new T.Sprite(new T.SpriteMaterial({map:mat.map,depthTest:false,depthWrite:false,fog:false})):
        new T.Mesh(new T.PlaneGeometry(1,1,24,24).rotateX(-Math.PI/2),mat);
      o.name=kind;o.renderOrder=marker?16:kind==="path"?12:11;
      o.frustumCulled=false;root.add(o);
    }
    o.visible=true;o.material.color.set(color);o.material.opacity=opacity;
    if(kind==="crest") {o.position.set(x,h,z);o.scale.setScalar(w);return;}
    o.position.set(x,0,z);o.scale.set(w,1,h);o.rotation.y=angle;
    const pos=o.geometry.attributes.position, cs=Math.cos(angle),sn=Math.sin(angle);
    for(let i=0;i<pos.count;i++){
      const dx=pos.getX(i)*w,dz=pos.getZ(i)*h;
      pos.setY(i,.064+ground(x+cs*dx+sn*dz,z-sn*dx+cs*dz));
    }
    pos.needsUpdate=true;
  }
  function draw(p,sk,aim,t,point,target,locked,accent) {
    root.visible=true;
    for(const o of root.children)o.visible=false;
    const storm=sk.k==="nova", heal=sk.k==="heal", self=storm||heal;
    const r=heal?1.65:storm?sk.d/2:sk.r||sk.dist||3;
    const bad=aim.cancel || (locked && !target);
    const color=bad?0xff8069:heal?0x8aeeff:storm?0x59ffcf:locked?0xb4ff6c:accent;
    const pulse=.88+.11*Math.sin(t*7);
    show(heal?"heal":storm?"storm":"radius",p.x,p.z,2.1*r,2.1*r,(storm?-.46:.17)*t,color,self?pulse:.64);
    if(self)return;
    const q=target?.g.position??point;
    const len=q?Math.hypot(q.x-p.x,q.z-p.z):r;
    const a=q?Math.atan2(q.x-p.x,q.z-p.z):aim.yaw;
    const width=sk.k==="cone"?2*r*Math.tan((sk.ang||60)*Math.PI/360):locked ? .65:Math.max(.88,(sk.w||.65)*1.8);
    if(len>.1)show("path",p.x+Math.sin(a)*len/2,p.z+Math.cos(a)*len/2,width,len,a+Math.PI,color,pulse);
    if(point)show("area",q.x,q.z,(sk.d||2)*1.05,(sk.d||2)*1.05,-t*.3,color,pulse);
    if(target){
      const size=Math.max(1.48,target.r*3.7);
      show("lock",q.x,q.z,size,size,t*.7,0xffca83,1);
      show("crest",q.x,q.z,.64,q.y+(target.tinggi||1.9)+.34+.06*Math.sin(t*6),0,0xffdb92,1);
    }
  }
  return {draw,hide:()=>{root.visible=false;}};
}
