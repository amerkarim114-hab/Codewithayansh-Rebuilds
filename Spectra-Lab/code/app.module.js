import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const $=id=>document.getElementById(id);
const canvas=$('stage');let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(e){$('fallback').classList.add('on');}
const S={ni:3,nf:2,mode:'at',spin:true};
const P=window.SP;
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(innerWidth,innerHeight,false);renderer.setClearColor(0x05080c,1);
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,0.1,300);camera.position.set(0,6,10);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.autoRotate=true;controls.autoRotateSpeed=.5;
scene.add(new THREE.AmbientLight(0xffffff,.8));const k=new THREE.DirectionalLight(0xffffff,1.2);k.position.set(6,10,10);scene.add(k);
const group=new THREE.Group();scene.add(group);
function label(txt,col,w){const ls=txt.split('\n'),cw=Math.max(300,Math.max(...ls.map(t=>t.length))*13+30);const c=document.createElement('canvas');c.width=cw;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(5,8,14,.8)';g.fillRect(0,0,cw,96);g.strokeStyle=col;g.strokeRect(1,1,cw-2,94);g.fillStyle='#eef6ff';g.font='bold 22px sans-serif';g.textAlign='center';ls.forEach((t,i)=>g.fillText(t,cw/2,38+i*34));
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));const ww=(w||2.6)*cw/300;sp.scale.set(ww,ww*96/cw,1);sp.renderOrder=9;return sp;}
const colorOf=l=>new THREE.Color(P.colorHex(l));
const RS=0.13;/* units per a0 */
let el=null,photon=null,C={},t0=0,tr=0,cyc=0,phase='orbit',pt=0,curN=3,curR=0,ang=0;
function clear(){while(group.children.length){const o=group.children[0];group.remove(o);o.traverse&&o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}el=null;photon=null;}
function buildAt(){
 const nuc=new THREE.Mesh(new THREE.SphereGeometry(.18,16,16),new THREE.MeshStandardMaterial({color:0xef4444,emissive:0x7f1d1d}));group.add(nuc);
 for(let n=1;n<=6;n++){const r=n*n*RS*2.0/1.0;const ring=new THREE.Mesh(new THREE.TorusGeometry(P.rn(n)/P.a0*RS,.012,6,128),new THREE.MeshBasicMaterial({color:n===S.ni||n===S.nf?0x4ade80:0x3b4a5c}));ring.rotation.x=Math.PI/2;group.add(ring);
  const lb=label('n = '+n,'#475569',1.1);lb.position.set(P.rn(n)/P.a0*RS+.1,.25,0);group.add(lb);}
 el=new THREE.Mesh(new THREE.SphereGeometry(.14,16,16),new THREE.MeshStandardMaterial({color:0x38bdf8,emissive:0x0369a1,emissiveIntensity:.6}));group.add(el);
 curN=S.ni;curR=curN*curN*RS;phase='orbit';pt=0;cyc=0;
 const l1=label('hydrogen: 1 proton, 1 electron','#94a3b8',3.2);l1.position.set(0,-3.2,0);group.add(l1);
 camera.position.set(0,7.5,9);controls.target.set(0,0,0);
}
function buildSe(){
 const N=6,H=3.6,Y=n=>-H+2*H*(P.En(n)-P.En(1))/(0-P.En(1));const lines=[];
 for(let n=1;n<=N;n++){const b=new THREE.Mesh(new THREE.BoxGeometry(8,.05,.5),new THREE.MeshStandardMaterial({color:0xcbd5e1}));b.position.set(0,Y(n),0);group.add(b);const lb=label('n = '+n+'\n'+P.En(n).toFixed(2)+' eV','#94a3b8',1.9);lb.position.set(-5.4,Y(n),0);group.add(lb);}
 const fr=new THREE.Mesh(new THREE.BoxGeometry(8,.05,.5),new THREE.MeshStandardMaterial({color:0x64748b}));fr.position.set(0,Y(1e6),0);group.add(fr);const fl=label('free electron 0 eV','#64748b',2.2);fl.position.set(-5.4,Y(1e6),0);group.add(fl);
 const nf=S.nf;let i=0;for(let ni=nf+1;ni<=N;ni++){const l=P.lamNm(ni,nf),x=-3+i*1.4;i++;const col=colorOf(l);const len=Y(ni)-Y(nf);const ar=new THREE.ArrowHelper(new THREE.Vector3(0,-1,0),new THREE.Vector3(x,Y(ni),0),Math.abs(len),col.getHex(),.35,.2);group.add(ar);const lb=label(l.toFixed(1)+' nm',  '#'+col.getHexString(),1.5);lb.position.set(x,(Y(ni)+Y(nf))/2,.3);group.add(lb);}
 const l2=label(P.name(nf)+'\nlines down to n = '+nf,'#fbbf24',3.4);l2.position.set(2.2,Y(1)+1.2+(nf>1?3:0),0);group.add(l2);
 camera.position.set(0,0,15);controls.target.set(0,0,0);
}
function build(){clear();C={};S.mode==='at'?buildAt():buildSe();t0=performance.now()/1000;refresh();}
function refresh(){const l=P.lamNm(S.ni,S.nf);$('stA').textContent=l.toFixed(1);$('stB').textContent=P.dE(S.ni,S.nf).toFixed(3);$('stC').textContent=['','Lyman','Balmer','Paschen','Brackett','Pfund'][S.nf]||S.nf;
 window.__lab&&window.__lab.refreshTable&&window.__lab.refreshTable();}
