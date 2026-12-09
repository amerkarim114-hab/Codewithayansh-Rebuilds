/* Chemical equilibrium and kinetics core. SI-based constants: R = 8.314462618 J/(mol K) (exact SI 2019), R = 0.082057366 L atm/(mol K)
   (= 8.314462618 / 101.325). Simulation rate constants are illustrative (time units are arbitrary), Kc is exact: kr = kf / Kc.
   Reaction 1: H2 + I2 <-> 2 HI (Delta n = 0).  Reaction 2: N2O4 <-> 2 NO2 (Delta n = 1). */
window.EQ=(function(){
 const R=8.314462618,RL=R/101.325,kf=0.8;
 const Q=(c)=>c.HI*c.HI/Math.max(c.H2*c.I2,1e-12);
 const rate=(c,Kc)=>{const r=kf*c.H2*c.I2-(kf/Kc)*c.HI*c.HI;return r;}; /* mol/(L time) of H2 consumed */
 const step=(c,Kc,dt)=>{const n=40,h=dt/n;let s={H2:c.H2,I2:c.I2,HI:c.HI};const f=(s)=>{const r=rate(s,Kc);return {H2:-r,I2:-r,HI:2*r};};
  for(let i=0;i<n;i++){const k1=f(s),a={H2:s.H2+h/2*k1.H2,I2:s.I2+h/2*k1.I2,HI:s.HI+h/2*k1.HI},k2=f(a),b={H2:s.H2+h/2*k2.H2,I2:s.I2+h/2*k2.I2,HI:s.HI+h/2*k2.HI},k3=f(b),d={H2:s.H2+h*k3.H2,I2:s.I2+h*k3.I2,HI:s.HI+h*k3.HI},k4=f(d);
   s={H2:Math.max(0,s.H2+h/6*(k1.H2+2*k2.H2+2*k3.H2+k4.H2)),I2:Math.max(0,s.I2+h/6*(k1.I2+2*k2.I2+2*k3.I2+k4.I2)),HI:Math.max(0,s.HI+h/6*(k1.HI+2*k2.HI+2*k3.HI+k4.HI))};}
  return s;};
 /* closed form: start with a mol/L of H2 and I2, no HI: x = a sqrt(Kc) / (2 + sqrt(Kc)), [HI] = 2x */
 const iceX=(a,Kc)=>a*Math.sqrt(Kc)/(2+Math.sqrt(Kc));
 /* N2O4 <-> 2 NO2: Kc = 4 alpha^2 C / (1 - alpha) */
 const alpha=(Kc,C)=>(-Kc+Math.sqrt(Kc*Kc+16*C*Kc))/(8*C);
 const kcFromAlpha=(al,C)=>4*al*al*C/(1-al);
 const Kp=(Kc,T,dn)=>Kc*Math.pow(RL*T,dn);
 return {R,RL,kf,Q,rate,step,iceX,alpha,kcFromAlpha,Kp};
})();


// ===== script block 2 =====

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


// ===== script block 3 =====

