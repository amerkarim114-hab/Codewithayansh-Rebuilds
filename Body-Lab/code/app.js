(function(root){
/* Adult human bone counts (standard anatomy textbooks). Every total below is computed from the parts. */
const BONES=[
 {grp:'Axial',name:'Skull: cranial bones',n:8},{grp:'Axial',name:'Skull: facial bones',n:14},{grp:'Axial',name:'Ear ossicles (3 per ear)',n:6},{grp:'Axial',name:'Hyoid',n:1},
 {grp:'Axial',name:'Vertebrae (7 cervical, 12 thoracic, 5 lumbar)',n:24},{grp:'Axial',name:'Sacrum',n:1},{grp:'Axial',name:'Coccyx',n:1},
 {grp:'Axial',name:'Ribs (12 pairs)',n:24},{grp:'Axial',name:'Sternum',n:1},
 {grp:'Appendicular',name:'Clavicles',n:2},{grp:'Appendicular',name:'Scapulae',n:2},
 {grp:'Appendicular',name:'Humerus',n:2},{grp:'Appendicular',name:'Radius',n:2},{grp:'Appendicular',name:'Ulna',n:2},
 {grp:'Appendicular',name:'Carpals (8 per wrist)',n:16},{grp:'Appendicular',name:'Metacarpals',n:10},{grp:'Appendicular',name:'Finger phalanges',n:28},
 {grp:'Appendicular',name:'Hip bones',n:2},{grp:'Appendicular',name:'Femur',n:2},{grp:'Appendicular',name:'Patella',n:2},
 {grp:'Appendicular',name:'Tibia',n:2},{grp:'Appendicular',name:'Fibula',n:2},
 {grp:'Appendicular',name:'Tarsals (7 per ankle)',n:14},{grp:'Appendicular',name:'Metatarsals',n:10},{grp:'Appendicular',name:'Toe phalanges',n:28}
];
const sum=g=>BONES.filter(b=>!g||b.grp===g).reduce((a,b)=>a+b.n,0);
const DEAD=150; /* anatomical dead space, mL (standard textbook value) */
const CO=(hr,sv)=>hr*sv/1000;           /* L/min */
const VE=(vt,rr)=>vt*rr/1000;           /* L/min */
const VA=(vt,rr,vd=DEAD)=>(vt-vd)*rr/1000;
const BMI=(m,h)=>m/(h*h);
root.BIOM={BONES,sum,DEAD,CO,VE,VA,BMI};
})(typeof window!=='undefined'?window:globalThis);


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

