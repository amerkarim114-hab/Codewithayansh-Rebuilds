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
/* 2D picture: N cells of a q x q grid, repeated k times (a real self-similar set with dimension ln N / ln q). */
function cells(N,q){const a=[];const c=(q-1)/2;for(let i=0;i<q;i++)for(let j=0;j<q;j++)a.push([i,j,Math.hypot(i-c,j-c)]);a.sort((x,y)=>y[2]-x[2]||x[0]-y[0]||x[1]-y[1]);return a.slice(0,N).map(v=>[v[0],v[1]]);}
function grid(cv,x0,y0,S,N,q,k){const C=cells(N,q);const rec=(x,y,s,d)=>{if(d===0){cv.fillRect(x,y,Math.max(s,.6),Math.max(s,.6));return;}for(const [i,j] of C)rec(x+i*s/q,y+j*s/q,s/q,d-1);};rec(x0,y0,S,k);}
function chl(cv,W,H,t,V,st){
  const N=V.N||8, r=V.r||1/3, q=Math.max(2,Math.round(1/r)), K=5, D=V.D||3;
  VIS.bg(cv,W,H); const kk=Math.min(K,Math.floor((t%9)/1.5));
  const S=Math.min(W*0.46,H-60), ox=16, oy=24;
  if(N<=q*q&&Math.pow(N,Math.min(kk,4))<4e5){cv.fillStyle='#fde68a';grid(cv,ox,oy,S,N,q,Math.min(kk,4));cv.strokeStyle='rgba(255,255,255,.3)';cv.strokeRect(ox,oy,S,S);VIS.label(cv,'2D picture of the rule, step k = '+Math.min(kk,4),ox,H-12);}
  else{VIS.label(cv,'N is more than q² cells, so there is',ox,60);VIS.label(cv,'no flat picture: this rule needs 3D.',ox,78);VIS.label(cv,'See the 3D scene behind this panel.',ox,96);}
  const bx=W*0.52, bw=(W-bx-14)/(K+1), top=34, ch=H-top-48;
  const mx=Math.log10(Math.pow(N,K))||1;
  for(let k=0;k<=K;k++){const lp=Math.log10(Math.pow(N,k)), h=ch*(lp/mx);cv.fillStyle=k<=kk?'#5eead4':'rgba(94,234,212,.25)';cv.fillRect(bx+k*bw+3,top+ch-h,bw-8,Math.max(h,1));cv.fillStyle='#9fb0cf';cv.font='11px sans-serif';cv.fillText(k,bx+k*bw+bw/2-3,top+ch+14);
    const m=Math.pow(N*Math.pow(r,D),k);cv.fillStyle=k<=kk?'#fbbf24':'rgba(251,191,36,.25)';cv.beginPath();cv.arc(bx+k*bw+bw/2,top+ch-ch*Math.min(1,m/ (Math.max(1,N*Math.pow(r,D)))**K),4,0,7);cv.fill();}
  VIS.label(cv,'bars: pieces N^k (log), k = '+kk+': '+fmt(Math.pow(N,kk)),bx,18);
  VIS.label(cv,'dots: (N r^D)^k = '+fmt(Math.pow(N*Math.pow(r,D),kk)),bx,H-12);
}
window.FRACTAL_VIS=chl;
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.FRACTAL_EQS=[
 {name:'Similarity dimension: N · r^d = 1  (d = ln N / ln(1/r))',law:'d = ln(N)/ln(1/r)',vars:{d:{label:'Fractal dimension',unit:''},N:{label:'Number of copies',unit:''},r:{label:'Scale of each copy (0 to 1)',unit:''}},forms:{d:'ln(N)/ln(1/r)',N:'r^(-d)',r:'N^(-1/d)'},ex:{unknown:'d',vals:{N:20,r:0.333333333333}},note:'A square cut in 4 halves has d = 2, a cube cut in 8 halves has d = 3. A Menger sponge has 20 copies at one third: d is about 2.73.',vis:chl},
 {name:'Pieces after k steps: P = N^k',law:'P = N^k',vars:{P:{label:'Number of pieces',unit:''},N:{label:'Number of copies per step',unit:''},k:{label:'Steps k',unit:''}},forms:{P:'N^k',k:'ln(P)/ln(N)',N:'P^(1/k)'},ex:{unknown:'P',vals:{N:4,k:5}},note:'Each step replaces every piece by N smaller ones.',vis:chl},
 {name:'Measure left after k steps: M = (N · r^D)^k',law:'M = (N*r^D)^k',vars:{M:{label:'Fraction of the original left',unit:''},N:{label:'Number of copies per step',unit:''},r:{label:'Scale of each copy (0 to 1)',unit:''},D:{label:'Space dimension (1 length, 2 area, 3 volume)',unit:''},k:{label:'Steps k',unit:''}},forms:{M:'(N*r^D)^k',k:'ln(M)/ln(N*r^D)'},ex:{unknown:'M',vals:{N:20,r:0.333333333333,D:3,k:3}},note:'If N r^D is below 1 the measure goes to zero as k grows. The Menger sponge keeps (20/27)^k of its volume.',vis:chl},
 {name:'Size of one piece: L_k = L_0 · r^k',law:'L = L0*r^k',vars:{L:{label:'Size of one piece after k steps',unit:'cm'},L0:{label:'Starting size',unit:'cm'},r:{label:'Scale of each copy (0 to 1)',unit:''},k:{label:'Steps k',unit:''}},forms:{L:'L0*r^k',k:'ln(L/L0)/ln(r)',L0:'L/r^k'},ex:{unknown:'L',vals:{L0:30,r:0.5,k:5}},note:'The pieces shrink as fast as the copies are scaled.',vis:bars(V=>[['Starting size',V.L0,'#94a3b8','cm'],['One piece after k steps',V.L,'#5eead4','cm']])}
];})();


