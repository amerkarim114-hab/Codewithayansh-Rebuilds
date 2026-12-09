import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const L=window.LA;
const S={mode:'cv',p:80,lam:633,w0:1,z:100,spin:true};
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,400);camera.position.set(0,5,14);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const ls=txt.split('\n'),cw=Math.max(300,Math.max(...ls.map(t=>t.length))*13+30);const c=document.createElement('canvas');c.width=cw;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,cw,96);g.strokeStyle=col;g.strokeRect(1,1,cw-2,94);g.fillStyle='#eef6ff';g.font='bold 22px sans-serif';g.textAlign='center';ls.forEach((t,i)=>g.fillText(t,cw/2,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));const ww=(w||2.6)*cw/300;sp.scale.set(ww,ww*96/cw*(ls.length>1?1:1)*(ls.length>1?1:1),1);sp.renderOrder=9;return sp;}
const colorOf=l=>new THREE.Color(L.colorHex(l));
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}}
let atoms=[],photons=[],beamMesh=null,spot=null,cone=null,tr=0,tt=0,emitT=0,out=null;
const LEN=10; /* cavity length in scene units, along x */
function buildCv(){
 atoms=[];photons=[];
 const tube=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,LEN,32,1,true),new THREE.MeshStandardMaterial({color:0x5b7fa6,transparent:true,opacity:.15,side:THREE.DoubleSide}));tube.rotation.z=Math.PI/2;group.add(tube);
 const m1=new THREE.Mesh(new THREE.CylinderGeometry(1.7,1.7,.25,32),new THREE.MeshStandardMaterial({color:0xcbd5e1,metalness:.9,roughness:.15}));m1.rotation.z=Math.PI/2;m1.position.x=-LEN/2-.15;group.add(m1);
 const m2=m1.clone();m2.material=new THREE.MeshStandardMaterial({color:0x93c5fd,metalness:.9,roughness:.15,transparent:true,opacity:.7});m2.position.x=LEN/2+.15;group.add(m2);
 const l1=label('mirror (100 %)','#cbd5e1',2.2);l1.position.set(-LEN/2,2.6,0);group.add(l1);const l2=label('partial mirror','#93c5fd',2.2);l2.position.set(LEN/2,2.6,0);group.add(l2);
 const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();
 for(let i=0;i<80;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.17,12,12),new THREE.MeshStandardMaterial({color:0x64748b}));
  const r=1.15*Math.sqrt(rnd()),a=rnd()*6.283;m.position.set((rnd()-.5)*(LEN-.8),r*Math.cos(a),r*Math.sin(a));m.userData={u:rnd()};group.add(m);atoms.push(m);}
 const lb=label('pump lifts atoms up (orange), photons make them emit','#fbbf24',4.2);lb.position.set(0,-2.7,0);group.add(lb);
 out=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,6,16),new THREE.MeshBasicMaterial({color:colorOf(S.lam),transparent:true,opacity:.7}));out.rotation.z=Math.PI/2;out.position.x=LEN/2+3.3;group.add(out);
 camera.position.set(2,5,15);controls.target.set(3,0,0);
}
function setAtoms(){const col=colorOf(S.lam);atoms.forEach(a=>{const up=a.userData.u<S.p/100;a.material.color.set(up?0xf59e0b:0x64748b);a.material.emissive.set(up?0x7c3a00:0x000000);a.scale.setScalar(up?1.25:1);});
 if(out){out.material.color.copy(colorOf(S.lam));out.material.opacity=Math.max(0,Math.min(.9,(S.p-50)/50*.9));out.visible=S.p>50;}}
