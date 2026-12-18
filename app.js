(function(){
var L={all:'الكل',big:'المنصات الكبرى',love:'قلوب وحب',game:'ألعاب',sci:'علوم ومحاكاة',tool:'أدوات',algo:'خوارزميات',ui:'واجهات',art:'فن وحركة'};
var P=window.PROJECTS||[],cur='all',q='',shown=24,STEP=24;
var grid=document.getElementById('grid'),more=document.getElementById('more'),none=document.getElementById('none'),cnt=document.getElementById('count'),fl=document.getElementById('filters');
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
Object.keys(L).forEach(function(k){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',k==='all');b.textContent=L[k];b.onclick=function(){cur=k;shown=STEP;[].forEach.call(fl.children,function(x){x.setAttribute('aria-selected',x===b)});render()};fl.appendChild(b)});
function list(){var s=q.trim().toLowerCase();return P.filter(function(p){var okc=cur==='all'||(cur==='big'?p.star:p.c===cur);return okc&&(!s||(p.t+' '+p.f).toLowerCase().indexOf(s)>-1)})}
function render(){var l=list();cnt.textContent=P.length;none.hidden=l.length>0;var v=l.slice(0,shown);
grid.innerHTML=v.map(function(p){return '<li><a href="'+encodeURI(p.f)+'/" target="_blank" rel="noopener"><b>'+esc(p.t)+'</b><span class="tag">'+L[p.c]+'</span>'+(p.star?'<span class="star">★ كبير</span>':'')+'</a></li>'}).join('');
more.hidden=l.length<=shown;more.textContent='أظهر '+STEP+' كمان (متبقي '+(l.length-shown)+')'}
more.onclick=function(){shown+=STEP;render()};
document.getElementById('q').addEventListener('input',function(e){q=e.target.value;shown=STEP;render()});
var nav=document.getElementById('nav'),bg=document.getElementById('burger');
bg.onclick=function(){var o=nav.classList.toggle('open');bg.setAttribute('aria-expanded',o)};
var topBtn=document.getElementById('top-btn');addEventListener('scroll',function(){topBtn.classList.toggle('show',scrollY>600)},{passive:true});topBtn.onclick=function(){scrollTo({top:0,behavior:'smooth'})};
nav.addEventListener('click',function(){nav.classList.remove('open')});
render();
})();


/* theme, counters, hero 3D background, mini lab, daily quote */
(function(){
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var $=function(i){return document.getElementById(i)};
/* theme toggle */
var tb=$('theme'),root=document.documentElement;
function cur(){return root.getAttribute('data-theme')==='light'?'light':'dark'}
function paint(){var l=cur()==='light';if(tb){tb.textContent=l?'\u263E':'\u2600';tb.setAttribute('aria-pressed',l)}var m=document.querySelector('meta[name=theme-color]');if(m)m.content=l?'#f6f3ec':'#0a1128';root.style.colorScheme=l?'light':'dark'}
if(tb)tb.addEventListener('click',function(){var n=cur()==='light'?'dark':'light';root.setAttribute('data-theme',n);try{localStorage.setItem('theme',n)}catch(e){}paint()});
paint();
/* counters (real values come from the HTML / PROJECTS data) */
var P=window.PROJECTS||[];
var nums=document.querySelectorAll('.stats b[data-n]');
if(P.length){var cats={},sci=0;P.forEach(function(p){cats[p.c]=1;if(p.c==='sci')sci++});var v=[P.length,Object.keys(cats).length,sci];[].forEach.call(nums,function(el,i){if(v[i]!=null)el.setAttribute('data-n',v[i])})}
function count(el){var to=+el.getAttribute('data-n')||0;if(RM){el.textContent=to;return}var t0=null;function f(t){if(t0===null)t0=t;var k=Math.min(1,(t-t0)/1200);el.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)}requestAnimationFrame(f)}
if('IntersectionObserver' in window&&!RM){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){count(e.target);io.unobserve(e.target)}})});[].forEach.call(nums,function(n){io.observe(n)})}else{[].forEach.call(nums,count)}
/* hero 3D background: rotating point-sphere, no libraries */
var bg=$('bg3d');
if(bg&&bg.getContext){var g=bg.getContext('2d'),W=0,H=0,dpr=1,pts=[],N=70,rx=0,ry=0,tx=0,ty=0,vis=true,run=false;
 for(var i=0;i<N;i++){var y=1-2*(i+.5)/N,r=Math.sqrt(1-y*y),a=i*2.399963;pts.push([Math.cos(a)*r,y,Math.sin(a)*r])}
 var size=function(){var b=bg.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2);W=bg.width=Math.max(1,b.width*dpr|0);H=bg.height=Math.max(1,b.height*dpr|0)};var gold=getComputedStyle(root).getPropertyValue('--gold').trim()||'#fca311',refresh=function(){gold=getComputedStyle(root).getPropertyValue('--gold').trim()||'#fca311'};
 var draw=function(){var col=gold;g.clearRect(0,0,W,H);var R=Math.min(W,H)*.42,cx=W/2,cy=H*.46,cr=Math.cos(rx),sr=Math.sin(rx),cy2=Math.cos(ry),sy=Math.sin(ry),q=[];
  for(var i=0;i<N;i++){var p=pts[i],x=p[0]*cy2+p[2]*sy,z=-p[0]*sy+p[2]*cy2,y=p[1]*cr-z*sr,z2=p[1]*sr+z*cr,s=1/(1.9-z2*.6);q.push([cx+x*R*s*1.15,cy+y*R*s*1.15,z2,s])}
  g.lineWidth=1*dpr;g.strokeStyle=col;for(var i=0;i<N;i++)for(var j=i+1;j<N;j++){var dx=q[i][0]-q[j][0],dy=q[i][1]-q[j][1],d=dx*dx+dy*dy,m=(R*.34)*(R*.34);if(d<m){g.globalAlpha=(1-d/m)*.28;g.beginPath();g.moveTo(q[i][0],q[i][1]);g.lineTo(q[j][0],q[j][1]);g.stroke()}}
  g.fillStyle=col;for(var i=0;i<N;i++){g.globalAlpha=.25+.5*(q[i][2]+1)/2;g.beginPath();g.arc(q[i][0],q[i][1],(1.2+q[i][3]*1.6)*dpr,0,6.2832);g.fill()}g.globalAlpha=1};
 var lastDraw=0,lastScroll=0;addEventListener('scroll',function(){lastScroll=Date.now()},{passive:true});var loop=function(t){if(!vis||document.hidden){run=false;return}rx+=(ty-rx)*.02+.0016;ry+=(tx-ry)*.02+.0035;if(t-lastDraw>32&&Date.now()-lastScroll>150){lastDraw=t;draw()}requestAnimationFrame(loop)};
 var kick=function(){if(!run&&!RM){run=true;requestAnimationFrame(loop)}};
 size();rx=.4;ry=.6;draw();
 window.addEventListener('resize',function(){size();draw()});
 if(!RM){var hero=$('home');if(hero)hero.addEventListener('pointermove',function(e){var b=hero.getBoundingClientRect();tx=((e.clientX-b.left)/b.width-.5)*1.2;ty=((e.clientY-b.top)/b.height-.5)*.8});
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis)kick()}).observe(bg);document.addEventListener('visibilitychange',kick);kick()}
 if(tb)tb.addEventListener('click',function(){setTimeout(function(){refresh();draw()},0)})}
