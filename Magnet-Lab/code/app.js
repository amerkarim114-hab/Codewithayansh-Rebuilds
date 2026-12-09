/* Magnetism maths, dependency free. SI units. mu0 = 4 pi x 1e-7 T m/A (the classical value, within 1e-9 of the 2018 CODATA value 1.25663706212e-6). */
window.MAG=(function(){
 const mu0=4*Math.PI*1e-7, a=0.02, mrod=0.05, lrod=0.2;
 const solB=(N,I,L)=>mu0*N*I/L;
 const solExact=(N,I,L,r)=>mu0*N*I/Math.sqrt(L*L+4*r*r);   /* on the axis, at the centre of a finite solenoid, uniform winding */
 const wireB=(I,r)=>mu0*I/(2*Math.PI*r);
 const rod=(B,I)=>{const F=B*I*lrod;return {F,a:F/mrod};};
 /* Biot-Savart summed numerically over N separate rings (radius r, evenly spaced along length L), Bz at the centre */
 function bsCenter(N,I,L,r,M){M=M||720;let s=0;for(let k=0;k<N;k++){const z=-L/2+(k+.5)*L/N;for(let j=0;j<M;j++){const p0=2*Math.PI*j/M,p1=2*Math.PI*(j+1)/M,ph=(p0+p1)/2;
   const dlx=-r*Math.sin(ph)*(p1-p0),dly=r*Math.cos(ph)*(p1-p0),rx=-r*Math.cos(ph),ry=-r*Math.sin(ph),rz=-z,rr=Math.sqrt(rx*rx+ry*ry+rz*rz);
   s+=(dlx*ry-dly*rx)/(rr*rr*rr);}}return mu0*I/(4*Math.PI)*s;}
 /* semi-implicit Euler for the rod, to check x = a t^2 / 2 and v = a t */
 function rodSim(B,I,T,steps){const q=rod(B,I);let v=0,x=0;const dt=T/steps;for(let i=0;i<steps;i++){v+=q.a*dt;x+=v*dt;}return {v,x,exactV:q.a*T,exactX:0.5*q.a*T*T};}
 return {mu0,a,mrod,lrod,solB,solExact,wireB,rod,bsCenter,rodSim};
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
const mu0=4*Math.PI*1e-7;
window.CE={F};
const A=(c,W,H)=>{c.fillStyle='#05070f';c.fillRect(0,0,W,H);};
const T=(c,s,x,y,col)=>{c.fillStyle=col||'#9fb0cf';c.font='13px sans-serif';c.textAlign='left';c.fillText(s,x,y);};
/* long straight wire: current out of the page, circles of field around it, little arrows turning counter-clockwise */
const wireVis=(c,W,H,t,V)=>{A(c,W,H);const cx=W/2,cy=H/2;c.fillStyle='#fbbf24';c.beginPath();c.arc(cx,cy,9,0,7);c.fill();c.fillStyle='#05070f';c.beginPath();c.arc(cx,cy,3,0,7);c.fill();
 [1,2,3].forEach(k=>{const R=30+k*38;c.strokeStyle='rgba(56,189,248,'+(0.75/k+.15)+')';c.lineWidth=2;c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();for(let j=0;j<4;j++){const a=t*0.8/k+j*Math.PI/2;c.fillStyle='#38bdf8';c.beginPath();c.arc(cx+R*Math.cos(a),cy-R*Math.sin(a),4,0,7);c.fill();}});
 T(c,'I = '+F(V.I)+' A out of the page',12,20,'#fbbf24');T(c,'at r = '+F(V.r)+' m the field is B = '+F(V.B)+' T',12,H-30);T(c,'field circles run counter-clockwise (right-hand rule)',12,H-10);};
const ringVis=(c,W,H,t,V,solen)=>{A(c,W,H);const cx=W/2,cy=H/2,n=solen?Math.min(14,Math.max(3,Math.round(V.N))):1;
 for(let k=0;k<n;k++){const x=solen?(cx-150+k*300/Math.max(n-1,1)):cx;c.strokeStyle='#d4a373';c.lineWidth=3;c.beginPath();c.ellipse(x,cy,12,50,0,0,7);c.stroke();}
 c.strokeStyle='#38bdf8';c.lineWidth=2;c.beginPath();c.moveTo(20,cy);c.lineTo(W-20,cy);c.stroke();for(let j=0;j<7;j++){const x=((t*60+j*(W-40)/7)%(W-40))+20;c.fillStyle='#38bdf8';c.beginPath();c.moveTo(x,cy);c.lineTo(x-9,cy-5);c.lineTo(x-9,cy+5);c.fill();}
 T(c,'B at the '+(solen?'inside of the coil':'centre of the ring')+' = '+F(V.B)+' T = '+F(V.B*1e3)+' mT',12,20,'#fbbf24');T(c,'I = '+F(V.I)+' A, N = '+F(V.N)+(solen?', L = '+F(V.L)+' m':', radius = '+F(V.r)+' m'),12,H-12);};
const rodVis=(c,W,H,t,V)=>{A(c,W,H);const a=V.F/0.05,loop=5,ph=(t%loop)/loop;const L0=W-120;const x=60+Math.min(1,0.5*a*Math.pow(ph*1.0,2)/Math.max(0.5*a*0.64,1e-12)*1)*0;
 c.strokeStyle='#d4a373';c.lineWidth=4;c.beginPath();c.moveTo(50,H/2-44);c.lineTo(W-40,H/2-44);c.moveTo(50,H/2+44);c.lineTo(W-40,H/2+44);c.stroke();
 const tt=ph*2.0,xm=0.5*a*tt*tt,xs=Math.min(1,xm/Math.max(0.5*a*4,1e-12)),X=70+xs*(W-170);c.fillStyle='#e5e7eb';c.fillRect(X-5,H/2-48,10,96);
 c.fillStyle='#60a5fa';for(let i=0;i<6;i++)for(let j=0;j<3;j++){c.fillText('×',90+i*(W-140)/6,H/2-20+j*28);}
 c.strokeStyle='#f87171';c.lineWidth=3;const al=20+Math.min(80,V.F*40);c.beginPath();c.moveTo(X+10,H/2);c.lineTo(X+10+al,H/2);c.stroke();
 T(c,'F = '+F(V.F)+' N, a = '+F(a)+' m/s² (rod mass taken as 0.050 kg)',12,20,'#f87171');T(c,'time '+tt.toFixed(2)+' s   speed '+F(a*tt)+' m/s   distance '+F(xm)+' m',12,H-12);T(c,'× = field into the page',W-190,H-12,'#60a5fa');};
const chargeVis=(c,W,H,t,V,mode)=>{A(c,W,H);const cx=W/2,cy=H/2,R=Math.min(W,H)*0.33,ph=(t*0.9)%(2*Math.PI);
 c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.arc(cx,cy,R,0,7);c.stroke();c.fillStyle='#60a5fa';for(let i=0;i<5;i++)for(let j=0;j<4;j++)c.fillText('×',30+i*(W-60)/5,40+j*(H-60)/4);
 const x=cx+R*Math.cos(ph),y=cy-R*Math.sin(ph);c.fillStyle='#fbbf24';c.beginPath();c.arc(x,y,7,0,7);c.fill();c.strokeStyle='#f87171';c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+(cx-x)*0.35,y+(cy-y)*0.35);c.stroke();
 if(mode==='F'){T(c,'F = q v B = '+F(V.F)+' N, at right angles to the velocity',12,20,'#fbbf24');T(c,'q = '+F(V.q)+' C, v = '+F(V.v)+' m/s, B = '+F(V.B)+' T (circle not to scale)',12,H-12);}else{T(c,'r = '+F(V.r)+' m   v = '+F(V.v)+' m/s',12,20,'#fbbf24');T(c,'period T = 2 pi r / v = '+F(2*Math.PI*V.r/V.v)+' s (one loop shown = one period)',12,H-12);}};
const parVis=(c,W,H,t,V)=>{A(c,W,H);const y1=H/2-70,y2=H/2+70;c.strokeStyle='#d4a373';c.lineWidth=5;[y1,y2].forEach(y=>{c.beginPath();c.moveTo(30,y);c.lineTo(W-30,y);c.stroke();});
 for(let j=0;j<8;j++){const x=((t*70+j*(W-60)/8)%(W-60))+30;c.fillStyle='#fbbf24';[y1,y2].forEach(y=>{c.beginPath();c.moveTo(x,y);c.lineTo(x-10,y-6);c.lineTo(x-10,y+6);c.fill();});}
 c.strokeStyle='#f87171';c.lineWidth=3;[[W/2,y1+8,y1+48],[W/2,y2-8,y2-48]].forEach(a=>{c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[0],a[2]);c.stroke();});
 T(c,'same direction: the wires attract. F per metre = '+F(V.f)+' N/m',12,20,'#f87171');T(c,'I1 = '+F(V.I1)+' A, I2 = '+F(V.I2)+' A, d = '+F(V.d)+' m',12,H-12);};