const GEO=new THREE.SphereGeometry(.12,8,8);
function spawn(x,dir){const m=new THREE.Mesh(GEO,new THREE.MeshBasicMaterial({color:colorOf(S.lam)}));m.position.set(x,(Math.random()-.5)*1.4,(Math.random()-.5)*1.4);m.userData={d:dir,life:0};group.add(m);photons.push(m);}
function buildBm(){
 /* scene: 1 unit = 10 m of beam length is too small to see growth; draw radius with exaggeration, stated in the label */
 const zmax=S.z,w0=S.w0,lam=S.lam,col=colorOf(lam),N=60;const pts=[];const wr=z=>L.wz(lam,w0,z)*1e3; /* mm */
 const wEnd=wr(zmax),ex=Math.max(.15,Math.min(3,1.5/Math.max(wEnd,w0)));const scx=14/zmax;
 for(let i=0;i<=N;i++){const z=zmax*i/N;pts.push(new THREE.Vector2(Math.max(.02,wr(z)*ex),z*scx));}
 const lathe=new THREE.Mesh(new THREE.LatheGeometry(pts,40),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.5,transparent:true,opacity:.55,side:THREE.DoubleSide}));lathe.rotation.z=-Math.PI/2;lathe.position.x=-7;group.add(lathe);
 const src=new THREE.Mesh(new THREE.BoxGeometry(.6,1.2,1.2),new THREE.MeshStandardMaterial({color:0x94a3b8}));src.position.x=-7.4;group.add(src);
 const tg=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,.1,48),new THREE.MeshStandardMaterial({color:0x1e293b}));tg.rotation.z=Math.PI/2;tg.position.x=7.1;group.add(tg);
 const sr=Math.min(2.3,wEnd*ex);const sp=new THREE.Mesh(new THREE.CircleGeometry(Math.max(sr,.03),48),new THREE.MeshBasicMaterial({color:col,side:THREE.DoubleSide}));sp.rotation.y=Math.PI/2;sp.position.x=7.06;group.add(sp);
 /* flashlight comparison: a 5 degree half-angle cone has no waist, drawn thin */
 const l1=label('laser '+S.lam+' nm','#fbbf24',2.4);l1.position.set(-7.4,1.8,0);group.add(l1);
 const l2=label('spot radius '+wEnd.toFixed(wEnd<10?2:1)+' mm\nat '+zmax+' m','#fbbf24',2.6);l2.position.set(7,3.4,0);group.add(l2);
 const l3=label('radius drawn x'+ex.toFixed(1)+', length compressed','#94a3b8',3.6);l3.position.set(0,-3.2,0);group.add(l3);
 camera.position.set(0,4,17);controls.target.set(0,0,0);
}
function build(){clear();S.mode==='cv'?buildCv():buildBm();refresh();if(S.mode==='cv')setAtoms();}
const sc=$('scope'),sx=sc.getContext('2d');
function refresh(){const E=L.Eev(S.lam),p=S.p/100,R=p/Math.max(1-p,1e-9);$('stA').textContent=E.toFixed(3);
 if(S.mode==='cv'){$('sB').textContent='N2 / N1';$('stB').textContent=S.p>=100?'inf':R.toFixed(2);$('stC').textContent=S.p>50?'inverted':'not inverted';$('sC').textContent='state';}
 else{const th=L.theta(S.lam,S.w0);$('sB').textContent='divergence (mrad)';$('stB').textContent=(th*1e3).toFixed(3);const w=L.wz(S.lam,S.w0,S.z)*1e3;$('stC').textContent=w.toFixed(w<10?2:1);$('sC').textContent='radius at z (mm)';}
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
function drawScope(t){const W=sc.width,H=sc.height;sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);
 if(S.mode==='cv'){const n2=S.p/100,n1=1-n2,col='#'+colorOf(S.lam).getHexString();[[n1,'N1 ground','#64748b'],[n2,'N2 excited',col]].forEach((q,i)=>{const hh=(H-50)*q[0];sx.fillStyle=q[2];sx.fillRect(40+i*180,H-24-hh,120,hh);sx.fillStyle='#cbd5e1';sx.font='12px sans-serif';sx.fillText(q[1],40+i*180,H-8);});sx.fillStyle='#fbbf24';sx.fillText(S.p>50?'N2 above N1: light is amplified':'N2 not above N1: light is absorbed',10,14);}
 else{const w=L.wz(S.lam,S.w0,S.z),w0=S.w0*1e-3,col='#'+colorOf(S.lam).getHexString();[[w0,'#64748b','at the laser'],[w,col,'at '+S.z+' m']].forEach((q,i)=>{sx.strokeStyle=q[1];sx.lineWidth=2;sx.beginPath();for(let x=0;x<=200;x++){const r=(x-100)/100*3*Math.max(w,w0)*1;const I=Math.exp(-2*r*r/(q[0]*q[0]))*(w0*w0)/(q[0]*q[0]);const y=H-24-(H-50)*I;x?sx.lineTo(10+x*2,y):sx.moveTo(10+x*2,y);}sx.stroke();});sx.fillStyle='#fbbf24';sx.font='12px sans-serif';sx.fillText('beam profile: grey at the laser, coloured at '+S.z+' m (same power, area grows)',10,14);}}
