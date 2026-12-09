import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const S={I:3,N:20,L:0.25,B:0.5,mode:'sol',spin:true};
const MG=window.MAG, SC=25, RS=MG.a*SC, RSC=8, SLOW=0.25;
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,300);camera.position.set(2,6,9.5);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.target.set(0,0,0);controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.75));const k=new THREE.DirectionalLight(0xffffff,1.3);k.position.set(6,14,8);scene.add(k);
const board=new THREE.Mesh(new THREE.BoxGeometry(26,.3,10),new THREE.MeshStandardMaterial({color:0x1b2430,roughness:.85}));board.position.y=-2.2;scene.add(board);
const group=new THREE.Group();scene.add(group);
function label(txt,x,y,z,col){const c=document.createElement('canvas');c.width=300;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.78)';g.fillRect(0,0,300,96);g.strokeStyle=col||'#fbbf24';g.strokeRect(1,1,298,94);g.fillStyle='#eef6ff';g.font='bold 24px sans-serif';g.textAlign='center';txt.split('\n').forEach((t,i)=>g.fillText(t,150,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(3,.96,1);sp.position.set(x,y,z);sp.renderOrder=9;return sp;}
const copper=new THREE.MeshStandardMaterial({color:0xd4a373,metalness:.6,roughness:.35});
let dots=[],rod=null,rodFx=null,rodX=0,rodV=0,C=null;
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse&&o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}dots=[];rod=null;}
/* ---------- Biot-Savart field of N rings in the x-y plane (scene units, unit current) ---------- */
function fieldAt(rings,x,y){let bx=0,by=0;const M=36,dphi=2*Math.PI/M;for(let k=0;k<rings.length;k++){const xk=rings[k];for(let j=0;j<M;j++){const ph=(j+.5)*dphi,s=Math.sin(ph),c=Math.cos(ph);
  const dly=-RS*s*dphi,dlz=RS*c*dphi,rx=x-xk,ry=y-RS*c,rz=-RS*s,rr=Math.sqrt(rx*rx+ry*ry+rz*rz),r3=rr*rr*rr;
  bx+=(dly*rz-dlz*ry)/r3;by+=(dlz*rx)/r3;}}return [bx,by];}
function trace(rings,Ld,y0){const pts=[[0,y0]];let x=0,y=y0;const h=0.12;for(let i=0;i<420;i++){
  let b=fieldAt(rings,x,y),m=Math.hypot(b[0],b[1])||1;const mx=x+b[0]/m*h/2,my=y+b[1]/m*h/2;
  b=fieldAt(rings,mx,my);m=Math.hypot(b[0],b[1])||1;x+=b[0]/m*h;y+=b[1]/m*h;pts.push([x,y]);
  if(Math.hypot(x,y)>Ld*1.7+3)break;if(i>45&&Math.hypot(x,y-y0)<0.2)break;}return pts;}