(function(){ const VIS=window.SOLVER.VIS;
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.BIO_EQS=[
 {name:'Cardiac output: CO = HR × SV',law:'CO = HR*SV/1000',vars:{CO:{label:'Cardiac output',unit:'L/min'},HR:{label:'Heart rate',unit:'beats/min'},SV:{label:'Stroke volume',unit:'mL/beat'}},forms:{CO:'HR*SV/1000',HR:'CO*1000/SV',SV:'CO*1000/HR'},ex:{unknown:'CO',vals:{HR:72,SV:70}},note:'Blood pumped by the heart each minute. The 1000 turns mL into litres. Resting adults have a cardiac output of about 5 L/min.',vis:bars(V=>[['Heart rate (beats/min)',V.HR,'#f87171','/min'],['Stroke volume (mL)',V.SV,'#fb923c','mL'],['Cardiac output (L/min)',V.CO,'#a78bfa','L/min']])},
 {name:'Stroke volume: SV = EDV − ESV',law:'SV = EDV - ESV',vars:{SV:{label:'Stroke volume',unit:'mL'},EDV:{label:'End-diastolic volume (heart full)',unit:'mL'},ESV:{label:'End-systolic volume (left after the beat)',unit:'mL'}},forms:{SV:'EDV-ESV',EDV:'SV+ESV',ESV:'EDV-SV'},ex:{unknown:'SV',vals:{EDV:120,ESV:50}},note:'The ventricle holds EDV before the beat and still holds ESV after it. The difference leaves as one stroke.',vis:bars(V=>[['EDV (full)',V.EDV,'#60a5fa','mL'],['ESV (left)',V.ESV,'#94a3b8','mL'],['SV (ejected)',V.SV,'#f87171','mL']])},
 {name:'Ejection fraction: EF = SV / EDV × 100',law:'EF = SV/EDV*100',vars:{EF:{label:'Ejection fraction',unit:'%'},SV:{label:'Stroke volume',unit:'mL'},EDV:{label:'End-diastolic volume',unit:'mL'}},forms:{EF:'SV/EDV*100',SV:'EF*EDV/100',EDV:'SV*100/EF'},ex:{unknown:'EF',vals:{SV:70,EDV:120}},note:'The share of the blood in the full ventricle that is pushed out in one beat.',vis:bars(V=>[['EDV (mL)',V.EDV,'#60a5fa','mL'],['SV (mL)',V.SV,'#f87171','mL'],['EF (%)',V.EF,'#34d399','%']])},
 {name:'Minute ventilation: VE = VT × RR',law:'VE = VT*RR/1000',vars:{VE:{label:'Minute ventilation',unit:'L/min'},VT:{label:'Tidal volume',unit:'mL/breath'},RR:{label:'Breathing rate',unit:'breaths/min'}},forms:{VE:'VT*RR/1000',VT:'VE*1000/RR',RR:'VE*1000/VT'},ex:{unknown:'VE',vals:{VT:500,RR:12}},note:'Air moved in and out of the lungs each minute. Part of it stays in the airways and takes no part in gas exchange.',vis:bars(V=>[['Tidal volume (mL)',V.VT,'#38bdf8','mL'],['Breathing rate (/min)',V.RR,'#34d399','/min'],['Minute ventilation (L/min)',V.VE,'#a78bfa','L/min']])},
 {name:'Alveolar ventilation: VA = (VT − VD) × RR',law:'VA = (VT-VD)*RR/1000',vars:{VA:{label:'Alveolar ventilation',unit:'L/min'},VT:{label:'Tidal volume',unit:'mL'},VD:{label:'Dead space',unit:'mL'},RR:{label:'Breathing rate',unit:'breaths/min'}},forms:{VA:'(VT-VD)*RR/1000',VT:'VA*1000/RR+VD',VD:'VT-VA*1000/RR',RR:'VA*1000/(VT-VD)'},ex:{unknown:'VA',vals:{VT:500,VD:150,RR:12}},note:'Only the fresh air that reaches the alveoli counts. The anatomical dead space is about 150 mL in a resting adult (standard textbook value).',vis:bars(V=>[['Tidal volume (mL)',V.VT,'#38bdf8','mL'],['Dead space (mL)',V.VD,'#94a3b8','mL'],['Alveolar ventilation (L/min)',V.VA,'#34d399','L/min']])},
 {name:'Body mass index: BMI = m / h²',law:'BMI = m/h^2',vars:{BMI:{label:'Body mass index',unit:'kg/m²'},m:{label:'Mass',unit:'kg'},h:{label:'Height',unit:'m'}},forms:{BMI:'m/h^2',m:'BMI*h^2',h:'sqrt(m/BMI)'},ex:{unknown:'BMI',vals:{m:70,h:1.75}},note:'A screening number, not a diagnosis: it does not tell muscle from fat.',vis:bars(V=>[['Mass (kg)',V.m,'#60a5fa','kg'],['Height (m)',V.h,'#fb923c','m'],['BMI (kg/m²)',V.BMI,'#a78bfa','']])}
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const M=window.BIOM;const F=x=>(+x.toPrecision(5)).toString();
const B=()=>window.BIO;
function table(){
  const b=B();if(!b)return;const S=b.S,s=b.stats();
  $('p1note').innerHTML='<b>Current settings on the 3D body ('+(S.sex==='f'?'female':'male')+').</b> Heart rate '+S.HR+' beats/min and stroke volume '+S.SV+' mL give a cardiac output of '+s.CO.toFixed(2)+' L/min. Tidal volume '+S.VT+' mL at '+S.RR+' breaths/min gives a minute ventilation of '+s.VE.toFixed(2)+' L/min, and only '+s.VA.toFixed(2)+' L/min of it reaches the alveoli because '+M.DEAD+' mL of every breath stays in the airways.';
  const hr='<table style="width:100%;border-collapse:collapse;font-size:13px">';
  $('p1body').innerHTML=hr+'<tr><td>Blood pumped in 1 hour</td><td><b>'+F(s.CO*60)+' L</b></td></tr><tr><td>Heart beats in 1 hour</td><td><b>'+F(S.HR*60)+'</b></td></tr><tr><td>Breaths in 1 hour</td><td><b>'+F(S.RR*60)+'</b></td></tr><tr><td>Share of each breath that reaches the alveoli</td><td><b>'+F(100*(S.VT-M.DEAD)/S.VT)+' %</b></td></tr></table>';
  let h=hr,g='';for(const r of M.BONES){if(r.grp!==g){g=r.grp;h+='<tr><td colspan="2" style="padding-top:8px;color:var(--accent)"><b>'+g+' skeleton: '+M.sum(g)+'</b></td></tr>';}h+='<tr><td>'+r.name+'</td><td><b>'+r.n+'</b></td></tr>';}
  h+='<tr><td style="padding-top:8px"><b>Total</b></td><td style="padding-top:8px"><b>'+M.sum()+'</b></td></tr></table>';$('p1bones').innerHTML=h;
}
function solved(){
  const co=M.CO(72,70),cx=M.CO(150,100),ve=M.VE(500,12),va=M.VA(500,12),dsp=500-M.VA(500,12)*1000/12;
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: cardiac output</h3>'+
   '<p><b>Given:</b> at rest a heart beats 72 times a minute and ejects 70 mL each beat. During hard exercise it beats 150 times a minute and ejects 100 mL each beat.</p><p><b>Find:</b> the cardiac output at rest and in exercise, and how many times larger it becomes.</p>'+
   '<div class="law">rest: CO = HR &times; SV = 72 &times; 70 = '+F(72*70)+' mL/min = <b>'+F(co)+' L/min</b></div>'+
   '<div class="law">exercise: CO = 150 &times; 100 = '+F(150*100)+' mL/min = <b>'+F(cx)+' L/min</b></div>'+
   '<div class="law">ratio = '+F(cx)+' / '+F(co)+' = <b>'+F(cx/co)+'</b> times</div>'+
   '<p>The heart pumps about '+F(cx/co)+' times more blood. Both a faster rate and a bigger stroke contribute.</p><div class="row"><button class="pill" id="sp1go">Show it on the body</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: ventilation</h3>'+
   '<p><b>Given:</b> a resting adult breathes 500 mL per breath, 12 breaths a minute. The anatomical dead space is 150 mL.</p><p><b>Find:</b> the minute ventilation, the alveolar ventilation and the share of fresh air that reaches the alveoli.</p>'+
   '<div class="law">VE = VT &times; RR = 500 &times; 12 = '+F(500*12)+' mL/min = <b>'+F(ve)+' L/min</b></div>'+
   '<div class="law">VA = (VT &minus; VD) &times; RR = (500 &minus; 150) &times; 12 = '+F(350*12)+' mL/min = <b>'+F(va)+' L/min</b></div>'+
   '<div class="law">share = 350 / 500 = <b>'+F(100*350/500)+' %</b></div>'+
   '<p>If the same person breathes faster and shallower (250 mL at 24 breaths/min) the minute ventilation is the same '+F(M.VE(250,24))+' L/min, but VA is only '+F(M.VA(250,24))+' L/min. Deep breaths ventilate the alveoli better.</p><div class="row"><button class="pill" id="sp2go">Show it on the body</button></div>';
  const go=(hr,sv,vt,rr)=>{const b=B();b.S.HR=hr;b.S.SV=sv;b.S.VT=vt;b.S.RR=rr;b.refresh();$('lab').classList.remove('open');};
  $('sp1go').onclick=()=>go(150,100,500,12);$('sp2go').onclick=()=>go(72,70,250,24);
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.BIO_EQS);}
});
const open=()=>{$('lab').classList.add('open');table();};
$('btnLearn').onclick=open;$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={refreshTable:()=>{if($('lab').classList.contains('open')&&$('p1').classList.contains('on'))table();},solved,table};
})();
