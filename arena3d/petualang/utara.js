// Semua koordinat dalam meter dunia. Titik air disimpan sebagai X, Z, muka Y, setengah lebar.
export const jalanTepi=[[-64,-172],[-45,-178],[-23,-179],[0,-175],[20,-168],[40,-164],[55,-160],[81,-160],[96,-163],[110,-159],[119,-161],[129,-166]];
export const selatan=[[-216,-201],[-163,-198],[-128,-186],[-95,-171],[-74,-175],[-60,-179],[-43,-184],[-28,-185],[-18,-184],[0,-181],[15,-176],[34,-172],[51,-166],[96,-166],[110,-165],[122,-169],[130,-174],[140,-183],[142,-189],[155,-192],[168,-201]];
export const utara=[[-120,-185],[-95,-179],[-75,-191],[-56,-202],[-37,-204],[-10,-202],[7,-198],[35,-201],[52,-196],[71,-199],[96,-202],[113,-198],[126,-207],[141,-191],[148,-187]];
export const barat=[[-29,-282,27,1.4],[-12,-257,17,2],[-7,-243,13,2.2],[-12,-231,11,2.6],[-8,-217,10.5,3],[-10,-202,10,3.5]];
export const timur=[[151,-206,29,1],[141,-214,23,1.24],[132,-213,19,1.45],[126,-207,16,1.83]];
export const cermin=[[156,-183,26,1],[155,-171,22,1.45],[156,-155,17,1.73],[147,-143,14,1.7],[145,-128,12,1.92],[134,-115,10,2.16],[136,-103,8.8,1.8],[123,-92,7.5,2],[119,-79,6.4,2.25],[109,-68,5.4,2.72],[109,-57,4.785,4.2]];
export const riam=[[109,-57,4.785,4.2],[109,-55.6,4.68,4.28],[109,-54.62,2.19,4.5],[109,-52.58,2.1,4.34],[109,-51.7,-.41,4.6],[109,-49.6,-.49,4.45],[109,-48.6,-2.48,4.6]];
const {sin,cos,abs,min,max,exp}=Math;
export const halus=t=>(t=min(1,max(0,t)),t*t*(3-2*t));
const campur=(a,b,t)=>a+(b-a)*halus(t);
export function garis(l,x){
  for(let i=1;i<l.length;i++)if(x<=l[i][0]){
    const [a,b]=l[i-1],[u,v]=l[i];
    return b+(v-b)*max(0,(x-a)/(u-a));
  }
  return l.at(-1)[1];
}
export function bibir(x){
  return garis(selatan,x)+.42*sin(x*.45)*sin(x*.21)*halus((abs(x-96)-6)/8);
}
export function batasUtara(p,r){
  if(p.z> -159)return;
  const dx=p.x-96,limit=3.34-r;
  if(abs(dx)<4&&p.z< -166+r&&abs(dx)-limit< -166+r-p.z){
    p.x=96+max(-limit,min(limit,dx));p.z=max(-202+r,p.z);return;
  }
  for(let i=0;i<3;i++){
    const s=(bibir(p.x+.12)-bibir(p.x-.12))/.24;
    const d=bibir(p.x)+r*Math.sqrt(1+s*s)-p.z;
    if(d<=.0001)return;
    const h=d/(1+s*s);
    p.x-=s*h;p.z+=h;
  }
}
export function salur(l,x,z){
  let d2=Infinity,y,w;
  for(let i=1;i<l.length;i++){
    const a=l[i-1],b=l[i],u=b[0]-a[0],v=b[1]-a[1],dx=x-a[0],dz=z-a[1];
    const t=min(1,max(0,(u*dx+v*dz)/(u*u+v*v))),d=(dx-t*u)**2+(dz-t*v)**2;
    if(d<d2){d2=d;y=a[2]+(b[2]-a[2])*t;w=a[3]+(b[3]-a[3])*t}
  }
  return {d:Math.sqrt(d2),y,w};
}
export function alur(x,z){
  if(x>92&&z>=-191&&z< -46)return salur(cermin,x,z);
  if(x>108&&z< -199)return salur(timur,x,z);
  if(x<12&&z< -193&&x> -50)return salur(barat,x,z);
}
export function padang(x,z){
  return z< -104&&x> -26&&x<106&&z>bibir(x)-1;
}
export function bersih(x,z){
  if(z< -160&&x> -100&&z<bibir(x)+3)return true;
  if(z< -47&&x>97&&x>105+max(0,-z-82)*.22)return true;
  if(padang(x,z)||z< -150&&x> -42&&x<132)return true;
  const a=alur(x,z);
  return !!a&&a.d<a.w+3;
}
export function bentuk(x,z,h){
  if(z> -45)return h;
  const n=sin(.24*x+.06*z)+.51*cos(.51*z-.48*x)+.32*sin(x*.86-z*.31);
  if(x> -37&&z< -98){
    const t=halus((-z-98)/28)*halus((x+37)/25)*halus((77-x)/23);
    h+=t*(1.05+.57*sin(.094*x-.146*z)+.26*n);
  }
  if(x>88&&z< -46){
    const bukit=exp(-(((x-158+.17*(z+194))/27)**2+((z+194)/29)**2));
    const bukit2=exp(-(((x-174)/17)**2+((z+219)/31)**2));
    h+=bukit*(43+2.55*n)+bukit2*(16+n);
    if(z>=-191&&z<=-47){
      const {d,w,y}=salur(cermin,x,z),t=halus((-z-47)/11)*halus((z+191)/8);
      const bahu=halus(1-d/(z> -77?18:26));
      const bukit=max(h,(y+3+n*.94+2*sin(x*.16+z*.071))*bahu);
      h=campur(h,bukit,t);
      if(z<=-57&&d<w+7)h=campur(h,y-.53+1.37*halus((d-w+.94)/1.43),t*halus((w+7-d)/5.8));
      if(z>=-57&&z< -47){
        const k=salur(riam,x,z);
        h=campur(h,k.y-.46+1.45*halus((k.d-3.7)/1.5),halus((9-k.d)/3)*halus((-z-47)/1.7));
      }
    }
  }
  if(x>124&&z< -197){
    const a=salur(timur,x,z);
    h=campur(h,a.y-.55+1.6*halus((a.d-a.w+1)/1.54),halus((a.w+9-a.d)/8));
  }
  h=campur(h,2,halus((12-abs(x-96))/6)*halus((-z-153)/8));
  if(z> -157||x< -121||x>147)return h;
  const lip=bibir(x),far=garis(utara,x),m=halus((x+121)/26)*halus((147-x)/10);
  const rim=halus((lip+9-z)/8)*halus((x+100)/30);
  h=campur(h,2+.95*sin(.094*x)+.23*n,rim*halus((abs(x-96)-6)/8)*halus((146-x)/16));
  if(x>109&&z>-187)h=campur(h,2.3+.11*n,halus((137-x)/13)*halus((z-lip+3)/4)*halus((-z-156)/6));
  const cliff=halus((lip-z)/max(3,5.1+n*.88)),opposite=halus((z-far)/max(3,4.6+n));
  const plat=10+min(11,max(0,(-z-207)*.16))+1.02*n+1.32*cos(.074*x-.043*z);
  let ville=campur(plat,11.65,halus((27-Math.hypot(x+38,(z+223)*1.28))/6));
  ville=campur(ville,5+min(9,max(0,(-z-205)*.59)),halus((20-abs(x-96))/10)*halus((z+231)/12));
  ville=campur(ville,16.2,halus((17-abs(x-73))/5)*halus((20-abs(z+240))/6));
  ville=campur(ville,h,halus((x-116)/26));
  if(z<=far+3){
    const a=alur(x,z);
    if(a&&a.d<a.w+8)ville=campur(ville,a.y-.55+1.61*halus((a.d-a.w+1)/1.54),halus((a.w+8-a.d)/7));
  }
  const ravin=campur(ville,-12.2+n,opposite);
  const land=campur(h,ravin,m*cliff);
  if(x>130&&z< -198){
    const a=salur(timur,x,z);
    return campur(land,a.y-.55+1.54*halus((a.d-a.w+1)/1.54),halus((a.w+5-a.d)/4));
  }
  return land;
}
// Snapshot panorama a9ce989, lokal sel (48,-144), skala dan sudut dalam radian.
export const penanda=[[1.607,-.574,1.285,4.2856964917134945],[8.637,2.317,1.423,.5460557553293444],
  [-17.403,.69,1.364,2.4790798202897797],[-12.38,-2.136,1.377,4.380936228698555]];
