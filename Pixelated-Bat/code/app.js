
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let m={x:-999,y:-999};addEventListener('pointermove',e=>{m.x=e.clientX;m.y=e.clientY});addEventListener('pointerleave',()=>{m.x=-999});
// silhouette sampled from a hidden canvas for each flap phase
const SZ=240,off=document.createElement('canvas');off.width=off.height=SZ;const o=off.getContext('2d',{willReadFrequently:true});
function shape(f){o.clearRect(0,0,SZ,SZ);o.fillStyle='#000';const c=SZ/2,w=Math.sin(f)*.9;
 o.beginPath();o.ellipse(c,c+6,13,24,0,0,7);o.fill();o.beginPath();o.arc(c,c-24,13,0,7);o.fill();o.beginPath();o.moveTo(c-11,c-33);o.lineTo(c-7,c-52);o.lineTo(c-1,c-36);o.moveTo(c+11,c-33);o.lineTo(c+7,c-52);o.lineTo(c+1,c-36);o.fill();
 for(const s of[-1,1]){o.beginPath();o.moveTo(c+s*10,c-12);const tipY=c-10-w*90,tipX=c+s*108;o.quadraticCurveTo(c+s*60,tipY-30,tipX,tipY);o.quadraticCurveTo(c+s*92,tipY+26,c+s*78,c+8+w*-20);o.quadraticCurveTo(c+s*66,c+26,c+s*54,c+10-w*10);o.quadraticCurveTo(c+s*40,c+30,c+s*28,c+14);o.quadraticCurveTo(c+s*18,c+22,c+s*10,c+16);o.fill()}
 const d=o.getImageData(0,0,SZ,SZ).data,pts=[];for(let y=0;y<SZ;y+=3)for(let x=0;x<SZ;x+=3)if(d[(y*SZ+x)*4+3]>128)pts.push([x-c,y-c]);return pts}
const frames=[];for(let i=0;i<16;i++)frames.push(shape(i/16*Math.PI*2));
const NP=Math.max(...frames.map(f=>f.length)),P=[];for(let i=0;i<NP;i++)P.push({x:W/2,y:H/2,vx:0,vy:0,r:2+Math.random()*3});
let t=0;function frame(){t+=1;g.clearRect(0,0,W,H);const k=Math.floor(t/3)%16,pts=frames[k],sc=Math.min(W,H)/260*1.15,cx=W/2+Math.sin(t*.012)*W*.12,cy=H/2+Math.sin(t*.02)*H*.07-4;
 g.fillStyle='#111';P.forEach((p,i)=>{const q=pts[Math.floor(i/NP*pts.length)],tx=cx+q[0]*sc+Math.sin(t*.1+i)*1.5,ty=cy+q[1]*sc;p.vx+=(tx-p.x)*.08;p.vy+=(ty-p.y)*.08;const dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);if(d<90){p.vx+=dx/d*4;p.vy+=dy/d*4}p.vx*=.8;p.vy*=.8;p.x+=p.vx;p.y+=p.vy;g.fillRect(p.x,p.y,sc*2,sc*2)});requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();
