/* AC circuit maths, dependency free, SI units. Series R-L-C circuit driven by a sine source of rms voltage Vr and frequency f.
   XL = w L, XC = 1/(w C), Z = sqrt(R^2 + (XL-XC)^2), I = V/Z (rms), tan(phi) = (XL-XC)/R, P = V I cos(phi) = I^2 R,
   f0 = 1/(2 pi sqrt(L C)), Q = w0 L / R. Phasors: VR = I R, VL = I XL, VC = I XC. */
window.AC=(function(){
 const tau=2*Math.PI;
 const XL=(f,L)=>tau*f*L, XC=(f,C)=>1/(tau*f*C);
 const Z=(R,L,C,f)=>Math.hypot(R,XL(f,L)-XC(f,C));
 const f0=(L,C)=>1/(tau*Math.sqrt(L*C));
 const sol=(P)=>{const x=XL(P.f,P.L),c=XC(P.f,P.C),z=Math.hypot(P.R,x-c),I=P.V/z,phi=Math.atan2(x-c,P.R);
  return {XL:x,XC:c,Z:z,I,phi,deg:phi*180/Math.PI,VR:I*P.R,VL:I*x,VC:I*c,P:P.V*I*Math.cos(phi),Pr:I*I*P.R,pf:Math.cos(phi),f0:f0(P.L,P.C),Q:tau*f0(P.L,P.C)*P.L/P.R};};
 /* independent check: complex impedance Z = R + j(wL - 1/(wC)) done with real and imaginary parts, current phasor I = V/Z */
 const cplx=(P)=>{const w=tau*P.f,re=P.R,im=w*P.L-1/(w*P.C),d=re*re+im*im,Ir=P.V*re/d,Ii=-P.V*im/d;return {I:Math.hypot(Ir,Ii),phi:-Math.atan2(Ii,Ir)};};
 /* independent check of the resonant frequency: scan I(f) for its maximum */
 function scanPeak(P){let best=0,bf=0;for(let f=1;f<=400;f+=0.01){const I=P.V/Z(P.R,P.L,P.C,f);if(I>best){best=I;bf=f;}}return bf;}
 const curve=(P,fa,fb,n)=>{const o=[];for(let i=0;i<=n;i++){const f=fa+(fb-fa)*i/n;o.push([f,P.V/Z(P.R,P.L,P.C,f)]);}return o;};
 return {tau,XL,XC,Z,f0,sol,cplx,scanPeak,curve};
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
window.CE={F};
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const axes=(c,W,H)=>{c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1;c.beginPath();c.moveTo(20,H/2+10);c.lineTo(W-20,H/2+10);c.stroke();};
const plot=(c,W,H,fn,col,k)=>{c.strokeStyle=col;c.lineWidth=2.5;c.beginPath();for(let i=0;i<=300;i++){const a=i/300*4*Math.PI,x=20+(W-40)*i/300,y=H/2+10-fn(a)*(H/2-50)*(k||1);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();};
const cursor=(c,W,H,t)=>{const x=20+(W-40)*((t*.25)%1);c.strokeStyle='rgba(248,113,113,.7)';c.beginPath();c.moveTo(x,30);c.lineTo(x,H-12);c.stroke();};
/* voltage and current waves, current lags the voltage by phi (phi negative: current leads) */
const waves=(c,W,H,t,phi,l1,l2,extra)=>{A(c,W,H);axes(c,W,H);plot(c,W,H,a=>Math.sin(a),'#fbbf24');plot(c,W,H,a=>Math.sin(a-phi),'#38bdf8');if(extra)extra();cursor(c,W,H,t);
 T(c,l1,12,18,'#fbbf24');T(c,l2,12,H-10,'#38bdf8');};
const lagTxt=p=>Math.abs(p)<1e-9?'in phase':(p>0?'current lags the voltage by '+F(p*180/Math.PI)+' deg':'current leads the voltage by '+F(-p*180/Math.PI)+' deg');
const vXL=(c,W,H,t,V)=>waves(c,W,H,t,Math.PI/2,'amber: voltage across the coil, XL = '+F(V.XL)+' ohm','blue: current lags the voltage by 90 deg (ideal coil)');
const vXC=(c,W,H,t,V)=>waves(c,W,H,t,-Math.PI/2,'amber: voltage across the capacitor, XC = '+F(V.XC)+' ohm','blue: current leads the voltage by 90 deg (ideal capacitor)');
const tri=(c,W,H,t,V,R,X,Zv)=>{A(c,W,H);const k=Math.min((W-120)/Math.max(R,1e-9),(H-120)/Math.max(Math.abs(X),1e-9),1e9),x0=60,y0=H/2+((X>=0)?60:-60),ph=Math.min(1,(t%5)/1.5);
 const x1=x0+R*k,y1=y0-X*k*ph;c.lineWidth=3;c.strokeStyle='#4ade80';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y0);c.stroke();c.strokeStyle='#f87171';c.beginPath();c.moveTo(x1,y0);c.lineTo(x1,y1);c.stroke();c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
 T(c,'R = '+F(R)+' ohm (green)',x0,y0+(X>=0?22:-12),'#4ade80');T(c,'X = XL - XC = '+F(X)+' ohm (red)',Math.min(x1+8,W-200),(y0+y1)/2,'#f87171');T(c,'Z = '+F(Zv)+' ohm (amber)',12,20,'#fbbf24');T(c,'phase angle = '+F(Math.atan2(X,R)*180/Math.PI)+' deg',12,40,'#9fb0cf');};
const vZ=(c,W,H,t,V)=>tri(c,W,H,t,V,V.R,V.XL-V.XC,Math.hypot(V.R,V.XL-V.XC));
const vPf=(c,W,H,t,V)=>{const phi=Math.acos(Math.min(1,V.pf||V.R/V.Z));tri(c,W,H,t,V,V.R||V.pf*V.Z,Math.sqrt(Math.max(0,(V.Z*V.Z)-(V.R*V.R))),V.Z);};
const vI=(c,W,H,t,V)=>waves(c,W,H,t,0,'amber: source voltage, rms '+F(V.V)+' V','blue: current, rms '+F(V.I)+' A (same shape, scaled by 1/Z)');
const vPow=(c,W,H,t,V)=>{const phi=Math.acos(Math.min(1,Math.max(-1,V.pf)));waves(c,W,H,t,phi,'amber: voltage','blue: current ('+lagTxt(phi)+')',()=>{plot(c,W,H,a=>Math.sin(a)*Math.sin(a-phi),'#4ade80',.7);});T(c,'green: power p = v i; average = V I cos(phi) = '+F(V.P)+' W',12,38,'#4ade80');};
const vP2=(c,W,H,t,V)=>{A(c,W,H);axes(c,W,H);plot(c,W,H,a=>Math.sin(a)*Math.sin(a),'#4ade80',1);const y=H/2+10-.5*(H/2-50);c.setLineDash([6,5]);c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(20,y);c.lineTo(W-20,y);c.stroke();c.setLineDash([]);cursor(c,W,H,t);
 T(c,'green: p = Ipeak² R sin² over time. dashed: mean = I² R = '+F(V.P)+' W',12,18,'#4ade80');T(c,'a pure resistor: all the power is turned into heat',12,H-10);};
const vRms=(c,W,H,t,V)=>{A(c,W,H);axes(c,W,H);const pk=V.V0,rm=V.Vr;plot(c,W,H,a=>Math.sin(a),'#fbbf24');const y=H/2+10-(rm/pk)*(H/2-50);c.setLineDash([6,5]);c.strokeStyle='#38bdf8';c.beginPath();c.moveTo(20,y);c.lineTo(W-20,y);c.stroke();c.setLineDash([]);cursor(c,W,H,t);
 T(c,'peak '+F(pk)+' V (amber)   rms '+F(rm)+' V (dashed): a dc source of this size gives the same heating',12,18,'#fbbf24');};
const res=(c,W,H,t,V)=>{A(c,W,H);const L=V.L,C=V.C,f0=V.f0||1/(2*Math.PI*Math.sqrt(L*C)),R=V.R||0.2*Math.sqrt(L/C),fa=f0*.3,fb=f0*1.7,n=240,pts=[];let mx=0;
 for(let i=0;i<=n;i++){const f=fa+(fb-fa)*i/n,w=2*Math.PI*f,I=1/Math.hypot(R,w*L-1/(w*C));pts.push([f,I]);mx=Math.max(mx,I);}
 const X=f=>30+(W-60)*(f-fa)/(fb-fa),Y=I=>H-45-(H-90)*I/mx;c.strokeStyle='#fbbf24';c.lineWidth=3;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(X(p[0]),Y(p[1])):c.moveTo(X(p[0]),Y(p[1])));c.stroke();
 const fp=fa+(fb-fa)*((t%6)/6);const wp=2*Math.PI*fp,Ip=1/Math.hypot(R,wp*L-1/(wp*C));c.fillStyle='#f87171';c.beginPath();c.arc(X(fp),Y(Ip),6,0,7);c.fill();
 c.setLineDash([5,5]);c.strokeStyle='#4ade80';c.beginPath();c.moveTo(X(f0),H-45);c.lineTo(X(f0),Y(mx));c.stroke();c.setLineDash([]);
 T(c,'current against frequency for a 1 V source, peak at f0 = '+F(f0)+' Hz',12,18,'#fbbf24');T(c,'drawn with R = '+F(R)+' ohm'+(V.R?'':' (0.2 of sqrt(L/C), an assumption for the picture)'),12,38);T(c,'frequency',W-80,H-24);};
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
window.AC_EQS=[
 eq('Inductive reactance: XL = 2π f L','XL = 2*pi*f*L',{XL:{label:'Inductive reactance',unit:'ohm'},f:{label:'Frequency',unit:'Hz'},L:{label:'Inductance',unit:'H'}},{XL:'2*pi*f*L',f:'XL/(2*pi*L)',L:'XL/(2*pi*f)'},{unknown:'XL',vals:{f:50,L:0.1}},'The coil opposes a changing current. Its opposition grows with frequency. In a coil the current lags the voltage by 90 degrees.',vXL),
 eq('Capacitive reactance: XC = 1 / (2π f C)','XC = 1/(2*pi*f*C)',{XC:{label:'Capacitive reactance',unit:'ohm'},f:{label:'Frequency',unit:'Hz'},C:{label:'Capacitance',unit:'F'}},{XC:'1/(2*pi*f*C)',f:'1/(2*pi*C*XC)',C:'1/(2*pi*f*XC)'},{unknown:'XC',vals:{f:50,C:0.0001}},'A capacitor passes more current at higher frequency, so its opposition falls with frequency. Enter C in farads (100 microfarad = 0.0001 F). The current leads the voltage by 90 degrees.',vXC),
 eq('Impedance of a series R-L-C circuit: Z = √(R² + (XL − XC)²)','Z = sqrt(R^2+(XL-XC)^2)',{Z:{label:'Impedance',unit:'ohm'},R:{label:'Resistance',unit:'ohm'},XL:{label:'Inductive reactance',unit:'ohm'},XC:{label:'Capacitive reactance',unit:'ohm'}},{Z:'sqrt(R^2+(XL-XC)^2)',R:'sqrt(Z^2-(XL-XC)^2)'},{unknown:'Z',vals:{R:10,XL:31.416,XC:31.831}},'Resistance and reactance add at right angles (they are 90 degrees apart), so Z is the hypotenuse of the impedance triangle. XL and XC point in opposite directions and partly cancel. For XL and XC as unknowns, find their difference first.',vZ),
 eq('Ohm law for AC: I = V / Z (rms values)','I = V/Z',{I:{label:'Current (rms)',unit:'A'},V:{label:'Source voltage (rms)',unit:'V'},Z:{label:'Impedance',unit:'ohm'}},{I:'V/Z',V:'I*Z',Z:'V/I'},{unknown:'I',vals:{V:12,Z:10.009}},'Use rms values for both V and I, which is what meters read. Peak value = rms x √2.',vI),
 eq('Power factor: cos φ = R / Z','pf = R/Z',{pf:{label:'Power factor (cos of the phase angle)',unit:''},R:{label:'Resistance',unit:'ohm'},Z:{label:'Impedance',unit:'ohm'}},{pf:'R/Z',R:'pf*Z',Z:'R/pf'},{unknown:'pf',vals:{R:10,Z:12.5}},'The cosine of the phase angle is the side next to the angle, R, over the hypotenuse, Z. A value of 1 means the circuit acts like a pure resistor. The angle is its arccos.',vPf),
 eq('Average power: P = V I cos φ','P = V*I*pf',{P:{label:'Average power',unit:'W'},V:{label:'Source voltage (rms)',unit:'V'},I:{label:'Current (rms)',unit:'A'},pf:{label:'Power factor cos φ',unit:''}},{P:'V*I*pf',V:'P/(I*pf)',I:'P/(V*pf)',pf:'P/(V*I)'},{unknown:'P',vals:{V:12,I:1.2,pf:0.8}},'Only the part of the current in phase with the voltage delivers power on average. Coils and capacitors store energy and give it back, so they use no average power.',vPow),
 eq('Power in the resistance: P = I² R','P = I^2*R',{P:{label:'Average power',unit:'W'},I:{label:'Current (rms)',unit:'A'},R:{label:'Resistance',unit:'ohm'}},{P:'I^2*R',I:'sqrt(P/R)',R:'P/I^2'},{unknown:'P',vals:{I:1.2,R:10}},'In a series R-L-C circuit all the average power is turned into heat in R, so this gives the same answer as V I cos φ.',vP2),
 eq('Resonant frequency: f0 = 1 / (2π √(L C))','f0 = 1/(2*pi*sqrt(L*C))',{f0:{label:'Resonant frequency',unit:'Hz'},L:{label:'Inductance',unit:'H'},C:{label:'Capacitance',unit:'F'}},{f0:'1/(2*pi*sqrt(L*C))',L:'1/((2*pi*f0)^2*C)',C:'1/((2*pi*f0)^2*L)'},{unknown:'f0',vals:{L:0.1,C:0.0001}},'At f0, XL = XC, they cancel, Z = R is the smallest it can be and the current is the largest. This is how a radio tunes to a station. Enter C in farads.',res),
 eq('Quality factor at resonance: Q = 2π f0 L / R','Q = 2*pi*f0*L/R',{Q:{label:'Quality factor',unit:''},f0:{label:'Resonant frequency',unit:'Hz'},L:{label:'Inductance',unit:'H'},R:{label:'Resistance',unit:'ohm'}},{Q:'2*pi*f0*L/R',f0:'Q*R/(2*pi*L)',L:'Q*R/(2*pi*f0)',R:'2*pi*f0*L/Q'},{unknown:'Q',vals:{f0:50.33,L:0.1,R:10}},'A large Q means a sharp resonance peak. At resonance the voltage across the coil (or the capacitor) is Q times the source voltage.',res),
 eq('Peak and rms voltage: V0 = Vrms √2','V0 = Vr*sqrt(2)',{V0:{label:'Peak voltage',unit:'V'},Vr:{label:'rms voltage',unit:'V'}},{V0:'Vr*sqrt(2)',Vr:'V0/sqrt(2)'},{unknown:'V0',vals:{Vr:220}},'The rms value of a sine is its peak divided by √2. The mains 220 V is an rms value, so its peak is about 311 V.',vRms)
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,M=window.AC;
function table(){const b=window.ACLAB;if(!b)return;const S=b.S,P={V:S.V,R:S.R,L:S.L,C:S.C,f:S.f},s=M.sol(P),cx=M.cplx(P),pk=M.scanPeak(P),tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 $('p1note').innerHTML='<b>On screen: source '+F(S.V)+' V rms at '+S.f+' Hz, R = '+S.R+' ohm, L = '+S.L+' H, C = '+S.C*1e6+' microfarad.</b> XL = 2&pi;fL = '+F(s.XL)+' ohm and XC = 1/(2&pi;fC) = '+F(s.XC)+' ohm. Their difference is '+F(s.XL-s.XC)+' ohm, so the circuit is '+(Math.abs(s.XL-s.XC)<0.02*s.Z?'almost exactly at resonance: the coil and the capacitor cancel and Z is close to R.':(s.XL>s.XC?'inductive: the current lags the voltage.':'capacitive: the current leads the voltage.'))+' Z = '+F(s.Z)+' ohm, I = V/Z = '+F(s.I)+' A, phase angle '+F(s.deg)+' deg, power factor '+F(s.pf)+'. The voltages across the parts are VR = '+F(s.VR)+' V, VL = '+F(s.VL)+' V, VC = '+F(s.VC)+' V; they are not in phase, so they do not add up to V by simple addition (VL and VC can each be larger than V). The source is assumed ideal and the coil and capacitor ideal (no resistance of their own).';
 $('p1tab').innerHTML=tb([['impedance Z (ohm), formula vs complex number',s.Z,P.V/cx.I],['current I (A), V/Z vs complex number',s.I,cx.I],['phase angle (deg), atan vs complex',s.deg,cx.phi*180/Math.PI],['VR&sup2; + (VL&minus;VC)&sup2; vs V&sup2; (V&sup2;)',s.VR*s.VR+Math.pow(s.VL-s.VC,2),P.V*P.V],['power V I cos&phi; vs I&sup2;R (W)',s.P,s.Pr],['resonant f0 (Hz), formula vs scan of I(f)',s.f0,pk]])+'<p>The complex-number check treats the circuit as Z = R + j(&omega;L &minus; 1/&omega;C). The scan looks for the frequency of largest current in steps of 0.01 Hz, so it agrees with the formula to that step.</p>';}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.AC_EQS);}});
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
