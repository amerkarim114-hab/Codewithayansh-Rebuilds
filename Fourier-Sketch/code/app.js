
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;
function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let pts=[],drawing=false,coef=[],time=0,path=[],N=0;
const nEl=n,nv=document.getElementById('nv'),nt=document.getElementById('nt'),sp=document.getElementById('sp'),h=document.getElementById('h');
function dft(z){const M=z.length,out=[];for(let k=0;k<M;k++){let re=0,im=0;for(let t=0;t<M;t++){const a=-2*Math.PI*k*t/M,c=Math.cos(a),s=Math.sin(a);re+=z[t].x*c-z[t].y*s;im+=z[t].x*s+z[t].y*c}re/=M;im/=M;const f=k<=M/2?k:k-M;out.push({re,im,f,amp:Math.hypot(re,im),ph:Math.atan2(im,re)})}out.sort((a,b)=>b.amp-a.amp);return out}
function resample(p,M){let L=[0];for(let i=1;i<p.length;i++)L.push(L[i-1]+Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y));const T=L[L.length-1],r=[];let j=1;for(let i=0;i<M;i++){const d=T*i/M;while(j<L.length-1&&L[j]<d)j++;const u=(d-L[j-1])/((L[j]-L[j-1])||1);r.push({x:p[j-1].x+(p[j].x-p[j-1].x)*u,y:p[j-1].y+(p[j].y-p[j-1].y)*u})}return r}
function load(p){if(p.length<8)return;const r=resample(p,256);const cx=r.reduce((s,q)=>s+q.x,0)/r.length,cy=r.reduce((s,q)=>s+q.y,0)/r.length;coef=dft(r.map(q=>({x:q.x-cx,y:q.y-cy})));coef.cx=cx;coef.cy=cy;nEl.max=coef.length/2|0;nt.textContent=nEl.max;if(+nEl.value>+nEl.max)nEl.value=nEl.max;nv.textContent=nEl.value;time=0;path=[];h.textContent='Move the slider: more circles, sharper drawing'}
const cx0=()=>W*0.38,cy0=()=>H*0.52,sc=Math.min(W*0.7,H*0.7)/2.4;
const presets={heart:t=>({x:16*Math.sin(t)**3,y:-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))}),
star:t=>{const k=(t*5/(2*Math.PI))%1,i=Math.floor(t*5/(2*Math.PI))%5,a=i*2*Math.PI/5-Math.PI/2,b=(i+1)*2*Math.PI/5-Math.PI/2;const R=(a2)=>({x:Math.cos(a2),y:Math.sin(a2)});const A=R(a),B=R(b);const m=R((a+b)/2);const mid={x:m.x*0.45,y:m.y*0.45};return k<.5?{x:A.x+(mid.x-A.x)*k*2,y:A.y+(mid.y-A.y)*k*2}:{x:mid.x+(B.x-mid.x)*(k-.5)*2,y:mid.y+(B.y-mid.y)*(k-.5)*2}},
inf:t=>({x:Math.cos(t)/(1+Math.sin(t)**2)*1.6,y:Math.sin(t)*Math.cos(t)/(1+Math.sin(t)**2)*1.6}),
note:t=>({x:Math.sin(t)+2*Math.sin(2*t),y:Math.cos(t)-2*Math.cos(2*t)})};
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{const f=presets[b.dataset.p],p=[];let mx=0;for(let i=0;i<400;i++){const q=f(i/400*2*Math.PI);p.push(q);mx=Math.max(mx,Math.abs(q.x),Math.abs(q.y))}pts=p.map(q=>({x:cx0()+q.x/mx*sc*1.1,y:cy0()+q.y/mx*sc*1.1}));load(pts)});
document.getElementById('clr').onclick=()=>{pts=[];coef=[];path=[];h.textContent='Draw with mouse or finger'};
function pos(e){return{x:e.clientX,y:e.clientY}}
cv.addEventListener('pointerdown',e=>{drawing=true;pts=[pos(e)];coef=[];path=[];cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(drawing)pts.push(pos(e))});
cv.addEventListener('pointerup',()=>{if(!drawing)return;drawing=false;load(pts)});
if(!new URLSearchParams(location.search).get('warm'))setTimeout(()=>document.querySelector('[data-p=heart]').click(),250);
nEl.oninput=()=>{nv.textContent=nEl.value;path=[];time=0};
function frame(){g.clearRect(0,0,W,H);
 if(drawing||!coef.length){g.lineWidth=3;g.strokeStyle='#bea0ff';g.lineCap='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke()}
 if(coef.length){const K=+nEl.value;g.lineWidth=2.5;g.strokeStyle='#ffffff';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.strokeStyle='#e9defc';g.stroke();
 let x=coef.cx,y=coef.cy;for(let i=0;i<K;i++){const c=coef[i],a=c.f*time+c.ph,nx=x+c.amp*Math.cos(a),ny=y+c.amp*Math.sin(a);
 g.strokeStyle='rgba(126,225,200,'+(i<12?0.8:0.35)+')';g.lineWidth=1.3;g.beginPath();g.arc(x,y,c.amp,0,7);g.stroke();
 g.strokeStyle='#7a6aa8';g.lineWidth=1.3;g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny}
 path.unshift({x,y});const m=Math.min(path.length,Math.round(2*Math.PI/(sp.value*0.0016*1)));if(path.length>m)path.length=m;
 g.lineWidth=4;g.lineCap='round';g.lineJoin='round';for(let i=1;i<path.length;i++){g.strokeStyle='hsla('+(330-i*0.4)+',90%,62%,'+(1-i/path.length)+')';g.beginPath();g.moveTo(path[i-1].x,path[i-1].y);g.lineTo(path[i].x,path[i].y);g.stroke()}
 g.fillStyle='#ff78aa';g.beginPath();g.arc(x,y,6,0,7);g.fill();time+=sp.value*0.0016}
 if(!skipRaf)requestAnimationFrame(frame)}
let skipRaf=false;const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){document.querySelector('[data-p=heart]').click();skipRaf=true;for(let i=0;i<warm;i++)frame();skipRaf=false}frame();
