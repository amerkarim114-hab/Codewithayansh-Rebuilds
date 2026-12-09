
/* Ambient sound: synthesized with Web Audio, no samples. Starts on first click. */
(function(){
  var P = {"vol": 0.5, "lfo": 0.04, "tones": [{"f": 55, "g": 0.2}, {"f": 58, "g": 0.14}, {"f": 82.4, "g": 0.05}], "noise": {"f": 300, "g": 0.2, "sweep": 0.03}, "tick": {"f": 900, "g": 0.12, "every": 3700}};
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

window.MAZE=(() => {
  function makeRng(seed){
    let s = (seed >>> 0) || 1;
    return function(){
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* walls[i] is a 4-bit mask: 1 north, 2 east, 4 south, 8 west. Set means walled. */
  function carve(n, seed){
    const rng = makeRng(seed);
    const walls = new Uint8Array(n*n).fill(15);
    const seen = new Uint8Array(n*n);
    const stack = [];
    const idx = (x,y) => y*n + x;
    let cx = 0, cy = 0;
    seen[idx(cx,cy)] = 1;
    let visited = 1;
    const DIRS = [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];  // dx,dy,wall,opposite
    while(visited < n*n){
      const options = [];
      for(const d of DIRS){
        const nx = cx + d[0], ny = cy + d[1];
        if(nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        if(seen[idx(nx,ny)]) continue;
        options.push([nx, ny, d[2], d[3]]);
      }
      if(options.length){
        const pick = options[Math.floor(rng()*options.length)];
        walls[idx(cx,cy)] &= ~pick[2];
        walls[idx(pick[0],pick[1])] &= ~pick[3];
        stack.push([cx,cy]);
        cx = pick[0]; cy = pick[1];
        seen[idx(cx,cy)] = 1;
        visited++;
      } else if(stack.length){
        const back = stack.pop();
        cx = back[0]; cy = back[1];
      } else break;
    }
    return {n, walls};
  }

  /* breadth-first solve from (0,0) to (n-1,n-1) */
  function solve(maze){
    const {n, walls} = maze;
    const idx = (x,y) => y*n + x;
    const prev = new Int32Array(n*n).fill(-1);
    const seen = new Uint8Array(n*n);
    const q = [0];
    seen[0] = 1;
    const DIRS = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
    while(q.length){
      const cur = q.shift();
      const x = cur % n, y = (cur - x)/n;
      if(cur === n*n-1) break;
      for(const d of DIRS){
        if(walls[cur] & d[2]) continue;      // walled
        const nx = x + d[0], ny = y + d[1];
        if(nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const ni = idx(nx,ny);
        if(seen[ni]) continue;
        seen[ni] = 1;
        prev[ni] = cur;
        q.push(ni);
      }
    }
    const path = [];
    let cur = n*n-1;
    if(!seen[cur]) return path;
    while(cur !== -1){ path.push(cur); cur = prev[cur]; }
    return path.reverse();
  }

  /* counts used by the readouts, and by the tests */
  function openEdges(maze){
    const {n, walls} = maze;
    let open = 0;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const i = y*n + x;
      if(x < n-1 && !(walls[i] & 2)) open++;
      if(y < n-1 && !(walls[i] & 4)) open++;
    }
    return open;
  }
  function wallSegments(maze){
    const {n, walls} = maze;
    let count = 0;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const i = y*n + x;
      if(walls[i] & 1) count++;
      if(walls[i] & 8) count++;
      if(y === n-1 && (walls[i] & 4)) count++;
      if(x === n-1 && (walls[i] & 2)) count++;
    }
    return count;
  }
  /* every cell reachable from the entrance? */
  function connected(maze){
    const {n, walls} = maze;
    const seen = new Uint8Array(n*n);
    const stack = [0];
    seen[0] = 1;
    let count = 1;
    const DIRS = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
    while(stack.length){
      const cur = stack.pop();
      const x = cur % n, y = (cur - x)/n;
      for(const d of DIRS){
        if(walls[cur] & d[2]) continue;
        const nx = x + d[0], ny = y + d[1];
        if(nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const ni = y*n + x + d[0] + d[1]*n;
        if(seen[ni]) continue;
        seen[ni] = 1; count++;
        stack.push(ni);
      }
    }
    return count === n*n;
  }
  return { carve, solve, openEdges, wallSegments, connected, makeRng };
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

(function(){
const M=()=>window.MAZE;
/* draw an n x n real maze (seeded), flood-fill explore by BFS, then the shortest path, then a walker */
function bfsInfo(n,seed){const m=M().carve(n,seed);const path=M().solve(m);
  const order=[];const seen=new Uint8Array(n*n);const q=[0];seen[0]=1;const D=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
  while(q.length){const c=q.shift();order.push(c);const x=c%n,y=(c-x)/n;for(const d of D){if(m.walls[c]&d[2])continue;const nx=x+d[0],ny=y+d[1];if(nx<0||ny<0||nx>=n||ny>=n)continue;const ni=ny*n+nx;if(seen[ni])continue;seen[ni]=1;q.push(ni);}}
  return {m,path,order};}
function drawMaze(c,W,H,t,n,seed,st,lines){
  c.fillStyle='#05070f';c.fillRect(0,0,W,H);
  n=Math.max(2,Math.min(40,Math.round(n)));
  if(st.n!==n||st.seed!==seed){st.n=n;st.seed=seed;st.info=bfsInfo(n,seed);}
  const {m,path,order}=st.info;const S=Math.floor(Math.min(H-24,W*0.5)/n),ox=14,oy=10;
  const loop=10,ph=(t%loop)/loop;const exp=Math.min(order.length,Math.floor(order.length*Math.min(1,ph/0.55)));
  c.fillStyle='rgba(56,189,248,.28)';for(let i=0;i<exp;i++){const k=order[i];c.fillRect(ox+(k%n)*S,oy+Math.floor(k/n)*S,S,S);}
  let wk=-1;if(ph>0.55){const f=Math.min(1,(ph-0.55)/0.4)*(path.length-1);const i=Math.floor(f);
    c.strokeStyle='#a3e635';c.lineWidth=Math.max(2,S/4);c.beginPath();for(let j=0;j<=i;j++){const k=path[j];const px=ox+(k%n+.5)*S,py=oy+(Math.floor(k/n)+.5)*S;j?c.lineTo(px,py):c.moveTo(px,py);}
    const a=path[i],b=path[Math.min(i+1,path.length-1)],fr=f-i;const px=ox+((a%n)*(1-fr)+(b%n)*fr+.5)*S,py=oy+(Math.floor(a/n)*(1-fr)+Math.floor(b/n)*fr+.5)*S;c.lineTo(px,py);c.stroke();
    c.fillStyle='#fff';c.beginPath();c.arc(px,py,Math.max(3,S/3),0,7);c.fill();wk=i;}
  c.strokeStyle='#cbd5e1';c.lineWidth=Math.max(1,Math.min(2.5,S/8));c.beginPath();
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const w=m.walls[y*n+x],X=ox+x*S,Y=oy+y*S;
    if(w&1){c.moveTo(X,Y);c.lineTo(X+S,Y);} if(w&8){c.moveTo(X,Y);c.lineTo(X,Y+S);}
    if(y===n-1&&(w&4)){c.moveTo(X,Y+S);c.lineTo(X+S,Y+S);} if(x===n-1&&(w&2)){c.moveTo(X+S,Y);c.lineTo(X+S,Y+S);}}
  c.stroke();
  c.fillStyle='#9fb0cf';c.font='13px sans-serif';const tx=ox+n*S+22;
  lines(st,{exp,wk,path,order,n}).forEach((s,i)=>c.fillText(s,tx,28+i*20));
  c.fillStyle='#6b7a99';c.font='11px sans-serif';c.fillText('blue = cells the search has explored, green = shortest path',14,H-6);
}
const F=x=>(+x.toPrecision(5)).toString();
const mk=(extra)=>(cv,W,H,t,V,st)=>drawMaze(cv.getContext?cv:cv,W,H,t,V.n,V.seed||7,st,(s,i)=>extra(V,s,i));
const info=(n,seed)=>bfsInfo(n,seed||7);
window.MZ={info,F,drawMaze};
window.MAZE_EQS=[
 {name:'Cells: N = n × n',law:'N = n^2',vars:{N:{label:'Number of cells',unit:'cells'},n:{label:'Cells along one side',unit:'cells'}},forms:{N:'n^2',n:'sqrt(N)'},ex:{unknown:'N',vals:{n:10}},note:'A square grid has n rows and n columns. Every cell is visited once by the carving algorithm.',prep:V=>{if(V.n===undefined)V.n=Math.round(Math.sqrt(V.N));},
  vis:mk((V,s,i)=>['n = '+F(V.n)+' per side','cells N = '+F(V.N),'explored now: '+i.exp+' / '+i.order.length])},
 {name:'Passages: E = N − 1',law:'E = n^2-1',vars:{E:{label:'Open passages between cells',unit:'passages'},n:{label:'Cells along one side',unit:'cells'}},forms:{E:'n^2-1',n:'sqrt(E+1)'},ex:{unknown:'E',vals:{n:10}},note:'The carving enters each cell except the first by knocking down exactly one wall, so a maze of N cells has N − 1 passages. A graph with N points and N − 1 links that is connected is a tree.',prep:V=>{if(V.n===undefined)V.n=Math.round(Math.sqrt(V.E+1));},
  vis:mk((V,s,i)=>{const r=window.MAZE.openEdges(s.info.m);return ['n = '+F(V.n),'formula E = '+F(V.E),'counted in this maze: '+r,r===V.E?'they match':'(rounded size)'];})},
 {name:'Inner walls: W = (n − 1)²',law:'W = (n-1)^2',vars:{W:{label:'Inner walls left standing',unit:'walls'},n:{label:'Cells along one side',unit:'cells'}},forms:{W:'(n-1)^2',n:'sqrt(W)+1'},ex:{unknown:'W',vals:{n:10}},note:'A grid has 2n(n − 1) inner wall slots. The maze removes n² − 1 of them, which leaves 2n(n − 1) − (n² − 1) = (n − 1)². The outer border is not counted.',prep:V=>{if(V.n===undefined)V.n=Math.round(Math.sqrt(V.W)+1);},
  vis:mk((V,s,i)=>{const n=s.n,m=s.info.m;const slots=2*n*(n-1),open=window.MAZE.openEdges(m);return ['n = '+n,'wall slots 2n(n-1) = '+slots,'passages removed = '+open,'walls left = '+(slots-open),'formula (n-1)² = '+F((n-1)*(n-1))];})},
 {name:'Walking time: t = L × s / v',law:'t = L*s/v',vars:{t:{label:'Time',unit:'s'},L:{label:'Steps along the path (cell to cell)',unit:'steps'},s:{label:'Length of one step (cell size)',unit:'m'},v:{label:'Walking speed',unit:'m/s'}},forms:{t:'L*s/v',L:'t*v/s',s:'t*v/L',v:'L*s/t'},ex:{unknown:'t',vals:{L:60,s:2,v:1.4}},note:'Distance = steps × cell size. Time = distance / speed. A typical walking speed is about 1.4 m/s.',
  vis:(cv,W,H,t,V,st)=>{cv.fillStyle='#05070f';cv.fillRect(0,0,W,H);const loop=8,ph=Math.min(1,((t%(loop+1))/loop));const d=V.L*V.s,x0=40,x1=W-40;
    cv.strokeStyle='#475569';cv.lineWidth=6;cv.beginPath();cv.moveTo(x0,H/2);cv.lineTo(x1,H/2);cv.stroke();
    const n=Math.min(40,Math.floor(V.L));cv.strokeStyle='#94a3b8';cv.lineWidth=1;for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;cv.beginPath();cv.moveTo(x,H/2-8);cv.lineTo(x,H/2+8);cv.stroke();}
    cv.fillStyle='#a3e635';cv.beginPath();cv.arc(x0+(x1-x0)*ph,H/2,10,0,7);cv.fill();cv.fillStyle='#9fb0cf';cv.font='13px sans-serif';
    cv.fillText('distance = '+F(d)+' m   speed = '+F(V.v)+' m/s',40,40);cv.fillText('time needed t = '+F(V.t)+' s',40,62);cv.fillText('elapsed in the run (real seconds): '+F(V.t*ph)+' s   walked: '+F(d*ph)+' m',40,H-30);}},
 {name:'Share of the maze on the path: P = L / N × 100',law:'P = L/N*100',vars:{P:{label:'Share of cells on the shortest path',unit:'%'},L:{label:'Cells on the shortest path',unit:'cells'},N:{label:'Number of cells',unit:'cells'}},forms:{P:'L/N*100',L:'P*N/100',N:'L*100/P'},ex:{unknown:'P',vals:{L:29,N:225}},note:'How much of the maze you actually walk if you take the best route.',prep:V=>{V.n=Math.max(2,Math.round(Math.sqrt(V.N)));},
  vis:mk((V,s,i)=>['N = '+F(V.N)+' cells','path cells L = '+F(V.L),'P = '+F(V.P)+' %','real path in this seed: '+s.info.path.length+' cells'])}
];})();


// ===== script block 5 =====

(function(){
const $=id=>document.getElementById(id);const F=window.MZ.F;
const val=(id,d)=>{const e=$(id);return e?+e.value:d;};
function stats(n,seed){const I=window.MZ.info(n,seed),m=I.m;const open=window.MAZE.openEdges(m);let dead=0;
  for(let i=0;i<n*n;i++){const w=m.walls[i];const o=4-((w&1?1:0)+(w&2?1:0)+(w&4?1:0)+(w&8?1:0));if(o===1)dead++;}
  return {cells:n*n,open,walls:2*n*(n-1)-open,path:I.path.length,steps:I.path.length-1,explored:I.order.length,dead,conn:window.MAZE.connected(m)};}
function table(){
  const n=val('rngSize',12),seed=val('rngSeed',7),s=stats(n,seed);
  $('p1note').innerHTML='<b>The maze on screen: size '+n+', seed '+seed+'.</b> It has '+s.cells+' cells and '+s.open+' passages (formula n&sup2; &minus; 1 = '+(n*n-1)+'). '+s.walls+' inner walls stand (formula (n &minus; 1)&sup2; = '+((n-1)*(n-1))+'). The shortest route from the entrance to the exit crosses '+s.path+' cells, which is '+s.steps+' steps. '+s.dead+' cells are dead ends. All cells reachable: '+(s.conn?'yes':'no')+'.';
  $('p1now').innerHTML='<p>Press Escape to go back and change the size slider: these numbers update the next time you open this panel.</p>';
  let h='<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><td><b>size n</b></td><td><b>N counted</b></td><td><b>E counted</b></td><td><b>E = N&minus;1</b></td><td><b>W counted</b></td><td><b>(n&minus;1)&sup2;</b></td></tr>';
  let ok=true;for(const k of [3,5,10,20,40]){const r=stats(k,7);const e=(r.open===k*k-1),w=(r.walls===(k-1)*(k-1));ok=ok&&e&&w&&r.cells===k*k;h+='<tr><td>'+k+'</td><td>'+r.cells+'</td><td>'+r.open+'</td><td>'+(k*k-1)+'</td><td>'+r.walls+'</td><td>'+((k-1)*(k-1))+'</td></tr>';}
  $('p1tab').innerHTML=h+'</table><p>Every row agrees: '+(ok?'yes, checked by the code just now.':'NO, mismatch!')+'</p>';
}
function solved(){
  const n1=10,s1=stats(n1,7),n2=15,s2=stats(n2,7),L=s2.steps,cs=2,v=1.4,d=L*cs,t=d/v;
  $('sp1').innerHTML='<h3 style="font-size:16px">Problem 1: size a maze</h3>'+
   '<p><b>Given:</b> a square maze with 10 cells on each side, with one route between any two cells.</p><p><b>Find:</b> the number of cells, passages and inner walls.</p>'+
   '<div class="law">N = n&sup2; = 10&sup2; = <b>'+F(n1*n1)+'</b> cells</div>'+
   '<div class="law">E = N &minus; 1 = '+F(n1*n1)+' &minus; 1 = <b>'+F(n1*n1-1)+'</b> passages</div>'+
   '<div class="law">W = (n &minus; 1)&sup2; = 9&sup2; = <b>'+F(81)+'</b> inner walls</div>'+
   '<p>Check by carving a real 10 &times; 10 maze (seed 7) and counting: '+s1.cells+' cells, '+s1.open+' passages, '+s1.walls+' inner walls. They match the formulas.</p><div class="row"><button class="pill" id="sp1go">Show it in the maze</button></div>';
  $('sp2').innerHTML='<h3 style="font-size:16px">Problem 2: how long to walk out</h3>'+
   '<p><b>Given:</b> a 15 &times; 15 maze (seed 7). The shortest route found by breadth-first search crosses '+s2.path+' cells, so '+L+' steps. Assume each cell is 2 m long (our assumption) and you walk at 1.4 m/s.</p><p><b>Find:</b> the distance and the time.</p>'+
   '<div class="law">distance = L &times; s = '+L+' &times; 2 = <b>'+F(d)+' m</b></div>'+
   '<div class="law">t = distance / v = '+F(d)+' / 1.4 = <b>'+F(t)+' s</b></div>'+
   '<div class="law">share of cells on the path = '+s2.path+' / '+s2.cells+' = <b>'+F(100*s2.path/s2.cells)+' %</b></div>'+
   '<p>The step count comes from the real search on this maze. Cell size and walking speed are assumptions you can change in the solver.</p><div class="row"><button class="pill" id="sp2go">Show it in the maze</button></div>';
  const go=(n,seed)=>{const a=$('rngSize'),b=$('rngSeed');a.value=n;b.value=seed;a.dispatchEvent(new Event('input'));b.dispatchEvent(new Event('input'));$('lab').classList.remove('open');};
  $('sp1go').onclick=()=>go(n1,7);$('sp2go').onclick=()=>{go(n2,7);const w=$('btnWalk');if(w&&w.getAttribute('aria-pressed')!=='true')w.click();};
}
document.querySelectorAll('#lab .tab[data-pane]').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('#lab .tab[data-pane]').forEach(t=>t.setAttribute('aria-pressed',t===b));
  document.querySelectorAll('#lab .pane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
  if(b.dataset.pane==='p1')table();if(b.dataset.pane==='p2')solved();if(b.dataset.pane==='p3'&&!window.__sv){window.__sv=SOLVER.mount($('svbox'),window.MAZE_EQS);}
});
const open=()=>{$('lab').classList.add('open');table();};
$('btnLearn').onclick=open;$('labClose').onclick=()=>$('lab').classList.remove('open');
$('lab').addEventListener('click',e=>{if(e.target.id==='lab')$('lab').classList.remove('open')});
addEventListener('keydown',e=>{if(e.key==='Escape')$('lab').classList.remove('open')});
})();
