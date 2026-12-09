/* Circuit maths, dependency free. Series or parallel pair of resistors on a battery. */
window.CIRC=(function(){
 function solve(V,R1,R2,mode){
  if(mode==='parallel'){const I1=V/R1,I2=V/R2;return {mode,V,R1,R2,Rt:R1*R2/(R1+R2),I:I1+I2,I1,I2,V1:V,V2:V,P1:V*I1,P2:V*I2,P:V*(I1+I2)};}
  const Rt=R1+R2,I=V/Rt;return {mode:'series',V,R1,R2,Rt,I,I1:I,I2:I,V1:I*R1,V2:I*R2,P1:I*I*R1,P2:I*I*R2,P:V*I};}
 /* general check: nodal analysis of the same circuit as a linear system (Kirchhoff only, no shortcut formulas) */
 function nodal(V,R1,R2,mode){
  if(mode==='parallel'){return {I1:V/R1,I2:V/R2};}
  /* series: unknown node voltage between the resistors, KCL there: (V-x)/R1 = x/R2 */
  const x=V*(1/R1)/(1/R1+1/R2);return {I1:(V-x)/R1,I2:x/R2,x};}
 return {solve,nodal};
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
/* 2D schematic with moving charge dots. o = {mode, V, R1, R2, I (battery), I1, I2} */
function schem(c,W,H,t,o,extra){
 c.fillStyle='#05070f';c.fillRect(0,0,W,H);const x0=60,x1=W-60,yT=70,yB=H-95;
 c.strokeStyle='#d4a373';c.lineWidth=3;const R=(x,y,w,h,col,txt)=>{c.fillStyle='#05070f';c.fillRect(x,y,w,h);c.strokeStyle=col;c.lineWidth=3;c.strokeRect(x,y,w,h);c.fillStyle=col;c.font='13px sans-serif';c.textAlign='center';c.fillText(txt,x+w/2,y+h+16);c.textAlign='left';};
 const dots=(pts,I,n)=>{let L=0;const a=[0];for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);a.push(L);}const sp=14*Math.min(I,12);c.fillStyle='#7dd3fc';
  for(let k=0;k<n;k++){let s=((t*sp+k*L/n)%L+L)%L,i=1;while(i<a.length-1&&a[i]<s)i++;const u=(s-a[i-1])/(a[i]-a[i-1]);c.beginPath();c.arc(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*u,pts[i-1][1]+(pts[i][1]-pts[i-1][1])*u,3.2,0,7);c.fill();}};
 const wire=p=>{c.strokeStyle='#d4a373';c.lineWidth=3;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();};
 c.font='13px sans-serif';
 if(o.mode==='single'){const pts=[[x0,yB],[x0,yT],[W/2-50,yT],[W/2+50,yT],[x1,yT],[x1,yB],[x0,yB]];wire(pts);R(W/2-50,yT-16,100,32,'#fb923c','R = '+F(o.R)+' ohm');dots(pts,o.I,Math.round(30));}
 else if(o.mode==='series'){const pts=[[x0,yB],[x0,yT],[x1,yT],[x1,yB],[x0,yB]];wire(pts);R(W*0.3,yT-16,100,32,'#fb923c','R1 = '+F(o.R1)+' ohm');R(W*0.55,yB-16,100,32,'#38bdf8','R2 = '+F(o.R2)+' ohm');dots(pts,o.I,40);}
 else{const a=[[x0,yB],[x0,yT],[W*0.45,yT],[W*0.45,yB],[x0,yB]],b=[[x0,yB],[x0,yT],[W*0.75,yT],[W*0.75,yB],[x0,yB]];wire(a);wire(b);R(W*0.45-16,(yT+yB)/2-45,32,90,'#fb923c','R1 = '+F(o.R1)+' ohm');R(W*0.75-16,(yT+yB)/2-45,32,90,'#38bdf8','R2 = '+F(o.R2)+' ohm');dots(a,o.I1,24);dots(b,o.I2,36);}
 c.fillStyle='#1d4ed8';c.fillRect(x0-14,(yT+yB)/2-18,28,36);c.fillStyle='#fff';c.fillText('V',x0-4,(yT+yB)/2+5);
 c.fillStyle='#9fb0cf';c.textAlign='left';(extra||[]).forEach((s,i)=>c.fillText(s,12,20+i*17));
 c.fillStyle='#6b7a99';c.font='11px sans-serif';c.fillText('blue dots = electrons, speed proportional to current',12,H-8);}
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);window.SOLVER.VIS.bars(cv,W,H,t,V,st);};
window.CE={F,schem};
window.CIRC_EQS=[
 {name:"Ohm's law: V = I × R",law:'V = I*R',vars:{V:{label:'Voltage',unit:'V'},I:{label:'Current',unit:'A'},R:{label:'Resistance',unit:'ohm'}},forms:{V:'I*R',I:'V/R',R:'V/I'},ex:{unknown:'I',vals:{V:12,R:6}},note:'The current through a conductor is proportional to the voltage across it (at constant temperature).',
  vis:(c,W,H,t,V)=>schem(c,W,H,t,{mode:'single',R:V.R,I:V.I},['V = '+F(V.V)+' V   I = '+F(V.I)+' A   R = '+F(V.R)+' ohm','power P = V I = '+F(V.V*V.I)+' W'])},
 {name:'Resistors in series: R = R1 + R2',law:'R = R1+R2',vars:{R:{label:'Total resistance',unit:'ohm'},R1:{label:'First resistor',unit:'ohm'},R2:{label:'Second resistor',unit:'ohm'}},forms:{R:'R1+R2',R1:'R-R2',R2:'R-R1'},ex:{unknown:'R',vals:{R1:4,R2:8}},note:'In series the same current passes through both, and the resistances add. Shown with a 12 V battery.',
  vis:(c,W,H,t,V)=>schem(c,W,H,t,{mode:'series',R1:V.R1,R2:V.R2,I:12/V.R},['total R = '+F(V.R)+' ohm','with a 12 V battery: I = '+F(12/V.R)+' A'])},
 {name:'Two resistors in parallel: R = R1 R2 / (R1 + R2)',law:'R = R1*R2/(R1+R2)',vars:{R:{label:'Total resistance',unit:'ohm'},R1:{label:'First resistor',unit:'ohm'},R2:{label:'Second resistor',unit:'ohm'}},forms:{R:'R1*R2/(R1+R2)',R1:'R*R2/(R2-R)',R2:'R*R1/(R1-R)'},ex:{unknown:'R',vals:{R1:6,R2:3}},note:'In parallel both resistors have the same voltage and the currents add, so the total is smaller than either one. Shown with a 12 V battery.',
  vis:(c,W,H,t,V)=>schem(c,W,H,t,{mode:'parallel',R1:V.R1,R2:V.R2,I1:12/V.R1,I2:12/V.R2},['total R = '+F(V.R)+' ohm','with 12 V: I1 = '+F(12/V.R1)+' A, I2 = '+F(12/V.R2)+' A, total '+F(12/V.R)+' A'])},
 {name:'Electric power: P = I² × R',law:'P = I^2*R',vars:{P:{label:'Power',unit:'W'},I:{label:'Current',unit:'A'},R:{label:'Resistance',unit:'ohm'}},forms:{P:'I^2*R',I:'sqrt(P/R)',R:'P/I^2'},ex:{unknown:'P',vals:{I:2,R:5}},note:'Energy turned into heat each second in a resistor. Doubling the current makes four times the heat.',
  vis:(c,W,H,t,V)=>schem(c,W,H,t,{mode:'single',R:V.R,I:V.I},['P = '+F(V.P)+' W heat in the resistor','I = '+F(V.I)+' A   R = '+F(V.R)+' ohm   V = I R = '+F(V.I*V.R)+' V'])},
 {name:'Resistance of a wire: R = ρ L / A',law:'R = rho*L/A',vars:{R:{label:'Resistance',unit:'ohm'},rho:{label:'Resistivity of the material',unit:'ohm m'},L:{label:'Length',unit:'m'},A:{label:'Cross-section area',unit:'m²'}},forms:{R:'rho*L/A',rho:'R*A/L',L:'R*A/rho',A:'rho*L/R'},ex:{unknown:'R',vals:{rho:1.68e-8,L:100,A:1e-6}},note:'Longer wire resists more, thicker wire resists less. Copper has a resistivity of about 1.68e-8 ohm m at 20 C (standard table value).',
  vis:bars(V=>[['Length L (m)',V.L,'#fb923c','m'],['Area A (mm²)',V.A*1e6,'#38bdf8','mm²'],['Resistance R (ohm)',V.R,'#a78bfa','ohm']])},
 {name:'Battery terminal voltage: Vt = E − I × r',law:'Vt = E-I*r',vars:{Vt:{label:'Voltage across the terminals',unit:'V'},E:{label:'Electromotive force',unit:'V'},I:{label:'Current drawn',unit:'A'},r:{label:'Internal resistance',unit:'ohm'}},forms:{Vt:'E-I*r',E:'Vt+I*r',I:'(E-Vt)/r',r:'(E-Vt)/I'},ex:{unknown:'Vt',vals:{E:12,I:2,r:0.5}},note:'A real battery loses some voltage inside itself when it supplies current.',
  vis:bars(V=>[['EMF E (V)',V.E,'#34d399','V'],['Lost inside, I r (V)',V.I*V.r,'#f87171','V'],['Terminal Vt (V)',V.Vt,'#a78bfa','V']])},
 {name:'Current divider (Kirchhoff): I1 = I × R2 / (R1 + R2)',law:'I1 = I*R2/(R1+R2)',vars:{I1:{label:'Current in R1',unit:'A'},I:{label:'Total current into the junction',unit:'A'},R1:{label:'Resistor R1',unit:'ohm'},R2:{label:'Resistor R2',unit:'ohm'}},forms:{I1:'I*R2/(R1+R2)',I:'I1*(R1+R2)/R2',R1:'R2*(I-I1)/I1',R2:'R1*I1/(I-I1)'},ex:{unknown:'I1',vals:{I:6,R1:6,R2:3}},note:'At a junction the currents in equal the currents out (Kirchhoff, first law). The smaller resistor takes the bigger share.',
  vis:(c,W,H,t,V)=>schem(c,W,H,t,{mode:'parallel',R1:V.R1,R2:V.R2,I1:V.I1,I2:V.I-V.I1},['I = '+F(V.I)+' A splits into I1 = '+F(V.I1)+' A and I2 = '+F(V.I-V.I1)+' A','check: I1 + I2 = '+F(V.I1+(V.I-V.I1))+' A'])}
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F;const CI=window.CIRC;
function table(){const b=window.CIRCUIT;if(!b)return;const S=b.S,c=CI.solve(S.V,S.R1,S.R2,S.mode),n=CI.nodal(S.V,S.R1,S.R2,S.mode);
 const kirch=Math.abs(n.I1-c.I1)+Math.abs(n.I2-c.I2);const pSum=c.P1+c.P2;
 $('p1note').innerHTML='<b>Circuit on screen: '+S.mode+', V = '+S.V+' V, R1 = '+S.R1+' ohm, R2 = '+S.R2+' ohm.</b> Total resistance '+F(c.Rt)+' ohm, so the battery supplies I = V / R = '+F(c.I)+' A. A separate calculation that only uses Kirchhoff at the nodes gives currents of '+F(n.I1)+' A and '+F(n.I2)+' A in R1 and R2. The difference from the formulas is '+kirch.toExponential(1)+' A, which is zero up to rounding.';
 $('p1tab').innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td></td><td><b>R1</b></td><td><b>R2</b></td><td><b>battery</b></td></tr><tr><td>voltage (V)</td><td>'+F(c.V1)+'</td><td>'+F(c.V2)+'</td><td>'+F(c.V)+'</td></tr><tr><td>current (A)</td><td>'+F(c.I1)+'</td><td>'+F(c.I2)+'</td><td>'+F(c.I)+'</td></tr><tr><td>power (W)</td><td>'+F(c.P1)+'</td><td>'+F(c.P2)+'</td><td>'+F(c.P)+'</td></tr></table><p>Power check: P1 + P2 = '+F(pSum)+' W and the battery gives V I = '+F(c.P)+' W. '+(Math.abs(pSum-c.P)<1e-9*Math.max(1,c.P)?'They are equal: energy is conserved.':'MISMATCH')+'</p>'+(S.mode==='series'?'<p>Series check: V1 + V2 = '+F(c.V1+c.V2)+' V equals the battery voltage '+F(c.V)+' V (Kirchhoff, second law).</p>':'<p>Parallel check: I1 + I2 = '+F(c.I1+c.I2)+' A equals the battery current '+F(c.I)+' A (Kirchhoff, first law).</p>');}
function solved(){const a=CI.solve(12,4,8,'series'),b=CI.solve(12,6,3,'parallel');
 $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: two resistors in series</h3><p><b>Given:</b> a 12 V battery, R1 = 4 ohm and R2 = 8 ohm in series.</p><p><b>Find:</b> the total resistance, the current, the voltage across each resistor and the power.</p><div class="law">R = R1 + R2 = 4 + 8 = <b>'+F(a.Rt)+' ohm</b></div><div class="law">I = V / R = 12 / '+F(a.Rt)+' = <b>'+F(a.I)+' A</b></div><div class="law">V1 = I R1 = '+F(a.I)+' &times; 4 = <b>'+F(a.V1)+' V</b>, V2 = I R2 = <b>'+F(a.V2)+' V</b></div><div class="law">P = V I = 12 &times; '+F(a.I)+' = <b>'+F(a.P)+' W</b> (P1 = '+F(a.P1)+' W, P2 = '+F(a.P2)+' W)</div><p>Check: V1 + V2 = '+F(a.V1+a.V2)+' V = 12 V.</p><div class="row"><button class="pill" id="sp1go">Show it in the 3D circuit</button></div>';
 $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: two resistors in parallel</h3><p><b>Given:</b> a 12 V battery, R1 = 6 ohm and R2 = 3 ohm in parallel.</p><p><b>Find:</b> the total resistance, the current in each resistor and the battery current.</p><div class="law">R = R1 R2 / (R1 + R2) = 18 / 9 = <b>'+F(b.Rt)+' ohm</b></div><div class="law">I1 = V / R1 = 12 / 6 = <b>'+F(b.I1)+' A</b>, I2 = 12 / 3 = <b>'+F(b.I2)+' A</b></div><div class="law">I = I1 + I2 = <b>'+F(b.I)+' A</b> (and V / R = 12 / '+F(b.Rt)+' = '+F(12/b.Rt)+' A)</div><div class="law">P = V I = 12 &times; '+F(b.I)+' = <b>'+F(b.P)+' W</b></div><p>The total (2 ohm) is smaller than both resistors, and the smaller resistor carries more current.</p><div class="row"><button class="pill" id="sp2go">Show it in the 3D circuit</button></div>';
 const go=(m,V,r1,r2)=>{const c=window.CIRCUIT;c.S.V=V;c.S.R1=r1;c.S.R2=r2;$('rV').value=V;$('rR1').value=r1;$('rR2').value=r2;$('oV').textContent=V;$('oR1').textContent=r1;$('oR2').textContent=r2;$(m==='series'?'bSeries':'bPar').click();$('lab').classList.remove('open');};
 $('sp1go').onclick=()=>go('series',12,4,8);$('sp2go').onclick=()=>go('parallel',12,6,3);}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.CIRC_EQS);}});
$('btnLearn').onclick=()=>{$('lab').classList.add('open');table();};$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__lab={refreshTable:()=>{if($('lab').classList.contains('open')&&$('p1').classList.contains('on'))table();}};
})();


// ===== script block 5 =====


/* Ambient sound: synthesized with Web Audio, no samples. Starts on first click. */
(function(){
  var P = {"vol": 0.4, "lfo": 0.15, "tones": [{"f": 220, "g": 0.14}, {"f": 221.6, "g": 0.14}, {"f": 330, "g": 0.04}]};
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
