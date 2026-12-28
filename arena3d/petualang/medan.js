// Koordinat absolut. Peta, medan, penempatan tanaman dan jalur memakai data yang sama.
export const kerajaan={x:96,z:-206};
export const awal={x:96,z:-163};
export const jalurRaja=[[96,-202],[96,-150],[96,-138],[91,-122],[76,-106],[48,-86],[48,-48],[0,-48],[0,0]];
export const jalan = [
  jalurRaja,
  [[0,-206],[0,-72],[0,72],[0,120],[-7,142],[0,165]],
  [[-206,13],[-178,9],[-151,5],[-133,-5],[-108,-8],[-82,0],[163,0]],
  [[-144,1],[-130,-37],[-143,-78],[-152,-116],[-144,-144],[-120,-170],[-83,-157],[-48,-142],[0,-135]],
  [[-144,1],[-163,47],[-144,76],[-144,110],[-118,124],[-76,136],[-34,143],[-7,142],[48,144],[83,127],[96,96],[112,72],[154,53],[160,0]],
  [[0,-95],[48,-103],[96,-99],[91,-122]],
  [[48,0],[48,-48],[48,-103]], [[-48,0],[-48,-48],[-69,-103],[-48,-142]],
  [[-48,0],[-48,48],[-61,89],[-76,136]], [[48,0],[48,48],[46,107],[48,144]],
  [[78,0],[70,-42],[90,-61],[96,-99]],[[78,0],[70,43],[96,96]],
  [[-48,-48],[48,-48]], [[-48,48],[48,48]], [[24,96],[46,107],[96,96]]
];
const garis=jalan.flatMap(l=>l.slice(1).map(([u,v],i)=>{
  const [x,z]=l[i],a=u-x,b=v-z;
  return {x,z,a,b,k:1/(a*a+b*b)};
}));
const clamp=t=>Math.min(1,Math.max(0,t));
const ramp=t=>(t=clamp(t),t*t*(3-2*t));
export function jarakJalan(x,z) {
  let d=1e6;
  for(const g of garis){
    const u=x-g.x,v=z-g.z,t=clamp((u*g.a+v*g.b)*g.k);
    d=Math.min(d,(u-t*g.a)**2+(v-t*g.b)**2);
  }
  return Math.sqrt(d);
}
export const danau=(x,z)=>Math.hypot((x-112)/32,(z-5)/62);
export const jurang=(x,z)=>Math.max(Math.abs(x+144)/19, Math.abs(z-102)/5);
export function tinggi(x,z) {
  if(x>169) return 0;
  const sisi=Math.max(Math.abs(x)-72,Math.abs(z)-72);
  if(sisi<=0) return 0;
  const bukit=ramp(sisi/30)*ramp((Math.abs(x)-24)/23);
  const barat=ramp((-x-68)/59);
  const utara=ramp((-z-92)/70);
  let h=bukit*(1.3+barat*5+utara*4)*(1+.39*Math.sin(x*.081+z*.04)+.34*Math.cos(z*.127-x*.022)+.22*Math.sin(x*.17+z*.088));
  // Bibir tambang dan lereng panjang menuju pangkal jembatan.
  h*=ramp((Math.max(Math.abs(x+144),Math.abs(z-96))-20)/19);
  h*=ramp((Math.max(Math.abs(x-96),Math.abs(z+144))-20)/18);
  // Turun dua meter secara bertahap, tanpa anak tangga atau bibir teras.
  h+=2*ramp((-z-121)/33)*ramp((22-Math.abs(x-96))/9);
  // Pelataran di kedua ujung jembatan dan jurang di antaranya.
  const k=ramp((45-Math.abs(x-96))/12)*ramp((-z-157)/7);
  const tebing=ramp((-z-166)/6)*ramp((z+202)/6);
  h+=(2+3*ramp((-z-180)/22)-13*tebing-h)*k;
  const d=danau(x,z);
  h*=ramp((d-1.1)/.42);
  h*=ramp((Math.max(Math.abs(x-96),Math.abs(z-96))-23)/17);
  h*=ramp((Math.max(Math.abs(x-48),Math.abs(z-144))-21)/16);
  return h-4*ramp((1.06-d)/.18)-6*ramp((1.2-jurang(x,z))/.51);
}
export const dekDanau=u=>.055+3.9*Math.max(0,1-(u/35)**2);
export const dekKincir=u=>.045+.87*Math.max(0,1-(u/5)**2);
export const dekRaja=u=>2.04+3*(u+18)/36+1.32*Math.max(0,1-(u/18)**2);
// Hanya Eric menggunakan lintasan bebas di air. Pemain lain tetap dibatasi.
export const dermaga={x:-7,z:92.22,lebar:3.75,panjang:2.57,y:.107};
export const mukaDanau=-2.48,mukaSungai=-.02;
export function airTerbuka(x,z){
  if(Math.abs(x)<=24 && Math.abs(z-96)<=4.05){
    if(Math.abs(x)<=2.565 || (Math.abs(x-dermaga.x)<=dermaga.lebar/2 &&
        Math.abs(z-dermaga.z)<=dermaga.panjang/2))return null;
    return mukaSungai;
  }
  if(x<79||x>145||z< -59||z>69||Math.abs(z)<=2.6||
    (Math.abs(x-112)<=1.9 && z>=54))return null;
  return tinggi(x,z)<=mukaDanau ? mukaDanau:null;
}
export function lantai(x,z,eric=false) {
  if(eric && Math.abs(x-dermaga.x)<=dermaga.lebar/2 && Math.abs(z-dermaga.z)<=dermaga.panjang/2)
    return dermaga.y;
  if(eric && Math.abs(x-112)<=1.9 && z>=54 && z<=72)return .1;
  if(eric && Math.abs(x)<=24 && Math.abs(z-96)<=4.05 && Math.abs(x)>2.565)return -1;
  if(Math.abs(x-96)<3.6 && Math.abs(z+184)<=18)return dekRaja(-184-z);
  if(Math.abs(x)<2.47 && Math.abs(z-96)<=5)return dekKincir(z-96);
  if(x>=77 && x<=147 && Math.abs(z)<2.5) return dekDanau(x-112);
  if(Math.abs(x-112)<1.9 && z>54 && z<72) return .1;
  if(Math.abs(x+144)<1.72 && Math.abs(z-102)<6.6) return .08;
  return tinggi(x,z);
}
// Proyeksi ke tepi terdekat termasuk sisi jembatan dan dermaga.
// Segmen padat hanya di pagar. Sudut luarnya tetap bisa diputari dari darat.
function pagarDanau(p,r){
  if(p.x<77-r-.265||p.x>147+r+.265)return;
  const dx=p.x-Math.max(77,Math.min(147,p.x));
  const sisi=Math.sign(p.z),dz=Math.abs(p.z)-2.6;
  const radius=.265+r,d=Math.hypot(dx,dz);
  if(d>=radius)return;
  if(d<1e-6){p.z=sisi*(2.6-radius);return}
  p.x+=dx*(radius/d-1);
  p.z+=sisi*dz*(radius/d-1);
}
export function tepi(p,r,eric=false) {
  if(p.z<-166 && Math.abs(p.x-96)<45){
    const u=p.x-96,limit=3.34-r;
    if(Math.abs(u)-limit<=Math.min(-166-p.z,45-Math.abs(u)))
      p.x=96+Math.sign(u)*Math.min(Math.abs(u),limit);
    else if(-166-p.z<45-Math.abs(u))p.z=-166;
    else p.x=96+45*Math.sign(u);
    p.z=Math.max(-202+r,p.z);
  }
  const d=danau(p.x,p.z);
  if(eric)pagarDanau(p,r);
  else if(d===0){ p.z=0; return; }
  else if(d<1.054){
    const x=112+(p.x-112)*1.054/d,z=5+(p.z-5)*1.054/d;
    const bridge=Math.abs(p.z)-(2.45-r);
    const pier=Math.abs(p.x-112)-(1.86-r);
    const bank=Math.hypot(p.x-x,p.z-z);
    if(bridge<bank) p.z=Math.sign(p.z)*Math.min(Math.abs(p.z),2.45-r);
    else if(p.z>50 && Math.hypot(Math.max(0,pier),Math.max(0,54+r-p.z))<bank){
      p.x=112+Math.sign(p.x-112)*Math.min(Math.abs(p.x-112),1.86-r);
      p.z=Math.max(p.z,54+r);
    } else {p.x=x;p.z=z;}
  }
  const u=p.x+144,v=p.z-102;
  if(Math.abs(u)<22.7 && Math.abs(v)<6){
    if(Math.abs(u)-1.6+r<6-Math.abs(v)) p.x=-144+Math.sign(u)*Math.min(Math.abs(u),1.6-r);
    else if(22.7-Math.abs(u)<6-Math.abs(v)) p.x=-144+22.7*Math.sign(u);
    else p.z=102+6*(v<0?-1:1);
  }
}
