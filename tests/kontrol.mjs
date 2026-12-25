// Jalankan dengan Node 24. Gunakan simulasi arena asli, tanpa layar atau GPU.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import fs from "node:fs";

const three = new URL("../arena3d/three.module.js", import.meta.url).href;
registerHooks({
  resolve(spec, ctx, next) {
    return spec === "three" ? {url:"test:three", shortCircuit:true} : next(spec,ctx);
  },
  load(url, ctx, next) {
    if (url !== "test:three") return next(url,ctx);
    return {shortCircuit:true,format:"module",source:`
      export * from "${three}";
      export class WebGLRenderer {
        domElement=document.createElement("canvas");
        shadowMap={}; info={render:{}};
        setSize(){} setPixelRatio(){} render(){} setAnimationLoop(){}
      }`};
  }
});
const ctx = new Proxy({measureText:()=>({width:36})},{get:(o,k)=>o[k]??(()=>ctx)});
const elements = new Map();
function element() {
  return Object.assign(new EventTarget(),{
    getContext:()=>ctx, querySelector:element, querySelectorAll:()=>[],
    children:[], append(){}, appendChild(){}, remove(){}, setAttribute(){},
    classList:{add(){},remove(){},toggle(){},contains(){return false;}},
    style:{setProperty(){}}, dataset:{},
    getBoundingClientRect:()=>({width:40,height:40,left:0,top:0})
  });
}
const events = new EventTarget();
Object.assign(globalThis,{
  window:globalThis, addEventListener:events.addEventListener.bind(events),
  innerWidth:1100, innerHeight:700, devicePixelRatio:1, matchMedia:()=>({matches:false}),
  location:{search:"?arena=latih&murid=eric&shot=1"}, requestAnimationFrame(){},
  localStorage:{getItem:()=>null,setItem(){}},
  fetch:async url=>new Response(fs.readFileSync(url)),
  document:Object.assign(element(),{
    documentElement:element(),head:element(),body:element(),createElement:element,
    createElementNS:element, createTextNode:element,
    getElementById(id){
      if(!elements.has(id)) elements.set(id,element());
      return elements.get(id);
    }
  })
});
await import("../arena3d/murid.js");
await import("../arena3d/main.js");
const game=window.__test, pos=game.hero.group.position;
const key=(code,down)=>events.dispatchEvent(Object.assign(new Event(down?"keydown":"keyup",{cancelable:true}),{key:code,code}));
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
game.advance(.3);
for (const yaw of [0,Math.PI/2,-.7]) {
  let distance;
  for(const [keys,x,z] of [
    ["W",0,-1],["S",0,1],["A",-1,0],["D",1,0],
    ["WA",-1,-1],["SD",1,1],["WD",1,-1],["SA",-1,1],
    ["AD",0,0],["WS",0,0]
  ]) {
    game.setHero(0,0,.37);
    game.setCam(yaw,.2,5.4);
    for(const letter of keys) key("Key"+letter,true);
    game.advance(.7);
    distance ??= Math.hypot(pos.x,pos.z);
    assert(distance>2);
    const scale=distance/Math.max(1,Math.hypot(x,z));
    near(pos.x,scale*(x*Math.cos(yaw)+z*Math.sin(yaw)));
    near(pos.z,scale*(z*Math.cos(yaw)-x*Math.sin(yaw)));
    near(game.camYaw,yaw);
    for(const letter of keys) key("Key"+letter,false);
    const end=pos.clone();
    game.advance(.15);
    near(end.distanceTo(pos),0);
  }
}
game.setHero(0,0,Math.PI);
key("KeyA",true);game.advance(.2);key("KeyA",false);
const turn=pos.x;
key("KeyD",true);game.step(1/60);assert(pos.x>turn);
events.dispatchEvent(new Event("blur"));
const stopped=pos.clone();
game.advance(.3);near(stopped.distanceTo(pos),0);
key("ControlLeft",true);key("KeyW",true);game.advance(.4);
assert(game.state().speed>5.5);
events.dispatchEvent(new Event("blur"));
key("Space",true);key("Space",false);game.advance(.25);
assert(pos.y>.5 && !game.state().atk);
game.advance(.6);
game.setHero(0,-7,Math.PI);
const target=game.dummies[1], hp=target.hp;
target.home.y=target.g.position.y=2.25;
game.advance(.1);key("KeyK",true);game.advance(.25);key("KeyK",false);
assert(game.bolts[0]?.leaf && game.bolts[0].dir.y>.35);
game.advance(.5);assert(target.hp<hp);
for(const [i,name] of ["path","heal","lock","storm"].entries()){
  const code="Digit"+(i+1);
  key(code,true);game.advance(.1);
  const hint=game.scene.getObjectByName("Indikator bidik");
  assert(hint.visible && hint.getObjectByName(name)?.visible);
  key("Escape",true);key("Escape",false);key(code,false);
  assert(!hint.visible && game.sk.H.cd[i]===0);
  key(code,true);key(code,false);game.advance(.8);
  assert(game.sk.H.cd[i]>0);
}
console.log("WASD, kamera, lari, lompat, bilah daun dan 4 skill Eric lulus.");
