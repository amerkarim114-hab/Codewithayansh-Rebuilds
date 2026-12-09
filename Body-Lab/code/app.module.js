import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const M=window.BIOM;
const $=id=>document.getElementById(id);
const S={sex:'m',HR:72,SV:70,VT:500,RR:12,spin:true,pulse:true,skel:true,org:true,out:true};
const Y=new THREE.Vector3(0,1,0);
let renderer=null,scene,camera,controls,body=null,heart=null,lungL=null,lungR=null,pick=[],selected=null,beatT=0,breathT=0;
try{renderer=new THREE.WebGLRenderer({canvas:$('stage'),antialias:true,alpha:false,preserveDrawingBuffer:true});}catch(e){$('fallback').style.display='grid';}
const BONEC=0xe9e2d0;
const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.55,metalness:0.04},o));
const bmat=()=>mat(BONEC,{roughness:0.7});
const INFO={
 skull:['Skull','الجمجمة','22 bones: 8 cranial bones protect the brain and 14 facial bones shape the face. The lower jaw (mandible) is the only bone of the skull that moves.'],
 spine:['Vertebral column','العمود الفقري','24 separate vertebrae (7 cervical, 12 thoracic, 5 lumbar) plus the sacrum and the coccyx. It protects the spinal cord and holds the body upright.'],
 ribs:['Ribs','الأضلاع','12 pairs. They protect the heart and lungs and move when you breathe. The top 7 pairs join the sternum directly.'],
 sternum:['Sternum','عظمة القص','The breastbone, in the middle of the chest. The ribs attach to it at the front.'],
 clav:['Clavicle','الترقوة','The collarbone. It links the shoulder to the sternum.'],
 scap:['Scapula','لوح الكتف','The shoulder blade, at the back of the shoulder. The humerus fits into it.'],
 humerus:['Humerus','عظمة العضد','The upper-arm bone. One in each arm.'],
 radius:['Radius','عظمة الكعبرة','One of the two forearm bones, on the thumb side.'],
 ulna:['Ulna','عظمة الزند','The other forearm bone, on the little-finger side.'],
 hand:['Hand','اليد','Each hand has 27 bones: 8 carpals, 5 metacarpals and 14 phalanges.'],
 pelvis:['Pelvis (hip bones, sacrum)','الحوض','Supports the body weight and protects the organs below the waist. In females it is wider, which suits childbirth.'],
 femur:['Femur','عظمة الفخذ','The thigh bone, the longest and strongest bone in the body.'],
 patella:['Patella','الرضفة','The kneecap, a small bone in front of the knee joint.'],
 tibia:['Tibia','عظمة الساق (القصبة)','The shin bone. It carries most of the weight of the lower leg.'],
 fibula:['Fibula','الشظية','The thinner bone beside the tibia.'],
 foot:['Foot','القدم','Each foot has 26 bones: 7 tarsals, 5 metatarsals and 14 phalanges.'],
 brain:['Brain','الدماغ','The control centre of the nervous system: thinking, memory, senses and movement.'],
 trachea:['Trachea','القصبة الهوائية','The windpipe. It carries air from the throat to the lungs.'],
 lung:['Lungs','الرئتان','Gas exchange: oxygen goes into the blood and carbon dioxide leaves. The right lung has 3 lobes and the left lung 2.'],
 heart:['Heart','القلب','A muscular pump with 4 chambers. It pushes blood round the body. Cardiac output = heart rate x stroke volume.'],
 liver:['Liver','الكبد','The largest internal organ. It makes bile and processes nutrients from the blood.'],
 stomach:['Stomach','المعدة','Digests food with acid and enzymes.'],
 spleen:['Spleen','الطحال','Filters the blood, removes old red blood cells and helps the immune system.'],
 pancreas:['Pancreas','البنكرياس','Makes digestive enzymes and the hormones insulin and glucagon.'],
 kidney:['Kidneys','الكليتان','Filter the blood, make urine and balance water and salts.'],
 small:['Small intestine','الأمعاء الدقيقة','Digests food and absorbs most nutrients.'],
 large:['Large intestine','الأمعاء الغليظة','Absorbs water and forms the faeces.'],
 bladder:['Urinary bladder','المثانة البولية','Stores urine until it is passed out.'],
 uterus:['Uterus','الرحم','The organ where a baby develops during pregnancy.'],
 ovary:['Ovaries','المبيضان','Make egg cells and the hormones oestrogen and progesterone.'],
 prostate:['Prostate gland','غدة البروستاتا','Makes part of the fluid of semen.']
};
function add(g,mesh,key,sel=true){mesh.userData.key=key;if(sel&&mesh.material&&mesh.material.clone)mesh.material=mesh.material.clone();g.add(mesh);if(sel)pick.push(mesh);return mesh;}
function limb(g,a,b,r0,r1,m,key){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);const d=B.clone().sub(A),L=d.length();
 const c=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,L,14),m);c.position.copy(A).addScaledVector(d,0.5);c.quaternion.setFromUnitVectors(Y,d.normalize());return add(g,c,key);}
