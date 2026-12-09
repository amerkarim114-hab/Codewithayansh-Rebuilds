
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#000';g.fillRect(0,0,W,H)}rs();addEventListener('resize',rs);
const PAL=[['#f967fb','#53bc28','#6958d5'],['#83f36e','#fe8a2e','#ff008a'],['#60aed5','#ff4d6d','#ffd166'],['#00f5d4','#9b5de5','#f15bb5']];let pi=0;
let mx=W/2,my=H/2,mt=0,usr=false,T=0;addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;usr=true;mt=T});
addEventListener('pointerdown',()=>{pi=(pi+1)%PAL.length});
const R=[0,1,2,3].map(i=>({x:W/2,y:H/2,vx:0,vy:0,h:[],k:.012+i*.004,d:.86-i*.02,w:6+i*2}));
function frame(){T++;if(!usr||T-mt>240){mx=W/2+Math.cos(T*.021)*W*.28+Math.sin(T*.05)*60;my=H/2+Math.sin(T*.033)*H*.26}
g.globalCompositeOperation='source-over';g.fillStyle='rgba(0,0,0,.14)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';g.lineCap='round';g.lineJoin='round';
R.forEach((r,i)=>{r.vx=(r.vx+(mx-r.x)*r.k)*r.d;r.vy=(r.vy+(my-r.y)*r.k)*r.d;r.x+=r.vx;r.y+=r.vy;r.h.push([r.x+Math.sin(T*.07+i)*14,r.y+Math.cos(T*.06+i*2)*14]);if(r.h.length>46)r.h.shift();
const c=PAL[pi][i%3];g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=22;for(let j=1;j<r.h.length;j++){g.globalAlpha=j/r.h.length;g.lineWidth=r.w*j/r.h.length;g.beginPath();g.moveTo(r.h[j-1][0],r.h[j-1][1]);g.lineTo(r.h[j][0],r.h[j][1]);g.stroke()}});
g.globalAlpha=1;g.shadowBlur=0;requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();