function buildSol(){
 const Ld=S.L*SC,rings=[];for(let k=0;k<S.N;k++)rings.push(-Ld/2+(k+.5)*Ld/S.N);
 const tg=new THREE.TorusGeometry(RS,.035,8,48);rings.forEach(x=>{const m=new THREE.Mesh(tg,copper);m.rotation.y=Math.PI/2;m.position.x=x;group.add(m);});
 /* current dots: conventional current counter-clockwise seen from +x, B along +x inside */
 const dg=new THREE.SphereGeometry(.055,8,8),dm=new THREE.MeshStandardMaterial({color:0xfbbf24,emissive:0xf59e0b,emissiveIntensity:1.2});
 rings.forEach(x=>{for(let j=0;j<5;j++){const d=new THREE.Mesh(dg,dm);d.userData={x,ph:j*2*Math.PI/5};group.add(d);dots.push(d);}});
 const seeds=[0,0.12,0.24,0.36,0.46];const mat=new THREE.LineBasicMaterial({color:0x38bdf8,transparent:true,opacity:.85});
 seeds.forEach(y0=>{const p=trace(rings,Ld,y0);[0,60,120].forEach(deg=>{[1,-1].forEach(sg=>{if(y0===0&&(deg>0||sg<0))return;const a=deg*Math.PI/180,pos=[];p.forEach(q=>{const yy=q[1]*sg;pos.push(q[0],yy*Math.cos(a),yy*Math.sin(a));});
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));group.add(new THREE.Line(g,mat));});});});
 /* arrows showing direction on the axis line */
 for(let i=0;i<3;i++){const ar=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(-Ld/2+Ld*(i+.5)/3-.3,0,0),.6,0xf87171,.25,.16);group.add(ar);}
 group.add(label('B inside = μ0 N I / L',0,1.9,0,'#38bdf8'));
 group.add(label('I='+S.I+' A  N='+S.N+'  L='+S.L+' m',0,-1.7,0,'#fbbf24'));
}
function buildRod(){
 const len=1.2*RSC,sep=MG.lrod*RSC;
 [-1,1].forEach(s=>{const r=new THREE.Mesh(new THREE.BoxGeometry(len,.12,.14),copper);r.position.set(0,0,s*sep/2);group.add(r);});
 const bt=new THREE.Mesh(new THREE.BoxGeometry(.5,.5,sep+.2),new THREE.MeshStandardMaterial({color:0x1d4ed8}));bt.position.set(-len/2-.25,0,0);group.add(bt);
 group.add(label('battery',-len/2-.25,1,0,'#f87171'));
 rod=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,sep+.5,16),new THREE.MeshStandardMaterial({color:0xe5e7eb,metalness:.7,roughness:.3}));rod.rotation.x=Math.PI/2;group.add(rod);
 for(let ix=-4;ix<=4;ix++)for(let iz=-1;iz<=1;iz++){const ar=new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(ix*len/9,2.2,iz*sep/1.6),1.5,0x60a5fa,.28,.16);group.add(ar);}
 group.add(label('B into the board',-3,3.1,0,'#60a5fa'));
 const cu=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(0,.5,-sep/2),sep*.8,0xfbbf24,.3,.2);rodFx=cu;group.add(cu);
 const fa=new THREE.ArrowHelper(new THREE.Vector3(1,0,0),new THREE.Vector3(0,.5,0),1.4,0xf87171,.3,.2);rod.userData.f=fa;group.add(fa);
 group.add(label('rod 0.20 m, 0.050 kg\nslow motion x4',0,-1.4,0,'#a3e635'));
 rodX=-len/2+.3;rodV=0;rod.userData.len=len;
}
function build(){clear();S.mode==='sol'?buildSol():buildRod();refresh();}
function refresh(){
 if(S.mode==='sol'){C={long:MG.solB(S.N,S.I,S.L),bs:MG.bsCenter(S.N,S.I,S.L,MG.a,360),n:S.N/S.L};
  $('stA').textContent=(C.long*1e3).toFixed(3);$('stB').textContent=(C.bs*1e3).toFixed(3);$('stC').textContent=C.n.toFixed(0);
  $('sA').textContent='B long formula (mT)';$('sB').textContent='B Biot-Savart (mT)';$('sC').textContent='turns per metre';}
 else{C=MG.rod(S.B,S.I);$('stA').textContent=C.F.toFixed(3);$('stB').textContent=C.a.toFixed(2);$('stC').textContent=rodV.toFixed(2);
  $('sA').textContent='force F = B I l (N)';$('sB').textContent='acceleration a (m/s²)';$('sC').textContent='speed now (m/s)';}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
let last=performance.now(),fa=0,fn=0,ang=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(S.mode==='sol'){ang+=dt*S.I*0.9;dots.forEach(d=>{const p=d.userData.ph+ang;d.position.set(d.userData.x,RS*Math.cos(p),RS*Math.sin(p));});}
 else if(rod){const len=rod.userData.len;rodV+=C.a*dt*SLOW;rodX+=rodV*RSC*dt*SLOW;if(rodX>len/2-.2){rodX=-len/2+.3;rodV=0;}
  rod.position.x=rodX;rod.userData.f.position.set(rodX,.5,0);rod.userData.f.setLength(.5+Math.min(2.5,C.F*3),.3,.2);rodFx.position.set(rodX,.5,-MG.lrod*RSC*.4);$('stC').textContent=rodV.toFixed(2);}
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const bind=(id,out,key)=>{$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=S[key];build();});};
bind('rI','oI','I');bind('rN','oN','N');bind('rL','oL','L');bind('rB','oB','B');
function setMode(m){S.mode=m;$('bSol').setAttribute('aria-pressed',String(m==='sol'));$('bRod').setAttribute('aria-pressed',String(m==='rod'));$('gSol').style.display=m==='sol'?'block':'none';$('gRod').style.display=m==='rod'?'block':'none';
 $('hTitle').textContent=m==='sol'?'Solenoid':'Rod on rails';
 $('hSub').textContent=m==='sol'?'A coil carrying current makes a magnetic field. The lines are traced from the Biot-Savart law summed over every turn. Change the current, the turns and the length. The drawing is to scale: the coil radius is 2 cm.':'A rod carrying current across a magnetic field feels the force F = B I l and accelerates along the rails. The simulation uses your numbers and runs 4 times slower than real time so you can see it.';
 camera.position.set(m==='sol'?2:0,m==='sol'?6:9,m==='sol'?9.5:12);build();}
$('bSol').onclick=()=>setMode('sol');$('bRod').onclick=()=>setMode('rod');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.MAGLAB={S,build,refresh,setMode,get C(){return C;},get rodV(){return rodV;}};
build();requestAnimationFrame(frame);
}