/* mini lab: double pendulum (RK4) */
var pc=$('pend');
if(pc&&pc.getContext){var c=pc.getContext('2d'),S=pc.width,L1=S*.2,L2=S*.2,m1=1,m2=1,gv=9.8,damp=0,st,trail=[],playing=!RM,pvis=true,last=0;
 var reset=function(){st=[Math.PI*.62,0,Math.PI*.9,0];trail=[]};reset();
 var acc=function(s){var a1=s[0],w1=s[1],a2=s[2],w2=s[3],d=a1-a2,den=2*m1+m2-m2*Math.cos(2*d),A=(-gv*(2*m1+m2)*Math.sin(a1)-m2*gv*Math.sin(a1-2*a2)-2*Math.sin(d)*m2*(w2*w2+w1*w1*Math.cos(d)))/den,B=(2*Math.sin(d)*(w1*w1*(m1+m2)+gv*(m1+m2)*Math.cos(a1)+w2*w2*m2*Math.cos(d)))/den;return [w1,A-damp*w1,w2,B-damp*w2]};
 var step=function(h){var k1=acc(st),s2=st.map(function(v,i){return v+k1[i]*h/2}),k2=acc(s2),s3=st.map(function(v,i){return v+k2[i]*h/2}),k3=acc(s3),s4=st.map(function(v,i){return v+k3[i]*h}),k4=acc(s4);st=st.map(function(v,i){return v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i])})};
 var energy=function(){var a1=st[0],w1=st[1],a2=st[2],w2=st[3],K=.5*(m1+m2)*w1*w1+.5*m2*w2*w2+m2*w1*w2*Math.cos(a1-a2),U=-(m1+m2)*gv*Math.cos(a1)-m2*gv*Math.cos(a2);return K+U};
 var pr=$('pread');
 var col=getComputedStyle(root).getPropertyValue('--gold').trim(),tx=getComputedStyle(root).getPropertyValue('--tx').trim();
 var refresh=function(){col=getComputedStyle(root).getPropertyValue('--gold').trim();tx=getComputedStyle(root).getPropertyValue('--tx').trim()};
 var render=function(){var cx=S/2,cy=S*.36,x1=cx+L1*Math.sin(st[0]),y1=cy+L1*Math.cos(st[0]),x2=x1+L2*Math.sin(st[2]),y2=y1+L2*Math.cos(st[2]);c.clearRect(0,0,S,S);
  trail.push([x2,y2]);if(trail.length>240)trail.shift();c.lineWidth=2;for(var i=1;i<trail.length;i++){c.globalAlpha=i/trail.length*.8;c.strokeStyle=col;c.beginPath();c.moveTo(trail[i-1][0],trail[i-1][1]);c.lineTo(trail[i][0],trail[i][1]);c.stroke()}c.globalAlpha=1;
  c.strokeStyle=tx;c.lineWidth=3;c.beginPath();c.moveTo(cx,cy);c.lineTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.fillStyle=col;[[x1,y1],[x2,y2]].forEach(function(p){c.beginPath();c.arc(p[0],p[1],11,0,6.2832);c.fill()});c.fillStyle=tx;c.beginPath();c.arc(cx,cy,4,0,6.2832);c.fill();
  if(pr)pr.textContent='\u03b81='+(st[0]%6.2832).toFixed(2)+' rad   \u03b82='+(st[2]%6.2832).toFixed(2)+' rad   E='+energy().toFixed(1)};
 var tick=function(t){if(!pvis||document.hidden||!playing){running=false;return}var dt=Math.min(.033,(t-last)/1000||.016);last=t;for(var i=0;i<8;i++)step(dt/8);render();requestAnimationFrame(tick)};
 var running=false,go=function(){if(!running&&playing){running=true;last=performance.now();requestAnimationFrame(tick)}};
 var pp=$('pp'),prs=$('pr'),pgv=$('pg'),pd=$('pd');
 var label=function(){pp.textContent=playing?'\u0648\u0642\u0651\u0641':'\u0634\u063a\u0651\u0644';pp.setAttribute('aria-pressed',!playing)};label();
 pp.addEventListener('click',function(){playing=!playing;label();go()});
 prs.addEventListener('click',function(){reset();render();go()});
 pgv.addEventListener('input',function(){gv=+pgv.value});pd.addEventListener('input',function(){damp=+pd.value});
 render();if(tb)tb.addEventListener('click',function(){setTimeout(function(){refresh();render()},0)});if('IntersectionObserver' in window)new IntersectionObserver(function(es){pvis=es[0].isIntersecting;if(pvis)go()}).observe(pc);document.addEventListener('visibilitychange',go);go()}
