/* Generic step-by-step solver. Each equation lists variables, one rearrangement per unknown, constants. */
window.SOLVER=(function(){
  function fmt(x){ if(!isFinite(x)) return String(x); if(x===0) return '0'; const a=Math.abs(x); if(a>=1e5||a<1e-3){const e=Math.floor(Math.log10(a)); const m=x/Math.pow(10,e); return m.toPrecision(4).replace(/\.?0+$/,'')+'×10'+String(e).replace(/-/g,'⁻').replace(/[0-9]/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);} return String(+x.toPrecision(5)); }
  function pretty(s){ return s.replace(/\*/g,'·').replace(/sqrt\(/g,'√(').replace(/\^2(?![0-9])/g,'²').replace(/\^3(?![0-9])/g,'³').replace(/pi/g,'π'); }
  function evalExpr(expr,vals){ const names=Object.keys(vals); const fn=new Function(...names,'Math','pi','return ('+expr.replace(/sqrt\(/g,'Math.sqrt(').replace(/\^/g,'**').replace(/\bln\(/g,'Math.log(')+');'); return fn(...names.map(n=>vals[n]),Math,Math.PI); }
  function subst(expr,vals){ let s=expr; Object.keys(vals).sort((a,b)=>b.length-a.length).forEach(k=>{ s=s.replace(new RegExp('(?<![A-Za-z_])'+k+'(?![A-Za-z_0-9])','g'),'\u0001'+k+'\u0002'); }); Object.keys(vals).forEach(k=>{ s=s.split('\u0001'+k+'\u0002').join('('+fmt(vals[k])+')'); }); return pretty(s); }

  /* ---------- visual simulations driven by the solved numbers ---------- */
  const VIS={
   bg(c,W,H){c.fillStyle='#05070f';c.fillRect(0,0,W,H);},
   label(c,txt,x,y,col){c.fillStyle=col||'#9fb0cf';c.font='12px sans-serif';c.fillText(txt,x,y);},
   /* two bodies released from rest, moving under their real mutual force (G from V.G) */
   pair(c,W,H,t,V,st){
     VIS.bg(c,W,H); const G=V.G||6.6743e-11, m1=V.m1, m2=V.m2, r0=V.r;
     if(!st.init){ st.init=1; st.x=0; st.v=0; const M=m1+m2; st.tff=Math.PI/2*Math.sqrt(r0*r0*r0/(8*G*M)); st.dt=st.tff/(60*6); st.sim=0; st.cycle=0;}
     const cycle=7, ph=(t%cycle)/cycle; // rebuild when loop restarts
     if(Math.floor(t/cycle)!==st.cycle){ st.cycle=Math.floor(t/cycle); st.x=0; st.v=0; st.sim=0; }
     const target=Math.min(1.02,ph/0.85)*st.tff; let guard=0; while(st.sim<target&&guard++<4000){ const sep=Math.max(r0-st.x,r0*0.02); const a=G*(m1+m2)/(sep*sep); st.v+=a*st.dt; st.x+=st.v*st.dt; st.sim+=st.dt; if(r0-st.x<=r0*0.02){st.sim=target;break;} }
     const sep=Math.max(r0-st.x,r0*0.02), mt=m1+m2, x1=(m2/mt)*(r0-sep), x2=-(m1/mt)*(r0-sep);
     const pad=60, sc=(W-2*pad)/r0, cy=H/2, base=pad+ (m2/mt)*0; 
     const p1=pad+(m1<m2? r0*sc*0:0); // body1 left
     const X1=pad+ (x1*sc), X2=pad+r0*sc+(x2*sc);
     const rad=m=>6+4*Math.max(0,Math.log10(Math.max(m,1))/5);
     c.fillStyle='#38bdf8';c.beginPath();c.arc(X1,cy,rad(m1),0,7);c.fill();
     c.fillStyle='#fbbf24';c.beginPath();c.arc(X2,cy,rad(m2),0,7);c.fill();
     const F=V.F, al=Math.min(90,12+10*Math.max(0,Math.log10(Math.abs(F)+1e-30)+30)/3);
     c.strokeStyle='#ff8a8a';c.lineWidth=3;c.beginPath();c.moveTo(X1+rad(m1)+2,cy);c.lineTo(X1+rad(m1)+2+al,cy);c.moveTo(X2-rad(m2)-2,cy);c.lineTo(X2-rad(m2)-2-al,cy);c.stroke();
     VIS.label(c,'F = '+fmt(F)+' N on each body (equal and opposite)',14,22);
     VIS.label(c,'separation '+fmt(sep)+' m   elapsed '+fmt(st.sim)+' s (real time, from rest)',14,H-14);
   },
   /* ball dropped with the solved g, real elapsed time */
   drop(c,W,H,t,V,st){
     VIS.bg(c,W,H); const g=V.g, T=2.5, tt=(t%(T+1)), tc=Math.min(tt,T);
     const hmax=0.5*g*T*T, sc=(H-50)/hmax, x0=W/2-40;
     c.strokeStyle='rgba(255,255,255,.12)';c.beginPath();c.moveTo(x0-70,H-24);c.lineTo(x0+150,H-24);c.stroke();
     for(let k=0;k<=T+1e-9;k+=0.25){ if(k<=tc){const y=20+0.5*g*k*k*sc; c.fillStyle='rgba(251,191,36,.35)';c.beginPath();c.arc(x0,y,5,0,7);c.fill();}}
     const y=20+0.5*g*tc*tc*sc; c.fillStyle='#fbbf24';c.beginPath();c.arc(x0,y,9,0,7);c.fill();
     const v=g*tc; c.strokeStyle='#7fb2ff';c.lineWidth=3;c.beginPath();c.moveTo(x0+16,y);c.lineTo(x0+16,y+Math.min(80,v*sc*0.4*1));c.stroke();
     VIS.label(c,'g = '+fmt(g)+' m/s²',x0+40,40);VIS.label(c,'time '+tc.toFixed(2)+' s',x0+40,60);VIS.label(c,'fallen '+fmt(0.5*g*tc*tc)+' m',x0+40,80);VIS.label(c,'speed '+fmt(g*tc)+' m/s',x0+40,100);
     VIS.label(c,'Each faint dot is a quarter second apart: the gaps grow because the speed grows.',14,H-8);
   },
   /* circular orbit with real radius, speed and period; 1 animation loop = 1 real period */
   orbit(c,W,H,t,V,st){
     VIS.bg(c,W,H); const r=V.r, T=V.T, v=V.v, loop=9, ph=(t%loop)/loop, ang=2*Math.PI*ph;
     const cx=W/2,cy=H/2,R=Math.min(W,H)*0.38;
     c.strokeStyle='rgba(255,255,255,.18)';c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();
     c.fillStyle='#ffd08a';c.beginPath();c.arc(cx,cy,12,0,7);c.fill();
     const x=cx+R*Math.cos(ang), y=cy-R*Math.sin(ang);
     c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();c.arc(cx,cy,R,0,-ang,true);c.stroke();
     c.fillStyle='#fff';c.beginPath();c.arc(x,y,6,0,7);c.fill();
     c.strokeStyle='#7fb2ff';c.beginPath();c.moveTo(x,y);c.lineTo(x+40*Math.sin(ang),y+40*Math.cos(ang));c.stroke();
     if(V.__au){VIS.label(c,'semi-major axis a = '+fmt(r)+' AU',14,22);VIS.label(c,'period T = '+fmt(T)+' years   (one loop = one period)',14,40);VIS.label(c,'elapsed: '+fmt(T*ph)+' years = '+fmt(T*ph*365.25)+' days',14,H-14);}else{VIS.label(c,'radius r = '+fmt(r)+' m',14,22);VIS.label(c,'speed v = '+fmt(v)+' m/s (arrow)',14,40);VIS.label(c,'period T = '+fmt(T)+' s   (one loop = one period)',14,58);
     VIS.label(c,'elapsed in orbit time: '+fmt(T*ph)+' s',14,H-14);}
   },
   /* three launches at 0.8, 1.0, 1.2 times the escape speed, integrated with the real numbers */
   escape(c,W,H,t,V,st){
     VIS.bg(c,W,H); const GM=V.G*V.M, r0=V.r, ve=V.v;
     if(!st.paths){ st.paths=[0.8,1.0,1.2].map(k=>{ let x=r0,y=0,vx=0,vy=k*ve,pts=[]; const T0=2*Math.PI*r0/Math.sqrt(GM/r0), dt=T0/2500; for(let i=0;i<9000;i++){ const rr=Math.hypot(x,y); if(rr<r0*0.98&&i>5)break; const ax=-GM*x/(rr*rr*rr),ay=-GM*y/(rr*rr*rr); vx+=ax*dt/2;vy+=ay*dt/2;x+=vx*dt;y+=vy*dt;const rr2=Math.hypot(x,y);const bx=-GM*x/(rr2*rr2*rr2),by=-GM*y/(rr2*rr2*rr2);vx+=bx*dt/2;vy+=by*dt/2; pts.push([x,y]); } return {k,pts}; }); }
     const sc=Math.min(W,H)*0.12/r0, cx=W*0.3, cy=H*0.62; 
     c.fillStyle='#1d4ed8';c.beginPath();c.arc(cx,cy,r0*sc,0,7);c.fill();
     const cols=['#ef4444','#fbbf24','#34d399']; const prog=((t%8)/8);
     st.paths.forEach((p,i)=>{ const n=Math.floor(p.pts.length*prog); c.strokeStyle=cols[i];c.lineWidth=2;c.beginPath(); for(let j=0;j<n;j++){const q=p.pts[j];const X=cx+q[0]*sc,Y=cy-q[1]*sc; if(X<0||X>W||Y<0||Y>H)break; j?c.lineTo(X,Y):c.moveTo(X,Y);} c.stroke(); if(n>0){const q=p.pts[n-1]; c.fillStyle=cols[i];c.beginPath();c.arc(cx+q[0]*sc,cy-q[1]*sc,4,0,7);c.fill();} });
     VIS.label(c,'escape speed = '+fmt(ve)+' m/s',W-250,22);
     VIS.label(c,'0.8 × v_esc: falls back',W-250,42,cols[0]);VIS.label(c,'1.0 × v_esc: just escapes (parabola)',W-250,60,cols[1]);VIS.label(c,'1.2 × v_esc: leaves with speed to spare',W-250,78,cols[2]);
   },
   /* bars comparing two quantities (weights etc.) */
   bars(c,W,H,t,V,st){
     VIS.bg(c,W,H); const items=V.__bars||[]; const n=Math.max(items.length,1); const mx=Math.max(...items.map(i=>i[1]),1e-30); const grow=Math.min(1,(t%6)/1.2);
     const slot=(W-40)/n, bw=Math.min(110,slot*0.55), top=34, lab=62, ch=H-top-lab;
     c.font='12px sans-serif';
     items.forEach((it,i)=>{ const x=20+i*slot+(slot-bw)/2, h=ch*(it[1]/mx)*grow; c.fillStyle=it[2]||'#7fb2ff'; c.fillRect(x,top+ch-h,bw,h);
       c.fillStyle='#e8eefc'; c.textAlign='center'; c.fillText(fmt(it[1])+' '+(it[3]||''),x+bw/2,Math.max(16,top+ch-h-8));
       const words=String(it[0]).split(' '), maxc=Math.max(10,Math.floor(slot/6.6)); let lines=[],cur=''; words.forEach(w=>{ if((cur+' '+w).trim().length>maxc&&cur){lines.push(cur);cur=w;} else cur=(cur+' '+w).trim(); }); if(cur)lines.push(cur);
       c.fillStyle='#9fb0cf'; lines.slice(0,3).forEach((l,k)=>c.fillText(l,x+bw/2,top+ch+18+k*15)); c.textAlign='left'; });
     c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(14,top+ch);c.lineTo(W-14,top+ch);c.stroke();
   }
  };
  function solve(eq,unk,input){
    const vals=Object.assign({},eq.consts||{});
    for(const k of Object.keys(eq.vars)){ if(k===unk) continue; const raw=input[k]; if(raw===undefined||raw===''||isNaN(+raw)) throw new Error('Enter a number for '+eq.vars[k].label+' ('+k+').'); vals[k]=+raw; }
    const need=eq.vars[unk]; const expr=eq.forms[unk];
    const res=evalExpr(expr,vals);
    if(!isFinite(res)||isNaN(res)) throw new Error('No real answer for these values (check zeros and negative numbers under a square root).');
    return {vals,expr,res,unit:need.unit};
  }
  let token=0;
  function mount(el,eqs,opts){
    opts=opts||{};
    el.classList.add('sv');
    el.innerHTML='<label>Choose the law</label><select class="sv-eq"></select><label>Choose the unknown (what you want to find)</label><select class="sv-un"></select><div class="svg sv-in"></div><div><button class="svb sv-go">Solve step by step</button><button class="svb sv-ex">Fill an example</button></div><div class="sv-out"></div>';
    const $=s=>el.querySelector(s), selE=$('.sv-eq'), selU=$('.sv-un'), inDiv=$('.sv-in'), out=$('.sv-out');
    eqs.forEach((q,i)=>{const o=document.createElement('option');o.value=i;o.textContent=q.name;selE.appendChild(o);});
    function build(){ const q=eqs[selE.value]; selU.innerHTML=''; Object.keys(q.vars).forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=q.vars[k].label+' ('+k+')';selU.appendChild(o);}); inputs(); out.innerHTML=''; }
    function inputs(){ const q=eqs[selE.value], u=selU.value; inDiv.innerHTML=''; Object.keys(q.vars).forEach(k=>{ if(k===u)return; const d=document.createElement('div'); d.innerHTML='<label>'+q.vars[k].label+' ('+k+'), '+q.vars[k].unit+'</label><input data-k="'+k+'" inputmode="decimal" placeholder="e.g. 5.972e24">'; inDiv.appendChild(d); }); }
    selE.onchange=build; selU.onchange=()=>{inputs();out.innerHTML='';};
    function read(){ const o={}; inDiv.querySelectorAll('input').forEach(i=>o[i.dataset.k]=i.value.trim()); return o; }
    $('.sv-go').onclick=()=>{
      const q=eqs[selE.value], u=selU.value;
      try{
        const r=solve(q,u,read());
        const known=Object.keys(r.vals).filter(k=>!(q.consts&&k in q.consts)).map(k=>k+' = '+fmt(r.vals[k])+' '+(q.vars[k]?q.vars[k].unit:'')).join(', ');
        const cs=q.consts?Object.keys(q.consts).map(k=>k+' = '+fmt(q.consts[k])+' '+(q.constUnits&&q.constUnits[k]||'')).join(', '):'';
        out.innerHTML='<div class="svs"><div class="st">Law</div><div class="ex">'+pretty(q.law)+'</div><div class="st">Given</div><div class="ex">'+known+(cs?'<br>Constants: '+cs:'')+'</div><div class="st">Find</div><div class="ex">'+q.vars[u].label+' ('+u+')</div><div class="st">Rearrange for '+u+'</div><div class="ex">'+u+' = '+pretty(r.expr)+'</div><div class="st">Substitute</div><div class="ex">'+u+' = '+subst(r.expr,r.vals)+'</div><div class="st">Result</div><div class="res">'+u+' = '+fmt(r.res)+' '+r.unit+'</div>'+(q.note?'<div class="st">Note</div><div class="ex" style="font-size:12.5px;font-family:inherit">'+q.note+'</div>':'')+'</div>';
      if(q.vis){ const cv=document.createElement('canvas'); cv.width=620; cv.height=300; cv.style.cssText='width:100%;height:auto;border-radius:14px;border:1px solid rgba(255,255,255,.14);margin-top:10px;display:block'; out.appendChild(cv); setTimeout(()=>{try{cv.scrollIntoView({block:'end'})}catch(e){}},50); const V=Object.assign({},r.vals); V[u]=r.res; if(q.prep) q.prep(V); const tok=++token, c2=cv.getContext('2d'), st={}, t0=performance.now(); (function fr(){ if(tok!==token||!cv.isConnected) return; q.vis(c2,cv.width,cv.height,(performance.now()-t0)/1000,V,st); requestAnimationFrame(fr); })(); }
      }catch(e){ out.innerHTML='<div class="err">'+e.message+'</div>'; }
    };
    $('.sv-ex').onclick=()=>{ const q=eqs[selE.value]; const ex=q.ex||{}; if(ex.unknown){selU.value=ex.unknown;inputs();} inDiv.querySelectorAll('input').forEach(i=>{ if(ex.vals&&ex.vals[i.dataset.k]!==undefined) i.value=ex.vals[i.dataset.k];}); $('.sv-go').click(); };
    build();
    return {solve:(i,u,inp)=>solve(eqs[i],u,inp),select:(i,u)=>{selE.value=i;build();if(u){selU.value=u;inputs();}},read,fmt};
  }
  return {mount,solve,fmt,evalExpr,VIS};
})();


// ===== script block 2 =====

(function(){ const VIS=window.SOLVER.VIS, fmt=window.SOLVER.fmt;
const gcd=(a,b)=>b?gcd(b,a%b):a;
function curve(p,q,R,r,n){const pts=[];const N=Math.max(240,n||Math.round(180*p));for(let i=0;i<=N;i++){const t=2*Math.PI*p*i/N,th=q*t/p;pts.push([(R+r*Math.cos(th))*Math.cos(t),(R+r*Math.cos(th))*Math.sin(t),r*Math.sin(th)]);}return pts;}
/* count real crossings of the top-view polyline (segments that cross at an interior point) */
function crossings(pts){let c=0;const n=pts.length-1;const seg=[];for(let i=0;i<n;i++)seg.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1]]);
 for(let i=0;i<n;i++){const a=seg[i];for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;const b=seg[j];
  const d1=(b[2]-b[0])*(a[1]-b[1])-(b[3]-b[1])*(a[0]-b[0]),d2=(b[2]-b[0])*(a[3]-b[1])-(b[3]-b[1])*(a[2]-b[0]),d3=(a[2]-a[0])*(b[1]-a[1])-(a[3]-a[1])*(b[0]-a[0]),d4=(a[2]-a[0])*(b[3]-a[1])-(a[3]-a[1])*(b[2]-a[0]);
  if(d1*d2<0&&d3*d4<0)c++;}}return c;}
