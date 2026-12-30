import {bukaGrafis} from "./menuGrafis.js";
import {salin} from "./grafis.js";
// Preferensi khusus Petualangan. Tidak mengubah slot progres maupun arena duel.
const KUNCI="accurant_stage_opsi_petualangan";
export function bacaOpsi(bawaan){
  let data={},musik=60;
  try{
    const lama=JSON.parse(localStorage.getItem("accurant_stage_audio"));
    if(lama?.on===false)musik=0;
    else if(typeof lama?.vol==="number")musik=Math.round(100*lama.vol);
    data=JSON.parse(localStorage.getItem(KUNCI))||{};
  }catch{}
  const volume=(n,f)=>Number.isFinite(n)?Math.round(Math.min(100,Math.max(0,n))):f;
  return {musik:volume(data.musik,musik),efek:volume(data.efek,65),
    gambar:["hemat","tajam"].includes(data.gambar)?data.gambar:bawaan};
}

// Dua kanal terpisah. Web Audio baru dibuka dalam interaksi pemain.
export function buatAudio(opsi){
  let ctx,kanal;
  function volume(){
    if(!kanal)return;
    for(const k of ["musik","efek"])kanal[k].gain.setTargetAtTime(opsi[k]/100,ctx.currentTime,.015);
  }
  function ketuk(){
    try{
      if(!ctx){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio)return;
        ctx=new Audio();
        kanal={musik:ctx.createGain(),efek:ctx.createGain()};
        for(const k of Object.keys(kanal)){
          kanal[k].gain.value=opsi[k]/100;kanal[k].connect(ctx.destination);
        }
      }
      if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      if(!opsi.efek)return;
      const t=ctx.currentTime,o=ctx.createOscillator(),v=ctx.createGain();
      o.type="triangle";o.frequency.setValueAtTime(730,t);o.frequency.exponentialRampToValueAtTime(300,t+.054);
      v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.105,t+.004);
      v.gain.exponentialRampToValueAtTime(.0001,t+.075);
      o.connect(v);v.connect(kanal.efek);o.start(t);o.stop(t+.08);
    }catch{} // Perangkat tanpa audio tetap bisa bermain.
  }
  return {ketuk,volume,get kanal(){return kanal},tutup(){ctx?.close().catch(()=>{});ctx=kanal=null}};
}

// Ilustrasi digambar sekali dalam resolusi tinggi, tanpa mengambil aset dari luar.
function kanvas(buat,induk,w,h){
  const c=buat("canvas","","",induk);c.width=w*3;c.height=h*3;c.setAttribute("aria-hidden","true");
  const g=c.getContext("2d");g.scale(3,3);return g;
}
function logam(g,h){
  const l=g.createLinearGradient(0,0,0,h);
  ["#fff2b0","#da9d52","#894521","#f3c675","#643016"].forEach((c,i)=>l.addColorStop(i/4,c));
  return l;
}
function bentuk(g,titik,isi,garis,w=1){
  g.beginPath();for(const [x,y] of titik)g.lineTo(x,y);g.closePath();
  if(isi){g.fillStyle=isi;g.fill()}
  if(garis){g.strokeStyle=garis;g.lineWidth=w;g.stroke()}
}
function bulat(g,x,y,r,isi,garis,w=1){
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);
  g.fillStyle=isi;g.fill();g.strokeStyle=garis;g.lineWidth=w;g.stroke();
}
function roda(g){
  const emas=logam(g,62);
  bulat(g,32,32,30,"#2d1910","#412514",2);
  bulat(g,32,32,28,"#382016",emas,3);
  bulat(g,32,32,24,"#1c1213","#a97038",1);
  const titik=[];
  for(let i=0;i<10;i++)for(const [a,r] of [[-.48,15],[-.29,15],[-.21,21],[.21,21],[.29,15]]){
    const t=(i+a)*Math.PI/5;
    titik.push([32+r*Math.cos(t),32+r*Math.sin(t)]);
  }
  bentuk(g,titik,emas,"#fbd289",.9);
  bulat(g,32,32,10,"#482714","#75431f",2);
  bulat(g,32,32,7,"#172a22","#ffdc8c",1.6);
  bentuk(g,[[32,25],[37,32],[32,39],[27,32]],"#2bb576","#fff6ad",.9);
  bentuk(g,[[32,25],[32,32],[27,32]],"#aaffbf");
  bentuk(g,[[32,39],[32,32],[37,32]],"#075242");
}
function perkamen(g){
  g.lineJoin="round";
  for(let i=0;i<3;i++){
    const x=5+18*i,dy=i===1?6:-6;
    const l=g.createLinearGradient(x,0,x+18,0);
    l.addColorStop(0,["#d3a359","#ac7337","#ecc881"][i]);l.addColorStop(1,["#ffe5a3","#edcb80","#c38b45"][i]);
    const y=i===1?7:13;
    bentuk(g,[[x,y],[x+18,y+dy],[x+18,y+44+dy],[x,y+44]],l,"#5f371d",1.7);
  }
  g.strokeStyle="#548384";g.lineWidth=2.3;g.beginPath();g.moveTo(41,11);
  g.bezierCurveTo(50,19,17,29,28,37);g.bezierCurveTo(36,44,15,44,14,53);g.stroke();
  for(const [x,y] of [[10,25],[17,22],[23,24],[39,50],[45,51]])
    bentuk(g,[[x-3,y],[x,y-5],[x+3,y]],"#916332","#754622",.6);
  g.strokeStyle="#9f3d24";g.lineWidth=2.4;g.beginPath();g.moveTo(44,19);g.lineTo(51,26);g.moveTo(44,26);g.lineTo(51,19);g.stroke();
  bentuk(g,[[1,29],[63,29],[60,39],[63,48],[1,48],[4,39]],"#442418","#e0ae65",1.5);
  g.font="bold 20px Georgia,serif";g.textAlign="center";g.fillStyle="#fff0ca";g.fillText("Peta",32,45);
}