(function(){
const F=x=>(+x.toPrecision(5)).toString();window.CE={F};
const L=window.EQ;
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const axes=(c,x0,y0,x1,y1)=>{c.strokeStyle='#475569';c.lineWidth=1;c.beginPath();c.moveTo(x0,y1);c.lineTo(x0,y0);c.lineTo(x1,y0);c.stroke();};
const curves=(c,W,H,t,a,Kc,title)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34,tmax=20;let s={H2:a,I2:a,HI:0};const pts=[],m=Math.max(a*2,0.5);
 for(let i=0;i<=200;i++){pts.push(s);s=L.step(s,Kc,tmax/200);}
 axes(c,x0,y0,x1,y1);[['H2','#60a5fa'],['I2','#c084fc'],['HI','#fb923c']].forEach(q=>{c.strokeStyle=q[1];c.lineWidth=2;c.beginPath();pts.forEach((p,i)=>{const x=x0+(x1-x0)*i/200,y=y0-(y0-y1)*p[q[0]]/m;i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();T(c,q[0],x1-34,y0-(y0-y1)*pts[200][q[0]]/m-4,q[1]);});
 T(c,title||'concentrations against time until equilibrium',12,18,'#fbbf24');T(c,'time (arbitrary units)',12,H-8);};
const vK=(c,W,H,t,V)=>curves(c,W,H,t,V.a||1,V.Kc||50);
const vIce=(c,W,H,t,V)=>curves(c,W,H,t,V.a||1,V.Kc||50,'ICE table result: HI = 2x, H2 = I2 = a - x');
const vA=(c,W,H,t,V)=>{A(c,W,H);const Kc=V.Kc||0.006,x0=44,x1=W-14,y0=H-30,y1=34;axes(c,x0,y0,x1,y1);c.strokeStyle='#4ade80';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const C=0.005+0.995*i/100,al=L.alpha(Kc,C),x=x0+(x1-x0)*i/100,y=y0-(y0-y1)*al;i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 const C0=V.C||0.1,al0=L.alpha(Kc,C0);c.fillStyle='#fbbf24';c.beginPath();c.arc(x0+(x1-x0)*(C0-0.005)/0.995,y0-(y0-y1)*al0,6,0,7);c.fill();T(c,'degree of dissociation alpha against concentration C: more dilute, more dissociated',12,18,'#fbbf24');T(c,'C from 0.005 to 1 mol/L',12,H-8);};
const vKin=(c,W,H,t,V)=>{A(c,W,H);const k=V.k||0.3,A0=V.A0||1,x0=44,x1=W-14,y0=H-30,y1=34,tmax=6/k;axes(c,x0,y0,x1,y1);c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const tt=tmax*i/100,x=x0+(x1-x0)*i/100,y=y0-(y0-y1)*Math.exp(-k*tt);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 const th=Math.LN2/k;c.setLineDash([4,4]);c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(x0,y0-(y0-y1)/2);c.lineTo(x0+(x1-x0)*th/tmax,y0-(y0-y1)/2);c.lineTo(x0+(x1-x0)*th/tmax,y0);c.stroke();c.setLineDash([]);T(c,'first order decay: half life = ln 2 / k = '+F(th),12,18,'#fbbf24');};
const vArr=(c,W,H,t,V)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34;axes(c,x0,y0,x1,y1);c.strokeStyle='#f87171';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const T0=280+120*i/100,k=Math.exp(-50000/(L.R*T0))*1e8,x=x0+(x1-x0)*i/100,y=y0-(y0-y1)*Math.min(1,k/Math.exp(-50000/(L.R*400))/1e8);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();T(c,'rate constant grows fast with temperature (Arrhenius, Ea = 50 kJ/mol example)',12,18,'#fbbf24');T(c,'280 K to 400 K',12,H-8);};
const vG=(c,W,H,t,V)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34;axes(c,x0,y0,x1,y1);c.strokeStyle='#4ade80';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const dG=-30000+60000*i/100,K=Math.exp(-dG/(L.R*298)),y=y0-(y0-y1)*Math.log10(Math.max(K,1e-10)+1e-10)/10-((y0-y1)*0.5);i?c.lineTo(x0+(x1-x0)*i/100,Math.max(y1,Math.min(y0,y))):c.moveTo(x0,Math.max(y1,Math.min(y0,y)));}c.stroke();T(c,'K = e^(-dG/RT) at 298 K: dG from -30 to +30 kJ/mol; negative dG means K greater than 1',12,18,'#fbbf24');};
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
window.EQ_EQS=[
 eq('Equilibrium constant for H2 + I2 ⇌ 2HI: Kc = [HI]² / ([H2][I2])','Kc = HI^2/(H2*I2)',{Kc:{label:'Kc',unit:''},HI:{label:'[HI]',unit:'mol/L'},H2:{label:'[H2]',unit:'mol/L'},I2:{label:'[I2]',unit:'mol/L'}},{Kc:'HI^2/(H2*I2)',HI:'sqrt(Kc*H2*I2)',H2:'HI^2/(Kc*I2)',I2:'HI^2/(Kc*H2)'},{unknown:'Kc',vals:{HI:1.56,H2:0.22,I2:0.22}},'Products over reactants, each concentration raised to its coefficient. Here the powers are 2, 1 and 1. Kc changes only with temperature, not with concentrations.',vK),
 eq('Reaction quotient: Q = [HI]² / ([H2][I2]) (compare with Kc)','Q = HI^2/(H2*I2)',{Q:{label:'Q',unit:''},HI:{label:'[HI]',unit:'mol/L'},H2:{label:'[H2]',unit:'mol/L'},I2:{label:'[I2]',unit:'mol/L'}},{Q:'HI^2/(H2*I2)'},{unknown:'Q',vals:{HI:0.5,H2:1,I2:1}},'Q has the same form as Kc but uses any concentrations, not only equilibrium ones. If Q is less than Kc the reaction goes to the right (more products); if Q is greater, it goes to the left; if Q equals Kc it is at equilibrium. Only the Q value can be found here.',vK),
 eq('Starting with a mol/L of H2 and I2: x = a √Kc / (2 + √Kc), [HI] = 2x','x = a*sqrt(Kc)/(2+sqrt(Kc))',{x:{label:'Amount reacted x',unit:'mol/L'},a:{label:'Starting [H2] and [I2]',unit:'mol/L'},Kc:{label:'Kc',unit:''}},{x:'a*sqrt(Kc)/(2+sqrt(Kc))',Kc:'(2*x/(a-x))^2',a:'x*(2+sqrt(Kc))/sqrt(Kc)'},{unknown:'x',vals:{a:1,Kc:50}},'ICE table: Kc = (2x)² / (a − x)². Taking the square root of both sides gives 2x / (a − x) = √Kc, which gives x without a quadratic. At equilibrium [H2] = [I2] = a − x and [HI] = 2x. Valid when the start is only H2 and I2 in equal amounts.',vIce),
 eq('Kp from Kc: Kp = Kc (R T)^Δn','Kp = Kc*(R*T)^dn',{Kp:{label:'Kp',unit:''},Kc:{label:'Kc',unit:''},T:{label:'Temperature',unit:'K'},dn:{label:'Δn (moles of gas products − reactants)',unit:''}},{Kp:'Kc*(R*T)^dn',Kc:'Kp/(R*T)^dn',T:'(Kp/Kc)^(1/dn)/R'},{unknown:'Kp',vals:{Kc:0.006,T:298,dn:1}},'R = 0.082057 L·atm/(mol·K) (pressures in atm, concentrations in mol/L). If Δn = 0, as in H2 + I2 ⇌ 2HI, Kp = Kc. The form for T needs Δn different from 0.',vA,{consts:{R:L.RL},constUnits:{R:'L·atm/(mol·K)'}}),
 eq('Dissociation N2O4 ⇌ 2NO2: Kc = 4 α² C / (1 − α)','Kc = 4*alpha^2*C/(1-alpha)',{Kc:{label:'Kc',unit:'mol/L'},alpha:{label:'Degree of dissociation α',unit:''},C:{label:'Starting concentration of N2O4',unit:'mol/L'}},{Kc:'4*alpha^2*C/(1-alpha)',alpha:'(-Kc+sqrt(Kc^2+16*C*Kc))/(8*C)',C:'Kc*(1-alpha)/(4*alpha^2)'},{unknown:'alpha',vals:{Kc:0.006,C:0.1}},'Start with C mol/L of N2O4: [N2O4] = C(1 − α) and [NO2] = 2Cα. Putting these in Kc gives 4Cα² + Kcα − Kc = 0 and the α formula above (the positive root). The Kc value here is an example: use the Kc from your question.',vA),
 eq('First order decay: [A] = [A]0 e^(−k t)','A = A0*eu^(-k*t)',{A:{label:'[A] at time t',unit:'mol/L'},A0:{label:'Starting [A]',unit:'mol/L'},k:{label:'Rate constant k',unit:'1/s'},t:{label:'Time',unit:'s'}},{A:'A0*eu^(-k*t)',t:'ln(A0/A)/k',k:'ln(A0/A)/t',A0:'A*eu^(k*t)'},{unknown:'A',vals:{A0:1,k:0.3,t:5}},'For a first order reaction the rate is k[A], and the concentration falls by the same fraction in equal times.',vKin,{consts:{eu:Math.E},constUnits:{eu:''}}),
 eq('Half life (first order): t½ = ln 2 / k','th = ln(2)/k',{th:{label:'Half life',unit:'s'},k:{label:'Rate constant k',unit:'1/s'}},{th:'ln(2)/k',k:'ln(2)/th'},{unknown:'th',vals:{k:0.3}},'After one half life half of A is left, after two a quarter, whatever the starting amount.',vKin),
 eq('Arrhenius, two temperatures: ln(k2/k1) = (Ea/R)(1/T1 − 1/T2)','k2 = k1*eu^(Ea/R*(1/T1-1/T2))',{k2:{label:'k at T2',unit:'1/s'},k1:{label:'k at T1',unit:'1/s'},Ea:{label:'Activation energy',unit:'J/mol'},T1:{label:'T1',unit:'K'},T2:{label:'T2',unit:'K'}},{k2:'k1*eu^(Ea/R*(1/T1-1/T2))',Ea:'R*ln(k2/k1)/(1/T1-1/T2)'},{unknown:'k2',vals:{k1:0.01,Ea:50000,T1:298,T2:308}},'R = 8.314462618 J/(mol·K). A rise of 10 K near room temperature roughly doubles or triples the rate constant for typical activation energies. Energies in joules per mole.',vArr,{consts:{R:L.R,eu:Math.E},constUnits:{R:'J/(mol·K)',eu:''}}),
 eq('Equilibrium constant and free energy: ΔG° = −R T ln K','dG = -R*T*ln(K)',{dG:{label:'ΔG°',unit:'J/mol'},K:{label:'K',unit:''},T:{label:'Temperature',unit:'K'}},{dG:'-R*T*ln(K)',K:'eu^(-dG/(R*T))',T:'-dG/(R*ln(K))'},{unknown:'dG',vals:{K:50,T:298}},'Negative ΔG° means K is greater than 1 (products favoured). Use joules per mole.',vG,{consts:{R:L.R,eu:Math.E},constUnits:{R:'J/(mol·K)',eu:''}})
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,P=window.LA;
function table(){const b=window.EQLAB;if(!b)return;const S=b.S,L=window.EQ;
 const tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 const x=L.iceX(S.a,S.Kc),al=L.alpha(S.Kd,S.C);let s={H2:S.a,I2:S.a,HI:0};for(let i=0;i<4000;i++)s=L.step(s,S.Kc,0.01);
 const Q0=L.Q(b.c);
 $('p1note').innerHTML='<b>On screen.</b> Mixture now: [H2] '+F(b.c.H2)+', [I2] '+F(b.c.I2)+', [HI] '+F(b.c.HI)+' mol/L, so Q = '+F(Q0)+' against Kc = '+S.Kc+': '+(Math.abs(Q0/S.Kc-1)<0.01?'at equilibrium.':Q0<S.Kc?'the reaction goes to the right (more HI).':'the reaction goes to the left (less HI).')+' Starting from '+S.a+' mol/L of H2 and I2, the exact equilibrium has [HI] = '+F(2*x)+' and [H2] = [I2] = '+F(S.a-x)+' mol/L. N2O4 with Kc = '+S.Kd+' and C = '+S.C+' mol/L is '+F(al*100)+' % dissociated.';
 $('p1tab').innerHTML=tb([['[HI] at equilibrium (mol/L): ICE formula vs the animation run for 40 time units',2*x,s.HI],['Kc from the ICE result: (2x)^2 / (a-x)^2 vs the Kc set',Math.pow(2*x/(S.a-x),2),S.Kc],['Q of the equilibrium mixture vs Kc',L.Q({H2:S.a-x,I2:S.a-x,HI:2*x}),S.Kc],['alpha (N2O4): formula vs Kc rebuilt from alpha, 4 alpha^2 C / (1-alpha)',L.kcFromAlpha(al,S.C),S.Kd],['Kp = Kc (RT)^dn for dn = 0 at 721 K vs Kc',L.Kp(S.Kc,721,0),S.Kc]])+'<p>The animation uses a simple rate law (forward k[H2][I2], backward k/Kc [HI]²), so it must end at the same place as the formula: the first row shows that it does.</p>';}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.EQ_EQS);}});
