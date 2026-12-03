(function(){
var c=document.getElementById('cv'),g=c.getContext('2d'),d,W,H;
function size(){d=fitCanvas(c,0.62);W=c.width;H=c.height}
size();addEventListener('resize',size);
var X0=-1.6,x=X0,run=true,speed=1,met=0,flash=[],last=performance.now();
var f1=function(x){return x-Math.sin(x)},f2=function(x){return x-Math.cos(x)};
var CY='#7fd6c2',OR='#ff7a59';
function crossingsUpTo(x){var k=Math.floor((x-Math.PI/4)/Math.PI)+1;return Math.max(0,k)}
function view(){var zm=document.getElementById('zm').checked;var w=zm?3.2+Math.max(0,x)*0.55:6;return {w:w,cx:x-w*0.18,cy:x-0.5*(Math.sin(x)+Math.cos(x))}}
function reset(){x=X0;met=0;flash=[]}
document.getElementById('rs').onclick=reset;
var pp=document.getElementById('pp');pp.onclick=function(){run=!run;pp.textContent=run?'⏸ إيقاف':'▶ كمّل';pp.className=run?'on':''};
document.getElementById('sp').oninput=function(e){speed=+e.target.value};
function step(now){var dt=Math.min(.05,(now-last)/1000);last=now;
 if(run){var nx=x+dt*speed*1.1;var a=crossingsUpTo(x),b=crossingsUpTo(nx);
  for(var k=a;k<b;k++){var xc=Math.PI/4+k*Math.PI;flash.push({x:xc,t:0})}
  x=nx;met=crossingsUpTo(x)}
 draw();requestAnimationFrame(step)}
g.direction='ltr';
if(location.hash==='#test')x=9.5;
function draw(){var v=view();var sc=W/v.w;var hw=v.w, hh=H/sc;
 function sx(X){return (X-v.cx)*sc+W*0.0+ (W/2-0)*0 + W/2- (0)}
 // map: world cx at screen center
 function X_(X){return (X-v.cx)*sc+W/2}function Y_(Y){return H/2-(Y-v.cy)*sc}
 g.clearRect(0,0,W,H);g.fillStyle='#0d0b0a';g.fillRect(0,0,W,H);
 // grid
 var gs=v.w>20?5:v.w>8?2:1;g.lineWidth=1*d;g.font=(11*d)+'px sans-serif';
 var x0=Math.floor((v.cx-v.w/2)/gs)*gs;for(var X=x0;X<v.cx+v.w/2+gs;X+=gs){g.strokeStyle=X===0?'#555':'#1d1b19';g.beginPath();g.moveTo(X_(X),0);g.lineTo(X_(X),H);g.stroke();g.fillStyle='#555';g.fillText(+X.toFixed(2),X_(X)+3*d,H-6*d)}
 var y0=Math.floor((v.cy-hh/2)/gs)*gs;for(var Y=y0;Y<v.cy+hh/2+gs;Y+=gs){g.strokeStyle=Y===0?'#555':'#1d1b19';g.beginPath();g.moveTo(0,Y_(Y));g.lineTo(W,Y_(Y));g.stroke();g.fillStyle='#555';g.fillText(+Y.toFixed(2),4*d,Y_(Y)-3*d)}
 // curves
 function curve(f,col){g.strokeStyle=col;g.lineWidth=2.6*d;g.lineJoin='round';g.beginPath();var st=Math.max(X0-3,v.cx-v.w/2-1),n=500,step=(x-st)/n,first=true;
  for(var i=0;i<=n;i++){var X=st+i*step;var px=X_(X),py=Y_(f(X));if(first){g.moveTo(px,py);first=false}else g.lineTo(px,py)}g.stroke();
  var px=X_(x),py=Y_(f(x));g.fillStyle=col;g.beginPath();g.arc(px,py,6*d,0,7);g.fill();return [px,py]}
 var p1=curve(f1,CY),p2=curve(f2,OR);
 // meeting markers
 for(var k=0;k<crossingsUpTo(x);k++){var xc=Math.PI/4+k*Math.PI;g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.5*d;g.beginPath();g.arc(X_(xc),Y_(f1(xc)),Math.max(4*d,Math.min(9*d,.18*sc)),0,7);g.stroke()}
 for(var i=flash.length-1;i>=0;i--){var F=flash[i];F.t+=0.02;if(F.t>1){flash.splice(i,1);continue}g.strokeStyle='rgba(255,255,255,'+(1-F.t)+')';g.lineWidth=2*d;g.beginPath();g.arc(X_(F.x),Y_(f1(F.x)),(8+F.t*40)*d,0,7);g.stroke()}
 // labels
 g.font='bold '+(17*d)+'px "Cambria Math",serif';g.fillStyle=CY;g.fillText('y = x − sin x',p1[0]+12*d,p1[1]+(f1(x)<f2(x)?22*d:-12*d));
 g.fillStyle=OR;g.fillText('y = x − cos x',p2[0]+12*d,p2[1]+(f1(x)<f2(x)?-12*d:22*d));
 g.fillStyle='#fff';g.font=(18*d)+'px Tajawal,sans-serif';g.textAlign='right';g.fillText('اتقابلوا ',W-52*d,28*d);g.fillStyle=OR;g.font='bold '+(22*d)+'px sans-serif';g.fillText(met,W-16*d,28*d);g.textAlign='left';
 document.getElementById('met').textContent=met;document.getElementById('xv').textContent=x.toFixed(3);document.getElementById('dv').textContent=(f2(x)-f1(x)).toFixed(4)}
requestAnimationFrame(step);
})();