export function buatPengaturan({buat,btnPeta,opsi,audio,grafis,reset,terbuka,jeda}){
  const alat=document.getElementById("tools");
  const tombol=buat("button","btnSettings","",alat);
  tombol.setAttribute("aria-label","Settings");tombol.title="Settings";
  btnPeta.setAttribute("aria-label","Peta");btnPeta.textContent="";
  perkamen(kanvas(buat,btnPeta,64,64));roda(kanvas(buat,tombol,64,64));
  const gelap=buat("div","pSetelan"),panel=buat("div","pOpsi","",gelap);
  panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
  panel.setAttribute("aria-label","Pengaturan Petualangan");
  const judul=buat("h2","","",panel);
  roda(kanvas(buat,judul,64,64));
  judul.append("Pengaturan");
  const pesan=buat("small","pPesanOpsi","",panel);
  pesan.setAttribute("role","status");
  function rekam(){
    try{localStorage.setItem(KUNCI,JSON.stringify(opsi));pesan.textContent=""}
    catch{pesan.textContent="Penyimpanan diblokir. Pilihan hanya berlaku selama sesi ini."}
  }
  for(const [k,nama] of [["musik","Volume musik"],["efek","Volume efek"]]){
    const baris=buat("label","","pVolume",panel),slider=buat("input","pVol"+k,"",baris);
    slider.type="range";slider.min=0;slider.max=100;slider.step=1;slider.value=opsi[k];
    slider.setAttribute("aria-label",nama);
    buat("span","","",baris).textContent=nama;
    const nilai=buat("output","","",baris);
    function tampil(){
      nilai.textContent=opsi[k]+"%";
      slider.style.setProperty("--nilai",nilai.textContent);
      slider.setAttribute("aria-valuetext",nilai.textContent);
    }
    tampil();
    slider.addEventListener("input",()=>{opsi[k]=Number(slider.value);tampil();audio.volume();rekam()});
    if(k==="efek")slider.addEventListener("change",audio.ketuk);
  }
  const baris=buat("div","","pGrafis",panel);
  const rinci=buat("button","pRinci","",baris);rinci.textContent="Grafis ›";
  rinci.onclick=()=>bukaGrafis(ok=>{
    pilih();pesan.textContent=ok?"":"Penyimpanan diblokir. Grafis berlaku selama sesi ini.";
  });
  const kualitas=["hemat","tajam"].map(k=>{
    const b=buat("button","p"+k,"",baris);b.textContent=k==="hemat"?"Hemat":"Tajam";
    b.addEventListener("click",()=>{
      opsi.gambar=k;grafis(k);pilih();rekam();
    });
    return b;
  });
  function pilih(){
    kualitas.forEach(b=>b.setAttribute("aria-pressed",String(b.id===(salin().id===0?"phemat":salin().id===3?"ptajam":""))));
  }
  pilih();
  const tutup=buat("button","pTutupOpsi","",panel);tutup.textContent="Tutup";
  const aktif=()=>gelap.classList.contains("on");
  function selesai(){
    const menu=document.getElementById("accGrafis");
    if(menu?.open){menu.close();return}
    gelap.classList.remove("on");reset();jeda();tombol.focus?.({preventScroll:true})}
  tutup.addEventListener("click",selesai);
  tombol.addEventListener("click",()=>{
    if(terbuka())return;
    reset();gelap.classList.add("on");jeda();tutup.focus?.({preventScroll:true});
  });
  panel.addEventListener("keydown",e=>{
    if(e.key!=="Tab")return;
    const pertama=panel.querySelector("input");
    if(e.shiftKey && e.target===pertama){e.preventDefault();tutup.focus()}
    else if(!e.shiftKey && e.target===tutup){e.preventDefault();pertama.focus()}
  });
  return {aktif,selesai};
}
