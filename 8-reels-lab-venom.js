(function(){
var st=document.getElementById('stage'),c=document.getElementById('cv'),g=c.getContext('2d'),b=document.getElementById('vb');
var d=1,W=0,H=0;
function size(){d=Math.min(devicePixelRatio||1,2);W=c.width=Math.round(st.clientWidth*d);H=c.height=Math.round(st.clientHeight*d)}
size();addEventListener('resize',size);
function rect(){var r=b.getBoundingClientRect(),s=st.getBoundingClientRect();
 return {x:(r.left-s.left)*d,y:(r.top-s.top)*d,w:r.width*d,h:r.height*d,cx:(r.left-s.left+r.width/2)*d,cy:(r.top-s.top+r.height/2)*d}}
var mouse={x:0,y:0,in:false},reach=0;
function move(e){var s=st.getBoundingClientRect();var t=e.touches?e.touches[0]:e;
 mouse.x=(t.clientX-s.left)*d;mouse.y=(t.clientY-s.top)*d;mouse.in=true}
st.addEventListener('pointermove',move);
st.addEventListener('pointerdown',move);
st.addEventListener('pointerleave',function(){mouse.in=false});
st.addEventListener('touchend',function(){mouse.in=false});
st.addEventListener('touchmove',move,{passive:true});

// droplets that hang off the edge of the button and reach toward the pointer
var N=5,dr=[];
for(var i=0;i<N;i++)dr.push({x:0,y:0,vx:0,vy:0,px:0,py:0,
 f:(i/(N-1)-0.5)*0.78,          // spread along the edge
 len:10+Math.random()*20,       // how far it hangs out
 r:3.6+Math.random()*2.8,
 ph:Math.random()*6.28,
 k:0.16+Math.random()*0.10,
 first:true});
var loose=[],lastSpawn=0;

function edgePoint(R,ang){ // point on the pill's outline in direction ang
 var a=Math.abs(Math.cos(ang)),bb=Math.abs(Math.sin(ang));
 var rx=R.w/2,ry=R.h/2;
 // superellipse-ish: use the ellipse of the pill body then clamp
 var k=1/Math.sqrt((a/rx)*(a/rx)+(bb/ry)*(bb/ry));
 return {x:R.cx+Math.cos(ang)*k,y:R.cy+Math.sin(ang)*k};
}
function frame(now){
 var R=rect();
 g.clearRect(0,0,W,H);
 var tx=mouse.in?mouse.x:R.cx,ty=mouse.in?mouse.y:R.cy;
 var dist=Math.hypot(tx-R.cx,ty-R.cy);
 var want=window.__F||(mouse.in?Math.max(0,Math.min(1,(dist-R.w*0.5)/(R.w*0.30))):0);
 reach+=(want-reach)*0.12;
 var ang=Math.atan2(ty-R.cy,tx-R.cx);
 // hang each droplet off the outline, near its own spread angle
 for(var i=0;i<N;i++){
  var q=dr[i];
  var a2=ang+q.f*0.9;
  var e=edgePoint(R,a2);
  var wob=Math.sin(now/300+q.ph)*0.35+Math.sin(now/170+q.ph*2)*0.15;
  var len=q.len*d*(0.25+1.05*reach)*(1+wob*0.5);
  var gx=e.x+Math.cos(a2)*len, gy=e.y+Math.sin(a2)*len;
  if(q.first){q.x=gx;q.y=gy;q.first=false}
  q.vx+=(gx-q.x)*q.k; q.vy+=(gy-q.y)*q.k+0.35*d;
  q.vx*=0.74; q.vy*=0.74; q.x+=q.vx; q.y+=q.vy;
  q.ex=e.x; q.ey=e.y;
 }
 // strands + droplets (goo)
 g.fillStyle='#08080a'; g.strokeStyle='#08080a'; g.lineCap='round'; g.lineJoin='round';
 for(var i=0;i<N;i++){
  var q=dr[i];
  var mx=(q.ex+q.x)/2+Math.sin(now/240+q.ph)*8*d, my=(q.ey+q.y)/2+Math.cos(now/210+q.ph)*8*d;
  var w1=Math.max(2*d,q.r*d*1.5), w2=Math.max(1.6*d,q.r*d*0.85);
  var steps=10;
  for(var s2=0;s2<steps;s2++){
   var u0=s2/steps,u1=(s2+1)/steps;
   var x0=bez(q.ex,mx,q.x,u0),y0=bez(q.ey,my,q.y,u0),x1=bez(q.ex,mx,q.x,u1),y1=bez(q.ey,my,q.y,u1);
   g.lineWidth=w1+(w2-w1)*u0;
   g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();
  }
  g.beginPath();g.arc(q.x,q.y,q.r*d*(0.7+0.3*reach),0,7);g.fill();
 }
 // loose drops that break off
 if(reach>0.25&&now-lastSpawn>260){lastSpawn=now;
  var q=dr[Math.floor(Math.random()*N)];
  loose.push({x:q.x,y:q.y,vx:(Math.random()-0.5)*1.6*d,vy:(Math.random()-0.5)*1.6*d-0.2*d,r:(1.6+Math.random()*2.6)*d,a:0.9});
 }
 for(var i=loose.length-1;i>=0;i--){var p=loose[i];p.x+=p.vx;p.y+=p.vy;p.vy+=0.05*d;p.vx*=0.99;p.vy*=0.99;p.a-=0.012;
  if(p.a<=0){loose.splice(i,1);continue}
  g.globalAlpha=Math.max(0,p.a);g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill();g.globalAlpha=1}
 requestAnimationFrame(frame);
}
function bez(a,b,c2,t){var u=1-t;return u*u*a+2*u*t*b+t*t*c2}
requestAnimationFrame(frame);
var hm=location.hash.match(/test=(-?[0-9]+),(-?[0-9]+)/);console.log("HASH",location.hash,hm);
if(hm){setTimeout(function(){var R=rect();mouse.x=R.cx+(+hm[1])*d;mouse.y=R.cy+(+hm[2])*d;mouse.in=true;window.__F=1;var t=performance.now();for(var k2=0;k2<70;k2++){frame(t+k2*16)}},120)}
})();
