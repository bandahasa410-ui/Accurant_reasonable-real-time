// Preferensi persisten, anggaran sementara dan logika permainan tidak saling menulis.
export const nama=["Sangat Rendah","Rendah","Sedang","Tinggi","Ultra","Otomatis","Kustom"];
const key="accurant.grafis.1";
export function deteksi(){
  const n=globalThis.navigator||{},mem=n.deviceMemory||4,cpu=n.hardwareConcurrency||4;
  return mem<=2||cpu<=2?0:cpu<=4?1:mem>=8&&cpu>=8?3:2;
}
export function preset(id){
  const q=id===5?deteksi():id,p=(...v)=>v[q],persen=p(15,30,60,85,100),rumput=p(10,25,50,80,100);
  return {id,res:p(50,65,80,100,100),dinamis:id===5,stabil:id===5,fps:0,target:30,monitor:false,
    aa:p(0,0,1,2,3),tajam:0,terang:100,kontras:100,fov:55,jarak:p(60,90,140,220,360),
    medan:q,tanah:q,jalan:q,gunung:q,kabut:100,batu:q,arsitektur:q,bangunan:p(60,90,120,175,250),dekor:p(12,18,24,34,48),
    rumput,semak:Math.min(100,rumput+20),bunga:Math.min(100,rumput+10),jarakRumput:p(12,18,24,32,42),
    daun:q,batang:q,angin:true,goyang:true,pohon:q>1,
    air:q,permukaan:p(0,0,1,2,2),arus:q,refleksi:Math.max(0,q-1),bening:100,terjun:q,percik:persen,buih:q,riak:q,uap:q>0,
    bayang:q,peta:p(512,512,1024,2048,4096),jangkau:p(10,14,18,24,34),karakter:q>=2,gedung:q>=1,
    lampu:q,obor:q>0,anim:q,skill:q,ledak:true,guncang:true,npc:p(14,22,30,42,58),partikel:persen,jejak:true,sinar:q>=2,angka:true,bentur:true};
}
let dasar=preset(3),tahap=0,waktu=0,frame=0,baik=0,terapkan=()=>{};
export const G={...dasar},salin=()=>({...dasar});
export const jarakLOD=(d,q)=>d/(.63+q*.125)/(G.jauh?.7:1);
export function efektif(o,t){
  const g={...o};
  if(t>=5&&o.dinamis)g.res=Math.max(40,g.res-5*Math.min(4,t-4));
  g.jauh=o.stabil&&t>=9;
  if(!o.stabil)return g;
  if(t>=1)g.partikel*=.56;
  if(t>=2)g.rumput*=.62;
  if(t>=3)g.refleksi=0;
  if(t>=4)g.jangkau*=.68;

  if(t>=10){g.lampu=0;g.obor=false;g.sinar=false}
  return g;
}
function aktifkan(){
  Object.assign(G,efektif(dasar,tahap));terapkan(G);
}
export function simpan(o,rekam=true){
  dasar={...o};waktu=frame=tahap=baik=0;aktifkan();
  if(rekam)try{localStorage.setItem(key,JSON.stringify(dasar))}catch{return false}
  return true;
}
export function mulai(k,fn){
  terapkan=fn;
  let o=preset(k==="hemat"?0:k==="tajam"?3:5);
  try{
    const v=JSON.parse(localStorage.getItem(key));
    if(v&&Object.keys(o).every(a=>typeof v[a]===typeof o[a]&&(typeof v[a]!=="number"||Number.isFinite(v[a]))))o=v;
  }catch{}
  simpan(o,false);
}
export function pantau(dt){
  if(!(dasar.stabil||dasar.dinamis)||dt<=0||dt>.65)return;
  waktu+=dt;frame++;
  if(waktu<4)return;
  const rasio=waktu/frame*Math.min(dasar.target,dasar.fps||Infinity);
  waktu=frame=0;
  const lama=tahap;
  if(rasio>1.15){
    baik=0;
    tahap=dasar.stabil?Math.min(10,!dasar.dinamis&&tahap===4?9:tahap+1):Math.min(8,Math.max(5,tahap+1));
  }else if(rasio<1.025&&++baik>=3){
    baik=0;tahap=Math.max(0,!dasar.stabil&&tahap===5?0:!dasar.dinamis&&tahap===9?4:tahap-1);
  }else if(rasio>=1.025)baik=0;
  if(lama!==tahap)aktifkan();
}
