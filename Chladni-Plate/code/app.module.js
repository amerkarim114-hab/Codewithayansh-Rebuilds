
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'WAVE', tagline:'Chladni plate · Amer Karim',
    panelTitle:'Mode', panelSub:'A square plate driven at one of its resonant modes. The sand slides off the moving parts and piles up where the plate stands still.',
    m:'Mode m', n:'Mode n', amp:'Amplitude', sym:'Symmetric', strike:'Strike the plate', autoRotate:'Auto-rotate', save:'Save image',
    statMode:'mode', statNodes:'nodal lines', statSettled:'settled', statFps:'fps',
    aboutTitle:'Why the sand makes a pattern',
    aboutP1:'A plate driven at a resonant frequency does not move as a whole. It divides into regions that swing one way, regions that swing the other, and lines between them that do not move at all. Those lines are the nodes.',
    aboutP2:'Sand does not gather at the loudest part, it gathers at the quietest. The moving surface throws the grains off; the still lines keep them. So the figure you see is a map of where the plate is not moving, which is why it looks nothing like the vibration itself.',
    aboutP3:'The displacement here is z = A[cos(nπx)cos(mπy) + cos(mπx)cos(nπy)] on a square of side 2, the standing-wave solution for a free square plate in its symmetric family. The grains follow the downhill direction of |z|, computed numerically, so they settle onto the zero set of that function rather than onto a drawing of it.',
    math:'The physics', close:'Close', saved:'Image saved', struck:'Plate struck',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'موجة', tagline:'لوح شلادني · عامر كريم',
    panelTitle:'الوضع', panelSub:'لوح مربع بيتحرك على أحد أنماط رنينه. الرمل بيتزحلق من الأجزاء المتحركة ويتجمع في الأماكن اللي اللوح واقف فيها.',
    m:'الوضع m', n:'الوضع n', amp:'السعة', sym:'متماثل', strike:'اضرب اللوح', autoRotate:'دوران تلقائي', save:'حفظ صورة',
    statMode:'الوضع', statNodes:'خطوط عقدية', statSettled:'مستقر', statFps:'إطار/ث',
    aboutTitle:'الرمل بيعمل شكل ليه',
    aboutP1:'اللوح لما بيتحرك على تردد رنين، مش بيتحرك كله مع بعض. بيتقسم لمناطق بتتحرك في اتجاه، ومناطق بتتحرك في العكس، وخطوط بينهم مش بتتحرك خالص. الخطوط دي هي العقد.',
    aboutP2:'الرمل مش بيتجمع عند أعلى صوت، بيتجمع عند أهدى مكان. السطح المتحرك بيطيّر الحبيبات، والخطوط الساكنة بتحتفظ بيها. يعني الشكل اللي بتشوفه خريطة للأماكن اللي اللوح مش بيتحرك فيها.',
    aboutP3:'الإزاحة هنا z = A[cos(nπx)cos(mπy) + cos(mπx)cos(nπy)] على مربع طول ضلعه 2، وهو حل الموجة الواقفة للوح مربع حر في عائلته المتماثلة. الحبيبات بتتحرك في اتجاه الهبوط لمقدار |z| محسوب عدديًا، فبتستقر على مجموعة الأصفار نفسها مش على رسم ليها.',
    math:'الفيزياء', close:'إغلاق', saved:'تم حفظ الصورة', struck:'اللوح اتضرب',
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
  try{ localStorage.setItem('wave.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('wave.theme', next); }catch(e){}
}

/* ---------------- physics ---------------- */
const state = { m:2, n:3, amp:0.22, sym:true, particles:30000, spin:true };

function zAt(x, y){
  const a = Math.cos(state.n*Math.PI*x) * Math.cos(state.m*Math.PI*y);
  const b = Math.cos(state.m*Math.PI*x) * Math.cos(state.n*Math.PI*y);
  return state.amp * (a + (state.sym ? b : -b));
}
function absZ(x, y){ return Math.abs(zAt(x,y)); }

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x04060a,1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth/innerHeight, 0.01, 100);
  camera.position.set(2.0, 1.7, 2.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 1.6; controls.maxDistance = 8;
  controls.autoRotate = true; controls.autoRotateSpeed = .5;

  // plate
  const SEG = 120;
  const plateGeo = new THREE.PlaneGeometry(2, 2, SEG, SEG);
  const plateMat = new THREE.MeshStandardMaterial({
    color:0x1b2436, metalness:.35, roughness:.55, side:THREE.DoubleSide,
    transparent:true, opacity:.92, wireframe:false
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.rotation.x = -Math.PI/2;
  scene.add(plate);

  const wireGeo = new THREE.PlaneGeometry(2, 2, 40, 40);
  const wireMat = new THREE.MeshBasicMaterial({color:0x5eead4, wireframe:true, transparent:true, opacity:.10});
  const wire = new THREE.Mesh(wireGeo, wireMat);
  wire.rotation.x = -Math.PI/2;
  scene.add(wire);

  scene.add(new THREE.AmbientLight(0xffffff, .55));
  const key = new THREE.DirectionalLight(0x9ad9ff, 1.1); key.position.set(2,4,3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9d6b, .5); rim.position.set(-3,2,-2); scene.add(rim);

  function displacePlate(){
    const pos = plateGeo.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x = pos.getX(i), y = pos.getY(i); // plane is in XY before rotation
      pos.setZ(i, zAt(x, -y));
    }
    pos.needsUpdate = true;
    plateGeo.computeVertexNormals();
    const wpos = wireGeo.attributes.position;
    for(let i=0;i<wpos.count;i++){
      const x = wpos.getX(i), y = wpos.getY(i);
      wpos.setZ(i, zAt(x, -y) + 0.004);
    }
    wpos.needsUpdate = true;
  }
  displacePlate();

  // sand
  const N = state.particles;
  const gPos = new Float32Array(N*3);
  const gCol = new Float32Array(N*3);
  const sand = { x:new Float32Array(N), y:new Float32Array(N) };
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(gPos,3));
  sandGeo.setAttribute('color', new THREE.BufferAttribute(gCol,3));
  const sandMat = new THREE.PointsMaterial({size:0.008, vertexColors:true, transparent:true, opacity:.95, depthWrite:false, sizeAttenuation:true});
  const sandPoints = new THREE.Points(sandGeo, sandMat);
  scene.add(sandPoints);

  const cNear = new THREE.Color(0xffffff);
  const cFar = new THREE.Color(0x2b7fa8);

  function scatter(){
    for(let i=0;i<N;i++){
      sand.x[i] = (Math.random()*2-1)*0.98;
      sand.y[i] = (Math.random()*2-1)*0.98;
    }
    writeSand();
  }
  function writeSand(){
    for(let i=0;i<N;i++){
      const x = sand.x[i], y = sand.y[i];
      const z = zAt(x, y);
      gPos[i*3] = x; gPos[i*3+1] = z + 0.006; gPos[i*3+2] = -y;
      const d = Math.min(1, Math.abs(z)/Math.max(0.0001, state.amp*0.5));
      const c = cNear.clone().lerp(cFar, d);
      gCol[i*3] = c.r; gCol[i*3+1] = c.g; gCol[i*3+2] = c.b;
    }
    sandGeo.attributes.position.needsUpdate = true;
    sandGeo.attributes.color.needsUpdate = true;
  }
  scatter();

  const H = 0.008;
  let settledFrac = 0;
  function stepSand(){
    const lr = 0.012;
    let settled = 0;
    for(let i=0;i<N;i++){
      let x = sand.x[i], y = sand.y[i];
      const z = absZ(x,y);
      if(z < state.amp*0.06){ settled++; continue; }
      const gx = (absZ(x+H,y) - absZ(x-H,y)) / (2*H);
      const gy = (absZ(x,y+H) - absZ(x,y-H)) / (2*H);
      const len = Math.hypot(gx,gy) || 1;
      x -= lr * gx/len;
      y -= lr * gy/len;
      if(x < -0.985) x = -0.985; if(x > 0.985) x = 0.985;
      if(y < -0.985) y = -0.985; if(y > 0.985) y = 0.985;
      sand.x[i] = x; sand.y[i] = y;
    }
    settledFrac = settled/N;
  }

  /* ---------------- ui ---------------- */
  const elM = document.getElementById('rngM'), elN = document.getElementById('rngN'), elAmp = document.getElementById('rngAmp');
  const outM = document.getElementById('outM'), outN = document.getElementById('outN'), outAmp = document.getElementById('outAmp');
  function updateModeUI(){
    outM.textContent = state.m; outN.textContent = state.n;
    elM.value = state.m; elN.value = state.n;
    document.getElementById('stMode').textContent = state.m + ',' + state.n;
    // nodal line estimate: zeros of the symmetric/antisymmetric combination
    document.getElementById('stNodes').textContent = (state.m + state.n - 2) + (state.sym ? 2 : 1);
    document.querySelectorAll('[data-m]').forEach(b=>{
      b.setAttribute('aria-pressed', String(+b.dataset.m===state.m && +b.dataset.n===state.n));
    });
  }
  elM.addEventListener('input', ()=>{ state.m = +elM.value; updateModeUI(); displacePlate(); writeSand(); });
  elN.addEventListener('input', ()=>{ state.n = +elN.value; updateModeUI(); displacePlate(); writeSand(); });
  elAmp.addEventListener('input', ()=>{
    state.amp = +elAmp.value; outAmp.textContent = state.amp.toFixed(2);
    displacePlate(); writeSand();
  });
  document.querySelectorAll('[data-m]').forEach(b=>{
    b.addEventListener('click', ()=>{
      state.m = +b.dataset.m; state.n = +b.dataset.n;
      updateModeUI(); displacePlate(); writeSand();
    });
  });
  const btnSym = document.getElementById('btnSym');
  btnSym.addEventListener('click', ()=>{
    state.sym = !state.sym;
    btnSym.setAttribute('aria-pressed', String(state.sym));
    updateModeUI(); displacePlate(); writeSand();
  });
  document.getElementById('btnStrike').addEventListener('click', ()=>{ scatter(); toast(t('struck')); });
  const btnSpin = document.getElementById('btnSpin');
  btnSpin.addEventListener('click', ()=>{
    state.spin = !state.spin; controls.autoRotate = state.spin;
    btnSpin.setAttribute('aria-pressed', String(state.spin));
  });
  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `chladni-${state.m}-${state.n}.png`; a.click();
    toast(t('saved'));
  });
  canvas.addEventListener('dblclick', ()=>{ camera.position.set(2.0,1.7,2.6); controls.target.set(0,0,0); controls.update(); });

  /* ---------------- loop ---------------- */
  let frames=0, last=performance.now(), acc=0;
  const fpsEl = document.getElementById('stFps'), settledEl = document.getElementById('stSettled');
  function tick(now){
    requestAnimationFrame(tick);
    stepSand();
    writeSand();
    controls.update();
    renderer.render(scene, camera);
    frames++;
    if(now-last>500){
      fpsEl.textContent = Math.round(frames*1000/(now-last));
      settledEl.textContent = Math.round(settledFrac*100) + '%';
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
    renderer.setClearColor(light?0xeef1f8:0x04060a,1);
    plateMat.color.setHex(light?0xd7deef:0x1b2436);
    wireMat.opacity = light?0.18:0.10;
  };
  new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  onTheme();
  updateModeUI();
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
try{ sl = localStorage.getItem('wave.lang')||'en'; st = localStorage.getItem('wave.theme')||'dark'; }catch(e){}
applyTheme(st); applyLang(sl);
