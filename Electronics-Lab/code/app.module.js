import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const L=window.EL;
const S={mode:'di',V:0.65,Ib:20,beta:100,g:0,a:0,b:0,spin:true};
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,400);camera.position.set(0,5,14);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const ls=txt.split('\n'),cw=Math.max(300,Math.max(...ls.map(t=>t.length))*13+30);const c=document.createElement('canvas');c.width=cw;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,cw,96);g.strokeStyle=col;g.strokeRect(1,1,cw-2,94);g.fillStyle='#eef6ff';g.font='bold 22px sans-serif';g.textAlign='center';ls.forEach((t,i)=>g.fillText(t,cw/2,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));const ww=(w||2.6)*cw/300;sp.scale.set(ww,ww*96/cw*(ls.length>1?1:1)*(ls.length>1?1:1),1);sp.renderOrder=9;return sp;}

function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}car=[];}
let car=[],tr=0,lamp=null,sw=[],outBall=null;
const box=(w,h,d,col,x,y,z,op)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,transparent:op<1,opacity:op||1}));m.position.set(x,y,z);group.add(m);return m;};
const ball=(col,r)=>new THREE.Mesh(new THREE.SphereGeometry(r||.16,10,10),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.5}));
let depl=null;
function buildDi(){
 box(5,2.6,2.6,0x7f1d1d,-2.6,0,0,.35);box(5,2.6,2.6,0x1e3a8a,2.6,0,0,.35);
 depl=box(1,2.7,2.7,0x94a3b8,0,0,0,.45);
 const lp=label('P side (holes +)','#f87171',2.6);lp.position.set(-2.6,2.2,0);group.add(lp);const ln=label('N side (electrons -)','#60a5fa',2.8);ln.position.set(2.6,2.2,0);group.add(ln);
 const ld=label('depletion region','#94a3b8',2.4);ld.position.set(0,-2.2,0);group.add(ld);
 for(let i=0;i<26;i++){const h=ball(0xf87171);h.position.set(-5+Math.random()*5,(Math.random()-.5)*2.2,(Math.random()-.5)*2.2);h.userData={d:1};group.add(h);car.push(h);}
 for(let i=0;i<26;i++){const h=ball(0x60a5fa,.13);h.position.set(Math.random()*5,(Math.random()-.5)*2.2,(Math.random()-.5)*2.2);h.userData={d:-1};group.add(h);car.push(h);}
 camera.position.set(-1.5,3,11);controls.target.set(-1.5,0,0);}
function buildTr(){
 box(3.5,2.6,2.6,0x1e3a8a,-3.3,0,0,.4);box(1.2,2.6,2.6,0x7f1d1d,-.95,0,0,.5);box(3.5,2.6,2.6,0x1e3a8a,1.9,0,0,.4);
 const a=label('emitter (N)','#60a5fa',2.2);a.position.set(-3.3,2.1,0);group.add(a);const b=label('base (P)','#f87171',1.8);b.position.set(-.95,2.1,0);group.add(b);const c=label('collector (N)','#60a5fa',2.4);c.position.set(1.9,2.1,0);group.add(c);
 const lc=label('Ib small  ->  Ic = beta x Ib large','#fbbf24',4.4);lc.position.set(-.6,-2.4,0);group.add(lc);
 for(let i=0;i<40;i++){const h=ball(0x60a5fa,.12);h.position.set(-5+Math.random()*7,(Math.random()-.5)*2.2,(Math.random()-.5)*2.2);h.userData={d:1,kind:'c',id:i};group.add(h);car.push(h);}
 for(let i=0;i<10;i++){const h=ball(0xf87171,.12);h.position.set(-.95,-3+Math.random()*2,(Math.random()-.5)*2);h.userData={d:1,kind:'b',id:i};group.add(h);car.push(h);}
 camera.position.set(-2,3,12);controls.target.set(-2.5,0,0);}
function gateBox(){}
function buildLg(){
 sw=[];for(let i=0;i<2;i++){const s=box(1.2,.5,1.2,0x334155,-5,i?-1.6:1.6,0);sw.push(s);const l=label(i?'B':'A','#94a3b8',.9);l.position.set(-5,(i?-1.6:1.6)+.8,0);group.add(l);
  const w=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,4,8),new THREE.MeshStandardMaterial({color:0x64748b}));w.rotation.z=Math.PI/2;w.position.set(-2.8,i?-1.6:1.6,0);group.add(w);}
 box(3,3.8,1.4,0x1e293b,0,0,0);const gl=label(L.gates[S.g],'#fbbf24',2);gl.position.set(0,0,.9);group.add(gl);
 const wo=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.6,8),new THREE.MeshStandardMaterial({color:0x64748b}));wo.rotation.z=Math.PI/2;wo.position.set(2.9,0,0);group.add(wo);
 outBall=ball(0x444444,.7);outBall.position.set(5,0,0);group.add(outBall);const lo=label('output','#94a3b8',1.4);lo.position.set(5,1.4,0);group.add(lo);
 camera.position.set(-2,2,14);controls.target.set(-2,0,0);setGate();}
function setGate(){const o=L.gate(S.g,S.a,S.b);[S.a,S.b].forEach((v,i)=>{if(sw[i]){sw[i].material.color.set(v?0x4ade80:0x334155);sw[i].material.emissive.set(v?0x14532d:0x000000);}});
 if(outBall){outBall.material.color.set(o?0xfbbf24:0x444444);outBall.material.emissive.set(o?0xfbbf24:0x000000);}}
