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
/* Chladni sand simulation: the plate shades with the sign of z, sand takes random steps whose size is proportional to |z|, so it collects where z = 0. */
function chl(cv,W,H,t,V,st){
  const m=Math.round(V.m||3), n=Math.round(V.n||2), N=2600;
  const key=m+','+n;
  const z=(x,y)=>Math.cos(n*Math.PI*x)*Math.cos(m*Math.PI*y)+Math.cos(m*Math.PI*x)*Math.cos(n*Math.PI*y);
  if(st.key!==key||!st.p){ st.key=key; st.t0=t; st.p=new Float32Array(2*N); for(let i=0;i<N;i++){st.p[2*i]=Math.random()*2-1;st.p[2*i+1]=Math.random()*2-1;} }
  const S=Math.min(W,H)-40, ox=(W-S)/2, oy=(H-S)/2-6;
  VIS.bg(cv,W,H);
  const ph=Math.sin(2*Math.PI*1.2*(t-st.t0)); // shown slowed down
  const g=24; for(let i=0;i<g;i++)for(let j=0;j<g;j++){const x=-1+(i+.5)*2/g,y=-1+(j+.5)*2/g,v=z(x,y)*ph/2; cv.fillStyle=v>0?'rgba(94,234,212,'+Math.min(.45,Math.abs(v)*.45)+')':'rgba(96,165,250,'+Math.min(.45,Math.abs(v)*.45)+')'; cv.fillRect(ox+i*S/g,oy+j*S/g,S/g+1,S/g+1);}
  for(let k=0;k<3;k++)for(let i=0;i<N;i++){let x=st.p[2*i],y=st.p[2*i+1]; const a=Math.abs(z(x,y)); const s=0.045*a*a/(1+a); const th=Math.random()*6.2832; x+=Math.cos(th)*s; y+=Math.sin(th)*s; if(x<-1)x=-1; if(x>1)x=1; if(y<-1)y=-1; if(y>1)y=1; st.p[2*i]=x; st.p[2*i+1]=y;}
  cv.fillStyle='#fde68a'; for(let i=0;i<N;i++){cv.fillRect(ox+(st.p[2*i]+1)/2*S,oy+(st.p[2*i+1]+1)/2*S,1.6,1.6);}
  cv.strokeStyle='rgba(255,255,255,.35)'; cv.strokeRect(ox,oy,S,S);
  VIS.label(cv,'mode m = '+m+', n = '+n+(V.f?'   f = '+fmt(V.f)+' Hz (shown slowed down)':'   (shown slowed down)'),ox,H-8);
}
window.WAVE_CHL=chl;
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.WAVE_EQS=[
 {name:'Plate stiffness: D = E h³ / (12 (1 − ν²))',law:'D = E*1e9*(h/1000)^3/(12*(1-nu^2))',vars:{D:{label:'Bending stiffness',unit:'N·m'},E:{label:"Young's modulus",unit:'GPa'},h:{label:'Plate thickness',unit:'mm'},nu:{label:"Poisson's ratio",unit:''}},forms:{D:'E*1e9*(h/1000)^3/(12*(1-nu^2))',E:'D*12*(1-nu^2)/(h/1000)^3/1e9',h:'(D*12*(1-nu^2)/(E*1e9))^(1/3)*1000'},ex:{unknown:'D',vals:{E:69,h:1,nu:0.33}},note:'D says how hard the plate is to bend. Doubling the thickness makes it 8 times stiffer.',vis:bars(V=>[['Stiffness D',V.D,'#5eead4','N·m']])},
 {name:'Resonance frequency: f = (π/2) √(D/ρh) (m² + n²) / L²',law:'f = pi/2*sqrt(D/(rho*h/1000))*(m^2+n^2)/(L/100)^2',vars:{f:{label:'Resonance frequency',unit:'Hz'},D:{label:'Bending stiffness',unit:'N·m'},rho:{label:'Density',unit:'kg/m³'},h:{label:'Plate thickness',unit:'mm'},L:{label:'Side length',unit:'cm'},m:{label:'Mode number m',unit:''},n:{label:'Mode number n',unit:''}},forms:{f:'pi/2*sqrt(D/(rho*h/1000))*(m^2+n^2)/(L/100)^2',L:'sqrt(pi/2*sqrt(D/(rho*h/1000))*(m^2+n^2)/f)*100',D:'(f*(L/100)^2/((m^2+n^2)*pi/2))^2*rho*h/1000'},ex:{unknown:'f',vals:{D:6.4527,rho:2700,h:1,L:20,m:3,n:2}},note:'Thin plate, simply supported edges. A higher mode (bigger m² + n²) rings at a higher frequency, and a bigger plate rings lower.',vis:chl},
 {name:'Wavelength of a mode: λ = 2L / √(m² + n²)',law:'lam = 2*L/sqrt(m^2+n^2)',vars:{lam:{label:'Wavelength',unit:'cm'},L:{label:'Side length',unit:'cm'},m:{label:'Mode number m',unit:''},n:{label:'Mode number n',unit:''}},forms:{lam:'2*L/sqrt(m^2+n^2)',L:'lam*sqrt(m^2+n^2)/2'},ex:{unknown:'lam',vals:{L:20,m:3,n:2}},note:'Mode (m, n) fits m half-waves one way and n the other, so the wavenumber is k = π√(m² + n²)/L and λ = 2π/k.',vis:chl},
 {name:'Bending-wave speed: v = √(2π f) (D/ρh)^¼',law:'v = sqrt(2*pi*f)*(D/(rho*h/1000))^(1/4)',vars:{v:{label:'Bending-wave speed',unit:'m/s'},f:{label:'Frequency',unit:'Hz'},D:{label:'Bending stiffness',unit:'N·m'},rho:{label:'Density',unit:'kg/m³'},h:{label:'Plate thickness',unit:'mm'}},forms:{v:'sqrt(2*pi*f)*(D/(rho*h/1000))^(1/4)',f:'v^2/(2*pi)/sqrt(D/(rho*h/1000))'},ex:{unknown:'v',vals:{f:789.4,D:6.4527,rho:2700,h:1}},note:'Bending waves are dispersive: the speed depends on the frequency (ω = k²√(D/ρh)), unlike sound in air.',vis:bars(V=>[['Bending wave in the plate',V.v,'#5eead4','m/s'],['Sound in air (343 m/s)',343,'#94a3b8','m/s']])}
];})();


