/* Induction maths, dependency free, SI units. mu0 = 4 pi x 1e-7 T m/A.
   Magnet model: a small magnet is treated as a point magnetic dipole of moment m on the axis of a circular coil of radius a.
   Flux of the dipole through ONE turn (exact, from reciprocity with a current loop): Phi(z) = mu0 m a^2 / (2 (a^2 + z^2)^(3/2)). */
window.IND=(function(){
 const mu0=4*Math.PI*1e-7,a=0.03,mdip=1,A=0.12,lr=0.3,Rr=2;
 const flux=z=>mu0*mdip*a*a/(2*Math.pow(a*a+z*z,1.5));
 const dflux=z=>-3*mu0*mdip*a*a*z/(2*Math.pow(a*a+z*z,2.5));
 const emfMag=(N,f,t)=>{const w=2*Math.PI*f,z=A*Math.sin(w*t),zd=A*w*Math.cos(w*t);return -N*dflux(z)*zd;};
 const fluxT=(N,f,t)=>N*flux(A*Math.sin(2*Math.PI*f*t));
 function peakMag(N,f){let m=0;for(let i=0;i<4000;i++){m=Math.max(m,Math.abs(emfMag(N,f,i/4000/f)));}return m;}
 function peakMagNum(N,f){let m=0;const h=1e-6/f;for(let i=0;i<4000;i++){const t=i/4000/f;m=Math.max(m,Math.abs(-(fluxT(N,f,t+h)-fluxT(N,f,t-h))/(2*h)));}return m;}
 /* flux through the disk found by adding B_z of the point dipole over the area (valid while the dipole is not in the plane of the coil) */
 function fluxDisk(z,n){n=n||4000;let s=0;const dr=a/n;for(let i=0;i<n;i++){const r=(i+.5)*dr,R2=r*r+z*z,R5=Math.pow(R2,2.5);s+=mu0*mdip*(3*z*z-R2)/(4*Math.PI*R5)*2*Math.PI*r*dr;}return s;}
 const rod=(B,v)=>{const e=B*lr*v,I=e/Rr,F=B*I*lr;return {emf:e,I,F,P:e*I,Pm:F*v};};
 return {mu0,a,mdip,A,lr,Rr,flux,dflux,emfMag,fluxT,peakMag,peakMagNum,fluxDisk,rod};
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
const F=x=>(+x.toPrecision(5)).toString();
const mu0=4*Math.PI*1e-7;
window.CE={F};
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
/* flux ramp: flux changes linearly over dt, the emf is a flat block while it changes */
const ramp=(c,W,H,t,V,e,ph,dt,N)=>{A(c,W,H);const x0=40,x1=W-30,y0=H-60,y1=60,tt=(t%5)/5;
 c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y0);c.stroke();
 const xs=x0+(x1-x0)*0.2,xe=x0+(x1-x0)*0.7;c.strokeStyle='#38bdf8';c.lineWidth=3;c.beginPath();c.moveTo(x0,y0);c.lineTo(xs,y0);c.lineTo(xe,y1);c.lineTo(x1,y1);c.stroke();
 c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(x0,y0);c.lineTo(xs,y0);c.lineTo(xs,y0-(y0-y1)*.6);c.lineTo(xe,y0-(y0-y1)*.6);c.lineTo(xe,y0);c.lineTo(x1,y0);c.stroke();
 const px=x0+(x1-x0)*tt;c.fillStyle='#f87171';c.beginPath();c.arc(px,y0+8,4,0,7);c.fill();
 T(c,'blue: flux changes by '+F(ph)+' Wb in '+F(dt)+' s',12,18,'#38bdf8');T(c,'amber: emf = '+(N>1?N+' x ':'')+'change / time = '+F(e)+' V while it changes',12,38,'#fbbf24');T(c,'time',x1-30,y0+22);};
const faraday=(c,W,H,t,V)=>ramp(c,W,H,t,V,V.emf,V.dPhi,V.dt,V.N);
const flux=(c,W,H,t,V)=>{A(c,W,H);const cx=W/2,cy=H/2;c.strokeStyle='#d4a373';c.lineWidth=3;c.strokeRect(cx-70,cy-50,140,100);c.fillStyle='#60a5fa';for(let i=0;i<8;i++)for(let j=0;j<5;j++){c.fillText('×',cx-100+i*28,cy-40+j*22);}
 T(c,'flux = B A = '+F(V.Phi)+' Wb (field at right angles to the loop)',12,20,'#38bdf8');T(c,'B = '+F(V.B)+' T, A = '+F(V.A)+' m²',12,H-12);};
const rodE=(c,W,H,t,V)=>{A(c,W,H);const e=V.emf!==undefined?V.emf:V.I*V.R,I=V.I!==undefined?V.I:e/V.R;c.strokeStyle='#d4a373';c.lineWidth=4;c.beginPath();c.moveTo(50,H/2-44);c.lineTo(W-40,H/2-44);c.moveTo(50,H/2+44);c.lineTo(W-40,H/2+44);c.stroke();
 const X=70+((t%4)/4)*(W-170);c.fillStyle='#e5e7eb';c.fillRect(X-5,H/2-48,10,96);c.fillStyle='#60a5fa';for(let i=0;i<6;i++)for(let j=0;j<3;j++)c.fillText('×',90+i*(W-140)/6,H/2-20+j*28);
 c.fillStyle='#374151';c.fillRect(40,H/2-44,10,88);T(c,'emf = '+F(e)+' V, current = '+F(I)+' A',12,20,'#fbbf24');T(c,'the rod moves right; the current makes a force on the rod to the left (Lenz)',12,H-12);};
const trans=(c,W,H,t,V)=>{A(c,W,H);const cx=W/2,cy=H/2;c.fillStyle='#374151';c.fillRect(cx-14,cy-70,28,140);
 const coil=(x,n,col)=>{c.strokeStyle=col;c.lineWidth=3;for(let i=0;i<Math.min(14,Math.max(2,n/20));i++){const y=cy-55+i*110/Math.max(1,Math.min(13,n/20-1));c.beginPath();c.ellipse(x,y,22,6,0,0,7);c.stroke();}};coil(cx-14,V.Np,'#fbbf24');coil(cx+14,V.Ns,'#4ade80');
 T(c,'primary: '+F(V.Vp)+' V, '+F(V.Np)+' turns',12,20,'#fbbf24');T(c,'secondary: '+F(V.Vs)+' V, '+F(V.Ns)+' turns',12,40,'#4ade80');T(c,'ratio Vs / Vp = Ns / Np = '+F(V.Ns/V.Np)+'  (ideal transformer, no losses)',12,H-12);};
const sine=(c,W,H,t,V)=>{A(c,W,H);const x0=30,x1=W-30,y=H/2+20,amp=H/2-60;c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();
 c.strokeStyle='#fbbf24';c.lineWidth=2;c.beginPath();for(let i=0;i<=240;i++){const a=i/240*4*Math.PI;const px=x0+(x1-x0)*i/240;i?c.lineTo(px,y-amp*Math.sin(a)):c.moveTo(px,y-amp*Math.sin(a));}c.stroke();
 const ph=(t*0.5%1)*4*Math.PI;c.fillStyle='#f87171';c.beginPath();c.arc(x0+(x1-x0)*ph/(4*Math.PI),y-amp*Math.sin(ph),6,0,7);c.fill();
 const w=Math.abs(Math.cos(ph));c.strokeStyle='#38bdf8';c.lineWidth=3;c.beginPath();c.ellipse(60,38,10+26*w,16,0,0,7);c.stroke();
 T(c,'peak emf = N B A w = '+F(V.emf)+' V (a coil turning in a field)',12,H-12,'#fbbf24');T(c,'N = '+F(V.N)+', B = '+F(V.B)+' T, A = '+F(V.A)+' m², w = '+F(V.w)+' rad/s',100,24);};
const coilVis=(c,W,H,t,V,mode)=>{A(c,W,H);const cx=W/2,cy=H/2;c.strokeStyle='#d4a373';c.lineWidth=3;for(let i=0;i<10;i++){c.beginPath();c.ellipse(cx-90+i*20,cy,10,36,0,0,7);c.stroke();}
 const ph=(t%4)/4;c.fillStyle='#fbbf24';for(let j=0;j<8;j++){const x=((t*60+j*(W-60)/8)%(W-60))+30;c.beginPath();c.arc(x,cy+60,4,0,7);c.fill();}
 if(mode==='L'){T(c,'L = mu0 N² A / length = '+F(V.L)+' H',12,20,'#fbbf24');T(c,'N = '+F(V.N)+', A = '+F(V.A)+' m², length = '+F(V.len)+' m (long coil, air core)',12,H-12);}
 else{T(c,'energy stored U = ½ L I² = '+F(V.U)+' J',12,20,'#fbbf24');T(c,'L = '+F(V.L)+' H, I = '+F(V.I)+' A',12,H-12);}};
const selfv=(c,W,H,t,V)=>ramp(c,W,H,t,V,V.emf,V.L*V.dI,V.dt,1);
window.IND_EQS=[
 {name:"Faraday's law: emf = N ΔΦ / Δt",law:'emf = N*dPhi/dt',vars:{emf:{label:'Induced emf (size)',unit:'V'},N:{label:'Number of turns',unit:''},dPhi:{label:'Change of flux',unit:'Wb'},dt:{label:'Time taken',unit:'s'}},forms:{emf:'N*dPhi/dt',N:'emf*dt/dPhi',dPhi:'emf*dt/N',dt:'N*dPhi/emf'},ex:{unknown:'emf',vals:{N:100,dPhi:0.02,dt:0.05}},note:'The emf is the rate of change of the flux linked with the coil. The minus sign of Lenz says the induced current opposes the change; this solver gives the size.',vis:faraday},
 {name:'Magnetic flux: Φ = B A',law:'Phi = B*A',vars:{Phi:{label:'Magnetic flux',unit:'Wb'},B:{label:'Magnetic field',unit:'T'},A:{label:'Area of the loop',unit:'m²'}},forms:{Phi:'B*A',B:'Phi/A',A:'Phi/B'},ex:{unknown:'Phi',vals:{B:0.5,A:0.04}},note:'The field is at right angles to the loop. If it is tilted, only the part at right angles counts.',vis:flux},
 {name:'Motional emf: emf = B l v',law:'emf = B*l*v',vars:{emf:{label:'Induced emf',unit:'V'},B:{label:'Magnetic field',unit:'T'},l:{label:'Length of the moving conductor',unit:'m'},v:{label:'Speed (at right angles to B and to the rod)',unit:'m/s'}},forms:{emf:'B*l*v',B:'emf/(l*v)',l:'emf/(B*v)',v:'emf/(B*l)'},ex:{unknown:'emf',vals:{B:0.5,l:0.3,v:2}},note:'In time dt the rod sweeps an area l v dt, so the flux changes by B l v dt.',vis:rodE},
 {name:'Induced current: I = emf / R',law:'I = emf/R',vars:{I:{label:'Current',unit:'A'},emf:{label:'Induced emf',unit:'V'},R:{label:'Resistance of the circuit',unit:'ohm'}},forms:{I:'emf/R',emf:'I*R',R:'emf/I'},ex:{unknown:'I',vals:{emf:0.3,R:2}},note:'Ohm law applied to the circuit that carries the induced emf.',vis:rodE},
 {name:'Self-induction: emf = L ΔI / Δt',law:'emf = L*dI/dt',vars:{emf:{label:'Self-induced emf (size)',unit:'V'},L:{label:'Inductance',unit:'H'},dI:{label:'Change of current',unit:'A'},dt:{label:'Time taken',unit:'s'}},forms:{emf:'L*dI/dt',L:'emf*dt/dI',dI:'emf*dt/L',dt:'L*dI/emf'},ex:{unknown:'emf',vals:{L:0.5,dI:2,dt:0.01}},note:'A coil opposes any change of its own current. The henry is one volt per ampere per second.',vis:selfv},
 {name:'Inductance of a long solenoid: L = μ0 N² A / ℓ',law:'L = mu0*N^2*A/len',consts:{mu0},constUnits:{mu0:'T·m/A'},vars:{L:{label:'Inductance',unit:'H'},N:{label:'Number of turns',unit:''},A:{label:'Cross-section area',unit:'m²'},len:{label:'Length of the solenoid',unit:'m'}},forms:{L:'mu0*N^2*A/len',N:'sqrt(L*len/(mu0*A))',A:'L*len/(mu0*N^2)',len:'mu0*N^2*A/L'},ex:{unknown:'L',vals:{N:500,A:0.0004,len:0.25}},note:'Valid for a long coil with an air core. Doubling the turns makes four times the inductance.',vis:(c,W,H,t,V)=>coilVis(c,W,H,t,V,'L')},
 {name:'Energy stored in an inductor: U = ½ L I²',law:'U = 0.5*L*I^2',vars:{U:{label:'Energy',unit:'J'},L:{label:'Inductance',unit:'H'},I:{label:'Current',unit:'A'}},forms:{U:'0.5*L*I^2',L:'2*U/I^2',I:'sqrt(2*U/L)'},ex:{unknown:'U',vals:{L:0.5,I:2}},note:'The energy is stored in the magnetic field of the coil.',vis:(c,W,H,t,V)=>coilVis(c,W,H,t,V,'U')},
 {name:'Ideal transformer: Vs / Vp = Ns / Np',law:'Vs = Vp*Ns/Np',vars:{Vs:{label:'Secondary voltage',unit:'V'},Vp:{label:'Primary voltage',unit:'V'},Ns:{label:'Secondary turns',unit:''},Np:{label:'Primary turns',unit:''}},forms:{Vs:'Vp*Ns/Np',Vp:'Vs*Np/Ns',Ns:'Vs*Np/Vp',Np:'Vp*Ns/Vs'},ex:{unknown:'Vs',vals:{Vp:220,Ns:100,Np:1000}},note:'An ideal transformer has no losses. The same changing flux links both coils, so the voltages are in the ratio of the turns.',vis:trans},
 {name:'Peak emf of a generator: emf = N B A ω',law:'emf = N*B*A*w',vars:{emf:{label:'Peak emf',unit:'V'},N:{label:'Number of turns',unit:''},B:{label:'Magnetic field',unit:'T'},A:{label:'Area of the coil',unit:'m²'},w:{label:'Angular speed',unit:'rad/s'}},forms:{emf:'N*B*A*w',N:'emf/(B*A*w)',B:'emf/(N*A*w)',A:'emf/(N*B*w)',w:'emf/(N*B*A)'},ex:{unknown:'emf',vals:{N:100,B:0.2,A:0.02,w:314.16}},note:'A coil turning in a field has flux N B A cos(w t), so the emf is N B A w sin(w t). Example: w = 314.16 rad/s is 50 turns per second.',vis:sine}
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,M=window.IND;
function table(){const b=window.INDLAB;if(!b)return;const S=b.S;
 if(S.mode==='mag'){const pk=M.peakMag(S.N,S.f),pn=M.peakMagNum(S.N,S.f),z=0.05,fa=M.flux(z),fd=M.fluxDisk(z);
  $('p1note').innerHTML='<b>Magnet and coil on screen: N = '+S.N+' turns, coil radius 3 cm, magnet swinging &plusmn;12 cm along the axis at '+S.f+' Hz.</b> The magnet is treated as a point magnetic dipole of moment 1 A&middot;m&sup2; (about a 1 cm neodymium cube; this is an assumption of the model, and it is only good when the magnet is not far smaller than its distance to the coil). The flux through one turn is &Phi; = &mu;0 m a&sup2; / (2 (a&sup2; + z&sup2;)^(3/2)). The emf is &minus;N d&Phi;/dt, which is &minus;N (d&Phi;/dz)(dz/dt): large when the magnet moves fast through the region where the flux changes most, and zero when the magnet stops at the end of its swing or sits exactly at the centre.';
  $('p1tab').innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>check</b></td><td><b>formula</b></td><td><b>independent</b></td></tr><tr><td>peak emf (mV)</td><td>'+F(pk*1e3)+'</td><td>'+F(pn*1e3)+'</td></tr><tr><td>flux, one turn, z = 5 cm (nWb)</td><td>'+F(fa*1e9)+'</td><td>'+F(fd*1e9)+'</td></tr></table><p>Peak emf: analytic d&Phi;/dz against a numerical slope of the flux over time. Flux: the closed form against adding up the dipole field B<sub>z</sub> over the area of the coil. Both pairs agree to about six digits.</p>';}
 else{const r=M.rod(S.B,S.v);
  const dPhi=S.B*M.lr*S.v*1e-3,emfNum=dPhi/1e-3;
  $('p1note').innerHTML='<b>Rod on rails: B = '+S.B+' T, rail spacing l = 0.30 m, speed v = '+S.v+' m/s, circuit resistance R = 2 ohm.</b> In a time dt the rod sweeps an area l v dt, so the flux grows by B l v dt and the emf is B l v = '+S.B+' &times; 0.30 &times; '+S.v+' = '+F(r.emf)+' V. The current is I = emf / R = '+F(r.I)+' A. The current in the rod feels the magnetic force F = B I l = '+F(r.F)+' N, pointing against the motion (Lenz). To keep the speed constant you must push with that same force.';
  $('p1tab').innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>value</b></td></tr><tr><td>emf from d&Phi;/dt (V)</td><td>'+F(emfNum)+'</td></tr><tr><td>emf from B l v (V)</td><td>'+F(r.emf)+'</td></tr><tr><td>electrical power emf &times; I (W)</td><td>'+F(r.P)+'</td></tr><tr><td>mechanical power F &times; v (W)</td><td>'+F(r.Pm)+'</td></tr></table><p>The work you do pushing the rod equals the electrical energy produced: '+(Math.abs(r.P-r.Pm)<1e-12?'the two powers are equal, so energy is conserved.':'MISMATCH')+'</p>';}}
function solved(){const r=M.rod(0.5,2),f0=M.flux(0.06),f1=M.flux(0),N=100,dt=0.1,em=N*(f1-f0)/dt;
 $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: rod on rails (motional emf)</h3><p><b>Given:</b> B = 0.5 T, rail spacing l = 0.30 m, rod speed v = 2 m/s, circuit resistance R = 2 ohm.</p><p><b>Find:</b> the emf, the current, the force that opposes the motion and the power.</p><div class="law">emf = B l v = 0.5 &times; 0.30 &times; 2 = <b>'+F(r.emf)+' V</b></div><div class="law">I = emf / R = '+F(r.emf)+' / 2 = <b>'+F(r.I)+' A</b></div><div class="law">F = B I l = 0.5 &times; '+F(r.I)+' &times; 0.30 = <b>'+F(r.F)+' N</b></div><div class="law">P = emf &times; I = <b>'+F(r.P)+' W</b> and F v = '+F(r.F)+' &times; 2 = <b>'+F(r.Pm)+' W</b></div><p>The two powers are equal: the push you give is turned entirely into electrical energy.</p><div class="row"><button class="pill" id="sp1go">Show it in 3D</button></div>';
 $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: magnet moved towards a coil (Faraday)</h3><p><b>Given:</b> a coil of N = 100 turns and radius 3 cm. A magnet of dipole moment 1 A&middot;m&sup2; on the axis moves from 6 cm away to the centre of the coil in 0.10 s.</p><p><b>Find:</b> the flux through one turn before and after, and the average emf.</p><div class="law">&Phi;(z) = &mu;0 m a&sup2; / (2 (a&sup2; + z&sup2;)^(3/2))</div><div class="law">&Phi;(0.06 m) = <b>'+F(f0*1e6)+' &mu;Wb</b>, &Phi;(0) = <b>'+F(f1*1e6)+' &mu;Wb</b></div><div class="law">average emf = N &Delta;&Phi; / &Delta;t = 100 &times; '+F((f1-f0)*1e6)+' &mu;Wb / 0.10 s = <b>'+F(em*1e3)+' mV</b></div><p>The magnitude is N &Delta;&Phi; / &Delta;t. By Lenz&apos;s law the current makes a field that opposes the increase, so it repels the approaching magnet. The emf at one instant can be much larger than this average.</p><div class="row"><button class="pill" id="sp2go">Show it in 3D</button></div>';
 const set=(id,o,v)=>{$(id).value=v;$(o).textContent=v;};
 $('sp1go').onclick=()=>{const m=window.INDLAB;m.S.v=2;m.S.B=0.5;set('rV','oV',2);set('rB','oB',0.5);m.setMode('rod');$('lab').classList.remove('open');};
 $('sp2go').onclick=()=>{const m=window.INDLAB;m.S.N=100;set('rN','oN',100);m.setMode('mag');$('lab').classList.remove('open');};}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.IND_EQS);}});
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
