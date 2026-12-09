import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const S={lam:400,I:5,phi:2.1,U:100,mode:'pe',spin:true};
const P=window.PE;
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,300);camera.position.set(1,2,11);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.target.set(0,0,0);controls.autoRotate=true;controls.autoRotateSpeed=.4;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const c=document.createElement('canvas');c.width=300;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,300,96);g.strokeStyle=col;g.strokeRect(1,1,298,94);g.fillStyle='#eef6ff';g.font='bold 22px sans-serif';g.textAlign='center';txt.split('\n').forEach((t,i)=>g.fillText(t,150,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(w||2.6,(w||2.6)*.32*(txt.split('\n').length>1?1.5:1),1);sp.renderOrder=9;return sp;}
const hue=l=>{const t=Math.min(1,Math.max(0,(l-380)/(700-380)));return new THREE.Color().setHSL((270-270*t)/360,1,.55);};
let plate=null,glow=null,parts=[],wave=null,tmr=0,C={},t0=0,tr=0,acc=0;
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse&&o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}plate=null;parts=[];wave=null;}
const dispose=()=>{};
function buildPe(){
 plate=new THREE.Mesh(new THREE.BoxGeometry(.4,4,4),new THREE.MeshStandardMaterial({color:0xb0b7c3,metalness:.8,roughness:.3,emissive:0xff7a00,emissiveIntensity:0}));plate.position.x=-4;group.add(plate);
 const col=new THREE.Mesh(new THREE.BoxGeometry(.2,4,4),new THREE.MeshStandardMaterial({color:0x475569,metalness:.5,roughness:.5}));col.position.x=4;group.add(col);
 const l1=label('metal\nwork function '+S.phi+' eV','#f87171',3);l1.position.set(-4,2.9,0);group.add(l1);
 const l2=label('collector','#38bdf8',2);l2.position.set(4,2.7,0);group.add(l2);
 const l3=label('photons '+S.lam+' nm\n'+C.E.toFixed(2)+' eV each','#fbbf24',3);l3.position.set(1,-3.2,0);group.add(l3);
 camera.position.set(1,2.5,11);
}
function buildDb(){
 const n=6*Math.sqrt(S.U/100),pts=[];for(let i=0;i<=600;i++){const x=-6+10*i/600;pts.push(new THREE.Vector3(x,0,0));}
 wave=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),600,.045,6),new THREE.MeshStandardMaterial({color:0x4ade80,emissive:0x16a34a,emissiveIntensity:.4}));
 wave.userData={n};wave.visible=false;group.add(wave);
 const geo=new THREE.BufferGeometry();wave.userData.line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0x4ade80}));group.add(wave.userData.line);
 wave.userData.upd=(t)=>{const a=[];for(let i=0;i<=600;i++){const x=-6+10*i/600,ph=2*Math.PI*n*i/600-t*3;a.push(x,Math.sin(ph)*1.3,Math.cos(ph)*1.3);}geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));};
 for(let iy=-3;iy<=3;iy++)for(let iz=-3;iz<=3;iz++){const m=new THREE.Mesh(new THREE.SphereGeometry(.16,10,10),new THREE.MeshStandardMaterial({color:0x94a3b8}));m.position.set(5,iy*.7,iz*.7);group.add(m);}
 const l1=label('electron wave\n'+(C.lam*1e9).toFixed(3)+' nm','#4ade80',3);l1.position.set(-2,2.6,0);group.add(l1);
 const l2=label('crystal: atoms about\n0.1 to 0.3 nm apart','#94a3b8',3.2);l2.position.set(5,3,0);group.add(l2);
 camera.position.set(0,3,11);
}
function build(){clear();recompute();S.mode==='pe'?buildPe():buildDb();t0=performance.now()/1000;refresh();}
function recompute(){if(S.mode==='pe'){const E=P.Eev(S.lam);C={E,K:P.Kmax(S.lam,S.phi),l0:P.lam0(S.phi)};}else{const lam=P.dbU(S.U),v=Math.sqrt(2*S.U*P.e/P.me);C={lam,v,K:S.U};}}
function refresh(){recompute();
 if(S.mode==='pe'){$('stA').textContent=C.E.toFixed(3);$('stB').textContent=C.K.toFixed(3);$('stC').textContent=C.l0.toFixed(0);$('sA').textContent='photon energy (eV)';$('sB').textContent='max kinetic energy (eV)';$('sC').textContent='threshold wavelength (nm)';}
 else{$('stA').textContent=(C.lam*1e9).toFixed(4);$('stB').textContent=(C.v/1e6).toFixed(2);$('stC').textContent=C.K.toFixed(0);$('sA').textContent='wavelength (nm)';$('sB').textContent='speed (10^6 m/s)';$('sC').textContent='kinetic energy (eV)';}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
const sc=$('scope'),sx=sc.getContext('2d');
function drawScope(){const W=sc.width,H=sc.height;sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);sx.strokeStyle='rgba(255,255,255,.25)';sx.beginPath();sx.moveTo(30,H-22);sx.lineTo(W-10,H-22);sx.moveTo(30,H-22);sx.lineTo(30,10);sx.stroke();sx.font='11px sans-serif';
 if(S.mode==='pe'){const lmin=200,lmax=700,Kmax=P.Eev(lmin)-1.5;sx.strokeStyle='#fbbf24';sx.lineWidth=2;sx.beginPath();for(let l=lmin;l<=lmax;l+=5){const x=30+(W-40)*(1-(l-lmin)/(lmax-lmin)),y=H-22-(H-40)*P.Kmax(l,S.phi)/Kmax;l===lmin?sx.moveTo(x,y):sx.lineTo(x,y);}sx.stroke();
  const x=30+(W-40)*(1-(S.lam-lmin)/(lmax-lmin)),y=H-22-(H-40)*C.K/Kmax;sx.fillStyle='#f87171';sx.beginPath();sx.arc(x,y,5,0,7);sx.fill();sx.fillStyle='#fbbf24';sx.fillText('max kinetic energy against light colour (left: long wavelength)',36,14);sx.fillStyle='#9fb0cf';sx.fillText('700 nm',32,H-8);sx.fillText('200 nm',W-50,H-8);}
 else{const Umax=500;sx.strokeStyle='#4ade80';sx.lineWidth=2;sx.beginPath();for(let U=10;U<=Umax;U+=5){const x=30+(W-40)*(U-10)/(Umax-10),y=H-22-(H-40)*P.dbU(U)/P.dbU(10);U===10?sx.moveTo(x,y):sx.lineTo(x,y);}sx.stroke();
  const x=30+(W-40)*(S.U-10)/(Umax-10),y=H-22-(H-40)*C.lam/P.dbU(10);sx.fillStyle='#f87171';sx.beginPath();sx.arc(x,y,5,0,7);sx.fill();sx.fillStyle='#4ade80';sx.fillText('wavelength against voltage (10 to 500 V)',36,14);}}