/* daily quote: original lines, rotates by local calendar day */
var Q=['\u0627\u0633\u0623\u0644 \u0646\u0641\u0633\u0643 \u0642\u0628\u0644 \u0623\u064a \u0633\u0637\u0631: \u0627\u0644\u0645\u0634\u0631\u0648\u0639 \u062f\u0647 \u0628\u064a\u062d\u0644 \u0625\u064a\u0647\u061f','\u0627\u0644\u062d\u0627\u062c\u0629 \u0627\u0644\u0644\u064a \u0645\u0628\u062a\u0634\u062a\u063a\u0644\u0634 \u0645\u0634 \u0645\u0634\u0631\u0648\u0639\u060c \u0647\u064a \u0635\u0648\u0631\u0629.','\u062c\u0631\u0651\u0628 \u0642\u0628\u0644 \u0645\u0627 \u062a\u0632\u0648\u0651\u0642. \u0627\u0644\u0634\u0643\u0644 \u0628\u064a\u062a\u0628\u0646\u064a \u0639\u0644\u0649 \u0634\u063a\u0644 \u0633\u0644\u064a\u0645.','\u0627\u0644\u0631\u0642\u0645 \u0628\u062f\u0644\u064a\u0644 \u0623\u0642\u0648\u0649 \u0645\u0646 \u0627\u0644\u0643\u0644\u0627\u0645.','\u0643\u0648\u062f \u0628\u0633\u064a\u0637 \u062a\u0641\u0647\u0645\u0647 \u0623\u062d\u0633\u0646 \u0645\u0646 \u0643\u0648\u062f \u0645\u0639\u0642\u0651\u062f \u062a\u0641\u062a\u062e\u0631 \u0628\u064a\u0647.','\u0643\u0644 \u0645\u0634\u0631\u0648\u0639 \u0644\u0647 \u0647\u0648\u064a\u0629. \u0645\u062a\u062e\u0644\u0637\u0634 \u0645\u0634\u0627\u0631\u064a\u0639\u0643 \u0628\u0628\u0639\u0636.','\u0627\u0644\u0623\u0645\u0627\u0646 \u0645\u0634 \u0625\u0636\u0627\u0641\u0629 \u0628\u0639\u062f\u064a\u0646. \u0647\u0648 \u062c\u0632\u0621 \u0645\u0646 \u0623\u0648\u0644 \u0633\u0637\u0631.','\u0627\u062e\u062a\u0628\u0631 \u0627\u0644\u062d\u0627\u0644\u0627\u062a \u0627\u0644\u063a\u0631\u064a\u0628\u0629 \u0644\u0623\u0646 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0647\u064a\u062c\u0631\u0628\u0647\u0627.','\u0627\u0644\u062a\u0648\u062b\u064a\u0642 \u0647\u0648 \u0631\u0633\u0627\u0644\u0629 \u0645\u0646\u0643 \u0644\u0646\u0641\u0633\u0643 \u0628\u0639\u062f \u0634\u0647\u0631.','\u0627\u062a\u0643\u0644\u0651\u0645 \u0645\u0639 \u0627\u0644\u0645\u0633\u062a\u062e\u062f\u0645 \u0628\u0644\u063a\u062a\u0647\u060c \u0645\u0634 \u0628\u0644\u063a\u0629 \u0627\u0644\u0643\u0648\u062f.','\u0627\u0644\u0633\u0631\u0639\u0629 \u062c\u0632\u0621 \u0645\u0646 \u0627\u0644\u062a\u062c\u0631\u0628\u0629\u060c \u0645\u0634 \u062a\u0641\u0635\u064a\u0644\u0629 \u0625\u0636\u0627\u0641\u064a\u0629.','\u0644\u0645\u0627 \u062a\u062d\u0633 \u0625\u0646 \u0627\u0644\u062d\u0644 \u0645\u0639\u0642\u0651\u062f\u060c \u0627\u0631\u062c\u0639 \u0644\u0644\u0633\u0624\u0627\u0644 \u0627\u0644\u0623\u0648\u0644.','\u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0645\u062a\u0627\u062d \u0644\u0644\u0643\u0644 \u0623\u0642\u0648\u0649 \u0645\u0646 \u0627\u0644\u0645\u0648\u0642\u0639 \u0627\u0644\u0644\u064a \u0628\u064a\u0628\u0647\u0631 \u0628\u0633.','\u062e\u0637\u0623 \u0628\u062a\u0643\u062a\u0634\u0641\u0647 \u0627\u0646\u062a \u0623\u062d\u0633\u0646 \u0645\u0646 \u062e\u0637\u0623 \u064a\u0643\u062a\u0634\u0641\u0647 \u063a\u064a\u0631\u0643.','\u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0634\u062e\u0635\u064a\u0629 \u0623\u0645\u0627\u0646\u0629. \u0645\u0627 \u062a\u062c\u0645\u0639\u0634 \u063a\u064a\u0631 \u0627\u0644\u0644\u064a \u0645\u062d\u062a\u0627\u062c\u0647.','\u0645\u0634\u0631\u0648\u0639 \u0635\u063a\u064a\u0631 \u062a\u0643\u0645\u0644\u0647 \u0623\u062d\u0633\u0646 \u0645\u0646 \u0645\u0634\u0631\u0648\u0639 \u0643\u0628\u064a\u0631 \u062a\u062a\u0631\u0643\u0647 \u0646\u0635.','\u0627\u0644\u062c\u0645\u0627\u0644 \u0641\u064a \u0627\u0644\u0647\u0646\u062f\u0633\u0629 \u0645\u0646 \u0627\u0644\u0648\u0636\u0648\u062d.'];
var qt=$('qtext');if(qt){var d=new Date(),day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);qt.textContent='\u00ab'+Q[day%Q.length]+'\u00bb';var qd=$('qdate');if(qd)qd.textContent=d.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}
})();

