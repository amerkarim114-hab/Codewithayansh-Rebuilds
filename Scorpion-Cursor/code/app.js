
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let target={x:W*.7,y:H*.45},food=[];addEventListener('pointermove',e=>{target.x=e.clientX;target.y=e.clientY});addEventListener('pointerdown',e=>{target.x=e.clientX;target.y=e.clientY;food.push({x:e.clientX,y:e.clientY,l:1})});
// body: chain of segments
const N=14,seg=[];for(let i=0;i<N;i++)seg.push({x:W*.3-i*22,y:H*.5,a:0,r:Math.max(5,17-i*0.9)});
const tail=[];for(let i=0;i<10;i++)tail.push({x:0,y:0});
const legs=[];for(let side of[-1,1])for(let k=0;k<4;k++)legs.push({side,k,fx:0,fy:0,tx:0,ty:0,step:1,init:false,L:70+k*(k==3?-4:2)});
let head={x:W*.3,y:H*.5,a:0},t=0,speed=0;
function ik(x0,y0,x1,y1,l1,l2,dir){let dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy);d=Math.min(d,l1+l2-.01);const a=Math.atan2(dy,dx),b=Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d)||0);const ang=a+dir*b;return[x0+Math.cos(ang)*l1,y0+Math.sin(ang)*l1]}
function frame(){g.clearRect(0,0,W,H);t+=.03;
 let goal=target;if(food.length){goal=food[0];if(Math.hypot(head.x-goal.x,head.y-goal.y)<30){food.shift()}}
 const dx=goal.x-head.x,dy=goal.y-head.y,d=Math.hypot(dx,dy),ta=Math.atan2(dy,dx);let da=ta-head.a;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;head.a+=da*.08;
 const v=d>60?Math.min(4.2,d*.04):0;speed+=(v-speed)*.1;head.x+=Math.cos(head.a)*speed;head.y+=Math.sin(head.a)*speed;
 seg[0].x=head.x;seg[0].y=head.y;for(let i=1;i<N;i++){const p=seg[i-1],s=seg[i],ax=s.x-p.x,ay=s.y-p.y,l=Math.hypot(ax,ay)||1;s.x=p.x+ax/l*22;s.y=p.y+ay/l*22;s.a=Math.atan2(p.y-s.y,p.x-s.x)}seg[0].a=head.a;
 // tail curls up from last segment
 const lastS=seg[N-1];let px=lastS.x,py=lastS.y,pa=lastS.a+Math.PI;for(let i=0;i<tail.length;i++){const curl=Math.sin(t*1.5+i*.4)*.08;pa+=.32*(i/2+1)*(i<7?1:0)*.55*(i/(tail.length))*1.9+curl*.3;const len=20-i*1;tail[i].x=px+Math.cos(pa)*len*1;tail[i].y=py+Math.sin(pa)*len*1;px=tail[i].x;py=tail[i].y}
 // legs
 legs.forEach(L=>{const s=seg[1+L.k*2],nx=-Math.sin(s.a)*L.side,ny=Math.cos(s.a)*L.side;const ax=s.x+nx*10,ay=s.y+ny*10;
  const rx=s.x+nx*(L.L*.85)+Math.cos(s.a)*28,ry=s.y+ny*(L.L*.85)+Math.sin(s.a)*28;
  if(!L.init){L.fx=rx;L.fy=ry;L.init=true;L.tx=rx;L.ty=ry}
  const dd=Math.hypot(L.fx-rx,L.fy-ry);if(dd>L.L*.55&&L.step>=1){L.tx=rx+Math.cos(s.a)*20;L.ty=ry+Math.sin(s.a)*20;L.sx=L.fx;L.sy=L.fy;L.step=0}
  if(L.step<1){L.step=Math.min(1,L.step+.14+speed*.02);const e=L.step;L.fx=L.sx+(L.tx-L.sx)*e;L.fy=L.sy+(L.ty-L.sy)*e-Math.sin(e*Math.PI)*8}
  const k=ik(ax,ay,L.fx,L.fy,L.L*.55,L.L*.6,L.side);g.strokeStyle='#e8e8e8';g.lineWidth=2;g.beginPath();g.moveTo(ax,ay);g.lineTo(k[0],k[1]);g.lineTo(L.fx,L.fy);g.stroke();g.beginPath();g.arc(k[0],k[1],2.2,0,7);g.stroke()});
 // body segments (plates)
 for(let i=N-1;i>=0;i--){const s=seg[i];g.save();g.translate(s.x,s.y);g.rotate(s.a);g.strokeStyle='#fff';g.lineWidth=2;g.fillStyle='#0b0d0f';g.beginPath();g.ellipse(0,0,s.r*1.3,s.r,0,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(-s.r*.6,-s.r*.6);g.lineTo(-s.r*.6,s.r*.6);g.stroke();g.restore()}
 // tail
 g.strokeStyle='#fff';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(lastS.x,lastS.y);tail.forEach(p=>g.lineTo(p.x,p.y));g.stroke();
 tail.forEach((p,i)=>{g.fillStyle='#0b0d0f';g.beginPath();g.arc(p.x,p.y,5-i*.35,0,7);g.fill();g.stroke()});
 const te=tail[tail.length-1];g.beginPath();g.moveTo(te.x,te.y);g.quadraticCurveTo(te.x+Math.cos(pa)*14,te.y+Math.sin(pa)*14,te.x+Math.cos(pa+1)*16,te.y+Math.sin(pa+1)*16);g.stroke();
 // pincers
 for(const side of[-1,1]){const sx=head.x+Math.cos(head.a)*10,sy=head.y+Math.sin(head.a)*10;const open=.4+Math.sin(t*3+side)*.15;const a0=head.a+side*.7;const ex=sx+Math.cos(a0)*52,ey=sy+Math.sin(a0)*52;g.strokeStyle='#fff';g.lineWidth=2.5;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();
  for(const o of[-1,1]){g.beginPath();g.moveTo(ex,ey);g.quadraticCurveTo(ex+Math.cos(head.a+side*.2+o*open)*30,ey+Math.sin(head.a+side*.2+o*open)*30,ex+Math.cos(head.a+side*.1+o*open*.3)*44,ey+Math.sin(head.a+side*.1+o*open*.3)*44);g.stroke()}}
 // head dots eyes
 g.fillStyle='#fff';[-1,1].forEach(s=>{g.beginPath();g.arc(head.x+Math.cos(head.a+s*.5)*10,head.y+Math.sin(head.a+s*.5)*10,2,0,7);g.fill()});
 food.forEach(f=>{g.fillStyle='#7ee1c8';g.beginPath();g.arc(f.x,f.y,6+Math.sin(t*6)*2,0,7);g.fill()});
 requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){target={x:W*.72,y:H*.4};for(let i=0;i<warm;i++){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};frame();window.requestAnimationFrame=f}}
frame();