$('btnLearn').onclick=()=>{$('lab').classList.add('open');table();};$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__lab={refreshTable:()=>{if($('lab').classList.contains('open')&&$('p1').classList.contains('on'))table();}};
})();


// ===== script block 5 =====


/* Ambient sound: synthesized with Web Audio, no samples. Starts on first click. */
(function(){
  var P = {"vol": 0.45, "lfo": 0.09, "tones": [{"f": 110, "g": 0.14}, {"f": 165, "g": 0.1}, {"f": 220, "g": 0.06}], "noise": {"f": 1200, "g": 0.06, "sweep": 0.05}};
  var ctx=null, master=null, on=false, nodes=[];
  var btn=document.createElement('button');
  btn.id='ambBtn'; btn.type='button'; btn.setAttribute('aria-pressed','false');
  btn.textContent='Sound off';
  btn.style.cssText='position:fixed;z-index:20;inset-inline-end:18px;inset-block-end:18px;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(10,14,24,.72);color:#dfe6f5;font:600 12px system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(6px)';
  document.body.appendChild(btn);
  function build(){
    var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return false;
    ctx=new AC(); master=ctx.createGain(); master.gain.value=0; master.connect(ctx.destination);
    P.tones.forEach(function(t,i){
      var o=ctx.createOscillator(); o.type=t.type||'sine'; o.frequency.value=t.f;
      var g=ctx.createGain(); g.gain.value=t.g;
      var l=ctx.createOscillator(); l.frequency.value=(P.lfo||0.07)*(1+i*0.37);
      var lg=ctx.createGain(); lg.gain.value=t.g*0.45; l.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(master); o.start(); l.start();
    });
    if(P.noise){
      var len=ctx.sampleRate*3, b=ctx.createBuffer(1,len,ctx.sampleRate), d=b.getChannelData(0), last=0;
      for(var k=0;k<len;k++){var w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[k]=last*3.5;}
      var n=ctx.createBufferSource(); n.buffer=b; n.loop=true;
      var f=ctx.createBiquadFilter(); f.type=P.noise.type||'lowpass'; f.frequency.value=P.noise.f; f.Q.value=P.noise.q||0.7;
      var ng=ctx.createGain(); ng.gain.value=P.noise.g;
      var sw=ctx.createOscillator(); sw.frequency.value=P.noise.sweep||0.05;
      var sg=ctx.createGain(); sg.gain.value=P.noise.f*0.5; sw.connect(sg); sg.connect(f.frequency);
      n.connect(f); f.connect(ng); ng.connect(master); n.start(); sw.start();
    }
    if(P.tick){
      (function tick(){
        if(!ctx) return;
        if(on){
          var o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime;
          o.frequency.value=P.tick.f; g.gain.setValueAtTime(P.tick.g,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.06);
          o.connect(g); g.connect(master); o.start(t); o.stop(t+0.08);
        }
        setTimeout(tick,P.tick.every);
      })();
    }
    return true;
  }
  btn.addEventListener('click',function(){
    if(!ctx && !build()) return;
    on=!on;
    if(ctx.state==='suspended') ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(on?P.vol:0,ctx.currentTime+1.2);
    btn.textContent=on?'Sound on':'Sound off';
    btn.setAttribute('aria-pressed',on?'true':'false');
  });
})();
