
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let mx=-1,my=-1,T=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
const cols=['#27edff','#20aaff','#5865ff','#a64aff','#ff4bc8','#ff4a42','#ff9a1f','#ffd21f','#7dff3b'];
const N=7;let prog=0,stars=[];for(let i=0;i<90;i++)stars.push([Math.random(),Math.random(),Math.random()*6]);
function pt(th,k){const r=Math.exp(Math.cos(th))-2*Math.cos(4*th)+Math.pow(Math.sin((2*th-Math.PI)/24),5);const s=Math.min(W,H)/7.2*(1-k*.075);return [W/2+Math.sin(th)*r*s,H/2-Math.cos(th)*r*s+s*.2]}
function frame(){T++;g.globalCompositeOperation='source-over';g.fillStyle='rgba(2,2,8,.035)';g.fillRect(0,0,W,H);
for(const s of stars){g.fillStyle='rgba(255,255,255,'+(.2+.3*Math.sin(T*.05+s[2]))+')';g.fillRect(s[0]*W,s[1]*H,1.5,1.5)}
g.globalCompositeOperation='lighter';g.lineCap='round';g.lineWidth=2.4;
const total=12*Math.PI,step=.05;const a=prog,b=prog+.65;
for(let k=0;k<N;k++){const c=cols[(k+Math.floor(T/80))%cols.length];g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=14;g.beginPath();for(let th=a;th<=b;th+=step){const p=pt(th,k);th===a?g.moveTo(p[0],p[1]):g.lineTo(p[0],p[1])}g.stroke()}
g.shadowBlur=0;prog+=.3;if(prog>total){prog=0;g.globalCompositeOperation='source-over';g.fillStyle='#020208';g.fillRect(0,0,W,H)}
requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
