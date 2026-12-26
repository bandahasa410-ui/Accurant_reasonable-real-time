// Cap Accurant untuk panji dan medali kompas. Radius mencakup lidah matahari.
export function matahari(g,x,y,r,color="#ffdc8f"){
  g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=g.strokeStyle=color;
  for(let i=0;i<16;i++){
    g.rotate(Math.PI/8);g.beginPath();g.moveTo(-.065,-.48);
    const a=i%2?.75:1;
    g.bezierCurveTo(-.13,-.71,.111,-a+.22,-.017,-a);
    g.bezierCurveTo(.184,-a+.16,.018,-.65,.071,-.48);g.fill();
  }
  g.lineWidth=.049;
  g.beginPath();g.arc(0,0,.48,0,2*Math.PI);g.stroke();
  g.beginPath();g.arc(0,0,.096,0,2*Math.PI);g.fill();
  for(let i=0;i<2;i++){
    g.rotate(Math.PI);g.beginPath();g.moveTo(.36,-.27);
    g.bezierCurveTo(-.04,-.74,-.78,.053,-.062,.292);
    g.bezierCurveTo(-.57,-.021,-.077,-.599,.36,-.27);g.fill();
  }
  g.restore();
}
