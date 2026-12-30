// Waktu GLB -> detik aksi. Mantra dan pose memakai kurva waktu yang sama.
// Titik penting: ayunan pertama 0,20, Datura tiba 0,50, pusaran penuh sebelum tick terakhir.
const jadwal = [
  [[0,0],[.421,.2],[1.209,.54],[1.9,.81]],
  [[0,0],[.26,.2],[2.7,2.08]],
  [[0,0],[1.25,.39],[1.35,.5],[4.6,3.75]],
  [[0,0],[.36,.30],[2.58,1.94],[3.2,2.46]]
];
function waktu(slot,t,balik) {
  const keys=jadwal[slot], a=balik?1:0, b=1-a;
  let i=1;
  while(i<keys.length-1 && keys[i][a]<t) ++i;
  const p=keys[i-1], q=keys[i];
  return p[b]+(q[b]-p[b])*(t-p[a])/(q[a]-p[a]);
}
export const waktuPose=(slot,t)=>waktu(slot,t,false);

// Satu set per Eric. Instance berbagi geometri, termasuk 102 helai pada skill 4.
export function efekEric(T,gl,read,hero,tip,scene) {
  const cache=[], aktif=new Map(), materials=new Map();
  const pos=new T.Vector3(), rot=new T.Quaternion(), scale=new T.Vector3();
  const dest=new T.Vector3(), mat=new T.Matrix4(), inv=new T.Quaternion();
  const axis=new T.Vector3(0,0,1), ray=new T.Vector3(), orient=new T.Quaternion();
  function prepare(slot) {
    const clip=gl.animations[gl.animations.length-4+slot];
    const root=new T.Group(), nodes=new Map(), buckets=new Map();
    root.name="EricFX:"+clip.name;
    let end=0;
    for(const {sampler,target:{node,path}} of clip.channels) {
      const n=gl.nodes[node];
      if(n.mesh==null || n.skin!=null) continue;
      if(!buckets.has(n.mesh)) buckets.set(n.mesh,{count:0,list:[]});
      if(!nodes.has(node)) {
        const bucket=buckets.get(n.mesh);
        bucket.count++;
        nodes.set(node,{name:n.name,bucket,urutan:nodes.size});
      }
      const s=clip.samplers[sampler], t=read(s.input), val=read(s.output);
      end=Math.max(end,t[t.length-1]);
      nodes.get(node)[path]=path==="rotation" ? new T.QuaternionLinearInterpolant(t,val,4)
                                              : new T.LinearInterpolant(t,val,3);
    }
    for(const [id,b] of buckets) for(const p of gl.meshes[id].primitives) {
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.BufferAttribute(read(p.attributes.POSITION),3));
      geo.setAttribute("color",new T.BufferAttribute(read(p.attributes.COLOR_0),3));
      geo.setIndex(new T.BufferAttribute(read(p.indices),1));
      if(!materials.has(p.material)) {
        const opacity=gl.materials[p.material].pbrMetallicRoughness.baseColorFactor[3];
        const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,opacity,
          transparent:opacity<1,depthWrite:opacity===1,toneMapped:false});
        m.forceSinglePass=true;
        materials.set(p.material,m);
      }
      const mesh=new T.InstancedMesh(geo,materials.get(p.material),b.count);
      mesh.name=gl.meshes[id].name;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.visible=false;
      b.list.push(mesh);
      root.add(mesh);
    }
    return {root,nodes:[...nodes.values()],end};
  }
  function stop(f) {
    f.root.removeFromParent();
    aktif.delete(f.slot);
  }
  function play(slot,yaw,target=null) {
    if(aktif.has(slot)) stop(aktif.get(slot));
    const data=cache[slot]??=prepare(slot), root=data.root;
    root.position.copy(hero.position);
    root.rotation.set(0,yaw,0);
    for(const mesh of root.children) mesh.visible=false;
    scene.add(root);
    const f={...data,slot,age:0,target,released:false,hit:false,last:hero.position.clone(),
      endPoint:new T.Vector3(0,1.16,5.5).applyQuaternion(root.quaternion).add(root.position),
      release(){ this.released=true; },
      impact(point,hit){
        this.hit=hit;
        this.endPoint.copy(point);
        this.contact=this.age;
      }
    };
    aktif.set(slot,f);
    return f;
  }
  function update(dt) {
    for(const f of aktif.values()) {
      const {slot,root}=f;
      f.age+=dt;
      if(f.last.distanceToSquared(hero.position)>100 || (!f.released && f.age>(slot%2 ? .38 : .2)+.11)) {
        stop(f); continue;
      }
      f.last.copy(hero.position);
      if(slot===1 || slot===3 || (slot===2 && f.age<.39) || !f.released)
        root.position.copy(hero.position);
      inv.copy(root.quaternion).invert();
      let time=waktu(slot,f.age,true);
      if(slot===0) {
        // Lima bilah, satu tabrakan.
        if(f.age>1){ stop(f); continue; }
        if(f.contact!=null) time=1.209+(f.age-f.contact)*2.55;
        else if(f.age>.2) time=Math.min(1.208,.421+.788*(f.age-.2)/Math.max(.09,(f.arrival??.54)-.2));
        dest.copy(f.endPoint).sub(root.position).applyQuaternion(inv);
      }
      if(slot===2) {
        const p=f.target?.();
        if(!p){ stop(f); continue; }
        dest.copy(p).sub(root.position).applyQuaternion(inv);
        dest.y+=1.16;
      }
      if(time>=f.end){ stop(f); continue; }
      for(const mesh of root.children) mesh.count=0;
      for(const n of f.nodes) {
        const g=hero.userData.visual;
        if(g){
          if(!g.ledak&&n.name.includes("_Ledakan"))continue;
          if(!g.jejak&&n.name.includes("_Jejak"))continue;
          if(!g.bentur&&/_(Kena|Hantaman)/.test(n.name))continue;
          if(/_(Helai|Arus|Gugur|Hembus)/.test(n.name)&&((n.urutan*37)%100)>=20+20*g.skill)continue;
        }
        scale.fromArray(n.scale.evaluate(time));
        if(scale.lengthSq()<1e-7) continue;
        pos.fromArray(n.translation.evaluate(time));
        rot.fromArray(n.rotation.evaluate(time));
        if(n.name.endsWith("_Mantra")) {
          tip.getWorldPosition(pos).sub(root.position).applyQuaternion(inv);
        } else if(slot===0) {
          if(n.name.includes("_Kena") && !f.hit) continue;
          const k=T.MathUtils.clamp((pos.z-.9)/4.6,0,1);
          pos.x+=dest.x*k; pos.y+=(dest.y-1.16)*k; pos.z+=(dest.z-5.5)*k;
        } else if(slot===2) {
          if(n.name.endsWith("_Kilat")) {
            // Ubah arah dan panjang kilat saja, agar daun dan heliks tetap proporsional.
            const z=pos.z;
            pos.set(.03,1.23,.66);
            ray.copy(dest).sub(pos);
            const ratio=ray.length()/3.06;
            scale.z*=ratio;
            orient.setFromUnitVectors(axis,ray.normalize());
            rot.premultiply(orient);
            pos.addScaledVector(ray,(z-.66)*ratio);
          } else if(n.name==="Datura_Daun") {
            const k=T.MathUtils.clamp((pos.z-.66)/3.06,0,1);
            pos.x+=dest.x*k; pos.y+=(dest.y-1.16)*k; pos.z+=(dest.z-3.72)*k;
          } else if(!n.name.includes("_Aura")) {
            pos.x+=dest.x; pos.y+=dest.y-1.16; pos.z+=dest.z-3.72;
          }
        } else if(slot===3) {
          if(n.name.includes("_Helai")) { pos.x*=1.45; pos.z*=1.45; }
          else {
            const r=n.name.includes("_Gelombang")?3.9/1.966:1.45;
            scale.x*=r; scale.z*=r;
          }
        }
        mat.compose(pos,rot,scale);
        for(const mesh of n.bucket.list) mesh.setMatrixAt(mesh.count++,mat);
      }
      for(const mesh of root.children) {
        mesh.visible=mesh.count>0;
        if(mesh.visible) mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }
  function clear(){ for(const f of aktif.values()) stop(f); }
  return {play,update,clear};
}
