import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const S={V:12,f:30,R:10,L:0.1,C:1e-4,mode:'ser',spin:true};
const M=window.AC;
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,300);camera.position.set(2,2,11);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.target.set(0,0,0);controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const c=document.createElement('canvas');c.width=300;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,300,96);g.strokeStyle=col;g.strokeRect(1,1,298,94);g.fillStyle='#eef6ff';g.font='bold 24px sans-serif';g.textAlign='center';txt.split('\n').forEach((t,i)=>g.fillText(t,150,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.scale.set(w||1.6,(w||1.6)*.32,1);sp.renderOrder=9;return sp;}
let SV={len:0,ang:0},pg=null,arr={},lab={},ball=null,mark=null,C={},t0=0,tr=0;
const COL={R:0x4ade80,L:0xf87171,C:0x38bdf8,V:0xfbbf24};
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse&&o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}pg=null;arr={};lab={};ball=null;mark=null;}
const P=()=>({V:S.V,R:S.R,L:S.L,C:S.C,f:S.f});
function buildSer(){
 const s=M.sol(P());C=s;const pk=Math.SQRT2, K=3.4/(Math.max(S.V,s.VR,s.VL,s.VC)*pk);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(K*S.V*pk,.02,8,128),new THREE.MeshBasicMaterial({color:0x3b4a5c}));group.add(ring);
 pg=new THREE.Group();group.add(pg);
 const a=-s.phi,d=(x)=>new THREE.Vector3(Math.cos(x),Math.sin(x),0);
 const dR=d(a),dL=d(a+Math.PI/2),dC=d(a-Math.PI/2);
 const pR=new THREE.Vector3(0,0,0),pL=dR.clone().multiplyScalar(K*s.VR*pk),pC=pL.clone().add(dL.clone().multiplyScalar(K*s.VL*pk)),pEnd=pC.clone().add(dC.clone().multiplyScalar(K*s.VC*pk));
 let li=0;const mk=(key,from,dir,len,col,txt,off)=>{const l=Math.max(len,.05);const ar=new THREE.ArrowHelper(dir,from,l,col,Math.min(.35,l*.5),.18);pg.add(ar);arr[key]=ar;const sp=label(txt,'#'+col.toString(16).padStart(6,'0'),2.3);sp.position.set(4.2,1.3-li*.7,0);li++;group.add(sp);lab[key]=sp;};
 mk('R',pR,dR,K*s.VR*pk,COL.R,'VR = '+(+s.VR.toFixed(2))+' V',new THREE.Vector3(0,-.6,0));
 mk('L',pL,dL,K*s.VL*pk,COL.L,'VL = '+(+s.VL.toFixed(1))+' V',new THREE.Vector3(1.3,0,0));
 mk('C',pC,dC,K*s.VC*pk,COL.C,'VC = '+(+s.VC.toFixed(1))+' V',new THREE.Vector3(-1.3,0,0));
 SV={len:pEnd.length(),ang:Math.atan2(pEnd.y,pEnd.x)};const vd=pEnd.clone();const vl=Math.max(vd.length(),.05);vd.normalize();mk('V',new THREE.Vector3(0,0,0),vd,vl,COL.V,'source V = '+S.V+' V',new THREE.Vector3(0,.5,0));
 ball=new THREE.Mesh(new THREE.SphereGeometry(.14,16,16),new THREE.MeshStandardMaterial({color:COL.V,emissive:0xfbbf24,emissiveIntensity:.6}));ball.position.x=-3.4;group.add(ball);
 const ax=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,2*K*S.V*pk*1.0+.4,8),new THREE.MeshBasicMaterial({color:0x56657a}));ax.position.x=-3.4;group.add(ax);
 {const vt=label('v(t): the shadow of V\non the vertical axis','#fbbf24',3);vt.position.set(-3.4,1.8,0);group.add(vt);}
 const tag=label('I = '+(+s.I.toFixed(3))+' A (along VR)','#4ade80',2.6);tag.position.set(4.2,-1.5,0);group.add(tag);
 camera.position.set(1.5,1.5,11);
}
function buildRes(){
 const f0=M.f0(S.L,S.C),s=M.sol(P());C=s;const fa=10,fb=150,W=12,H=4;
 const base=S.V/S.R;
 const cur=(R,z,col)=>{const pts=[];for(let i=0;i<=200;i++){const f=fa+(fb-fa)*i/200,I=S.V/M.Z(R,S.L,S.C,f);pts.push(new THREE.Vector3(-W/2+W*(f-fa)/(fb-fa),H*I/base-1.6,z));}
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:col})));
  const tube=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),200,.05,6),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.3}));group.add(tube);return pts;};
 cur(S.R*4,-2.6,0x38bdf8);cur(S.R*2,-1.3,0x4ade80);const main=cur(S.R,0,0xfbbf24);
 const x0=-W/2+W*(f0-fa)/(fb-fa);const line=new THREE.Mesh(new THREE.BoxGeometry(.03,H+.2,.03),new THREE.MeshBasicMaterial({color:0xf87171}));line.position.set(x0,H/2-1.6,0);group.add(line);
 const fl=new THREE.Mesh(new THREE.BoxGeometry(W,.05,.05),new THREE.MeshBasicMaterial({color:0x56657a}));fl.position.set(0,-1.6,0);group.add(fl);
 mark=new THREE.Mesh(new THREE.SphereGeometry(.17,16,16),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.5}));group.add(mark);
 const l1=label('resonance f0 = '+(+f0.toFixed(2))+' Hz','#f87171',3);l1.position.set(x0+2.2,H-1.4,0);group.add(l1);
 const l2=label('current I against frequency\nfront R, middle 2R, back 4R','#fbbf24',3.6);l2.position.set(-W/2+1.9,H-.2,0);group.add(l2);
 const l3=label('frequency 10 to 150 Hz','#9fb0cf',3);l3.position.set(W/2-1.5,-2.2,0);group.add(l3);
 camera.position.set(2,3,13);
}
function build(){clear();group.position.x=S.mode==='ser'?2.2:1.2;S.mode==='ser'?buildSer():buildRes();t0=performance.now()/1000;refresh();}
function refresh(){const s=M.sol(P());C=s;
 if(S.mode==='ser'){$('stA').textContent=s.Z.toFixed(2);$('stB').textContent=s.I.toFixed(3);$('stC').textContent=s.deg.toFixed(1);$('sA').textContent='impedance Z (ohm)';$('sB').textContent='current I rms (A)';$('sC').textContent='phase angle (deg)';}
 else{$('stA').textContent=s.f0.toFixed(2);$('stB').textContent=s.Q.toFixed(2);$('stC').textContent=(S.V/S.R).toFixed(3);$('sA').textContent='resonant f0 (Hz)';$('sB').textContent='quality factor Q';$('sC').textContent='current at f0 (A)';}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
const sc=$('scope'),sx=sc.getContext('2d');
function drawScope(t){const W=sc.width,H=sc.height;sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);sx.strokeStyle='rgba(255,255,255,.18)';sx.beginPath();sx.moveTo(0,H/2);sx.lineTo(W,H/2);sx.stroke();
 if(S.mode==='ser'){const s=C;const line=(fn,col)=>{sx.strokeStyle=col;sx.lineWidth=2;sx.beginPath();for(let i=0;i<=200;i++){const a=i/200*4*Math.PI,x=i/200*W,y=H/2-fn(a)*(H/2-18);i?sx.lineTo(x,y):sx.moveTo(x,y);}sx.stroke();};
  line(a=>Math.sin(a),'#fbbf24');line(a=>Math.sin(a-s.phi),'#38bdf8');const x=((t*.25)%1)*W;sx.strokeStyle='rgba(248,113,113,.8)';sx.beginPath();sx.moveTo(x,0);sx.lineTo(x,H);sx.stroke();
  sx.font='11px sans-serif';sx.fillStyle='#fbbf24';sx.fillText('voltage',8,14);sx.fillStyle='#38bdf8';sx.fillText('current (shape only, '+(s.deg>0?'lags':'leads')+' by '+Math.abs(s.deg).toFixed(1)+' deg)',64,14);}
 else{const pts=M.curve(P(),10,150,200),mx=S.V/S.R;sx.strokeStyle='#fbbf24';sx.lineWidth=2;sx.beginPath();pts.forEach((p,i)=>{const x=(p[0]-10)/140*W,y=H-14-(p[1]/mx)*(H-34);i?sx.lineTo(x,y):sx.moveTo(x,y);});sx.stroke();
  const xf=(S.f-10)/140*W;sx.strokeStyle='rgba(248,113,113,.8)';sx.beginPath();sx.moveTo(xf,0);sx.lineTo(xf,H);sx.stroke();sx.fillStyle='#fbbf24';sx.font='11px sans-serif';sx.fillText('I against f (10 to 150 Hz), red line = your f',8,14);}}
