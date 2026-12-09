
/* Ambient sound: synthesized with Web Audio, no samples. Starts on first click. */
(function(){
  var P = {"vol": 0.5, "lfo": 0.06, "tones": [{"f": 55, "g": 0.22}, {"f": 82.4, "g": 0.16}, {"f": 110.5, "g": 0.07}, {"f": 164.8, "g": 0.03}], "noise": {"f": 420, "g": 0.35, "sweep": 0.04}};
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


// ===== script block 2 =====


(function(){
  const $=id=>document.getElementById(id), G=6.6743e-11, AU=1.495978707e11, YR=365.25*86400;
  const f=x=>x.toExponential(3).replace('e+','×10^').replace('e-','×10^-');
  function fill(){
    const GM=4.282837e13, R=3396.2e3, m=60;
    const g=GM/(R*R), W=m*g, ve=Math.sqrt(2*GM/R), gE=3.986004418e14/(6371e3*6371e3);
    $('so1').innerHTML='<h4>Problem 1: your weight and the escape speed on Mars</h4>'+
     '<p><b>Given:</b> mass m = 60 kg, Mars GM = 4.282837×10^13 m³/s², radius R = 3396.2 km.</p>'+
     '<p><b>Find:</b> g on Mars, your weight there, and the speed needed to leave Mars for good.</p>'+
     '<div class="law">g = GM / R² = '+f(GM)+' / ('+f(R)+')² = <b>'+g.toFixed(2)+' m/s²</b></div>'+
     '<div class="law">W = m·g = 60 × '+g.toFixed(3)+' = <b>'+W.toFixed(0)+' N</b> (on Earth: 60 × '+gE.toFixed(2)+' = '+(60*gE).toFixed(0)+' N)</div>'+
     '<div class="law">v<sub>esc</sub> = √(2GM / R) = √(2 × '+f(GM)+' / '+f(R)+') = <b>'+(ve/1000).toFixed(2)+' km/s</b></div>'+
     '<p>Your mass stays 60 kg. Your weight is only '+(W/(60*gE)*100).toFixed(0)+'% of the weight on Earth. Try it: Enter Mars and move the mass slider.</p>';
    const a=1.52368, T=Math.pow(a,1.5), Tdays=T*365.25;
    const aM=a*AU, TT=2*Math.PI*Math.sqrt(aM*aM*aM/1.32712440018e20);
    $('so2').innerHTML='<h4>Problem 2: how long is a year on Mars? (Kepler\'s third law)</h4>'+
     '<p><b>Given:</b> the semi-major axis of Mars is a = 1.52368 AU. For the Sun, T² = a³ when T is in years and a is in AU.</p>'+
     '<p><b>Find:</b> the orbital period of Mars.</p>'+
     '<div class="law">T² = a³ = 1.52368³ = '+Math.pow(a,3).toFixed(4)+'</div>'+
     '<div class="law">T = √'+Math.pow(a,3).toFixed(4)+' = <b>'+T.toFixed(3)+' years</b> = '+Tdays.toFixed(0)+' days</div>'+
     '<p>Check with Newton: T = 2π√(a³/GM<sub>Sun</sub>) with GM<sub>Sun</sub> = 1.32712×10^20 m³/s² gives '+(TT/YR).toFixed(3)+' years. Both agree. A Martian year is about '+(T).toFixed(2)+' Earth years, so Mars needs almost two Earth years to circle the Sun once. Open the Kepler lab and choose Mars to see the same table row.</p>';
  }
  const tr=document.createElement('button'); tr.className='chip'; tr.id='btnSolved'; tr.textContent='Solved problems and solver';
  $('btnAbout').before(tr);
  tr.onclick=()=>{fill();$('solved').classList.add('on');if(!window.__sv)window.__sv=SOLVER.mount($('svbox'),window.ORR_EQS);};
  $('sClose').onclick=()=>$('solved').classList.remove('on');
  $('solved').onclick=e=>{if(e.target.id==='solved')$('solved').classList.remove('on')};
  window.__SOLVED={fill};
})();


// ===== script block 3 =====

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


// ===== script block 4 =====

(function(){ const G=6.6743e-11, VIS=window.SOLVER.VIS;
window.GRAV_EQS=[
 {name:'Newton gravitation: F = G·m1·m2 / r²',law:'F = G*m1*m2/r^2',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{F:{label:'Force',unit:'N'},m1:{label:'Mass 1',unit:'kg'},m2:{label:'Mass 2',unit:'kg'},r:{label:'Distance between centres',unit:'m'}},
  forms:{F:'G*m1*m2/r^2',m1:'F*r^2/(G*m2)',m2:'F*r^2/(G*m1)',r:'sqrt(G*m1*m2/F)'},
  ex:{unknown:'F',vals:{m1:5.972e24,m2:7.342e22,r:3.844e8}},vis:VIS.pair},
 {name:'Field strength: g = G·M / r²',law:'g = G*M/r^2',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{g:{label:'Gravitational acceleration',unit:'m/s²'},M:{label:'Mass of the body',unit:'kg'},r:{label:'Distance from the centre',unit:'m'}},
  forms:{g:'G*M/r^2',M:'g*r^2/G',r:'sqrt(G*M/g)'},ex:{unknown:'g',vals:{M:5.972e24,r:6.371e6}},vis:VIS.drop},
 {name:'Weight: W = m·g',law:'W = m*g',vars:{W:{label:'Weight',unit:'N'},m:{label:'Mass',unit:'kg'},g:{label:'Gravitational acceleration',unit:'m/s²'}},
  forms:{W:'m*g',m:'W/g',g:'W/m'},ex:{unknown:'W',vals:{m:60,g:3.71}},vis:(c,W,H,t,V,st)=>{V.__bars=[['On this body',V.W,'#fbbf24','N'],['Same mass, Earth (g=9.82)',V.m*9.82,'#38bdf8','N']];VIS.bars(c,W,H,t,V,st);}},
 {name:'Circular orbit speed: v = √(G·M / r)',law:'v = sqrt(G*M/r)',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{v:{label:'Orbital speed',unit:'m/s'},M:{label:'Mass of the central body',unit:'kg'},r:{label:'Orbit radius (from the centre)',unit:'m'}},
  forms:{v:'sqrt(G*M/r)',M:'v^2*r/G',r:'G*M/v^2'},ex:{unknown:'v',vals:{M:5.972e24,r:6.771e6}},note:'r is measured from the centre of the Earth: r = R + height.',prep:V=>{V.T=2*Math.PI*V.r/V.v;},vis:VIS.orbit},
 {name:'Escape speed: v = √(2·G·M / r)',law:'v = sqrt(2*G*M/r)',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{v:{label:'Escape speed',unit:'m/s'},M:{label:'Mass of the body',unit:'kg'},r:{label:'Distance from the centre',unit:'m'}},
  forms:{v:'sqrt(2*G*M/r)',M:'v^2*r/(2*G)',r:'2*G*M/v^2'},ex:{unknown:'v',vals:{M:5.972e24,r:6.371e6}},vis:VIS.escape},
 {name:'Orbital period (Kepler III): T = 2π·√(a³ / (G·M))',law:'T = 2*pi*sqrt(a^3/(G*M))',consts:{G},constUnits:{G:'N·m²/kg²'},
  vars:{T:{label:'Period',unit:'s'},a:{label:'Semi-major axis',unit:'m'},M:{label:'Mass of the central body',unit:'kg'}},
  forms:{T:'2*pi*sqrt(a^3/(G*M))',a:'(G*M*T^2/(4*pi^2))^(1/3)',M:'4*pi^2*a^3/(G*T^2)'},ex:{unknown:'T',vals:{a:6.771e6,M:5.972e24}},prep:V=>{V.r=V.a;V.v=2*Math.PI*V.a/V.T;},vis:VIS.orbit}
];})();


// ===== script block 5 =====

(function(){ const VIS=window.SOLVER.VIS, base=window.GRAV_EQS;
const extra=[
 {name:'Kepler III for the Sun: T² = a³  (T in years, a in AU)',law:'T^2 = a^3',
  vars:{T:{label:'Orbital period',unit:'years'},a:{label:'Semi-major axis',unit:'AU'}},
  forms:{T:'sqrt(a^3)',a:'(T^2)^(1/3)'},ex:{unknown:'T',vals:{a:1.52368}},
  note:'1 AU = 1.495978707×10¹¹ m. Valid for any body orbiting the Sun. Example: Mars, a = 1.52368 AU.',
  prep:V=>{V.__au=1;V.r=V.a;},vis:VIS.orbit},
 {name:'Solar power: P = S·A·η',law:'P = S*A*eta',
  vars:{P:{label:'Electric power',unit:'W'},S:{label:'Sunlight intensity at the planet',unit:'W/m²'},A:{label:'Panel area',unit:'m²'},eta:{label:'Efficiency (0 to 1)',unit:''}},
  forms:{P:'S*A*eta',S:'P/(A*eta)',A:'P/(S*eta)',eta:'P/(S*A)'},ex:{unknown:'P',vals:{S:1361,A:30,eta:0.2}},
  note:'S = 1361/a² W/m² at distance a AU from the Sun (before the atmosphere).',
  vis:(c,W,H,t,V,st)=>{V.__bars=[['Sunlight on panels (S·A)',V.S*V.A,'#fbbf24','W'],['Electric output P',V.P,'#34d399','W']];VIS.bars(c,W,H,t,V,st);}},
 {name:'Solar constant at distance a: S = 1361 / a²',law:'S = S0/a^2',consts:{S0:1361},constUnits:{S0:'W/m² at 1 AU'},
  vars:{S:{label:'Sunlight intensity',unit:'W/m²'},a:{label:'Distance from the Sun',unit:'AU'}},
  forms:{S:'S0/a^2',a:'sqrt(S0/S)'},ex:{unknown:'S',vals:{a:1.52368}},
  vis:(c,W,H,t,V,st)=>{V.__bars=[['At Earth (1 AU)',1361,'#38bdf8','W/m²'],['Here',V.S,'#fbbf24','W/m²']];VIS.bars(c,W,H,t,V,st);}}
];
window.ORR_EQS=base.concat(extra);})();
