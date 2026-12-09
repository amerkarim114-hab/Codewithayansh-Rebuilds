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


// ===== script block 2 =====

(function(){ const VIS=window.SOLVER.VIS, fmt=window.SOLVER.fmt;
const Ry=13.605693123, hc=1239.84198, RnM=0.010973731568, a0=0.0529177210903, alpha=1/137.035999084, c=299792458;
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.ATOM_EQS=[
 {name:'Energy level: E = −Ry / n²',law:'E = -Ry/n^2',consts:{Ry},constUnits:{Ry:'eV (13.6057)'},vars:{E:{label:'Energy of level n',unit:'eV'},n:{label:'Level number n (1, 2, 3 ...)',unit:''}},forms:{E:'-Ry/n^2',n:'sqrt(-Ry/E)'},ex:{unknown:'E',vals:{n:2}},note:'Hydrogen, Bohr model. n = 1 is the ground state, E = 0 is a free electron.',vis:bars(V=>[['Level energy |E|',Math.abs(V.E),'#38bdf8','eV'],['Ionisation energy from this level',Math.abs(V.E),'#fbbf24','eV']])},
 {name:'Photon energy: ΔE = Ry (1/n_f² − 1/n_i²)',law:'dE = Ry*(1/nf^2-1/ni^2)',consts:{Ry},constUnits:{Ry:'eV (13.6057)'},vars:{dE:{label:'Photon energy emitted',unit:'eV'},nf:{label:'Final level n_f',unit:''},ni:{label:'Initial level n_i (higher)',unit:''}},forms:{dE:'Ry*(1/nf^2-1/ni^2)',ni:'1/sqrt(1/nf^2-dE/Ry)',nf:'1/sqrt(1/ni^2+dE/Ry)'},ex:{unknown:'dE',vals:{nf:2,ni:3}},note:'The electron falls from n_i to n_f and emits one photon with this energy.',vis:bars(V=>[['Photon energy',V.dE,'#fbbf24','eV'],['Ionisation energy (13.6 eV)',Ry,'#38bdf8','eV']])},
 {name:'Photon wavelength: λ = hc / E',law:'lam = hc/E',consts:{hc},constUnits:{hc:'eV·nm (1239.84)'},vars:{lam:{label:'Wavelength',unit:'nm'},E:{label:'Photon energy',unit:'eV'}},forms:{lam:'hc/E',E:'hc/lam'},ex:{unknown:'lam',vals:{E:1.8897}},note:'Visible light is about 400 nm (violet) to 700 nm (red). 1.8897 eV is the n = 3 to 2 step.',vis:bars(V=>[['Wavelength',V.lam,'#f87171','nm'],['Red edge of visible light',700,'#94a3b8','nm']])},
 {name:'Rydberg formula: 1/λ = R (1/n_f² − 1/n_i²)',law:'lam = 1/(RnM*(1/nf^2-1/ni^2))',consts:{RnM},constUnits:{RnM:'1/nm (0.0109737)'},vars:{lam:{label:'Wavelength',unit:'nm'},nf:{label:'Final level n_f',unit:''},ni:{label:'Initial level n_i (higher)',unit:''}},forms:{lam:'1/(RnM*(1/nf^2-1/ni^2))',ni:'1/sqrt(1/nf^2-1/(RnM*lam))'},ex:{unknown:'lam',vals:{nf:2,ni:3}},note:'Balmer series (n_f = 2) gives the visible lines of hydrogen. n_f = 1 is the ultraviolet Lyman series.',vis:bars(V=>[['Wavelength',V.lam,'#f87171','nm'],['Red edge of visible light',700,'#94a3b8','nm']])},
 {name:'Orbit radius: r = a₀ n²',law:'r = a0*n^2',consts:{a0},constUnits:{a0:'nm (0.0529177)'},vars:{r:{label:'Orbit radius',unit:'nm'},n:{label:'Level number n',unit:''}},forms:{r:'a0*n^2',n:'sqrt(r/a0)'},ex:{unknown:'r',vals:{n:3}},note:'a₀ is the Bohr radius, the radius of the first orbit.',vis:bars(V=>[['Radius',V.r,'#34d399','nm'],['First orbit (a₀)',a0,'#94a3b8','nm']])},
 {name:'Electron speed: v = α c / n',law:'v = alpha*c/n',consts:{alpha,c},constUnits:{alpha:'(1/137.036)',c:'m/s'},vars:{v:{label:'Electron speed',unit:'m/s'},n:{label:'Level number n',unit:''}},forms:{v:'alpha*c/n',n:'alpha*c/v'},ex:{unknown:'v',vals:{n:1}},note:'In the ground state the electron moves at about 0.73% of the speed of light.',vis:bars(V=>[['Speed',V.v,'#a78bfa','m/s'],['Speed of light / 100',c/100,'#94a3b8','m/s']])}
];})();