function ball(g,p,r,m,key,sc,rot,sel=true){const s=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);s.position.set(...p);if(sc)s.scale.set(...sc);if(rot)s.rotation.set(...rot);return add(g,s,key,sel);}
function box(g,p,sz,m,key,rot){const b=new THREE.Mesh(new THREE.BoxGeometry(...sz),m);b.position.set(...p);if(rot)b.rotation.set(...rot);return add(g,b,key);}
function cap(g,a,b,r,m){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b);const d=B.clone().sub(A),L=d.length();
 const c=new THREE.Mesh(new THREE.CapsuleGeometry(r,L,6,16),m);c.position.copy(A).addScaledVector(d,0.5);c.quaternion.setFromUnitVectors(Y,d.normalize());g.add(c);return c;}

function buildBody(sex){
 pick=[];selected=null;
 if(body){scene.remove(body);body.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
 const F=sex==='f';const k=F?0.93:1,shW=F?0.88:1,hipW=F?1.16:1,hx=0.95*hipW,sw=1.95*shW;
 body=new THREE.Group();const skel=new THREE.Group(),org=new THREE.Group(),out=new THREE.Group();body.add(skel,org,out);body.userData={skel,org,out};
 const bm=bmat();
 /* skull */
 ball(skel,[0,16.5,0],0.85,bm,'skull',[0.85,1,1.0]);box(skel,[0,15.75,0.38],[0.78,0.32,0.62],bm,'skull');box(skel,[0,16.1,0.62],[0.6,0.45,0.25],bm,'skull');
 for(const sg of[-1,1])ball(skel,[sg*0.3,16.45,0.8],0.16,mat(0x2a2a30),'skull',null,null,false);
 /* spine */
 for(let i=0;i<24;i++){const y=15.2-i*(6.0/23),z=-0.5+0.14*Math.cos(i/23*Math.PI*2.2);const r=i<7?0.16+i*0.004:i<19?0.2+(i-7)*0.006:0.28+(i-19)*0.01;
  const v=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.05,0.2,12),bm);v.position.set(0,y,z);add(skel,v,'spine');}
 const sac=new THREE.Mesh(new THREE.ConeGeometry(0.42,1.1,12),bm);sac.rotation.x=Math.PI;sac.position.set(0,8.55,-0.55);add(skel,sac,'pelvis');
 const cox=new THREE.Mesh(new THREE.ConeGeometry(0.12,0.4,8),bm);cox.rotation.x=Math.PI;cox.position.set(0,7.85,-0.5);add(skel,cox,'pelvis');
 /* ribs + sternum */
 const W=[0.9,1.1,1.25,1.35,1.4,1.4,1.38,1.3,1.2,1.1,0.95,0.8];
 for(let i=0;i<12;i++)for(const sg of[-1,1]){const y0=13.9-i*0.38,w=W[i]*shW;
  const P=[[sg*0.2,y0,-0.55],[sg*w*0.85,y0-0.1,-0.35],[sg*w,y0-0.25,0.15],[sg*w*0.8,y0-0.5,0.55],[sg*(i<7?0.15:w*0.55),y0-0.7+(i<7?0:0.12),i<10?0.72:0.3]].map(p=>new THREE.Vector3(...p));
  const t=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P),24,0.05,6),bm);add(skel,t,'ribs');}
 box(skel,[0,12.75,0.78],[0.36,2.3,0.12],bm,'sternum');
 /* shoulder girdle and arms */
 for(const sg of[-1,1]){
  limb(skel,[sg*0.15,13.9,0.65],[sg*sw,14.0,0.25],0.07,0.07,bm,'clav');
  ball(skel,[sg*1.3*shW,13.2,-0.75],0.5,bm,'scap',[0.55,0.78,0.13],[0,0,sg*0.15]);
  const S0=[sg*sw,14.0,0.1],E=[sg*(sw+0.3),11.0,0.1],Wr=[sg*(sw+0.45),8.6,0.25];
  ball(skel,S0,0.2,bm,'humerus');limb(skel,S0,E,0.11,0.1,bm,'humerus');ball(skel,E,0.14,bm,'humerus');
  limb(skel,E,[Wr[0]-sg*0.05,Wr[1],Wr[2]-0.08],0.07,0.055,bm,'ulna');limb(skel,E,[Wr[0]+sg*0.08,Wr[1],Wr[2]+0.08],0.06,0.05,bm,'radius');
  box(skel,[Wr[0],Wr[1]-0.32,Wr[2]],[0.5,0.62,0.13],bm,'hand');
  for(let f=0;f<5;f++){const dx=(f-2)*0.1;limb(skel,[Wr[0]+dx*1.1,Wr[1]-0.62,Wr[2]],[Wr[0]+dx*1.6,Wr[1]-(f===2?1.25:f===0||f===4?0.95:1.15),Wr[2]],0.035,0.028,bm,'hand');}
 }
 /* pelvis and legs */
 for(const sg of[-1,1]){
  ball(skel,[sg*hx*0.85,9.0,-0.05],1,bm,'pelvis',[0.62*hipW,0.55,0.26],[0,0,sg*0.35]);
  ball(skel,[sg*0.28*hipW,8.1,0.5],1,bm,'pelvis',[0.2,0.4,0.14],[0,0,sg*(F?0.5:0.25)]);
  const H=[sg*hx,8.1,0.05],K=[sg*(hx-0.1),4.5,0.15],A=[sg*(hx-0.1),0.9,0.1];
  ball(skel,H,0.22,bm,'femur');limb(skel,H,K,0.17,0.15,bm,'femur');ball(skel,K,0.2,bm,'femur');
  ball(skel,[K[0],K[1]-0.05,0.42],0.17,bm,'patella');
  limb(skel,K,A,0.13,0.1,bm,'tibia');limb(skel,[K[0]+sg*0.22,K[1]-0.2,K[2]],[A[0]+sg*0.2,A[1],A[2]],0.055,0.05,bm,'fibula');
  box(skel,[A[0],0.4,0.55],[0.5,0.2,1.1],bm,'foot');
  for(let f=0;f<5;f++)limb(skel,[A[0]+(f-2)*0.1,0.38,1.05],[A[0]+(f-2)*0.12,0.3,1.35],0.04,0.03,bm,'foot');
 }
 /* organs */
 const om=(c,o)=>mat(c,Object.assign({transparent:true,opacity:0.92,roughness:0.5},o||{}));
 ball(org,[0,16.55,0.02],0.7,om(0xf2a7b8),'brain',[0.85,0.85,0.95]);
 limb(org,[0,15.2,-0.05],[0,13.3,0.0],0.12,0.12,om(0xbfd6e8),'trachea');
 lungL=ball(org,[0.78*shW,12.5,0.0],1,om(0xf7b7c5),'lung',[0.62,1.3,0.7]);lungR=ball(org,[-0.78*shW,12.5,0.0],1,om(0xf7b7c5),'lung',[0.62,1.3,0.7]);
 lungL.userData.base=lungL.scale.clone();lungR.userData.base=lungR.scale.clone();
 heart=ball(org,[0.28,12.1,0.28],1,om(0xc8202f),'heart',[0.42,0.55,0.4],[0,0,-0.35]);heart.userData.base=heart.scale.clone();
 ball(org,[-0.7,10.7,0.25],1,om(0x7a3a2a),'liver',[1.15,0.5,0.62],[0,0,0.12]);
 ball(org,[0.62,10.6,0.28],1,om(0xe39a8a),'stomach',[0.58,0.45,0.4],[0,0,-0.5]);
 ball(org,[1.12,10.9,-0.2],1,om(0x7b3f78),'spleen',[0.25,0.45,0.2]);
 ball(org,[0,10.15,0.0],1,om(0xe8c86a),'pancreas',[0.95,0.17,0.2]);
 for(const sg of[-1,1])ball(org,[sg*0.68,10.0,-0.5],1,om(0x8c2f2a),'kidney',[0.2,0.38,0.2]);
 /* small intestine: zig-zag tube; large intestine: frame */
 {const P=[];for(let r=0;r<6;r++){const y=9.6-r*0.22;const xs=r%2?[0.6,-0.6]:[-0.6,0.6];P.push(new THREE.Vector3(xs[0],y,0.25),new THREE.Vector3(xs[1],y,0.25));}
  add(org,new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P,false,'catmullrom',0.4),120,0.11,8),om(0xf0a08a)),'small');
  const Q=[[-1.0,8.9,0.2],[-1.0,9.8,0.2],[-0.9,10.3,0.25],[0,10.35,0.3],[0.9,10.3,0.25],[1.0,9.8,0.2],[1.0,8.9,0.2]].map(p=>new THREE.Vector3(...p));
  add(org,new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Q),60,0.15,8),om(0xc89a6a)),'large');}
 ball(org,[0,7.95,0.35],0.32,om(0xe3d36a),'bladder');
 if(F){const u=new THREE.Mesh(new THREE.ConeGeometry(0.34,0.7,16),om(0xd9707f));u.rotation.x=Math.PI;u.position.set(0,8.4,0.2);add(org,u,'uterus');
  for(const sg of[-1,1])ball(org,[sg*0.6,8.5,0.15],0.12,om(0xf4c6a0),'ovary');}
 else{ball(org,[0,7.55,0.3],0.16,om(0xd9a7a0),'prostate');}
 /* outline */
 const ou=new THREE.MeshStandardMaterial({color:0x7fb4ff,transparent:true,opacity:0.1,roughness:0.3,depthWrite:false});
 ball(out,[0,16.4,0],1.05,ou,'',[0.95,1.15,1.05],null,false);cap(out,[0,14.6,0],[0,15.4,0],0.42,ou);
 {const t=cap(out,[0,10.6,0],[0,12.6,0],1.5*shW,ou);t.scale.set(1,1,0.62);}
 {const p=cap(out,[0,8.4,0],[0,8.8,0],(hx+0.65),ou);p.scale.set(1,1,0.66);}
 for(const sg of[-1,1]){cap(out,[sg*sw,13.9,0.1],[sg*(sw+0.3),11.0,0.1],0.38,ou);cap(out,[sg*(sw+0.3),10.8,0.1],[sg*(sw+0.45),8.5,0.2],0.3,ou);
  cap(out,[sg*hx,8.0,0.05],[sg*(hx-0.1),4.7,0.15],0.62,ou);cap(out,[sg*(hx-0.1),4.3,0.15],[sg*(hx-0.1),1.0,0.1],0.42,ou);}
 body.scale.setScalar(k);body.position.y=0;scene.add(body);
 applyLayers();
}
function applyLayers(){if(!body)return;body.userData.skel.visible=S.skel;body.userData.org.visible=S.org;body.userData.out.visible=S.out;}
function select(m){
 if(selected&&selected.material&&selected.material.emissive)selected.material.emissive.setHex(selected.userData.em||0);
 selected=m;if(!m)return;const k=m.userData.key,I=INFO[k];if(!I)return;
 $('iName').textContent=I[0];$('iAr').textContent=I[1];$('iText').textContent=I[2];
 /* highlight every mesh of the same part */
 body.traverse(o=>{if(o.isMesh&&o.userData.key===k&&o.material&&o.material.emissive){o.userData.em=0;}});
 m.material.emissive.setHex(0x335577);
}
const FKEY={};
function highlightKey(k){body.traverse(o=>{if(o.isMesh&&o.userData.key&&o.material&&o.material.emissive)o.material.emissive.setHex(o.userData.key===k?0x2a4a6a:0);});}
if(renderer){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
 scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,0.1,200);camera.position.set(0,9.2,30);
 controls=new OrbitControls(camera,$('stage'));controls.target.set(0,8.8,0);controls.enableDamping=true;controls.minDistance=6;controls.maxDistance=50;controls.maxPolarAngle=Math.PI*0.62;controls.autoRotate=true;controls.autoRotateSpeed=1.6;
 scene.add(new THREE.HemisphereLight(0xdfeaff,0x202838,1.0));
 const d1=new THREE.DirectionalLight(0xffffff,1.6);d1.position.set(6,14,16);scene.add(d1);const d2=new THREE.DirectionalLight(0x88aaff,0.7);d2.position.set(-10,6,-12);scene.add(d2);
 const floor=new THREE.Mesh(new THREE.CircleGeometry(7,64),new THREE.MeshStandardMaterial({color:0x1b2233,roughness:0.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-0.02;scene.add(floor);
 const ring=new THREE.Mesh(new THREE.RingGeometry(6.6,6.75,96),new THREE.MeshBasicMaterial({color:0x5eead4,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=0;scene.add(ring);
 buildBody(S.sex);
 const ray=new THREE.Raycaster(),mv=new THREE.Vector2();let down=null;
 $('stage').addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
 $('stage').addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
  const r=$('stage').getBoundingClientRect();mv.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mv,camera);
  const vis=pick.filter(m=>{let o=m;while(o){if(!o.visible)return false;o=o.parent;}return true;});
  const h=ray.intersectObjects(vis,false)[0];if(h){showKey(h.object.userData.key);}});
 function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<760?58:40;camera.updateProjectionMatrix();}
 addEventListener('resize',resize);resize();
 const clock=new THREE.Clock();
 function frame(){const dt=Math.min(0.05,clock.getDelta());controls.autoRotate=S.spin;
  if(S.pulse){beatT+=dt*S.HR/60;breathT+=dt*S.RR/60;}
  const b=Math.pow(Math.max(0,Math.sin(beatT*2*Math.PI)),3);const br=0.5-0.5*Math.cos(breathT*2*Math.PI);
  if(heart){const f=1+0.16*(S.SV/70)*b;heart.scale.set(heart.userData.base.x*f,heart.userData.base.y*f,heart.userData.base.z*f);}
  if(lungL){const f=1+0.1*(S.VT/500)*br,g=1+0.05*(S.VT/500)*br;for(const L of[lungL,lungR])L.scale.set(L.userData.base.x*f,L.userData.base.y*g,L.userData.base.z*f);}
  controls.update();renderer.render(scene,camera);requestAnimationFrame(frame);}
 window.__scene={scene,camera,controls,renderer};frame();
}
function showKey(k){const I=INFO[k];if(!I)return;$('iName').textContent=I[0];$('iAr').textContent=I[1];$('iText').textContent=I[2];if(body)highlightKey(k);}
function stats(){return{CO:M.CO(S.HR,S.SV),VE:M.VE(S.VT,S.RR),VA:M.VA(S.VT,S.RR),bones:M.sum()};}
function refresh(){const s=stats();$('oHR').textContent=S.HR;$('oSV').textContent=S.SV+' mL';$('oVT').textContent=S.VT+' mL';$('oRR').textContent=S.RR;
 $('rHR').value=S.HR;$('rSV').value=S.SV;$('rVT').value=S.VT;$('rRR').value=S.RR;
 $('sCO').textContent=s.CO.toFixed(2)+' L/min';$('sVE').textContent=s.VE.toFixed(2)+' L/min';$('sVA').textContent=s.VA.toFixed(2)+' L/min';$('sBn').textContent=s.bones;
 $('bMale').classList.toggle('on',S.sex==='m');$('bFemale').classList.toggle('on',S.sex==='f');
 $('lSkel').classList.toggle('on',S.skel);$('lOrg').classList.toggle('on',S.org);$('lOut').classList.toggle('on',S.out);$('bSpin').classList.toggle('on',S.spin);$('bPulse').classList.toggle('on',S.pulse);
 if(window.__LAB)window.__LAB.refreshTable();}
function setSex(x){S.sex=x;if(renderer)buildBody(x);refresh();}
$('bMale').onclick=()=>setSex('m');$('bFemale').onclick=()=>setSex('f');
$('lSkel').onclick=()=>{S.skel=!S.skel;applyLayers();refresh();};$('lOrg').onclick=()=>{S.org=!S.org;applyLayers();refresh();};$('lOut').onclick=()=>{S.out=!S.out;applyLayers();refresh();};
$('bSpin').onclick=()=>{S.spin=!S.spin;refresh();};$('bPulse').onclick=()=>{S.pulse=!S.pulse;refresh();};
for(const [id,key] of [['rHR','HR'],['rSV','SV'],['rVT','VT'],['rRR','RR']])$(id).oninput=e=>{S[key]=+e.target.value;refresh();};
$('btnTheme').onclick=()=>document.documentElement.setAttribute('data-theme',document.documentElement.getAttribute('data-theme')==='light'?'dark':'light');
const about=$('about');$('btnAbout').onclick=()=>about.classList.add('open');$('btnCloseAbout').onclick=()=>about.classList.remove('open');about.onclick=e=>{if(e.target===about)about.classList.remove('open');};
addEventListener('keydown',e=>{if(e.key==='Escape')about.classList.remove('open');});
window.BIO={S,stats,refresh,setSex,showKey,INFO};
refresh();
