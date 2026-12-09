
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,w,h,img,S=4;
function rs(){W=innerWidth;H=innerHeight;cv.width=W;cv.height=H;w=Math.ceil(W/S);h=Math.ceil(H/S);off.width=w;off.height=h;oc=off.getContext('2d');img=oc.createImageData(w,h)}
const off=document.createElement('canvas');let oc;rs();addEventListener('resize',()=>{rs();preset(mode)});
let src=[],t=0,paused=false,mode=1;const wl=document.getElementById('wl'),vv=document.getElementById('v'),rd=document.getElementById('rd');
function preset(m){mode=m;const cx=W*0.35,cy=H*0.5;src=[];
 if(m==1){src.push({x:cx,y:cy-70},{x:cx,y:cy+70})}
 if(m==2){const x=W*0.22;for(let i=-1;i<=1;i+=2)src.push({x:x,y:cy+i*60});}
 if(m==3){for(let i=0;i<5;i++){const a=i*2*Math.PI/5;src.push({x:cx+Math.cos(a)*110,y:cy+Math.sin(a)*110})}}}
document.getElementById('m1').onclick=()=>preset(1);document.getElementById('m2').onclick=()=>preset(2);document.getElementById('m3').onclick=()=>preset(3);
document.getElementById('clr').onclick=()=>{src=[]};document.getElementById('pz').onclick=e=>{paused=!paused;e.target.textContent=paused?'Play':'Pause'};
cv.addEventListener('pointerdown',e=>{if(e.clientX>W-300&&e.clientY<340)return;src.push({x:e.clientX,y:e.clientY});if(src.length>12)src.shift()});
preset(1);let last=performance.now();
function frame(now){const dt=(now-last)/1000;last=now;if(!paused)t+=dt;
 const L=+wl.value,v=+vv.value,k=2*Math.PI/L,om=k*v;document.getElementById('lv').textContent=L;document.getElementById('vv').textContent=v;
 const d=img.data;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const px=i*S+S/2,py=j*S+S/2;let a=0;
  for(const s of src){const r=Math.hypot(px-s.x,py-s.y)+1;const front=v*(t+3);a+=(r<front?1:0)*Math.sin(k*r-om*t)/Math.sqrt(1+r/60)}
  const n=src.length||1;a=a/Math.max(1,n*0.6);const u=Math.max(-1,Math.min(1,a));const idx=(j*w+i)*4;
  if(u>=0){d[idx]=248-u*68;d[idx+1]=244-u*124;d[idx+2]=255-u*85}else{d[idx]=248+u*122;d[idx+1]=244+u*19;d[idx+2]=255+u*55}d[idx+3]=255}
 oc.putImageData(img,0,0);g.imageSmoothingEnabled=true;g.drawImage(off,0,0,W,H);
 for(const s of src){g.fillStyle='#3c286e';g.beginPath();g.arc(s.x,s.y,7,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}
 const f=v/L;rd.innerHTML='Frequency f = v / &lambda; = '+f.toFixed(2)+' Hz<br>Period T = 1 / f = '+(1/f).toFixed(2)+' s<br>Sources: '+src.length+(src.length>=2?'<br>Path difference &Delta;r = n&lambda; gives a bright band (n = 0, 1, 2...)':'');
 requestAnimationFrame(frame)}requestAnimationFrame(frame);
