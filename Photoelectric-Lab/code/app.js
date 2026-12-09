/* Photoelectric effect and matter waves, dependency free, SI units. Constants (CODATA 2018, NIST):
   h = 6.62607015e-34 J s, e = 1.602176634e-19 C, c = 299792458 m/s, electron mass me = 9.1093837015e-31 kg.
   Einstein: h f = phi + Kmax, Kmax = e Vs, threshold f0 = phi / h. de Broglie: lambda = h / p. */
window.PE=(function(){
 const h=6.62607015e-34,e=1.602176634e-19,c=299792458,me=9.1093837015e-31;
 const hc=h*c/e*1e9; /* eV nm */
 const Eev=lam_nm=>hc/lam_nm;                 /* photon energy in eV */
 const f_of=lam_nm=>c/(lam_nm*1e-9);
 const Kmax=(lam_nm,phi)=>Math.max(0,Eev(lam_nm)-phi); /* eV, zero below threshold */
 const lam0=phi=>hc/phi;                       /* threshold wavelength nm */
 const f0=phi=>phi*e/h;
 const vmax=K=>Math.sqrt(2*K*e/me);            /* m/s from K in eV (non relativistic) */
 const dbU=U=>h/Math.sqrt(2*me*e*U);           /* de Broglie wavelength m of an electron accelerated through U volts (non relativistic) */
 /* independent check of the threshold: scan wavelength for the point where emission starts */
 function scanThreshold(phi){let lo=100,hi=3000;for(let i=0;i<60;i++){const mid=(lo+hi)/2;(Kmax(mid,phi)>0)?lo=mid:hi=mid;}return lo;}
 /* independent check of the slope of Kmax(f): two points, slope should equal h/e */
 function slope(phi){const f1=f0(phi)*1.2,f2=f0(phi)*2;const K=(f)=>h*f/e-phi;return (K(f2)-K(f1))/(f2-f1);}
 return {h,e,c,me,hc,Eev,f_of,Kmax,lam0,f0,vmax,dbU,scanThreshold,slope};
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
const P=window.PE;window.CE={F};
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const toEV=J=>J/P.e;
/* energy bars: photon energy, work function, kinetic energy */
const bars=(c,W,H,t,items,title)=>{A(c,W,H);const mx=Math.max(...items.map(i=>i[1]),1e-9),bw=Math.min(110,(W-80)/items.length-20),top=50,base=H-50,grow=Math.min(1,(t%6)/1.2);
 items.forEach((it,i)=>{const x=40+i*((W-80)/items.length)+10,h=(base-top)*it[1]/mx*grow;c.fillStyle=it[2];c.fillRect(x,base-h,bw,h);c.fillStyle='#e8eefc';c.textAlign='center';c.font='13px sans-serif';c.fillText(F(it[1])+' eV',x+bw/2,base-h-8);T(c,it[0],x,base+20,'#9fb0cf');});
 T(c,title,12,22,'#fbbf24');};
const vEin=(c,W,H,t,V)=>{const E=V.f!==undefined?P.h*V.f/P.e:(V.lam?P.Eev(V.lam):1);const phi=V.phi,K=V.K!==undefined?V.K:E-phi;bars(c,W,H,t,[['photon energy hf',E,'#fbbf24'],['work function',phi,'#f87171'],['kinetic energy',Math.max(0,K),'#4ade80']],K<=0?'photon energy is below the work function: no electron comes out':'hf = work function + kinetic energy of the fastest electron');};
const vVs=(c,W,H,t,V)=>vEin(c,W,H,t,Object.assign({},V,{K:V.Vs}));
const vThr=(c,W,H,t,V)=>{A(c,W,H);const phi=V.phi!==undefined?V.phi:P.h*V.f0/P.e,f0=P.f0(phi),fa=0,fb=f0*2.5,x0=50,x1=W-30,y0=H-50,y1=40,ymax=P.h*fb/P.e-phi;
 const X=f=>x0+(x1-x0)*(f-fa)/(fb-fa),Y=K=>y0-(y0-y1)*K/ymax;c.strokeStyle='rgba(255,255,255,.25)';c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y0);c.moveTo(x0,y0);c.lineTo(x0,y1);c.stroke();
 c.strokeStyle='#fbbf24';c.lineWidth=3;c.beginPath();c.moveTo(X(f0),y0);c.lineTo(X(fb),Y(ymax));c.stroke();c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();c.moveTo(x0,y0);c.lineTo(X(f0),y0);c.stroke();
 const fp=f0*(0.2+2.2*((t%6)/6)),Kp=Math.max(0,P.h*fp/P.e-phi);c.fillStyle='#f87171';c.beginPath();c.arc(X(fp),Y(Kp),6,0,7);c.fill();
 T(c,'kinetic energy against frequency: a straight line of slope h/e',12,20,'#fbbf24');T(c,'threshold f0 = '+F(f0/1e12)+' THz (phi = '+F(phi)+' eV), no emission below it',12,40,'#38bdf8');T(c,'frequency',x1-60,y0+30);T(c,'K (eV)',6,y1-8);};
const vDB=(c,W,H,t,V)=>{A(c,W,H);const lam=V.lam!==undefined?V.lam:(V.U!==undefined?P.dbU(V.U):1e-10),n=Math.min(40,Math.max(2,8e-10/lam*4));
 c.strokeStyle='#4ade80';c.lineWidth=2.5;c.beginPath();for(let i=0;i<=400;i++){const x=20+(W-40)*i/400,ph=2*Math.PI*n*i/400-t*4;const y=H/2-Math.sin(ph)*(H/2-60);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 T(c,'matter wave of the electron: wavelength = '+F(lam*1e9)+' nm',12,22,'#4ade80');T(c,'the wave drawn has a fixed length; the number of crests shows how short the wavelength is',12,H-12);};
const vN=(c,W,H,t,V)=>{A(c,W,H);const N=V.N!==undefined?V.N:1e18,rate=Math.min(60,Math.max(3,Math.log10(Math.max(N,10))*3));c.fillStyle='#374151';c.fillRect(W-60,40,20,H-80);
 for(let i=0;i<rate;i++){const x=((t*140+i*(W-110)/rate*1.0)%(W-110))+20,y=50+((i*97)%(H-120));c.fillStyle='#fbbf24';c.beginPath();c.arc(x,y,4,0,7);c.fill();}
 T(c,'photons arriving each second = '+F(N)+' (each of energy hf)',12,22,'#fbbf24');T(c,'drawn dots are only a sample of the real number',12,H-12);};
const hcc=P.hc;
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
const k={h:P.h,e:P.e,c:P.c,me:P.me};
window.PE_EQS=[
 eq('Photon energy: E = h f','E = h*f',{E:{label:'Photon energy',unit:'J'},f:{label:'Frequency',unit:'Hz'}},{E:'h*f',f:'E/h'},{unknown:'E',vals:{f:7.5e14}},'Light comes in packets (photons). Each carries the energy h f. Green light of 540 nm is about 5.6 x 10^14 Hz.',(c,W,H,t,V)=>bars(c,W,H,t,[['photon energy',toEV(V.E),'#fbbf24']],'photon energy in electron-volts (1 eV = 1.602 x 10^-19 J)'),{consts:{h:P.h},constUnits:{h:'J·s'}}),
 eq('Photon energy from wavelength: E (eV) = 1239.84 / λ (nm)','E = hc/lam',{E:{label:'Photon energy',unit:'eV'},lam:{label:'Wavelength',unit:'nm'}},{E:'hc/lam',lam:'hc/E'},{unknown:'E',vals:{lam:400}},'hc = 1239.84 eV·nm comes from h c / e. Shorter wavelength means more energy per photon. 400 nm (violet) is about 3.1 eV.',(c,W,H,t,V)=>bars(c,W,H,t,[['photon energy',V.E,'#fbbf24']],'photon energy for a wavelength of '+F(V.lam)+' nm'),{consts:{hc:hcc},constUnits:{hc:'eV·nm'}}),
 eq('Wave relation: c = f λ','c = f*lam',{f:{label:'Frequency',unit:'Hz'},lam:{label:'Wavelength',unit:'m'}},{f:'c/lam',lam:'c/f'},{unknown:'f',vals:{lam:5e-7}},'The speed of light is exact: c = 299 792 458 m/s. Enter the wavelength in metres (500 nm = 5e-7 m).',(c,W,H,t,V)=>vDB(c,W,H,t,{lam:V.lam}),{consts:{c:P.c},constUnits:{c:'m/s'}}),
 eq('Einstein photoelectric equation: Kmax = h f / e − φ (in eV)','K = h*f/e-phi',{K:{label:'Maximum kinetic energy',unit:'eV'},f:{label:'Frequency of the light',unit:'Hz'},phi:{label:'Work function of the metal',unit:'eV'}},{K:'h*f/e-phi',f:'(K+phi)*e/h',phi:'h*f/e-K'},{unknown:'K',vals:{f:1e15,phi:2.1}},'Each photon gives all its energy to one electron. The electron spends phi to leave the metal and keeps the rest. A negative answer means no electron is emitted. Brightness changes the number of electrons, not their maximum energy.',vEin,{consts:{h:P.h,e:P.e},constUnits:{h:'J·s',e:'C'}}),
 eq('Stopping potential: Vs = h f / e − φ','Vs = h*f/e-phi',{Vs:{label:'Stopping potential',unit:'V'},f:{label:'Frequency of the light',unit:'Hz'},phi:{label:'Work function of the metal',unit:'eV'}},{Vs:'h*f/e-phi',f:'(Vs+phi)*e/h',phi:'h*f/e-Vs'},{unknown:'Vs',vals:{f:1e15,phi:2.1}},'The stopping potential is the reverse voltage that just stops the fastest electrons, so e Vs = Kmax. Its value in volts equals Kmax in electron-volts.',vVs,{consts:{h:P.h,e:P.e},constUnits:{h:'J·s',e:'C'}}),
 eq('Threshold frequency: f0 = φ e / h','f0 = phi*e/h',{f0:{label:'Threshold frequency',unit:'Hz'},phi:{label:'Work function',unit:'eV'}},{f0:'phi*e/h',phi:'f0*h/e'},{unknown:'f0',vals:{phi:2.1}},'Below f0 no electron is emitted, however bright the light. At f0 the electrons leave with zero kinetic energy.',vThr,{consts:{h:P.h,e:P.e},constUnits:{h:'J·s',e:'C'}}),
 eq('Threshold wavelength: λ0 (nm) = 1239.84 / φ (eV)','lam0 = hc/phi',{lam0:{label:'Threshold wavelength',unit:'nm'},phi:{label:'Work function',unit:'eV'}},{lam0:'hc/phi',phi:'hc/lam0'},{unknown:'lam0',vals:{phi:2.1}},'Light with a longer wavelength than lam0 cannot free electrons from this metal.',(c,W,H,t,V)=>vThr(c,W,H,t,{phi:V.phi}),{consts:{hc:hcc},constUnits:{hc:'eV·nm'}}),
 eq('Photons per second: N = P / (h f)','N = Pw/(h*f)',{N:{label:'Photons per second',unit:'1/s'},Pw:{label:'Power of the light beam',unit:'W'},f:{label:'Frequency',unit:'Hz'}},{N:'Pw/(h*f)',Pw:'N*h*f',f:'Pw/(N*h)'},{unknown:'N',vals:{Pw:0.001,f:5.5e14}},'A 1 mW beam of green light carries billions of billions of photons each second. Brighter light means more photons, so more electrons, not faster ones.',vN,{consts:{h:P.h},constUnits:{h:'J·s'}}),
 eq('Photon momentum: p = h / λ','p = h/lam',{p:{label:'Momentum',unit:'kg·m/s'},lam:{label:'Wavelength',unit:'m'}},{p:'h/lam',lam:'h/p'},{unknown:'p',vals:{lam:5e-7}},'A photon has no mass but has momentum h / lambda. This is why light can push on a surface.',(c,W,H,t,V)=>vDB(c,W,H,t,{lam:V.lam}),{consts:{h:P.h},constUnits:{h:'J·s'}}),
 eq('de Broglie wavelength: λ = h / (m v)','lam = h/(m*v)',{lam:{label:'Wavelength',unit:'m'},m:{label:'Mass',unit:'kg'},v:{label:'Speed',unit:'m/s'}},{lam:'h/(m*v)',m:'h/(lam*v)',v:'h/(m*lam)'},{unknown:'lam',vals:{m:9.1093837015e-31,v:1e6}},'Every moving particle has a wave. For an electron at 10^6 m/s the wavelength is about 0.73 nm, like the spacing between atoms, so electrons can be diffracted by crystals. For a ball the wavelength is far too small to see. Valid for speeds well below the speed of light.',vDB,{consts:{h:P.h},constUnits:{h:'J·s'}}),
 eq('Electron accelerated through a voltage: λ = h / √(2 m e U)','lam = h/sqrt(2*m*e*U)',{lam:{label:'Wavelength',unit:'m'},m:{label:'Mass of the particle',unit:'kg'},U:{label:'Accelerating voltage',unit:'V'}},{lam:'h/sqrt(2*m*e*U)',U:'h^2/(2*m*e*lam^2)'},{unknown:'lam',vals:{m:9.1093837015e-31,U:100}},'The electron gains kinetic energy e U, so p = √(2 m e U). A 100 V electron has a wavelength of about 0.123 nm. Valid while the speed is far below c (non relativistic).',vDB,{consts:{h:P.h,e:P.e},constUnits:{h:'J·s',e:'C'}})
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,P=window.PE;
function table(){const b=window.PELAB;if(!b)return;const S=b.S;
 const tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 if(S.mode==='pe'){const E=P.Eev(S.lam),K=P.Kmax(S.lam,S.phi),f=P.f_of(S.lam),l0=P.lam0(S.phi);
  $('p1note').innerHTML='<b>On screen: light of wavelength '+S.lam+' nm on a metal with work function '+S.phi+' eV.</b> The frequency is f = c/&lambda; = '+F(f/1e12)+' THz, so each photon carries E = h f = '+F(E)+' eV. '+(K>0?'That is more than the work function, so electrons are emitted. The fastest leave with K<sub>max</sub> = '+F(E)+' &minus; '+S.phi+' = '+F(K)+' eV (speed about '+F(P.vmax(K)/1e3)+' km/s, found with the non-relativistic K = &frac12; m v&sup2;). The stopping potential is '+F(K)+' V.':'That is less than the work function, so no electron is emitted, however bright the light. The threshold wavelength of this metal is '+F(l0)+' nm.')+' Brightness changes how many photons arrive each second, so it changes the number of electrons, not their maximum energy. Work function values differ between sources and surfaces (for example about 2.1 eV for cesium, 2.3 potassium, 4.08 aluminium, 4.7 copper; source: chemistry.msu.edu/faculty/harrison/cem483/work_functions.pdf), so the slider is a free choice.';
  $('p1tab').innerHTML=tb([['photon energy (eV), h f / e vs hc / &lambda;',P.h*f/P.e,E],['threshold &lambda;0 (nm), formula vs bisection search',l0,P.scanThreshold(S.phi)],['slope of K against f (J s / C), h/e vs two-point',P.h/P.e,P.slope(S.phi)],['energy balance: photon energy vs &phi; + K (eV)',K>0?E:E,K>0?S.phi+K:E]])+'<p>The slope of the K against f line is h/e, which is how Millikan measured Planck\'s constant. The balance row shows that the photon energy is shared between the work function and the kinetic energy (below threshold the energy simply is not enough).</p>';}
 else{const U=S.U,lam=P.dbU(U),v=Math.sqrt(2*U*P.e/P.me),lam2=P.h/(P.me*v);
  $('p1note').innerHTML='<b>On screen: an electron accelerated through '+U+' V.</b> It gains kinetic energy e U = '+U+' eV, so its momentum is p = &radic;(2 m e U) and its speed is '+F(v/1e6)+' &times; 10<sup>6</sup> m/s ('+F(v/P.c*100)+'% of the speed of light, so the non-relativistic formulas are a fair approximation; for a few hundred volts they are accurate to about a percent). Its de Broglie wavelength is &lambda; = h/p = '+F(lam*1e9)+' nm. Atoms in a crystal are about 0.1 to 0.3 nm apart, so electrons of this energy are diffracted by crystals: that is the experiment which showed matter waves exist.';
  $('p1tab').innerHTML=tb([['&lambda; (nm), h/&radic;(2meU) vs h/(m v)',lam*1e9,lam2*1e9],['p (kg m/s), from U vs m v',Math.sqrt(2*P.me*P.e*U),P.me*v],['kinetic energy (eV), &frac12; m v&sup2; vs eU',0.5*P.me*v*v/P.e,U],['&lambda; at 4 times U (nm) is half',P.dbU(4*U)*1e9,lam*1e9/2]])+'<p>Quadrupling the voltage doubles the speed and halves the wavelength.</p>';}}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.PE_EQS);}});
$('btnLearn').onclick=()=>{$('lab').classList.add('open');table();};$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__lab={refreshTable:()=>{if($('lab').classList.contains('open')&&$('p1').classList.contains('on'))table();}};
})();


// ===== script block 5 =====


/* Ambient sound: synthesized with Web Audio, no samples. Starts on first click. */
(function(){
  var P = {"vol": 0.5, "lfo": 0.06, "tones": [{"f": 55, "g": 0.22}, {"f": 82.4, "g": 0.16}, {"f": 110.5, "g": 0.07}, {"f": 164.8, "g": 0.03}], "noise": {"f": 420, "g": 0.35, "sweep": 0.04}};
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
