import { WILAYAH } from "./data/dunia.js";
import {barat,timur,cermin,riam,selatan,utara} from "./utara.js";
import { jalan } from "./medan.js";

// Peta utara di atas. Di interior gunakan pintu asal di alun-alun.
export function gambarPeta(canvas,{x,z,w}){
  const g=canvas.getContext("2d"), X=x=>242+(x+24)*1.15,Z=z=>249+(z+24)*1.15;
  const pintu=WILAYAH[0].pintu.find(p=>p.ke[0]===w?.id);
  function kotak(x,z,l,d,c){g.fillStyle=c;g.fillRect(X(x),Z(z),1.15*l,1.15*d);}
  g.fillStyle="#e8d7b5";g.fillRect(0,0,484,490);
  kotak(-216,-216,384,384,"#b6bd8f");
  kotak(-216,-216,144,144,"#788968");kotak(-72,-216,96,144,"#98a57e");
  kotak(24,-216,144,144,"#aba48b");kotak(-216,72,144,96,"#99927a");
  kotak(-72,72,144,96,"#cdb577");kotak(-72,-72,144,144,"#ccb08e");
  kotak(-24,-24,48,48,"#a78360");
  for(let j=0;j<86;j++){
    const u=30+(j*73)%245,v=50+(j*41)%108;
    g.fillStyle=j%2?"#687e53":"#586e51";g.beginPath();g.moveTo(u,v-7);g.lineTo(u+4,v+4);g.lineTo(u-4,v+4);g.fill();
  }
  g.fillStyle="#779b9e";g.beginPath();g.ellipse(X(112),Z(5),37,71,0,0,2*Math.PI);g.fill();
  g.beginPath();
  for(const [u,v] of [...selatan.slice(3,-2),...utara.slice(1,-1).reverse()])g.lineTo(X(u),Z(v));
  g.fillStyle="#515652";g.fill();
  for(const l of [barat,timur,cermin,riam]){
    g.beginPath();
    for(const [x,z] of l)g.lineTo(X(x),Z(Math.max(-216,z)));
    g.strokeStyle="#497a89";g.lineWidth=3;g.stroke();
  }
  g.beginPath();g.ellipse(X(-38),Z(-211),19,6,0,0,2*Math.PI);g.fillStyle="#856246";g.fill();
  kotak(-24,92,48,8,"#779b9e");kotak(-163,97,38,10,"#655848");
  for(const l of jalan){
    g.beginPath();for(const [x,z] of l)g.lineTo(X(x),Z(z));
    g.lineJoin="round";g.strokeStyle="#977957";g.lineWidth=5;g.stroke();
    g.strokeStyle="#efdab0";g.lineWidth=2.7;g.stroke();
  }
  for(const [x,z,l,d] of [[92,-202,8,36],[78,-2,68,4],[-2,91,4,10],[-146,96,4,12],[110,54,4,18]])kotak(x,z,l,d,"#705031");
  g.strokeStyle="#73583a";g.lineWidth=2;g.strokeRect(20,27,444,444);
  g.textAlign="center";g.fillStyle="#483623";g.font="bold 15px Georgia";g.fillText("A R U N I K A    ·    384 m    ·    ▲  UTARA",242,20);
  function label(x,z,n,dx=0,dy=-10){
    const a=X(x),b=Z(z);
    g.fillStyle="#63472c";g.fillRect(a-3,b-3,6,6);
    g.font="bold 15px Georgia";g.lineWidth=4;g.strokeStyle="#e9dcbb";g.fillStyle="#37281b";
    g.strokeText(n,a+dx,b+dy);g.fillText(n,a+dx,b+dy);
  }
  label(-38,-208,"Arena",0,21);label(151,-193,"Salju",-10,-8);
  label(-144,-144,"Kuil Lumut");label(-48,-144,"Kemah",-9,21);label(0,-148,"Sarang",0,-16);
  label(96,-202,"Gerbang Raja",-8,17);label(0,-96,"Padang Goblin");label(96,-62,"Air terjun");
  label(-142,-4,"Ek Tua");label(112,0,"Danau Cermin");label(0,0,"Arunika",0,-34);
  label(-8,-7,"Guild",-27,-6);label(9,-6,"Toko",25,-6);label(9,6,"Hotel Sumbing",58,19);
  label(-144,96,"Tambang");label(0,96,"Mira & Kincir",0,-15);label(96,96,"Dusun Nelayan");
  label(48,144,"Ladang",-28,9);
  g.beginPath();g.arc(X(pintu?.x??x),Z(pintu?.z??z),6,0,2*Math.PI);
  g.fillStyle="#b42f20";g.fill();g.strokeStyle="#fff7d8";g.lineWidth=2.2;g.stroke();
}
