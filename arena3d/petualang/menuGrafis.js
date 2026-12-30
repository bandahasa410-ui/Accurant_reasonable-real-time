import {nama,preset,salin,simpan,deteksi} from "./grafis.js";
import {matahari} from "./matahari.js";
const fps=[20,24,30,40,45,60,90,120],nilai=nama.slice(0,5);
const kategori=[
 ["Tampilan",[
  ["res","Resolusi 3D",[40,100,1,"%"],"HUD dan teks tetap tajam."],
  ["dinamis","Resolusi dinamis",null,"Skala turun bertahap sampai 40% jika diperlukan."],
  ["stabil","Stabilkan FPS Otomatis",null,"Kurangi efek dan detail saat waktu per frame meningkat."],
  ["fps","Batas FPS",["Tanpa batas",...fps],"Mengikuti batas layar dan browser."],
  ["target","Target stabilisasi",fps,"Dipakai saat stabilisasi atau resolusi dinamis aktif."],
  ["monitor","Tampilkan FPS",null,"Hitung frame yang benar-benar digambar."],
  ["aa","Anti-aliasing",["Mati","FXAA","FXAA Tinggi","FXAA Maksimal"],"Haluskan tepi model."],
  ["tajam","Ketajaman",[0,100,1,"%"],"Tegaskan tepi setelah penghalusan."],
  ["terang","Kecerahan",[50,150,1,"%"],"Intensitas gambar dunia."],["kontras","Kontras",[50,150,1,"%"],"Perbedaan gelap dan terang."],
  ["jarak","Jarak pandang",[60,400,5," m"],"Pepohonan dan kabut. Landmark tetap ada."],
  ["fov","Field of View",[40,90,1,"°"],"Sudut pandang vertikal kamera."]]],
 ["Lingkungan",[
  ["medan","Kompleksitas terrain",nilai,"Kerapatan geometri jauh. Kontur dekat tetap sama."],["tanah","Tekstur tanah",nilai,"Ketajaman tekstur rumput dan tanah."],["jalan","Tekstur jalan",nilai,"Ketajaman nat dan perkerasan."],
  ["batu","Bebatuan",nilai,"Pecahan kecil di tepi air."],["gunung","Pegunungan",nilai,"Lapisan lereng dan pinus jauh."],
  ["arsitektur","Arsitektur",nilai,"Jarak pergantian detail kota dan gerbang."],
  ["bangunan","Jarak detail bangunan",[40,320,5," m"],"Siluet utama tetap tampak di kejauhan."],
  ["dekor","Objek kecil",[5,60,1," m"],"Batas detail dekat dan serasah."],["kabut","Kabut atmosfer",[20,160,5,"%"],"Kerapatan kabut jarak jauh."]]],
 ["Vegetasi",[
  ...[["rumput","Rumput"],["semak","Semak"],["bunga","Bunga liar"]].map(([k,l])=>[k,l,[0,100,1,"%"],"Kepadatan per sel."]),
  ["jarakRumput","Jarak rumput",[5,48,1," m"],"Jarak tampil kelompok rumput."],["daun","Dedaunan",nilai,"Daun terpisah dan ranting halus."],
  ["batang","Batang dan cabang",nilai,"Detail kayu tanpa mengubah benturan."],
  ["angin","Angin di pepohonan",null,"Gerakkan tajuk."],["goyang","Animasi rumput",null,"Gerakkan helaian rumput."]]],
 ["Air dan sungai",[
  ["permukaan","Resolusi aliran",["2 segmen","4 segmen","8 segmen"],"Jumlah segmen melintang sungai dan air terjun."],["air","Kualitas air",nilai,"Kilau permukaan danau."],["arus","Arus",nilai,"Detail aliran di sungai."],
  ["refleksi","Refleksi langit",["Mati","Sederhana","Aktif","Maksimal"],"Campuran pantulan langit pada air."],
  ["bening","Transparansi",[0,100,1,"%"],"Kejernihan di tepi danau."],["terjun","Air terjun",nilai,"Detail garis pada tirai air."],
  ["percik","Percikan",[0,100,5,"%"],"Jumlah tetesan dekat kamera."],["buih","Buih",nilai,"Buih di bawah jatuhan."],
  ["riak","Riak",nilai,"Gerak gelombang danau."],["uap","Kabut air terjun",null,"Kabut rendah di titik jatuh."]]],
 ["Cahaya dan bayangan",[
  ["bayang","Bayangan",["Mati","Statis","Rendah","Tinggi","Maksimal"],"Statis dihitung ulang saat berpindah kawasan."],
  ["peta","Resolusi bayangan",[256,512,1024,2048,4096],"Dibatasi ukuran tekstur maksimum GPU."],
  ["jangkau","Jangkauan",[8,48,1," m"],"Lebar cakupan dari pemain."],
  ["karakter","Karakter",null,"Bayangan murid."],["gedung","Bangunan",null,"Bayangan dalam sel dan kota."],
  ["pohon","Pepohonan",null,"Bayangan kayu dan tajuk."],
  ["lampu","Lampu dinamis",nilai,"Jarak nyala lampu dekat gerbang."],
  ["obor","Jendela dan tungku",null,"Cahaya hangat distrik kerajaan."]]],
 ["Karakter dan pertarungan",[
  ["anim","Animasi NPC jauh",nilai,"Frekuensi pose warga di luar jarak bicara."],
  ["skill","Detail sihir Eric",nilai,"Daun dan arus dekoratif pada skill."],
  ["ledak","Ledakan",null,"Ledakan dekoratif skill keempat Eric."],
  ["guncang","Getaran kamera",null,"Guncangan ketika serangan kena."],
  ["npc","Jarak NPC",[14,60,1," m"],"Jarak model NPC dalam sel aktif."],
  ["partikel","Partikel sihir",[0,100,1,"%"],"Percikan dekoratif tanpa mengubah indikator serangan."],
  ["bentur","Efek benturan",null,"Percikan saat serangan kena."],["jejak","Jejak proyektil",null,"Jejak tambahan di belakang proyektil."],
  ["sinar","Cahaya proyektil",null,"Lampu lokal serangan dasar."],["angka","Angka damage",null,"Angka melayang setelah serangan."]]]
];
export function bukaGrafis(onApply){
  const awal=salin();
  let data={...awal},aktif=false,diterima=false;
  const buat=(tag,p,isi="")=>{
    const o=document.createElement(tag);o.textContent=isi;p.appendChild(o);return o;
  };
  const dlg=buat("dialog",document.body);dlg.id="accGrafis";dlg.setAttribute("aria-label","Grafis");
  dlg.onkeydown=e=>e.stopPropagation();
  const bar=buat("header",dlg),icon=buat("canvas",bar);
  icon.width=icon.height=84;matahari(icon.getContext("2d"),42,42,39,"#ffcc77");
  buat("b",bar,"Grafis");
  const pilih=buat("select",bar);pilih.setAttribute("aria-label","Preset");
  for(const n of nama)buat("option",pilih,n);
  const beban=buat("span",bar),isi=buat("section",dlg),footer=buat("footer",dlg);
  const status=buat("output",footer);
  function tombol(l,f){const b=buat("button",footer,l);b.onclick=f;return b}
  const cek=()=>{pilih.selectedIndex=data.id;
    const x=data.res*.35+data.bayang*4+data.arsitektur*3+data.aa*4+data.rumput*.13+data.jarak*.035;
    beban.textContent="Beban "+(x<40?"ringan":x<68?"sedang":"tinggi");
  };
  function susun(){
    isi.replaceChildren();cek();
    for(const [nama,items] of kategori){
      const group=buat("details",isi);group.open=nama==="Tampilan";
      buat("summary",group,nama);
      for(const [key,n,opt,info] of items){
        const row=buat("label",group),caption=buat("span",row,n);
        buat("small",caption,info);
        const range=opt&&opt.length===4&&typeof opt[0]==="number";
        const el=buat(!opt||range?"input":"select",row);el.setAttribute("aria-label",n);
        const label=buat("output",row);
        if(!opt){el.type="checkbox";el.checked=data[key]}
        else if(range){
          el.type="range";[el.min,el.max,el.step]=opt;el.value=data[key];label.textContent=data[key]+opt[3];
        }else{
          opt.forEach((v,i)=>{buat("option",el,v).value=typeof v==="number"?v:i});
          el.value=data[key];
        }
        el.oninput=()=>{
          data[key]=opt?Number(el.value):el.checked;
          if(range)label.textContent=el.value+opt[3];
          data.id=6;cek();
        };
      }
    }
    buat("p",isi,"Belum tersedia secara terpisah • ambient occlusion, bloom, cahaya volumetrik, detail tubuh, rambut, pakaian, jubah, tongkat, model NPC dan efek tambahan serangan musuh.");
  }
  pilih.onchange=()=>{const q=pilih.selectedIndex;data=q===6?{...data,id:6}:preset(q);susun()};
  function akhir(){
    if(aktif&&!diterima)simpan(awal,false);
    aktif=false;dlg.remove();
  }
  dlg.onclose=akhir;
  tombol("Default",()=>{data=preset(5);susun()}).title="Kembalikan ke Default";
  tombol("Deteksi otomatis",()=>{data=preset(5);susun();status.textContent="Perkiraan awal • "+nama[deteksi()]}).title="Deteksi Pengaturan Otomatis";
  const uji=tombol("Uji Performa",()=>{
    aktif=true;uji.disabled=true;isi.inert=true;pilih.disabled=true;simpan(data,false);
    const start=performance.now(),awalFrame=statistik.frame;
    status.textContent="Mengukur selama 5 detik…";
    function ukur(){
      if(!aktif)return;
      const dt=(performance.now()-start)/1000;
      if(dt<5){requestAnimationFrame(ukur);return}
      status.textContent=((statistik.frame-awalFrame)/dt).toFixed(1)+" FPS · "+statistik.calls+" draw call · adegan dijeda";
      aktif=false;simpan(awal,false);uji.disabled=false;isi.inert=false;pilih.disabled=false;
    }
    requestAnimationFrame(ukur);
  });
  tombol("Batalkan",()=>dlg.close());
  tombol("Terapkan",()=>{diterima=true;aktif=false;onApply(simpan(data));dlg.close()});
  susun();dlg.showModal();
}
export const statistik={frame:0,calls:0};
