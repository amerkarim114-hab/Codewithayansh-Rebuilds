
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let drag=null,arrows=[],msg=0,hits=0,t=0,ty=0;const bx=()=>({x:70,y:H*.5}),tgt=()=>({x:W-80,y:H*.5+Math.sin(t*.8)*H*.18,r:26});
addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY}});addEventListener('pointermove',e=>{if(drag){drag.cx=e.clientX;drag.cy=e.clientY}});
addEventListener('pointerup',e=>{if(!drag)return;const b=bx(),dx=drag.x-e.clientX,dy=drag.y-e.clientY,p=Math.min(160,Math.hypot(dx,dy));if(p>15){const a=Math.atan2(dy,dx);arrows.push({x:b.x,y:b.y,vx:Math.cos(a)*p*.14,vy:Math.sin(a)*p*.14,a})}drag=null});
function fire(a){arrows.push({x:70,y:H*.5,vx:Math.cos(a)*20,vy:Math.sin(a)*20,a})}
function frame(){t+=.016;g.clearRect(0,0,W,H);g.fillStyle='#232426';g.fillRect(0,0,W,H);
 const b=bx(),T=tgt();let pull=0,ang=0;if(drag&&drag.cx!=null){const dx=drag.x-drag.cx,dy=drag.y-drag.cy;pull=Math.min(60,Math.hypot(dx,dy)*.4);ang=Math.atan2(dy,dx)}
 // trajectory
 if(drag&&drag.cx!=null){const p=Math.min(160,Math.hypot(drag.x-drag.cx,drag.y-drag.cy));let x=b.x,y=b.y,vx=Math.cos(ang)*p*.14,vy=Math.sin(ang)*p*.14;g.strokeStyle='#ffffff30';g.setLineDash([4,6]);g.beginPath();g.moveTo(x,y);for(let i=0;i<60;i++){x+=vx;y+=vy;vy+=.12;g.lineTo(x,y)}g.stroke();g.setLineDash([])}
 // bow
 g.save();g.translate(b.x,b.y);g.rotate(ang);g.strokeStyle='#b6e354';g.lineWidth=3;g.beginPath();g.arc(0,0,46,-1.25,1.25);g.stroke();g.strokeStyle='#ddd';g.lineWidth=1.5;g.beginPath();g.moveTo(46*Math.cos(-1.25),46*Math.sin(-1.25));g.lineTo(-pull,0);g.lineTo(46*Math.cos(1.25),46*Math.sin(1.25));g.stroke();
 if(drag){g.strokeStyle='#eee';g.lineWidth=2;g.beginPath();g.moveTo(-pull,0);g.lineTo(40,0);g.stroke()}g.restore();
 // target
 for(let i=0;i<3;i++){g.fillStyle=i%2?'#fff':'#e33';g.beginPath();g.arc(T.x,T.y,T.r-i*8,0,7);g.fill()}
 arrows.forEach(a=>{a.vy+=.12;a.x+=a.vx;a.y+=a.vy;a.a=Math.atan2(a.vy,a.vx);g.save();g.translate(a.x,a.y);g.rotate(a.a);g.strokeStyle='#eee';g.lineWidth=2;g.beginPath();g.moveTo(-26,0);g.lineTo(0,0);g.stroke();g.fillStyle='#b6e354';g.beginPath();g.moveTo(5,0);g.lineTo(-4,-4);g.lineTo(-4,4);g.fill();g.restore();
  if(Math.hypot(a.x-T.x,a.y-T.y)<T.r+4){a.dead=1;msg=150;hits++}});
 arrows=arrows.filter(a=>!a.dead&&a.x<W+50&&a.y<H+50&&a.y>-100);
 if(msg>0){msg--;g.save();g.globalAlpha=Math.min(1,msg/30);g.font='bold 64px "Comic Sans MS",cursive';g.textAlign='center';g.fillStyle='#ff5a26';g.fillText('LOVE YOU',W/2,H*.3+Math.sin(t*6)*5);g.restore()}
 g.fillStyle='#888';g.font='13px system-ui';g.fillText('Hits: '+hits,W-80,H-16);
 requestAnimationFrame(frame)}
const demo=new URLSearchParams(location.search).get('demo');if(demo){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<70;i++)frame();fire(-0.05);for(let i=0;i<50;i++)frame();arrows.push({x:W-120,y:H*.5,vx:20,vy:0,a:0});for(let i=0;i<8;i++)frame();window.requestAnimationFrame=f}
frame();
