
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let mx=-1,my=-1,T=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY});
const R=[];const NP=14;for(let r=0;r<6;r++){const p=[];for(let i=0;i<NP;i++)p.push({x:W/2,y:H/2,px:W/2,py:H/2});R.push(p)}
let hover=false,pull=0,down=false;addEventListener('pointerdown',()=>down=true);addEventListener('pointerup',()=>down=false);
function frame(){T++;if(mx<0){mx=W/2+Math.cos(T*.03)*W*.2;my=H/2+Math.sin(T*.04)*H*.2}
g.fillStyle='#ececec';g.fillRect(0,0,W,H);const bw=210,bh=58,bx=W/2-bw/2,by=H/2-bh/2;
const tgx=Math.max(bx,Math.min(bx+bw,mx)),tgy=Math.max(by,Math.min(by+bh,my)),d=Math.hypot(mx-tgx,my-tgy),max=Math.min(W,H)*.5;
const near=d<max*1.6&&d>6?1:0;pull+=(near-pull)*.12;const L=Math.min(d,max);
R.forEach((p,ri)=>{const off=(ri-2.5)*8;const ax=tgx,ay=tgy+off*.6;const ux=(mx-ax)/(d||1),uy=(my-ay)/(d||1);const len=L*pull;const seg=len/(NP-1)+.001;
p.forEach((q,i)=>{const t=i/(NP-1),sag=Math.sin(t*Math.PI)*12*pull,tx=ax+ux*len*t+(-uy)*off*.4*t,ty=ay+uy*len*t+ux*off*.4*t+sag;q.x+=(tx-q.x)*.35;q.y+=(ty-q.y)*.35});});
g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=16;g.shadowOffsetY=8;g.fillStyle='#0b0b0b';g.beginPath();g.roundRect(bx,by,bw,bh,29);g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
g.lineCap='round';g.strokeStyle='#0b0b0b';R.forEach(p=>{for(let i=1;i<NP;i++){const t=i/(NP-1);g.lineWidth=Math.max(1.5,(15-11*t)*pull+ (1-pull)*0);if(pull<.02)continue;g.beginPath();g.moveTo(p[i-1].x,p[i-1].y);g.lineTo(p[i].x,p[i].y);g.stroke()}});
g.fillStyle='#fff';g.font='700 20px system-ui';g.textAlign='center';g.fillText('Venom Button',W/2,H/2+7);
requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