/* Amer Bot widget (backend: /api/chat, key stays on the server) */
(function(){
var BOT_ON=true;if(!BOT_ON)return;
var API=/vercel\.app$/.test(location.hostname)||location.hostname==='localhost'?'/api/chat':'https://eng-amer-karim.vercel.app/api/chat';
var fab=document.createElement('button');fab.id='bot-fab';fab.type='button';fab.setAttribute('aria-haspopup','dialog');fab.setAttribute('aria-label','Amer Bot \u2014 \u0627\u0641\u062a\u062d \u0627\u0644\u0634\u0627\u062a');fab.title='Amer Bot \u2014 \u0645\u0633\u0627\u0639\u062f \u0630\u0643\u064a';fab.innerHTML='<svg class="fab-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 3.6 11 8.4 8.4 0 0 1 12 2.6h.5a8.4 8.4 0 0 1 8.5 8.4z"/></svg>';
var box=document.createElement('div');box.id='bot';box.setAttribute('role','dialog');box.setAttribute('aria-label','Amer Bot');
box.innerHTML='<header><b>Amer Bot</b><button type="button" id="bot-x" aria-label="\u0625\u063a\u0644\u0627\u0642">\u00d7</button></header><div id="bot-log" role="log" aria-live="polite"></div><p class="note">\u0645\u0633\u0627\u0639\u062f \u0630\u0643\u064a. \u0645\u0645\u0643\u0646 \u064a\u063a\u0644\u0637\u060c \u0648\u0645\u0627 \u062a\u0643\u062a\u0628\u0634 \u0628\u064a\u0627\u0646\u0627\u062a \u0634\u062e\u0635\u064a\u0629.</p><form autocomplete="off"><input class="hp" name="website" tabindex="-1" aria-hidden="true" autocomplete="off"><input type="text" id="bot-in" maxlength="1000" placeholder="\u0627\u0633\u0623\u0644\u0646\u064a \u0639\u0646 \u0627\u0644\u0645\u0648\u0642\u0639 \u0623\u0648 \u0623\u064a \u062d\u0627\u062c\u0629\u2026" aria-label="\u0631\u0633\u0627\u0644\u062a\u0643"><button class="btn sm pri" type="submit">\u0627\u0628\u0639\u062a</button></form>';
document.body.appendChild(fab);document.body.appendChild(box);
var log=box.querySelector('#bot-log'),inp=box.querySelector('#bot-in'),form=box.querySelector('form'),hist=[],busy=false;
function add(t,c){var d=document.createElement('div');d.className='bm '+c;d.textContent=t;log.appendChild(d);log.scrollTop=log.scrollHeight;return d}
function open(){box.classList.add('o');fab.style.display='none';if(!log.children.length)add('\u0623\u0647\u0644\u0627\u064b! \u0623\u0646\u0627 Amer Bot. \u0627\u0633\u0623\u0644\u0646\u064a \u0639\u0646 \u0645\u0634\u0627\u0631\u064a\u0639 \u0639\u0627\u0645\u0631\u060c \u0648\u0625\u0632\u0627\u064a \u062a\u062a\u0648\u0627\u0635\u0644 \u0645\u0639\u0627\u0647\u060c \u0623\u0648 \u0623\u064a \u0633\u0624\u0627\u0644 \u0639\u0627\u0645. / Hi! Ask me about Amer\u2019s projects, contacts, or anything else.','a');inp.focus()}
function close(){box.classList.remove('o');fab.style.display='';fab.focus()}
fab.addEventListener('click',open);box.querySelector('#bot-x').addEventListener('click',close);
box.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
var ERR={not_configured:'\u0627\u0644\u0628\u0648\u062a \u0644\u0633\u0647 \u0645\u062a\u0641\u0639\u0651\u0644\u0634. \u0627\u0628\u0639\u062a \u0644\u0639\u0627\u0645\u0631 \u0639\u0644\u0649 قسم التواصل في الموقع',rate:'\u0628\u0637\u0651\u0621 \u0634\u0648\u064a\u0629\u060c \u0643\u062a\u0631 \u0627\u0644\u0637\u0644\u0628\u0627\u062a. \u062c\u0631\u0651\u0628 \u0628\u0639\u062f \u062f\u0642\u064a\u0642\u0629.',busy:'\u0627\u0644\u0628\u0648\u062a \u0645\u0634\u063a\u0648\u0644 \u062f\u0644\u0648\u0642\u062a\u064a\u060c \u062c\u0631\u0651\u0628 \u0628\u0639\u062f \u0634\u0648\u064a\u0629.'};
form.addEventListener('submit',function(e){e.preventDefault();var t=inp.value.trim();if(!t||busy)return;if(form.website.value)return;inp.value='';add(t,'u');hist.push({role:'user',content:t});busy=true;var w=add('\u2026','a');
 var ctl=new AbortController(),to=setTimeout(function(){ctl.abort()},30000);
 fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist.slice(-20),website:''}),signal:ctl.signal}).then(function(r){return r.json().then(function(j){return{s:r.status,j:j}})}).then(function(o){if(o.j&&o.j.reply){w.textContent=o.j.reply;hist.push({role:'assistant',content:o.j.reply})}else{hist.pop();w.textContent=ERR[o.j&&o.j.error]||'\u062d\u0635\u0644\u062a \u0645\u0634\u0643\u0644\u0629\u060c \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a.'}}).catch(function(){hist.pop();w.textContent='\u0645\u0641\u064a\u0634 \u0627\u062a\u0635\u0627\u0644. \u062c\u0631\u0651\u0628 \u062a\u0627\u0646\u064a.'}).then(function(){clearTimeout(to);busy=false;log.scrollTop=log.scrollHeight})});
})();

