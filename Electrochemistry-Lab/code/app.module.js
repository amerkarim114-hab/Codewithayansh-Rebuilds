import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const L=window.EC;
const S={mode:'ce',an:'Zn',ca:'Cu',Ca:1,Cc:1,T:298,me:'Cu',I:2,tm:60,spin:true};
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,400);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const cw=Math.max(300,txt.length*14+30);const c=document.createElement('canvas');c.width=cw;c.height=60;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,cw,60);g.strokeStyle=col;g.strokeRect(1,1,cw-2,58);g.fillStyle='#eef6ff';g.font='bold 22px sans-serif';g.textAlign='center';g.fillText(txt,cw/2,38);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));const ww=(w||2.6)*cw/300;sp.scale.set(ww,ww*60/cw,1);sp.renderOrder=9;return sp;}
const mat=(c,o)=>new THREE.MeshStandardMaterial({color:c,transparent:o<1,opacity:o||1});
const box=(w,h,d,col,x,y,z,o)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(col,o));m.position.set(x,y,z);group.add(m);return m;};
const sph=(col,r)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,10),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.5}));return m;};
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}elec=[];ions=[];lines=[];}
let elec=[],ions=[],lines=[],an=null,ca=null,beakL=null,beakR=null,prog=0;
function beaker(x,col,name){box(4.4,3.6,3.4,col,x,-.6,0,.25);const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.4,4.4,3.4)),new THREE.LineBasicMaterial({color:0x64748b}));e.position.set(x,-.2,0);group.add(e);const l=label(name,'#94a3b8',2.6);l.position.set(x,-3.2,0);group.add(l);}
function build(){clear();prog=0;
 if(S.mode==='ce'){const ea=L.M[S.an],ec=L.M[S.ca];
  beaker(-3.4,0x38bdf8,S.an+' ion solution');beaker(3.4,0xf59e0b,S.ca+' ion solution');
  an=box(.7,4,1.4,ea.col,-3.4,-.2,0);ca=box(.7,4,1.4,ec.col,3.4,-.2,0);
  const la=label('anode '+S.an+' (-)','#f87171',2.4);la.position.set(-3.4,2.6,0);group.add(la);const lc=label('cathode '+S.ca+' (+)','#60a5fa',2.4);lc.position.set(3.4,2.6,0);group.add(lc);
  box(8.2,.12,.12,0x94a3b8,0,2.1,0);box(.12,1.2,.12,0x94a3b8,-3.4,1.6,0);box(.12,1.2,.12,0x94a3b8,3.4,1.6,0);
  box(6,.5,.9,0x64748b,0,.9,-1.2,.8);const ls=label('salt bridge','#94a3b8',1.8);ls.position.set(0,1.6,-1.2);group.add(ls);
  for(let i=0;i<18;i++){const p=sph(0x60a5fa,.1);p.userData={ph:i/18};group.add(p);elec.push(p);}
  for(let i=0;i<26;i++){const p=sph(i%2?0x22d3ee:0xfbbf24,.12);p.userData={side:i%2?1:-1,x:(Math.random()-.5)*3,y:-2+Math.random()*2.6,z:(Math.random()-.5)*2.4,v:Math.random()+.5};group.add(p);ions.push(p);}
  camera.position.set(0,3,15);controls.target.set(0,-.3,0);}
 else{const m=L.M[S.me];beaker(0,0x38bdf8,S.me+' ion solution');
  an=box(.5,3.6,1.6,0x6b7280,-1.4,-.3,0);ca=box(.5,3.6,1.6,m.col,1.4,-.3,0);
  const la=label('anode (+)','#f87171',1.8);la.position.set(-1.4,2.4,0);group.add(la);const lc=label('cathode (-): '+S.me+' plates here','#60a5fa',3.4);lc.position.set(1.8,2.6,0);group.add(lc);
  box(2.9,.12,.12,0x94a3b8,0,2,0);box(.12,1.2,.12,0x94a3b8,-1.4,1.5,0);box(.12,1.2,.12,0x94a3b8,1.4,1.5,0);box(1,.7,.8,0x1e293b,0,2.4,0);const lb=label('power supply','#94a3b8',1.8);lb.position.set(-1.6,3.5,0);group.add(lb);
  for(let i=0;i<24;i++){const p=sph(m.col,.12);p.userData={x:-1+Math.random()*2,y:-2+Math.random()*2.6,z:(Math.random()-.5)*2.4,v:Math.random()+.5};group.add(p);ions.push(p);}
  camera.position.set(0,2.5,11);controls.target.set(0,-.2,0);}
 refresh();}
