import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const S={N:100,f:1,v:2,B:0.5,mode:'mag',spin:true};
const M=window.IND, SC=25, RS=M.a*SC, RSC=5, SLOW=0.5;
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,300);camera.position.set(3,4,8);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.target.set(0,0,0);controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.75));const k=new THREE.DirectionalLight(0xffffff,1.3);k.position.set(6,14,8);scene.add(k);
const board=new THREE.Mesh(new THREE.BoxGeometry(26,.3,10),new THREE.MeshStandardMaterial({color:0x1b2430,roughness:.85}));board.position.y=-2.4;scene.add(board);
const group=new THREE.Group();scene.add(group);
function label(txt,x,y,z,col){const c=document.createElement('canvas');c.width=300;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.78)';g.fillRect(0,0,300,96);g.strokeStyle=col||'#fbbf24';g.strokeRect(1,1,298,94);g.fillStyle='#eef6ff';g.font='bold 24px sans-serif';g.textAlign='center';txt.split('\n').forEach((t,i)=>g.fillText(t,150,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(3,.96,1);sp.position.set(x,y,z);sp.renderOrder=9;return sp;}
const copper=new THREE.MeshStandardMaterial({color:0xd4a373,metalness:.6,roughness:.35});
let rings=[],magnet=null,rod=null,arrows={},C={},t0=0,rodX=0,tr=[],tq=0;
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse&&o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}rings=[];magnet=null;rod=null;arrows={};tr=[];}
function buildMag(){
 const n=Math.min(14,Math.max(2,Math.round(S.N/10))),len=0.04*SC;
 for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(RS,.04,8,48),new THREE.MeshStandardMaterial({color:0xd4a373,metalness:.6,roughness:.35,emissive:0xff8800,emissiveIntensity:0}));m.rotation.y=Math.PI/2;m.position.x=-len/2+len*i/(n-1);group.add(m);rings.push(m);}
 magnet=new THREE.Group();const h=0.015*SC;
 const nb=new THREE.Mesh(new THREE.BoxGeometry(h,h*.9,h*.9),new THREE.MeshStandardMaterial({color:0xdc2626}));nb.position.x=h/2;const sb=new THREE.Mesh(new THREE.BoxGeometry(h,h*.9,h*.9),new THREE.MeshStandardMaterial({color:0x2563eb}));sb.position.x=-h/2;magnet.add(nb,sb);group.add(magnet);
 group.add(label('coil N = '+S.N+', r = 3 cm',0,2.2,0,'#fbbf24'));group.add(label('magnet 1 A·m²',0,-1.6,0,'#f87171'));
 camera.position.set(2.5,3,8.5);
}
function buildRod(){
 const len=2*RSC,sep=M.lr*RSC;
 [-1,1].forEach(s=>{const r=new THREE.Mesh(new THREE.BoxGeometry(len,.12,.14),copper);r.position.set(0,0,s*sep/2);group.add(r);});
 const rs=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,sep+.1),new THREE.MeshStandardMaterial({color:0x374151}));rs.position.set(-len/2,0,0);group.add(rs);
 group.add(label('resistor 2 ohm',-len/2,1,0,'#a3e635'));
 rod=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,sep+.4,16),new THREE.MeshStandardMaterial({color:0xe5e7eb,metalness:.7,roughness:.3,emissive:0xff8800,emissiveIntensity:0}));rod.rotation.x=Math.PI/2;group.add(rod);
 for(let ix=-4;ix<=4;ix++)for(let iz=-1;iz<=1;iz++){group.add(new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(ix*len/9,2.2,iz*sep/1.6),1.4,0x60a5fa,.26,.15));}
 group.add(label('B into the board',-3,3.1,0,'#60a5fa'));
 arrows.I=new THREE.ArrowHelper(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,.6,sep/2),sep,0xfbbf24,.3,.2);group.add(arrows.I);
 arrows.Fm=new THREE.ArrowHelper(new THREE.Vector3(-1,0,0),new THREE.Vector3(0,.9,0),1.2,0xf87171,.3,.2);group.add(arrows.Fm);
 arrows.Fa=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(0,1.3,0),1.2,0x4ade80,.3,.2);group.add(arrows.Fa);
 group.add(label('green push, red drag',0,-1.5,0,'#a3e635'));
 rod.userData={len,sep};rodX=-len/2+.4;camera.position.set(0,5,10);
}
function build(){clear();S.mode==='mag'?buildMag():buildRod();t0=performance.now()/1000;refresh();}
function refresh(){
 if(S.mode==='mag'){C={peak:M.peakMag(S.N,S.f),pflux:S.N*M.flux(0)};$('stA').textContent=(C.peak*1e3).toFixed(2);$('stC').textContent=(C.pflux*1e6).toFixed(1);
  $('sA').textContent='peak emf (mV)';$('sB').textContent='emf now (mV)';$('sC').textContent='peak flux (µWb)';}
 else{C=M.rod(S.B,S.v);$('stA').textContent=C.emf.toFixed(3);$('stB').textContent=C.I.toFixed(3);$('stC').textContent=C.F.toFixed(4);
  $('sA').textContent='emf = B l v (V)';$('sB').textContent='current I (A)';$('sC').textContent='drag force (N)';}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
const sc=$('scope'),sx=sc.getContext('2d');
function drawScope(){const W=sc.width,H=sc.height;sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);sx.strokeStyle='rgba(255,255,255,.18)';sx.beginPath();sx.moveTo(0,H/2);sx.lineTo(W,H/2);sx.stroke();
 const tn=tr.length?tr[tr.length-1][2]:0;const draw=(idx,col)=>{sx.strokeStyle=col;sx.lineWidth=2;sx.beginPath();tr.forEach((p,i)=>{const x=(p[2]-tn+4)/4*W,y=H/2-p[idx]*(H/2-12);i?sx.lineTo(x,y):sx.moveTo(x,y);});sx.stroke();};
 draw(0,'#38bdf8');draw(1,'#fbbf24');sx.fillStyle='#38bdf8';sx.font='11px sans-serif';sx.fillText('flux',8,14);sx.fillStyle='#fbbf24';sx.fillText('emf',44,14);}
