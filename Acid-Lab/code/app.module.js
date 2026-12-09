import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const T=window.TITR;
const $=id=>document.getElementById(id);
/* ---------------- i18n ---------------- */
const DICT={
 en:{brand:'ACID LAB',tagline:'Virtual titration · Amer Karim',learn:'Learn: acids, pH and solver',about:'About',phmeter:'pH meter',
  panelTitle:'Titration bench',panelSub:'Sodium hydroxide runs from the burette into the acid. The indicator changes colour near the equivalence point, and the curve shows the pH after every drop.',
  acid:'Acid in the flask',ind:'Indicator',ca:'Acid concentration',va:'Acid volume (mL)',cb:'NaOH concentration',drop:'+1 drop (0.05 mL)',auto:'Run',stop:'Stop',reset:'Reset',
  added:'NaOH added',eqv:'Equivalence volume',hconc:'[H+] (mol/L)',state:'State',close:'Close',
  aboutTitle:'What you are looking at',
  aboutP1:'A titration finds how much acid there is by adding a base of known concentration until the two exactly cancel. The burette is the tall glass tube; the flask holds the acid and a few drops of indicator.',
  aboutP2:'The pH is computed from the exact charge balance of the solution at 25 C, not drawn by hand. For a strong acid the pH jumps from about 3.7 to 10.3 within 0.2 mL of the equivalence point (0.100 M, 25 mL). For acetic acid the equivalence point sits near pH 8.7, so phenolphthalein suits it and methyl orange does not.',
  aboutP3:'Constants: Kw = 1.0e-14 at 25 C, Ka(acetic acid) = 1.8e-5, indicator ranges from the CRC Handbook (phenolphthalein 8.2 to 10.0, bromothymol blue 6.0 to 7.6, methyl orange 3.2 to 4.4).',
  fbTitle:'This needs WebGL',fbText:'Your browser could not start a 3D context.',
  acidic:'acidic',neutral:'neutral (equivalence)',basic:'basic',nearEq:'near equivalence',empty:'burette empty',
  colless:'colourless',pink:'pink',red:'red',yellow:'yellow',blue:'blue',orange:'orange',green:'green',lpink:'light pink',lyellow:'yellow-orange',lgreen:'green'},
 ar:{brand:'معمل الحمض',tagline:'معايرة افتراضية · عامر كريم',learn:'اتعلم: الأحماض والـ pH والحلّال',about:'عن المشروع',phmeter:'جهاز pH',
  panelTitle:'منضدة المعايرة',panelSub:'هيدروكسيد الصوديوم بينزل من السحاحة على الحمض. الدليل بيغيّر لونه عند نقطة التكافؤ، والمنحنى بيوري الـ pH بعد كل نقطة.',
  acid:'الحمض في الدورق',ind:'الدليل',ca:'تركيز الحمض',va:'حجم الحمض (مل)',cb:'تركيز NaOH',drop:'+ نقطة (0.05 مل)',auto:'تشغيل',stop:'إيقاف',reset:'من الأول',
  added:'NaOH المضاف',eqv:'حجم التكافؤ',hconc:'[H+] (مول/لتر)',state:'الحالة',close:'إغلاق',
  aboutTitle:'إنت شايف إيه',
  aboutP1:'المعايرة بتعرف كمية الحمض بإنك تضيف قاعدة معروفة التركيز لحد ما الاتنين يتعادلوا بالظبط. السحاحة هي الأنبوبة الزجاج الطويلة، والدورق فيه الحمض وكام نقطة دليل.',
  aboutP2:'الـ pH محسوب من اتزان الشحنات الدقيق للمحلول عند 25 درجة، مش مرسوم باليد. في الحمض القوي الـ pH بيقفز من حوالي 3.7 لـ 10.3 في أقل من 0.2 مل حوالين نقطة التكافؤ (0.100 مولر، 25 مل). وفي حمض الخليك نقطة التكافؤ قرب pH 8.7، فالفينولفثالين مناسب وميثيل البرتقالي لأ.',
  aboutP3:'الثوابت: Kw = 1.0e-14 عند 25 درجة، وKa لحمض الخليك = 1.8e-5، ومدى الأدلة من CRC Handbook (فينولفثالين 8.2 لـ 10.0، أزرق بروموثيمول 6.0 لـ 7.6، ميثيل برتقالي 3.2 لـ 4.4).',
  fbTitle:'محتاج WebGL',fbText:'المتصفح مقدرش يشغّل بيئة ثلاثية الأبعاد.',
  acidic:'حمضي',neutral:'متعادل (التكافؤ)',basic:'قاعدي',nearEq:'قرب التكافؤ',empty:'السحاحة فاضية',
  colless:'عديم اللون',pink:'وردي',red:'أحمر',yellow:'أصفر',blue:'أزرق',orange:'برتقالي',green:'أخضر',lpink:'وردي فاتح',lyellow:'أصفر مائل للبرتقالي',lgreen:'أخضر'}
};
let lang='en';
function applyLang(l){lang=l;document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-i18n]').forEach(e=>{const k=e.dataset.i18n;if(DICT[l][k])e.textContent=DICT[l][k];});
 $('btnLang').textContent=l==='ar'?'English':'العربية';$('bAuto').textContent=DICT[l][running?'stop':'auto'];
 try{localStorage.setItem('acid.lang',l)}catch(e){}refresh();}
