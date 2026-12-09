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

(function(){ const VIS=window.SOLVER.VIS, GM=1.32712440018e20;
function kepE(M,e){ let E=M; for(let i=0;i<30;i++) E=E-(E-e*Math.sin(E)-M)/(1-e*Math.cos(E)); return E; }
function ellipse(c,W,H,t,V,st){
  VIS.bg(c,W,H); const e=(V.e!==undefined&&V.e>=0&&V.e<1)?V.e:0.35, loop=10, bb=Math.sqrt(1-e*e);
  const sc=Math.min((W-80)/2,(H-90)/(2*bb)), cen=W/2, cy=H/2-8, fx=cen+e*sc;
  c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=1.5;c.beginPath();
  for(let i=0;i<=200;i++){const th=i/200*2*Math.PI;const x=cen+Math.cos(th)*sc,y=cy-bb*Math.sin(th)*sc;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
  const M=2*Math.PI*((t%loop)/loop), E=kepE(M,e), pos=En=>[cen+Math.cos(En)*sc, cy-bb*Math.sin(En)*sc];
  c.fillStyle='rgba(56,189,248,.25)';c.beginPath();c.moveTo(fx,cy);
  for(let k=0;k<=24;k++){const M2=M-2*Math.PI/12*(1-k/24);const p=pos(kepE(M2,e));c.lineTo(p[0],p[1]);}c.closePath();c.fill();
  c.fillStyle='#ffd08a';c.beginPath();c.arc(fx,cy,10,0,7);c.fill();
  c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.arc(cen-e*sc,cy,3,0,7);c.fill();
  const p=pos(E); c.strokeStyle='rgba(255,208,138,.5)';c.beginPath();c.moveTo(fx,cy);c.lineTo(p[0],p[1]);c.stroke();
  c.fillStyle='#fff';c.beginPath();c.arc(p[0],p[1],6,0,7);c.fill();
  const rr=1-e*Math.cos(E);
  VIS.label(c,'shape drawn with e = '+fmt(e)+(V.e===undefined?' (illustration only)':'')+'; shaded wedge = area swept in 1/12 of the period',14,20);
  VIS.label(c,'distance now = '+fmt(rr)+' a   (closest '+fmt(1-e)+' a, farthest '+fmt(1+e)+' a)',14,H-30);
  VIS.label(c,V.__lab||'',14,H-12);
}
function fmt(x){return window.SOLVER.fmt(x);}
const bars=(items)=>(c,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(c,W,H,t,V,st);};
window.KEP_EQS=[
 {name:'Kepler III: T² = a³ (years, AU)',law:'T^2 = a^3',vars:{T:{label:'Orbital period',unit:'years'},a:{label:'Semi-major axis',unit:'AU'}},forms:{T:'sqrt(a^3)',a:'(T^2)^(1/3)'},ex:{unknown:'T',vals:{a:5.2026}},note:'Jupiter: a = 5.2026 AU. The shape is only an illustration; the law uses a alone.',prep:V=>{V.__lab='T = '+fmt(V.T)+' years: one loop here is one full period.';},vis:ellipse},
 {name:'Perihelion: q = a(1 − e)',law:'q = a*(1-e)',vars:{q:{label:'Perihelion distance',unit:'AU'},a:{label:'Semi-major axis',unit:'AU'},e:{label:'Eccentricity',unit:''}},forms:{q:'a*(1-e)',a:'q/(1-e)',e:'1-q/a'},ex:{unknown:'q',vals:{a:17.8,e:0.967}},note:'Halley\'s comet: a = 17.8 AU, e = 0.967.',prep:V=>{V.__lab='closest approach q = '+fmt(V.q)+' AU';},vis:ellipse},
 {name:'Aphelion: Q = a(1 + e)',law:'Q = a*(1+e)',vars:{Q:{label:'Aphelion distance',unit:'AU'},a:{label:'Semi-major axis',unit:'AU'},e:{label:'Eccentricity',unit:''}},forms:{Q:'a*(1+e)',a:'Q/(1+e)',e:'Q/a-1'},ex:{unknown:'Q',vals:{a:17.8,e:0.967}},prep:V=>{V.__lab='farthest distance Q = '+fmt(V.Q)+' AU';},vis:ellipse},
 {name:'Eccentricity from the two extremes: e = (Q − q)/(Q + q)',law:'e = (Q-q)/(Q+q)',vars:{e:{label:'Eccentricity',unit:''},Q:{label:'Aphelion distance',unit:'AU'},q:{label:'Perihelion distance',unit:'AU'}},forms:{e:'(Q-q)/(Q+q)',Q:'q*(1+e)/(1-e)',q:'Q*(1-e)/(1+e)'},ex:{unknown:'e',vals:{Q:1.0167,q:0.9833}},note:'Earth: q = 0.9833 AU, Q = 1.0167 AU.',vis:ellipse},
 {name:'Semi-minor axis: b = a·√(1 − e²)',law:'b = a*sqrt(1-e^2)',vars:{b:{label:'Semi-minor axis',unit:'AU'},a:{label:'Semi-major axis',unit:'AU'},e:{label:'Eccentricity',unit:''}},forms:{b:'a*sqrt(1-e^2)',a:'b/sqrt(1-e^2)',e:'sqrt(1-(b/a)^2)'},ex:{unknown:'b',vals:{a:1.52368,e:0.0934}},vis:ellipse},
 {name:'Vis-viva: v = √(GM·(2/r − 1/a))',law:'v = sqrt(GM*(2/r-1/a))',consts:{GM},constUnits:{GM:'m³/s² (Sun)'},vars:{v:{label:'Orbital speed',unit:'m/s'},r:{label:'Distance from the Sun',unit:'m'},a:{label:'Semi-major axis',unit:'m'}},forms:{v:'sqrt(GM*(2/r-1/a))',a:'1/(2/r-v^2/GM)',r:'2/(v^2/GM+1/a)'},ex:{unknown:'v',vals:{r:1.4709e11,a:1.49598e11}},note:'Earth at perihelion: r = 1.4709×10¹¹ m, a = 1.49598×10¹¹ m.',vis:bars(V=>[['Speed v',V.v,'#fbbf24','m/s'],['Circular speed at this r',Math.sqrt(V.GM/V.r),'#38bdf8','m/s']])},
 {name:'Equal areas: r₁·v₁ = r₂·v₂ (at perihelion and aphelion)',law:'r1*v1 = r2*v2',vars:{v1:{label:'Speed at point 1',unit:'m/s'},r1:{label:'Distance at point 1',unit:'m'},v2:{label:'Speed at point 2',unit:'m/s'},r2:{label:'Distance at point 2',unit:'m'}},forms:{v2:'r1*v1/r2',v1:'r2*v2/r1',r1:'r2*v2/v1',r2:'r1*v1/v2'},ex:{unknown:'v2',vals:{r1:1.4709e11,v1:30290,r2:1.5210e11}},note:'Earth: speed 30.29 km/s at perihelion. This is the second law at the two extreme points.',vis:bars(V=>[['Speed at point 1',V.v1,'#fbbf24','m/s'],['Speed at point 2',V.v2,'#34d399','m/s']])}
];})();


// ===== script block 3 =====


const PL=[['Mercury',0.38710,0.20563,0.2408],['Venus',0.72333,0.00677,0.6152],['Earth',1.00000,0.01671,1.0000],['Mars',1.52368,0.09340,1.8808],['Jupiter',5.2026,0.04839,11.862],['Saturn',9.5549,0.05386,29.457],['Uranus',19.2184,0.04725,84.011],['Neptune',30.1104,0.00859,164.79]];
const GMS=1.32712440018e20, AU=1.495978707e11, $=id=>document.getElementById(id), fmt=SOLVER.fmt;
const st={i:2,e:PL[2][2],dt:0.08,speed:1,M:0};
PL.forEach((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p[0]+'  (a = '+p[1]+' AU)';$('pl').appendChild(o);});$('pl').value=2;
function kepE(M,e){let E=M;for(let i=0;i<40;i++)E-= (E-e*Math.sin(E)-M)/(1-e*Math.cos(E));return E;}
function sweep(M0,dM,e,a,b){ // exact: area from the focus = (a*b/2)*(E - e sinE) differences
  const E1=kepE(M0,e),E2=kepE(M0+dM,e);return 0.5*a*b*((E2-E1)-e*(Math.sin(E2)-Math.sin(E1)));}
const cv=$('sim'),c=cv.getContext('2d');let last=performance.now();
function draw(now){const dt=(now-last)/1000;last=now;const p=PL[st.i],a=p[1],e=st.e,b=a*Math.sqrt(1-e*e),T=Math.pow(a,1.5);
 st.M=(st.M+2*Math.PI*dt*st.speed/12)%(2*Math.PI); // 12 s per orbit at speed 1
 const W=cv.width,H=cv.height;c.fillStyle='#05070f';c.fillRect(0,0,W,H);
 const sc=Math.min((W-80)/(2*a),(H-100)/(2*b)),cx=W/2,cy=H/2-6,fx=cx+a*e*sc;
 c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=1.6;c.beginPath();for(let i=0;i<=240;i++){const th=i/240*2*Math.PI;const x=cx+a*Math.cos(th)*sc,y=cy-b*Math.sin(th)*sc;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 function wedge(M0,col){c.fillStyle=col;c.beginPath();c.moveTo(fx,cy);const dM=2*Math.PI*st.dt;for(let k=0;k<=40;k++){const E=kepE(M0+dM*k/40,e);c.lineTo(cx+a*Math.cos(E)*sc,cy-b*Math.sin(E)*sc);}c.closePath();c.fill();}
 const dM=2*Math.PI*st.dt; const m1=-dM/2, m2=Math.PI-dM/2; // centred on perihelion and aphelion
 wedge(m1,'rgba(255,208,138,.40)');wedge(m2,'rgba(56,189,248,.40)');
 const A1=sweep(m1,dM,e,a,b),A2=sweep(m2,dM,e,a,b);
 const E=kepE(st.M,e),px=cx+a*Math.cos(E)*sc,py=cy-b*Math.sin(E)*sc,r=a*(1-e*Math.cos(E));
 c.fillStyle='#ffd08a';c.beginPath();c.arc(fx,cy,11,0,7);c.fill();c.fillStyle='rgba(255,255,255,.6)';c.beginPath();c.arc(cx-a*e*sc,cy,3.5,0,7);c.fill();
 c.strokeStyle='rgba(255,208,138,.55)';c.beginPath();c.moveTo(fx,cy);c.lineTo(px,py);c.stroke();
 c.fillStyle='#fff';c.beginPath();c.arc(px,py,7,0,7);c.fill();
 c.fillStyle='#9fb0cf';c.font='13px sans-serif';c.fillText('Sun (focus 1)',fx-30,cy+26);c.fillText('empty focus 2',cx-a*e*sc-30,cy+20);c.fillText('perihelion q = '+(a*(1-e)).toFixed(4)+' AU',cx+a*sc*0.4,cy-b*sc-4+b*sc*0+ (H/2-cy)*0+0);
 c.fillStyle='rgba(255,208,138,.95)';c.fillText('wedge A (perihelion)',14,22);c.fillStyle='rgba(56,189,248,.95)';c.fillText('wedge B (aphelion)',14,42);
 const v=Math.sqrt(GMS*(2/(r*AU)-1/(a*AU)));
 $('rO').textContent=r.toFixed(4)+' AU';$('vO').textContent=(v/1000).toFixed(2)+' km/s';$('tO').textContent=T.toFixed(3)+' yr';
 $('a1').textContent=A1.toFixed(5)+' AU²';$('a2').textContent=A2.toFixed(5)+' AU²';$('ab').textContent=(A1/A2).toFixed(6);
 requestAnimationFrame(draw);}
function note(){const p=PL[st.i];$('note').textContent=p[0]+': a = '+p[1]+' AU, real e = '+p[2]+(Math.abs(st.e-p[2])>1e-9?' (you changed e to '+st.e.toFixed(3)+')':'')+'. Changing e does not change the period: T depends only on a. Try e = 0.8 and compare wedge A and B: the areas stay equal.';}
$('pl').onchange=()=>{st.i=+$('pl').value;st.e=PL[st.i][2];$('es').value=st.e;$('ev').textContent=st.e.toFixed(3);note();};
$('es').oninput=e=>{st.e=+e.target.value;$('ev').textContent=st.e.toFixed(3);note();};
$('ds').oninput=e=>{st.dt=+e.target.value;$('dv').textContent=st.dt.toFixed(2);};
$('ss').oninput=e=>{st.speed=+e.target.value;$('sv').textContent=st.speed.toFixed(1)+'×';};
$('es').value=st.e;$('ev').textContent=st.e.toFixed(3);$('dv').textContent='0.08';$('sv').textContent='1.0×';note();
$('tab').innerHTML='<tr><th>Planet</th><th>a (AU)</th><th>T = a^1.5 (yr)</th><th>T observed (yr)</th><th>T²/a³</th></tr>'+PL.map(p=>{const T=Math.pow(p[1],1.5);return '<tr><td>'+p[0]+'</td><td>'+p[1]+'</td><td>'+T.toFixed(4)+'</td><td>'+p[3]+'</td><td>'+(T*T/Math.pow(p[1],3)).toFixed(4)+'</td></tr>';}).join('');
SOLVER.mount($('svbox'),window.KEP_EQS);
requestAnimationFrame(draw);
window.__K={PL,sweep,kepE,st};