function view(cv,W,H,t,V,st){
  const p=Math.max(1,Math.round(V.p||3)),q=Math.max(1,Math.round(V.q||2)),R=1,r=0.45,key=p+','+q;
  if(st.key!==key){st.key=key;st.pts=curve(p,q,R,r);st.off=document.createElement('canvas');st.off.width=W;st.off.height=H;const o=st.off.getContext('2d');o.fillStyle='#05070f';o.fillRect(0,0,W,H);
   const S=Math.min(W,H)*0.36/(R+r),cx=W/2,cy=H/2,P=st.pts,idx=[];for(let i=0;i<P.length-1;i++)idx.push(i);idx.sort((a,b)=>P[a][2]+P[a+1][2]-P[b][2]-P[b+1][2]);
   o.lineCap='round';for(const i of idx){const z=(P[i][2]+P[i+1][2])/2/r,h=(i/P.length*360)%360;o.strokeStyle='#05070f';o.lineWidth=9;o.beginPath();o.moveTo(cx+P[i][0]*S,cy-P[i][1]*S);o.lineTo(cx+P[i+1][0]*S,cy-P[i+1][1]*S);o.stroke();o.strokeStyle='hsl('+h+',80%,'+(52+z*14)+'%)';o.lineWidth=5;o.stroke();}
   st.S=S;st.cx=cx;st.cy=cy;st.cr=crossings(P);}
  cv.drawImage(st.off,0,0);const P=st.pts,k=Math.floor((t*60)%(P.length-1)),a=P[k];cv.fillStyle='#fff';cv.beginPath();cv.arc(st.cx+a[0]*st.S,st.cy-a[1]*st.S,6,0,7);cv.fill();
  VIS.label(cv,'T('+p+','+q+') seen from above: '+gcd(p,q)+' loop'+(gcd(p,q)>1?'s':'')+', '+st.cr+' crossings drawn',14,H-10);
}
window.KNOT_VIEW=view;window.KNOT_CROSS=(p,q)=>crossings(curve(p,q,1,0.45));
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.KNOT_EQS=[
 {name:'Genus: g = (p − 1)(q − 1) / 2',law:'g = (p-1)*(q-1)/2',vars:{g:{label:'Genus (also the unknotting number)',unit:''},p:{label:'p (around the axis)',unit:''},q:{label:'q (around the ring)',unit:''}},forms:{g:'(p-1)*(q-1)/2',p:'2*g/(q-1)+1',q:'2*g/(p-1)+1'},ex:{unknown:'g',vals:{p:5,q:3}},note:'Valid when p and q have no common factor (a single knot). The trefoil has g = 1.',vis:view},
 {name:'Crossing number: c = p (q − 1)  (p > q ≥ 2)',law:'c = p*(q-1)',vars:{c:{label:'Fewest crossings of the knot',unit:''},p:{label:'p (the larger number)',unit:''},q:{label:'q (the smaller number, at least 2)',unit:''}},forms:{c:'p*(q-1)',p:'c/(q-1)',q:'c/p+1'},ex:{unknown:'c',vals:{p:5,q:3}},note:'Valid for coprime p > q. No drawing of the knot can have fewer crossings. The trefoil needs 3.',vis:view},
 {name:'Torus surface area: A = 4π² R r',law:'A = 4*pi^2*R*r',vars:{A:{label:'Surface area of the doughnut',unit:'square units'},R:{label:'Distance from axis to the ring centre',unit:'units'},r:{label:'Radius of the ring (tube)',unit:'units'}},forms:{A:'4*pi^2*R*r',R:'A/(4*pi^2*r)',r:'A/(4*pi^2*R)'},ex:{unknown:'A',vals:{R:2,r:0.6}},note:'The knot lies on this surface, so it can never be longer than a curve that fits on it.',vis:bars(V=>[['Surface area',V.A,'#5eead4','sq. units']])},
 {name:'Torus volume: V = 2π² R r²',law:'V = 2*pi^2*R*r^2',vars:{V:{label:'Volume of the doughnut',unit:'cubic units'},R:{label:'Distance from axis to the ring centre',unit:'units'},r:{label:'Radius of the ring (tube)',unit:'units'}},forms:{V:'2*pi^2*R*r^2',R:'V/(2*pi^2*r^2)',r:'sqrt(V/(2*pi^2*R))'},ex:{unknown:'V',vals:{R:2,r:0.6}},note:'Volume of the solid doughnut: the area of the circle times the length of its path.',vis:bars(V=>[['Volume',V.V,'#fbbf24','cu. units']])}
];})();


