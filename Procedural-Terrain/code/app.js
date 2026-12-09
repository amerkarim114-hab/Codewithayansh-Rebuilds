
/* Ambient sound: synthesized with Web Audio, no samples. Starts on first click. */
(function(){
  var P = {"vol": 0.55, "lfo": 0.05, "tones": [{"f": 98, "g": 0.05}], "noise": {"type": "bandpass", "f": 700, "q": 0.6, "g": 0.9, "sweep": 0.07}};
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
function hash2(ix,iy,seed){let h=Math.imul(ix,374761393)^Math.imul(iy,668265263)^Math.imul(seed,1013904223);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967295;}
function smooth(t){return t*t*(3-2*t);}
function valueNoise(x,y,seed){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;const a=hash2(ix,iy,seed),b=hash2(ix+1,iy,seed),c=hash2(ix,iy+1,seed),d=hash2(ix+1,iy+1,seed);const u=smooth(fx),v=smooth(fy);return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}
function fbm(x,y,seed,oct,ridged){let sum=0,amp=1,norm=0,f=1;for(let o=0;o<oct;o++){let n=valueNoise(x*f,y*f,seed+o*101);if(ridged)n=1-Math.abs(2*n-1);sum+=n*amp;norm+=amp;amp*=0.5;f*=2;}return sum/norm;}
/* the exact vertex loop of the 3D page (4 x 4 tile, 190 segments, island falloff) */
function sample(seed,oct,freq,amp,sea){const SIZE=4,SEG=190,half=2;let maxH=-1,land=0,cnt=0,hmin=9,hmax=-9;
 for(let j=0;j<=SEG;j++)for(let i=0;i<=SEG;i++){const x=-half+SIZE*i/SEG,z=-half+SIZE*j/SEG;const nx=(x+half)/SIZE,nz=(z+half)/SIZE;let h=fbm(nx*freq,nz*freq,seed,oct,false);hmin=Math.min(hmin,h);hmax=Math.max(hmax,h);
  const dx=nx*2-1,dz=nz*2-1,d=Math.min(1,Math.sqrt(dx*dx+dz*dz));h=h*(1-Math.pow(d,2.4)*0.85);const H=(h-sea)*amp*2.2;if(H>maxH)maxH=H;if(H>0)land++;cnt++;}
 return {verts:cnt,peak:maxH,land:land/cnt,hmin,hmax};}
const F=x=>(+x.toPrecision(5)).toString();
/* profile: a line through the real noise, octave by octave, with the sum, a sea line and a scanning marker */
function profile(c,W,H,t,o){c.fillStyle='#05070f';c.fillRect(0,0,W,H);const n=Math.max(1,Math.min(8,Math.round(o.n))),f0=o.f0||2.4,seed=o.seed||7,sea=o.sea===undefined?0.3:o.sea;
 const x0=20,x1=W-20,N=300;const prof=[];let norm=0;for(let k=0;k<n;k++)norm+=Math.pow(0.5,k);
 const lay=[];for(let k=0;k<n;k++){const a=Math.pow(0.5,k),f=f0*Math.pow(2,k);const arr=[];for(let i=0;i<=N;i++)arr.push(a*valueNoise(i/N*f,0.37,seed+k*101)/norm);lay.push(arr);}
 const sum=[];for(let i=0;i<=N;i++){let s=0;for(let k=0;k<n;k++)s+=lay[k][i];sum.push(s);}
 const top=34,base=H-70,sc=base-top;const X=i=>x0+(x1-x0)*i/N,Y=v=>base-v*sc;
 const cols=['#38bdf8','#34d399','#fbbf24','#f87171','#a78bfa','#fb923c','#22d3ee','#e879f9'];
 for(let k=0;k<n;k++){c.strokeStyle=cols[k]+'88';c.lineWidth=1.2;c.beginPath();for(let i=0;i<=N;i++){const y=base-lay[k][i]*sc*0.9-0*0;i?c.lineTo(X(i),y):c.moveTo(X(i),y);}c.stroke();}
 c.fillStyle='rgba(40,100,200,.25)';c.fillRect(x0,Y(sea),x1-x0,base-Y(sea));c.strokeStyle='#3b82f6';c.setLineDash([5,4]);c.beginPath();c.moveTo(x0,Y(sea));c.lineTo(x1,Y(sea));c.stroke();c.setLineDash([]);
 c.strokeStyle='#e5e7eb';c.lineWidth=2.5;c.beginPath();for(let i=0;i<=N;i++){i?c.lineTo(X(i),Y(sum[i])):c.moveTo(X(i),Y(sum[i]));}c.stroke();
 const ph=((t%9)/9),i=Math.floor(ph*N);c.fillStyle='#a3e635';c.beginPath();c.arc(X(i),Y(sum[i]),6,0,7);c.fill();
 c.fillStyle='#9fb0cf';c.font='12px sans-serif';c.fillText('white = sum of '+n+' octaves (real noise, seed '+seed+'), coloured = each octave scaled by its amplitude',x0,16);
 c.fillText('scan point h = '+sum[i].toFixed(3)+(o.amp?'   height = (h - sea) x amp x 2.2 = '+((sum[i]-sea)*o.amp*2.2).toFixed(3):'')+(sum[i]<sea?'   (under water)':''),x0,H-44);
 (o.lines||[]).forEach((s,j)=>c.fillText(s,x0,H-28+j*14));}
const mk=fn=>(c,W,H,t,V)=>profile(c,W,H,t,fn(V));
window.TR={sample,fbm,valueNoise,F,profile};
window.TERR_EQS=[
 {name:'Octave amplitude: A = p^k',law:'A = p^k',vars:{A:{label:'Amplitude of octave k',unit:'(fraction of the first)'},p:{label:'Persistence (amplitude ratio per octave)',unit:'no unit'},k:{label:'Octave number (first = 0)',unit:'no unit'}},forms:{A:'p^k',k:'ln(A)/ln(p)',p:'A^(1/k)'},ex:{unknown:'A',vals:{p:0.5,k:3}},note:'Each octave is p times as strong as the one before. The page uses p = 0.5, so the fourth octave (k = 3) has 1/8 of the first.',
  vis:mk(V=>({n:Math.max(1,Math.round(V.k)+1),lines:['A = '+F(V.A)+'   (k = '+F(V.k)+', p = '+F(V.p)+')']}))},
 {name:'Octave frequency: f = f0 × 2^k',law:'f = f0*2^k',vars:{f:{label:'Frequency of octave k',unit:'cycles per tile'},f0:{label:'Base frequency (the Frequency slider)',unit:'cycles per tile'},k:{label:'Octave number (first = 0)',unit:'no unit'}},forms:{f:'f0*2^k',f0:'f/2^k',k:'ln(f/f0)/ln(2)'},ex:{unknown:'f',vals:{f0:2.4,k:4}},note:'The page doubles the frequency each octave, so smaller and smaller details appear.',
  vis:mk(V=>({n:Math.max(1,Math.round(V.k)+1),f0:V.f0,lines:['f0 = '+F(V.f0)+', octave '+F(V.k)+' has f = '+F(V.f)+' cycles per tile']}))},
 {name:'Total amplitude: S = 2 × (1 − 0.5^n)',law:'S = 2*(1-0.5^n)',vars:{S:{label:'Sum of the octave amplitudes (the normaliser)',unit:'no unit'},n:{label:'Number of octaves',unit:'no unit'}},forms:{S:'2*(1-0.5^n)',n:'ln(1-S/2)/ln(0.5)'},ex:{unknown:'S',vals:{n:5}},note:'The amplitudes 1, 1/2, 1/4, ... add up to 2(1 − 0.5^n). The page divides by this sum so the height always stays between 0 and 1.',
  vis:mk(V=>({n:Math.round(V.n),lines:['S = '+F(V.S)+' for '+F(V.n)+' octaves; the page divides every height by S']}))},
 {name:'Height: H = (h − s) × A × 2.2',law:'H = (h-s)*A*2.2',vars:{H:{label:'Height above sea in the 3D view',unit:'view units'},h:{label:'Noise value (0 to 1)',unit:'no unit'},s:{label:'Sea level (slider)',unit:'no unit'},A:{label:'Height slider',unit:'no unit'}},forms:{H:'(h-s)*A*2.2',h:'H/(A*2.2)+s',s:'h-H/(A*2.2)',A:'H/((h-s)*2.2)'},ex:{unknown:'H',vals:{h:0.62,s:0.3,A:0.55}},note:'The vertical position of a point in the 3D view. Negative means below the water.',
  vis:mk(V=>({n:5,sea:V.s,amp:V.A,lines:['H = '+F(V.H)+'   (h = '+F(V.h)+', sea = '+F(V.s)+', height slider = '+F(V.A)+')']}))},
 {name:'Smallest detail: λ = L / (f0 × 2^(n−1))',law:'lam = L/(f0*2^(n-1))',vars:{lam:{label:'Size of the smallest feature',unit:'same unit as L'},L:{label:'Tile size',unit:'length'},f0:{label:'Base frequency',unit:'cycles per tile'},n:{label:'Number of octaves',unit:'no unit'}},forms:{lam:'L/(f0*2^(n-1))',L:'lam*f0*2^(n-1)',f0:'L/(lam*2^(n-1))',n:'ln(L/(lam*f0))/ln(2)+1'},ex:{unknown:'lam',vals:{L:4,f0:2.4,n:5}},note:'The last octave repeats every L / f cycles. The 3D tile is 4 units wide.',
  vis:mk(V=>({n:Math.round(V.n),f0:V.f0,lines:['smallest feature = '+F(V.lam)+' in a tile of '+F(V.L)]}))}
];})();