let last=performance.now(),fa=0,fn=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000-t0;let ph=0,em=0;
 if(S.mode==='mag'&&magnet){const w=2*Math.PI*S.f,z=M.A*Math.sin(w*t);magnet.position.x=z*SC;em=M.emfMag(S.N,S.f,t);ph=M.fluxT(S.N,S.f,t);
  const k=Math.min(1,Math.abs(em)/(C.peak||1));rings.forEach(r=>r.material.emissiveIntensity=1.6*k);$('stB').textContent=(em*1e3).toFixed(2);
  tr.push([ph/(C.pflux||1),em/(C.peak||1),t]);}
 else if(rod){const len=rod.userData.len;rodX+=S.v*RSC*dt*SLOW;if(rodX>len/2-.3)rodX=-len/2+.4;rod.position.x=rodX;rod.material.emissiveIntensity=Math.min(1.5,C.emf*1.2);
  arrows.I.position.set(rodX,.6,rod.userData.sep/2);arrows.Fm.position.set(rodX,.9,0);arrows.Fm.setLength(.4+Math.min(2,C.F*40),.3,.2);arrows.Fa.position.set(rodX-0.0,1.3,0);arrows.Fa.setLength(.4+Math.min(2,C.F*40),.3,.2);
  const xr=(rodX+len/2-.4)/(len-.7);tr.push([xr*2-1,0.8,t]);}
 while(tr.length&&t-tr[0][2]>4)tr.shift();if(++tq%2===0)drawScope();
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const bind=(id,out,key)=>{$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=S[key];build();});};
bind('rN','oN','N');bind('rF','oF','f');bind('rV','oV','v');bind('rB','oB','B');
function setMode(m){S.mode=m;$('bMag').setAttribute('aria-pressed',String(m==='mag'));$('bRod').setAttribute('aria-pressed',String(m==='rod'));$('gMag').style.display=m==='mag'?'block':'none';$('gRod').style.display=m==='rod'?'block':'none';
 $('hTitle').textContent=m==='mag'?'Magnet and coil':'Rod on rails';
 $('hSub').textContent=m==='mag'?'A small magnet swings through a coil. The flux through the coil changes, so an emf appears: emf = -N dΦ/dt (Faraday). The blue trace is the flux, the amber trace is the emf. More turns or a faster magnet give a bigger emf.':'A rod is pushed at constant speed along rails in a magnetic field, so the area of the circuit grows and flux changes: emf = B l v. The current makes a magnetic force that opposes the motion (Lenz). The blue trace is the flux growing, the amber line the steady emf. Runs at half speed.';
 build();}
$('bMag').onclick=()=>setMode('mag');$('bRod').onclick=()=>setMode('rod');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.INDLAB={S,build,refresh,setMode,get C(){return C;}};
build();requestAnimationFrame(frame);
}