var certFilter=document.getElementById('cert-filter');
if(certFilter){
  var certItems=document.querySelectorAll('ul.certs li[data-i]');
  certFilter.addEventListener('click',function(e){
    var b=e.target.closest('button[data-f]');
    if(!b)return;
    certFilter.querySelectorAll('.btn').forEach(function(x){x.classList.toggle('on',x===b)});
    var f=b.dataset.f;
    certItems.forEach(function(li){li.hidden=(f!=='all'&&li.dataset.i!==f)});
  });
}

/* long card lists collapse behind a toggle; all items stay in the markup */
(function(){
function collapser(items,n,moreLabel,lessLabel){
  var open=false;
  var btn=document.createElement('button');btn.type='button';btn.className='btn';
  var wrap=document.createElement('div');wrap.className='more';wrap.appendChild(btn);
  function apply(){
    items.forEach(function(li,i){li.classList.toggle('cx-hide',!open&&i>=n)});
    btn.textContent=open?lessLabel:moreLabel;
    btn.setAttribute('aria-expanded',open?'true':'false');
    wrap.hidden=items.length<=n;
  }
  btn.onclick=function(){open=!open;apply()};
  apply();
  return {wrap:wrap,setOpen:function(v){open=v;apply()},isOpen:function(){return open}};
}
var certGrid=document.getElementById('cert-grid'),certCtl=null;
if(certGrid){
  certCtl=collapser([].slice.call(certGrid.children),6,'عرض كل الشهادات ('+certGrid.children.length+')','إخفاء الباقي');
  certGrid.insertAdjacentElement('afterend',certCtl.wrap);
}
var badgesAll=document.getElementById('badges-all');
if(badgesAll){
  var bn=badgesAll.querySelectorAll('li').length;
  var bctl=collapser([].slice.call(badgesAll.children),2,'عرض كل الأوسمة والشارات ('+bn+')','إخفاء الباقي');
  badgesAll.insertAdjacentElement('afterend',bctl.wrap);
}
/* the issuer filter shows every match, so it opens the list while it is active */
var certFilter=document.getElementById('cert-filter');
if(certFilter&&certCtl){
  var userOpen=false;
  certCtl.wrap.querySelector('button').addEventListener('click',function(){userOpen=certCtl.isOpen()});
  certFilter.addEventListener('click',function(e){
    var b=e.target.closest('button[data-f]');
    if(!b)return;
    certCtl.setOpen(b.dataset.f!=='all'||userOpen);
  });
}
})();


