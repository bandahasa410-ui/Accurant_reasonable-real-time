// Buat ulang indeks visual setelah memindahkan pohon atau bangunan.
// node tests/panorama.mjs --tulis
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {WILAYAH} from '../arena3d/petualang/data/dunia.js';
registerHooks({resolve(s,c,next){return s==='three'?{url:new URL('../arena3d/three.module.js',import.meta.url).href,shortCircuit:true}:next(s,c)}});
const ctx=new Proxy({measureText:()=>({width:32})},{get:(t,k)=>t[k]??(()=>ctx)});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const {PEMBANGUN}=await import('../arena3d/petualang/dunia.js');
const data=[];
let count=0;
for(const w of WILAYAH){
  if(w.bangun==='ruang')continue;
  const {group}=PEMBANGUN[w.bangun](w);
  const {trees,landmarks}=group.userData;
  count+=trees.length;
  const row=JSON.stringify([w.id,trees,landmarks],(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v);
  data.push('  '+row);
}
const source='// Dibuat oleh tests/panorama.mjs. Posisi lokal untuk gambar saja.\nexport const panorama=[\n'+data.join(',\n')+'\n];\n';
const path=new URL('../arena3d/petualang/data/panorama.js',import.meta.url);
if(process.argv.includes('--tulis'))writeFileSync(path,source);
else assert(readFileSync(path,'utf8')===source,'Jalankan node tests/panorama.mjs --tulis');
console.log(count,'pohon,',data.length,'sel');
