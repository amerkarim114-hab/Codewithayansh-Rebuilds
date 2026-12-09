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

(function(){ const G=6.6743e-11, VIS=window.SOLVER.VIS;
window.GRAV_EQS=[
 {name:'Newton gravitation: F = G·m1·m2 / r²',law:'F = G*m1*m2/r^2',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{F:{label:'Force',unit:'N'},m1:{label:'Mass 1',unit:'kg'},m2:{label:'Mass 2',unit:'kg'},r:{label:'Distance between centres',unit:'m'}},
  forms:{F:'G*m1*m2/r^2',m1:'F*r^2/(G*m2)',m2:'F*r^2/(G*m1)',r:'sqrt(G*m1*m2/F)'},
  ex:{unknown:'F',vals:{m1:5.972e24,m2:7.342e22,r:3.844e8}},vis:VIS.pair},
 {name:'Field strength: g = G·M / r²',law:'g = G*M/r^2',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{g:{label:'Gravitational acceleration',unit:'m/s²'},M:{label:'Mass of the body',unit:'kg'},r:{label:'Distance from the centre',unit:'m'}},
  forms:{g:'G*M/r^2',M:'g*r^2/G',r:'sqrt(G*M/g)'},ex:{unknown:'g',vals:{M:5.972e24,r:6.371e6}},vis:VIS.drop},
 {name:'Weight: W = m·g',law:'W = m*g',vars:{W:{label:'Weight',unit:'N'},m:{label:'Mass',unit:'kg'},g:{label:'Gravitational acceleration',unit:'m/s²'}},
  forms:{W:'m*g',m:'W/g',g:'W/m'},ex:{unknown:'W',vals:{m:60,g:3.71}},vis:(c,W,H,t,V,st)=>{V.__bars=[['On this body',V.W,'#fbbf24','N'],['Same mass, Earth (g=9.82)',V.m*9.82,'#38bdf8','N']];VIS.bars(c,W,H,t,V,st);}},
 {name:'Circular orbit speed: v = √(G·M / r)',law:'v = sqrt(G*M/r)',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{v:{label:'Orbital speed',unit:'m/s'},M:{label:'Mass of the central body',unit:'kg'},r:{label:'Orbit radius (from the centre)',unit:'m'}},
  forms:{v:'sqrt(G*M/r)',M:'v^2*r/G',r:'G*M/v^2'},ex:{unknown:'v',vals:{M:5.972e24,r:6.771e6}},note:'r is measured from the centre of the Earth: r = R + height.',prep:V=>{V.T=2*Math.PI*V.r/V.v;},vis:VIS.orbit},
 {name:'Escape speed: v = √(2·G·M / r)',law:'v = sqrt(2*G*M/r)',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{v:{label:'Escape speed',unit:'m/s'},M:{label:'Mass of the body',unit:'kg'},r:{label:'Distance from the centre',unit:'m'}},
  forms:{v:'sqrt(2*G*M/r)',M:'v^2*r/(2*G)',r:'2*G*M/v^2'},ex:{unknown:'v',vals:{M:5.972e24,r:6.371e6}},vis:VIS.escape},
 {name:'Orbital period (Kepler III): T = 2π·√(a³ / (G·M))',law:'T = 2*pi*sqrt(a^3/(G*M))',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{T:{label:'Period',unit:'s'},a:{label:'Semi-major axis',unit:'m'},M:{label:'Mass of the central body',unit:'kg'}},
  forms:{T:'2*pi*sqrt(a^3/(G*M))',a:'(G*M*T^2/(4*pi^2))^(1/3)',M:'4*pi^2*a^3/(G*T^2)'},ex:{unknown:'T',vals:{a:6.771e6,M:5.972e24}},prep:V=>{V.r=V.a;V.v=2*Math.PI*V.a/V.T;},vis:VIS.orbit}
];})();


// ===== script block 3 =====

