(function(){
var c=document.getElementById('cv'),g=c.getContext('2d');
var BG='#000000',PANEL='#02080e',GRID='#08141b',BORDER='#171d23',AXIS='#243133',PK='#ff88bc',CY='#20dbff',YL='#ffd045',WH='#ffffff';
var SW=720,SH=1280,d=1;
function size(){var w=c.clientWidth;d=Math.min(devicePixelRatio||1,2);c.width=Math.round(w*d);c.height=Math.round(w*SH/SW*d);c.style.height=(w*SH/SW)+'px'}
size();addEventListener('resize',size);
var PX=48,PY=426,PW=623,PH=567,OX=360,OY=712,HIP=784,FEET=903;
function sq(a){return Math.sqrt(Math.max(0,a))}
// halves defined by function y(x) in px relative to (OX,OY); sx range
var F=[
{t:'y = c',col:CY,n:'',f:function(x){return -40},r:255},
{t:'y = sen(x)',col:PK,f:function(x){return -60*Math.sin(x/48)},r:250},
{t:'y = cos(x)',col:CY,f:function(x){return -45*Math.cos(x/42)+10},r:250},
{t:'y = aˣ',col:PK,f:function(x){return 20-34*Math.exp(x/110)},r:250},
{t:'y = −x',col:CY,f:function(x){return 0.48*x-22},r:262},
{t:'y = x²',col:PK,f:function(x){return 70-x*x/240},r:250},
{t:'y = |x|',col:CY,f:function(x){return 40-0.6*Math.abs(x)},r:250},
{t:'y = logₐ(x)',col:PK,f:function(x){return 25-48*Math.log(1+(x+250)/45)*0.9},r:250},
{t:'y = √x',col:CY,apart:true,L:function(x){return -92-0},f:function(x){var u=x<0?x+170:x;return -(9.5*sq(u))*1+(x<0?-0:0)-60},rl:[-170,0],rr:[0,170]},
{t:'y = √−x',col:PK,apart:true,f:function(x){var u=x<0?-x:170-x;return -(9.5*sq(x<0?-x:-x+0))+0*u-60},rl:[-170,0],rr:[0,170],mirror:true},
{t:'y = tan(x)',col:CY,f:function(x){return -Math.max(-140,Math.min(140,60*Math.tan(x/90)))},r:150},
{t:'y = cot(x)',col:PK,apart:true,f:function(x){return Math.max(-150,Math.min(150,60/Math.tan(x/90 + (x<0?0.0:0))))},rl:[-175,-25],rr:[25,175]},
{t:'y = x³',col:CY,f:function(x){return -x*x*x/150000},r:230,tilt:true},
{t:'x² + y² = R²',col:YL,circle:true}
];
var MONT=[1,2,4,6,7,9,11,12]; // quick montage: sen,cos,-x,|x|,log,cot,x3
var TOTAL=18,SEG=1.0,MSEG=0.5;
function seg(T){ if(!(T>=0))T=0; if(T<14){return {i:Math.floor(T/SEG),p:(T%SEG)/SEG}} var m=(T-14)/MSEG;var k=Math.min(MONT.length-1,Math.floor(m));return {i:MONT[k],p:m-k,q:true} }
function ease(t){t=Math.max(0,Math.min(1,t));return 1-Math.pow(1-t,3)}
var t0=performance.now(),chips=document.getElementById('chips'),cur=-1;
F.forEach(function(f,i){var b=document.createElement('button');b.textContent=f.t.replace('y = ','');b.onclick=function(){t0=performance.now()-i*SEG*1000};chips.appendChild(b)});
var hm=location.hash.match(/t(\d+)/);if(hm)t0-=(+hm[1])*1000+400;
var song=document.getElementById('song'),sg=document.getElementById('sg'),lastLoop=-1;
sg.onclick=function(){if(song.paused){song.currentTime=((performance.now()-t0)/1000)%TOTAL;song.play();sg.textContent='وقّف الأغنية';sg.className='snd on'}else{song.pause();sg.textContent='شغّل الأغنية';sg.className='snd'}};
function pts(f,a,b,n){var o=[];for(var i=0;i<=n;i++){var x=a+(b-a)*i/n;o.push([x,f(x)])}return o}
function curveParts(f){
 if(f.circle){var L=[],R=[];for(var i=0;i<=60;i++){var th=Math.PI/2+Math.PI*i/60;L.push([Math.cos(th)*80,-110+(-Math.sin(th))*80+0])}
  for(var i=0;i<=60;i++){var th=-Math.PI/2+Math.PI*i/60;R.push([Math.cos(th)*80,-110+(-Math.sin(th))*80])}return {L:L.map(function(p){return [p[0],p[1]]}),R:R}}
 if(f.rl){ if(f.mirror){return {L:pts(function(x){return -60-9.5*sq(-x)},-170,0,40).map(function(p){return [p[0],p[1]]}),R:pts(function(x){return -60-9.5*sq(x)},0,170,40)}}
  if(f.t==='y = cot(x)'){var L=[],R=[];for(var i=0;i<=50;i++){var u=i/50;L.push([-175+150*u,-140+ 220*Math.pow(u,0.8)*0+(220*u)-40*0]);}
   return {L:pts(function(x){var u=(x+175)/150;return -150+ (260*Math.pow(u,2.2))*0.0 + 40*u*0 + (u<0.5? 300*u*u : 150-300*(1-u)*(1-u)+0)-0},-175,-25,50).map(function(p){return [p[0],p[1]-0]}),R:pts(function(x){var u=(x-25)/150;return -150+(u<0.5?300*u*u:150-300*(1-u)*(1-u))+0 },25,175,50)}}
  return {L:pts(function(x){return -60-9.5*sq(x+170)},-170,0,40),R:pts(function(x){return -60-9.5*sq(x)},0,170,40)} }
 return {L:pts(f.f,-f.r,0,80),R:pts(f.f,0,f.r,80)}}
var CACHE=F.map(curveParts);
function arc(x0,w,fy){var o=[];for(var i=0;i<=40;i++){var u=i/40;o.push([x0+w*u,fy(u)])}return o}
var S=Math.sin,C=Math.cos,PI2=Math.PI/2;
CACHE[8]={L:arc(-150,120,function(u){return 30-95*Math.sqrt(u)}),R:arc(30,120,function(u){return -10-80*Math.sqrt(u)})};
CACHE[9]={L:arc(-150,120,function(u){return -75+80*Math.sqrt(u)}),R:arc(30,120,function(u){return 5-85*Math.sqrt(u)*(1-0.0)+0})};
CACHE[10]={L:arc(-165,135,function(u){return 100-210*S(u*PI2)}),R:arc(30,135,function(u){return 100-210*(1-C(u*PI2))})};
CACHE[11]={L:arc(-165,135,function(u){return -110+230*S(u*PI2)}),R:arc(30,135,function(u){return -110+230*(1-C(u*PI2))})};
function figure(hx,headY,col,girl,sway,gap,pose,legs){
 var r=26.5,sw=Math.sin(performance.now()/260+(girl?1:0))*sway;
 g.strokeStyle=WH;g.lineWidth=4.2;g.lineCap='round';g.lineJoin='round';
 var legSp=Math.max(14,Math.min(50,24+gap*0.18));
 // torso
 var hxx=hx+(pose?pose.hd:0);
 if(legs){g.beginPath();g.moveTo(hx,headY+r);g.lineTo(legs.hipX,legs.hipY);g.stroke();
  g.beginPath();[legs.f1,legs.f2].forEach(function(f){g.moveTo(legs.hipX,legs.hipY);g.lineTo(legs.hipX+f[0],legs.hipY+f[1])});g.stroke();
  g.lineWidth=3;[legs.f1,legs.f2].forEach(function(f){var fx=legs.hipX+f[0],fy=legs.hipY+f[1];g.strokeStyle=WH;g.beginPath();g.moveTo(fx-11,fy);g.lineTo(fx+11,fy);g.stroke();g.strokeStyle=col;g.beginPath();g.moveTo(fx-10,fy+5);g.lineTo(fx+10,fy+5);g.stroke()});
  g.lineWidth=4.2;g.strokeStyle=WH}
 else{g.beginPath();g.moveTo(hx,headY+r);g.lineTo(hxx,HIP);g.stroke()}
 if(!legs&&pose){var legs=[pose.L,pose.R];g.lineWidth=4.6;g.beginPath();legs.forEach(function(l){g.moveTo(hxx,HIP);g.lineTo(hxx+l[0][0],HIP+l[0][1]);g.lineTo(hxx+l[1][0],HIP+l[1][1])});g.stroke();g.lineWidth=3;legs.forEach(function(l){var fx=hxx+l[1][0],fy=HIP+l[1][1];g.strokeStyle=WH;g.beginPath();g.moveTo(fx-11,fy);g.lineTo(fx+11,fy);g.stroke();g.strokeStyle=col;g.beginPath();g.moveTo(fx-10,fy+5);g.lineTo(fx+10,fy+5);g.stroke()});}
 else if(!legs){
 // legs
 var fxL=hx-legSp-6+sw,fxR=hx+legSp+6-sw,kx=legSp*0.78,ky=HIP+56;g.beginPath();g.moveTo(hx,HIP);g.lineTo(hx-kx,ky);g.lineTo(fxL,FEET);g.moveTo(hx,HIP);g.lineTo(hx+kx,ky);g.lineTo(fxR,FEET);g.stroke();
 // shoes
 g.lineWidth=3;[[-legSp-6+sw],[legSp+6-sw]].forEach(function(a){g.strokeStyle=WH;g.beginPath();g.moveTo(hx+a[0]-11,FEET+1);g.lineTo(hx+a[0]+11,FEET+1);g.stroke();g.strokeStyle=col;g.beginPath();g.moveTo(hx+a[0]-10,FEET+6);g.lineTo(hx+a[0]+10,FEET+6);g.stroke()});
 }
 // head
 g.lineWidth=4.2;g.strokeStyle=WH;g.fillStyle=PANEL;g.beginPath();g.arc(hx,headY,r,0,7);g.fill();g.stroke();
 g.fillStyle=WH;g.beginPath();g.arc(hx-13.5,headY-5,4.6,0,7);g.arc(hx+13.5,headY-5,4.6,0,7);g.fill();
 g.lineWidth=3.2;g.beginPath();g.arc(hx,headY+2,16.5,0.13*Math.PI,0.87*Math.PI);g.stroke();
 if(girl){g.fillStyle=PK;g.beginPath();g.moveTo(hx,headY-r-8);g.lineTo(hx-16,headY-r-18);g.lineTo(hx-16,headY-r-1);g.closePath();g.moveTo(hx,headY-r-8);g.lineTo(hx+16,headY-r-18);g.lineTo(hx+16,headY-r-1);g.closePath();g.fill()}
 else{g.strokeStyle=WH;g.lineWidth=3.4;g.beginPath();g.moveTo(hx-29,headY-r-8);g.lineTo(hx+29,headY-r-12);g.stroke();g.strokeRect(hx-17,headY-r-48,34,44);g.fillStyle=CY;g.fillRect(hx-16,headY-r-14,32,11)}}
function eqText(txt,col,alpha,y){g.globalAlpha=alpha;g.fillStyle=col;g.textAlign='center';g.font='bold 54px "Segoe UI",Arial,sans-serif';g.fillText(txt,SW/2,y);g.globalAlpha=1}
 
var HD={4:[318,597,418,667]};
var POSE={
 4:[{hd:-66,L:[[-50,60],[-84,115]],R:[[-10,55],[60,115]]},{hd:-41,L:[[-25,50],[-80,112]],R:[[35,45],[80,112]]}],
 10:[{hd:-20,L:[[-15,50],[-35,110]],R:[[40,45],[45,110]]},{hd:-20,L:[[-15,50],[-35,110]],R:[[40,45],[45,110]]}],
 11:[{hd:25,L:[[-45,38],[-60,110]],R:[[5,55],[5,110]]},{hd:25,L:[[-45,38],[-60,110]],R:[[5,55],[5,110]]}],
 12:[{hd:0,L:[[-99,10],[-99,12]],R:[[10,50],[26,110]]},null]
};
function poly(pts,n){var o=[];for(var k=0;k<pts.length-1;k++){for(var i=0;i<n;i++){var u=i/n;o.push([pts[k][0]+(pts[k+1][0]-pts[k][0])*u,pts[k][1]+(pts[k+1][1]-pts[k][1])*u])}}o.push(pts[pts.length-1]);return o}
function sqa(sx){var o=[];for(var i=0;i<=30;i++){var u=i/30;o.push([sx*135*u,46-87*Math.sqrt(u)])}return o}
var ARM={8:sqa(1),9:sqa(-1),
 10:poly([[-78,157],[-56,111],[5,58],[58,20],[83,-34]],8),
 11:poly([[-79,-92],[-77,-57],[-57,5],[20,73],[76,127],[81,211]],8)};
function drawState(s,al){var f=F[s.i],P=CACHE[s.i];g.globalAlpha=al;
 // gap animation
 var dur=s.q?0.5:0.3;var jp=f.apart?ease(s.p*1.2)*0.35:ease(s.p/dur);
 var gap0=f.apart?125:105;var CONV=[3,5,6,7,12,13];var gap=gap0*(1-((CONV.indexOf(s.i)<0)?0:jp));var cg=0;
 var joined=CONV.indexOf(s.i)>=0&&s.p>0.1;
 function draw(arr,sgn,col){g.strokeStyle=col;g.lineWidth=6;g.lineCap='round';g.lineJoin='round';g.beginPath();var st=false;arr.forEach(function(p){var X=OX+p[0]+sgn*cg,Y=OY+p[1];if(Y<PY-20||Y>PY+PH+20){st=false;return}st?g.lineTo(X,Y):g.moveTo(X,Y);st=true});g.stroke()}
 if(!ARM[s.i]){draw(P.L,-1,CY);draw(P.R,1,PK)}
 // figures: head sits at curve point near their x
 var lx=OX-32-gap*(f.apart?1.0:0.95)*0.0-(f.apart?gap*0.55:gap*0.7)-0,rx=OX+40+(f.apart?gap*0.55:gap*0.7);
 if(f.circle){lx=OX-30-gap*0.2;rx=OX+30+gap*0.2}
 function yAt(arr,sgn,x){var best=1e9,by=0;arr.forEach(function(p){var X=OX+p[0]+sgn*cg;var dd=Math.abs(X-x);if(dd<best){best=dd;by=OY+p[1]}});return by}
 var ly=f.circle?OY-70:yAt(P.L,-1,lx),ry=f.circle?OY-70:yAt(P.R,1,rx);
 var lh=Math.max(PY+60,Math.min(HIP-70,ly-57)),rh=Math.max(PY+60,Math.min(HIP-70,ry-57));if(HD[s.i]){lx=HD[s.i][0];rx=HD[s.i][2];lh=HD[s.i][1];rh=HD[s.i][3]}if(f.apart){lx=OX-115;rx=OX+115;lh=rh=HIP-110}
 var swy=0;
 var pp=POSE[s.i]||[null,null];var LG=(s.i===4)?[{hipX:247,hipY:745,f1:[-78,113],f2:[75,139]},{hipX:380,hipY:800,f1:[-93,106],f2:[73,122]}]:null;
 figure(lx,lh,CY,false,swy,gap,pp[0],LG?LG[0]:null);figure(rx,rh,PK,true,swy,gap,pp[1],LG?LG[1]:null);
 if(ARM[s.i]){[[lx,lh,CY],[rx,rh,PK]].forEach(function(q){g.strokeStyle=q[2];g.lineWidth=7;g.lineCap='round';g.lineJoin='round';g.beginPath();ARM[s.i].forEach(function(p,k){var X=q[0]+p[0],Y=q[1]+p[1];k?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke()})}
 if(joined||s.i===13&&s.p>.5){g.strokeStyle=YL;g.lineWidth=3;var hx=OX,hy=Math.min(lh,rh)-84;g.beginPath();g.moveTo(hx,hy+22);g.bezierCurveTo(hx-34,hy-2,hx-14,hy-30,hx,hy-12);g.bezierCurveTo(hx+14,hy-30,hx+34,hy-2,hx,hy+22);g.stroke()}
 g.globalAlpha=1}
function frame(now){try{
 var T=((now-t0)/1000)%TOTAL;if(!(T>=0))T=0;var s=seg(T);var f=F[s.i]||F[0],P=CACHE[s.i]||CACHE[0];
 if(T<0.05&&!song.paused&&lastLoop!==Math.floor((now-t0)/1000/TOTAL)){lastLoop=Math.floor((now-t0)/1000/TOTAL);song.currentTime=0}
 if(cur!==s.i){cur=s.i;[].forEach.call(chips.children,function(b,k){b.className=k===s.i?'on':''})}
 g.setTransform(c.width/SW,0,0,c.width/SW,0,0);
 g.fillStyle=BG;g.fillRect(0,0,SW,SH);
 // titles
 g.textAlign='center';g.font='bold 40px "Segoe UI",Arial,sans-serif';
 var kk0=(s.i===0&&s.p<0.28)?1:Math.min(1,s.p/(s.q?0.45:0.28));var pi0=s.q?(function(){var m=(T-14)/MSEG,k=Math.floor(m);return k>0?MONT[k-1]:12})():((s.i+13)%14);var pi0f=F[pi0]||F[0];if(kk0<1)eqText(pi0f.t,pi0f.col,1-kk0,356);var nx=F[(s.i+1)%14]||F[0];var tc=(!s.q&&s.p>0.75)?nx.col:f.col;eqText(f.t,tc,kk0,356);
 // panel
 g.fillStyle=PANEL;g.strokeStyle=BORDER;g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(PX,PY,PW,PH,22):g.rect(PX,PY,PW,PH);g.fill();g.stroke();
 g.save();g.beginPath();g.roundRect?g.roundRect(PX,PY,PW,PH,22):g.rect(PX,PY,PW,PH);g.clip();
 g.strokeStyle=GRID;g.lineWidth=1.5;for(var x=PX+(OX-PX)%40;x<PX+PW;x+=40){g.beginPath();g.moveTo(x,PY);g.lineTo(x,PY+PH);g.stroke()}for(var y=PY+(OY-PY)%40;y<PY+PH;y+=40){g.beginPath();g.moveTo(PX,y);g.lineTo(PX+PW,y);g.stroke()}
 g.strokeStyle=AXIS;g.lineWidth=1.5;g.beginPath();g.moveTo(OX,PY);g.lineTo(OX,PY+PH);g.moveTo(PX,OY);g.lineTo(PX+PW,OY);g.stroke();
 var prev=null,kk=Math.min(1,s.p/(s.q?0.45:0.28));
 if(kk<1){var pi=s.q?(function(){var m=(T-14)/MSEG,k=Math.floor(m);return k>0?MONT[k-1]:12})():((s.i+13)%14);prev={i:pi,p:1,q:s.q}}
 var ls=!!(prev&&s.i===0&&prev.i===13);
 if(prev&&!ls)drawState(prev,1-kk);
 drawState(s,ls?1:(prev?kk:1));
 g.restore();
 }catch(e){window.__fErr=(window.__fErr||0)+1;}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
})();
