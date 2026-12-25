// Kecepatan dasar bersama untuk semua murid. Satu peluru untuk tiap ayunan.
export const jedaDasar = 1/1.85;
export const tinggiDada = d => (d.tinggi || 1.84)*.63;
export function kena(p,d) {
  if (!d || d.ko) return false;
  const q=d.g.position, y=p.y-q.y;
  return y>.12 && y<(d.tinggi || 2) && Math.hypot(p.x-q.x,p.z-q.z)<Math.max(.21,d.r-.01);
}
// Lintasan lurus ke posisi saat dilepas. Sasaran masih bisa menghindar.
export function arahDada(from,d,dir,manual) {
  const q=d.g.position;
  const dx=q.x-from.x,dz=q.z-from.z,jarak=Math.hypot(dx,dz);
  if(!manual) dir.set(dx,0,dz);
  else dir.multiplyScalar(jarak);
  dir.y=q.y+tinggiDada(d)-from.y;
  if(dir.lengthSq()<1e-8)dir.z=.01;
  return dir.normalize();
}