function build(){clear();S.mode==='di'?buildDi():S.mode==='tr'?buildTr():buildLg();refresh();}
const sc=$('scope'),sx=sc.getContext('2d');
function refresh(){
 if(S.mode==='di'){const I=L.diodeI(S.V);$('sA').textContent='current (mA)';$('stA').textContent=(I*1e3).toPrecision(3);$('sB').textContent='state';$('stB').textContent=S.V>0.5?'conducts':S.V>0?'weak':'blocks';$('sC').textContent='voltage (V)';$('stC').textContent=S.V.toFixed(2);}
 else if(S.mode==='tr'){const r=L.transistor(S.Ib*1e-6,S.beta);$('sA').textContent='Ic (mA)';$('stA').textContent=(r.Ic*1e3).toPrecision(3);$('sB').textContent='region';$('stB').textContent=r.region;$('sC').textContent='Vce (V)';$('stC').textContent=r.Vce.toFixed(2);}
 else{const o=L.gate(S.g,S.a,S.b);$('sA').textContent='output';$('stA').textContent=o;$('sB').textContent='gate';$('stB').textContent=L.gates[S.g];$('sC').textContent='inputs A B';$('stC').textContent=S.a+' '+S.b;}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
function drawScope(){const W=sc.width,H=sc.height;sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);
 const sh=window.__shim;sh.clearRect(0,0,0,0);
 if(S.mode==='di'){window.__gfx.iv(sx,W,H,0,S.V);}
 else if(S.mode==='tr'){window.__gfx.tr(sx,W,H,0,S.Ib*1e-6,S.beta);}
 else{sx.fillStyle='#fbbf24';sx.font='12px sans-serif';sx.fillText(L.gates[S.g]+' truth table (A B -> output); your row is white',10,16);const rows=[[0,0],[0,1],[1,0],[1,1]];rows.forEach((r,i)=>{const o=L.gate(S.g,r[0],r[1]),y=44+i*24,me=r[0]===S.a&&r[1]===S.b;sx.fillStyle=me?'#fff':'#94a3b8';sx.font=(me?'bold ':'')+'16px sans-serif';sx.fillText('A='+r[0]+'  B='+r[1]+'   ->   output '+o,30,y);});}}
let last=performance.now(),fa=0,fn=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(S.mode==='di'){const I=L.diodeI(S.V),sp=S.V>0.2?Math.max(0,Math.min(1,(Math.log10(Math.max(I,1e-12))+6)/4))*5:0,wd=Math.max(.25,Math.min(2.6,1.0-S.V*1.4+.4));depl.scale.x=wd;
  car.forEach(h=>{if(sp>0){h.position.x+=h.userData.d*sp*dt;if(h.position.x>5.2)h.position.x=-5.2;if(h.position.x<-5.2)h.position.x=5.2;}else{h.position.y+=(Math.random()-.5)*.02;h.position.z+=(Math.random()-.5)*.02;}});}
 else if(S.mode==='tr'){const r=L.transistor(S.Ib*1e-6,S.beta),nC=Math.round(Math.min(40,r.Ic*1e3*5)),nB=Math.round(Math.min(10,S.Ib/10)),sp=1+Math.min(4,r.Ic*1e3);
  car.forEach(h=>{const u=h.userData;if(u.kind==='c'){h.visible=u.id<nC;if(h.visible){h.position.x+=sp*dt;if(h.position.x>3.6)h.position.x=-5;}}else{h.visible=u.id<nB;if(h.visible){h.position.y+=dt*2;if(h.position.y>-.3)h.position.y=-3;}}});}
 if(++tr%2===0)drawScope();
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const SUB={di:'A PN junction: holes (red) in the P side and electrons (blue) in the N side. Forward voltage above about 0.5 V narrows the depletion region and the carriers stream across (current); reverse voltage widens it and almost nothing flows. The widths and speeds are drawn to show the idea, the current in the box comes from the Shockley formula.',tr:'An NPN transistor: electrons (blue) flow from the emitter to the collector, and the base current (red) controls how many. Ic = beta x Ib until the circuit saturates (Vcc = 9 V, Rc = 1 kilo-ohm gives at most 8.8 mA). Conventional current points the opposite way to the electron flow.',lg:'A logic gate with two switches A and B. A lit green switch is 1, dark is 0. The output lamp lights (1) according to the gate: AND needs both, OR needs one, NAND and NOR are the opposites, XOR needs exactly one. Click the input buttons and change the gate type.'};
function sync(){document.querySelectorAll('#hud [data-m]').forEach(l=>{l.style.display=l.dataset.m===S.mode?'':'none';});}
function setMode(m){S.mode=m;['Di','Tr','Lg'].forEach(k=>$('b'+k).setAttribute('aria-pressed',String(k.toLowerCase()===m)));$('hTitle').textContent={di:'PN junction diode',tr:'Transistor',lg:'Logic gate'}[m];$('hSub').textContent=SUB[m];sync();build();}
const bind=(id,out,key,fmt)=>$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=fmt?fmt(S[key]):S[key];if(S.mode==='lg')build();else refresh();});
bind('rV','oV','V');bind('rB','oB','Ib');bind('rT','oT','beta');bind('rG','oG','g',v=>L.gates[v]);
const tg=(id,k,nm)=>$(id).onclick=()=>{S[k]=1-S[k];$(id).textContent='Input '+nm+' = '+S[k];$(id).setAttribute('aria-pressed',String(!!S[k]));setGate();refresh();};tg('bA','a','A');tg('bB','b','B');
$('bDi').onclick=()=>setMode('di');$('bTr').onclick=()=>setMode('tr');$('bLg').onclick=()=>setMode('lg');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.ELLAB={S,build,refresh,setMode};
setMode('di');requestAnimationFrame(frame);
}
