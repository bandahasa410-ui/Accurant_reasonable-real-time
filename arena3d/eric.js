// Pembaca khusus Eric - Leaf magic.glb. Pose dan sihir menggunakan satu sumber.
import {efekEric,waktuPose} from "./ericfx.js";
let sumber;
export function siapkanEric() {
  return sumber ??= fetch(new URL("./eric.glb", import.meta.url)).then(r => {
    if (!r.ok) throw Error("Eric GLB " + r.status);
    return r.arrayBuffer();
  }).then(bacaEric).catch(err => {
    console.warn("Model Eric tidak termuat", err);
    sumber = null;
    return null;
  });
}

export function bacaEric(buffer) {
  const head = new DataView(buffer), n = head.getUint32(12,true);
  if (head.getUint32(0,true)!==0x46546c67 || head.getUint32(8,true)!==buffer.byteLength)
    throw Error("Berkas GLB Eric tidak lengkap");
  const gl = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
  const types = {5121:Uint8Array,5123:Uint16Array,5126:Float32Array};
  const sizes = {SCALAR:1,VEC3:3,VEC4:4,MAT4:16};
  function read(i) {
    const a=gl.accessors[i], v=gl.bufferViews[a.bufferView];
    return new types[a.componentType](buffer,28+n+(v.byteOffset||0)+(a.byteOffset||0),a.count*sizes[a.type]);
  }
  return function buildEric(T) {
    const group=new T.Group(), bones={}, skin=gl.skins[0];
    group.name="Eric_Leaf_magic";
    const joints=skin.joints.map(i=>{
      const b=new T.Bone(), node=gl.nodes[i];
      b.name=node.name;
      b.position.fromArray(node.translation);
      if(node.rotation) b.quaternion.fromArray(node.rotation);
      return bones[b.name]=b;
    });
    joints.forEach((b,i)=>{for(const j of gl.nodes[i].children||[]) if(joints[j]) b.add(joints[j]);});
    group.add(bones.root);
    const inv=read(skin.inverseBindMatrices);
    const skeleton=new T.Skeleton(joints,joints.map((_,i)=>new T.Matrix4().fromArray(inv,16*i)));
    const opt={vertexColors:true,side:T.DoubleSide};
    const mats=[new T.MeshStandardMaterial({...opt,roughness:.84}),new T.MeshBasicMaterial(opt)];
    const attr={POSITION:"position",NORMAL:"normal",COLOR_0:"color",JOINTS_0:"skinIndex",WEIGHTS_0:"skinWeight"};
    for(const node of gl.nodes.filter(o=>o.skin===0)) {
      for(const p of gl.meshes[node.mesh].primitives){
        const geo=new T.BufferGeometry();
        for(const [k,i] of Object.entries(p.attributes)) {
          const a=gl.accessors[i];
          geo.setAttribute(attr[k],new T.BufferAttribute(read(i),sizes[a.type],!!a.normalized));
        }
        geo.setIndex(new T.BufferAttribute(read(p.indices),1));
        const mesh=new T.SkinnedMesh(geo,mats[p.material]);
        mesh.name=node.name+"_"+p.material;
        mesh.bind(skeleton,new T.Matrix4());
        mesh.frustumCulled=false;
        group.add(mesh);
      }
    }
    // Durasi gerakan mengikuti waktu aksi game. Ketinggian lompat ditangani fisika.
    function clip(i,duration) {
      const a=gl.animations[i], tracks=[];
      for(const {sampler,target:{node,path}} of a.channels) {
        if(!joints[node]) continue;
        const s=a.samplers[sampler], times=read(s.input).slice(), values=read(s.output).slice();
        if(i>=7) for(let j=0;j<times.length;j++) times[j]=waktuPose(i-7,times[j]);
        const rot=path==="rotation", Track=rot?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
        if(i===3 && node===1 && path==="translation")
          for(let j=1;j<values.length;j+=3) values[j]=Math.min(.9,values[j]);
        tracks.push(new Track(joints[node].name+(rot?".quaternion":path==="scale"?".scale":".position"),times,values));
      }
      const c=new T.AnimationClip(a.name,-1,tracks);
      if(duration){ if(i<7) for(const t of tracks)t.scale(duration/c.duration); c.duration=duration; c.trim(); }
      return c;
    }
    const attacks=Array.from({length:7},(_,i)=>{
      const up=i===4||i===6;
      return {clip:clip(4+i,up ? .95:.6),release:up ? .38:.2,chain:up ? .7:.4,cancel:up ? .6:.3};
    });
    const [atk1,atk2,atk3,cast1,,,cast2]=attacks.map(a=>a.clip);
    // Bilah serangan dasar dan jejaknya dari mesh Basic_Attack GLB Eric.
    let blade;
    function createBlade() {
      if (!blade) {
        blade=new T.Group(); blade.name="Eric · Bilah daun";
        for(const id of [9,10]) for(const p of gl.meshes[id].primitives){
          const g=new T.BufferGeometry();
          g.setAttribute("position",new T.BufferAttribute(read(p.attributes.POSITION),3));
          g.setAttribute("color",new T.BufferAttribute(read(p.attributes.COLOR_0),3));
          g.setIndex(new T.BufferAttribute(read(p.indices),1));
          const opacity=gl.materials[p.material].pbrMetallicRoughness.baseColorFactor[3];
          const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,
            opacity,transparent:opacity<1,depthWrite:opacity===1});
          m.forceSinglePass=true;
          const part=new T.Mesh(g,m); blade.add(part);
          if(id===10) {const cross=part.clone();cross.rotation.y=Math.PI/2;blade.add(cross);}
        }
        blade.scale.set(2,1.72,2);
      }
      return blade.clone();
    }
    let combo=0;
    return {group,bones,skeleton,createBlade,staff:bones.wand,staffTip:bones.projectile,attacks,
      basic:()=>combo++%3, skill:i=>3+i,
      createEffects:scene=>efekEric(T,gl,read,group,bones.projectile,scene),
      clips:{idle:clip(0),jog:clip(1),run:clip(2),jump:clip(3,.707),atk1,atk2,atk3,cast1,cast2}};
  };
}