const torqVis=(c,W,H,t,V)=>{A(c,W,H);const x0=40,x1=W-40,y=H/2,amp=(H/2-50);c.strokeStyle='rgba(255,255,255,.2)';c.beginPath();c.moveTo(x0,y);c.lineTo(x1,y);c.stroke();
 c.strokeStyle='#fbbf24';c.lineWidth=2;c.beginPath();for(let i=0;i<=200;i++){const a=i/200*2*Math.PI,px=x0+(x1-x0)*i/200,py=y-amp*Math.cos(a);i?c.lineTo(px,py):c.moveTo(px,py);}c.stroke();
 const ph=(t*0.5)%1,a=ph*2*Math.PI;c.fillStyle='#f87171';c.beginPath();c.arc(x0+(x1-x0)*ph,y-amp*Math.cos(a),7,0,7);c.fill();
 T(c,'maximum torque tau = N B I A = '+F(V.tau)+' N m (coil plane parallel to the field)',12,18,'#fbbf24');T(c,'torque now = tau x cos(angle of the coil plane to B) = '+F(V.tau*Math.cos(a))+' N m',12,H-12);};
window.MAG_EQS=[
 {name:'Field of a long straight wire: B = μ0 I / (2π r)',law:'B = mu0*I/(2*pi*r)',consts:{mu0},constUnits:{mu0:'T·m/A'},vars:{B:{label:'Magnetic field',unit:'T'},I:{label:'Current',unit:'A'},r:{label:'Distance from the wire',unit:'m'}},forms:{B:'mu0*I/(2*pi*r)',I:'B*2*pi*r/mu0',r:'mu0*I/(2*pi*B)'},ex:{unknown:'B',vals:{I:10,r:0.05}},note:'Field lines are circles around the wire. The direction follows the right-hand rule: thumb along the current, fingers curl along the field.',vis:wireVis},
 {name:'Centre of a circular coil: B = μ0 N I / (2 r)',law:'B = mu0*N*I/(2*r)',consts:{mu0},constUnits:{mu0:'T·m/A'},vars:{B:{label:'Field at the centre',unit:'T'},N:{label:'Number of turns',unit:''},I:{label:'Current',unit:'A'},r:{label:'Coil radius',unit:'m'}},forms:{B:'mu0*N*I/(2*r)',N:'B*2*r/(mu0*I)',I:'B*2*r/(mu0*N)',r:'mu0*N*I/(2*B)'},ex:{unknown:'B',vals:{N:50,I:2,r:0.1}},note:'All turns are taken as having the same radius, and the field is found at the centre only.',vis:(c,W,H,t,V)=>ringVis(c,W,H,t,V,false)},
 {name:'Long solenoid: B = μ0 N I / L',law:'B = mu0*N*I/L',consts:{mu0},constUnits:{mu0:'T·m/A'},vars:{B:{label:'Field inside',unit:'T'},N:{label:'Number of turns',unit:''},I:{label:'Current',unit:'A'},L:{label:'Length of the solenoid',unit:'m'}},forms:{B:'mu0*N*I/L',N:'B*L/(mu0*I)',I:'B*L/(mu0*N)',L:'mu0*N*I/B'},ex:{unknown:'B',vals:{N:500,I:2,L:0.25}},note:'Valid when the coil is much longer than it is wide: the field inside is then uniform and the ends do not matter.',vis:(c,W,H,t,V)=>ringVis(c,W,H,t,V,true)},
 {name:'Force on a current-carrying wire: F = B I l',law:'F = B*I*l',vars:{F:{label:'Force',unit:'N'},B:{label:'Magnetic field',unit:'T'},I:{label:'Current',unit:'A'},l:{label:'Length of wire in the field',unit:'m'}},forms:{F:'B*I*l',B:'F/(I*l)',I:'F/(B*l)',l:'F/(B*I)'},ex:{unknown:'F',vals:{B:0.5,I:4,l:0.2}},note:'The wire is at right angles to the field. If it makes an angle with the field, only the part of the field at right angles counts.',vis:rodVis},
 {name:'Force on a moving charge: F = q v B',law:'F = q*v*B',vars:{F:{label:'Force',unit:'N'},q:{label:'Charge',unit:'C'},v:{label:'Speed (at right angles to B)',unit:'m/s'},B:{label:'Magnetic field',unit:'T'}},forms:{F:'q*v*B',q:'F/(v*B)',v:'F/(q*B)',B:'F/(q*v)'},ex:{unknown:'F',vals:{q:1.602176634e-19,v:1e6,B:1e-3}},note:'The force is always at right angles to the velocity, so it bends the path and does no work. Example: the elementary charge e = 1.602176634e-19 C (exact value in the SI).',vis:(c,W,H,t,V)=>chargeVis(c,W,H,t,V,'F')},
 {name:'Circular path of a charge: r = m v / (q B)',law:'r = m*v/(q*B)',vars:{r:{label:'Radius of the circle',unit:'m'},m:{label:'Mass',unit:'kg'},v:{label:'Speed',unit:'m/s'},q:{label:'Charge',unit:'C'},B:{label:'Magnetic field',unit:'T'}},forms:{r:'m*v/(q*B)',m:'r*q*B/v',v:'r*q*B/m',q:'m*v/(r*B)',B:'m*v/(q*r)'},ex:{unknown:'r',vals:{m:9.1093837e-31,v:1e6,q:1.602176634e-19,B:1e-3}},note:'The magnetic force supplies the centripetal force: q v B = m v² / r. Example: an electron (mass 9.1093837e-31 kg, 2018 CODATA value) moving at 1e6 m/s in 1 mT.',vis:chargeVis},
 {name:'Force between parallel wires: F/l = μ0 I1 I2 / (2π d)',law:'f = mu0*I1*I2/(2*pi*d)',consts:{mu0},constUnits:{mu0:'T·m/A'},vars:{f:{label:'Force per metre of wire',unit:'N/m'},I1:{label:'Current in wire 1',unit:'A'},I2:{label:'Current in wire 2',unit:'A'},d:{label:'Distance between the wires',unit:'m'}},forms:{f:'mu0*I1*I2/(2*pi*d)',I1:'f*2*pi*d/(mu0*I2)',I2:'f*2*pi*d/(mu0*I1)',d:'mu0*I1*I2/(2*pi*f)'},ex:{unknown:'f',vals:{I1:10,I2:5,d:0.1}},note:'Currents in the same direction attract, opposite directions repel. Each wire sits in the field of the other.',vis:parVis},
 {name:'Torque on a coil in a field: τ = N B I A',law:'tau = N*B*I*A',vars:{tau:{label:'Maximum torque',unit:'N·m'},N:{label:'Number of turns',unit:''},B:{label:'Magnetic field',unit:'T'},I:{label:'Current',unit:'A'},A:{label:'Area of the coil',unit:'m²'}},forms:{tau:'N*B*I*A',N:'tau/(B*I*A)',B:'tau/(N*I*A)',I:'tau/(N*B*A)',A:'tau/(N*B*I)'},ex:{unknown:'tau',vals:{N:100,B:0.2,I:2,A:0.01}},note:'This is the largest torque, when the plane of the coil is parallel to the field. It falls as the coil turns: torque = N B I A cos(angle between the coil plane and the field). This is how a motor and a galvanometer work.',vis:torqVis}
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.CE.F,M=window.MAG;
const E=x=>{if(x===0)return '0';const a=Math.abs(x);if(a>=1e4||a<1e-2){const e=Math.floor(Math.log10(a));return (+(x/Math.pow(10,e)).toPrecision(5))+' × 10^'+e;}return F(x);};
function table(){const b=window.MAGLAB;if(!b)return;const S=b.S;
 if(S.mode==='sol'){const lg=M.solB(S.N,S.I,S.L),ex=M.solExact(S.N,S.I,S.L,M.a),bs=M.bsCenter(S.N,S.I,S.L,M.a,720);
  const pc=(x,y)=>((x-y)/y*100).toFixed(2)+' %';
  $('p1note').innerHTML='<b>Solenoid on screen: N = '+S.N+' turns, L = '+S.L+' m, I = '+S.I+' A, coil radius 0.02 m.</b> Turns per metre n = N / L = '+F(S.N/S.L)+'. The long-solenoid formula B = &mu;0 n I assumes a coil much longer than its width, so the field is uniform inside and the ends do not matter. Here L / diameter = '+F(S.L/(2*M.a))+'. The exact value at the centre of a uniformly wound finite coil is &mu;0 N I / &radic;(L&sup2; + 4r&sup2;). The numerical Biot-Savart sum adds the field of every small piece of wire of every turn, with no formula shortcut.';
  $('p1tab').innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>method</b></td><td><b>B at centre (mT)</b></td></tr><tr><td>long solenoid &mu;0 N I / L</td><td>'+F(lg*1e3)+'</td></tr><tr><td>finite solenoid, exact</td><td>'+F(ex*1e3)+'</td></tr><tr><td>Biot-Savart numerical sum</td><td>'+F(bs*1e3)+'</td></tr></table><p>Long formula versus Biot-Savart: '+pc(lg,bs)+'. The difference is real physics: this coil has only '+S.N+' separate turns and a finite length. Biot-Savart versus the finite formula: '+pc(bs,ex)+' (the formula smooths the turns into a continuous sheet).</p>';}
 else{const q=M.rod(S.B,S.I),s=M.rodSim(S.B,S.I,0.5,20000);
  $('p1note').innerHTML='<b>Rod on rails: B = '+S.B+' T, I = '+S.I+' A, rod length l = 0.20 m, mass 0.050 kg, no friction.</b> The force on a current-carrying conductor at right angles to the field is F = B I l = '+S.B+' &times; '+S.I+' &times; 0.20 = '+F(q.F)+' N. Newton&apos;s second law gives a = F / m = '+F(q.F)+' / 0.050 = '+F(q.a)+' m/s&sup2;. By the right-hand rule the force points along the rails, away from the battery. The motion shown is a fixed acceleration, played at one quarter of real speed.';
  $('p1tab').innerHTML='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>after 0.5 s</b></td><td><b>formula</b></td><td><b>step-by-step sum</b></td></tr><tr><td>speed v (m/s)</td><td>'+F(s.exactV)+'</td><td>'+F(s.v)+'</td></tr><tr><td>distance x (m)</td><td>'+F(s.exactX)+'</td><td>'+F(s.x)+'</td></tr></table><p>The right column adds up the motion in 20 000 tiny time steps instead of using v = a t and x = &frac12; a t&sup2;. They agree to about four digits.</p>';}}
function solved(){const N=20,L=0.25,I=3,n=N/L,B=M.solB(N,I,L),bs=M.bsCenter(N,I,L,M.a,720),ex=M.solExact(N,I,L,M.a);
 const r=M.rod(0.5,4),s=M.rodSim(0.5,4,0.5,20000);
 $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: field inside a solenoid</h3><p><b>Given:</b> a solenoid with N = 20 turns, length L = 0.25 m, carrying I = 3 A.</p><p><b>Find:</b> the magnetic field inside.</p><div class="law">n = N / L = 20 / 0.25 = <b>'+F(n)+' turns/m</b></div><div class="law">B = &mu;0 n I = 4&pi;&times;10&#8315;&#8311; &times; '+F(n)+' &times; 3 = <b>'+E(B)+' T</b> = '+F(B*1e3)+' mT</div><p>Check with the numerical Biot-Savart sum over all 20 turns (coil radius 2 cm): '+F(bs*1e3)+' mT. The long-solenoid formula is an idealisation; this coil is only about six times longer than it is wide, so the two differ by '+((B-bs)/bs*100).toFixed(1)+' %. The exact finite-coil formula gives '+F(ex*1e3)+' mT.</p><div class="row"><button class="pill" id="sp1go">Show it in 3D</button></div>';
 $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: force on a rod and its motion</h3><p><b>Given:</b> B = 0.5 T, I = 4 A, rod length l = 0.20 m, mass m = 0.050 kg, starting from rest, no friction.</p><p><b>Find:</b> the force, the acceleration, and the speed and distance after 0.5 s.</p><div class="law">F = B I l = 0.5 &times; 4 &times; 0.20 = <b>'+F(r.F)+' N</b></div><div class="law">a = F / m = '+F(r.F)+' / 0.050 = <b>'+F(r.a)+' m/s&sup2;</b></div><div class="law">v = a t = '+F(r.a)+' &times; 0.5 = <b>'+F(s.exactV)+' m/s</b>, x = &frac12; a t&sup2; = <b>'+F(s.exactX)+' m</b></div><p>A step-by-step numerical sum gives v = '+F(s.v)+' m/s and x = '+F(s.x)+' m.</p><div class="row"><button class="pill" id="sp2go">Show it in 3D</button></div>';
 const set=(id,o,v)=>{$(id).value=v;$(o).textContent=v;};
 $('sp1go').onclick=()=>{const m=window.MAGLAB;m.S.I=3;m.S.N=20;m.S.L=0.25;set('rI','oI',3);set('rN','oN',20);set('rL','oL',0.25);m.setMode('sol');$('lab').classList.remove('open');};
 $('sp2go').onclick=()=>{const m=window.MAGLAB;m.S.I=4;m.S.B=0.5;set('rI','oI',4);set('rB','oB',0.5);m.setMode('rod');$('lab').classList.remove('open');};}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.MAG_EQS);}});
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
