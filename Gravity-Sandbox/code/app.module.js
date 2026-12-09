
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'GRAVITY', tagline:'N-body sandbox · Amer Karim',
    panelTitle:'System', panelSub:'Every body pulls on every other body. Drag to orbit, scroll to zoom, and change the preset to start a different system.',
    pFigure8:'Figure-eight three-body', pBinary:'Binary stars + planets', pDisk:'Disk galaxy',
    pCollide:'Two galaxies colliding', pCluster:'Star cluster', pSolar:'Sun and planets',
    bodies:'Bodies', speed:'Time scale', pause:'Pause', resume:'Resume', trails:'Trails', autoRotate:'Auto-rotate', save:'Save image',
    statBodies:'bodies', statTime:'time', statEnergy:'total energy', statFps:'fps',
    aboutTitle:'What is being integrated',
    aboutP1:'Each body accelerates toward every other body with a = G·m·r̂/r², softened at short range so two bodies passing close do not produce an infinite kick. Positions and velocities are advanced with the velocity Verlet integrator, which keeps the total energy of an orbit from drifting away over time the way a simple Euler step does.',
    aboutP2:'The figure-eight preset is a real periodic solution of the three-body problem, found by Chenciner and Montgomery in 2000: three equal masses chasing each other around one figure-eight curve. It is unstable, so any error in the numbers you see would tear it apart within a few orbits.',
    aboutP3:'The energy readout is kinetic plus potential, summed over every pair. Watch it while a preset runs: it should stay close to its starting value, and the amount it drifts is a fair measure of how well the integration is doing at the current time scale.',
    math:'The physics', close:'Close', saved:'Image saved', preset:'System rebuilt',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'جاذبية', tagline:'محاكي الأجسام المتعددة · عامر كريم',
    panelTitle:'النظام', panelSub:'كل جسم بيشد كل جسم تاني. اسحب للدوران، وقرّب بعجلة الماوس، وغيّر النموذج عشان تبدأ نظام مختلف.',
    pFigure8:'ثلاثة أجسام على شكل ٨', pBinary:'نجمتين وكواكب', pDisk:'مجرة قرصية',
    pCollide:'مجريتين بتتصادما', pCluster:'عنقود نجوم', pSolar:'الشمس والكواكب',
    bodies:'عدد الأجسام', speed:'مقياس الزمن', pause:'إيقاف', resume:'تشغيل', trails:'مسارات', autoRotate:'دوران تلقائي', save:'حفظ صورة',
    statBodies:'جسم', statTime:'الزمن', statEnergy:'الطاقة الكلية', statFps:'إطار/ث',
    aboutTitle:'إيه اللي بيتحسب',
    aboutP1:'كل جسم بيتسارع ناحية كل جسم تاني بـ a = G·m·r̂/r²، مع تنعيم على المدى القصير عشان جسمين بيعدّوا جنب بعض ما يعملوش قفزة لا نهائية. المواقع والسرعات بتتقدم بمكامل فيرليه، اللي بيحافظ على الطاقة الكلية من الانحراف مع الوقت.',
    aboutP2:'نموذج الثمانية حل دوري حقيقي لمسألة الأجسام الثلاثة، لقاه تشينسينر ومونتجمري سنة 2000: ثلاث كتل متساوية بتجري ورا بعض على منحنى على شكل ٨. الحل ده غير مستقر، فأي خطأ في الأرقام هيفككه في كام دورة.',
    aboutP3:'قراءة الطاقة هي الحركية زائد الكامنة، مجمّعة على كل زوج. راقبها والنموذج شغال: المفروض تفضل قريبة من قيمتها الابتدائية، ومقدار انحرافها مقياس لكفاءة التكامل عند مقياس الزمن الحالي.',
    math:'الفيزياء', close:'إغلاق', saved:'تم حفظ الصورة', preset:'تم بناء النظام',
    fbTitle:'محتاج WebGL', fbText:'المتصفح مقدرش يبدأ سياق ثلاثي الأبعاد. جرّب كروم أو فايرفوكس أو سفاري حديث مع تشغيل تسريع الرسومات.'
  }
};
let lang='en';
const t = k => DICT[lang][k] ?? DICT.en[k];
function applyLang(next){
  lang = next;
  const ar = lang==='ar';
  document.documentElement.lang = ar?'ar':'en';
  document.documentElement.dir = ar?'rtl':'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const v = DICT[lang][el.getAttribute('data-i18n')];
    if (typeof v === 'string') el.textContent = v;
  });
  document.getElementById('btnLang').textContent = ar?'English':'العربية';
  document.getElementById('btnPause').textContent = state.paused ? t('resume') : t('pause');
  try{ localStorage.setItem('gravity.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('gravity.theme', next); }catch(e){}
}

/* ---------------- simulation ---------------- */
const G = 1;
const EPS2 = 0.0025;
const state = { preset:'figure8', paused:false, trails:true, spin:true, speed:1, time:0, targetBodies:60 };

const bodies = []; // {x,y,z,vx,vy,vz,m,r}

function clearBodies(){ bodies.length = 0; }
function addBody(x,y,z,vx,vy,vz,m,r){
  bodies.push({x,y,z,vx,vy,vz,m,r:r ?? Math.cbrt(m)*0.06});
}

function rnd(){ return Math.random()*2-1; }

function buildPreset(name){
  clearBodies();
  state.time = 0;
  if(name==='figure8'){
    const px=0.97000436, py=-0.24308753;
    const vx=-0.93240737, vy=-0.86473146;
    addBody(px, py, 0, -vx/2, -vy/2, 0, 1, 0.075);
    addBody(-px, -py, 0, -vx/2, -vy/2, 0, 1, 0.075);
    addBody(0, 0, 0, vx, vy, 0, 1, 0.075);
    state.targetBodies = 3;
  } else if(name==='binary'){
    addBody(0.6,0,0, 0,0.62,0.05, 12, 0.22);
    addBody(-0.6,0,0, 0,-0.62,-0.05, 12, 0.22);
    for(let i=0;i<6;i++){
      const r = 2.2 + i*0.42;
      const th = Math.random()*Math.PI*2;
      const v = Math.sqrt(G*24/r)*0.94;
      addBody(Math.cos(th)*r, Math.sin(th)*r*0.35, Math.sin(th)*r*0.9,
              -Math.sin(th)*v, 0, Math.cos(th)*v, 0.05, 0.03);
    }
    state.targetBodies = 8;
  } else if(name==='disk' || name==='collide'){
    const n = Math.max(80, Math.min(220, state.targetBodies));
    const arms = 2;
    for(let k=0;k<n;k++){
      const galaxy = name==='collide' ? (k%2) : 0;
      const centre = galaxy===0 ? {x:-1.6,y:0,z:0} : {x:1.6,y:0,z:0};
      const bulk = galaxy===0 ? {x:0.05,y:0,z:0.25} : {x:-0.05,y:0,z:-0.25};
      const r = 0.25 + Math.pow(Math.random(),0.7)*1.5;
      const arm = Math.floor(Math.random()*arms)*(Math.PI*2/arms);
      const th = arm + r*2.2 + (Math.random()-0.5)*0.5;
      const v = Math.sqrt(G*2.2/r);
      addBody(
        centre.x + Math.cos(th)*r,
        (Math.random()-0.5)*0.12,
        centre.z + Math.sin(th)*r,
        bulk.x - Math.sin(th)*v, (Math.random()-0.5)*0.02, bulk.z + Math.cos(th)*v,
        0.02 + Math.random()*0.02, 0.016
      );
    }
    state.targetBodies = n;
  } else if(name==='cluster'){
    const n = Math.max(30, Math.min(220, state.targetBodies));
    for(let k=0;k<n;k++){
      const r = Math.pow(Math.random(),0.6)*1.8;
      const u = rnd(), th = Math.random()*Math.PI*2;
      const s = Math.sqrt(1-u*u);
      const x = r*s*Math.cos(th), y = r*u*0.5, z = r*s*Math.sin(th);
      const v = Math.sqrt(G*3/Math.max(0.3,r))*0.5;
      addBody(x,y,z, -Math.sin(th)*v*0.6, (Math.random()-0.5)*0.1, Math.cos(th)*v*0.6, 0.03, 0.02);
    }
    state.targetBodies = n;
  } else { // solar
    addBody(0,0,0, 0,0,0, 400, 0.3);
    const radii = [0.5,0.8,1.15,1.6,2.1,2.7];
    for(let i=0;i<radii.length;i++){
      const r = radii[i];
      const v = Math.sqrt(G*400/r);
      const th = Math.random()*Math.PI*2;
      addBody(Math.cos(th)*r, (Math.random()-0.5)*0.04, Math.sin(th)*r,
              -Math.sin(th)*v, 0, Math.cos(th)*v, 0.2, 0.045);
    }
    state.targetBodies = 7;
  }
  rebuildMeshes();
  document.getElementById('outBodies').textContent = bodies.length;
  document.getElementById('stBodies').textContent = bodies.length;
}

function accelerations(){
  const n = bodies.length;
  const ax = new Float64Array(n), ay = new Float64Array(n), az = new Float64Array(n);
  for(let i=0;i<n;i++){
    const bi = bodies[i];
    for(let j=i+1;j<n;j++){
      const bj = bodies[j];
      const dx = bj.x-bi.x, dy = bj.y-bi.y, dz = bj.z-bi.z;
      const d2 = dx*dx+dy*dy+dz*dz+EPS2;
      const inv = 1/(d2*Math.sqrt(d2));
      ax[i] += G*bj.m*dx*inv; ay[i] += G*bj.m*dy*inv; az[i] += G*bj.m*dz*inv;
      ax[j] -= G*bi.m*dx*inv; ay[j] -= G*bi.m*dy*inv; az[j] -= G*bi.m*dz*inv;
    }
  }
  return {ax,ay,az};
}

let acc = null;
function step(dt){
  const n = bodies.length;
  if(!acc) acc = accelerations();
  for(let i=0;i<n;i++){
    const b = bodies[i];
    b.vx += 0.5*acc.ax[i]*dt; b.vy += 0.5*acc.ay[i]*dt; b.vz += 0.5*acc.az[i]*dt;
    b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt;
  }
  const next = accelerations();
  for(let i=0;i<n;i++){
    const b = bodies[i];
    b.vx += 0.5*next.ax[i]*dt; b.vy += 0.5*next.ay[i]*dt; b.vz += 0.5*next.az[i]*dt;
  }
  acc = next;
  state.time += dt;
}

function energy(){
  let kin = 0, pot = 0;
  const n = bodies.length;
  for(let i=0;i<n;i++){
    const b = bodies[i];
    kin += 0.5*b.m*(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz);
    for(let j=i+1;j<n;j++){
      const o = bodies[j];
      const d = Math.sqrt((o.x-b.x)**2+(o.y-b.y)**2+(o.z-b.z)**2+EPS2);
      pot -= G*b.m*o.m/d;
    }
  }
  return kin+pot;
}

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

let rebuildMeshes = ()=>{};

if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x04050a,1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, innerWidth/innerHeight, 0.01, 200);
  camera.position.set(0, 2.4, 5.2);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 0.8; controls.maxDistance = 24;
  controls.autoRotate = true; controls.autoRotateSpeed = .35;

  scene.add(new THREE.AmbientLight(0xffffff, .9));

  const bodyGroup = new THREE.Group();
  const trailGroup = new THREE.Group();
  scene.add(bodyGroup); scene.add(trailGroup);

  const sphereGeo = new THREE.SphereGeometry(1, 14, 10);
  const meshes = [];
  const trails = [];
  const TRAIL_LEN = 140;

  rebuildMeshes = ()=>{
    // clear
    while(bodyGroup.children.length){ bodyGroup.remove(bodyGroup.children[0]); }
    while(trailGroup.children.length){ trailGroup.remove(trailGroup.children[0]); }
    meshes.length = 0; trails.length = 0;
    for(const b of bodies){
      const col = new THREE.Color().setHSL(0.55 + Math.min(0.35, b.m/20), 0.75, 0.62);
      const mesh = new THREE.Mesh(sphereGeo, new THREE.MeshBasicMaterial({color:col}));
      mesh.position.set(b.x,b.y,b.z);
      mesh.scale.setScalar(Math.max(0.02, b.r));
      bodyGroup.add(mesh);
      meshes.push(mesh);

      const g = new THREE.BufferGeometry();
      const arr = new Float32Array(TRAIL_LEN*3);
      g.setAttribute('position', new THREE.BufferAttribute(arr,3));
      g.setDrawRange(0,0);
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({color:col, transparent:true, opacity:.42}));
      trailGroup.add(line);
      trails.push({line, arr, head:0, count:0});
    }
    acc = null;
    document.getElementById('stEnergy').textContent = energy().toFixed(3);
  };

  function pushTrails(){
    for(let i=0;i<bodies.length;i++){
      const b = bodies[i], tr = trails[i];
      tr.arr[tr.head*3] = b.x; tr.arr[tr.head*3+1] = b.y; tr.arr[tr.head*3+2] = b.z;
      tr.head = (tr.head+1)%TRAIL_LEN;
      tr.count = Math.min(TRAIL_LEN, tr.count+1);
      tr.line.geometry.setDrawRange(0, tr.count);
      tr.line.geometry.attributes.position.needsUpdate = true;
    }
  }

  function syncMeshes(){
    for(let i=0;i<bodies.length;i++){
      const b = bodies[i], m = meshes[i];
      m.position.set(b.x,b.y,b.z);
    }
  }

  /* ---------------- ui wiring ---------------- */
  const elBodies = document.getElementById('rngBodies');
  const elSpeed = document.getElementById('rngSpeed');
  elBodies.addEventListener('input', ()=>{
    state.targetBodies = +elBodies.value;
    document.getElementById('outBodies').textContent = state.targetBodies;
  });
  elBodies.addEventListener('change', ()=>{
    if(['disk','collide','cluster'].includes(state.preset)) buildPreset(state.preset);
  });
  elSpeed.addEventListener('input', ()=>{
    state.speed = +elSpeed.value;
    document.getElementById('outSpeed').textContent = state.speed.toFixed(1)+'×';
  });
  document.querySelectorAll('[data-preset]').forEach(b=>{
    b.addEventListener('click', ()=>{
      document.querySelectorAll('[data-preset]').forEach(x=>x.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed','true');
      state.preset = b.dataset.preset;
      buildPreset(state.preset);
      toast(t('preset'));
    });
  });
  const btnPause = document.getElementById('btnPause');
  btnPause.addEventListener('click', ()=>{
    state.paused = !state.paused;
    btnPause.setAttribute('aria-pressed', String(state.paused));
    btnPause.textContent = state.paused ? t('resume') : t('pause');
  });
  const btnTrails = document.getElementById('btnTrails');
  btnTrails.addEventListener('click', ()=>{
    state.trails = !state.trails;
    btnTrails.setAttribute('aria-pressed', String(state.trails));
    trailGroup.visible = state.trails;
  });
  const btnSpin = document.getElementById('btnSpin');
  btnSpin.addEventListener('click', ()=>{
    state.spin = !state.spin; controls.autoRotate = state.spin;
    btnSpin.setAttribute('aria-pressed', String(state.spin));
  });
  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `gravity-${state.preset}.png`; a.click();
    toast(t('saved'));
  });
  canvas.addEventListener('dblclick', ()=>{ camera.position.set(0,2.4,5.2); controls.target.set(0,0,0); controls.update(); });

  /* ---------------- loop ---------------- */
  const SUB = 4;
  let frames=0, last=performance.now();
  const fpsEl = document.getElementById('stFps'), timeEl = document.getElementById('stTime'), energyEl = document.getElementById('stEnergy');
  function tick(now){
    requestAnimationFrame(tick);
    if(!state.paused){
      const base = 0.0016*state.speed;
      for(let s=0;s<SUB;s++) step(base);
      syncMeshes();
      if(state.trails) pushTrails();
    }
    controls.update();
    renderer.render(scene, camera);
    frames++;
    if(now-last>500){
      fpsEl.textContent = Math.round(frames*1000/(now-last));
      timeEl.textContent = state.time.toFixed(1);
      energyEl.textContent = energy().toFixed(3);
      frames=0; last=now;
    }
  }
  requestAnimationFrame(tick);

  addEventListener('resize', ()=>{
    camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  });
  const onTheme = ()=>{
    const light = document.documentElement.getAttribute('data-theme')==='light';
    renderer.setClearColor(light?0xeef0f8:0x04050a,1);
  };
  new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  onTheme();

  buildPreset(state.preset);
}

let toastTimer;
function toast(m){ const el=document.getElementById('toast'); el.textContent=m; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),1600); }

document.getElementById('btnLang').addEventListener('click', ()=>applyLang(lang==='en'?'ar':'en'));
document.getElementById('btnTheme').addEventListener('click', ()=>{
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur === 'light' ? 'dark' : 'light');
});
const about = document.getElementById('about');
document.getElementById('btnAbout').addEventListener('click', ()=>about.classList.add('open'));
document.getElementById('btnCloseAbout').addEventListener('click', ()=>about.classList.remove('open'));
about.addEventListener('click', e=>{ if(e.target===about) about.classList.remove('open'); });
addEventListener('keydown', e=>{ if(e.key==='Escape') about.classList.remove('open'); });

let sl='en', st='dark';
try{ sl = localStorage.getItem('gravity.lang')||'en'; st = localStorage.getItem('gravity.theme')||'dark'; }catch(e){}
applyTheme(st); applyLang(sl);
