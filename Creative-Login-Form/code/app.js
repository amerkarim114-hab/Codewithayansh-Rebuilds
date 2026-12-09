
const cv=document.getElementById('c'),g=cv.getContext('2d'),form=document.getElementById('form');let W,H,dpr;
function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
const MODE='crate',SK='#e8b48f',SH='#bfc5cc',PN='#3b4a5a',HAIR='#2b2118';
let st={x:-80,ph:0,phase:'walk',t:0,fx:0,nod:0,crate:0,boxY:0};
function reset(){st={x:-80,ph:0,phase:'walk',t:0,fx:0,nod:0,crate:0,boxY:0};form.style.opacity=0;form.style.pointerEvents='none'}
document.getElementById('replay').onclick=reset;
function limb(x,y,a1,l1,a2,l2,w,col){const kx=x+Math.sin(a1)*l1,ky=y+Math.cos(a1)*l1,fx=kx+Math.sin(a2)*l2,fy=ky+Math.cos(a2)*l2;g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(x,y);g.lineTo(kx,ky);g.lineTo(fx,fy);g.stroke();return[fx,fy]}
function person(x,gy,ph,s,pose){const hy=gy-78*s,bob=Math.abs(Math.sin(ph))*3*s*(pose.walk?1:0);
 const hip={x:x,y:hy-bob};
 // back leg + arm
 const a=Math.sin(ph)*.7*(pose.walk?1:0),b=Math.sin(ph+Math.PI)*.7*(pose.walk?1:0);
 limb(hip.x,hip.y,b-(pose.kick?0:0),38*s,b+Math.max(0,-Math.sin(ph+Math.PI))*.7,38*s,11*s,PN);
 const sy=hip.y-50*s;
 limb(hip.x,sy+6*s,-a*.9,30*s,-a*.9-.3,28*s,8*s,SK);
 // torso
 g.fillStyle=SH;g.beginPath();g.roundRect(hip.x-13*s,sy-4*s,26*s,56*s,10*s);g.fill();
 // front leg
 let kick=pose.kick||0;limb(hip.x,hip.y,a+kick*1.1,38*s,a+kick*1.3+Math.max(0,-Math.sin(ph))*.7,38*s,11*s,PN);
 g.fillStyle='#222';
 // front arm
 const armA=pose.push?1.35:a*.9;limb(hip.x,sy+6*s,armA,30*s,pose.push?1.45:armA+.3,28*s,8*s,SK);
 // head
 const hx=hip.x+(pose.nod||0)*2,hyy=sy-22*s+(pose.nod||0);
 g.fillStyle=SK;g.beginPath();g.arc(hx,hyy,17*s,0,7);g.fill();g.fillStyle=HAIR;g.beginPath();g.arc(hx-2*s,hyy-4*s,17.5*s,Math.PI*1.02,Math.PI*2.05);g.fill();
 g.fillStyle='#222';g.beginPath();g.arc(hx+7*s,hyy+1*s,1.8*s,0,7);g.fill()}
const sc=()=>Math.min(1.3,Math.max(.8,H/700));
function ground(){const y=H*.78;return y}
let last=performance.now();
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,W,H);const s=sc(),gy=ground();
 st.t+=dt;
 g.fillStyle='#3f58e0';g.fillRect(0,gy,W,H-gy);g.fillStyle='#0002';g.beginPath();g.ellipse(st.x,gy+4,40*s,7*s,0,0,7);g.fill();
 const fx=W*0.55;
 if(MODE==='crate'){
  if(st.phase==='walk'){st.x+=130*dt;st.ph+=dt*9;if(st.x>fx-170){st.phase='drop';st.t=0}}
  else if(st.phase==='drop'){st.boxY=Math.min(1,st.t/.4);if(st.t>.6){st.phase='kick';st.t=0}}
  else if(st.phase==='kick'){if(st.t>.5){st.phase='open';st.t=0}}
  else if(st.phase==='open'){form.style.left=(fx-170+0)+'px';form.style.opacity=Math.min(1,st.t*1.6);form.style.pointerEvents='auto';st.crate=Math.min(1,st.t*1.6);}
  const bx=st.x+90*s;if(st.phase!=='walk'){const by=gy-30*s-(1-Math.min(1,st.boxY*1))*220*s*(st.phase==='drop'?1:0)*0;g.save();g.globalAlpha=st.phase==='open'?1-st.crate:1;g.fillStyle='#8a5233';g.fillRect(bx,gy-34*s-(st.phase==='drop'?(1-st.boxY)*160*s:0),34*s,34*s);g.fillStyle='#6b3d22';g.fillRect(bx,gy-34*s-(st.phase==='drop'?(1-st.boxY)*160*s:0),34*s,6*s);g.restore()}
  person(st.x,gy,st.ph,s,{walk:st.phase==='walk',kick:st.phase==='kick'?Math.sin(Math.min(1,st.t/.5)*Math.PI)*-1.1:0,nod:st.nod});
 } else {
  // push mode: character walks right pushing the form panel in from the left
  const stop=fx-210;
  if(st.phase==='walk'){st.x+=120*dt;st.ph+=dt*9;if(st.x>W*.18){st.phase='push';st.t=0}}
  else if(st.phase==='push'){st.x+=90*dt;st.ph+=dt*7;const px=st.x+46*s;form.style.left=(px)+'px';form.style.opacity=1;form.style.pointerEvents='none';if(px>=fx-100){st.phase='done';st.t=0;form.style.pointerEvents='auto'}}
  else {form.style.left=(fx-100)+'px';form.style.pointerEvents='auto'}
  person(st.x,gy,st.ph,s,{walk:st.phase!=='done',push:st.phase==='push'||st.phase==='done',nod:st.nod});
 }
 st.nod*=.9;requestAnimationFrame(frame)}
requestAnimationFrame(frame);
const warm=+new URLSearchParams(location.search).get('warm')||0;if(warm){const R=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};let t0=performance.now();for(let i=0;i<warm;i++){frame(t0+=16)}window.requestAnimationFrame=R;last=performance.now()}
['u','m','p'].forEach(i=>document.getElementById(i).addEventListener('input',()=>st.nod=6));
form.addEventListener('submit',e=>{e.preventDefault();const m=document.getElementById('msg');if(!u.value||!/.+@.+\..+/.test(m2.value)||p.value.length<4){form.classList.remove('shake');void form.offsetWidth;form.classList.add('shake');m.textContent='Fill name, a valid email and a password (4+ characters).'}else{m.textContent='Welcome, '+u.value+'!'}});
const m2=document.getElementById('m');