// ===== script block 3 =====

(function(){
const $=id=>document.getElementById(id);
const s={N:8,q:3,k:3};
const F=x=>(+x.toPrecision(5)).toString();
let st1={},raf=0,t0=performance.now();
function calc(){const r=1/s.q,d=Math.log(s.N)/Math.log(s.q),P=Math.pow(s.N,s.k);return {r,d,P,l:Math.pow(s.N*r,s.k),a:Math.pow(s.N*r*r,s.k),v:Math.pow(s.N*r*r*r,s.k)};}
function upd(){
  $('o1N').textContent='N = '+s.N;$('o1q').textContent='r = 1/'+s.q;$('o1k').textContent='k = '+s.k;
  const c=calc();$('o1d').textContent=F(c.d);$('o1p').textContent=F(c.P);$('o1l').textContent=F(c.l);$('o1v').textContent=F(c.a)+' / '+F(c.v);
  $('o1note').textContent=(s.N>s.q*s.q?'N is more than q² so no flat picture exists; the dimension is above 2. ':'')+'Check: N · r^d = '+F(s.N*Math.pow(c.r,c.d))+'.';
}
function loop(){if(!$('lab').classList.contains('open')||!$('p1').classList.contains('on')){raf=0;return;}const c=$('c1');window.FRACTAL_VIS(c.getContext('2d'),c.width,c.height,(performance.now()-t0)/1000,{N:s.N,r:1/s.q,D:3,k:s.k},st1);raf=requestAnimationFrame(loop);}
function start(){upd();if(!raf)raf=requestAnimationFrame(loop);}
$('s1N').oninput=e=>{s.N=+e.target.value;upd()};$('s1q').oninput=e=>{s.q=+e.target.value;upd()};$('s1k').oninput=e=>{s.k=+e.target.value;upd()};
document.querySelectorAll('#p1 .pill').forEach(b=>b.onclick=()=>{const p=b.dataset.p.split(',');s.N=+p[0];s.q=+p[1];sync();upd();});
function sync(){$('s1N').value=s.N;$('s1q').value=s.q;$('s1k').value=s.k;}
function solved(){
  const d1=Math.log(4)/Math.log(2),P1=Math.pow(4,5),m1=Math.pow(4*Math.pow(.5,3),5);
  const d2=Math.log(20)/Math.log(3),P2=Math.pow(20,3),m2=Math.pow(20/27,3),sp=Math.pow(20*Math.pow(1/3,d2),1);
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: the Sierpinski tetrahedron</h3>'+
   '<p><b>Given:</b> N = 4 copies, each at scale r = 1/2, after k = 5 steps.</p><p><b>Find:</b> the dimension, the number of pieces and the volume left.</p>'+
   '<div class="law">d = ln 4 / ln 2 = <b>'+F(d1)+'</b></div>'+
   '<div class="law">pieces = 4<sup>5</sup> = <b>'+F(P1)+'</b></div>'+
   '<div class="law">volume left = (4 &times; (1/2)&sup3;)<sup>5</sup> = (0.5)<sup>5</sup> = <b>'+F(m1)+'</b> (1/32)</div>'+
   '<p>The dimension is exactly 2, like a surface, and the volume goes to zero as the steps continue.</p><div class="row"><button class="pill" id="sp1go">Show it</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: the Menger sponge</h3>'+
   '<p><b>Given:</b> N = 20, r = 1/3, k = 3.</p><p><b>Find:</b> the dimension, the pieces and the volume left.</p>'+
   '<div class="law">d = ln 20 / ln 3 = <b>'+F(d2)+'</b></div>'+
   '<div class="law">pieces = 20<sup>3</sup> = <b>'+F(P2)+'</b></div>'+
   '<div class="law">volume left = (20/27)<sup>3</sup> = <b>'+F(m2)+'</b>, about '+(m2*100).toFixed(1)+'% of the cube</div>'+
   '<p>Check: N r<sup>d</sup> = 20 &times; (1/3)<sup>'+F(d2)+'</sup> = '+F(sp)+'. The dimension is between 2 and 3: more than a surface, less than a solid.</p><div class="row"><button class="pill" id="sp2go">Show it</button></div>';
  $('sp1go').onclick=()=>{Object.assign(s,{N:4,q:2,k:5});sync();document.querySelector('[data-pane=p1]').click();};
  $('sp2go').onclick=()=>{Object.assign(s,{N:20,q:3,k:3});sync();document.querySelector('[data-pane=p1]').click();};
  return {d1,P1,m1,d2,P2,m2};
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')start();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.FRACTAL_EQS);}
});
const open=()=>{$('lab').classList.add('open');start();};
$('btnLearn').onclick=open;$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
window.__LAB={solved,calc,open,s,sync};
})();
