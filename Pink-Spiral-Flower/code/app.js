
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let mx=-1,my=-1,T=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
let prog=0,dir=1;const hold=[0];
function pos(t){const a=t*Math.PI*2*6;const r=1+.0*t;return [Math.cos(a),Math.sin(a)]}
function frame(){T++;g.fillStyle='#120014';g.fillRect(0,0,W,H);const k=Math.min(W,H)/2.6,cx=W/2,cy=H*.42,gr=Math.min(1,prog);
// stem
g.strokeStyle='#2e8b57';g.lineWidth=5;g.lineCap='round';const sl=Math.min(1,prog*3);g.beginPath();g.moveTo(cx+k*.35,H*.95);g.quadraticCurveTo(cx+k*.05,H*.8-(H*.8-cy)*sl*.5,cx+k*.0,H*.95-(H*.95-cy-k*.3)*sl);g.stroke();
if(sl>.5){g.fillStyle='#2e8b57';for(const [x,y,s] of [[.12,.78,-1],[.22,.9,1]]){g.beginPath();g.ellipse(cx+k*x*s*1.2,H*y,k*.26,k*.1,s*-.5,0,7);g.fill()}}
// petals: layered rose curves
g.globalCompositeOperation='lighter';const T2=Math.max(0,Math.min(1,(prog-.25)/.75));
for(let L=0;L<6;L++){const sc=k*(.2+L*.09)*T2;g.strokeStyle='hsla('+(325+L*4)+',90%,'+(62+L*4)+'%,.8)';g.lineWidth=1.6;g.beginPath();const rot=L*.26+T*.002;for(let i=0;i<=900;i++){const t=i/900*Math.PI*4;const rr=sc*(.35+.65*Math.abs(Math.cos(2.5*t)));const x=cx+Math.cos(t+rot)*rr,y=cy-k*.28+Math.sin(t+rot)*rr;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
g.globalCompositeOperation='source-over';prog+=.006*dir;if(prog>1.25){prog=0}
requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
