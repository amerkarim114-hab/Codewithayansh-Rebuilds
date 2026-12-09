import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const X=window.WX,W=window.WD;
const S={pa:30,la:31,pb:35,lb:139,ut:9,color:'rg',reg:'All',pick:'A',spin:true};
const REG={'Africa':'#f59e0b','Asia':'#ef4444','Europe':'#3b82f6','North America':'#22c55e','South America':'#a855f7','Oceania':'#14b8a6','Antarctica':'#e5e7eb'};
W.forEach(c=>{c.ar=X.area(c);c.d=c.p/c.ar;c.gp=c.g>0?c.g*1e6/c.p:null;});
let sel=null;
function ramp(t){t=Math.max(0,Math.min(1,t));const h=240-240*t;return `hsl(${h},75%,52%)`;}
function colourOf(c){if(S.color==='rg')return REG[c.c]||'#64748b';
 if(S.color==='po')return ramp((Math.log10(c.p)-4.5)/(9.2-4.5));
 if(S.color==='gd')return c.gp?ramp((Math.log10(c.gp)-2.7)/(5-2.7)):'#475569';
 return ramp((Math.log10(Math.max(c.d,.1))+1)/(3.5+1));}
const LEG={rg:'colour = region',po:'blue = fewest people, red = most (log scale, 2019 estimates)',gd:'blue = lowest GDP per person, red = highest (log scale, grey = no GDP in data)',dn:'blue = sparse, red = dense (people per km2, log scale)'};
const tex=document.createElement('canvas');tex.width=4096;tex.height=2048;const tg=tex.getContext('2d');
const px=(lon,lat)=>[(lon+180)/360*4096,(90-lat)/180*2048];
function paint(){tg.fillStyle='#0b2540';tg.fillRect(0,0,4096,2048);tg.strokeStyle='rgba(255,255,255,.10)';tg.lineWidth=1;for(let lo=-180;lo<=180;lo+=30){const x=px(lo,0)[0];tg.beginPath();tg.moveTo(x,0);tg.lineTo(x,2048);tg.stroke();}for(let la=-90;la<=90;la+=30){const y=px(0,la)[1];tg.beginPath();tg.moveTo(0,y);tg.lineTo(4096,y);tg.stroke();}
 W.forEach(c=>{const on=S.reg==='All'||c.c===S.reg;tg.globalAlpha=on?1:.18;tg.fillStyle=colourOf(c);tg.strokeStyle='#0b1220';tg.lineWidth=1.5;c.r.forEach(r=>{tg.beginPath();r.forEach((p,i)=>{const q=px(p[0],p[1]);i?tg.lineTo(q[0],q[1]):tg.moveTo(q[0],q[1]);});tg.closePath();tg.fill();tg.stroke();});});
 tg.globalAlpha=1;if(sel){tg.strokeStyle='#ffffff';tg.lineWidth=5;sel.r.forEach(r=>{tg.beginPath();r.forEach((p,i)=>{const q=px(p[0],p[1]);i?tg.lineTo(q[0],q[1]):tg.moveTo(q[0],q[1]);});tg.closePath();tg.stroke();});}
 if(texture)texture.needsUpdate=true;$('sLeg')&&($('sLeg').textContent=LEG[S.color]);}
