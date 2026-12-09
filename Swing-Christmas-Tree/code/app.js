
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const S=34,L=18,cols=['#ff4d4d','#4dff88','#ffd84d','#4dc3ff','#ff7ae0'];const strings=[];for(let i=0;i<S;i++)strings.push({a:i/S*Math.PI*2,ang:0,vel:0,ph:Math.random()*6});
let t=0,wind=0,ptr=null;addEventListener('pointerdown',e=>{wind=(e.clientX-W/2)/W*2;strings.forEach(s=>s.vel+=wind*.08)});
function frame(){t+=.016;g.fillStyle='#2b2d30';g.fillRect(0,0,W,H);const cx=W/2,top=H*.12,h=Math.min(H*.72,620),rad=h*.34;
 const rot=t*.5;
 const items=strings.map(s=>{s.vel+=-s.ang*.02;s.vel*=.985;s.ang+=s.vel;return s}).map(s=>({s,z:Math.cos(s.a+rot)}));items.sort((a,b)=>a.z-b.z);
 items.forEach(({s,z})=>{const x0=cx+Math.sin(s.a+rot)*rad,sw=Math.sin(t*1.3+s.ph)*.03+s.ang;g.strokeStyle=`rgba(120,200,140,${.25+.35*(z+1)/2})`;g.lineWidth=1;g.beginPath();g.moveTo(cx,top);g.lineTo(x0,top+h);g.stroke();
  for(let k=1;k<=L;k++){const f=k/L,x=cx+(x0-cx)*f+Math.sin(sw*3+k*.2)*6*f+sw*40*f,y=top+h*f;g.fillStyle=cols[(k+Math.floor(s.a*4))%5];g.globalAlpha=(.45+.55*(z+1)/2)*(.7+.3*Math.sin(t*3+k+s.ph));g.beginPath();g.arc(x,y,2.1+1.2*(z+1)/2,0,7);g.fill();g.globalAlpha=1}});
 g.fillStyle='#ffd400';g.shadowColor='#ffd400';g.shadowBlur=18;g.beginPath();for(let i=0;i<10;i++){const r=i%2?7:16,a=i*Math.PI/5-Math.PI/2;g.lineTo(cx+Math.cos(a)*r,top-4+Math.sin(a)*r)}g.fill();g.shadowBlur=0;
 requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){strings.forEach(s=>s.vel=.04);const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