/* numbers grid collapse */
(function(){
var ng=document.getElementById('numgrid');
if(!ng)return;
var items=[].slice.call(ng.children),open=false;
var btn=document.createElement('button');btn.type='button';btn.className='btn';
var wrap=document.createElement('div');wrap.className='more';wrap.appendChild(btn);
function apply(){
  items.forEach(function(li,i){li.classList.toggle('cx-hide',!open&&i>=4)});
  btn.textContent=open?'إخفاء الباقي':'عرض كل الأرقام ('+items.length+')';
  btn.setAttribute('aria-expanded',open?'true':'false');
}
btn.onclick=function(){open=!open;apply()};
apply();
ng.insertAdjacentElement('afterend',wrap);
})();

/* nav "more" group: close after picking a link or tapping outside */
(function(){
var nm=document.getElementById('nav-more');
if(!nm)return;
nm.addEventListener('click',function(e){if(e.target.closest('a'))nm.removeAttribute('open')});
document.addEventListener('click',function(e){if(!nm.contains(e.target))nm.removeAttribute('open')});
})();

/* every section folds closed below the hero; every link that points at one opens it first */
(function(){
var FOLD=['about','people','world','journey','growth','certs','projects','worlds','built','lab','ecosystem','albums','writing','moments','words','qod','downloads','docs2','newwork','status','contact'];
FOLD.forEach(function(id){
  var s=document.getElementById(id);if(!s)return;
  var h2=s.querySelector('h2');if(!h2)return;
  var d=document.createElement('details');d.className='fold';
  var sum=document.createElement('summary');sum.appendChild(h2);
  var body=document.createElement('div');body.className='fold-body';
  while(s.firstChild)body.appendChild(s.firstChild);
  d.appendChild(sum);d.appendChild(body);s.appendChild(d);
  s.classList.add('folded');
});
function openFold(id){
  var s=document.getElementById(id);if(!s)return;
  var d=s.querySelector('details.fold');if(d&&!d.open)d.open=true;
}
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');if(!a)return;
  openFold(a.getAttribute('href').slice(1));
});
if(location.hash.length>1)openFold(location.hash.slice(1));
window.addEventListener('hashchange',function(){openFold(location.hash.slice(1))});
})();

/* deep link: #cert-<issuer> opens the certificates fold and applies that issuer filter */
(function(){
var m=/^#cert-([a-z0-9-]+)$/.exec(location.hash);
if(!m)return;
var sec=document.getElementById('certs');if(!sec)return;
var d=sec.querySelector('details.fold');if(d)d.open=true;
var btn=document.querySelector('#cert-filter button[data-f="'+m[1]+'"]');
if(btn)btn.click();
setTimeout(function(){sec.scrollIntoView()},60);
})();