function applyTheme(t){document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('acid.theme',t)}catch(e){}}
const tr=k=>DICT[lang][k]||k;

/* ---------------- state ---------------- */
const S={acid:'hcl',ind:'phph',Ca:0.10,Va:25,Cb:0.10,Vb:0};
let running=false;
const acidObj=()=>S.acid==='hcl'?{strong:true}:{strong:false,Ka:T.KA_ACETIC};
const curPH=()=>T.pH(acidObj(),S.Ca,S.Va,S.Cb,S.Vb);
const veq=()=>T.Veq(S.Ca,S.Va,S.Cb);
function colourName(ind,p){const f=Math.max(0,Math.min(1,(p-ind.lo)/(ind.hi-ind.lo)));
 if(ind===T.IND.phph)return f<0.15?tr('colless'):f<0.6?tr('lpink'):tr('pink');
 if(ind===T.IND.mo)return f<0.2?tr('red'):f<0.7?tr('orange'):tr('lyellow');
 return f<0.2?tr('yellow'):f<0.8?tr('green'):tr('blue');}

/* ---------------- three.js scene ---------------- */
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('stage'),antialias:true,preserveDrawingBuffer:true});}catch(e){$('fallback').style.display='grid';}
if(renderer){
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(42,1,0.1,100);camera.position.set(3.6,3.2,6.2);
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,2.5,0);controls.enableDamping=true;controls.minDistance=3;controls.maxDistance=12;controls.maxPolarAngle=Math.PI*0.52;controls.update();
scene.add(new THREE.HemisphereLight(0xdfe9ff,0x223044,1.05));
const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(4,7,5);scene.add(key);
const rim=new THREE.DirectionalLight(0x88aaff,0.9);rim.position.set(-5,3,-4);scene.add(rim);
/* bench */
const bench=new THREE.Mesh(new THREE.BoxGeometry(9,0.3,5),new THREE.MeshStandardMaterial({color:0x3b4558,roughness:0.65,metalness:0.1}));bench.position.y=-0.15;scene.add(bench);
const tile=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.25,0.04,64),new THREE.MeshStandardMaterial({color:0xf4f6fa,roughness:0.5}));tile.position.y=0.02;scene.add(tile);
/* stand */
const metal=new THREE.MeshStandardMaterial({color:0x9aa4b5,metalness:0.8,roughness:0.35});
const sBase=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.12,1.1),metal);sBase.position.set(-2.1,0.06,0);scene.add(sBase);
const rod=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,6.4,20),metal);rod.position.set(-2.1,3.2,0);scene.add(rod);
const arm=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,1.9,16),metal);arm.rotation.z=Math.PI/2;arm.position.set(-1.15,4.6,0);scene.add(arm);
const clamp=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.4,0.3),metal);clamp.position.set(-0.2,4.6,0);scene.add(clamp);
/* burette (50 mL): tube from y=2.7 to 6.2, liquid inside */
const BY0=2.75,BH=3.45,BR=0.17;
const glass=new THREE.MeshPhysicalMaterial({color:0xcfe8ff,transparent:true,opacity:0.22,roughness:0.05,metalness:0,side:THREE.DoubleSide,depthWrite:false});
const bTube=new THREE.Mesh(new THREE.CylinderGeometry(BR,BR,BH,32,1,true),glass);bTube.position.set(0,BY0+BH/2,0);scene.add(bTube);
const bLiqGeo=new THREE.CylinderGeometry(BR*0.9,BR*0.9,BH,32);bLiqGeo.translate(0,BH/2,0);
const bLiq=new THREE.Mesh(bLiqGeo,new THREE.MeshStandardMaterial({color:0x8ec5ff,transparent:true,opacity:0.7,roughness:0.2}));bLiq.position.set(0,BY0,0);scene.add(bLiq);
const stop=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.5,16),new THREE.MeshStandardMaterial({color:0x2dd4bf,metalness:0.3,roughness:0.4}));stop.rotation.z=Math.PI/2;stop.position.set(0,BY0-0.12,0);scene.add(stop);
const tip=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.012,0.35,12),glass);tip.position.set(0,BY0-0.4,0);scene.add(tip);
/* scale marks */
const marks=new THREE.Group();for(let i=0;i<=10;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(i%5===0?0.16:0.09,0.012,0.012),new THREE.MeshBasicMaterial({color:0x223}));m.position.set(BR+0.0,BY0+BH-(i/10)*BH,BR*0.1);marks.add(m);}scene.add(marks);
/* flask: lathe */
const FR=0.95,FH=1.55,NR=0.24,NH=0.55;
const prof=[];prof.push(new THREE.Vector2(0.0,0));prof.push(new THREE.Vector2(FR*0.96,0));prof.push(new THREE.Vector2(FR,0.06));prof.push(new THREE.Vector2(FR,0.12));prof.push(new THREE.Vector2(NR,FH));prof.push(new THREE.Vector2(NR,FH+NH));prof.push(new THREE.Vector2(NR+0.05,FH+NH+0.04));
const flask=new THREE.Mesh(new THREE.LatheGeometry(prof,64),new THREE.MeshPhysicalMaterial({color:0xdceaff,transparent:true,opacity:0.18,roughness:0.04,side:THREE.DoubleSide,depthWrite:false}));flask.position.y=0.04;scene.add(flask);
const liqMat=new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:0.88,roughness:0.15});
let liq=null;
const radiusAt=h=>h<=0.12?FR:FR-(FR-NR)*((h-0.12)/(FH-0.12));
function setLiquid(vol){ /* 0..~100 mL maps to 0.28..1.05 in height */
  const h=Math.min(1.35,0.22+0.0085*vol);const rb=FR*0.985,rt=Math.max(NR,radiusAt(h))*0.985;
  if(liq){scene.remove(liq);liq.geometry.dispose();}
  const g=new THREE.CylinderGeometry(rt,rb,h,48);g.translate(0,h/2,0);liq=new THREE.Mesh(g,liqMat);liq.position.y=0.06;scene.add(liq);
  surfY=0.06+h;
}
let surfY=0.6;
/* stir bar */
const bar=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.07,0.07),new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.4}));bar.position.y=0.11;scene.add(bar);
/* drop */
const dropM=new THREE.Mesh(new THREE.SphereGeometry(0.05,16,12),new THREE.MeshStandardMaterial({color:0x8ec5ff,transparent:true,opacity:0.9}));dropM.visible=false;scene.add(dropM);
let dropT=-1;
function fireDrop(){dropT=0;}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
  const narrow=w<760;camera.fov=narrow?58:42;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
