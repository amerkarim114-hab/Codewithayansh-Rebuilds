/* Titration model: exact charge balance at 25 C. Concentrations in mol/L, volumes in mL. */
(function(root){
const KW=1e-14, KA_ACETIC=1.8e-5;
/* acid: {strong:true} or {strong:false,Ka}; Ca, Va (mL) acid; Cb base (NaOH, strong); Vb (mL) added */
function pH(acid,Ca,Va,Cb,Vb){
  const Vt=Va+Vb, na=Ca*Va/Vt, nb=Cb*Vb/Vt;
  if(acid.strong){ const c=na-nb; const h=(c+Math.sqrt(c*c+4*KW))/2; return -Math.log10(h); }
  /* weak acid HA: [Na+] + h = [A-] + Kw/h with [A-] = na*Ka/(h+Ka); solve for pH by bisection (the balance is monotonic) */
  const Ka=acid.Ka; const f=p=>{const h=Math.pow(10,-p);return nb+h-na*Ka/(h+Ka)-KW/h;};
  let lo=0,hi=14;for(let i=0;i<200;i++){const m=(lo+hi)/2;if(f(m)>0)lo=m;else hi=m;}return (lo+hi)/2;
}
const Veq=(Ca,Va,Cb)=>Ca*Va/Cb;
/* approximate textbook formulas used in the worked problems */
const approx={
  strongStart:Ca=>-Math.log10(Ca),
  weakStart:(Ka,C)=>-Math.log10(Math.sqrt(Ka*C)),
  halfEq:Ka=>-Math.log10(Ka),
  weakEq:(Ka,Ca,Va,Cb)=>{const Cs=Ca*Va/(Va+Veq(Ca,Va,Cb));const Kb=KW/Ka;const OH=Math.sqrt(Kb*Cs);return 14+Math.log10(OH);}
};
const IND={
  phph:{name:'Phenolphthalein',lo:8.2,hi:10.0,acid:[235,238,245],base:[233,30,140],acidName:'colourless',baseName:'pink'},
  mo:{name:'Methyl orange',lo:3.2,hi:4.4,acid:[226,40,40],base:[250,200,40],acidName:'red',baseName:'yellow'},
  btb:{name:'Bromothymol blue',lo:6.0,hi:7.6,acid:[245,215,50],base:[40,90,220],acidName:'yellow',baseName:'blue'}
};
function colour(ind,p){const f=Math.max(0,Math.min(1,(p-ind.lo)/(ind.hi-ind.lo)));return ind.acid.map((a,i)=>Math.round(a+(ind.base[i]-a)*f));}
root.TITR={KW,KA_ACETIC,pH,Veq,approx,IND,colour};
if(typeof module!=='undefined')module.exports=root.TITR;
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

(function(){ const VIS=window.SOLVER.VIS; const T=window.TITR;
function phbar(cv,W,H,t,p,lines){
  VIS.bg(cv,W,H);const x0=30,x1=W-30,y=H*0.42,h=34;
  for(let i=0;i<=140;i++){const pp=i/10;const f=pp/14;cv.fillStyle='hsl('+(0+f*250)+',75%,52%)';cv.fillRect(x0+(x1-x0)*i/141,y,(x1-x0)/141+1,h);}
  cv.fillStyle='#fff';cv.font='11px sans-serif';for(let k=0;k<=14;k+=2){const x=x0+(x1-x0)*k/14;cv.fillText(k,x-4,y+h+16);}
  const pc=Math.max(0,Math.min(14,p));const px=x0+(x1-x0)*pc/14;const bob=Math.sin(t*3)*2;
  cv.fillStyle='#fff';cv.beginPath();cv.moveTo(px,y-4+bob);cv.lineTo(px-8,y-18+bob);cv.lineTo(px+8,y-18+bob);cv.closePath();cv.fill();
  VIS.label(cv,'pH = '+(+p.toPrecision(4)),Math.min(W-90,Math.max(8,px-26)),y-26,'#fff');
  VIS.label(cv,'acidic',x0,y+h+34,'#ff9a9a');VIS.label(cv,'neutral 7',W/2-24,y+h+34,'#9aff9a');VIS.label(cv,'basic',x1-34,y+h+34,'#9ab8ff');
  (lines||[]).forEach((s,i)=>VIS.label(cv,s,12,H-14-14*(lines.length-1-i)));
}
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.CHEM_EQS=[
 {name:'pH of a solution: pH = −log[H⁺]',law:'pH = -ln(H)/ln(10)',vars:{pH:{label:'pH',unit:''},H:{label:'[H⁺] hydrogen ion concentration',unit:'mol/L'}},forms:{pH:'-ln(H)/ln(10)',H:'10^(-pH)'},ex:{unknown:'pH',vals:{H:0.001}},note:'ln(x)/ln(10) is the base-10 logarithm. [H⁺] = 0.001 mol/L gives pH 3.',vis:(cv,W,H,t,V)=>phbar(cv,W,H,t,V.pH,['[H+] = '+V.H+' mol/L'])},
 {name:'pH + pOH = 14 (at 25 °C)',law:'pH + pOH = 14',vars:{pH:{label:'pH',unit:''},pOH:{label:'pOH',unit:''}},forms:{pH:'14-pOH',pOH:'14-pH'},ex:{unknown:'pOH',vals:{pH:11.3}},note:'Comes from Kw = [H⁺][OH⁻] = 1.0e-14 at 25 °C. The number 14 changes with temperature.',vis:(cv,W,H,t,V)=>phbar(cv,W,H,t,V.pH,['pOH = '+(+V.pOH.toPrecision(4))])},
 {name:'Ion product of water: [H⁺][OH⁻] = 1.0×10⁻¹⁴',law:'H*OH = 1e-14',vars:{H:{label:'[H⁺]',unit:'mol/L'},OH:{label:'[OH⁻]',unit:'mol/L'}},forms:{H:'1e-14/OH',OH:'1e-14/H'},ex:{unknown:'OH',vals:{H:0.0001}},note:'Valid at 25 °C. In pure water both are 1.0e-7 mol/L.',vis:(cv,W,H,t,V)=>phbar(cv,W,H,t,-Math.log10(V.H),['[H+] = '+(+V.H.toPrecision(4))+'   [OH-] = '+(+V.OH.toPrecision(4))])},
 {name:'Neutralisation of a monoprotic acid by NaOH: Ma·Va = Mb·Vb',law:'Ma*Va = Mb*Vb',vars:{Ma:{label:'Acid concentration',unit:'mol/L'},Va:{label:'Acid volume',unit:'mL'},Mb:{label:'Base concentration',unit:'mol/L'},Vb:{label:'Base volume at equivalence',unit:'mL'}},forms:{Ma:'Mb*Vb/Va',Va:'Mb*Vb/Ma',Mb:'Ma*Va/Vb',Vb:'Ma*Va/Mb'},ex:{unknown:'Ma',vals:{Va:25,Mb:0.1,Vb:23.4}},note:'Moles of acid = moles of base at the equivalence point, 1 : 1 for HCl, CH3COOH and NaOH. Works because both volumes are in mL.',vis:bars(V=>[['Ma·Va (mmol acid)',V.Ma*V.Va,'#f87171','mmol'],['Mb·Vb (mmol base)',V.Mb*V.Vb,'#60a5fa','mmol']])},
 {name:'Weak acid, first approximation: [H⁺] = √(Ka·C)',law:'H = sqrt(Ka*C)',vars:{H:{label:'[H⁺]',unit:'mol/L'},Ka:{label:'Acid dissociation constant Ka',unit:''},C:{label:'Acid concentration',unit:'mol/L'}},forms:{H:'sqrt(Ka*C)',Ka:'H^2/C',C:'H^2/Ka'},ex:{unknown:'H',vals:{Ka:0.000018,C:0.1}},note:'Valid when the acid is only slightly dissociated (here about 1.3%). Acetic acid, Ka = 1.8e-5, 0.100 M gives [H⁺] = 1.34e-3 mol/L and pH 2.87.',vis:(cv,W,H,t,V)=>phbar(cv,W,H,t,-Math.log10(V.H),['[H+] = '+(+V.H.toPrecision(4))+' mol/L','dissociated: '+(100*V.H/V.C).toPrecision(3)+' %'])}
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const T=window.TITR;const F=x=>(+x.toPrecision(5)).toString();
const A=()=>window.ACID;
function invV(acid,Ca,Va,Cb,target){let lo=0,hi=Math.max(200,4*T.Veq(Ca,Va,Cb));for(let i=0;i<200;i++){const m=(lo+hi)/2;if(T.pH(acid,Ca,Va,Cb,m)<target)lo=m;else hi=m;}return (lo+hi)/2;}
function table(){
  const a=A();if(!a)return;const S=a.S,acid=a.acidObj(),ve=a.veq(),ind=T.IND[S.ind];
  const pt=(label,v)=>'<tr><td>'+label+'</td><td>'+v.toFixed(2)+' mL</td><td><b>'+T.pH(acid,S.Ca,S.Va,S.Cb,v).toFixed(2)+'</b></td></tr>';
  let h='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="text-align:left;opacity:.7"><th>Point</th><th>NaOH added</th><th>pH</th></tr>'+pt('Start',0);
  if(!acid.strong)h+=pt('Half-equivalence',ve/2);
  h+=pt('0.10 mL before equivalence',Math.max(0,ve-0.1))+pt('Equivalence',ve)+pt('0.10 mL after equivalence',ve+0.1)+'</table>';
  $('p1table').innerHTML=h;
  const v1=invV(acid,S.Ca,S.Va,S.Cb,ind.lo),v2=invV(acid,S.Ca,S.Va,S.Cb,ind.hi),err=Math.max(Math.abs(v1-ve),Math.abs(v2-ve));
  $('p1note').innerHTML='<b>Indicator check.</b> '+ind.name+' ('+ind.acidName+' to '+ind.baseName+', pH '+ind.lo+' to '+ind.hi+') starts to change at '+v1.toFixed(2)+' mL and has finished by '+v2.toFixed(2)+' mL. The equivalence volume is '+ve.toFixed(2)+' mL, so the largest difference is '+err.toFixed(2)+' mL. '+(err<=0.1?'That is within 0.1 mL: a good indicator for this titration.':'That is more than 0.1 mL: this indicator is a poor choice here, try another one on the bench.');
}
function solved(){
  const s={strong:true},w={strong:false,Ka:T.KA_ACETIC},Ca=0.1,Va=25,Cb=0.1;
  const nA=Ca*Va,veq=T.Veq(Ca,Va,Cb);
  const nl=nA-Cb*24.9,hh=nl/(Va+24.9);
  const Cs=nA/(Va+veq),Kb=T.KW/T.KA_ACETIC,OH=Math.sqrt(Kb*Cs);
  const p0=Math.sqrt(T.KA_ACETIC*Ca);
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: HCl with NaOH</h3>'+
   '<p><b>Given:</b> 25.00 mL of 0.100 M HCl in the flask, 0.100 M NaOH in the burette.</p><p><b>Find:</b> the equivalence volume and the pH at the start, 0.10 mL before, at and 0.10 mL after equivalence.</p>'+
   '<div class="law">V<sub>b</sub> = M<sub>a</sub>V<sub>a</sub> / M<sub>b</sub> = 0.100 &times; 25.00 / 0.100 = <b>'+F(veq)+'</b> mL</div>'+
   '<div class="law">start: pH = &minus;log 0.100 = <b>'+F(-Math.log10(Ca))+'</b></div>'+
   '<div class="law">at 24.90 mL: acid left = 2.500 &minus; 2.490 = '+F(nl)+' mmol in 49.90 mL, [H<sup>+</sup>] = '+F(hh)+' M, pH = <b>'+F(-Math.log10(hh))+'</b></div>'+
   '<div class="law">at 25.00 mL: only NaCl and water, pH = <b>'+F(T.pH(s,Ca,Va,Cb,25))+'</b>; at 25.10 mL: pH = <b>'+F(T.pH(s,Ca,Va,Cb,25.1))+'</b></div>'+
   '<p>The pH rises by more than 6 units within 0.2 mL. That jump is why one drop of indicator is enough to see the end point.</p><div class="row"><button class="pill" id="sp1go">Show it on the bench</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: acetic acid with NaOH</h3>'+
   '<p><b>Given:</b> 25.00 mL of 0.100 M CH<sub>3</sub>COOH (K<sub>a</sub> = 1.8&times;10<sup>&minus;5</sup>), titrated with 0.100 M NaOH.</p><p><b>Find:</b> the starting pH, the pH at half-equivalence and the pH at equivalence.</p>'+
   '<div class="law">start: [H<sup>+</sup>] = &radic;(K<sub>a</sub>C) = &radic;(1.8&times;10<sup>&minus;5</sup> &times; 0.100) = <b>'+p0.toExponential(3)+'</b> M, pH = <b>'+F(-Math.log10(p0))+'</b></div>'+
   '<div class="law">half-equivalence (12.50 mL): pH = pK<sub>a</sub> = <b>'+F(-Math.log10(T.KA_ACETIC))+'</b></div>'+
   '<div class="law">equivalence (25.00 mL): acetate = '+F(Cs)+' M, K<sub>b</sub> = K<sub>w</sub>/K<sub>a</sub> = '+Kb.toExponential(3)+', [OH<sup>&minus;</sup>] = &radic;(K<sub>b</sub>C) = '+OH.toExponential(3)+' M, pOH = '+F(-Math.log10(OH))+', pH = <b>'+F(14+Math.log10(OH))+'</b></div>'+
   '<p>The exact bench model gives '+F(T.pH(w,Ca,Va,Cb,0))+' at the start and '+F(T.pH(w,Ca,Va,Cb,veq))+' at equivalence. The equivalence point is above 7, so phenolphthalein (8.2 to 10.0) is the right indicator and methyl orange is not.</p><div class="row"><button class="pill" id="sp2go">Show it on the bench</button></div>';
  const go=(acid,vb)=>{const a=A();a.S.acid=acid;$('selAcid').value=acid;a.S.ind='phph';$('selInd').value='phph';a.S.Ca=0.1;a.S.Va=25;a.S.Cb=0.1;$('rCa').value=0.1;$('rVa').value=25;$('rCb').value=0.1;a.S.Vb=vb;a.refresh();$('lab').classList.remove('open');};
  $('sp1go').onclick=()=>go('hcl',24.9);$('sp2go').onclick=()=>go('hac',25);
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.CHEM_EQS);}
});
const open=()=>{$('lab').classList.add('open');table();};
$('btnLearn').onclick=open;$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={refreshTable:()=>{if($('lab').classList.contains('open')&&$('p1').classList.contains('on'))table();},solved,table};
})();
