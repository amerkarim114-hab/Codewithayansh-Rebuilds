(function(){
var c=document.getElementById('cv'),g=c.getContext('2d'),W,H,d,cap=document.getElementById('cap'),tool=document.getElementById('tool')||{textContent:''};
function size(){d=fitCanvas(c,0.5);W=c.width;H=c.height}size();
var S=0,t0=performance.now(),mode='demo',auto=true,autoT=0,my=null,drawing=false,crack=[],split=0;
var steps=[['1) ارسم القلب (أداة المنحنى)','منحنى'],['2) اشرخ القلب بخط متكسّر','قلم'],['3) كمّل الشرخ لحد الأسفل','قلم'],['4) لوّن بالأحمر','سطل'],['5) انسخ القلب والصقه ولوّنه غامق','نسخ / لصق'],['6) اكتب كلمة على القلب','نص']];
// fixed crack path in heart units (cx=0, size 1 => width ~2)
var CR=[[0.02,-0.78],[-0.12,-0.45],[0.1,-0.25],[-0.1,-0.02],[0.12,0.2],[-0.05,0.45],[0.02,0.85]];
function heartPath(x,y,s){g.beginPath();g.moveTo(x,y+s*0.92);g.bezierCurveTo(x-s*1.72,y+s*0.02,x-s*1.12,y-s*1.22,x-s*0.02,y-s*0.52);g.bezierCurveTo(x+s*0.08,y-s*1.22,x+s*1.72,y+s*0.02,x,y+s*0.92);g.closePath()}
function crackBand(x,y,s,o){var p=crackPts(x,y,s,1),n=p.length,t0=p[0][1],t1=p[n-1][1]||1;return p.map(function(q){var f=(q[1]-t0)/(t1-t0);return [q[0]+o*(0.3+0.7*f),q[1]]})}
function crackPts(x,y,s,k){var n=Math.max(2,Math.ceil(CR.length*k));var out=[];for(var i=0;i<n;i++){var a=CR[i],b=CR[Math.min(i+1,CR.length-1)];var f=i===n-1?(CR.length*k-(n-1)):1;f=Math.min(1,Math.max(0,f));var X=a[0],Y=a[1];if(i===n-1&&k<1){var nx=CR[Math.min(i+1,CR.length-1)];X=a[0]+(nx[0]-a[0])*f;Y=a[1]+(nx[1]-a[1])*f}out.push([x+X*s,y+Y*s*0.9+0*s])}return out}
function drawCrack(x,y,s,k,col,lw){var p=crackPts(x,y,s,k);g.strokeStyle=col;g.lineWidth=lw;g.lineJoin='miter';g.beginPath();p.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.stroke()}
function ease(t){return t<0?0:t>1?1:t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2}
function frame(now){var t=(now-t0)/1000;
 if(mode==='demo'&&auto&&now-autoT>4800){autoT=now;if(S<5){S++;t0=now}else{S=0;t0=now}}
 g.clearRect(0,0,W,H);g.fillStyle='#f1f1ee';g.fillRect(0,0,W,H);
 if(mode==='demo'){
  var cx=W/2, cy=H*0.48, s=H*0.54, k=ease(t/1.8);
  cap.textContent=steps[S][0]; tool.textContent='أداة: '+steps[S][1];
  var dark = S>=4;
  var off = S>=2 ? (S===2? ease(t/1.6) : 1) : 0;
  var shiftX = S>=4 ? -W*0.235*ease(S===4? t/1.2 : 1) : 0;
  var bx = cx+shiftX;
  function halves(x,col,sep){
    [-1,1].forEach(function(sd){
      g.save(); g.beginPath();
      var p=crackBand(x,cy,s,sd*sep*3.4);
      g.moveTo(p[0][0],p[0][1]); p.forEach(function(q){g.lineTo(q[0],q[1])});
      g.lineTo(sd*W*2, p[p.length-1][1]); g.lineTo(sd*W*2, p[0][1]);
      g.closePath(); g.clip();
      g.translate(sd*sep*2.0, -sd*sep*1.1);
      heartPath(x,cy,s); g.fillStyle=col; g.fill();
      g.restore();
    });
  }
  if(S===0){
    g.save(); g.beginPath(); g.rect(0,0,W*k,H); g.clip();
    g.strokeStyle='#8b1a1a'; g.lineWidth=3.2*d; g.lineJoin='round'; heartPath(bx,cy,s); g.stroke();
    g.restore();
  } else if(S<3){
    g.strokeStyle='#8b1a1a'; g.lineWidth=3.2*d; g.lineJoin='round'; heartPath(bx,cy,s); g.stroke();
    var kk = S===1 ? ease(t/1.3)*0.55 : 0.55+ease(t/1.3)*0.45;
    g.strokeStyle='#8b1a1a'; g.lineWidth=2.6*d; g.lineJoin='miter';
    var p=crackPts(bx,cy,s,kk); g.beginPath(); p.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}); g.stroke();
  } else {
    var fk = S===3 ? ease(t/0.7) : 1;
    halves(bx,'#d6281f',off);
    if(S>=4){
      var x2=cx+W*0.235*ease(S===4? t/1.2 : 1);
      halves(x2,'#0f1630',off);
    }
    if(fk<1){ g.fillStyle='#f4f4f2'; g.fillRect(0,0,W,H*(1-fk)); }
    if(S>=5){
      var n1=Math.ceil(5*ease(t/1.0));
      g.fillStyle='#3a0a0a'; g.font='700 '+(Math.max(11,s*0.13))+'px "Segoe UI",system-ui,sans-serif'; g.textAlign='center';
      g.fillText('heart'.substring(0,n1), bx, cy+s*0.78);
      g.fillStyle='#dfe6ff'; g.fillText('broken'.substring(0,Math.max(0,Math.ceil(6*ease(t/1.0))-1)), cx+W*0.235, cy+s*0.78);
    }
  }
 } else { // interactive
  cap.textContent=mode==='draw'?'ارسم الشرخ بالسحب من فوق لتحت':(mode==='split'?'اتكسر':'—');tool.textContent='أداة: '+(mode==='draw'?'قلم':'—');
  var cx=W/2,cy=H*0.48,s=H*0.5;
  if(mode==='draw'){g.fillStyle='#d6281f';heartPath(cx,cy,s);g.fill();if(crack.length>1){g.strokeStyle='#f1f1ee';g.lineWidth=s*0.07;g.lineJoin='round';g.lineCap='round';g.beginPath();crack.forEach(function(q,i){i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.stroke()}}
  if(mode==='split'){split=Math.min(1,split+0.025);var e=ease(split);
   var cr=crack;var top=cr[0],bot=cr[cr.length-1];
   var poly=function(side){g.beginPath();var far=side<0?-W:2*W;g.moveTo(far,-H);g.lineTo(cr[0][0],-H);g.lineTo(cr[0][0],cr[0][1]);cr.forEach(function(q){g.lineTo(q[0],q[1])});g.lineTo(bot[0],2*H);g.lineTo(far,2*H);g.closePath()};
   [-1,1].forEach(function(sd){g.save();g.translate(sd*e*W*0.06,e*H*0.03*sd*-1+e*H*0.04);g.rotate(sd*e*0.1);poly(sd);g.clip();heartPath(cx,cy,s);g.fillStyle=sd<0?'#d6281f':'#b01a14';g.fill();g.restore()});
   if(split>=1){g.fillStyle='#333';g.font='bold '+(18*d)+'px Tajawal,sans-serif';g.textAlign='center';g.fillText('broken',cx,H*0.93)}}
 }
 requestAnimationFrame(frame)}
function pos(e){var r=c.getBoundingClientRect(),t=e.touches?e.touches[0]:e;return [(t.clientX-r.left)/r.width*W,(t.clientY-r.top)/r.height*H]}
c.addEventListener('pointerdown',function(e){if(mode!=='draw')return;drawing=true;crack=[pos(e)];c.setPointerCapture(e.pointerId)});
c.addEventListener('pointermove',function(e){if(!drawing)return;var p=pos(e),l=crack[crack.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])>6*d)crack.push(p)});
function end(){if(!drawing)return;drawing=false;if(crack.length>3&&Math.abs(crack[crack.length-1][1]-crack[0][1])>H*0.15){if(crack[0][1]>crack[crack.length-1][1])crack.reverse();mode='split';split=0}else{crack=[]}}
c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
var hm=location.hash.match(/s(\d)/);if(hm){S=+hm[1];t0=performance.now()-5000}
var nx=document.getElementById('nx'),au=document.getElementById('au');if(au)au.className='on';
function toDemo(){mode='demo';t0=performance.now()}
nx.onclick=function(){toDemo();S=(S+1)%steps.length;t0=performance.now()};
au.onclick=function(){toDemo();auto=!auto;au.className=auto?'on':'';autoT=performance.now()};autoT=performance.now();
document.getElementById('rp').onclick=function(){toDemo();S=0;t0=performance.now()};
document.getElementById('mine').onclick=function(){mode='draw';crack=[];auto=false;au.className='';c.scrollIntoView({behavior:'smooth',block:'center'})};
document.getElementById('again').onclick=function(){mode='draw';crack=[];split=0};
addEventListener('resize',size);requestAnimationFrame(frame);
})();
