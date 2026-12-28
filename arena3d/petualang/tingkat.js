// Posisi lokal. Dek atas dan lobi berada di sel yang sama.
// Tangga menghubungkan dua bordes. Ketinggian tidak pernah ditentukan dari
// tinggi lompatan, sehingga pemain tidak bisa melompat menembus lantai.
export const kamar=[-3.76,.42];
export const tangga={
 kamar:{ujung:.1,pangkal:4.45,x:t=>3.51+.44*t+.83*Math.sin(Math.PI*t),lebar:1.2,n:17},
 balai:{ujung:-5,pangkal:-.45,x:t=>-5.52+.55*t*t,lebar:1.85,n:17}
};
const jepit=(v,a,b)=>Math.max(a,Math.min(b,v));
export const bagian=(a,z)=>jepit((a.pangkal-z)/(a.pangkal-a.ujung),0,1);
export function buatTingkat(){
  let aktif=null,atas=false,diTangga=false;
  const id=x=>Math.abs(x-528)<20?"kamar":Math.abs(x-240)<20?"balai":null;
  function batas(p,r){
    const nama=id(p.x);
    if(nama!==aktif){aktif=nama;atas=diTangga=false}
    if(!nama)return;
    const hotel=nama==="kamar",cx=hotel?528:240,a=tangga[nama];
    const x=p.x-cx,t=bagian(a,p.z),u=a.x(t);
    // Hanya masuk melalui ujung yang tersambung dengan lantai saat ini.
    const masuk=atas ? t>.85&&t<1 : t>0&&t<.15;
    if(diTangga || (masuk&&Math.abs(x-u)<a.lebar/2+.025)){
      diTangga=t>0&&t<1;
      atas=t===1;
      const bebas=a.lebar/2-r-.05;
      p.x=cx+jepit(x,u-bebas,u+bebas);
    }else if(t>0&&t<1){
      // Ruang di bawah anak tangga ditutup panel dan tidak bisa dimasuki dari sisi.
      if(hotel&&x>2.59-r || !hotel&&x<-4.02+r){
        if(t<.15&&!atas)p.z=a.pangkal;
        else if(t>.85&&atas)p.z=a.ujung;
        else p.x=cx+(hotel?2.59-r:-4.02+r);
      }
    }
    if(atas&&p.z>a.ujung-r&&Math.abs(x-a.x(1))>a.lebar/2&&(!hotel||x>2.46))
      p.z=a.ujung-r;
    if(!atas&&!diTangga&&!hotel&&t===1&&x<-3.84)p.x=cx-3.84;
    if(!atas&&!diTangga&&hotel&&t===1&&x>2.23)p.x=cx+2.23;
    if(atas&&hotel&&p.z>4.35-r)p.z=4.35-r;
  }
  return {batas, get atas(){return atas},get tangga(){return diTangga},
    tinggi(x,z){
      if(!aktif||id(x)!==aktif)return 0;
      return diTangga?3*bagian(tangga[aktif],z):atas?3:0;
    },
    lewati(b,kunci){
      if(b.kunci&&b.kunci===kunci)return true;
      return b.lapis!=null&&(diTangga||b.lapis!==Number(atas));
    }
  };
}
