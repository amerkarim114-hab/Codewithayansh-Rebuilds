
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------- i18n ---------- */
const DICT = {
  en:{
    brand:'ATOM', tagline:'Hydrogen orbitals · Amer Karim',
    panelTitle:'Orbital', panelSub:'Each cloud is sampled from the real hydrogen wavefunction. Blue and red are the two signs of the wavefunction, not two different electrons.',
    points:'Points', size:'Point size', autoRotate:'Auto-rotate', slice:'Cut-away', reset:'Reset view', save:'Save image',
    statPoints:'points', statFps:'fps', statNodes:'radial nodes', statExtent:'extent a₀',
    legPos:'ψ positive', legNeg:'ψ negative',
    aboutTitle:'What you are looking at',
    aboutP1:'An electron in a hydrogen atom has no path. What it has is a wavefunction ψ, and |ψ|² is the chance of finding it at a point. These clouds are that chance, made visible: points are scattered by rejection sampling, so denser regions are places the electron is more likely to be found.',
    aboutP2:'The colours are the sign of ψ. Where it changes sign the density falls to zero: that surface is a node. Radial nodes come from the radius and increase with the principal quantum number; angular nodes come from the shape and are the flat or conical surfaces you can see in the p, d and f clouds.',
    aboutP3:'The functions used here are the exact non-relativistic hydrogen solutions in Bohr radii, with the angular parts written in Cartesian form. Nothing is pre-rendered and no texture is loaded: the cloud is rebuilt in the browser every time you change the orbital or the point count.',
    math:'The physics', close:'Close', saved:'Image saved',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.',
    orbNames:{'1s':'1s','2s':'2s','2p':'2p','3s':'3s','3p':'3p','3dz2':'3d z²','3dxy':'3d xy','4f':'4f'}
  },
  ar:{
    brand:'ذرّة', tagline:'مدارات الهيدروجين · عامر كريم',
    panelTitle:'المدار', panelSub:'كل سحابة متولّدة من دالة الموجة الحقيقية للهيدروجين. الأزرق والأحمر هما إشارتا الدالة، مش إلكترونين مختلفين.',
    points:'عدد النقط', size:'حجم النقطة', autoRotate:'دوران تلقائي', slice:'قطع نصف', reset:'إعادة العرض', save:'حفظ صورة',
    statPoints:'نقطة', statFps:'إطار/ث', statNodes:'عقد قطرية', statExtent:'المدى a₀',
    legPos:'الدالة موجبة', legNeg:'الدالة سالبة',
    aboutTitle:'إنت بتشوف إيه',
    aboutP1:'الإلكترون في ذرة الهيدروجين ملهوش مسار. اللي عنده دالة موجة ψ، ومربعها |ψ|² هو احتمال وجوده في نقطة معينة. السحابة دي هي الاحتمال ده بشكل مرئي: النقط بتتوزع بأخذ عينات رفض، فالأماكن الكثيفة هي الأماكن اللي احتمال وجود الإلكترون فيها أعلى.',
    aboutP2:'الألوان هي إشارة الدالة. لما الإشارة تتغير، الكثافة تبقى صفر: السطح ده اسمه عقدة. العقد القطرية بتيجي من نصف القطر وبتزيد مع رقم الكم الرئيسي، والعقد الزاوية بتيجي من الشكل وهي الأسطح المستوية أو المخروطية اللي بتشوفها في مدارات p و d و f.',
    aboutP3:'الدوال المستخدمة هنا هي حلول هيدروجين غير نسبية بالضبط بوحدات نصف قطر بور، والجزء الزاوي مكتوب بالصيغة الديكارتية. مفيش صور جاهزة ولا تكستشر: السحابة بتتبني جوه المتصفح كل مرة تغيّر المدار أو عدد النقط.',
    math:'الفيزياء', close:'إغلاق', saved:'تم حفظ الصورة',
    fbTitle:'محتاج WebGL', fbText:'المتصفح مقدرش يبدأ سياق ثلاثي الأبعاد. جرّب كروم أو فايرفوكس أو سفاري حديث مع تشغيل تسريع الرسومات.',
    orbNames:{'1s':'1s','2s':'2s','2p':'2p','3s':'3s','3p':'3p','3dz2':'3d z²','3dxy':'3d xy','4f':'4f'}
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
    if (typeof v==='string') el.textContent = v;
  });
  document.getElementById('btnLang').textContent = ar?'English':'العربية';
  document.getElementById('stPoints').textContent = state.points.toLocaleString(ar?'ar-EG':'en-US');
  try{ localStorage.setItem('atom.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('atom.theme', next); }catch(e){}
}

/* ---------- wavefunctions (a0 = 1) ---------- */
const ORB = {
  '1s':  { l:'1s',  rmax: 9,  nodes: 0, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); return Math.exp(-r); } },
  '2s':  { l:'2s',  rmax: 22, nodes: 1, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); return (2-r)*Math.exp(-r/2); } },
  '2p':  { l:'2p',  rmax: 18, nodes: 0, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); return r*Math.exp(-r/2)*(z/(r||1)); } },
  '3s':  { l:'3s',  rmax: 40, nodes: 2, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); return (27-18*r+2*r*r)*Math.exp(-r/3); } },
  '3p':  { l:'3p',  rmax: 34, nodes: 1, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); return (6*r-r*r)*Math.exp(-r/3)*(z/(r||1)); } },
  '3dz2':{ l:'3dz2',rmax: 34, nodes: 0, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); const c=r?z/r:0; return r*r*Math.exp(-r/3)*(3*c*c-1); } },
  '3dxy':{ l:'3dxy',rmax: 34, nodes: 0, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); return r*r*Math.exp(-r/3)*((r?x*y/(r*r):0)); } },
  '4f':  { l:'4f',  rmax: 46, nodes: 0, fn:(x,y,z)=>{ const r=Math.hypot(x,y,z); const c=r?z/r:0; return r*r*r*Math.exp(-r/4)*(5*c*c*c-3*c); } }
};