let last=performance.now(),fa=0,fn=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000-t0;
 if(S.mode==='ser'&&pg){const th=Math.PI*2*.25*t;pg.rotation.z=th;ball.position.y=SV.len*Math.sin(th+SV.ang);}
 else if(S.mode==='res'&&mark){const fx=10+140*((t%6)/6),I=S.V/M.Z(S.R,S.L,S.C,fx);mark.position.set(-6+12*(fx-10)/140,4*I/(S.V/S.R)-1.6,0);}
 if(++tr%2===0)drawScope(t);
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const bind=(id,out,key,sc)=>{$(id).addEventListener('input',()=>{S[key]=(+$(id).value)*(sc||1);$(out).textContent=$(id).value;build();});};
bind('rF','oF','f');bind('rR','oR','R');bind('rL','oL','L');bind('rC','oC','C',1e-6);
const SUB={ser:'A resistor, a coil and a capacitor in series on a sine source. The arrows are phasors: green is the voltage across R (it points along the current), red across the coil (90 degrees ahead), blue across the capacitor (90 degrees behind). Joined head to tail they add up to the source voltage (amber). The whole diagram turns and the amber ball is its shadow, the voltage at that instant.',res:'The current against the frequency for three resistances. The peak sits at f0 = 1 / (2 pi sqrt(L C)), where the coil and capacitor cancel. A smaller R gives a taller, sharper peak (a higher Q). The white ball sweeps the frequency.'};
function setMode(m){S.mode=m;$('bSer').setAttribute('aria-pressed',String(m==='ser'));$('bRes').setAttribute('aria-pressed',String(m==='res'));$('hTitle').textContent=m==='ser'?'Phasors and waves':'Resonance curve';$('hSub').textContent=SUB[m];build();}
$('bSer').onclick=()=>setMode('ser');$('bRes').onclick=()=>setMode('res');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.ACLAB={S,build,refresh,setMode,get C(){return C;}};
setMode('ser');requestAnimationFrame(frame);
}