// ===== script block 3 =====

(function(){
const Ry=13.605693123, hc=1239.84198, a0=0.0529177210903;
const $=id=>document.getElementById(id);
const En=n=>-Ry/(n*n);
function region(l){return l<10?'X-ray':l<380?'Ultraviolet':l<=750?'Visible':'Infrared';}
function wl2rgb(l){let r=0,g=0,b=0;if(l>=380&&l<440){r=-(l-440)/60;b=1}else if(l<490){g=(l-440)/50;b=1}else if(l<510){g=1;b=-(l-510)/20}else if(l<580){r=(l-510)/70;g=1}else if(l<645){r=1;g=-(l-645)/65}else if(l<=750){r=1}
 const f=l<420?.3+.7*(l-380)/40:l>700?.3+.7*(750-l)/50:1;return 'rgb('+[r,g,b].map(v=>Math.round(255*Math.pow(Math.max(0,v)*f,.8))).join(',')+')';}
const s={i:3,f:2};
function draw1(){
  if(s.f>=s.i)s.f=s.i-1; $('s1f').value=s.f; $('s1i').value=s.i;
  $('o1i').textContent='n = '+s.i; $('o1f').textContent='n = '+s.f;
  const E=En(s.i)-En(s.f), L=hc/E;
  $('o1E').textContent=E.toFixed(4)+' eV'; $('o1L').textContent=L.toFixed(1)+' nm';
  $('o1S').textContent=s.f===1?'Lyman':s.f===2?'Balmer':s.f===3?'Paschen':'Brackett or higher'; $('o1R').textContent=region(L);
  const c=$('c1'),x=c.getContext('2d'),W=c.width,H=c.height; x.clearRect(0,0,W,H);
  const py=e=>20+(-e)/Ry*(H-60)*1; // 0 eV at top
  const Y=e=>20+(0-e)/Ry*(H-70)*0.0+ (e/ -Ry)*(H-70)*1;
  const yy=e=>20+(e/(-Ry))*(H-70); // e=0 -> 20, e=-13.6 -> H-50
  x.font='12px sans-serif';
  for(let n=1;n<=7;n++){const y=yy(En(n)); x.strokeStyle=(n===s.i||n===s.f)?'#fbbf24':'rgba(255,255,255,.35)';x.lineWidth=(n===s.i||n===s.f)?3:1.5;x.beginPath();x.moveTo(70,y);x.lineTo(W-120,y);x.stroke();if(n<=4||n===s.i||n===s.f){x.fillStyle='#96a0bd';x.fillText('n = '+n,14,y+4);x.fillText(En(n).toFixed(2)+' eV',W-112,y+4);}}
  x.strokeStyle='#96a0bd';x.setLineDash([4,4]);x.beginPath();x.moveTo(70,yy(0));x.lineTo(W-120,yy(0));x.stroke();x.setLineDash([]);x.fillStyle='#96a0bd';x.fillText('0 eV  free electron',W-120,yy(0)+4);
  const col=wl2rgb(L), ax=W/2-10;
  x.strokeStyle='#fff';x.lineWidth=2.5;x.beginPath();x.moveTo(ax,yy(En(s.i)));x.lineTo(ax,yy(En(s.f))-8);x.stroke();
  x.fillStyle='#fff';x.beginPath();x.moveTo(ax,yy(En(s.f)));x.lineTo(ax-7,yy(En(s.f))-12);x.lineTo(ax+7,yy(En(s.f))-12);x.fill();
  const pm=(yy(En(s.i))+yy(En(s.f)))/2; x.strokeStyle=(L>=380&&L<=750)?col:'#c4b5fd';x.lineWidth=3;x.beginPath();for(let k=0;k<=70;k++){const xx=ax+14+k*1.6,yv=pm+Math.sin(k*(0.55+0.3*(700/Math.max(L,100)))*0.5)*9;k?x.lineTo(xx,yv):x.moveTo(xx,yv)}x.stroke();
  x.fillStyle='#e5e7eb';x.fillText('photon '+L.toFixed(0)+' nm',ax+18,pm-16);
}
$('s1i').oninput=e=>{s.i=+e.target.value;draw1()}; $('s1f').oninput=e=>{s.f=+e.target.value;draw1()};
document.querySelectorAll('#p1 .pill').forEach(b=>b.onclick=()=>{const j=b.dataset.j.split(',');s.i=+j[0];s.f=+j[1];draw1()});
function solved(){
  const f=x=>(+x.toPrecision(5)).toString();
  const E3=En(3),E2=En(2),dE=E3-E2,L=hc/dE; const dE2=En(2)-En(1);
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: the red line of hydrogen (n = 3 to n = 2)</h3>'+
   '<p><b>Given:</b> Ry = 13.6057 eV, hc = 1239.84 eV&middot;nm.</p><p><b>Find:</b> the photon energy and wavelength.</p>'+
   '<div class="law">E<sub>3</sub> = &minus;13.6057/9 = '+f(E3)+' eV<br>E<sub>2</sub> = &minus;13.6057/4 = '+f(E2)+' eV</div>'+
   '<div class="law">&Delta;E = E<sub>3</sub> &minus; E<sub>2</sub> = <b>'+f(dE)+' eV</b> (emitted)</div>'+
   '<div class="law">&lambda; = hc / &Delta;E = 1239.84 / '+f(dE)+' = <b>'+L.toFixed(1)+' nm</b></div>'+
   '<p>That is red light, the bright red line of hydrogen (measured about 656 nm).</p><div class="row"><button class="pill" id="sp1go">Show it on the levels</button></div>';
  const I=-En(1), Ly=hc/dE2;
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: ionisation energy and the first ultraviolet line</h3>'+
   '<p><b>Given:</b> same constants.</p><p><b>Find:</b> the energy to remove the electron from n = 1, and the wavelength of the jump n = 2 to n = 1.</p>'+
   '<div class="law">E<sub>ion</sub> = 0 &minus; E<sub>1</sub> = <b>'+f(I)+' eV</b></div>'+
   '<div class="law">&Delta;E = 13.6057 (1/1 &minus; 1/4) = '+f(dE2)+' eV</div>'+
   '<div class="law">&lambda; = 1239.84 / '+f(dE2)+' = <b>'+Ly.toFixed(1)+' nm</b></div>'+
   '<p>This is below 380 nm, so it is ultraviolet and invisible. Also r<sub>n</sub> = a<sub>0</sub> n&sup2;: the radius of the n = 2 orbit is '+(a0*4).toFixed(4)+' nm, four times the n = 1 radius of '+a0.toFixed(4)+' nm.</p><div class="row"><button class="pill" id="sp2go">Show it on the levels</button></div>';
  $('sp1go').onclick=()=>{s.i=3;s.f=2;document.querySelector('[data-pane=p1]').click();};
  $('sp2go').onclick=()=>{s.i=2;s.f=1;document.querySelector('[data-pane=p1]').click();};
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')draw1(); if(b.dataset.pane==='p2')solved(); if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.ATOM_EQS);}
});
const open=()=>{$('lab').classList.add('open');draw1();};
$('btnLearn').onclick=open; $('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={solved,draw1,open,En,s};
})();
