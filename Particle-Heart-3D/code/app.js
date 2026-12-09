
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let mx=-1,my=-1,T=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
const P=[];for(let i=0;i<11000;i++){const t=Math.random()*Math.PI*2,r=Math.pow(Math.random(),.45);const x=16*Math.pow(Math.sin(t),3),y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);P.push({x:x*r,y:-y*r,z:(Math.random()-.5)*10*(1-r*.4),s:Math.random()})}
let ry=0;function frame(){T++;g.fillStyle='#000';g.fillRect(0,0,W,H);ry+=.012+(mx>=0?(mx/W-.5)*.04:0);const c=Math.cos(ry),s=Math.sin(ry),k=Math.min(W,H)/38;
for(const p of P){const x=p.x*c+p.z*s,z=-p.x*s+p.z*c,f=.62+.38*(z+20)/40;const pul=1+.03*Math.sin(T*.06+p.s*6);g.fillStyle='rgba('+(190+60*p.s|0)+','+(20+25*p.s|0)+',30,'+(.45+.5*(z+16)/32)+')';g.fillRect(W/2+x*k*pul*f,H/2+p.y*k*pul*f-k*.5,2.8*f,2.8*f)}
requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
