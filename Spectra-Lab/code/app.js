/* Hydrogen atom in the Bohr model, dependency free, SI units. Constants (CODATA 2018, NIST):
   Rydberg constant for infinite nuclear mass Rinf = 10973731.568160 1/m, electron mass me = 9.1093837015e-31 kg,
   proton mass mp = 1.67262192369e-27 kg, h, e, c exact, Bohr radius a0 = 5.29177210903e-11 m, fine structure alpha = 7.2973525693e-3.
   Hydrogen (finite nuclear mass): RH = Rinf / (1 + me/mp).  Wavelengths are in vacuum.
   Levels: E_n = - h c RH / n^2.  Line: 1/lambda = RH (1/nf^2 - 1/ni^2). Orbit: r_n = n^2 a0, v_n = alpha c / n (infinite mass values). */
window.SP=(function(){
 const h=6.62607015e-34,e=1.602176634e-19,c=299792458,me=9.1093837015e-31,mp=1.67262192369e-27,Rinf=10973731.568160,a0=5.29177210903e-11,alpha=7.2973525693e-3;
 const RH=Rinf/(1+me/mp),EH=h*c*RH/e; /* eV, ground state binding energy of hydrogen */
 const En=n=>-EH/(n*n);
 const lamNm=(ni,nf)=>1e9/(RH*(1/(nf*nf)-1/(ni*ni)));
 const dE=(ni,nf)=>En(ni)-En(nf);
 const rn=n=>n*n*a0, vn=n=>alpha*c/n;
 const name=nf=>({1:'Lyman (ultraviolet)',2:'Balmer (mostly visible)',3:'Paschen (infrared)',4:'Brackett (infrared)',5:'Pfund (infrared)'}[nf]||'series of nf = '+nf);
 const limit=nf=>1e9*nf*nf/RH;
 const lines=n=>n*(n-1)/2;
 /* independent check: energy from the difference of the two levels vs h c / lambda */
 const dE2=(ni,nf)=>h*c/(lamNm(ni,nf)*1e-9)/e;
 /* independent check of the series limit: the line from a very high level approaches it */
 const nearLimit=nf=>lamNm(100000,nf);
 /* Bohr quantisation check: the orbit holds exactly n de Broglie wavelengths, 2 pi r = n h / (me v) (infinite mass values) */
 const dbCheck=n=>2*Math.PI*rn(n)/(h/(me*vn(n)));
 const hue=l=>{const Q=[[380,275],[440,240],[490,185],[510,130],[580,60],[645,0],[780,0]];for(let i=1;i<Q.length;i++)if(l<=Q[i][0]){const a=Q[i-1],b=Q[i];return a[1]+(b[1]-a[1])*(l-a[0])/(b[0]-a[0]);}return 0;};
 const colorHex=l=>{if(l<380)return '#c4b5fd';if(l>780)return '#f87171';return 'hsl('+hue(l)+',100%,'+(l>700?'45%':'55%')+')';};
 return {colorHex,h,e,c,me,mp,Rinf,RH,EH,a0,alpha,En,lamNm,dE,dE2,rn,vn,name,limit,lines,nearLimit,dbCheck};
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
const P=window.SP;window.CE={F};
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const colour=l=>P.colorHex(l);
/* energy level diagram with one transition */
const levels=(c,W,H,t,ni,nf,lam)=>{A(c,W,H);const x0=60,x1=W-60,y0=H-30,y1=30,N=6,Y=n=>y0-(y0-y1)*(P.En(n)-P.En(1))/(0-P.En(1));
 for(let n=1;n<=N;n++){c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=2;c.beginPath();c.moveTo(x0,Y(n));c.lineTo(x1,Y(n));c.stroke();T(c,'n = '+n+'  ('+F(P.En(n))+' eV)',x1-150,Y(n)+16,'#9fb0cf');}
 c.strokeStyle='rgba(255,255,255,.5)';c.beginPath();c.moveTo(x0,Y(1000));c.lineTo(x1,Y(1000));c.stroke();T(c,'free electron, 0 eV',x1-150,Y(1000)+16,'#9fb0cf');
 if(ni&&nf&&ni>nf){const ph=Math.min(1,(t%4)/1.5),xm=(x0+x1)/2;c.strokeStyle=colour(lam);c.lineWidth=4;c.beginPath();c.moveTo(xm,Y(ni));c.lineTo(xm,Y(ni)+(Y(nf)-Y(ni))*ph);c.stroke();
  c.fillStyle='#e8eefc';c.beginPath();c.arc(xm,Y(ni)+(Y(nf)-Y(ni))*ph,6,0,7);c.fill();T(c,'n = '+ni+' to n = '+nf+': photon of '+F(lam)+' nm, '+F(P.dE(ni,nf))+' eV',12,18,colour(lam));}};
const vLine=(c,W,H,t,V)=>{const ni=V.ni||3,nf=V.nf||2;levels(c,W,H,t,ni,nf,P.lamNm(ni,nf));};
const vE=(c,W,H,t,V)=>{const ni=V.ni||3,nf=V.nf||2;levels(c,W,H,t,ni,nf,P.lamNm(ni,nf));};
const vLev=(c,W,H,t,V)=>{const n=V.n||V.nf||2;levels(c,W,H,t,null,null,500);T(c,'energy of level n = '+n+' is '+F(P.En(n))+' eV',12,18,'#fbbf24');
 const x0=60,x1=W-60,y0=H-30,y1=30,Y=m=>y0-(y0-y1)*(P.En(m)-P.En(1))/(0-P.En(1));c.fillStyle='#f87171';c.beginPath();c.arc((x0+x1)/2,Y(n),7,0,7);c.fill();};
/* spectrum strip */
const vSeries=(c,W,H,t,V)=>{A(c,W,H);const nf=V.nf||2,lo=Math.log(80),hi=Math.log(2200),X=l=>30+(W-60)*(Math.log(l)-lo)/(hi-lo);
 c.fillStyle='rgba(255,255,255,.06)';c.fillRect(X(380),40,X(780)-X(380),H-110);T(c,'visible',X(520),H-52);
 for(let ni=nf+1;ni<=nf+12;ni++){const l=P.lamNm(ni,nf);c.strokeStyle=colour(l);c.lineWidth=3;c.beginPath();c.moveTo(X(l),40);c.lineTo(X(l),H-70);c.stroke();if(ni<=nf+4)T(c,F(l),X(l)-14,H-86-((ni-nf)%2)*14,colour(l));}
 c.setLineDash([5,5]);c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(X(P.limit(nf)),40);c.lineTo(X(P.limit(nf)),H-70);c.stroke();c.setLineDash([]);
 T(c,P.name(nf)+', lines in vacuum (nm); dashed = series limit '+F(P.limit(nf))+' nm',12,22,'#fbbf24');T(c,'wavelength, logarithmic scale 80 to 2200 nm',12,H-14);};
const vOrb=(c,W,H,t,V)=>{A(c,W,H);const n=V.n||1,cx=W/2,cy=H/2,sc=(H/2-30)/Math.max(n*n,4);c.fillStyle='#f87171';c.beginPath();c.arc(cx,cy,6,0,7);c.fill();
 for(let m=1;m<=Math.max(n,2);m++){c.strokeStyle=m===n?'#4ade80':'rgba(255,255,255,.2)';c.beginPath();c.arc(cx,cy,m*m*sc,0,7);c.stroke();}
 const a=t*3/(n*n*n);c.fillStyle='#38bdf8';c.beginPath();c.arc(cx+n*n*sc*Math.cos(a),cy+n*n*sc*Math.sin(a),6,0,7);c.fill();
 T(c,'orbit n = '+n+(V.r!==undefined?': radius '+F(V.r*1e9)+' nm':'')+(V.v!==undefined?', speed '+F(V.v/1e6)+' x 10^6 m/s':''),12,20,'#4ade80');T(c,'radius grows as n squared; drawn to scale',12,H-10);};
const vCount=(c,W,H,t,V)=>{A(c,W,H);const n=Math.max(2,Math.round(V.n||V.N&&(1+Math.sqrt(1+8*V.N))/2||3)),x0=60,x1=W-60,Y=m=>H-30-(H-60)*(m-1)/Math.max(n-1,1);
 for(let m=1;m<=n;m++){c.strokeStyle='rgba(255,255,255,.5)';c.beginPath();c.moveTo(x0,Y(m));c.lineTo(x1,Y(m));c.stroke();T(c,'n = '+m,10,Y(m)-4);}
 let k=0;for(let i=n;i>1;i--)for(let f=i-1;f>=1;f--){const x=x0+30+(x1-x0-60)*k/Math.max(P.lines(n)-1,1);c.strokeStyle='hsl('+(k*47)%360+',90%,60%)';c.beginPath();c.moveTo(x,Y(i));c.lineTo(x,Y(f));c.stroke();k++;}
 T(c,'an atom starting at n = '+n+' can emit '+P.lines(n)+' different lines (every pair of levels)',12,20,'#fbbf24');};
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
const K={EH:P.EH},KR={RH:P.RH};
window.SP_EQS=[
 eq('Energy of a hydrogen level: E = −13.598 / n² (eV)','E = -EH/n^2',{E:{label:'Energy of the level',unit:'eV'},n:{label:'Level number n',unit:''}},{E:'-EH/n^2',n:'sqrt(-EH/E)'},{unknown:'E',vals:{n:2}},'In the Bohr model the electron can only have these energies. The negative sign means it is bound: you must add 13.598 eV to free an electron from n = 1. EH = h c RH / e, using the Rydberg constant for hydrogen.',vLev,{consts:{EH:P.EH},constUnits:{EH:'eV'}}),
 eq('Energy of the photon emitted: ΔE = EH (1/nf² − 1/ni²)','E = EH*(1/nf^2-1/ni^2)',{E:{label:'Photon energy',unit:'eV'},ni:{label:'Starting level (higher)',unit:''},nf:{label:'Final level (lower)',unit:''}},{E:'EH*(1/nf^2-1/ni^2)',ni:'1/sqrt(1/nf^2-E/EH)',nf:'1/sqrt(1/ni^2+E/EH)'},{unknown:'E',vals:{ni:3,nf:2}},'The electron drops from ni to nf and the atom sends out one photon carrying the difference of the two level energies. Example: n = 3 to n = 2 gives 1.889 eV, the red line of hydrogen.',vE,{consts:{EH:P.EH},constUnits:{EH:'eV'}}),
 eq('Rydberg formula: λ (nm) = 10^9 / (RH (1/nf² − 1/ni²))','lam = 1e9/(RH*(1/nf^2-1/ni^2))',{lam:{label:'Wavelength of the line (vacuum)',unit:'nm'},ni:{label:'Starting level (higher)',unit:''},nf:{label:'Final level (lower)',unit:''}},{lam:'1e9/(RH*(1/nf^2-1/ni^2))',ni:'1/sqrt(1/nf^2-1e9/(RH*lam))',nf:'1/sqrt(1/ni^2+1e9/(RH*lam))'},{unknown:'lam',vals:{ni:3,nf:2}},'RH = 1.0967758 x 10^7 per metre for hydrogen. Wavelengths are in vacuum; in air they are about 0.03 % shorter, so the red Balmer line is 656.47 nm in vacuum and 656.28 nm in air.',vLine,{consts:{RH:P.RH},constUnits:{RH:'1/m'}}),
 eq('Series limit: λ∞ (nm) = 10^9 nf² / RH','lam = 1e9*nf^2/RH',{lam:{label:'Series limit wavelength',unit:'nm'},nf:{label:'Final level of the series',unit:''}},{lam:'1e9*nf^2/RH',nf:'sqrt(lam*RH/1e9)'},{unknown:'lam',vals:{nf:2}},'The lines of a series crowd together towards a limit, the shortest wavelength of the series (the electron coming from far away). The Balmer limit is 364.7 nm.',vSeries,{consts:{RH:P.RH},constUnits:{RH:'1/m'}}),
 eq('Ionisation energy from level n: E = EH / n²','E = EH/n^2',{E:{label:'Energy needed to free the electron',unit:'eV'},n:{label:'Level number n',unit:''}},{E:'EH/n^2',n:'sqrt(EH/E)'},{unknown:'E',vals:{n:1}},'The ionisation energy of hydrogen in its ground state is 13.598 eV. From n = 2 it is only a quarter of that.',vLev,{consts:{EH:P.EH},constUnits:{EH:'eV'}}),
 eq('Radius of the nth orbit: r = n² a0','r = n^2*a0',{r:{label:'Orbit radius',unit:'m'},n:{label:'Level number n',unit:''}},{r:'n^2*a0',n:'sqrt(r/a0)'},{unknown:'r',vals:{n:2}},'a0 = 5.29177 x 10^-11 m is the Bohr radius (infinite nuclear mass value). The radius grows as n squared.',(c,W,H,t,V)=>vOrb(c,W,H,t,{n:V.n,r:V.r}),{consts:{a0:P.a0},constUnits:{a0:'m'}}),
 eq('Speed in the nth orbit: v = α c / n','v = alpha*c/n',{v:{label:'Orbital speed',unit:'m/s'},n:{label:'Level number n',unit:''}},{v:'alpha*c/n',n:'alpha*c/v'},{unknown:'v',vals:{n:1}},'alpha = 1/137.036 is the fine-structure constant. In n = 1 the electron moves at about 0.73 % of the speed of light, so the non-relativistic Bohr model is a fair first approximation.',(c,W,H,t,V)=>vOrb(c,W,H,t,{n:V.n,v:V.v}),{consts:{alpha:P.alpha,c:P.c},constUnits:{alpha:'',c:'m/s'}}),
 eq('Number of lines from level n: N = n (n − 1) / 2','N = n*(n-1)/2',{N:{label:'Number of different lines',unit:''},n:{label:'Starting level n',unit:''}},{N:'n*(n-1)/2',n:'(1+sqrt(1+8*N))/2'},{unknown:'N',vals:{n:4}},'An atom excited to level n can fall to any lower level, directly or by steps, so there are n (n - 1) / 2 possible different photons (pairs of levels).',vCount),
 eq('Photon energy from wavelength: E (eV) = 1239.84 / λ (nm)','E = hc/lam',{E:{label:'Photon energy',unit:'eV'},lam:{label:'Wavelength',unit:'nm'}},{E:'hc/lam',lam:'hc/E'},{unknown:'E',vals:{lam:656.47}},'hc = 1239.84 eV nm. A 656.47 nm photon carries 1.889 eV, the same as the n = 3 to n = 2 drop.',(c,W,H,t,V)=>{levels(c,W,H,t,3,2,V.lam);},{consts:{hc:P.h*P.c/P.e*1e9},constUnits:{hc:'eV·nm'}})
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,P=window.SP;
function table(){const b=window.SPLAB;if(!b)return;const S=b.S,ni=S.ni,nf=S.nf,l=P.lamNm(ni,nf),E=P.dE(ni,nf);
 const tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 $('p1note').innerHTML='<b>On screen: the electron drops from n = '+ni+' to n = '+nf+'.</b> The levels are E<sub>'+ni+'</sub> = '+F(P.En(ni))+' eV and E<sub>'+nf+'</sub> = '+F(P.En(nf))+' eV, so the photon carries '+F(E)+' eV. Its wavelength is &lambda; = h c / &Delta;E = '+F(l)+' nm, in the '+P.name(nf)+' series'+(l>=380&&l<=780?' (this one is visible).':(l<380?' (ultraviolet, invisible to the eye).':' (infrared, invisible to the eye).'))+' The orbit radius goes from '+F(P.rn(ni)*1e9)+' nm to '+F(P.rn(nf)*1e9)+' nm. Idealisations: the Bohr model uses fixed circular orbits and ignores fine structure; the finite proton mass is included in the Rydberg constant RH but the orbit radius and speed use the infinite-mass values.';
 $('p1tab').innerHTML=tb([['&lambda; (nm), Rydberg formula vs h c / &Delta;E',l,1e9*P.h*P.c/(E*P.e)],['photon energy (eV), level difference vs h c / &lambda;',E,P.dE2(ni,nf)],['series limit (nm), formula vs line from n = 100000',P.limit(nf),P.nearLimit(nf)],['Bohr rule: circumference / de Broglie wavelength at n = '+ni,P.dbCheck(ni),ni]])+'<p>The last row is Bohr\'s quantisation rule seen as a wave: the orbit holds exactly n de Broglie wavelengths. For '+ni+' levels the atom has '+P.lines(ni)+' possible different lines.</p>';}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.SP_EQS);}});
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
