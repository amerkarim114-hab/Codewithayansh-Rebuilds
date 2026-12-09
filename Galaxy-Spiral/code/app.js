
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let mx=-1,my=-1,T=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
const S=[];const NG=9000;for(let i=0;i<NG;i++){const arm=i%2,r=Math.pow(Math.random(),.6),th=r*9+arm*Math.PI+(Math.random()-.5)*.55*(1-r*.4);S.push({r:r,th:th,y:(Math.random()-.5)*.1*(1-r),s:.5+Math.random()*1.6,h:Math.random()})}
let tx=0,ty=.9,az=0;function frame(){T++;if(mx>=0){tx+=((my/H-.5)*1.1+.9-tx)*.05}else tx+=(.9-tx)*.05;az+=.004;g.fillStyle='rgba(2,0,4,.35)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';const k=Math.min(W,H)*.46,ct=Math.cos(tx),st=Math.sin(tx);
for(const p of S){const a=p.th+az*(1.4-p.r);const x=Math.cos(a)*p.r,z=Math.sin(a)*p.r,y=p.y;const Y=y*ct-z*st,Z=y*st+z*ct;const f=1/(1.6-Z*.5);const px=W/2+x*k*f*1.3,py=H/2+Y*k*f*1.3;const b=1-p.r*.65;g.fillStyle='hsla('+(14+p.h*28)+',100%,'+(38+30*b)+'%,'+(.35+.5*b)+')';g.fillRect(px,py,p.s*f*1.4,p.s*f*1.4)}
const gr=g.createRadialGradient(W/2,H/2,0,W/2,H/2,k*.25);gr.addColorStop(0,'rgba(255,200,120,.55)');gr.addColorStop(1,'rgba(255,100,40,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
