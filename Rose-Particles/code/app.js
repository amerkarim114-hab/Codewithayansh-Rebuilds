
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const P=[];function add(x,y,z,c){P.push({x,y,z,c,ox:x,oy:y,oz:z,vx:0,vy:0,vz:0,ph:Math.random()*6})}
// rose bud: layered cup of petals plus an inner spiral
for(let i=0;i<5200;i++){const u=Math.random(),th=Math.random()*Math.PI*2;const R=(.2+.62*Math.pow(u,.55)*(1-.35*u))*(1+.16*Math.sin(5*th+9*u)+.07*Math.sin(3*th-14*u));const y=.45-u*.85;add(Math.cos(th)*R,-y+.05,Math.sin(th)*R,0)}
for(let i=0;i<1600;i++){const k=Math.random()*14,th=k*2.4,R=.04+k*.035;add(Math.cos(th)*R,-.42+(1-k/14)*.06*3+.03,Math.sin(th)*R,0)}
for(let i=0;i<350;i++){const th=Math.random()*6.283,R=.2+Math.random()*.15;add(Math.cos(th)*R*.6,.5+Math.random()*.1,Math.sin(th)*R*.6,1)}
for(let i=0;i<900;i++){const y=Math.random();add(Math.sin(y*3)*.03+(Math.random()-.5)*.05,.35+y*1.3,(Math.random()-.5)*.05,1)}
for(const s of[-1,1])for(let i=0;i<500;i++){const u=Math.random(),v=(Math.random()-.5);const x=s*(.1+u*.5),y=1.0+u*.25*s*0+(1-Math.abs(v)*2)*-.12*0-u*.35+v*.1*u;add(x+v*.05,.95+u*.15+v*.15,(Math.random()-.5)*.1,1)}
let rx=.35,ry=0,mx=0,t=0,burst=0;addEventListener('pointermove',e=>mx=(e.clientX/W-.5)*2);addEventListener('pointerdown',()=>{burst=1;P.forEach(p=>{p.vx=(Math.random()-.5)*.08;p.vy=(Math.random()-.5)*.08;p.vz=(Math.random()-.5)*.08})});
function frame(){t+=.016;ry+=.008+mx*.02;g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';const s=Math.min(W,H)*.34,cx=W/2,cy=H*.42,cr=Math.cos(ry),sr=Math.sin(ry),cxr=Math.cos(rx),sxr=Math.sin(rx);
 for(const p of P){p.x+=p.vx;p.y+=p.vy;p.z+=p.vz;p.vx+=(p.ox-p.x)*.01;p.vy+=(p.oy-p.y)*.01;p.vz+=(p.oz-p.z)*.01;p.vx*=.93;p.vy*=.93;p.vz*=.93;
  const x1=p.x*cr-p.z*sr,z1=p.x*sr+p.z*cr,y1=p.y*cxr-z1*sxr,z2=p.y*sxr+z1*cxr;const per=1/(1+z2*.25);const X=cx+x1*s*per,Y=cy+y1*s*per*(p.c?1:1);const tw=.6+.4*Math.sin(t*3+p.ph);
  g.fillStyle=p.c?`rgba(60,${150+80*tw|0},60,.9)`:`rgba(${200+55*tw|0},${20+30*tw|0},${30},.9)`;g.fillRect(X,Y,1.8*per,1.8*per)}
 g.globalCompositeOperation='source-over';requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
