/* Laser physics core, dependency free, SI units unless named. Constants: h, e, c exact (SI 2019), kB = 1.380649e-23 J/K exact (NIST CODATA 2018).
   Idealisations: two-level counting of atoms, equal degeneracy, ideal Gaussian beam (TEM00) in vacuum, no losses. */
window.LA=(function(){
 const h=6.62607015e-34,e=1.602176634e-19,c=299792458,kB=1.380649e-23,kBeV=kB/e;
 const hcEVnm=h*c/e*1e9;                      /* 1239.84198 eV nm */
 const Eev=lamNm=>hcEVnm/lamNm;               /* photon energy, eV */
 const Ejoule=lamNm=>h*c/(lamNm*1e-9);
 const ratio=(dEev,T)=>Math.exp(-dEev/(kBeV*T));   /* N2/N1 in thermal equilibrium */
 const photonsPerSec=(P,lamNm)=>P/Ejoule(lamNm);
 const theta=(lamNm,w0mm)=>lamNm*1e-9/(Math.PI*w0mm*1e-3);          /* half-angle divergence, rad */
 const zR=(lamNm,w0mm)=>Math.PI*Math.pow(w0mm*1e-3,2)/(lamNm*1e-9);  /* Rayleigh range, m */
 const wz=(lamNm,w0mm,z)=>w0mm*1e-3*Math.sqrt(1+Math.pow(z/zR(lamNm,w0mm),2)); /* beam radius at distance z, m */
 const wzFar=(lamNm,w0mm,z)=>theta(lamNm,w0mm)*z;                   /* far-field straight-cone value */
 const intensity=(P,w)=>P/(Math.PI*w*w);                            /* mean over the circle of radius w, W/m2 */
 const modeNo=(Lm,lamNm)=>2*Lm/(lamNm*1e-9);
 const modeSpacing=Lm=>c/(2*Lm);
 const peak=(Ej,tau)=>Ej/tau;
 const hue=l=>{const P=[[380,275],[440,240],[490,185],[510,130],[580,60],[645,0],[780,0]];for(let i=1;i<P.length;i++)if(l<=P[i][0]){const a=P[i-1],b=P[i];return a[1]+(b[1]-a[1])*(l-a[0])/(b[0]-a[0]);}return 0;};
 const colorHex=l=>{if(l<380)return '#c4b5fd';if(l>780)return '#f87171';return 'hsl('+hue(l)+',100%,'+(l>700?'45%':'55%')+')';};
 return {h,e,c,kB,kBeV,hcEVnm,Eev,Ejoule,ratio,photonsPerSec,theta,zR,wz,wzFar,intensity,modeNo,modeSpacing,peak,colorHex};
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
const L=window.LA;
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const bars=(c,W,H,t,n1,n2,title,col)=>{A(c,W,H);const tot=n1+n2,b=(W-120)/2;[[n1,'ground state N1','#64748b'],[n2,'excited state N2',col||'#f59e0b']].forEach((q,i)=>{const hh=(H-80)*q[0]/Math.max(tot,1e-300);c.fillStyle=q[2];c.fillRect(50+i*(b+20),H-40-hh,b,hh);T(c,q[1],50+i*(b+20),H-20,'#cbd5e1');});T(c,title,12,20,'#fbbf24');};
const beam=(c,W,H,t,lam,w0,zmax,title)=>{A(c,W,H);const th=L.theta(lam,w0),zr=L.zR(lam,w0),X=z=>30+(W-60)*z/zmax,wmax=Math.max(L.wz(lam,w0,zmax),w0*1e-3)*1.1,Y=w=>H/2-(H/2-40)*w/wmax;
 c.strokeStyle=L.colorHex(lam);c.lineWidth=2;[1,-1].forEach(s=>{c.beginPath();for(let i=0;i<=100;i++){const z=zmax*i/100,w=L.wz(lam,w0,z);const y=H/2+s*(H/2-40)*w/wmax;i?c.lineTo(X(z),y):c.moveTo(X(z),y);}c.stroke();});
 c.setLineDash([4,4]);c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(X(0),H/2);c.lineTo(X(zmax),H/2-(H/2-40)*th*zmax/wmax);c.stroke();c.setLineDash([]);
 T(c,title,12,18,'#fbbf24');T(c,'0 m',26,H-8);T(c,F(zmax)+' m',W-70,H-8);T(c,'divergence half-angle '+F(th*1e3)+' mrad, Rayleigh range '+F(zr)+' m',12,H-24,'#cbd5e1');};
const vE=(c,W,H,t,V)=>{const lam=V.lam||633;A(c,W,H);const x0=80,x1=W-80,y2=50,y1=H-40;
 c.strokeStyle='#cbd5e1';c.lineWidth=2;[y1,y2].forEach(y=>{c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();});T(c,'E1 (lower level)',x0,y1+16);T(c,'E2 (upper level)',x0,y2-8);
 const ph=(t%3)/3,col=L.colorHex(lam);c.strokeStyle=col;c.lineWidth=3;c.beginPath();const xm=(x0+x1)/2;for(let i=0;i<=40;i++){const yy=y2+(y1-y2)*i/40;const x=xm+10*Math.sin(i/2+t*8);i?c.lineTo(x,yy):c.moveTo(x,yy);}c.stroke();
 c.fillStyle='#e8eefc';c.beginPath();c.arc(xm-60,y2+(y1-y2)*ph,6,0,7);c.fill();T(c,'photon of '+F(lam)+' nm carries '+F(L.Eev(lam))+' eV = E2 - E1',12,18,col);};
const vN=(c,W,H,t,V)=>{const T0=V.T||300,dE=V.dE||1.96,r=L.ratio(dE,T0);bars(c,W,H,t,1,Math.max(r,1e-300),'thermal equilibrium: N2 / N1 = '+r.toExponential(2),'#f59e0b');};
const vInv=(c,W,H,t,V)=>{bars(c,W,H,t,0.3,0.7,'laser needs population inversion: N2 greater than N1','#f59e0b');};
const vM=(c,W,H,t,V)=>{A(c,W,H);const Lm=V.L||0.3,lam=V.lam||633,m=2*Lm*1e9/lam,x0=40,x1=W-40,col=L.colorHex(lam);c.fillStyle='#94a3b8';c.fillRect(x0-6,40,6,H-100);c.fillRect(x1,40,6,H-100);
 c.strokeStyle=col;c.lineWidth=2;c.beginPath();for(let i=0;i<=400;i++){const x=x0+(x1-x0)*i/400,s=Math.sin(Math.PI*Math.min(m,24)*i/400)*Math.cos(t*4);const y=H/2+s*(H/2-70);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 T(c,'standing wave between two mirrors: L = m lambda / 2'+(m>24?' (drawn with 24 loops, real m = '+F(m)+')':''),12,18,'#fbbf24');T(c,'mirror',x0-8,H-40);T(c,'mirror',x1-24,H-40);};
const vB=(c,W,H,t,V)=>beam(c,W,H,t,V.lam||633,V.w0||1,V.z||100,'Gaussian laser beam: radius against distance (dashed: straight cone)');
const vP=(c,W,H,t,V)=>{A(c,W,H);const P=V.P||0.005,w=V.w||0.5e-3,I=L.intensity(P,w);const r=Math.min(H/2-30,Math.max(6,Math.log10(Math.max(I,1))*12));const g=c.createRadialGradient(W/2,H/2,0,W/2,H/2,r);g.addColorStop(0,'#fff');g.addColorStop(.4,'#f87171');g.addColorStop(1,'rgba(248,113,113,0)');c.fillStyle=g;c.beginPath();c.arc(W/2,H/2,r,0,7);c.fill();T(c,'power '+F(P)+' W over a spot of radius '+F(w*1e3)+' mm: '+I.toExponential(2)+' W/m2',12,18,'#fbbf24');};
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
window.LA_EQS=[
 eq('Photon energy: E (eV) = hc / λ, hc = 1239.84 eV·nm','E = hc/lam',{E:{label:'Photon energy',unit:'eV'},lam:{label:'Wavelength',unit:'nm'}},{E:'hc/lam',lam:'hc/E'},{unknown:'E',vals:{lam:632.8}},'A laser photon carries the energy gap between the two levels, E = E2 - E1. A helium-neon laser (632.8 nm) gives 1.959 eV.',vE,{consts:{hc:L.hcEVnm},constUnits:{hc:'eV·nm'}}),
 eq('Photons per second: N = P λ / (h c)','N = P*lam/(h*c)',{N:{label:'Photons per second',unit:'1/s'},P:{label:'Power',unit:'W'},lam:{label:'Wavelength',unit:'m'}},{N:'P*lam/(h*c)',P:'N*h*c/lam',lam:'N*h*c/P'},{unknown:'N',vals:{P:0.005,lam:632.8e-9}},'Power is energy per second, and each photon carries h c / λ. Here the wavelength is in metres. A 5 mW helium-neon beam sends about 1.6 × 10^16 photons every second.',vP,{consts:{h:L.h,c:L.c},constUnits:{h:'J·s',c:'m/s'}}),
 eq('Thermal population ratio: N2 / N1 = e^(−ΔE / kT)','R = eu^(-dE/(kB*T))',{R:{label:'Ratio N2 / N1',unit:''},dE:{label:'Energy gap E2 − E1',unit:'eV'},T:{label:'Temperature',unit:'K'}},{R:'eu^(-dE/(kB*T))',dE:'-kB*T*ln(R)',T:'-dE/(kB*ln(R))'},{unknown:'R',vals:{dE:1.96,T:300}},'In thermal equilibrium nearly all atoms sit in the lower level, so light is absorbed, not amplified. A laser needs a pump to push N2 above N1 (population inversion). Equal degeneracy of the two levels is assumed.',vN,{consts:{eu:Math.E,kB:L.kBeV},constUnits:{eu:'',kB:'eV/K'}}),
 eq('Cavity resonance: L = m λ / 2 (m whole number of half waves)','m = 2*L/lam',{m:{label:'Number of half waves m',unit:''},L:{label:'Mirror separation',unit:'m'},lam:{label:'Wavelength',unit:'m'}},{m:'2*L/lam',L:'m*lam/2',lam:'2*L/m'},{unknown:'m',vals:{L:0.3,lam:632.8e-9}},'Only light that forms a standing wave between the two mirrors keeps building up. A 30 cm cavity holds about 948 000 half waves of 632.8 nm light.',vM),
 eq('Spacing of cavity frequencies: Δf = c / (2L)','df = c/(2*L)',{df:{label:'Frequency spacing',unit:'Hz'},L:{label:'Mirror separation',unit:'m'}},{df:'c/(2*L)',L:'c/(2*df)'},{unknown:'df',vals:{L:0.3}},'Neighbouring standing waves differ in frequency by c / 2L. For L = 0.3 m this is 500 MHz.',vM,{consts:{c:L.c},constUnits:{c:'m/s'}}),
 eq('Divergence (ideal Gaussian beam): θ = λ / (π w0)','th = lam/(pi*w0)',{th:{label:'Half-angle divergence',unit:'rad'},lam:{label:'Wavelength',unit:'m'},w0:{label:'Beam waist radius',unit:'m'}},{th:'lam/(pi*w0)',w0:'lam/(pi*th)',lam:'th*pi*w0'},{unknown:'th',vals:{lam:632.8e-9,w0:0.5e-3}},'A wider beam spreads less. This is the diffraction limit of an ideal beam; real lasers have a somewhat larger value.',vB),
 eq('Beam radius at distance z: w = w0 √(1 + (zλ / (π w0²))²)','w = w0*sqrt(1+(z*lam/(pi*w0^2))^2)',{w:{label:'Beam radius at distance z',unit:'m'},w0:{label:'Waist radius',unit:'m'},z:{label:'Distance',unit:'m'},lam:{label:'Wavelength',unit:'m'}},{w:'w0*sqrt(1+(z*lam/(pi*w0^2))^2)'},{unknown:'w',vals:{w0:0.5e-3,z:100,lam:632.8e-9}},'Close to the laser the radius stays near w0; far away it grows in a straight cone of angle λ / (π w0). A 0.5 mm waist grows to about 4 cm after 100 m. Only the radius can be found with this form.',vB),
 eq('Intensity: I = P / (π w²)','I = P/(pi*w^2)',{I:{label:'Intensity',unit:'W/m²'},P:{label:'Power',unit:'W'},w:{label:'Beam radius',unit:'m'}},{I:'P/(pi*w^2)',P:'I*pi*w^2',w:'sqrt(P/(pi*I))'},{unknown:'I',vals:{P:0.005,w:0.5e-3}},'Mean intensity over the circle of radius w. A narrow beam concentrates power: 5 mW in a 0.5 mm radius spot is about 6400 W/m², more than the sunlight on the ground.',vP),
 eq('Peak power of a pulse: P = E / τ','P = E/tau',{P:{label:'Peak power',unit:'W'},E:{label:'Pulse energy',unit:'J'},tau:{label:'Pulse duration',unit:'s'}},{P:'E/tau',E:'P*tau',tau:'E/P'},{unknown:'P',vals:{E:0.1,tau:10e-9}},'A pulsed laser stores energy and releases it in a very short time. 0.1 J in 10 ns is 10 MW.',vP)
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,P=window.LA;
function table(){const b=window.LALAB;if(!b)return;const S=b.S,lam=S.lam,L=window.LA;const E=L.Eev(lam),Ea=L.h*(L.c/(lam*1e-9))/L.e,R=L.ratio(E,300),Eb=-L.kBeV*300*Math.log(R),w=L.wz(lam,S.w0,S.z),wf=L.wzFar(lam,S.w0,S.z),m=L.modeNo(0.3,lam),Lb=Math.round(m)*lam*1e-9/2;
 const tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 const pp=S.p/100;
 $('p1note').innerHTML='<b>On screen: wavelength '+F(lam)+' nm, '+S.p+' % of the atoms excited.</b> Each photon carries E = hc/&lambda; = '+F(E)+' eV. The atoms are '+(S.p>50?'inverted (more up than down), so light passing through is amplified.':'not inverted (N2 is not above N1), so light passing through is absorbed more than it is made.')+' In thermal equilibrium at 300 K the ratio N2/N1 would be only '+R.toExponential(2)+', which is why a pump is needed. The beam of waist '+F(S.w0)+' mm has half-angle divergence '+F(L.theta(lam,S.w0)*1e3)+' mrad and radius '+F(w*1e3)+' mm after '+S.z+' m.';
 $('p1tab').innerHTML=tb([['photon energy (eV): hc/&lambda; vs h f / e',E,Ea],['energy gap (eV): direct vs from the 300 K ratio, &minus;kT ln(N2/N1)',E,Eb],['beam radius at '+S.z+' m (mm): exact vs straight cone &theta; z',w*1e3,wf*1e3],['half waves in a 0.3 m cavity: 2L/&lambda; vs the nearest whole number',m,Math.round(m)],['cavity length (m) from that whole number: m &lambda; / 2',0.3,Lb]])+'<p>The cone value only agrees with the exact radius when the distance is much larger than the Rayleigh range ('+F(L.zR(lam,S.w0))+' m here). The last row differs from 0.3 m by less than half a wavelength because m must be a whole number, which is why a real cavity is tuned to a resonance.</p>';}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.LA_EQS);}});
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
