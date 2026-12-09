import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const S={V:12,R1:4,R2:8,mode:'series',spin:true};
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,200);camera.position.set(1,9,10.5);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.target.set(-0.5,0,0);controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.7));const k=new THREE.DirectionalLight(0xffffff,1.4);k.position.set(6,14,8);scene.add(k);
const board=new THREE.Mesh(new THREE.BoxGeometry(18,.4,8),new THREE.MeshStandardMaterial({color:0x14301f,roughness:.8}));board.position.y=-.35;scene.add(board);
const wireMat=new THREE.MeshStandardMaterial({color:0xd4a373,metalness:.6,roughness:.35});
const group=new THREE.Group();scene.add(group);
const labels=[];
function label(txt,x,y,z,col){const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.75)';g.fillRect(0,0,256,96);g.strokeStyle=col||'#a3e635';g.strokeRect(1,1,254,94);g.fillStyle='#eef6ff';g.font='bold 26px sans-serif';g.textAlign='center';const L=txt.split('\n');L.forEach((t,i)=>g.fillText(t,128,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(2.6,.98,1);sp.position.set(x,y,z);sp.renderOrder=9;return sp;}
function wire(pts){const cur=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0.1,p[1])),false,'catmullrom',0);const m=new THREE.Mesh(new THREE.TubeGeometry(cur,pts.length*8,.09,8,false),wireMat);return m;}
let paths=[],electrons=[],res=[],batt=null;
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);if(o.geometry)o.geometry.dispose();}paths=[];electrons=[];res=[];}
function polyLen(p){let L=0;const a=[0];for(let i=1;i<p.length;i++){L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);a.push(L);}return {L,a};}
function at(path,s){const {L,a,p}=path;s=((s%L)+L)%L;let i=1;while(i<a.length-1&&a[i]<s)i++;const t=(s-a[i-1])/(a[i]-a[i-1]);return [p[i-1][0]+(p[i][0]-p[i-1][0])*t,p[i-1][1]+(p[i][1]-p[i-1][1])*t];}
function addPath(p,which){const o=polyLen(p);const path={p,L:o.L,a:o.a,which,off:0};paths.push(path);return path;}
function addRes(x,z,rot,idx){const m=new THREE.Mesh(new THREE.BoxGeometry(rot?.9:2.2,.5,rot?2.2:.9),new THREE.MeshStandardMaterial({color:0x8b5a2b,emissive:0xff4d00,emissiveIntensity:0,roughness:.6}));m.position.set(x,.2,z);group.add(m);
 const bands=new THREE.Mesh(new THREE.BoxGeometry(rot?.95:.3,.55,rot?.3:.95),new THREE.MeshStandardMaterial({color:0xe5e7eb}));bands.position.set(x,.2,z);group.add(bands);res.push({m,idx,x,z});}
function build(){
 clear();const R=[[-7,-1.8],[6,-1.8],[6,1.8],[-7,1.8]];
 if(S.mode==='series'){
  const p=[[-7,1.8],[-7,-1.8],[-2,-1.8],[6,-1.8],[6,1.8],[1,1.8],[-7,1.8]];
  [[-7,-1.8,-2.6,-1.8],[-1.4,-1.8,6,-1.8],[6,-1.8,6,1.8],[6,1.8,2.1,1.8],[0,1.8,-7,1.8],[-7,-1.8,-7,-.6],[-7,.6,-7,1.8]].forEach(s=>group.add(wire([[s[0],s[1]],[s[2],s[3]]])));
  addRes(-2,-1.8,0,1);addRes(1,1.8,0,2);addPath(p,'all');
  group.add(label('R1 = '+S.R1+' ohm',-2,1.4,-1.8,'#fb923c'));group.add(label('R2 = '+S.R2+' ohm',1,1.4,1.8,'#38bdf8'));
 }else{
  const t=[[-7,1.8],[-7,-1.8],[-1,-1.8],[-1,1.8],[-7,1.8]],u=[[-7,1.8],[-7,-1.8],[3,-1.8],[3,1.8],[-7,1.8]];
  [[-7,-1.8,3,-1.8],[3,1.8,-7,1.8]].forEach(s=>group.add(wire([[s[0],s[1]],[s[2],s[3]]])));
  group.add(wire([[-1,-1.8],[-1,-.9]]));group.add(wire([[-1,.9],[-1,1.8]]));group.add(wire([[3,-1.8],[3,-.9]]));group.add(wire([[3,.9],[3,1.8]]));
  addRes(-1,0,1,1);addRes(3,0,1,2);addPath(t,'b1');addPath(u,'b2');
  group.add(label('R1 = '+S.R1+' ohm',-3.3,0,0,'#fb923c'));group.add(label('R2 = '+S.R2+' ohm',5.3,0,0,'#38bdf8'));
 }
 const bm=new THREE.Mesh(new THREE.BoxGeometry(.9,1.2,1.2),new THREE.MeshStandardMaterial({color:0x1d4ed8,roughness:.4}));bm.position.set(-7,.3,0);group.add(bm);
 const pt=new THREE.Mesh(new THREE.BoxGeometry(.5,.3,.5),new THREE.MeshStandardMaterial({color:0xef4444}));pt.position.set(-7,1.0,-0.2);group.add(pt);
 group.add(label('Battery '+S.V+' V\n(+ at top)',-7,1.9,0,'#f87171'));
 const eg=new THREE.SphereGeometry(.11,10,10),em=new THREE.MeshStandardMaterial({color:0x7dd3fc,emissive:0x38bdf8,emissiveIntensity:1.2});
 paths.forEach(p=>{p.n=Math.max(10,Math.round(p.L*1.6));p.meshes=[];for(let i=0;i<p.n;i++){const e=new THREE.Mesh(eg,em);e.position.y=.25;group.add(e);p.meshes.push(e);}});
 refresh();
}
let C;function refresh(){C=window.CIRC.solve(S.V,S.R1,S.R2,S.mode);$('stRt').textContent=C.Rt.toFixed(2);$('stI').textContent=C.I.toFixed(2);$('stP').textContent=C.P.toFixed(1);
 const pm=Math.max(C.P1,C.P2,1e-9);res.forEach(r=>{r.m.material.emissiveIntensity=1.4*(r.idx===1?C.P1:C.P2)/C.P;});
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
let pos=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 paths.forEach(p=>{const I=(S.mode==='series')?C.I:(p.which==='b1'?C.I1:C.I2);const sp=0.55*I;p.s=(p.s||0)+sp*dt;for(let i=0;i<p.n;i++){const q=at({L:p.L,a:p.a,p:p.p},p.s+i*p.L/p.n);p.meshes[i].position.x=q[0];p.meshes[i].position.z=q[1];}});
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
let last=performance.now(),fa=0,fn=0;
const bind=(id,out,key)=>{$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=S[key];build();});};
bind('rV','oV','V');bind('rR1','oR1','R1');bind('rR2','oR2','R2');
$('bSeries').onclick=()=>{S.mode='series';$('bSeries').setAttribute('aria-pressed','true');$('bPar').setAttribute('aria-pressed','false');build();};
$('bPar').onclick=()=>{S.mode='parallel';$('bPar').setAttribute('aria-pressed','true');$('bSeries').setAttribute('aria-pressed','false');build();};
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.CIRCUIT={S,build,refresh,get C(){return C;}};
build();requestAnimationFrame(frame);
}