(function(){
const G=6.6743e-11, GM=3.986004418e14, R=6371e3;
const $=id=>document.getElementById(id);
const sci=(x,u)=>{ if(x===0) return '0 '+u; const e=Math.floor(Math.log10(Math.abs(x))); const m=x/Math.pow(10,e); return (e>=-2&&e<=4)? (+x.toPrecision(4))+' '+u : m.toFixed(3)+' × 10^'+e+' '+u; };
const F=(m1,m2,r)=>G*m1*m2/(r*r);
/* ---- tab 1 ---- */
const s1={m1:5.972e24,m2:7.342e22,r:3.844e8};
const lg=Math.log10;
function sync1(){ $('s1m1').value=lg(s1.m1); $('s1m2').value=lg(s1.m2); $('s1r').value=lg(s1.r); draw1(); }
function draw1(){
  $('o1m1').textContent=sci(s1.m1,'kg'); $('o1m2').textContent=sci(s1.m2,'kg'); $('o1r').textContent=sci(s1.r,'m');
  const f=F(s1.m1,s1.m2,s1.r);
  $('o1F').textContent=sci(f,'N'); $('o1a1').textContent=sci(f/s1.m1,'m/s²');
  $('o1F2').textContent=sci(F(s1.m1,s1.m2,2*s1.r),'N (÷4)'); $('o1F3').textContent=sci(F(2*s1.m1,s1.m2,s1.r),'N (×2)');
  const c=$('c1'),x=c.getContext('2d'),W=c.width,H=c.height; x.clearRect(0,0,W,H);
  x.strokeStyle='rgba(255,255,255,.15)'; x.lineWidth=1; x.beginPath(); x.moveTo(40,10); x.lineTo(40,H-30); x.lineTo(W-10,H-30); x.stroke();
  const rmin=s1.r*0.3, rmax=s1.r*4, fmax=F(s1.m1,s1.m2,rmin);
  const px=r=>40+(r-rmin)/(rmax-rmin)*(W-60), py=v=>(H-30)-v/fmax*(H-50);
  x.strokeStyle='#38bdf8'; x.lineWidth=2.5; x.beginPath();
  for(let i=0;i<=200;i++){ const r=rmin+(rmax-rmin)*i/200; const X=px(r),Y=py(F(s1.m1,s1.m2,r)); i?x.lineTo(X,Y):x.moveTo(X,Y);} x.stroke();
  x.fillStyle='#fbbf24'; x.beginPath(); x.arc(px(s1.r),py(f),7,0,7); x.fill();
  x.fillStyle='#96a0bd'; x.font='12px sans-serif'; x.fillText('distance r →',W-90,H-10); x.save(); x.translate(14,H/2); x.rotate(-Math.PI/2); x.fillText('force F →',-25,0); x.restore();
}
$('s1m1').oninput=e=>{s1.m1=Math.pow(10,+e.target.value);draw1()};
$('s1m2').oninput=e=>{s1.m2=Math.pow(10,+e.target.value);draw1()};
$('s1r').oninput=e=>{s1.r=Math.pow(10,+e.target.value);draw1()};
const PRE={em:[5.972e24,7.342e22,3.844e8],es:[5.972e24,1.989e30,1.496e11],pp:[70,70,1]};
document.querySelectorAll('#l1pre .pill').forEach(b=>b.onclick=()=>{const p=PRE[b.dataset.p];s1.m1=p[0];s1.m2=p[1];s1.r=p[2];sync1();});
/* ---- tab 2 ---- */
const o={x:0,y:0,vx:0,vy:0,trail:[],t:0,dead:false,E0:0,h:400e3,k:1};
function info(){
  const r0=R+o.h*1, vc=Math.sqrt(GM/r0), ve=Math.sqrt(2*GM/r0), v0=o.k*vc;
  const E=v0*v0/2-GM/r0, L=r0*v0, e=Math.sqrt(Math.max(0,1+2*E*L*L/(GM*GM)));
  const a=E<0?-GM/(2*E):Infinity;
  return {r0,vc,ve,v0,E,L,e,a,T:2*Math.PI*Math.sqrt(r0*r0*r0/GM),Tell:E<0?2*Math.PI*Math.sqrt(a*a*a/GM):Infinity,peri:L*L/GM/(1+e),apo:E<0?a*(1+e):Infinity};
}
function restart(){ const I=info(); o.x=I.r0; o.y=0; o.vx=0; o.vy=I.v0; o.trail=[]; o.t=0; o.dead=false; o.E0=I.E; o.I=I; drawInfo(); }
function drawInfo(){
  const I=o.I; $('o2h').textContent=(o.h/1000).toFixed(0)+' km'; $('o2k').textContent='×'+o.k.toFixed(2);
  $('o2vc').textContent=(I.vc/1000).toFixed(3)+' km/s'; $('o2ve').textContent=(I.ve/1000).toFixed(3)+' km/s';
  $('o2T').textContent=(I.T/60).toFixed(1)+' min ('+(I.T/3600).toFixed(2)+' h)';
  const k=o.k; let type = k>=Math.SQRT2-1e-9?'Escape (open path)': Math.abs(k-1)<0.005?'Circle':'Ellipse';
  if(k<1-1e-9 && I.peri<R) type='Ellipse that hits the ground';
  $('o2type').textContent=type; $('o2e').textContent=I.e.toFixed(3);
  $('o2E').textContent=(I.E/1e6).toFixed(3)+' MJ/kg';
  $('o2note').textContent= I.E<0 ? 'Bound orbit. Semi-major axis a = '+(I.a/1000).toFixed(0)+' km, period T = 2π√(a³/GM) = '+(I.Tell/60).toFixed(1)+' min. Perigee '+((I.peri-R)/1000).toFixed(0)+' km, apogee '+((I.apo-R)/1000).toFixed(0)+' km above the ground.' : 'Energy per kg is zero or positive, so the body does not come back. At exactly √2 × v_c the path is a parabola; faster is a hyperbola.';
}
function step(dt){
  const ax=(x,y)=>{const r2=x*x+y*y,r=Math.sqrt(r2);return [-GM*x/(r2*r),-GM*y/(r2*r)]};
  let a=ax(o.x,o.y);
  o.vx+=a[0]*dt/2; o.vy+=a[1]*dt/2; o.x+=o.vx*dt; o.y+=o.vy*dt; a=ax(o.x,o.y); o.vx+=a[0]*dt/2; o.vy+=a[1]*dt/2; o.t+=dt;
  if(Math.hypot(o.x,o.y)<R){o.dead=true;}
}
function energyNow(){return (o.vx*o.vx+o.vy*o.vy)/2-GM/Math.hypot(o.x,o.y)}
function draw2(){
  const c=$('c2'),x=c.getContext('2d'),W=c.width,H=c.height; x.clearRect(0,0,W,H);
  const I=o.I, rmax=I.E<0?I.apo:I.r0*6; const sc=Math.min(W,H)*0.46/Math.max(rmax,I.r0*1.15);
  const cx=W/2,cy=H/2; x.fillStyle='#1d4ed8'; x.beginPath(); x.arc(cx,cy,R*sc,0,7); x.fill();
  x.fillStyle='#22c55e'; x.beginPath(); x.arc(cx-R*sc*.2,cy-R*sc*.15,R*sc*.45,0,7); x.fill();
  x.strokeStyle='rgba(255,255,255,.12)'; x.beginPath(); x.arc(cx,cy,I.r0*sc,0,7); x.stroke();
  x.strokeStyle='#fbbf24'; x.lineWidth=1.8; x.beginPath(); o.trail.forEach((p,i)=>{const X=cx+p[0]*sc,Y=cy-p[1]*sc;i?x.lineTo(X,Y):x.moveTo(X,Y)}); x.stroke();
  x.fillStyle=o.dead?'#ef4444':'#fff'; x.beginPath(); x.arc(cx+o.x*sc,cy-o.y*sc,5,0,7); x.fill();
  if(o.dead){x.fillStyle='#ef4444';x.font='bold 15px sans-serif';x.fillText('Hit the ground',14,24);}
  x.fillStyle='#96a0bd';x.font='12px sans-serif';x.fillText('speed '+(Math.hypot(o.vx,o.vy)/1000).toFixed(2)+' km/s   distance from centre '+(Math.hypot(o.x,o.y)/1000).toFixed(0)+' km',14,H-12);
}
let raf=0;
function loop(){
  if(!$('lab').classList.contains('open')||!$('p2').classList.contains('on')){raf=0;return;}
  if(!o.dead){ const dt=o.I.T/2000; for(let i=0;i<8;i++){ if(!o.dead) step(dt);} if(o.trail.length>3000)o.trail.shift(); o.trail.push([o.x,o.y]); }
  draw2(); raf=requestAnimationFrame(loop);
}
function startLoop(){ if(!raf) raf=requestAnimationFrame(loop); }
$('s2h').oninput=e=>{o.h=+e.target.value*1000;restart()};
$('s2k').oninput=e=>{o.k=+e.target.value;restart()};
const setK=k=>{o.k=k;$('s2k').value=k;restart()};
$('b2c').onclick=()=>setK(1); $('b2e').onclick=()=>setK(1.2); $('b2x').onclick=()=>setK(Math.SQRT2); $('b2r').onclick=restart;
/* ---- tab 3 ---- */
function draw3(){
  const h=+$('s3h').value*1000, m=+$('s3m').value, g=GM/((R+h)*(R+h)), g0=GM/(R*R);
  $('o3h').textContent=(h/1000).toFixed(0)+' km'; $('o3m').textContent=m+' kg';
  $('o3g').textContent=g.toFixed(3)+' m/s²'; $('o3p').textContent=(g/g0*100).toFixed(1)+' %';
  $('o3w').textContent=(m*g).toFixed(1)+' N'; $('o3w0').textContent=(m*g0).toFixed(1)+' N';
  const c=$('c3'),x=c.getContext('2d'),W=c.width,H=c.height; x.clearRect(0,0,W,H);
  x.strokeStyle='rgba(255,255,255,.15)'; x.beginPath(); x.moveTo(40,10); x.lineTo(40,H-30); x.lineTo(W-10,H-30); x.stroke();
  const px=hh=>40+hh/40000e3*(W-60), py=gg=>(H-30)-gg/g0*(H-50);
  x.strokeStyle='#a78bfa'; x.lineWidth=2.5; x.beginPath(); for(let i=0;i<=200;i++){const hh=40000e3*i/200;const X=px(hh),Y=py(GM/((R+hh)*(R+hh)));i?x.lineTo(X,Y):x.moveTo(X,Y)} x.stroke();
  x.fillStyle='#fbbf24'; x.beginPath(); x.arc(px(h),py(g),7,0,7); x.fill();
  x.fillStyle='#96a0bd'; x.font='12px sans-serif'; x.fillText('height h (0 to 40,000 km) →',W-190,H-10); x.fillText('g',20,22);
}
$('s3h').oninput=draw3; $('s3m').oninput=draw3;

/* ---- tab 4: solved problems, numbers computed live ---- */
function solved(){
  const f=(x,d)=>x.toExponential(d||3).replace('e+','×10^').replace('e-','×10^-');
  const mE=5.972e24,mM=7.342e22,d=3.844e8;
  const F1=G*mE*mM/(d*d), aM=F1/mM;
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: the pull between the Earth and the Moon</h3>'+
   '<p><b>Given:</b> m<sub>E</sub> = 5.972×10^24 kg, m<sub>M</sub> = 7.342×10^22 kg, r = 3.844×10^8 m, G = 6.6743×10^-11.</p>'+
   '<p><b>Find:</b> the gravitational force, and the Moon\'s acceleration toward the Earth.</p>'+
   '<div class="law">F = G·mE·mM / r²<br>= ('+f(G)+') × ('+f(mE)+') × ('+f(mM)+') / ('+f(d)+')²<br>= <b>'+f(F1)+' N</b></div>'+
   '<div class="law">a = F / mM = '+f(F1)+' / '+f(mM)+' = <b>'+aM.toFixed(5)+' m/s²</b></div>'+
   '<p>Check: a circular orbit needs a = 4π²r/T². With T = 27.32 days = 2.3606×10^6 s that gives '+(4*Math.PI*Math.PI*d/Math.pow(27.32*86400,2)).toFixed(5)+' m/s², the same value to within 1%. So the same law that makes an apple fall also holds the Moon in orbit.</p>'+
   '<div class="row"><button class="pill" id="sp1go">Open in the force-law lab</button></div>';
  const h=400e3,r=R+h,v=Math.sqrt(GM/r),T=2*Math.PI*r/v;
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: speed and period of a satellite 400 km up</h3>'+
   '<p><b>Given:</b> height h = 400 km, Earth radius R = 6371 km, GM = 3.986004×10^14 m³/s².</p>'+
   '<p><b>Find:</b> the orbital speed and the time for one orbit.</p>'+
   '<div class="law">r = R + h = 6371 + 400 = <b>6771 km</b> = '+f(r)+' m</div>'+
   '<div class="law">v = √(GM / r) = √('+f(GM)+' / '+f(r)+') = <b>'+(v/1000).toFixed(3)+' km/s</b></div>'+
   '<div class="law">T = 2πr / v = 2π × '+f(r)+' / '+v.toFixed(1)+' = '+T.toFixed(0)+' s = <b>'+(T/60).toFixed(1)+' min</b></div>'+
   '<p>The satellite circles the Earth about '+(86400/T).toFixed(1)+' times a day. This is the orbit of the International Space Station.</p>'+
   '<div class="row"><button class="pill" id="sp2go">Open in the orbit lab</button></div>';
  $('sp1go').onclick=()=>{s1.m1=mE;s1.m2=mM;s1.r=d;document.querySelector('[data-pane=p1]').click();};
  $('sp2go').onclick=()=>{o.h=400e3;o.k=1;$('s2h').value=400;$('s2k').value=1;document.querySelector('[data-pane=p2]').click();};
}
/* ---- shell ---- */
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p2'){restart();startLoop();} if(b.dataset.pane==='p3')draw3(); if(b.dataset.pane==='p4')solved(); if(b.dataset.pane==='p5'&&!window.__sv){window.__sv=SOLVER.mount(document.getElementById('svbox'),window.GRAV_EQS);} if(b.dataset.pane==='p1')sync1();
});
const open=()=>{$('lab').classList.add('open');sync1();};
$('btnLearn').onclick=open; $('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={solved,F,info:()=>info(),o,restart,step,energyNow,open,G,GM,R};
})();
