/* Electronics core, SI units. Constants: e = 1.602176634e-19 C and kB = 1.380649e-23 J/K (exact, SI 2019).
   Assumed model values, stated on the page: diode saturation current Is = 1e-14 A, ideality factor 1 (a small silicon diode),
   T = 300 K, silicon Vbe = 0.7 V, transistor circuit Vcc = 9 V, Rc = 1 kOhm, saturation Vce = 0.2 V. */
window.EL=(function(){
 const e=1.602176634e-19,kB=1.380649e-23,T=300,Vt=kB*T/e,Is=1e-14,nd=1,Vcc=9,Rc=1000,Vsat=0.2,Vbe=0.7;
 const diodeI=V=>Is*(Math.exp(V/(nd*Vt))-1);
 const diodeV=I=>nd*Vt*Math.log(I/Is+1);
 const icSat=(Vcc-Vsat)/Rc;
 const transistor=(IbA,beta)=>{const act=beta*IbA;if(IbA<=0)return {Ic:0,Vce:Vcc,region:'cutoff'};if(act>=icSat)return {Ic:icSat,Vce:Vsat,region:'saturation'};return {Ic:act,Vce:Vcc-act*Rc,region:'active'};};
 const gates=['AND','OR','NAND','NOR','XOR'];
 const gate=(g,a,b)=>{switch(g){case 0:return a&b;case 1:return a|b;case 2:return 1-(a&b);case 3:return 1-(a|b);default:return a^b;}};
 /* independent check by De Morgan / Boolean algebra */
 const gate2=(g,a,b)=>{switch(g){case 0:return 1-((1-a)|(1-b));case 1:return 1-((1-a)&(1-b));case 2:return (1-a)|(1-b);case 3:return (1-a)&(1-b);default:return (a&(1-b))|((1-a)&b);}};
 const fullWaveAvg=Vm=>{let s=0;const N=100000;for(let i=0;i<N;i++)s+=Math.abs(Math.sin(2*Math.PI*(i+.5)/N));return Vm*s/N;};
 return {e,kB,T,Vt,Is,nd,Vcc,Rc,Vsat,Vbe,diodeI,diodeV,icSat,transistor,gates,gate,gate2,fullWaveAvg};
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
const L=window.EL;
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const iv=(c,W,H,t,V0,title)=>{A(c,W,H);const x0=40,x1=W-20,y0=H-30,y1=34,Vmin=-0.4,Vmax=0.8,Imax=5e-3;const X=v=>x0+(x1-x0)*(v-Vmin)/(Vmax-Vmin),Y=i=>y0-(y0-y1)*Math.min(i,Imax*1.1)/Imax;
 c.strokeStyle='#475569';c.beginPath();c.moveTo(X(0),y1);c.lineTo(X(0),y0);c.moveTo(x0,Y(0));c.lineTo(x1,Y(0));c.stroke();
 c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();for(let i=0;i<=200;i++){const v=Vmin+(Vmax-Vmin)*i/200,y=Y(Math.max(L.diodeI(v),-1e-4));i?c.lineTo(X(v),y):c.moveTo(X(v),y);}c.stroke();
 if(V0!==undefined){const i=L.diodeI(V0);c.fillStyle='#fbbf24';c.beginPath();c.arc(X(V0),Y(i),6,0,7);c.fill();T(c,'V = '+F(V0)+' V, I = '+F(i*1e3)+' mA',X(V0)-120,Y(i)-10,'#fbbf24');}
 T(c,title||'diode I-V curve (assumed Is = 1e-14 A, 300 K)',12,18,'#fbbf24');T(c,'voltage 0.4 V reverse to 0.8 V forward',12,H-8);};
const vD=(c,W,H,t,V)=>iv(c,W,H,t,V.V||0.65);
const vVt=(c,W,H,t,V)=>iv(c,W,H,t,0.65,'thermal voltage Vt = kT/e sets the scale of the diode curve');
const vR=(c,W,H,t,V)=>{iv(c,W,H,t,0.7,'resistor in series: the diode drops about 0.7 V, the rest is across R');};
const tr=(c,W,H,t,IbA,beta,title)=>{A(c,W,H);const x0=50,x1=W-20,y0=H-30,y1=34,Ibmax=100e-6,Imax=L.icSat*1.2e3;const X=b=>x0+(x1-x0)*b/Ibmax,Y=i=>y0-(y0-y1)*i/Imax;
 c.strokeStyle='#475569';c.beginPath();c.moveTo(x0,y1);c.lineTo(x0,y0);c.lineTo(x1,y0);c.stroke();
 c.strokeStyle='#4ade80';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const b=Ibmax*i/100,r=L.transistor(b,beta);i?c.lineTo(X(b),Y(r.Ic*1e3)):c.moveTo(X(b),Y(r.Ic*1e3));}c.stroke();
 const r=L.transistor(IbA,beta);c.fillStyle='#fbbf24';c.beginPath();c.arc(X(IbA),Y(r.Ic*1e3),6,0,7);c.fill();
 T(c,title||('Ic against Ib, now '+r.region),12,18,'#fbbf24');T(c,'Ib 0 to 100 microamps',12,H-8);};
const vIc=(c,W,H,t,V)=>tr(c,W,H,t,V.Ib||20e-6,V.beta||100);
const vWave=(c,W,H,t,V)=>{A(c,W,H);const Vm=V.Vm||10,x0=30,x1=W-20,my=H/2+10,sc=(H/2-40)/Math.max(Vm,1e-9);c.strokeStyle='#475569';c.beginPath();c.moveTo(x0,my);c.lineTo(x1,my);c.stroke();
 c.strokeStyle='#64748b';c.beginPath();for(let i=0;i<=200;i++){const x=x0+(x1-x0)*i/200,y=my-Vm*sc*Math.sin(4*Math.PI*i/200);i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 c.strokeStyle='#f87171';c.lineWidth=2;c.beginPath();for(let i=0;i<=200;i++){const x=x0+(x1-x0)*i/200,y=my-Vm*sc*Math.abs(Math.sin(4*Math.PI*i/200));i?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();
 const avg=2*Vm/Math.PI;c.setLineDash([5,5]);c.strokeStyle='#fbbf24';c.beginPath();c.moveTo(x0,my-avg*sc);c.lineTo(x1,my-avg*sc);c.stroke();c.setLineDash([]);
 T(c,'full-wave rectifier: grey = input, red = output, dashed = average 2Vm/pi = '+F(avg)+' V',12,18,'#fbbf24');};
const vLoad=(c,W,H,t,V)=>{A(c,W,H);const Vcc=V.Vcc||9,Rc=V.Rc||1000,Ic=V.Ic||0.002,x0=50,x1=W-20,y0=H-30,y1=34,Im=Vcc/Rc;const X=v=>x0+(x1-x0)*v/Vcc,Y=i=>y0-(y0-y1)*i/Im;
 c.strokeStyle='#475569';c.beginPath();c.moveTo(x0,y1);c.lineTo(x0,y0);c.lineTo(x1,y0);c.stroke();c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();c.moveTo(X(0),Y(Im));c.lineTo(X(Vcc),Y(0));c.stroke();
 const vce=Vcc-Ic*Rc;c.fillStyle='#fbbf24';c.beginPath();c.arc(X(vce),Y(Ic),6,0,7);c.fill();T(c,'load line Vce = Vcc - Ic Rc; operating point Ic = '+F(Ic*1e3)+' mA, Vce = '+F(vce)+' V',12,18,'#fbbf24');T(c,'Vce 0 to Vcc',12,H-8);};
const vG=(c,W,H,t,V)=>{A(c,W,H);const n=Math.max(1,Math.round(V.n||2)),rows=Math.pow(2,n);T(c,'truth table of '+n+' input'+(n>1?'s':'')+': '+rows+' rows (every combination of 0 and 1)',12,18,'#fbbf24');
 for(let r=0;r<Math.min(rows,16);r++){const y=44+r*Math.min(14,(H-60)/Math.min(rows,16));let s='';for(let k=n-1;k>=0&&k>=n-6;k--)s+=((r>>k)&1)+' ';T(c,s,20,y,'#cbd5e1');}};
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
const dc={eu:Math.E,Is:L.Is,nd:L.nd,Vt:L.Vt},du={eu:'',Is:'A',nd:'',Vt:'V'};
window.__gfx={iv,tr};window.__shim={clearRect(){}};
window.EL_EQS=[
 eq('Diode (Shockley): I = Is (e^(V / (n Vt)) − 1)','I = Is*(eu^(V/(nd*Vt))-1)',{I:{label:'Diode current',unit:'A'},V:{label:'Voltage across the diode',unit:'V'}},{I:'Is*(eu^(V/(nd*Vt))-1)',V:'nd*Vt*ln(I/Is+1)'},{unknown:'I',vals:{V:0.65}},'Is = 10^-14 A and n = 1 are assumed values for a small silicon diode (real diodes differ). Forward, the current grows about 10 times for every extra 60 mV; reverse, it is only about Is. The diode curve is not a straight line, so Ohm\'s law does not apply to it.',vD,{consts:dc,constUnits:du}),
 eq('Thermal voltage: Vt = k T / e','Vt = kB*T',{Vt:{label:'Thermal voltage',unit:'V'},T:{label:'Temperature',unit:'K'}},{Vt:'kB*T',T:'Vt/kB'},{unknown:'Vt',vals:{T:300}},'k / e = 8.617333 x 10^-5 V/K (exact SI values). At 300 K, Vt = 25.85 mV.',vVt,{consts:{kB:L.kB/L.e},constUnits:{kB:'V/K'}}),
 eq('Resistor in series with a diode: I = (Vs − Vd) / R','I = (Vs-Vd)/R',{I:{label:'Current',unit:'A'},Vs:{label:'Supply voltage',unit:'V'},Vd:{label:'Diode forward drop',unit:'V'},R:{label:'Resistance',unit:'Ω'}},{I:'(Vs-Vd)/R',Vs:'Vd+I*R',R:'(Vs-Vd)/I',Vd:'Vs-I*R'},{unknown:'I',vals:{Vs:5,Vd:0.7,R:430}},'A conducting silicon diode drops about 0.7 V (an approximation; the exact drop depends on the current). 5 V across 430 ohm gives 10 mA.',vR),
 eq('Transistor current gain: Ic = β Ib','Ic = beta*Ib',{Ic:{label:'Collector current',unit:'A'},beta:{label:'Current gain β',unit:''},Ib:{label:'Base current',unit:'A'}},{Ic:'beta*Ib',Ib:'Ic/beta',beta:'Ic/Ib'},{unknown:'Ic',vals:{beta:100,Ib:20e-6}},'A small base current controls a β times larger collector current while the transistor is in the active region. Once it reaches the saturation limit the collector current cannot grow any more.',vIc),
 eq('Emitter current: Ie = Ib + Ic = (β + 1) Ib','Ie = (beta+1)*Ib',{Ie:{label:'Emitter current',unit:'A'},beta:{label:'Current gain β',unit:''},Ib:{label:'Base current',unit:'A'}},{Ie:'(beta+1)*Ib',Ib:'Ie/(beta+1)',beta:'Ie/Ib-1'},{unknown:'Ie',vals:{beta:100,Ib:20e-6}},'All the current that goes into the transistor leaves by the emitter (Kirchhoff\'s current law): Ie = Ib + Ic.',vIc),
 eq('Collector circuit: Vce = Vcc − Ic Rc','Vce = Vcc-Ic*Rc',{Vce:{label:'Collector-emitter voltage',unit:'V'},Vcc:{label:'Supply voltage',unit:'V'},Ic:{label:'Collector current',unit:'A'},Rc:{label:'Collector resistor',unit:'Ω'}},{Vce:'Vcc-Ic*Rc',Ic:'(Vcc-Vce)/Rc',Rc:'(Vcc-Vce)/Ic',Vcc:'Vce+Ic*Rc'},{unknown:'Vce',vals:{Vcc:9,Ic:0.002,Rc:1000}},'Kirchhoff\'s voltage law around the collector loop. With Vcc = 9 V and Rc = 1 kΩ the collector current cannot exceed about 8.8 mA, because Vce cannot go below about 0.2 V (saturation).',vLoad),
 eq('Base resistor: Rb = (Vin − Vbe) / Ib','Rb = (Vin-Vbe)/Ib',{Rb:{label:'Base resistor',unit:'Ω'},Vin:{label:'Input voltage',unit:'V'},Vbe:{label:'Base-emitter drop',unit:'V'},Ib:{label:'Base current',unit:'A'}},{Rb:'(Vin-Vbe)/Ib',Ib:'(Vin-Vbe)/Rb',Vin:'Vbe+Ib*Rb'},{unknown:'Rb',vals:{Vin:5,Vbe:0.7,Ib:20e-6}},'The base-emitter junction is a diode, so it drops about 0.7 V (silicon, approximate). 5 V and 20 microamps need about 215 kΩ.',vIc),
 eq('Amplifier voltage gain (small signal): |Av| = Ic Rc / Vt','Av = Ic*Rc/Vt',{Av:{label:'Voltage gain (size)',unit:''},Ic:{label:'Collector current',unit:'A'},Rc:{label:'Collector resistor',unit:'Ω'}},{Av:'Ic*Rc/Vt',Ic:'Av*Vt/Rc',Rc:'Av*Vt/Ic'},{unknown:'Av',vals:{Ic:0.001,Rc:4700}},'For a common-emitter stage with no emitter resistor and no load, ideal small-signal model: gm = Ic / Vt and the gain is -gm Rc (the minus sign means the output is upside down). 1 mA and 4.7 kΩ give a gain of about 182.',vLoad,{consts:{Vt:L.Vt},constUnits:{Vt:'V'}}),
 eq('Full-wave rectifier: Vdc = 2 Vm / π','Vdc = 2*Vm/pi',{Vdc:{label:'Average output voltage',unit:'V'},Vm:{label:'Peak input voltage',unit:'V'}},{Vdc:'2*Vm/pi',Vm:'Vdc*pi/2'},{unknown:'Vdc',vals:{Vm:10}},'Ideal diodes, no voltage drop, the average of |sin| over a cycle is 2/π = 0.6366. A half-wave rectifier gives Vm/π.',vWave),
 eq('Rows in a truth table: N = 2^n','N = 2^n',{N:{label:'Number of rows',unit:''},n:{label:'Number of inputs',unit:''}},{N:'2^n',n:'ln(N)/ln(2)'},{unknown:'N',vals:{n:3}},'Each input can be 0 or 1, so n inputs give 2^n combinations. A 3-input gate has 8 rows.',vG)
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,P=window.LA;
function table(){const b=window.ELLAB;if(!b)return;const S=b.S,L=window.EL;
 const tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 const I=L.diodeI(S.V),r=L.transistor(S.Ib*1e-6,S.beta),g=L.gate(S.g,S.a,S.b),g2=L.gate2(S.g,S.a,S.b);
 $('p1note').innerHTML='<b>On screen.</b> Diode at '+S.V+' V: current '+F(I*1e3)+' mA ('+(S.V>0.5?'conducting':S.V>0?'barely conducting':'blocking, only the tiny leakage current')+'). Transistor with Ib = '+S.Ib+' microamps and beta = '+S.beta+': Ic = '+F(r.Ic*1e3)+' mA, Vce = '+F(r.Vce)+' V, '+r.region+'. Gate '+L.gates[S.g]+' with A = '+S.a+', B = '+S.b+': output '+g+'.';
 $('p1tab').innerHTML=tb([['diode voltage (V): given vs recomputed from the current, n Vt ln(I/Is + 1)',S.V,L.diodeV(I)],['thermal voltage (V): kT/e vs the 25.85 mV quoted value',L.Vt,0.02585],['emitter current (mA): (beta+1) Ib vs Ib + Ic',(S.beta+1)*S.Ib*1e-3,S.Ib*1e-3+(S.beta*S.Ib*1e-3)],['collector loop (V): Vce + Ic Rc vs Vcc',r.Vce+r.Ic*L.Rc,L.Vcc],['full-wave average of |sin| over a cycle: 2/pi vs a numerical sum of 100000 steps',2/Math.PI,L.fullWaveAvg(1)],['gate output: truth table vs Boolean algebra (De Morgan)',g,g2]])+'<p>In the transistor row the check is only exact in the active region; in saturation the collector current stops at '+F(L.icSat*1e3)+' mA, so Ic is less than beta times Ib.</p>';}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.EL_EQS);}});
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
