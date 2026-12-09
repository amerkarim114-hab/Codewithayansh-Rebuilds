
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let tg={x:W*.7,y:H*.45},food=[],bub=[];addEventListener('pointermove',e=>{tg.x=e.clientX;tg.y=e.clientY});addEventListener('pointerdown',e=>{food.push({x:e.clientX,y:e.clientY})});
const N=46,seg=[];for(let i=0;i<N;i++)seg.push({x:W*.3-i*7,y:H*.5});let head={x:W*.3,y:H*.5,a:0,sp:0},t=0;
function frame(){t+=.03;g.globalCompositeOperation='source-over';g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,0,W,H);
 let goal=tg;if(food.length){goal=food[0];if(Math.hypot(head.x-goal.x,head.y-goal.y)<24){for(let i=0;i<8;i++)bub.push({x:goal.x,y:goal.y,vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*3,l:1});food.shift()}}
 const dx=goal.x-head.x,dy=goal.y-head.y,d=Math.hypot(dx,dy),ta=Math.atan2(dy,dx);let da=ta-head.a;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;head.a+=da*.07;
 const v=d>30?Math.min(5,d*.05):.6;head.sp+=(v-head.sp)*.08;head.x+=Math.cos(head.a)*head.sp;head.y+=Math.sin(head.a)*head.sp;
 seg[0].x=head.x;seg[0].y=head.y;for(let i=1;i<N;i++){const p=seg[i-1],s=seg[i],ax=s.x-p.x,ay=s.y-p.y,l=Math.hypot(ax,ay)||1,sw=Math.sin(t*5-i*.35)*(i*.12);const nx=-ay/l,ny=ax/l;s.x=p.x+ax/l*7+nx*sw*.15;s.y=p.y+ay/l*7+ny*sw*.15}
 g.globalCompositeOperation='lighter';
 for(let i=N-1;i>=0;i--){const s=seg[i],r=i<6?5+i*1.6:Math.max(1.5,15-(i-6)*.35);const hue=(i*8+t*60)%360;
  const gr=g.createRadialGradient(s.x,s.y,0,s.x,s.y,r*2.2);gr.addColorStop(0,`hsla(${hue},100%,60%,.9)`);gr.addColorStop(1,`hsla(${hue},100%,50%,0)`);g.fillStyle=gr;g.beginPath();g.arc(s.x,s.y,r*2.2,0,7);g.fill()}
 // fins/tail
 const tl=seg[N-1],pv=seg[N-4];const ta2=Math.atan2(tl.y-pv.y,tl.x-pv.x);for(const k of[-1,1]){g.strokeStyle=`hsla(${(t*60)%360},100%,70%,.8)`;g.lineWidth=2;g.beginPath();g.moveTo(tl.x,tl.y);g.lineTo(tl.x+Math.cos(ta2+k*.5+Math.sin(t*6)*.3)*30,tl.y+Math.sin(ta2+k*.5+Math.sin(t*6)*.3)*30);g.stroke()}
 for(const k of[-1,1]){const s=seg[8];g.strokeStyle='rgba(120,255,230,.7)';g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x+Math.cos(head.a+k*2.2+Math.sin(t*5+k)*.4)*26,s.y+Math.sin(head.a+k*2.2+Math.sin(t*5+k)*.4)*26);g.stroke()}
 g.fillStyle='#fff';for(const k of[-1,1]){g.beginPath();g.arc(head.x+Math.cos(head.a+k*.8)*5,head.y+Math.sin(head.a+k*.8)*5,2,0,7);g.fill()}
 bub.forEach(b=>{b.x+=b.vx;b.y+=b.vy-.3;b.l-=.015;g.strokeStyle=`rgba(160,230,255,${Math.max(0,b.l)})`;g.beginPath();g.arc(b.x,b.y,4+(1-b.l)*8,0,7);g.stroke()});bub=bub.filter(b=>b.l>0);
 food.forEach(f=>{g.fillStyle='#ffd24d';g.beginPath();g.arc(f.x,f.y,5+Math.sin(t*8)*1.5,0,7);g.fill()});
 requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){tg={x:W*.65,y:H*.4};const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
