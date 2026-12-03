(function(){
var c=document.getElementById('cv'),g=c.getContext('2d'),W,H,d;
function size(){d=fitCanvas(c,0.6);W=c.width;H=c.height}size();addEventListener('resize',size);
var CY='#37d6ff',PK='#ff6fae',YL='#ffd54a';
var F=[
{n:'y = sin(x)',a:-6.2,b:6.2,m:0,f:function(x){return Math.sin(x*1.0)},why:'الجيب موجة بتكمّل نفسها: النص الشمال بيدخل في اليمين بنفس الميل عند الصفر.'},
{n:'y = aˣ',a:-4,b:4,m:0,f:function(x){return Math.pow(1.7,x)},why:'الأسّية بتعدّي من النقطة (0,1) دايمًا، فالنصين بيتقابلوا في نقطة مشتركة.'},
{n:'y = |x|',a:-4,b:4,m:0,f:function(x){return Math.abs(x)},why:'القيمة المطلقة حرف V: نصين متماثلين بيتقابلوا عند الراس.'},
{n:'y = √x',a:0,b:6,m:3,f:function(x){return Math.sqrt(x)},why:'الجذر التربيعي بيبدأ من الصفر، قسمناه نصين من نص المدى وبيلتحموا في النص.'},
{n:'y = cot(x)',a:0.35,b:Math.PI-0.35,m:Math.PI/2,f:function(x){return 1/Math.tan(x)},why:'ظل التمام بيعدّي بالصفر عند π/2 وبيتبدّل ميله، النصين بيتقابلوا هناك.'},
{n:'x² + y² = R²',circle:true,why:'الدايرة قوس شمال وقوس يمين، لما يتقابلوا يقفلوا الدايرة.'},
{n:'y = logₐ(x)',a:0.15,b:8,m:1,f:function(x){return Math.log(x)/Math.log(2)},why:'اللوغاريتم بيعدّي من (1,0)، والنصين بيتلحموا عند x = 1.'}];
var cur=0,t0=performance.now(),auto=false,autoT=0;
var tabs=document.getElementById('tabs');F.forEach(function(f,i){var b=document.createElement('button');b.textContent=f.n;b.onclick=function(){sel(i)};tabs.appendChild(b)});
function sel(i){cur=i;t0=performance.now();[].forEach.call(tabs.children,function(b,k){b.className=k===i?'on':''});document.getElementById('eq').textContent='POV: الدوال بتحب · '+F[i].n;document.getElementById('why').textContent=F[i].why}
sel(location.hash.match(/c(\d)/)?+location.hash.match(/c(\d)/)[1]:0);if(location.hash)t0-=6000;document.getElementById('rp').onclick=function(){t0=performance.now()};
var au=document.getElementById('au');au.onclick=function(){auto=!auto;au.className=auto?'on':'';autoT=performance.now()};
var song=document.getElementById('song'),sg=document.getElementById('sg');sg.onclick=function(){if(song.paused){song.play();sg.textContent='🔇 وقّف الأغنية'}else{song.pause();sg.textContent='🔊 شغّل الأغنية'}};
function ease(t){return t<0?0:t>1?1:1-Math.pow(1-t,3)}
// returns {L:[pts],R:[pts]} in world, plus split anchor points
function build(f){var L=[],R=[];
 if(f.circle){for(var i=0;i<=80;i++){var th=Math.PI/2+Math.PI*i/80;L.push([Math.cos(th),Math.sin(th)])}for(var i=0;i<=80;i++){var th=-Math.PI/2+Math.PI*i/80;R.push([Math.cos(th),Math.sin(th)])}return {L:L,R:R}}
 var n=200;for(var i=0;i<=n;i++){var x=f.a+(f.m-f.a)*i/n;L.push([x,f.f(x)])}for(var i=0;i<=n;i++){var x=f.m+(f.b-f.m)*i/n;R.push([x,f.f(x)])}return {L:L,R:R}}
var cache=F.map(build);
function frame(now){var f=F[cur],S=cache[cur];
 if(auto&&now-autoT>6500){autoT=now;sel((cur+1)%F.length)}
 var t=(now-t0)/1000;var join=ease((t-0.8)/3.2);var gap=1-join;
 g.clearRect(0,0,W,H);g.fillStyle='#04070f';g.fillRect(0,0,W,H);
 // bounds
 var all=S.L.concat(S.R),minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;all.forEach(function(p){if(p[0]<minx)minx=p[0];if(p[0]>maxx)maxx=p[0];if(p[1]<miny)miny=p[1];if(p[1]>maxy)maxy=p[1]});
 var px=W*0.16,top=H*0.30,bot=H*0.12;var pw=W-2*px,ph=H-top-bot;
 var shift=gap*pw*0.16;var sc=Math.min(pw*0.62/(maxx-minx),ph*0.85/(maxy-miny));
 if(f.circle){sc=Math.min(pw,ph)*0.42}
 var cxw=(minx+maxx)/2,cyw=(miny+maxy)/2;var ox=W/2,oy=top+ph/2;
 function P(p,s){return [ox+(p[0]-cxw)*sc+s*shift,oy-(p[1]-cyw)*sc]}
 // panel
 g.strokeStyle='#0f2038';g.lineWidth=d;g.strokeRect(W*0.04,H*0.28,W*0.92,H*0.64);
 g.fillStyle='#fff';g.font='bold '+(Math.max(14,W/d/36)*d)+'px Tajawal,sans-serif';g.textAlign='center';g.fillText('POV: الدوال بتحب',W/2,H*0.09);g.fillStyle=YL;g.fillText(f.n,W/2,H*0.09+Math.max(20,W/d/28)*d);
 function stroke(arr,s,col){g.strokeStyle=col;g.lineWidth=4*d;g.lineCap='round';g.lineJoin='round';g.beginPath();var pen=false;for(var i=0;i<arr.length;i++){var q=P(arr[i],s);var y=q[1];if(y<H*0.28||y>H*0.92){pen=false;continue}pen?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);pen=true}g.stroke()}
 stroke(S.L,-1,CY);stroke(S.R,1,PK);
 // figures at the inner ends
 function fig(p,col,girl,wob){var q=P(p,girl?1:-1);var fx=q[0]+(girl?10:-10)*d*(f.circle?0:0);var feet=H*0.9,hy=Math.max(H*0.36,Math.min(q[1],H*0.7)-18*d);var hr=11*d;
  var bx=q[0];g.strokeStyle='#fff';g.lineWidth=2.4*d;g.beginPath();g.moveTo(bx,hy+hr);g.lineTo(bx,hy+hr+(feet-hy-hr)*0.5);g.stroke();
  var hipY=hy+hr+(feet-hy-hr)*0.5;g.beginPath();g.moveTo(bx,hipY);g.lineTo(bx-14*d,feet);g.moveTo(bx,hipY);g.lineTo(bx+14*d,feet);g.stroke();
  g.strokeStyle=col;g.lineWidth=3*d;g.beginPath();g.moveTo(bx-18*d,feet);g.lineTo(bx-10*d,feet);g.moveTo(bx+10*d,feet);g.lineTo(bx+18*d,feet);g.stroke();
  g.strokeStyle='#fff';g.lineWidth=2.4*d;var sw=Math.sin(now/260+(girl?1:0))*5*d*join;g.beginPath();g.moveTo(bx,hy+hr+8*d);g.lineTo(bx+(girl?-1:1)*(16*d+sw),hy+hr+22*d);g.moveTo(bx,hy+hr+8*d);g.lineTo(bx-(girl?-1:1)*14*d,hy+hr+24*d);g.stroke();
  g.fillStyle='#04070f';g.beginPath();g.arc(bx,hy,hr,0,7);g.fill();g.stroke();
  g.fillStyle='#fff';g.beginPath();g.arc(bx-4*d,hy-2*d,1.3*d,0,7);g.arc(bx+4*d,hy-2*d,1.3*d,0,7);g.fill();g.beginPath();g.arc(bx,hy+1*d,5*d,0.15*Math.PI,0.85*Math.PI);g.stroke();
  if(girl){g.fillStyle=PK;g.beginPath();g.moveTo(bx,hy-hr);g.lineTo(bx-9*d,hy-hr-7*d);g.lineTo(bx-9*d,hy-hr+1*d);g.closePath();g.moveTo(bx,hy-hr);g.lineTo(bx+9*d,hy-hr-7*d);g.lineTo(bx+9*d,hy-hr+1*d);g.closePath();g.fill()}
  else{g.fillStyle=CY;g.fillRect(bx-9*d,hy-hr-14*d,18*d,13*d);g.fillRect(bx-13*d,hy-hr-2*d,26*d,3*d)}}
 var li=S.L[S.L.length-1],ri=S.R[0];if(f.circle){li=[-1,0];ri=[1,0]}
 fig(li,CY,false);fig(ri,PK,true);
 // heart
 if(join>0.97){var hb=1+0.12*Math.sin(now/220);var hx=W/2,hy2=H*0.27;g.save();g.translate(hx,hy2);g.scale(hb*d*1.2,hb*d*1.2);g.strokeStyle=YL;g.lineWidth=2.2;g.beginPath();g.moveTo(0,6);g.bezierCurveTo(-14,-4,-8,-16,0,-8);g.bezierCurveTo(8,-16,14,-4,0,6);g.stroke();g.restore()}
 // song progress
 if(!song.paused){g.fillStyle='rgba(255,213,74,.5)';g.fillRect(0,H-3*d,W*(song.currentTime/(song.duration||18)),3*d)}
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
})();
