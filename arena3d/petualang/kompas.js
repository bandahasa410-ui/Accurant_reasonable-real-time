import {matahari} from "./matahari.js";
import {kerajaan} from "./medan.js";

const huruf=["N","NE","E","SE","S","SW","W","NW"],putaran=2*Math.PI;
const pusat=500, rentang=744, baris=104;
export const posisi=(arah,pandang)=>pusat+rentang*Math.atan2(Math.sin(arah-pandang),Math.cos(arah-pandang))/putaran;
const arah=(hp,p)=>Math.atan2(p.x-hp.x,hp.z-p.z);

function isi(g,c){g.fillStyle=c;g.fill()}
function garis(g,c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function bentuk(g,...p){
  g.beginPath();g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  g.closePath();
}
function bingkai(g){
  const perunggu=g.createLinearGradient(0,48,0,160);
  ["#ffdc98","#966338","#53311d","#e2ac67","#61361c","#c08c51","#442614"].forEach((c,i)=>perunggu.addColorStop(i/6,c));
  const kulit=g.createLinearGradient(0,58,0,145);
  kulit.addColorStop(0,"#180e0c");kulit.addColorStop(.44,"#39201cf9");kulit.addColorStop(1,"#140e0c");
  g.beginPath();g.moveTo(9,104);g.lineTo(95,61);g.quadraticCurveTo(345,46,500,47);
  g.quadraticCurveTo(655,46,905,61);g.lineTo(991,104);g.lineTo(905,145);
  g.quadraticCurveTo(500,159,95,145);g.closePath();
  isi(g,kulit);garis(g,"#281508",16);garis(g,perunggu,11);garis(g,"#f3be74",1.65);
  for(const s of [1,-1]){
    g.save();g.translate(500,104);g.scale(s,1);
    for(const k of [-1,1]){
      g.save();g.scale(1,k);
      g.beginPath();g.moveTo(6,39);g.bezierCurveTo(140,43,305,39,399,33);
      g.quadraticCurveTo(427,25,451,0);garis(g,"#996537",2.4);
      g.beginPath();g.moveTo(400,39);g.bezierCurveTo(447,47,424,21,491,0);
      g.quadraticCurveTo(453,4,440,11);g.quadraticCurveTo(451,42,400,39);
      isi(g,"#724626");garis(g,"#eba859",2.4);
      g.beginPath();g.moveTo(410,48);g.bezierCurveTo(415,29,372,31,394,7);
      g.bezierCurveTo(411,-8,424,25,403,17);
      garis(g,"#3c2210",9);garis(g,"#bc8648",5);garis(g,"#ffd793",1.5);g.restore();
    }
    bentuk(g,423,0,442,-17,485,0,442,17);isi(g,"#935827");garis(g,"#ffcf80",2);
    bentuk(g,425,0,442,-16,442,0);isi(g,"#fff9c2");
    bentuk(g,442,0,485,0,442,16);isi(g,"#452314");g.restore();
  }
  g.save();g.translate(500,0);g.scale(.79,.79);g.translate(-500,0);
  for(const [r,c] of [[47,"#21140e"],[44,perunggu],[39,"#472412"],[35,"#1a100d"]]){
    g.beginPath();g.arc(500,48,r,0,putaran);isi(g,c);garis(g,"#ffcc7e",1.9);
  }
  matahari(g,500,48,34);
  for(const s of [-1,1]){
    g.save();g.translate(500+s*59,49);
    bentuk(g,0,-18,12,0,0,18,-12,0);isi(g,"#036745");garis(g,"#43220c",6);garis(g,"#ffdc7c",2.5);
    bentuk(g,-9,0,0,-13,0,2);isi(g,"#baff97");bentuk(g,8,0,0,14,0,0);isi(g,"#2db582");
    g.restore();
  }
  g.restore();bentuk(g,494,72,506,72,500,83);isi(g,"#ffdf7e");
  g.fillStyle="#ffce74";g.fillRect(498,75,4,9);g.fillRect(498,125,4,18);
}
function ikon(g,x,raja){
  g.save();g.translate(x,baris);
  if(raja){
    g.beginPath();g.moveTo(1,-12);g.lineTo(1,-28);g.lineTo(17,-23);g.lineTo(1,-20);
    garis(g,"#ff9e74",2);isi(g,"#f82836");
    bentuk(g,-17,19,-12,-2,-16,-7,-16,-17,-9,-17,-9,-11,-4,-11,-4,-17,4,-17,4,-11,9,-11,9,-17,16,-17,16,-7,12,-2,17,19);
    isi(g,"#db2031");garis(g,"#ffb39a",2.7);
    g.fillStyle="#400f14";g.fillRect(-4,5,8,14);g.fillStyle="#ffe493";g.fillRect(-10,-4,20,2);
  }else{
    bentuk(g,0,-22,17,0,0,22,-17,0);isi(g,"#9f5014");garis(g,"#ffdc7a",3.6);
    g.fillStyle="#fff9a4";g.fillRect(-2.6,-11,5.2,13);g.fillRect(-2.6,6,5.2,5);
  }
  g.restore();
}

// Cadangkan lebar huruf dari kanan, kemudian dekatkan ke sudut aslinya.
// Posisi penanda tujuan tetap akurat walaupun persis di arah mata angin.
export function tataHuruf(pandang,tanda){
  const urut=huruf.map((_,i)=>({i,u:posisi(i*putaran/8,pandang),r:i%2?32:23})).sort((a,b)=>a.u-b.u);
  tanda.sort((a,b)=>a-b);
  let kiri=111,kanan=889;
  for(let j=7;j>=0;j--){
    const h=urut[j];
    let x=kanan-h.r;
    for(let k=tanda.length-1;k>=0;k--)if(Math.abs(x-tanda[k])<h.r+21)x=tanda[k]-21-h.r;
    h.max=x;kanan=x-h.r;
  }
  for(const h of urut){
    const d=h.r+21;
    let kecil=h.u,besar=Math.max(h.u,kiri+h.r);
    for(let k=tanda.length-1;k>=0;k--)if(Math.abs(kecil-tanda[k])<d)kecil=tanda[k]-d;
    for(const p of tanda)if(Math.abs(besar-p)<d)besar=p+d;
    h.x=Math.min(h.max,kecil>=kiri+h.r && h.u-kecil<besar-h.u?kecil:besar);
    kiri=h.x+h.r;
  }
  return urut;
}

// Sehelai kanvas transparan. Bingkai digambar sekali, pita diputar tanpa mengubah DOM.
export function buatKompas(canvas){
  const dasar=document.createElement("canvas");
  canvas.width=dasar.width=1000;canvas.height=dasar.height=164;
  bingkai(dasar.getContext("2d"));
  const g=canvas.getContext("2d");
  let lama,rajaLama,misiLama;
  return (pandang,hp,misi)=>{
    const raja=hp.x>200?null:Math.round(posisi(arah(hp,kerajaan),pandang));
    const tugas=misi?Math.round(posisi(arah(hp,misi),pandang)):null;
    const rot=Math.round(pandang*rentang/putaran);
    if(rot===lama && raja===rajaLama && tugas===misiLama)return;
    lama=rot;rajaLama=raja;misiLama=tugas;
    g.clearRect(0,0,1000,164);g.drawImage(dasar,0,0);
    let menara=raja;
    if(raja!==null && tugas!==null && Math.abs(raja-tugas)<42){
      menara=tugas+(tugas>830?-42:tugas<170?42:raja<tugas?-42:42);
    }
    const tanda=[];
    if(raja!==null)tanda.push(menara);
    if(tugas!==null)tanda.push(tugas);
    g.textAlign="center";g.textBaseline="middle";g.fillStyle="#bc8953";
    for(let i=0;i<32;i++){
      const x=posisi(i*putaran/32,pandang);
      if(Math.abs(x-500)>8)g.fillRect(x-1,134-i%2*2,2,i%4===0?-10:-5);
    }
    for(const {x,i} of tataHuruf(pandang,tanda)){
      g.font=i%2?"bold 32px Georgia,serif":"bold 39px Georgia,serif";
      g.fillStyle=i%2?"#f1c791":"#ffebba";
      g.fillText(huruf[i],x,baris+3);
    }
    if(raja!==null)ikon(g,menara,true);
    if(tugas!==null)ikon(g,tugas,false);
  };
}
