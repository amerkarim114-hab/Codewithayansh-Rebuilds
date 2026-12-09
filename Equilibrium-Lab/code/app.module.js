import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const L=window.EQ;
const S={mode:'eq',Kc:50,a:1,Kd:0.006,C:0.1,spin:true};
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,400);camera.position.set(0,3,13);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const cw=Math.max(300,txt.length*14+30);const c=document.createElement('canvas');c.width=cw;c.height=60;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,cw,60);g.strokeStyle=col;g.strokeRect(1,1,cw-2,58);g.fillStyle='#eef6ff';g.font='bold 22px sans-serif';g.textAlign='center';g.fillText(txt,cw/2,38);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));const ww=(w||2.6)*cw/300;sp.scale.set(ww,ww*60/cw,1);sp.renderOrder=9;return sp;}
const COL={H2:0x60a5fa,I2:0xc084fc,HI:0xfb923c,N2O4:0x38bdf8,NO2:0xf87171};
const N=60,parts=[];let bars={},c={H2:1,I2:1,HI:0},tm=0,nd=0;
const sph=(col,r)=>new THREE.Mesh(new THREE.SphereGeometry(r,12,12),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.35}));
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}parts.length=0;bars={};}
function vessel(){const m=new THREE.Mesh(new THREE.BoxGeometry(8,5,5),new THREE.MeshStandardMaterial({color:0x94a3b8,transparent:true,opacity:.12}));group.add(m);const e=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(8,5,5)),new THREE.LineBasicMaterial({color:0x64748b}));group.add(e);}
function bar(key,x,col,name){const m=new THREE.Mesh(new THREE.BoxGeometry(.9,1,.9),new THREE.MeshStandardMaterial({color:col}));m.position.set(x,-2.5,0);group.add(m);const l=label(name,'#94a3b8',1.5);l.position.set(x,-3.2,0);group.add(l);bars[key]=m;}
function build(){clear();vessel();
 if(S.mode==='eq'){c=nd?c:{H2:S.a,I2:S.a,HI:0};tm=0;for(let i=0;i<N;i++){const p=sph(0xffffff,.2);p.userData={i};p.userData.v=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.5);p.position.set((Math.random()-.5)*7,(Math.random()-.5)*4,(Math.random()-.5)*4);group.add(p);parts.push(p);}
  bar('H2',5.4,COL.H2,'H2');bar('I2',6.8,COL.I2,'I2');bar('HI',8.2,COL.HI,'HI');}
 else{for(let i=0;i<30;i++){const p=sph(0xffffff,.28);p.userData={i,v:new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(2.5)};p.position.set((Math.random()-.5)*7,(Math.random()-.5)*4,(Math.random()-.5)*4);group.add(p);parts.push(p);}
  bar('N2O4',5.4,COL.N2O4,'N2O4');bar('NO2',6.8,COL.NO2,'NO2');}
 camera.position.set(0,2,17);controls.target.set(2,-.5,0);refresh();}
function counts(){if(S.mode==='eq'){const t=c.H2+c.I2+c.HI||1;const nh=Math.round(N*c.H2/t),ni=Math.round(N*c.I2/t);return {H2:nh,I2:ni,HI:Math.max(0,N-nh-ni)};}
 const al=L.alpha(S.Kd,S.C);const n=Math.round(30*(1-al)/(1+al)/(1)*1);/* molecule share: N2O4 fraction = (1-al)/(1+al) */const a=Math.round(30*(1-al)/(1+al));return {N2O4:a,NO2:30-a};}
function colour(){const n=counts();let idx=0;const keys=Object.keys(n);parts.forEach((p,i)=>{let acc=0,kk=keys[keys.length-1];for(const q of keys){acc+=n[q];if(i<acc){kk=q;break;}}p.material.color.setHex(COL[kk]);p.material.emissive.setHex(COL[kk]);
 p.scale.setScalar(kk==='HI'||kk==='NO2'?1.25:1);});
 for(const q in bars){const h=S.mode==='eq'?(c[q]||0)/Math.max(.5,S.a*2)*4:(q==='N2O4'?S.C*(1-L.alpha(S.Kd,S.C)):2*S.C*L.alpha(S.Kd,S.C))/Math.max(.1,S.C*2)*3.5;bars[q].scale.y=Math.max(.02,h);bars[q].position.y=-2.5+bars[q].scale.y/2-.5;}}