const clock=new THREE.Clock();
function frame(){const dt=Math.min(0.05,clock.getDelta());bar.rotation.y+=dt*9;
  if(dropT>=0){dropT+=dt;const y0=BY0-0.58,y1=surfY+0.06;const k=Math.min(1,dropT/0.45);dropM.visible=true;dropM.position.set(0,y0+(y1-y0)*k*k,0);if(k>=1){dropT=-1;dropM.visible=false;}}
  controls.update();renderer.render(scene,camera);requestAnimationFrame(frame);}
window.__scene={setLiquid,fireDrop,liqMat,bLiq,BH,BY0,renderer,scene,camera,controls};
frame();
}
/* ---------------- UI ---------------- */
function sceneUpdate(){
  if(!renderer)return;const p=curPH(),ind=T.IND[S.ind],c=T.colour(ind,p);
  window.__scene.liqMat.color.setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace);
  window.__scene.liqMat.opacity=(S.ind==='phph'&&c[0]>225&&c[1]>200)?0.28:0.9;
  window.__scene.setLiquid(S.Va+S.Vb);
  const frac=Math.max(0.001,(50-S.Vb)/50);window.__scene.bLiq.scale.y=frac;
}
function drawCurve(){
  const cv=$('curve'),g=cv.getContext('2d'),W=cv.width,H=cv.height,L=34,R=8,Tp=10,B=24;
  g.clearRect(0,0,W,H);const ind=T.IND[S.ind],ve=veq(),vmax=Math.min(50,Math.max(ve*1.6,ve+8));
  const X=v=>L+(W-L-R)*v/vmax,Y=p=>H-B-(H-B-Tp)*p/14;
  g.fillStyle='rgba(255,200,80,.18)';g.fillRect(L,Y(ind.hi),W-L-R,Y(ind.lo)-Y(ind.hi));
  g.strokeStyle='rgba(150,160,190,.5)';g.lineWidth=1;g.font='10px sans-serif';g.fillStyle='#96a0bd';
  for(let p=0;p<=14;p+=2){g.beginPath();g.moveTo(L,Y(p));g.lineTo(W-R,Y(p));g.stroke();g.fillText(p,6,Y(p)+3);}
  for(let v=0;v<=vmax;v+=10){g.fillText(v,X(v)-5,H-8);}
  g.fillText('mL',W-24,H-8);g.fillText('pH',4,10);
  g.setLineDash([4,3]);g.beginPath();g.moveTo(X(ve),Tp);g.lineTo(X(ve),H-B);g.stroke();g.setLineDash([]);
  g.strokeStyle='#5eead4';g.lineWidth=2;g.beginPath();const a=acidObj();
  for(let i=0;i<=400;i++){const v=vmax*i/400,p=T.pH(a,S.Ca,S.Va,S.Cb,v);if(i===0)g.moveTo(X(v),Y(p));else g.lineTo(X(v),Y(p));}g.stroke();
  const p=curPH();g.fillStyle='#fff';g.strokeStyle='#000';g.beginPath();g.arc(X(Math.min(S.Vb,vmax)),Y(p),5,0,7);g.fill();g.stroke();
}
function refresh(){
  const p=curPH(),ind=T.IND[S.ind],ve=veq(),h=Math.pow(10,-p);
  $('oCa').textContent=S.Ca.toFixed(2)+' M';$('oVa').textContent=S.Va+' mL';$('oCb').textContent=S.Cb.toFixed(2)+' M';
  $('mPH').textContent=p.toFixed(2);$('mCol').textContent=colourName(ind,p);
  $('sAdd').textContent=S.Vb.toFixed(2)+' mL';$('sEq').textContent=ve.toFixed(2)+' mL';$('sH').textContent=h.toExponential(2).replace('e-','e-');
  let st;if(S.Vb>=50)st=tr('empty');else if(Math.abs(S.Vb-ve)<=0.05)st=tr('neutral');else if(Math.abs(S.Vb-ve)<1.5)st=tr('nearEq');else st=S.Vb<ve?tr('acidic'):tr('basic');
  $('sState').textContent=st;sceneUpdate();drawCurve();
  if(window.__LAB&&window.__LAB.refreshTable)window.__LAB.refreshTable();
}
function add(dv){if(S.Vb>=50)return;S.Vb=Math.min(50,Math.round((S.Vb+dv)*100)/100);if(renderer)window.__scene.fireDrop();refresh();}
function reset(){running=false;$('bAuto').textContent=tr('auto');$('bAuto').classList.remove('on');S.Vb=0;refresh();}
$('bDrop').onclick=()=>add(0.05);$('b01').onclick=()=>add(0.1);$('b1').onclick=()=>add(1);$('b5').onclick=()=>add(5);$('bReset').onclick=reset;
let autoTimer=0;
function autoStep(){if(!running){return;}if(S.Vb>=50){running=false;$('bAuto').textContent=tr('auto');$('bAuto').classList.remove('on');return;}
  const near=Math.abs(S.Vb-veq())<1.0;add(near?0.05:0.5);autoTimer=setTimeout(autoStep,near?200:170);}
