// Indeks kayu mengikuti bentuk sumber, terpisah dari pergantian LOD dan sel.
import {dekRaja} from "./medan.js";
const grid=new Map(), key=(x,z)=>Math.floor(x/5)+1024*Math.floor(z/5);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export function resetKayu(){grid.clear()}
export function kayu(p,strokes){
  const transform=v=>{
    const t=clamp(v.y/1.8,0,1),q=v.clone().applyMatrix4(p.matrix);
    q.y+=(v.x*p.dx+v.z*p.dz)*p.s*(1-t*t*(3-2*t));
    return q;
  };
  for(const [path,radii] of strokes){
    if(radii[0]*p.s<.092)continue;
    let a=transform(path[0]);
    for(let i=1;i<path.length;i++){
      const r=(radii[i-1]+radii[i])*.5*p.s;
      if(r<.075)break;
      const b=transform(path[i]),dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y;
      const c={x:a.x,y:a.y,z:a.z,dx,dy,dz,r,lo:Math.min(a.y,b.y)-r,hi:Math.max(a.y,b.y)+r};
      const pad=r+.65;
      for(let x=Math.floor((Math.min(a.x,b.x)-pad)/5);x<=Math.floor((Math.max(a.x,b.x)+pad)/5);x++)
        for(let z=Math.floor((Math.min(a.z,b.z)-pad)/5);z<=Math.floor((Math.max(a.z,b.z)+pad)/5);z++){
          const k=x+1024*z;
          if(!grid.has(k))grid.set(k,[]);
          grid.get(k).push(c);
        }
      a=b;
    }
  }
}

// Silinder tegak Eric atau cakram kamera. Kontak samping meluncur sepanjang permukaan.
export function benda(p,r,mode="dorong",tinggi=1.68){
  let alas=-Infinity,hit=false;
  const bawah=p.y,atas=p.y+tinggi;
  function kontak(x,z,lebar,dalam,lo,hi,bulat=false){
    if(lo>=atas||hi<bawah-.025)return;
    let dx=p.x-x,dz=p.z-z;
    if(!bulat){dx-=clamp(dx,-lebar,lebar);dz-=clamp(dz,-dalam,dalam)}
    const d=Math.hypot(dx,dz),batas=r+(bulat?lebar:0);
    if(d>=batas-1e-6)return;
    if(mode==="alas"){
      if(hi<=bawah+.18)alas=Math.max(alas,hi);
      return;
    }
    if(hi<=bawah+.001)return;
    hit=true;
    if(mode!=="dorong")return;
    if(d>1e-6){
      p.x+=dx*(batas/d-1);p.z+=dz*(batas/d-1);
    }else if(bulat||lebar-Math.abs(p.x-x)<dalam-Math.abs(p.z-z))p.x=x+(p.x<x?-1:1)*(lebar+r);
    else p.z=z+(p.z<z?-1:1)*(dalam+r);
  }
  if(Math.abs(p.x-96)<8&&p.z< -164&&p.z> -204){
    const z=clamp(p.z,-202,-166),y=dekRaja(-184-z);
    for(const u of [-166,-178,-190,-202]){
      const top=Math.min(dekRaja(-184-clamp(u-.9,-202,-166)),dekRaja(-184-clamp(u+.9,-202,-166)));
      kontak(96,u,3.88,.9,-8,top-.096);
      kontak(96,u,4.015,1.14,-7.355,-6.945);
    }
    for(const s of [-1,1]){
      const x=96+s*3.6;
      kontak(x,-184,.24,18,y-.6,y+.79);

      for(const u of [-166.2,-199.4]){
        const h=dekRaja(-184-u),a=96+s*3.63;
        kontak(a,u,.575,.575,h-.17,h+1.39);
        kontak(a,u,.695,.695,h+1.39,h+1.515);
        kontak(a,u,.54,0,h+1.515,h+1.8,true);
        kontak(a,u,.82,0,h+1.8,h+2.035,true);
        kontak(a,u,.48,0,h+2.035,h+2.29,true);
      }
      kontak(96+s*5.58,-167,.088,0,1.53,10.53,true);
    }
  }
  const list=grid.get(key(p.x,p.z));
  if(list)for(const c of list){
    if(c.hi<=bawah||c.lo>=atas)continue;
    const t=clamp(((p.x-c.x)*c.dx+(p.z-c.z)*c.dz)/(c.dx*c.dx+c.dz*c.dz||1),0,1);
    const u=c.dy?clamp(t,clamp(((c.dy>0?bawah:atas)-c.y)/c.dy,0,1),clamp(((c.dy>0?atas:bawah)-c.y)/c.dy,0,1)):t;
    const y=c.y+u*c.dy,dy=y-clamp(y,bawah,atas);
    if(Math.abs(dy)>=c.r)continue;
    kontak(c.x+u*c.dx,c.z+u*c.dz,Math.sqrt(c.r*c.r-dy*dy),0,c.lo,c.hi,true);
  }
  return mode==="alas"?alas:hit;
}
export function vertikalPadat(p,target,r){
  const y=p.y,n=Math.ceil(Math.abs(target-y)/.08);
  for(let i=1;i<=n;i++){
    const before=p.y;
    p.y=y+(target-y)*i/n;
    if(benda(p,r,"uji")){
      let a=before,b=p.y;
      for(let j=0;j<9;j++){
        p.y=(a+b)/2;
        if(benda(p,r,"uji"))b=p.y;else a=p.y;
      }
      p.y=a;return true;
    }
  }
  return false;
}
