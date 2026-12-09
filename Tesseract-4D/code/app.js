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

(function(){ const VIS=window.SOLVER.VIS;
const C=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r);};
/* real counting on the vertex set {0,1}^n: a k-face = choice of k free axes and a fixed value for every other axis */
function counts(n){const f=[];for(let k=0;k<=n;k++){let c=0;const axes=[];(function pick(start,left,chosen){if(left===0){c+=Math.pow(2,n-k);return;}for(let a=start;a<n;a++)pick(a+1,left-1,chosen.concat(a));})(0,k,[]);f.push(c);}return f;}
function edgesDrawn(n){let e=0;const N=1<<n;for(let a=0;a<N;a++)for(let i=0;i<n;i++){const b=a^(1<<i);if(b>a)e++;}return e;}
function cube(cv,W,H,t,n,st,note){
  VIS.bg(cv,W,H);const N=1<<n,S=Math.min(W,H)*(0.42/Math.max(1,Math.sqrt(n)*0.55+0.2));
  const u=[];for(let i=0;i<n;i++){const a=Math.PI*i/n+0.6*Math.sin(t*0.5+i)*0.25+t*0.15;u.push([Math.cos(a),Math.sin(a)*0.9]);}
  const P=[];for(let v=0;v<N;v++){let x=0,y=0;for(let i=0;i<n;i++){const b=(v>>i&1)-0.5;x+=b*u[i][0];y+=b*u[i][1];}P.push([W/2+x*S*1.2,H/2+y*S*1.2]);}
  cv.lineWidth=1.6;let drawn=0;for(let v=0;v<N;v++)for(let i=0;i<n;i++){const w=v^(1<<i);if(w>v){drawn++;cv.strokeStyle='hsla('+(i*360/n)+',75%,62%,.85)';cv.beginPath();cv.moveTo(P[v][0],P[v][1]);cv.lineTo(P[w][0],P[w][1]);cv.stroke();}}
  cv.fillStyle='#fff';for(const p of P){cv.beginPath();cv.arc(p[0],p[1],3,0,7);cv.fill();}
  VIS.label(cv,n+'-cube: '+N+' corners, '+drawn+' edges drawn',14,22);if(note)VIS.label(cv,note,14,H-10);
}
/* tesseract (+-1)^4 turned in the XW plane, perspective scale s = d/(d-w), then drawn flat */
function tess(cv,W,H,t,V){
  VIS.bg(cv,W,H);const d=Math.max(2.2,V.d||3),SC=Math.min(W,H)*0.40/(1.75*(d/(d-Math.SQRT2))),th=(t*0.6)%(2*Math.PI),c=Math.cos(th),s=Math.sin(th),pts=[];
  for(let v=0;v<16;v++){let x=(v&1?1:-1),y=(v&2?1:-1),z=(v&4?1:-1),w=(v&8?1:-1);const x2=x*c-w*s,w2=x*s+w*c;const k=d/(d-w2);const X=x2*k,Y=y*k,Z=z*k;const ca=Math.cos(0.7),sa=Math.sin(0.7);const X2=X*ca+Z*sa,Z2=-X*sa+Z*ca;pts.push([W/2+(X2+0.35*Y*0.0)*SC,H/2-(Y+Z2*0.35)*SC,k]);}
  cv.lineWidth=1.6;for(let v=0;v<16;v++)for(let i=0;i<4;i++){const w=v^(1<<i);if(w>v){cv.strokeStyle='hsla('+(i*90)+',75%,62%,.85)';cv.beginPath();cv.moveTo(pts[v][0],pts[v][1]);cv.lineTo(pts[w][0],pts[w][1]);cv.stroke();}}
  cv.fillStyle='#fff';for(const p of pts){cv.beginPath();cv.arc(p[0],p[1],2+p[2],0,7);cv.fill();}
  const x0=Math.cos(th)-Math.sin(th),w0=Math.sin(th)+Math.cos(th);
  VIS.label(cv,'eye distance d = '+V.d+'  turning angle '+(th*180/Math.PI).toFixed(0)+'°',14,22);
  VIS.label(cv,'corner (1,1,1,1): w = '+w0.toFixed(3)+', scale d/(d−w) = '+(d/(d-w0)).toFixed(3),14,H-10);
}
const bars=(items)=>(cv,W,H,t,V,st)=>{V.__bars=items(V);VIS.bars(cv,W,H,t,V,st);};
window.TESS={C,counts,edgesDrawn,cube};window.TESS_CUBE=cube;
window.TESS_EQS=[
 {name:'Corners of an n-cube: V = 2^n',law:'V = 2^n',vars:{V:{label:'Number of corners',unit:''},n:{label:'Dimension n',unit:''}},forms:{V:'2^n',n:'ln(V)/ln(2)'},ex:{unknown:'V',vals:{n:4}},note:'Each of the n coordinates is 0 or 1 independently. The tesseract has 16.',vis:(cv,W,H,t,V,st)=>cube(cv,W,H,t,Math.max(1,Math.min(7,Math.round(V.n||4))),st,'')},
 {name:'Hypervolume of a tesseract: H = a⁴',law:'H = a^4',vars:{H:{label:'Hypervolume (4D volume)',unit:'units⁴'},a:{label:'Edge length',unit:'units'}},forms:{H:'a^4',a:'H^(1/4)'},ex:{unknown:'H',vals:{a:2}},note:'The 4D analogue of area a² and volume a³. A tesseract of edge 2 has hypervolume 16.',vis:bars(V=>[['Hypervolume a⁴',V.H,'#a78bfa','units⁴'],['Edge a',V.a,'#5eead4','units']])},
 {name:'Boundary of a tesseract: B = 8a³',law:'B = 8*a^3',vars:{B:{label:'Total volume of its 8 cubic cells',unit:'units³'},a:{label:'Edge length',unit:'units'}},forms:{B:'8*a^3',a:'(B/8)^(1/3)'},ex:{unknown:'B',vals:{a:2}},note:'The 3D surface of a tesseract is 8 cubes, each of volume a³. Edge 2 gives 64.',vis:bars(V=>[['Boundary 8a³',V.B,'#fbbf24','units³'],['One cell a³',V.B/8,'#5eead4','units³']])},
 {name:'Longest diagonal of an n-cube: D = a√n',law:'D = a*sqrt(n)',vars:{D:{label:'Corner-to-opposite-corner distance',unit:'units'},a:{label:'Edge length',unit:'units'},n:{label:'Dimension n',unit:''}},forms:{D:'a*sqrt(n)',a:'D/sqrt(n)',n:'(D/a)^2'},ex:{unknown:'D',vals:{a:2,n:4}},note:'Pythagoras in n dimensions. For n = 4 the diagonal is exactly 2a. For n = 3 it is the familiar a√3.',vis:(cv,W,H,t,V,st)=>cube(cv,W,H,t,Math.max(1,Math.min(7,Math.round(V.n||4))),st,'longest diagonal = a·√n = '+(V.D||0).toPrecision(4))},
 {name:'Perspective in the fourth coordinate: s = d / (d − w)',law:'s = d/(d-w)',vars:{s:{label:'Scale of the shadow of a corner',unit:''},d:{label:'Eye distance (greater than 2 to see the whole tesseract)',unit:'units'},w:{label:'Fourth coordinate of the corner',unit:'units'}},forms:{s:'d/(d-w)',d:'s*w/(s-1)',w:'d*(1-1/s)'},ex:{unknown:'s',vals:{d:3,w:1}},note:'A corner nearer the eye in w is enlarged, one farther is shrunk. The picture turns the tesseract in the XW plane with your eye distance.',vis:(cv,W,H,t,V,st)=>tess(cv,W,H,t,{d:V.d})}
];})();