/* radial part R(r) of each orbital, in Bohr radii */
const RADIAL = {
  '1s':  r => Math.exp(-r),
  '2s':  r => (2-r)*Math.exp(-r/2),
  '2p':  r => r*Math.exp(-r/2),
  '3s':  r => (27-18*r+2*r*r)*Math.exp(-r/3),
  '3p':  r => (6*r-r*r)*Math.exp(-r/3),
  '3dz2':r => r*r*Math.exp(-r/3),
  '3dxy':r => r*r*Math.exp(-r/3),
  '4f':  r => r*r*r*Math.exp(-r/4)
};
/* angular part Y(theta,phi) written in Cartesian components, with its peak value */
const ANGULAR = {
  '1s':  { fn:()=>1,                                  max:1 },
  '2s':  { fn:()=>1,                                  max:1 },
  '2p':  { fn:(x,y,z,r)=>z/(r||1),                     max:1 },
  '3s':  { fn:()=>1,                                  max:1 },
  '3p':  { fn:(x,y,z,r)=>z/(r||1),                     max:1 },
  '3dz2':{ fn:(x,y,z,r)=>{const c=r?z/r:0; return 3*c*c-1;}, max:2 },
  '3dxy':{ fn:(x,y,z,r)=>{const s=r?Math.hypot(x,y)/r:0; return s*s*((r&&x*y>=0)?1:-1);}, max:1 },
  '4f':  { fn:(x,y,z,r)=>{const c=r?z/r:0; return 5*c*c*c-3*c;}, max:2 }
};

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