let texture=null;
const n0=v=>Math.round(v).toLocaleString('en-US');
function info(){const c=sel;if(!c){$('hSub').textContent='Click a country on the globe, or choose one from the list.';return;}
 $('hTitle').textContent=c.n;$('hSub').textContent=c.c+(c.s?' · '+c.s:'')+'. Population '+n0(c.p)+' ('+c.py+' estimate). '+(c.g>0?'GDP '+n0(c.g)+' million US dollars ('+c.gy+'), about '+n0(c.gp)+' per person. ':'No GDP value in the data. ')+'Area about '+n0(c.ar)+' km2 (measured from the outline), density '+(c.d>=10?n0(c.d):c.d.toFixed(1))+' per km2.'+(c.i?' Income group: '+c.i+'.':'')+' Source: Natural Earth.';}
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x03060c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,0.1,400);camera.position.set(11,5,6);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5;controls.minDistance=6;controls.maxDistance=24;
scene.add(new THREE.AmbientLight(0xffffff,.9));const sun=new THREE.DirectionalLight(0xffffff,1.3);scene.add(sun);
const RAD=4;texture=new THREE.CanvasTexture(tex);texture.anisotropy=8;texture.colorSpace=THREE.SRGBColorSpace;
const globe=new THREE.Mesh(new THREE.SphereGeometry(RAD,96,64),new THREE.MeshStandardMaterial({map:texture,roughness:.9}));scene.add(globe);
const wp=(lat,lon,r)=>{const v=X.vec(lat,lon);return new THREE.Vector3(v[0]*r,v[1]*r,v[2]*r);};
function label(txt,col){const cw=Math.max(160,txt.length*14+30);const c=document.createElement('canvas');c.width=cw;c.height=56;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.85)';g.fillRect(0,0,cw,56);g.strokeStyle=col;g.strokeRect(1,1,cw-2,54);g.fillStyle='#fff';g.font='bold 22px sans-serif';g.textAlign='center';g.fillText(txt,cw/2,36);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(cw/150,56/150,1);sp.renderOrder=9;return sp;}
const mk=(col)=>new THREE.Mesh(new THREE.SphereGeometry(.09,16,16),new THREE.MeshBasicMaterial({color:col}));
const mA=mk(0xfbbf24),mB=mk(0x22d3ee),lA=label('A','#fbbf24'),lB=label('B','#22d3ee'),plane=new THREE.Mesh(new THREE.SphereGeometry(.07,12,12),new THREE.MeshBasicMaterial({color:0xffffff}));
scene.add(mA,mB,lA,lB,plane);let arc=null;
function setArc(){if(arc){scene.remove(arc);arc.geometry.dispose();}const a=X.vec(S.pa,S.la),b=X.vec(S.pb,S.lb),pts=[];for(let i=0;i<=120;i++){const t=i/120,v=X.slerp(a,b,t),h=RAD*(1.004+.05*Math.sin(Math.PI*t)*Math.min(1,X.hav(S.pa,S.la,S.pb,S.lb)/8000));pts.push(new THREE.Vector3(v[0]*h,v[1]*h,v[2]*h));}arc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffffff}));arc.userData.pts=pts;scene.add(arc);
 mA.position.copy(wp(S.pa,S.la,RAD*1.01));mB.position.copy(wp(S.pb,S.lb,RAD*1.01));lA.position.copy(wp(S.pa,S.la,RAD*1.12));lB.position.copy(wp(S.pb,S.lb,RAD*1.12));}
