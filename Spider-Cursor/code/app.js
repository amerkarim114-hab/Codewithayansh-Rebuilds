
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let mx=W/2,my=H/2,T=0,usr=false,mt=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;usr=true;mt=T});
class Sp{constructor(x,y,k){this.x=x;this.y=y;this.vx=0;this.vy=0;this.k=k;this.legs=[];for(let i=0;i<8;i++){const a=i/8*6.283+.4;this.legs.push({a,fx:x+Math.cos(a)*70,fy:y+Math.sin(a)*70,tx:x+Math.cos(a)*70,ty:y+Math.sin(a)*70,p:1})}}
tick(tx,ty){this.vx=(this.vx+(tx-this.x)*this.k)*.85;this.vy=(this.vy+(ty-this.y)*this.k)*.85;this.x+=this.vx;this.y+=this.vy;
g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=2;
this.legs.forEach((l,i)=>{const sp=Math.hypot(this.vx,this.vy),ang=l.a+Math.atan2(this.vy,this.vx)*0,r=64+sp*5,dx=this.x+Math.cos(l.a)*r+this.vx*8,dy=this.y+Math.sin(l.a)*r+this.vy*8;
if(Math.hypot(l.fx-dx,l.fy-dy)>46&&l.p>=1){l.tx=dx;l.ty=dy;l.sx=l.fx;l.sy=l.fy;l.p=0}
if(l.p<1){l.p=Math.min(1,l.p+.14);l.fx=l.sx+(l.tx-l.sx)*l.p;l.fy=l.sy+(l.ty-l.sy)*l.p-Math.sin(l.p*3.14)*10}
const mx2=(this.x+l.fx)/2+Math.cos(l.a-1.57)*22,my2=(this.y+l.fy)/2+Math.sin(l.a-1.57)*22-18;
g.beginPath();g.moveTo(this.x,this.y);g.quadraticCurveTo(mx2,my2,l.fx,l.fy);g.stroke()});
g.beginPath();g.arc(this.x,this.y,7,0,7);g.fill()}}
const S=[new Sp(W*.3,H*.5,.04),new Sp(W*.7,H*.5,.025)];
function frame(){T++;if(!usr||T-mt>300){mx=W/2+Math.cos(T*.02)*W*.3;my=H/2+Math.sin(T*.027)*H*.28}
g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,0,W,H);
S.forEach((s,i)=>s.tick(i?mx*.9+W*.05:mx,i?my*1.05:my));
requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();