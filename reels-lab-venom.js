(function(){
var st=document.getElementById('stage'),c=document.getElementById('cv'),g=c.getContext('2d'),b=document.getElementById('vb');
var d,W,H;function size(){d=Math.min(devicePixelRatio||1,2);W=c.width=st.clientWidth*d;H=c.height=st.clientHeight*d}size();addEventListener('resize',size);
var N=14,pts=[],mouse={x:-999,y:-999,in:false},reach=0,tip={x:0,y:0},tv={x:0,y:0},n=0;
for(var i=0;i<N;i++)pts.push({x:0,y:0,px:0,py:0});
function rect(){var r=b.getBoundingClientRect(),s=st.getBoundingClientRect();return {x:(r.left-s.left)*d,y:(r.top-s.top)*d,w:r.width*d,h:r.height*d}}
function nearest(R,p){var cx=R.x+R.w/2,cy=R.y+R.h/2;var dx=p.x-cx,dy=p.y-cy;var k=Math.max(Math.abs(dx)/(R.w/2),Math.abs(dy)/(R.h/2),1e-6);return {x:cx+dx/k*0.97,y:cy+dy/k*0.97,dist:Math.hypot(dx,dy)-Math.hypot(dx/k,dy/k)}}
function move(e){var s=st.getBoundingClientRect();var t=e.touches?e.touches[0]:e;mouse.x=(t.clientX-s.left)*d;mouse.y=(t.clientY-s.top)*d;mouse.in=true}
st.addEventListener('pointermove',move);st.addEventListener('pointerdown',move);st.addEventListener('pointerleave',function(){mouse.in=false});
st.addEventListener('touchmove',move,{passive:true});st.addEventListener('touchend',function(){mouse.in=false});
document.getElementById('th').onclick=function(){st.classList.toggle('dark')};
b.onclick=function(){n++;document.getElementById('cn').textContent=n;b.animate([{transform:'translate(-50%,-50%) scale(.9)'},{transform:'translate(-50%,-50%) scale(1.06)'},{transform:'translate(-50%,-50%) scale(1)'}],{duration:350})};
var init=false,range=170*d;if(location.hash==='#test'){setTimeout(function(){var R=rect();mouse.x=R.x+R.w+110*d;mouse.y=R.y-50*d;mouse.in=true},100)}
function frame(){var R=rect();g.clearRect(0,0,W,H);var base=nearest(R,mouse);
 var want=mouse.in&&base.dist<range?1:0;reach+=(want-reach)*(want?0.25:0.1);
 var target=mouse.in?mouse:{x:R.x+R.w/2,y:R.y+R.h/2};
 if(!init){tip.x=R.x+R.w/2;tip.y=R.y+R.h/2;init=true}
 // tip spring toward a point between base and cursor scaled by reach
 var tx=base.x+(target.x-base.x)*reach,ty=base.y+(target.y-base.y)*reach;
 tv.x+=(tx-tip.x)*0.22;tv.y+=(ty-tip.y)*0.22;tv.x*=0.62;tv.y*=0.62;tip.x+=tv.x;tip.y+=tv.y;
 // chain
 var ax=base.x,ay=base.y;
 pts[0].x=ax;pts[0].y=ay;pts[N-1].x=tip.x;pts[N-1].y=tip.y;
 for(var i=1;i<N-1;i++){var p=pts[i],f=i/(N-1);var vx=(p.x-p.px)*0.82,vy=(p.y-p.py)*0.82;p.px=p.x;p.py=p.y;
  var gx=ax+(tip.x-ax)*f,gy=ay+(tip.y-ay)*f;vx+=(gx-p.x)*0.2;vy+=(gy-p.y)*0.2+0.08*d*f;p.x+=vx;p.y+=vy}
 if(reach>0.02){
  var dark=st.classList.contains('dark');var thick=reach*(62*d);
  g.strokeStyle='#0a0a0c';g.lineCap='round';g.lineJoin='round';var M=60,pq=null;
  for(var j=0;j<=M;j++){var u=j/M*(N-1),i0=Math.floor(u),i1=Math.min(N-1,i0+1),f2=u-i0;var qx=pts[i0].x+(pts[i1].x-pts[i0].x)*f2,qy=pts[i0].y+(pts[i1].y-pts[i0].y)*f2;var f=j/M;
   var r=thick*(0.5*Math.pow(1-f,1.2)+0.12)*(1+0.12*Math.sin(f*10+performance.now()/240));
   if(pq){g.lineWidth=Math.max(2*d,r);g.beginPath();g.moveTo(pq[0],pq[1]);g.lineTo(qx,qy);g.stroke()}pq=[qx,qy]}
  g.fillStyle='#0a0a0c';g.beginPath();g.arc(pq[0],pq[1],thick*0.14,0,7);g.fill();
 }
 // button lean
 var dx=(mouse.x-(R.x+R.w/2))/W*14*reach,dy=(mouse.y-(R.y+R.h/2))/H*8*reach;b.style.marginLeft=(dx)+'px';b.style.marginTop=(dy)+'px';
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
})();
