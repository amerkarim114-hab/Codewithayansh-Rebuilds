
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr=1;function rs(){W=cv.width=innerWidth;H=cv.height=innerHeight}rs();addEventListener('resize',rs);
const hearts=[],parts=[];const pink=['#ff3d8d','#ff7ab6','#ff2d55','#ffb3d1','#ff5fa2','#c9184a'];
function hp(x,y,s,c,a,rot){g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(0,.3);g.bezierCurveTo(-1,-.4,-.5,-1,0,-.45);g.bezierCurveTo(.5,-1,1,-.4,0,.3);g.fill();g.restore()}
function spawn(){hearts.push({x:Math.random()*W,y:-30,s:8+Math.random()*26,v:.8+Math.random()*2.2,c:pink[Math.random()*pink.length|0],sw:Math.random()*6,ph:Math.random()*6,r:(Math.random()-.5)*.6})}
let mouse={x:-999,y:-999};const warm=+new URLSearchParams(location.search).get('warm')|0;
addEventListener('pointermove',e=>mouse={x:e.clientX,y:e.clientY});
addEventListener('pointerdown',e=>{for(let i=0;i<24;i++){const a=Math.random()*6.283,v=2+Math.random()*5;parts.push({x:e.clientX,y:e.clientY,vx:Math.cos(a)*v,vy:Math.sin(a)*v,s:6+Math.random()*10,c:pink[i%6],l:1})}});
const nm=document.getElementById('nm'),big=document.getElementById('big');function show(){big.textContent=(nm.value.trim()||'Type a name')+(nm.value.trim()?' \u2764':'')}
nm.oninput=show;document.getElementById('go').onclick=()=>{show();for(let i=0;i<60;i++)spawn()};
let t=0;function step(){g.clearRect(0,0,W,H);t++;if(t%3==0)spawn();
 for(let i=hearts.length-1;i>=0;i--){const h=hearts[i];h.y+=h.v;h.x+=Math.sin(t*.03+h.ph)*h.sw*.15;const dx=h.x-mouse.x,dy=h.y-mouse.y,d=Math.hypot(dx,dy);if(d<120){h.x+=dx/d*3;h.y+=dy/d*1.5}
  hp(h.x,h.y,h.s,h.c,.85,h.r+Math.sin(t*.04+h.ph)*.3);if(h.y>H+40)hearts.splice(i,1)}
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.12;p.l-=.02;hp(p.x,p.y,p.s,p.c,Math.max(0,p.l),0);if(p.l<=0)parts.splice(i,1)}
 g.shadowBlur=0}
for(let i=0;i<warm;i++)step();function loop(){step();requestAnimationFrame(loop)}loop();
