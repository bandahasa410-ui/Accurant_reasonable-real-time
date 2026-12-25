// Utara di atas. Penanda merah mengikuti posisi pemain saat peta dibuka.
import { WILAYAH } from "./data/dunia.js";
export function gambarPeta(c, lokasi) {
  const { x, z, w } = lokasi;
  const desa = WILAYAH.find(a => a.id==="lapangan_uji");
  const pintu = desa.pintu.find(p=>p.ke[0]===w?.id);
  const g = c.getContext("2d");
  const X = x=>242+x*3.4, Z = z=>306+z*2.12;
  g.fillStyle="#e9d9b4";g.fillRect(0,0,484,490);
  g.lineWidth=1.6;g.strokeStyle="#8c764c";g.strokeRect(7,7,470,476);
  g.fillStyle="#c9c79b";g.fillRect(X(-24),Z(-120),48*3.4,192*2.12);
  g.fillStyle="#a7af82";g.fillRect(X(-24),Z(-120),48*3.4,96*2.12);
  g.fillStyle="#c5aa81";g.fillRect(X(-23),Z(-22),46*3.4,44*2.12);
  g.fillStyle="#6c9b9a";g.fillRect(X(-24),Z(44),48*3.4,17);
  g.fillStyle="#f6e8c7";g.fillRect(X(-1.6),Z(-105),11,355);
  g.strokeStyle="#73563f";g.lineWidth=4;
  g.strokeRect(X(-23),Z(-22),46*3.4,44*2.12);
  for (const y of [-22,22,48]) {
    g.fillStyle="#956435";g.fillRect(X(-2.4),Z(y)-7,16.3,14);
  }
  for(let i=0;i<19;i++){
    const a=X((i%2?1:-1)*(16+i%6)),b=75+i*9;
    g.beginPath();g.moveTo(a,b-10);g.lineTo(a+6,b+5);g.lineTo(a-6,b+5);g.fillStyle="#566340";g.fill();
  }
  g.textAlign="center";g.fillStyle="#503620";g.font="bold 17px Georgia";g.fillText("▲   U T A R A",242,32);
  function label(x,z,judul,y,kiri) {
    const a=X(x),b=Z(z),s=kiri?-1:1;
    g.lineWidth=1.4;g.strokeStyle="#805d40";g.beginPath();g.moveTo(a,b);g.lineTo(242+s*94,y);g.lineTo(242+s*103,y);g.stroke();
    g.fillStyle="#644029";g.fillRect(a-4,b-4,8,8);
    g.textAlign=kiri?"right":"left";g.font="bold 17px Georgia";g.fillText(judul,242+s*108,y+6,118);
  }
  label(0,-100,"Sarang",92,true);label(0,-48,"Padang Goblin",191,false);
  label(0,-22,"Gerbang depan",239,true);label(-8,-7,"Guild",288,true);
  label(9,-6,"Toko Bekal",271,false);label(9,6,"Hotel",325,false);
  label(0,22,"Gerbang belakang",361,true);label(-6,37,"Lumbung",391,true);
  label(0,48,"Jembatan",407,false);label(12,63,"Kincir",451,false);
  g.beginPath();g.arc(X(pintu?.x??x),Z(pintu?.z??z),7.6,0,Math.PI*2);
  g.fillStyle="#ae3120";g.fill();g.strokeStyle="#fff7d8";g.lineWidth=2.7;g.stroke();
}