/* sample the cloud: radius from the radial probability density, direction by rejection on the angular part */
function sampleCloud(key, n, seed){
  const o = ORB[key];
  const R = o.rmax;
  const radial = RADIAL[key];
  const angular = ANGULAR[key];
  const rnd = mulberry32(seed);

  // cumulative distribution of P(r) proportional to r^2 R(r)^2
  const BINS = 1024;
  const cdf = new Float64Array(BINS+1);
  let acc = 0;
  for(let i=1;i<=BINS;i++){
    const r = R*i/BINS;
    const Rv = radial(r);
    acc += r*r*Rv*Rv;
    cdf[i] = acc;
  }
  for(let i=1;i<=BINS;i++) cdf[i] /= acc;

  const pos = new Float32Array(n*3);
  const col = new Float32Array(n*3);
  const cPos = new THREE.Color(0x59c7ff), cNeg = new THREE.Color(0xff7a8a);
  let got = 0, guard = 0;
  while(got < n && guard < n*60){
    guard++;
    // radius by inverse CDF
    const u = rnd();
    let lo = 0, hi = BINS;
    while(lo < hi){ const mid = (lo+hi)>>1; if(cdf[mid] < u) lo = mid+1; else hi = mid; }
    const r = R*lo/BINS;
    // uniform direction
    const cz = rnd()*2-1, ph = rnd()*Math.PI*2, sr = Math.sqrt(1-cz*cz);
    const x = r*sr*Math.cos(ph), y = r*sr*Math.sin(ph), z = r*cz;
    const a = angular.fn(x,y,z,r);
    const pAcc = (a*a)/(angular.max*angular.max);
    if(rnd() <= pAcc){
      pos[got*3] = x; pos[got*3+1] = z; pos[got*3+2] = y;
      const c = a >= 0 ? cPos : cNeg;
      const f = 0.5 + 0.5*Math.min(1, pAcc + 0.35);
      col[got*3] = c.r*f; col[got*3+1] = c.g*f; col[got*3+2] = c.b*f;
      got++;
    }
  }
  // scale so the drawn cloud fills a unit sphere, keep the physical extent for the readout
  let rmax = 0;
  for(let i=0;i<got;i++){
    const d = Math.hypot(pos[i*3],pos[i*3+1],pos[i*3+2]);
    if(d > rmax) rmax = d;
  }
  const k = rmax > 0 ? 1/rmax : 1;
  for(let i=0;i<got*3;i++) pos[i] *= k;
  return { pos, col, count: got, extent: rmax };
}