// ===== script block 3 =====

(function(){
const $=id=>document.getElementById(id);
const gcd=(a,b)=>b?gcd(b,a%b):a;
const s={p:3,q:2};
const F=x=>(+x.toPrecision(5)).toString();
let st1={},raf=0,t0=performance.now(),cr={};
function counts(p,q){const g=gcd(p,q),hi=Math.max(p,q),lo=Math.min(p,q);return {loops:g,genus:(p-1)*(q-1)/2,cross:lo>=2?hi*(lo-1):0,top:q*(p-1)};}
function upd(){
  $('o1p').textContent='p = '+s.p;$('o1q').textContent='q = '+s.q;
  const c=counts(s.p,s.q),single=c.loops===1&&s.p>1&&s.q>1;
  $('o1g').textContent=c.loops;$('o1G').textContent=single?F(c.genus):'not a single knot';$('o1c').textContent=single?c.cross:(c.loops===1?'0 (plain circle)':'-');
  const key=s.p+','+s.q;if(cr.key!==key){cr={key,v:window.KNOT_CROSS(s.p,s.q)};}
  $('o1t').textContent=cr.v;
  $('o1note').textContent='Check: the crossings drawn in this view are q(p \u2212 1) = '+s.q+' \u00d7 '+(s.p-1)+' = '+c.top+(cr.v===c.top?' (the program counted the same).':' (counted: '+cr.v+').')+(single?' The knot itself needs only '+c.cross+', because a smarter drawing has fewer.':'');
}
function loop(){if(!$('lab').classList.contains('open')||!$('p1').classList.contains('on')){raf=0;return;}const c=$('c1');window.KNOT_VIEW(c.getContext('2d'),c.width,c.height,(performance.now()-t0)/1000,{p:s.p,q:s.q},st1);raf=requestAnimationFrame(loop);}
function start(){upd();if(!raf)raf=requestAnimationFrame(loop);}
$('s1p').oninput=e=>{s.p=+e.target.value;upd()};$('s1q').oninput=e=>{s.q=+e.target.value;upd()};
function sync(){$('s1p').value=s.p;$('s1q').value=s.q;}
document.querySelectorAll('#p1 .pill').forEach(b=>b.onclick=()=>{const v=b.dataset.kk.split(',');s.p=+v[0];s.q=+v[1];sync();upd();});
function solved(){
  const a=counts(3,2),b=counts(5,3),d=counts(4,2),A=4*Math.PI*Math.PI*2*0.6,V=2*Math.PI*Math.PI*2*0.36;
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: the trefoil, T(3,2)</h3>'+
   '<p><b>Given:</b> p = 3, q = 2.</p><p><b>Find:</b> the number of loops, the genus and the crossing number.</p>'+
   '<div class="law">gcd(3, 2) = <b>'+a.loops+'</b> loop (one knot)</div>'+
   '<div class="law">g = (3 &minus; 1)(2 &minus; 1) / 2 = <b>'+F(a.genus)+'</b></div>'+
   '<div class="law">c = p (q &minus; 1) = 3 &times; 1 = <b>'+a.cross+'</b> crossings</div>'+
   '<p>The simplest real knot has 3 crossings and genus 1. The program draws '+counts(3,2).top+' crossings in the top view and finds '+window.KNOT_CROSS(3,2)+'.</p><div class="row"><button class="pill" id="sp1go">Show it</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: T(5,3), and a case that is not a knot</h3>'+
   '<p><b>Given:</b> p = 5, q = 3. Also p = 4, q = 2. A doughnut with R = 2 and r = 0.6 for the area.</p><p><b>Find:</b> genus and crossings of T(5,3), the loops of T(4,2), and the doughnut area.</p>'+
   '<div class="law">g = (5 &minus; 1)(3 &minus; 1) / 2 = <b>'+F(b.genus)+'</b>; c = 5 &times; 2 = <b>'+b.cross+'</b></div>'+
   '<div class="law">gcd(4, 2) = <b>'+d.loops+'</b>: two separate loops, not one knot</div>'+
   '<div class="law">A = 4&pi;&sup2; R r = 4&pi;&sup2; &times; 2 &times; 0.6 = <b>'+F(A)+'</b> square units; V = 2&pi;&sup2; R r&sup2; = <b>'+F(V)+'</b> cubic units</div>'+
   '<p>The program draws '+counts(5,3).top+' crossings for T(5,3) in the top view and counts '+window.KNOT_CROSS(5,3)+'.</p><div class="row"><button class="pill" id="sp2go">Show T(5,3)</button></div>';
  $('sp1go').onclick=()=>{Object.assign(s,{p:3,q:2});sync();document.querySelector('[data-pane=p1]').click();};
  $('sp2go').onclick=()=>{Object.assign(s,{p:5,q:3});sync();document.querySelector('[data-pane=p1]').click();};
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')start();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.KNOT_EQS);}
});
const open=()=>{$('lab').classList.add('open');start();};
$('btnLearn').onclick=open;$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={solved,counts,open,s,sync};
})();