$('bAuto').onclick=()=>{running=!running;$('bAuto').textContent=tr(running?'stop':'auto');$('bAuto').classList.toggle('on',running);if(running)autoStep();};
$('selAcid').onchange=e=>{S.acid=e.target.value;reset();};$('selInd').onchange=e=>{S.ind=e.target.value;refresh();};
$('rCa').oninput=e=>{S.Ca=+e.target.value;S.Vb=0;refresh();};$('rVa').oninput=e=>{S.Va=+e.target.value;S.Vb=0;refresh();};$('rCb').oninput=e=>{S.Cb=+e.target.value;S.Vb=0;refresh();};
$('btnLang').onclick=()=>applyLang(lang==='en'?'ar':'en');
$('btnTheme').onclick=()=>applyTheme(document.documentElement.getAttribute('data-theme')==='light'?'dark':'light');
const about=$('about');$('btnAbout').onclick=()=>about.classList.add('open');$('btnCloseAbout').onclick=()=>about.classList.remove('open');about.onclick=e=>{if(e.target===about)about.classList.remove('open');};
addEventListener('keydown',e=>{if(e.key==='Escape')about.classList.remove('open');});
window.ACID={S,curPH,veq,acidObj,refresh,add,reset,tr};
let sl='en',st='dark';try{sl=localStorage.getItem('acid.lang')||'en';st=localStorage.getItem('acid.theme')||'dark';}catch(e){}
applyTheme(st);applyLang(sl);