/* ---------- scene ---------- */
const state = { orb:'3dz2', points:60000, size:1.2, spin:true, slice:false };
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x05060b,1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, innerWidth/innerHeight, 0.01, 100);
  camera.position.set(2.2, 1.5, 2.4);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 1.4; controls.maxDistance = 9;
  controls.autoRotate = true; controls.autoRotateSpeed = .6;

  // nucleus
  const nucleus = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 24, 18),
    new THREE.MeshBasicMaterial({color:0xffffff})
  );
  scene.add(nucleus);

  const geometry = new THREE.BufferGeometry();
  let positions = new Float32Array(state.points*3);
  let colors = new Float32Array(state.points*3);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors,3));

  const material = new THREE.PointsMaterial({
    size: state.size*0.006, vertexColors:true, transparent:true, opacity:0.75,
    depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true
  });
  const cloud = new THREE.Points(geometry, material);
  scene.add(cloud);

  let lastCloud = null;
  function rebuild(){
    const { pos, col, count, extent } = sampleCloud(state.orb, state.points, 4242);
    lastCloud = { pos, col, count };
    paintFull();
    document.getElementById('stNodes').textContent = ORB[state.orb].nodes;
    document.getElementById('stExtent').textContent = extent.toFixed(1);
  }

  function paintFull(){
    const { pos, col, count } = lastCloud;
    positions = new Float32Array(count*3);
    colors = new Float32Array(count*3);
    positions.set(pos.subarray(0, count*3));
    colors.set(col.subarray(0, count*3));
    geometry.setAttribute('position', new THREE.BufferAttribute(positions,3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors,3));
    geometry.setDrawRange(0, count);
    geometry.computeBoundingSphere();
    document.getElementById('stPoints').textContent = count.toLocaleString(lang==='ar'?'ar-EG':'en-US');
  }

  function applySlice(){
    if(!state.slice){ paintFull(); return; }
    const { pos, col, count } = lastCloud;
    let keep = 0;
    for(let i=0;i<count;i++){ if(pos[i*3+2] <= 0.02) keep++; }
    const p2 = new Float32Array(keep*3), c2 = new Float32Array(keep*3);
    let w = 0;
    for(let i=0;i<count;i++){
      if(pos[i*3+2] <= 0.02){
        p2[w*3]=pos[i*3]; p2[w*3+1]=pos[i*3+1]; p2[w*3+2]=pos[i*3+2];
        c2[w*3]=col[i*3]; c2[w*3+1]=col[i*3+1]; c2[w*3+2]=col[i*3+2];
        w++;
      }
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(p2,3));
    geometry.setAttribute('color', new THREE.BufferAttribute(c2,3));
    geometry.setDrawRange(0, keep);
    geometry.computeBoundingSphere();
    document.getElementById('stPoints').textContent = keep.toLocaleString(lang==='ar'?'ar-EG':'en-US');
  }

  rebuild();

  /* controls */
  const elPoints = document.getElementById('rngPoints');
  const elSize = document.getElementById('rngSize');
  elPoints.addEventListener('input', ()=>{
    state.points = +elPoints.value;
    document.getElementById('outPoints').textContent = state.points.toLocaleString(lang==='ar'?'ar-EG':'en-US');
    rebuild();
  });
  elSize.addEventListener('input', ()=>{
    state.size = +elSize.value;
    document.getElementById('outSize').textContent = state.size.toFixed(1);
    material.size = state.size*0.006;
  });
  document.querySelectorAll('[data-orb]').forEach(b=>{
    b.addEventListener('click', ()=>{
      document.querySelectorAll('[data-orb]').forEach(x=>x.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed','true');
      state.orb = b.dataset.orb;
      state.slice = false;
      document.getElementById('btnSlice').setAttribute('aria-pressed','false');
      rebuild();
    });
  });
  const btnSpin = document.getElementById('btnSpin');
  btnSpin.addEventListener('click', ()=>{
    state.spin = !state.spin; controls.autoRotate = state.spin;
    btnSpin.setAttribute('aria-pressed', String(state.spin));
  });
  const btnSlice = document.getElementById('btnSlice');
  btnSlice.addEventListener('click', ()=>{
    state.slice = !state.slice;
    btnSlice.setAttribute('aria-pressed', String(state.slice));
    applySlice();
  });
  function resetView(){
    camera.position.set(2.2, 1.5, 2.4);
    controls.target.set(0,0,0); controls.update();
  }
  document.getElementById('btnReset').addEventListener('click', resetView);
  canvas.addEventListener('dblclick', resetView);
  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `atom-${state.orb}.png`; a.click();
    toast(t('saved'));
  });

  let frames=0,last=performance.now();
  const fpsEl = document.getElementById('stFps');
  function tick(now){
    requestAnimationFrame(tick);
    controls.update();
    renderer.render(scene, camera);
    frames++;
    if(now-last>600){ fpsEl.textContent = Math.round(frames*1000/(now-last)); frames=0; last=now; }
  }
  requestAnimationFrame(tick);
  addEventListener('resize', ()=>{
    camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  });
  const onTheme = ()=>{
    const light = document.documentElement.getAttribute('data-theme')==='light';
    renderer.setClearColor(light?0xeef1f9:0x05060b,1);
    nucleus.material.color.setHex(light?0x111827:0xffffff);
    material.opacity = light?0.62:0.75;
  };
  new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  onTheme();
}

let toastTimer;
function toast(m){ const el=document.getElementById('toast'); el.textContent=m; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),1800); }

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
try{ sl = localStorage.getItem('atom.lang')||'en'; st = localStorage.getItem('atom.theme')||'dark'; }catch(e){}
applyTheme(st); applyLang(sl);