const sc=$('scope'),sx=sc.getContext('2d');
function drawScope(){const W=sc.width,H=sc.height,nf=S.nf,lo=Math.log(80),hi=Math.log(2200),X=l=>20+(W-40)*(Math.log(l)-lo)/(hi-lo);sx.fillStyle='#05070f';sx.fillRect(0,0,W,H);
 sx.fillStyle='rgba(255,255,255,.07)';sx.fillRect(X(380),20,X(780)-X(380),H-50);
 for(let ni=nf+1;ni<=nf+14;ni++){const l=P.lamNm(ni,nf);sx.strokeStyle=ni===S.ni?'#fff':'#'+colorOf(l).getHexString();sx.lineWidth=ni===S.ni?4:2;sx.beginPath();sx.moveTo(X(l),22);sx.lineTo(X(l),H-30);sx.stroke();}
 sx.fillStyle='#fbbf24';sx.font='11px sans-serif';sx.fillText(P.name(nf)+' (white line = your jump)',8,14);sx.fillStyle='#9fb0cf';sx.fillText('80 nm',16,H-10);sx.fillText('2200 nm',W-52,H-10);sx.fillText('visible',X(500),H-10);}
let last=performance.now(),fa=0,fn=0;
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000-t0;
 if(S.mode==='at'&&el){pt+=dt;
  if(phase==='orbit'){ang+=dt*6/(curN*curN*curN)*3;if(pt>3.5){phase='jump';pt=0;}}
  else if(phase==='jump'){ang+=dt*6/(curN*curN*curN)*3;const f=Math.min(1,pt/1.2);curR=(S.ni*S.ni+(S.nf*S.nf-S.ni*S.ni)*f)*RS;if(f>=1){phase='emit';pt=0;curN=S.nf;
    const l=P.lamNm(S.ni,S.nf);photon=new THREE.Mesh(new THREE.SphereGeometry(.2,12,12),new THREE.MeshBasicMaterial({color:colorOf(l)}));photon.position.copy(el.position);photon.userData={d:new THREE.Vector3(Math.cos(ang),0.25,Math.sin(ang)).normalize()};group.add(photon);}}
  else if(phase==='emit'){ang+=dt*6/(curN*curN*curN)*3;if(photon){photon.position.addScaledVector(photon.userData.d,dt*5);photon.scale.setScalar(1+.5*Math.sin(pt*14));}if(pt>2.5){if(photon){group.remove(photon);photon=null;}phase='up';pt=0;}}
  else if(phase==='up'){ang+=dt*6/(curN*curN*curN)*3;const f=Math.min(1,pt/1.0);curR=(S.nf*S.nf+(S.ni*S.ni-S.nf*S.nf)*f)*RS;if(f>=1){phase='orbit';pt=0;curN=S.ni;}}
  el.position.set(curR*Math.cos(ang),0,curR*Math.sin(ang));}
 if(++tr%2===0)drawScope();
 controls.update();renderer.render(scene,camera);fa+=dt;fn++;if(fa>.4){$('stFps').textContent=Math.round(fn/fa);fa=0;fn=0;}requestAnimationFrame(frame);}
function clampN(){if(S.nf>=S.ni){S.nf=S.ni-1;$('rF').value=S.nf;$('oF').textContent=S.nf;}}
$('rI').addEventListener('input',()=>{S.ni=+$('rI').value;$('oI').textContent=S.ni;clampN();build();});
$('rF').addEventListener('input',()=>{S.nf=+$('rF').value;if(S.nf>=S.ni){S.ni=S.nf+1;$('rI').value=S.ni;$('oI').textContent=S.ni;}$('oF').textContent=S.nf;build();});
const SUB={at:'A hydrogen atom in the Bohr model: the electron (blue) orbits the proton (red) on one of the allowed circles, which grow as n squared (drawn to scale). It is lifted to the starting level, then drops to the final level and sends out one photon (the coloured ball) whose colour and wavelength come from the energy difference. The photon is invisible to the eye if it is ultraviolet or infrared (shown in violet or red).',se:'The energy levels of hydrogen, E = -13.598 / n^2 eV, with the lines of one series drawn as arrows from each higher level down to the final level nf. The arrows are coloured by wavelength; the lines of a series crowd together towards a limit. Change nf to see Lyman (1), Balmer (2) or Paschen (3).'};
function setMode(m){S.mode=m;$('bAt').setAttribute('aria-pressed',String(m==='at'));$('bSe').setAttribute('aria-pressed',String(m==='se'));$('hTitle').textContent=m==='at'?'Bohr atom':'Energy levels';$('hSub').textContent=SUB[m];build();}
$('bAt').onclick=()=>setMode('at');$('bSe').onclick=()=>setMode('se');
$('btnSpin').onclick=e=>{S.spin=!S.spin;controls.autoRotate=S.spin;e.currentTarget.setAttribute('aria-pressed',String(S.spin));};
$('btnTheme').onclick=()=>{const h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='light'?'dark':'light');};
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);});
window.SPLAB={S,build,refresh,setMode};
setMode('at');requestAnimationFrame(frame);
}