function sunPos(){const lon=-15*(S.ut-12);const v=wp(0,lon,50);sun.position.copy(v);}
function refresh(){const d=X.hav(S.pa,S.la,S.pb,S.lb);$('stA').textContent=Math.round(d).toLocaleString('en-US');$('stB').textContent=X.bearing(S.pa,S.la,S.pb,S.lb).toFixed(1)+'°';const f=h=>{const m=Math.round(h*60);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};$('stC').textContent=f(X.solar(S.ut,S.la))+' | '+f(X.solar(S.ut,S.lb));
 setArc();sunPos();window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
const sc=$('scope'),sx=sc.getContext('2d');
function drawScope(){const Wd=sc.width,H=sc.height,x0=8,x1=Wd-8,y0=H-8,y1=24;sx.fillStyle='#05070f';sx.fillRect(0,0,Wd,H);const X2=l=>x0+(x1-x0)*(l+180)/360,Y2=p=>y0-(y0-y1)*(p+90)/180;
 sx.fillStyle='#16324a';W.forEach(c=>{if(S.reg!=='All'&&c.c!==S.reg)return;c.r.forEach(r=>{sx.beginPath();r.forEach((p,i)=>{i?sx.lineTo(X2(p[0]),Y2(p[1])):sx.moveTo(X2(p[0]),Y2(p[1]));});sx.fill();});});
 sx.strokeStyle='#fbbf24';sx.lineWidth=1.5;sx.beginPath();const a=X.vec(S.pa,S.la),b=X.vec(S.pb,S.lb);let pl=null;for(let i=0;i<=100;i++){const v=X.slerp(a,b,i/100),la=Math.asin(v[1])/X.D,lo=Math.atan2(-v[2],v[0])/X.D;if(pl!==null&&Math.abs(lo-pl)>180){sx.stroke();sx.beginPath();sx.moveTo(X2(lo),Y2(la));}else i?sx.lineTo(X2(lo),Y2(la)):sx.moveTo(X2(lo),Y2(la));pl=lo;}sx.stroke();
 sx.strokeStyle='#fff';sx.setLineDash([4,3]);sx.beginPath();sx.moveTo(X2(S.la),Y2(S.pa));sx.lineTo(X2(S.lb),Y2(S.pb));sx.stroke();sx.setLineDash([]);
 [[S.pa,S.la,'#fbbf24'],[S.pb,S.lb,'#22d3ee']].forEach(q=>{sx.fillStyle=q[2];sx.beginPath();sx.arc(X2(q[1]),Y2(q[0]),4,0,7);sx.fill();});
 sx.fillStyle='#fbbf24';sx.font='12px sans-serif';sx.fillText('flat map: great circle (gold) vs straight line (white dashes)',8,16);}
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let down=null;
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
canvas.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);const h=ray.intersectObject(globe)[0];if(!h)return;pick(h.point);});
function pick(p){const lp=globe.worldToLocal(p.clone()).normalize();const lat=Math.asin(lp.y)/X.D,lon=Math.atan2(-lp.z,lp.x)/X.D;const c=X.findCountry(lat,lon,W);
 if(S.pick==='A'){S.pa=Math.round(lat);S.la=Math.round(lon);$('rPa').value=S.pa;$('rLa').value=S.la;$('oPa').textContent=S.pa;$('oLa').textContent=S.la;}else{S.pb=Math.round(lat);S.lb=Math.round(lon);$('rPb').value=S.pb;$('rLb').value=S.pb===undefined?0:S.lb;$('oPb').textContent=S.pb;$('oLb').textContent=S.lb;}
 select(c);refresh();}
function select(c){sel=c;if(c)$('sCt').value=c.n;info();paint();window.WXLAB.sel=c;}
const ids=W.map((c,i)=>i).sort((a,b)=>W[a].n.localeCompare(W[b].n));$('sCt').innerHTML='<option value="">(choose)</option>'+ids.map(i=>'<option>'+W[i].n.replace(/&/g,'&amp;')+'</option>').join('');
$('sCt').onchange=()=>{const c=W.find(q=>q.n===$('sCt').value);if(c){select(c);const r=c.r.reduce((m,q)=>q.length>m.length?q:m,c.r[0]);let sl=0,so=0;r.forEach(p=>{sl+=p[1];so+=p[0];});const la=sl/r.length,lo=so/r.length;controls.autoRotate=false;S.spin=false;$('btnSpin').setAttribute('aria-pressed','false');const v=wp(la,lo,13);camera.position.copy(globe.localToWorld(v));}};
const bindS=(id,out,key)=>$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=S[key];refresh();});
bindS('rPa','oPa','pa');bindS('rLa','oLa','la');bindS('rPb','oPb','pb');bindS('rLb','oLb','lb');bindS('rUt','oUt','ut');
const colB={cRg:'rg',cPo:'po',cGd:'gd',cDn:'dn'};Object.keys(colB).forEach(id=>$(id).onclick=()=>{S.color=colB[id];Object.keys(colB).forEach(k=>$(k).setAttribute('aria-pressed',String(k===id)));paint();});
$('sRg').onchange=()=>{S.reg=$('sRg').value;paint();};
$('bPA').onclick=()=>{S.pick='A';$('bPA').setAttribute('aria-pressed','true');$('bPB').setAttribute('aria-pressed','false');};$('bPB').onclick=()=>{S.pick='B';$('bPB').setAttribute('aria-pressed','true');$('bPA').setAttribute('aria-pressed','false');};
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.WXLAB={S,sel:null,refresh,select,pick,paint,setColor:k=>{S.color=k;paint();}};
let last=performance.now(),fa=0,fn=0,tr=0,ph=0;
function frame(now){const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;ph+=dt;const pts=arc.userData.pts;const u=(ph*.12)%1,i=Math.min(pts.length-1,Math.floor(u*pts.length));plane.position.copy(pts[i]);
 if(++tr%2===0)drawScope();controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
paint();refresh();info();requestAnimationFrame(frame);
}