let last=performance.now(),fa=0,fn=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000-t0;
 if(S.mode==='pe'){acc+=dt*S.I*2;let glowK=0;
  while(acc>=1){acc-=1;const m=new THREE.Mesh(new THREE.SphereGeometry(.13,10,10),new THREE.MeshBasicMaterial({color:hue(S.lam)}));m.position.set(4+Math.random()*.5,(Math.random()-.5)*3.4,(Math.random()-.5)*3.4);m.userData={ph:1,v:new THREE.Vector3(-5,0,0)};group.add(m);parts.push(m);}
  for(let i=parts.length-1;i>=0;i--){const m=parts[i],d=m.userData;m.position.addScaledVector(d.v,dt);
   if(d.ph&&m.position.x<=-3.75){if(C.K>0){const sp=1.2+2.2*Math.sqrt(C.K/3);d.ph=0;m.material.color.set(0x38bdf8);m.scale.setScalar(.7);m.position.x=-3.7;d.v=new THREE.Vector3(sp,(Math.random()-.5)*1.2,(Math.random()-.5)*1.2);glowK=1;}else{group.remove(m);parts.splice(i,1);}}
   else if(!d.ph&&m.position.x>=3.9){group.remove(m);parts.splice(i,1);}}
  plate.material.emissiveIntensity=C.K>0?0.15+0.1*Math.sin(t*10):0;}
 else if(wave){wave.userData.upd(t);}
 if(++tr%2===0)drawScope();
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const bind=(id,out,key)=>{$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=$(id).value;build();});};
bind('rL','oL','lam');bind('rI','oI','I');bind('rP','oP','phi');bind('rU','oU','U');
const SUB={pe:'Photons (dots, coloured by wavelength) hit a metal plate. A photon of energy h f frees one electron only if h f is bigger than the work function. The electrons (blue) leave with at most Kmax = h f - work function, then fly to the collector. Below the threshold nothing comes out, however bright the light. Brightness only changes how many photons arrive.',db:'An electron accelerated through a voltage U has the wavelength h / sqrt(2 m e U). The green helix is its wave, drawn with a fixed length so the number of crests shows how short the wavelength is. More voltage, shorter wave. Atoms in a crystal are about as far apart as these wavelengths, which is why electrons diffract.'};
function setMode(m){S.mode=m;$('bPe').setAttribute('aria-pressed',String(m==='pe'));$('bDb').setAttribute('aria-pressed',String(m==='db'));$('gPe').style.display=m==='pe'?'block':'none';$('gDb').style.display=m==='db'?'block':'none';$('hTitle').textContent=m==='pe'?'Photoelectric effect':'Matter waves';$('hSub').textContent=SUB[m];build();}
$('bPe').onclick=()=>setMode('pe');$('bDb').onclick=()=>setMode('db');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.PELAB={S,build,refresh,setMode,get C(){return C;}};
setMode('pe');requestAnimationFrame(frame);
}
