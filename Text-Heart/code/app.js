
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const pts=[];for(let s=11;s<17;s+=1){for(let i=0;i<120;i++){const t=i*Math.PI*2/120;pts.push({x:16*Math.pow(Math.sin(t),3),y:13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t),s:s,a:Math.atan2(Math.cos(t)*48*Math.pow(Math.sin(t),2),0)})}}
let n=0,hold=0;function frame(){const k=Math.min(W,H)/38;g.fillStyle='#000';g.fillRect(0,0,W,H);g.textAlign='center';g.fillStyle='#ffb6c1';g.font=Math.max(7,k*.42)+'px Arial';
for(let i=0;i<Math.min(n,pts.length);i++){const p=pts[i];g.fillText('I love you',W/2+p.x*p.s/16*k*1.0,H/2.1-p.y*p.s/16*k*1.0+k*1)}
if(n<pts.length)n+=6;else{hold++;if(hold>200){n=0;hold=0}}requestAnimationFrame(frame)}
addEventListener('pointerdown',()=>{n=0;hold=0});
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();