let last=performance.now(),fa=0,fn=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;
 if(S.mode==='cv'){emitT+=dt;const rate=S.p>50?(S.p-50)/50*14:0;
  if(S.p>50&&emitT>1/Math.max(rate,1)){emitT=0;spawn(-LEN/2+.3,1);}
  if(S.p<=50&&Math.random()<dt*4)spawn((Math.random()-.5)*LEN,Math.random()<.5?1:-1);
  for(let i=photons.length-1;i>=0;i--){const p=photons[i];p.position.x+=p.userData.d*dt*7;p.userData.life+=dt;
   if(S.p>50){if(p.position.x>LEN/2){p.userData.d=-1;} if(p.position.x<-LEN/2){p.userData.d=1;} if(Math.random()<dt*1.5*(S.p-50)/50&&photons.length<90){spawn(p.position.x,p.userData.d);} if(p.userData.life>5){group.remove(p);photons.splice(i,1);}}
   else{p.material.opacity=1;if(p.userData.life>1.2||Math.abs(p.position.x)>LEN/2){group.remove(p);photons.splice(i,1);}}}
 }
 if(++tr%2===0)drawScope(now/1000);
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
const SUB={cv:'A laser cavity: atoms (grey = ground state, orange = excited) between a full mirror on the left and a partial mirror on the right. Raise the pump above 50 % and more atoms are excited than not (population inversion): each photon (small ball) triggers more identical photons, they bounce between the mirrors and part of the light leaves as the beam on the right. Below 50 % the photons are absorbed and no beam appears.',bm:'The beam leaving the laser, drawn from the waist (grey box) to a target at your chosen distance. The radius follows w = w0 sqrt(1 + (z lambda / (pi w0^2))^2): a narrow waist spreads faster. The radius is exaggerated and the length compressed so you can see it; the numbers (spot radius, divergence) are exact.'};
function sync(){document.querySelectorAll('#hud label[data-m]').forEach(l=>{l.style.display=l.dataset.m===S.mode?'':'none';});}
function setMode(m){S.mode=m;$('bCv').setAttribute('aria-pressed',String(m==='cv'));$('bBm').setAttribute('aria-pressed',String(m==='bm'));$('hTitle').textContent=m==='cv'?'Laser cavity':'Laser beam';$('hSub').textContent=SUB[m];sync();build();}
const bind=(id,out,key,fmt)=>$(id).addEventListener('input',()=>{S[key]=+$(id).value;$(out).textContent=fmt?fmt(S[key]):S[key];if(S.mode==='cv'&&key==='p'){setAtoms();refresh();}else build();});
bind('rP','oP','p');bind('rW','oW','lam');bind('rD','oD','w0');bind('rZ','oZ','z');
$('bCv').onclick=()=>setMode('cv');$('bBm').onclick=()=>setMode('bm');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.LALAB={S,build,refresh,setMode};
setMode('cv');requestAnimationFrame(frame);
}
