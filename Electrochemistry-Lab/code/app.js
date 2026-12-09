(function(){
const R=8.314462618,F=96485.33212;
// E0 (V, 2 d.p., textbook values), n of the ion, molar mass g/mol (IUPAC conventional/standard)
const M={Mg:{E:-2.37,n:2,M:24.305,col:0x94a3b8},Al:{E:-1.66,n:3,M:26.9815,col:0xcbd5e1},Zn:{E:-0.76,n:2,M:65.38,col:0x7dd3fc},Fe:{E:-0.44,n:2,M:55.845,col:0x9ca3af},Ni:{E:-0.25,n:2,M:58.6934,col:0xa3e635},Pb:{E:-0.13,n:2,M:207.2,col:0x64748b},Cu:{E:0.34,n:2,M:63.546,col:0xd97706},Ag:{E:0.80,n:1,M:107.8682,col:0xe5e7eb}};
const order=Object.keys(M).sort((a,b)=>M[a].E-M[b].E);
function E0cell(an,ca){return M[ca].E-M[an].E;}
function nTrans(an,ca){const a=M[an].n,b=M[ca].n;let g=a,h=b;while(h){[g,h]=[h,g%h];}return a*b/g;}
function Ecell(an,ca,Ca,Cc,T){const n=nTrans(an,ca);const qa=M[an].n,qc=M[ca].n;// Q = [anode ion]^(n/qa) / [cathode ion]^(n/qc)
 const Q=Math.pow(Ca,n/qa)/Math.pow(Cc,n/qc);return {E0:E0cell(an,ca),n,Q,E:E0cell(an,ca)-R*T/(n*F)*Math.log(Q)};}
function mass(Mm,I,t,n){return Mm*I*t/(n*F);}
window.EC={R,F,M,order,E0cell,nTrans,Ecell,mass};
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
const L=window.EC,F=L.F,R=L.R;window.CE={F:x=>(+x.toPrecision(5)).toString()};
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
const ax=(c,x0,y0,x1,y1)=>{c.strokeStyle='#475569';c.lineWidth=1;c.beginPath();c.moveTo(x0,y1);c.lineTo(x0,y0);c.lineTo(x1,y0);c.stroke();};
const vN=(c,W,H,t,V)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34,E0=V.E0||1.1,n=V.n||2,Tt=V.T||298.15;ax(c,x0,y0,x1,y1);c.strokeStyle='#4ade80';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const lq=-6+12*i/100,E=E0-R*Tt/(n*F)*lq;const y=y0-(y0-y1)*(E-(E0-0.3))/0.6;const x=x0+(x1-x0)*i/100;i?c.lineTo(x,Math.max(y1,Math.min(y0,y))):c.moveTo(x,Math.max(y1,Math.min(y0,y)));}c.stroke();T(c,'cell voltage against ln Q: E falls as Q grows, E = E0 at Q = 1',12,18,'#fbbf24');T(c,'ln Q from -6 to +6',12,H-8);};
const vE=(c,W,H,t,V)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34;ax(c,x0,y0,x1,y1);L.order.forEach((k,i)=>{const e=L.M[k].E,y=y0-(y0-y1)*(e+2.6)/3.6;c.fillStyle='#38bdf8';c.fillRect(x0+10+i*((x1-x0-20)/8),y,24,y0-y);T(c,k,x0+12+i*((x1-x0-20)/8),y0+14);});T(c,'standard potentials E0 (V), Mg -2.37 to Ag +0.80 (bar height from -2.6 V)',12,18,'#fbbf24');};
const vM=(c,W,H,t,V)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34;ax(c,x0,y0,x1,y1);c.strokeStyle='#f59e0b';c.lineWidth=2;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();T(c,'deposited mass grows in a straight line with time (m = M I t / (n F))',12,18,'#fbbf24');};
const vD=(c,W,H,t,V)=>{A(c,W,H);const x0=44,x1=W-14,y0=H-30,y1=34;ax(c,x0,y0,x1,y1);c.strokeStyle='#f87171';c.lineWidth=2;c.beginPath();for(let i=0;i<=100;i++){const E=0.5+2.5*i/100,y=y0-(y0-y1)*E/3;i?c.lineTo(x0+(x1-x0)*i/100,y):c.moveTo(x0,y);}c.stroke();T(c,'free energy dG = -n F E: a positive cell voltage gives a negative dG (spontaneous)',12,18,'#fbbf24');};
const eq=(name,law,vars,forms,ex,note,vis,extra)=>Object.assign({name,law,vars,forms,ex,note,vis},extra||{});
const FC={F,R,eu:Math.E},FU={F:'C/mol',R:'J/(mol·K)',eu:''};
window.EC_EQS=[
 eq('Standard cell voltage: E0cell = E0cathode − E0anode','Ecell = Ec - Ea',{Ecell:{label:'Cell voltage E0',unit:'V'},Ec:{label:'E0 of the cathode (reduction)',unit:'V'},Ea:{label:'E0 of the anode (oxidation)',unit:'V'}},{Ecell:'Ec-Ea',Ec:'Ecell+Ea',Ea:'Ec-Ecell'},{unknown:'Ecell',vals:{Ec:0.34,Ea:-0.76}},'Both potentials are reduction potentials from the table. The metal with the lower E0 is oxidised (anode); the other is reduced (cathode). Zn and Cu: 0.34 − (−0.76) = 1.10 V. Table values are textbook two-decimal numbers: use your own book if it differs.',vE),
 eq('Nernst equation: E = E0 − (R T / n F) ln Q','E = E0-R*T/(n*F)*ln(Q)',{E:{label:'Cell voltage E',unit:'V'},E0:{label:'Standard voltage E0',unit:'V'},T:{label:'Temperature',unit:'K'},n:{label:'Electrons transferred n',unit:''},Q:{label:'Reaction quotient Q',unit:''}},{E:'E0-R*T/(n*F)*ln(Q)',Q:'eu^((E0-E)*n*F/(R*T))',E0:'E+R*T/(n*F)*ln(Q)',T:'(E0-E)*n*F/(R*ln(Q))'},{unknown:'E',vals:{E0:1.1,T:298,n:2,Q:0.1}},'R = 8.314462618 J/(mol K) and F = 96485.33212 C/mol (NIST CODATA 2018). For Zn + Cu2+, Q = [Zn2+] / [Cu2+] (solids are left out).',vN,{consts:FC,constUnits:FU}),
 eq('Zn–Cu cell from the concentrations: E = E0 − (R T / 2F) ln([Zn2+]/[Cu2+])','E = E0-R*T/(2*F)*ln(Zn/Cu)',{E:{label:'Cell voltage E',unit:'V'},E0:{label:'E0 (1.10 V for Zn–Cu)',unit:'V'},T:{label:'Temperature',unit:'K'},Zn:{label:'[Zn2+]',unit:'mol/L'},Cu:{label:'[Cu2+]',unit:'mol/L'}},{E:'E0-R*T/(2*F)*ln(Zn/Cu)',Zn:'Cu*eu^((E0-E)*2*F/(R*T))',Cu:'Zn/eu^((E0-E)*2*F/(R*T))'},{unknown:'E',vals:{E0:1.10,T:298,Zn:0.1,Cu:1}},'Valid for the Zn | Zn2+ || Cu2+ | Cu cell. Diluting the Zn2+ side or concentrating the Cu2+ side raises the voltage.',vN,{consts:FC,constUnits:FU}),
 eq('Free energy: ΔG = −n F E','dG = -n*F*E',{dG:{label:'ΔG',unit:'J/mol'},n:{label:'Electrons n',unit:''},E:{label:'Cell voltage E',unit:'V'}},{dG:'-n*F*E',E:'-dG/(n*F)',n:'-dG/(F*E)'},{unknown:'dG',vals:{n:2,E:1.10}},'Positive E means negative ΔG: the cell works by itself. With E0 you get ΔG0.',vD,{consts:FC,constUnits:FU}),
 eq('Equilibrium constant from E0: K = e^(n F E0 / R T)','K = eu^(n*F*E0/(R*T))',{K:{label:'K',unit:''},n:{label:'Electrons n',unit:''},E0:{label:'E0',unit:'V'},T:{label:'Temperature',unit:'K'}},{K:'eu^(n*F*E0/(R*T))',E0:'R*T*ln(K)/(n*F)'},{unknown:'K',vals:{n:2,E0:0.1,T:298}},'This comes from ΔG0 = −RT ln K = −nFE0. Even a small E0 gives a very large K when n is 2 or more. Use a small E0 in the example: E0 of 1.10 V gives K above 10^37.',vN,{consts:FC,constUnits:FU}),
 eq('Faraday first law: mass deposited m = M I t / (n F)','m = M*I*t/(n*F)',{m:{label:'Mass deposited',unit:'g'},M:{label:'Molar mass',unit:'g/mol'},I:{label:'Current',unit:'A'},t:{label:'Time',unit:'s'},n:{label:'Electrons per ion n',unit:''}},{m:'M*I*t/(n*F)',t:'m*n*F/(M*I)',I:'m*n*F/(M*t)',M:'m*n*F/(I*t)'},{unknown:'m',vals:{M:63.546,I:2,t:3600,n:2}},'Copper (M = 63.546 g/mol, n = 2), 2 A for 1 hour deposits about 2.37 g. Time in seconds. Molar masses are IUPAC values (CIAAW).',vM,{consts:FC,constUnits:FU}),
 eq('Charge and moles of electrons: Q = I t, ne = I t / F','ne = I*t/F',{ne:{label:'Moles of electrons',unit:'mol'},I:{label:'Current',unit:'A'},t:{label:'Time',unit:'s'}},{ne:'I*t/F',t:'ne*F/I',I:'ne*F/t'},{unknown:'ne',vals:{I:2,t:3600}},'One mole of electrons carries F = 96485.33212 coulombs. The charge that passes is Q = I t.',vM,{consts:FC,constUnits:FU}),
 eq('Amount of metal from the charge: moles = I t / (n F)','mol = I*t/(n*F)',{mol:{label:'Moles of metal',unit:'mol'},I:{label:'Current',unit:'A'},t:{label:'Time',unit:'s'},n:{label:'Electrons per ion n',unit:''}},{mol:'I*t/(n*F)',t:'mol*n*F/I',I:'mol*n*F/t'},{unknown:'mol',vals:{I:2,t:3600,n:2}},'Multiply the moles by the molar mass to get the mass (the Faraday first law above).',vM,{consts:FC,constUnits:FU}),
 eq('Electrical work of a cell: W = n F E','W = n*F*E',{W:{label:'Maximum electrical work per mole',unit:'J/mol'},n:{label:'Electrons n',unit:''},E:{label:'Cell voltage E',unit:'V'}},{W:'n*F*E',E:'W/(n*F)'},{unknown:'W',vals:{n:2,E:1.10}},'This is the same size as −ΔG: the most useful work the reaction can give.',vD,{consts:FC,constUnits:FU})
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,P=window.LA;
function table(){const b=window.ECLAB;if(!b)return;const S=b.S,L=window.EC;
 const tb=(rows)=>'<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>quantity</b></td><td><b>formula</b></td><td><b>independent</b></td></tr>'+rows.map(r=>'<tr><td>'+r[0]+'</td><td>'+F(r[1])+'</td><td>'+F(r[2])+'</td></tr>').join('')+'</table>';
 const e=L.Ecell(S.an,S.ca,S.Ca,S.Cc,S.T),mt=L.M[S.me],tt=S.tm*60,m=L.mass(mt.M,S.I,tt,mt.n);
 const Kf=Math.exp(e.n*L.F*e.E0/(L.R*S.T)),dG=-e.n*L.F*e.E;
 $('p1note').innerHTML='<b>On screen.</b> Cell: '+S.an+' | '+S.an+' ion || '+S.ca+' ion | '+S.ca+'. E0 = '+F(e.E0)+' V, n = '+e.n+', Q = '+F(e.Q)+', so E = '+F(e.E)+' V at '+S.T+' K'+(e.E<0?' (negative: the reverse reaction is the spontaneous one; swap the metals)':'')+'. Electrolysis: '+S.I+' A of '+S.me+' for '+S.tm+' min plates '+F(m)+' g.';
 $('p1tab').innerHTML=tb([['E0 of the cell: cathode minus anode vs the table values again',L.M[S.ca].E-L.M[S.an].E,e.E0],['E from the Nernst formula vs E0 - (RT/nF) ln Q written out',e.E,e.E0-L.R*S.T/(e.n*L.F)*Math.log(e.Q)],['Q = 1 gives E = E0: E at equal concentrations vs E0',L.Ecell(S.an,S.ca,1,1,S.T).E,e.E0],['dG = -nFE vs -nFE0 + RT ln Q',dG,-e.n*L.F*e.E0+L.R*S.T*Math.log(e.Q)],['K = e^(nFE0/RT) back to E0 (volts): R T ln K / (n F) vs E0',L.R*S.T*Math.log(Kf)/(e.n*L.F),e.E0],['Faraday mass (g): M I t / (nF) vs moles x molar mass (I t / (nF)) x M',m,(S.I*tt/(mt.n*L.F))*mt.M]])+'<p>Each pair is computed by two different routes and the two columns must agree.</p>';}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.EC_EQS);}});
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