// ===== script block 4 =====

(function(){
const $=id=>document.getElementById(id);const F=window.TR.F;const val=(id,d)=>{const e=$(id);return e?+e.value:d;};
function table(){const seed=val('rngSeed',7),n=val('rngOct',5),f0=val('rngFreq',2.4),amp=val('rngAmp',0.55),sea=val('rngSea',0.3);
 let h='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>k</b></td><td><b>A = 0.5^k</b></td><td><b>f (cycles/tile)</b></td><td><b>feature (units)</b></td></tr>';let S=0;
 for(let k=0;k<n;k++){const a=Math.pow(.5,k),f=f0*Math.pow(2,k);S+=a;h+='<tr><td>'+k+'</td><td>'+F(a)+'</td><td>'+F(f)+'</td><td>'+F(4/f)+'</td></tr>';}
 const closed=2*(1-Math.pow(.5,n));$('p1tab').innerHTML=h+'</table><p>Sum of amplitudes counted: '+F(S)+'. Formula 2(1 &minus; 0.5<sup>'+n+'</sup>) = '+F(closed)+'. '+(Math.abs(S-closed)<1e-12?'They match.':'MISMATCH')+'</p>';
 const s=window.TR.sample(seed,n,f0,amp,sea);
 $('p1note').innerHTML='<b>Current world: seed '+seed+', '+n+' octaves, base frequency '+f0+', height '+amp+', sea level '+sea+'.</b> Counting every vertex of the 3D tile with the same formula as the page ('+s.verts.toLocaleString('en-US')+' vertices) gives a peak of '+s.peak.toFixed(2)+' and '+Math.round(s.land*100)+'% land. These should equal the numbers in the Landscape panel (plain noise; the Ridged preset changes the shape). The raw noise value h stays inside [0, 1]: it was measured from '+F(s.hmin)+' to '+F(s.hmax)+'.';}
function solved(){const p=.5,n1=5,f0=2.4;let S=0,rows='';for(let k=0;k<n1;k++){S+=Math.pow(p,k);rows+='k='+k+': A = '+F(Math.pow(p,k))+', f = '+F(f0*Math.pow(2,k))+'<br>';}
 const hh=.62,sea=.3,A=.55,H=(hh-sea)*A*2.2,H2=(0.2-sea)*A*2.2;
 $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: five octaves</h3><p><b>Given:</b> persistence 0.5, base frequency 2.4 cycles per tile, 5 octaves, tile 4 units wide.</p><p><b>Find:</b> each octave amplitude and frequency, the total amplitude, and the size of the smallest detail.</p><div class="law">'+rows+'</div><div class="law">S = 2(1 &minus; 0.5<sup>5</sup>) = <b>'+F(2*(1-Math.pow(.5,5)))+'</b> (counted: '+F(S)+')</div><div class="law">&lambda; = L / f<sub>4</sub> = 4 / '+F(f0*16)+' = <b>'+F(4/(f0*16))+'</b> units</div><p>The last octave carries only '+F(100*Math.pow(.5,4)/S)+' % of the total amplitude: fine detail, small push.</p><div class="row"><button class="pill" id="sp1go">Show it in the 3D view</button></div>';
 $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: height of a point</h3><p><b>Given:</b> a point where the noise value is h = 0.62. Sea level 0.30, height slider 0.55.</p><p><b>Find:</b> its height in the 3D view, and the height of a point with h = 0.20.</p><div class="law">H = (h &minus; s) &times; A &times; 2.2 = (0.62 &minus; 0.30) &times; 0.55 &times; 2.2 = <b>'+F(H)+'</b></div><div class="law">h = 0.20: H = (0.20 &minus; 0.30) &times; 0.55 &times; 2.2 = <b>'+F(H2)+'</b> (below the water)</div><p>Positive height is land, negative height is sea floor. The sea plane is at height 0.</p><div class="row"><button class="pill" id="sp2go">Show it in the 3D view</button></div>';
 const set=(o)=>{for(const k in o){const e=$(k);e.value=o[k];e.dispatchEvent(new Event('input'));}$('lab').classList.remove('open');};
 $('sp1go').onclick=()=>set({rngSeed:7,rngOct:5,rngFreq:2.4});$('sp2go').onclick=()=>set({rngSea:0.3,rngAmp:0.55});}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
 if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.TERR_EQS);}});
$('btnLearn').onclick=()=>{$('lab').classList.add('open');table();};$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
})();
