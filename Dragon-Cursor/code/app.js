
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let tg={x:W*.7,y:H*.4};addEventListener('pointermove',e=>{tg.x=e.clientX;tg.y=e.clientY});
const N=40,S=[];for(let i=0;i<N;i++)S.push({x:W*.3-i*10,y:H*.5,a:0});let hd={x:W*.3,y:H*.5,a:0,sp:0},t=0;
function frame(){t+=.04;g.fillStyle='#d8d4c3';g.fillRect(0,0,W,H);
 const dx=tg.x-hd.x,dy=tg.y-hd.y,d=Math.hypot(dx,dy);let da=Math.atan2(dy,dx)-hd.a;while(da>Math.PI)da-=6.283;while(da<-Math.PI)da+=6.283;hd.a+=da*.09;hd.sp+=((d>40?Math.min(5,d*.05):.5)-hd.sp)*.1;hd.x+=Math.cos(hd.a)*hd.sp;hd.y+=Math.sin(hd.a)*hd.sp;
 S[0].x=hd.x;S[0].y=hd.y;S[0].a=hd.a;for(let i=1;i<N;i++){const p=S[i-1],s=S[i],ax=s.x-p.x,ay=s.y-p.y,l=Math.hypot(ax,ay)||1;s.x=p.x+ax/l*10;s.y=p.y+ay/l*10;s.a=Math.atan2(p.y-s.y,p.x-s.x)}
 // spine
 g.strokeStyle='#2a2a2a';g.lineWidth=2;g.beginPath();g.moveTo(S[0].x,S[0].y);for(let i=1;i<N;i++)g.lineTo(S[i].x,S[i].y);g.stroke();
 // ribs
 for(let i=2;i<N-4;i++){const s=S[i],r=(i<10?10+i*3:40-(i-10)*1.2);const w=Math.max(4,r*.9);for(const k of[-1,1]){const a=s.a+k*(1.35+Math.sin(t*2-i*.4)*.12);g.strokeStyle='#555';g.lineWidth=1.2;g.beginPath();g.moveTo(s.x,s.y);g.quadraticCurveTo(s.x+Math.cos(a)*w*.6,s.y+Math.sin(a)*w*.6-0,s.x+Math.cos(a+k*.4)*w*1.1,s.y+Math.sin(a+k*.4)*w*1.1);g.stroke()}}
 // legs/wings feathers
 for(const idx of[9,24])for(const k of[-1,1]){const s=S[idx];const sw=Math.sin(t*2.5+idx)*.35;for(let f=0;f<9;f++){const a=s.a+k*(1.2+f*.1+sw),L=70-f*3;g.strokeStyle=`rgba(60,60,60,${.55})`;g.lineWidth=1;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x+Math.cos(a)*L,s.y+Math.sin(a)*L);g.stroke()}}
 // head
 g.fillStyle='#111';g.save();g.translate(hd.x,hd.y);g.rotate(hd.a);g.beginPath();g.moveTo(22,0);g.lineTo(-6,-10);g.lineTo(-2,0);g.lineTo(-6,10);g.closePath();g.fill();g.restore();
 // tail tip
 const te=S[N-1];g.fillStyle='#222';g.save();g.translate(te.x,te.y);g.rotate(te.a+3.14);g.beginPath();g.moveTo(10,0);g.lineTo(-8,-6);g.lineTo(-8,6);g.fill();g.restore();
 requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){tg={x:W*.65,y:H*.4};const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