const sc=$('scope'),sx=sc.getContext('2d');
function refresh(){
 if(S.mode==='eq'){const q=L.Q(c);$('sA').textContent='Q (Kc = '+S.Kc+')';$('stA').textContent=(+q.toPrecision(3));$('sB').textContent='shift';$('stB').textContent=Math.abs(q/S.Kc-1)<0.01?'equilibrium':q<S.Kc?'right ->':'<- left';$('sC').textContent='[HI] mol/L';$('stC').textContent=c.HI.toFixed(3);}
 else{const al=L.alpha(S.Kd,S.C);$('sA').textContent='alpha';$('stA').textContent=al.toFixed(3);$('sB').textContent='[NO2] mol/L';$('stB').textContent=(2*S.C*al).toFixed(4);$('sC').textContent='[N2O4] mol/L';$('stC').textContent=(S.C*(1-al)).toFixed(4);}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
function drawScope(){const W=sc.width,H=sc.height;
 if(S.mode==='eq'){const x0=40,x1=W-12,y0=H-26,y1=30,m=Math.max(S.a*2,.5);sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);sx.strokeStyle='#475569';sx.beginPath();sx.moveTo(x0,y1);sx.lineTo(x0,y0);sx.lineTo(x1,y0);sx.stroke();
  [['H2','#60a5fa'],['I2','#c084fc'],['HI','#fb923c']].forEach(q=>{sx.strokeStyle=q[1];sx.lineWidth=2;sx.beginPath();hist.forEach((p,i)=>{const x=x0+(x1-x0)*i/(HN-1),y=y0-(y0-y1)*p[q[0]]/m;i?sx.lineTo(x,y):sx.moveTo(x,y);});sx.stroke();sx.fillStyle=q[1];sx.font='12px sans-serif';sx.fillText(q[0],x1-24,y0-(y0-y1)*c[q[0]]/m-3);});
  sx.fillStyle='#fbbf24';sx.font='12px sans-serif';sx.fillText('concentrations (mol/L) against time',8,16);}
 else{sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);const x0=40,x1=W-12,y0=H-26,y1=30;sx.strokeStyle='#475569';sx.beginPath();sx.moveTo(x0,y1);sx.lineTo(x0,y0);sx.lineTo(x1,y0);sx.stroke();sx.strokeStyle='#4ade80';sx.lineWidth=2;sx.beginPath();for(let i=0;i<=100;i++){const C=.005+.995*i/100,al=L.alpha(S.Kd,C);const x=x0+(x1-x0)*i/100,y=y0-(y0-y1)*al;i?sx.lineTo(x,y):sx.moveTo(x,y);}sx.stroke();const al0=L.alpha(S.Kd,S.C);sx.fillStyle='#fbbf24';sx.beginPath();sx.arc(x0+(x1-x0)*(S.C-.005)/.995,y0-(y0-y1)*al0,5,0,7);sx.fill();sx.font='12px sans-serif';sx.fillText('alpha against C (0.005 to 1 mol/L)',8,16);}}
const HN=120;let hist=[];
let last=performance.now(),fa=0,fn=0,tr=0,acc=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(S.mode==='eq'){acc+=dt;let sub=0;while(acc>=0.05&&sub<4){c=L.step(c,S.Kc,0.1);tm+=0.1;acc-=0.05;sub++;hist.push({...c});if(hist.length>HN)hist.shift();}}
 parts.forEach(p=>{const u=p.userData.v;p.position.addScaledVector(u,dt);['x','y','z'].forEach((a,i)=>{const lim=[3.8,2.3,2.3][i];if(Math.abs(p.position[a])>lim){p.position[a]=Math.sign(p.position[a])*lim;u[a]*=-1;}});});
 colour();
 if(++tr%4===0){refresh();$('stC').textContent=S.mode==='eq'?c.HI.toFixed(3):$('stC').textContent;}
 if(tr%2===0)drawScope();
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const SUB={eq:'H2 + I2 <=> 2HI in a closed vessel. Blue is H2, purple is I2, orange (larger) is HI. The bars show concentrations and the box shows Q against Kc: if Q is less than Kc the mixture moves right. The reaction rate in the animation is illustrative; the final amounts are exact from Kc.',ds:'N2O4 (blue) <=> 2NO2 (red). Pick Kc and the starting concentration: the share of red molecules follows the degree of dissociation alpha, from Kc = 4 alpha squared C / (1 - alpha). More dilute means more dissociation. Kc here is a slider value, not a measurement.'};
function sync(){document.querySelectorAll('#hud [data-m]').forEach(l=>{l.style.display=l.dataset.m===S.mode?'':'none';});}
function setMode(m){S.mode=m;hist=[];nd=0;$('bEq').setAttribute('aria-pressed',String(m==='eq'));$('bDs').setAttribute('aria-pressed',String(m==='ds'));$('hTitle').textContent=m==='eq'?'H2 + I2 <=> 2HI':'N2O4 <=> 2NO2';$('hSub').textContent=SUB[m];sync();build();}
const bind=(id,out,key,reset)=>$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=S[key];if(reset){hist=[];nd=0;build();}else refresh();});
bind('rK','oK','Kc',true);bind('rA','oA','a',true);bind('rKd','oKd','Kd');bind('rC','oC','C');
$('bAH').onclick=()=>{c.H2+=.5;};$('bAI').onclick=()=>{c.HI+=.5;};$('bRs').onclick=()=>{hist=[];nd=0;build();};
$('bEq').onclick=()=>setMode('eq');$('bDs').onclick=()=>setMode('ds');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
Object.defineProperty(S,'c',{get:()=>c});
window.EQLAB={S,get c(){return c;},build,refresh,setMode};
setMode('eq');requestAnimationFrame(frame);
}