const sc=$('scope'),sx=sc.getContext('2d');
function cur(){return L.Ecell(S.an,S.ca,S.Ca,S.Cc,S.T);}
function refresh(){
 if(S.mode==='ce'){const e=cur();$('sA').textContent='E (V)';$('stA').textContent=e.E.toFixed(3);$('sB').textContent='E0 (V), n';$('stB').textContent=e.E0.toFixed(2)+', '+e.n;$('sC').textContent='Q';$('stC').textContent=+e.Q.toPrecision(3);}
 else{const m=L.M[S.me],g=L.mass(m.M,S.I,S.tm*60,m.n);$('sA').textContent='mass (g)';$('stA').textContent=+g.toPrecision(4);$('sB').textContent='charge (C)';$('stB').textContent=Math.round(S.I*S.tm*60);$('sC').textContent='mol e-';$('stC').textContent=+(S.I*S.tm*60/L.F).toPrecision(3);}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
function drawScope(){const W=sc.width,H=sc.height,x0=40,x1=W-12,y0=H-26,y1=30;sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);sx.strokeStyle='#475569';sx.beginPath();sx.moveTo(x0,y1);sx.lineTo(x0,y0);sx.lineTo(x1,y0);sx.stroke();sx.font='12px sans-serif';
 if(S.mode==='ce'){const e=cur();sx.strokeStyle='#4ade80';sx.lineWidth=2;sx.beginPath();for(let i=0;i<=100;i++){const lq=-6+12*i/100,E=e.E0-L.R*S.T/(e.n*L.F)*lq,y=y0-(y0-y1)*(E-(e.E0-.3))/.6;i?sx.lineTo(x0+(x1-x0)*i/100,Math.max(y1,Math.min(y0,y))):sx.moveTo(x0,Math.max(y1,Math.min(y0,y)));}sx.stroke();
  const lq=Math.max(-6,Math.min(6,Math.log(e.Q))),y=y0-(y0-y1)*(e.E-(e.E0-.3))/.6;sx.fillStyle='#fbbf24';sx.beginPath();sx.arc(x0+(x1-x0)*(lq+6)/12,Math.max(y1,Math.min(y0,y)),5,0,7);sx.fill();sx.fillText('E against ln Q (your cell is the dot)',8,16);}
 else{const m=L.M[S.me],g=L.mass(m.M,S.I,S.tm*60,m.n);sx.strokeStyle='#f59e0b';sx.lineWidth=2;sx.beginPath();sx.moveTo(x0,y0);sx.lineTo(x1,y1);sx.stroke();sx.fillStyle='#fbbf24';sx.beginPath();sx.arc(x0+(x1-x0)*prog,y0-(y0-y1)*prog,5,0,7);sx.fill();sx.fillText('mass plated against time: '+(g*prog).toPrecision(3)+' g of '+g.toPrecision(3)+' g',8,16);}}
let last=performance.now(),fa=0,fn=0,tr=0,ph=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;ph+=dt;
 if(S.mode==='ce'){const e=cur(),dir=e.E>=0?1:-1,sp=Math.min(1,Math.abs(e.E)/1.5);
  elec.forEach(p=>{let u=(p.userData.ph+ph*.15*sp*dir)%1;if(u<0)u+=1;const ex=dir>0?-3.4:3.4,tx=dir>0?3.4:-3.4;const x=ex+(tx-ex)*u;p.position.set(x,2.1,0);p.visible=sp>0.01;});
  ions.forEach(p=>{const u=p.userData;p.position.set((u.side<0?-3.4:3.4)+u.x*0.9+Math.sin(ph*u.v+u.z)*.3,u.y+Math.sin(ph*u.v)*.15,u.z);});
  const f=(ph*.05*sp)%1;an.scale.x=Math.max(.3,1-.5*f*dir*(dir>0?1:-1));ca.scale.x=1+.5*f*(dir>0?1:0);}
 else{prog=(ph*.12)%1;ca.scale.x=1+prog*3;ca.position.x=1.4-.25*prog*3*0+0;ions.forEach(p=>{const u=p.userData;p.position.set(u.x*0.95+Math.sin(ph*u.v)*.1+prog*0,u.y+Math.sin(ph*u.v+u.z)*.1,u.z);const tgt=1.1;p.position.x+=((tgt)-p.position.x)*Math.max(0,Math.sin(ph*u.v)*.3);});}
 if(++tr%2===0)drawScope();if(tr%6===0)refresh();
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const SUB={ce:'Electrons (blue) leave the anode, the metal with the lower E0, and flow to the cathode. Voltage = E0 plus the Nernst correction. Textbook two-decimal E0 values, ideal solutions.',el:'Current I for time t carries charge I t. Faraday: m = M I t / (n F). The plate grows in a repeating time-lapse that ends at the exact mass.'};
function sync(){document.querySelectorAll('#hud [data-m]').forEach(l=>{l.style.display=l.dataset.m===S.mode?'':'none';});}
function setMode(m){S.mode=m;$('bCe').setAttribute('aria-pressed',String(m==='ce'));$('bEl').setAttribute('aria-pressed',String(m==='el'));$('hTitle').textContent=m==='ce'?'Galvanic cell':'Electrolysis (Faraday)';$('hSub').textContent=SUB[m];sync();build();}
const bind=(id,out,key,rb)=>$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=S[key];if(rb)build();else refresh();});
bind('rCa','oCa','Ca');bind('rCc','oCc','Cc');bind('rT','oT','T');bind('rI','oI','I');bind('rM','oM','tm');
$('sAn').value=S.an;$('sCa').value=S.ca;
$('sAn').onchange=()=>{S.an=$('sAn').value;build();};$('sCa').onchange=()=>{S.ca=$('sCa').value;build();};$('sMe').onchange=()=>{S.me=$('sMe').value;build();};
$('bCe').onclick=()=>setMode('ce');$('bEl').onclick=()=>setMode('el');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.ECLAB={S,build,refresh,setMode};
setMode('ce');requestAnimationFrame(frame);
}