// ===== script block 3 =====

(function(){
const $=id=>document.getElementById(id);
const s={n:4};let raf=0,t0=performance.now();
const F=x=>Math.abs(x)<1e-9?'0':(+x.toPrecision(5)).toString();
function upd(){
  const c=window.TESS.counts(s.n),C=window.TESS.C,n=s.n;
  $('o1n').textContent='n = '+n;$('o1v').textContent=c[0];$('o1e').textContent=window.TESS.edgesDrawn(n);$('o1f').textContent=n>=2?c[2]:'none';$('o1c').textContent=n>=3?c[3]:'none';
  const alt=c.slice(0,n).reduce((a,x,k)=>a+(k%2?-x:x),0),exp=1+(n%2?1:-1)*(-1)*(-1)*1;
  const expected=1+Math.pow(-1,n-1);
  const ok=c[1]===n*Math.pow(2,n-1)&&c[0]===Math.pow(2,n)&&c[2]===C(n,2)*Math.pow(2,Math.max(0,n-2));
  $('o1note').textContent='Check: edges counted in the drawing = '+c[1]+' = n \u00b7 2^(n\u22121) = '+n+' \u00d7 '+Math.pow(2,n-1)+(ok?' (the formulas agree with the count).':' (MISMATCH)')+' Alternating sum of the parts (corners \u2212 edges + faces \u2212 ...) = '+alt+', expected '+expected+'.';
}
function loop(){if(!$('lab').classList.contains('open')||!$('p1').classList.contains('on')){raf=0;return;}const c=$('c1');window.TESS_CUBE(c.getContext('2d'),c.width,c.height,(performance.now()-t0)/1000,s.n,{},'');raf=requestAnimationFrame(loop);}
function start(){upd();if(!raf)raf=requestAnimationFrame(loop);}
$('s1n').oninput=e=>{s.n=+e.target.value;upd()};
function sync(){$('s1n').value=s.n;}
document.querySelectorAll('#p1 .pill').forEach(b=>b.onclick=()=>{s.n=+b.dataset.kk;sync();upd();});
function solved(){
  const c=window.TESS.counts(4),a=2,H=Math.pow(a,4),B=8*Math.pow(a,3),D=a*Math.sqrt(4);
  const x=Math.cos(Math.PI/4)-Math.sin(Math.PI/4),w=Math.sin(Math.PI/4)+Math.cos(Math.PI/4),d=3,s0=d/(d-1),s1=d/(d-w);
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: a tesseract of edge 2</h3>'+
   '<p><b>Given:</b> n = 4, edge a = 2.</p><p><b>Find:</b> the parts, the hypervolume, the boundary volume and the longest diagonal.</p>'+
   '<div class="law">corners 2<sup>4</sup> = <b>'+c[0]+'</b>; edges 4 &times; 2<sup>3</sup> = <b>'+c[1]+'</b>; squares C(4,2) &times; 2<sup>2</sup> = <b>'+c[2]+'</b>; cubes C(4,3) &times; 2 = <b>'+c[3]+'</b></div>'+
   '<div class="law">H = a<sup>4</sup> = 2<sup>4</sup> = <b>'+H+'</b> units&#8308;; B = 8a<sup>3</sup> = 8 &times; 8 = <b>'+B+'</b> units&sup3;</div>'+
   '<div class="law">D = a&radic;n = 2 &times; &radic;4 = <b>'+D+'</b> units</div>'+
   '<p>Check: corners &minus; edges + faces &minus; cells = '+(c[0]-c[1]+c[2]-c[3])+', as it must be for the boundary of a 4D solid.</p><div class="row"><button class="pill" id="sp1go">Show it</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: the shadow of one corner</h3>'+
   '<p><b>Given:</b> the corner (1, 1, 1, 1), eye distance d = 3, then the shape turned 45&deg; in the XW plane.</p><p><b>Find:</b> the scale of the shadow before and after the turn.</p>'+
   '<div class="law">before: w = 1, s = d/(d &minus; w) = 3/(3 &minus; 1) = <b>'+F(s0)+'</b></div>'+
   '<div class="law">after: x&prime; = x cos&theta; &minus; w sin&theta; = <b>'+F(x)+'</b>; w&prime; = x sin&theta; + w cos&theta; = &radic;2 = <b>'+F(w)+'</b></div>'+
   '<div class="law">s = 3/(3 &minus; '+F(w)+') = <b>'+F(s1)+'</b></div>'+
   '<p>The corner came closer to the eye in the fourth direction, so its shadow grew from '+F(s0)+' to '+F(s1)+'. The distance from the origin stays 2 because a turn keeps lengths.</p><div class="row"><button class="pill" id="sp2go">Show the cube</button></div>';
  $('sp1go').onclick=()=>{s.n=4;sync();document.querySelector('[data-pane=p1]').click();};
  $('sp2go').onclick=()=>{s.n=4;sync();document.querySelector('[data-pane=p1]').click();};
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')start();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.TESS_EQS);}
});
const open=()=>{$('lab').classList.add('open');start();};
$('btnLearn').onclick=open;$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
})();