// ===== script block 3 =====

(function(){
const $=id=>document.getElementById(id);
const MAT={'Aluminium':{E:69,rho:2700,nu:0.33},'Steel':{E:200,rho:7850,nu:0.30},'Glass':{E:70,rho:2500,nu:0.22},'Brass':{E:100,rho:8500,nu:0.34}};
$('s1mat').innerHTML=Object.keys(MAT).map(k=>'<option>'+k+'</option>').join('');
const s={m:3,n:2,L:20,h:1,mat:'Aluminium'};
const Dof=(E,h,nu)=>E*1e9*Math.pow(h/1000,3)/(12*(1-nu*nu));
const fof=(D,rho,h,L,m,n)=>Math.PI/2*Math.sqrt(D/(rho*h/1000))*(m*m+n*n)/Math.pow(L/100,2);
const F=x=>(+x.toPrecision(5)).toString();
let st1={}, raf=0, t0=performance.now();
function calc(){const M=MAT[s.mat];const D=Dof(M.E,s.h,M.nu),f=fof(D,M.rho,s.h,s.L,s.m,s.n),lam=2*s.L/Math.sqrt(s.m*s.m+s.n*s.n),v=Math.sqrt(2*Math.PI*f)*Math.pow(D/(M.rho*s.h/1000),.25);return {D,f,lam,v,M};}
function upd(){
  $('o1m').textContent='m = '+s.m;$('o1n').textContent='n = '+s.n;$('o1L').textContent=s.L+' cm';$('o1h').textContent=s.h.toFixed(1)+' mm';
  const r=calc(); $('o1D').textContent=F(r.D)+' N·m';$('o1f').textContent=F(r.f)+' Hz';$('o1w').textContent=F(r.lam)+' cm';$('o1v').textContent=F(r.v)+' m/s';
  $('o1note').textContent='Check: v = f × λ = '+F(r.f)+' × '+F(r.lam/100)+' = '+F(r.f*r.lam/100)+' m/s. '+(Math.abs(r.f*r.lam/100-r.v)/r.v<1e-9?'It matches the wave speed.':'');
}
function loop(){ if(!$('lab').classList.contains('open')||!$('p1').classList.contains('on')){raf=0;return;} const r=calc(); const c=$('c1'); window.WAVE_CHL(c.getContext('2d'),c.width,c.height,(performance.now()-t0)/1000,{m:s.m,n:s.n,f:r.f},st1); raf=requestAnimationFrame(loop); }
function start(){upd(); if(!raf)raf=requestAnimationFrame(loop);}
$('s1mat').onchange=e=>{s.mat=e.target.value;upd()};
['m','n','L'].forEach(k=>$('s1'+k).oninput=e=>{s[k]=+e.target.value;upd()}); $('s1h').oninput=e=>{s.h=+e.target.value;upd()};
function solved(){
  const M=MAT.Aluminium, L=20, h=1;
  const D=Dof(M.E,h,M.nu), f11=fof(D,M.rho,h,L,1,1), f32=fof(D,M.rho,h,L,3,2), lam=2*L/Math.sqrt(13), v=Math.sqrt(2*Math.PI*f32)*Math.pow(D/(M.rho*h/1000),.25);
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: stiffness and lowest note of an aluminium plate</h3>'+
   '<p><b>Given:</b> square plate L = 20 cm, thickness h = 1 mm, E = 69 GPa, &nu; = 0.33, &rho; = 2700 kg/m&sup3;.</p><p><b>Find:</b> D and the lowest resonance (m = 1, n = 1).</p>'+
   '<div class="law">D = E h&sup3; / (12 (1 &minus; &nu;&sup2;)) = 69&times;10&#8313; &times; (0.001)&sup3; / (12 &times; '+F(1-M.nu*M.nu)+') = <b>'+F(D)+' N&middot;m</b></div>'+
   '<div class="law">&radic;(D/&rho;h) = &radic;('+F(D)+' / ('+M.rho+' &times; 0.001)) = '+F(Math.sqrt(D/(M.rho*h/1000)))+' m&sup2;/s</div>'+
   '<div class="law">f<sub>11</sub> = (&pi;/2) &times; '+F(Math.sqrt(D/(M.rho*h/1000)))+' &times; (1 + 1) / 0.2&sup2; = <b>'+F(f11)+' Hz</b></div>'+
   '<div class="row"><button class="pill" id="sp1go">Show on the plate</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: the mode (3, 2) on the same plate</h3>'+
   '<p><b>Given:</b> the same plate, m = 3, n = 2.</p><p><b>Find:</b> frequency, wavelength and bending-wave speed.</p>'+
   '<div class="law">f<sub>32</sub> = f<sub>11</sub> &times; (9 + 4)/(1 + 1) = '+F(f11)+' &times; 6.5 = <b>'+F(f32)+' Hz</b></div>'+
   '<div class="law">&lambda; = 2L / &radic;(m&sup2; + n&sup2;) = 40 / &radic;13 = <b>'+F(lam)+' cm</b></div>'+
   '<div class="law">v = &radic;(2&pi;f) (D/&rho;h)<sup>1/4</sup> = <b>'+F(v)+' m/s</b></div>'+
   '<p>Check: f &times; &lambda; = '+F(f32)+' &times; '+F(lam/100)+' = '+F(f32*lam/100)+' m/s, equal to v. The sand picture for this mode is in the first tab.</p><div class="row"><button class="pill" id="sp2go">Show on the plate</button></div>';
  $('sp1go').onclick=()=>{Object.assign(s,{m:1,n:1,L:20,h:1,mat:'Aluminium'});sync();document.querySelector('[data-pane=p1]').click();};
  $('sp2go').onclick=()=>{Object.assign(s,{m:3,n:2,L:20,h:1,mat:'Aluminium'});sync();document.querySelector('[data-pane=p1]').click();};
  return {D,f11,f32,lam,v};
}
function sync(){['m','n','L','h'].forEach(k=>$('s1'+k).value=s[k]);$('s1mat').value=s.mat;st1={};}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')start(); if(b.dataset.pane==='p2')solved(); if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.WAVE_EQS);}
});
const open=()=>{$('lab').classList.add('open');start();};
$('btnLearn').onclick=open; $('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={solved,calc,open,s,sync};
})();
