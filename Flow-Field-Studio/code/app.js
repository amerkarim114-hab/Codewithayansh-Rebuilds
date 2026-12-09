
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr=1;
function rs(){W=innerWidth;H=innerHeight;cv.width=W;cv.height=H;bg()}
function bg(){g.fillStyle='#f8f4ff';g.fillRect(0,0,W,H)}
addEventListener('resize',rs);rs();
const pals=[[330,280,190],[160,175,190],[10,30,330],[200,220,250]];let pal=0;
// smooth value noise
const P=new Uint8Array(512);for(let i=0;i<256;i++)P[i]=i;for(let i=255;i>0;i--){const j=Math.random()*(i+1)|0;[P[i],P[j]]=[P[j],P[i]]}for(let i=0;i<256;i++)P[i+256]=P[i];
const fade=t=>t*t*t*(t*(t*6-15)+10),lerp=(a,b,t)=>a+(b-a)*t;
function grad(h,x,y){switch(h&3){case 0:return x+y;case 1:return -x+y;case 2:return x-y;default:return -x-y}}
function noise(x,y){const X=Math.floor(x)&255,Y=Math.floor(y)&255;x-=Math.floor(x);y-=Math.floor(y);const u=fade(x),v=fade(y),a=P[X]+Y,b=P[X+1]+Y;return lerp(lerp(grad(P[a],x,y),grad(P[b],x-1,y),u),lerp(grad(P[a+1],x,y-1),grad(P[b+1],x-1,y-1),u),v)}
let parts=[];const mouse={x:-999,y:-999};
function seed(n){parts=[];for(let i=0;i<n;i++)parts.push({x:Math.random()*W,y:Math.random()*H,h:Math.random()})}
const npEl=document.getElementById('np');seed(+npEl.value);
npEl.oninput=()=>{document.getElementById('a1').textContent=npEl.value;seed(+npEl.value)};
document.querySelectorAll('[data-pal]').forEach(b=>b.onclick=()=>{pal=+b.dataset.pal;bg()});
document.getElementById('rs').onclick=()=>{bg();seed(+npEl.value)};
document.getElementById('sv').onclick=()=>{const a=document.createElement('a');a.download='flow-field-amer-karim.png';a.href=cv.toDataURL('image/png');a.click()};
cv.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
cv.addEventListener('pointerleave',()=>{mouse.x=-999});
cv.addEventListener('pointerdown',e=>{mouse.x=e.clientX;mouse.y=e.clientY;for(const p of parts){const dx=p.x-e.clientX,dy=p.y-e.clientY,d=Math.hypot(dx,dy);if(d<160){p.x+=dx/d*(160-d)*0.9;p.y+=dy/d*(160-d)*0.9}}});
let t=0;
function frame(){const s=+sc.value*0.0018,tw=+document.getElementById('tw').value*0.0006,pf=+document.getElementById('pf').value;
 g.fillStyle='rgba(248,244,255,0.03)';g.fillRect(0,0,W,H);t+=1;const pp=pals[pal];g.lineWidth=1.2;
 for(const p of parts){const nx=p.x*s+t*tw,ny=p.y*s-t*tw,e=0.01;const dX=(noise(nx+e,ny)-noise(nx-e,ny))/(2*e),dY=(noise(nx,ny+e)-noise(nx,ny-e))/(2*e);const a=Math.atan2(-dX,dY);let vx=dY*5,vy=-dX*5;const sp2=Math.hypot(vx,vy)||1;if(sp2>2.4){vx*=2.4/sp2;vy*=2.4/sp2}else if(sp2<0.6){vx*=0.6/sp2;vy*=0.6/sp2}
  const dx=mouse.x-p.x,dy=mouse.y-p.y,d2=dx*dx+dy*dy;if(d2<40000){const d=Math.sqrt(d2)+1,f=pf*(1-d/200)*0.5;vx+=dx/d*f;vy+=dy/d*f}
  const ox=p.x,oy=p.y;p.x+=vx;p.y+=vy;const hue=pp[0]+(pp[1]-pp[0])*((a/Math.PI+1)/2)+p.h*20;
  g.strokeStyle='hsla('+hue+',80%,58%,0.55)';g.beginPath();g.moveTo(ox,oy);g.lineTo(p.x,p.y);g.stroke();
  if(p.x<0||p.x>W||p.y<0||p.y>H||Math.random()<0.002){p.x=Math.random()*W;p.y=Math.random()*H}}
 if(!skipRaf)requestAnimationFrame(frame)}
let skipRaf=false;const warm=+new URLSearchParams(location.search).get('warm')|0;skipRaf=true;for(let i=0;i<warm;i++)frame();skipRaf=false;frame();
