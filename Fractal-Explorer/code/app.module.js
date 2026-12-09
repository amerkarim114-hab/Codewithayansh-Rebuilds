
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'FRACTAL', tagline:'A 3D fractal explorer · Amer Karim',
    panelTitle:'Structure', panelSub:'Pick a fractal, then drag to orbit and scroll to zoom. Every point is computed in the browser.',
    points:'Points', depth:'Depth', size:'Point size', autoRotate:'Auto-rotate', reset:'Reset view', save:'Save image',
    statPoints:'points', statFps:'fps', statRadius:'radius', statStruct:'structure',
    aboutTitle:'How these shapes are made',
    aboutP1:'Nothing here is a model file. Each structure comes from a rule applied again and again, and the points are the places that rule can reach.',
    aboutSier:'Start with the four corners of a tetrahedron. Pick a random corner, move halfway to it, drop a point, repeat. The three-quarter tetrahedron in the middle is never visited.',
    aboutMenger:'Cut a cube into 27 smaller cubes, throw away the middle of each face and the very centre, then repeat on the 20 that remain. Its volume tends to zero while its surface area grows without limit.',
    aboutIfs:'Four affine maps, chosen at random with fixed weights. The attractor of the set is the tree, and the same four numbers always give the same tree.',
    aboutSphere:'The control shape: uniform points on a sphere, used to see how the morph between two attractors behaves.',
    aboutP2:'Morphing interpolates point by point between two sets of equal size, which is why the point count stays fixed while the shape changes. Drag to orbit, scroll to zoom, double-click to reset.',
    math:'The math', close:'Close', saved:'Image saved', copied:'',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context, so the point cloud cannot be drawn. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration turned on.',
    names:{sierpinski:'Sierpiński',menger:'Menger',ifs:'IFS tree',sphere:'Hollow sphere'}
  },
  ar:{
    brand:'فراكتال', tagline:'مستكشف فراكتال ثلاثي الأبعاد · عامر كريم',
    panelTitle:'الشكل', panelSub:'اختار شكل، وبعدين اسحب عشان تلف حواليه وقرّب بعجلة الماوس. كل نقطة بتتحسب جوه المتصفح.',
    points:'عدد النقط', depth:'العمق', size:'حجم النقطة', autoRotate:'دوران تلقائي', reset:'إعادة العرض', save:'حفظ صورة',
    statPoints:'نقطة', statFps:'إطار/ث', statRadius:'نصف القطر', statStruct:'الشكل',
    aboutTitle:'الشكل ده بيتعمل إزاي',
    aboutP1:'مفيش هنا ملف موديل جاهز. كل شكل عبارة عن قاعدة بتتكرر، والنقط هي الأماكن اللي القاعدة دي بتوصلها.',
    aboutSier:'ابدأ بأربع أركان رأس. اختار ركن عشوائي، اتحرك نص المسافة ناحيته، حط نقطة، وكرر. الربع اللي في النص مش بيتزار أبدًا.',
    aboutMenger:'قطّع مكعب لـ27 مكعب صغير، ارمي وسط كل وش والمركز، وكرر على الـ20 الباقيين. الحجم بيقرب من الصفر والمساحة السطحية بتكبر بلا حدود.',
    aboutIfs:'أربع تحويلات خطية بتتختار عشوائي بأوزان ثابتة. النتيجة دايمًا نفس الشجرة، لأن الأرقام هي هي.',
    aboutSphere:'الشكل المرجعي: نقط موزعة بانتظام على كرة، عشان تشوف الانتقال بين شكلين بيشتغل إزاي.',
    aboutP2:'الانتقال بيتم نقطة بنقطة بين مجموعتين بنفس العدد، عشان كده عدد النقط ثابت والشكل هو اللي بيتغير. اسحب للدوران، قرّب بعجلة الماوس، دبل كليك يرجّع العرض.',
    math:'الرياضيات', close:'إغلاق', saved:'تم حفظ الصورة', copied:'',
    fbTitle:'محتاج WebGL', fbText:'المتصفح مقدرش يبدأ سياق ثلاثي الأبعاد، فالنقط مش هتترسم. جرّب كروم أو فايرفوكس أو سفاري حديث مع تشغيل تسريع الرسومات.',
    names:{sierpinski:'سيربينسكي',menger:'مينجر',ifs:'شجرة IFS',sphere:'كرة مجوفة'}
  }
};
let lang = 'en';
const t = (k)=> DICT[lang][k] ?? DICT.en[k];

function applyLang(next){
  lang = next;
  const ar = lang === 'ar';
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el=>{
    const k = el.getAttribute('data-i18n');
    const v = DICT[lang][k];
    if (typeof v === 'string') el.textContent = v;
  });
  document.getElementById('btnLang').textContent = ar ? 'English' : 'العربية';
  document.getElementById('stStruct').textContent = t('names')[state.structure] || '';
  try{ localStorage.setItem('fractal.lang', lang); }catch(e){}
}

/* ---------------- theme ---------------- */
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('fractal.theme', next); }catch(e){}
}

/* ---------------- generators ---------------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

function sierpinskiTetra(n, seed){
  const rnd = mulberry32(seed);
  const V = [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]];
  let x=0,y=0,z=0;
  const out = new Float32Array(n*3);
  for(let i=0;i<n+30;i++){
    const v = V[(rnd()*4)|0];
    x = (x+v[0])/2; y = (y+v[1])/2; z = (z+v[2])/2;
    if(i>=30){ const o=(i-30)*3; out[o]=x; out[o+1]=y; out[o+2]=z; }
  }
  return out;
}

function mengerPoints(n, depth, seed){
  const rnd = mulberry32(seed);
  const out = new Float32Array(n*3);
  const keep = [];
  const s = 1/ Math.pow(3, depth);
  // collect the surviving sub-cube centres of the level-d grid
  const total = Math.pow(3, depth);
  const half = (total-1)/2;
  for(let i=0;i<total;i++)for(let j=0;j<total;j++)for(let k=0;k<total;k++){
    let ii=i,jj=j,kk=k,ok=true;
    for(let l=0;l<depth;l++){
      const a=ii%3,b=jj%3,c=kk%3;
      const zeros=(a===1?1:0)+(b===1?1:0)+(c===1?1:0);
      if(zeros>=2){ ok=false; break; }
      ii=(ii-a)/3; jj=(jj-b)/3; kk=(kk-c)/3;
    }
    if(ok) keep.push([(i-half)*s*2,(j-half)*s*2,(k-half)*s*2]);
  }
  for(let p=0;p<n;p++){
    const c = keep[(rnd()*keep.length)|0];
    const jitter = s*0.85;
    out[p*3]   = c[0] + (rnd()-0.5)*jitter;
    out[p*3+1] = c[1] + (rnd()-0.5)*jitter;
    out[p*3+2] = c[2] + (rnd()-0.5)*jitter;
  }
  return out;
}

function ifsTree(n, seed){
  const rnd = mulberry32(seed);
  const out = new Float32Array(n*3);
  const maps = [
    {a:0.05,b:0,c:0,d:0.6,e:0,f:0,w:0.12},   // trunk
    {a:0.05,b:0,c:0,d:0.5,e:0,f:0.55,w:0.22}, // trunk upper
    {a:0.42,b:-0.42,c:0.42,d:0.42,e:0,f:0.35,w:0.33},
    {a:0.42,b:0.42,c:-0.42,d:0.42,e:0,f:0.35,w:0.33}
  ];
  let x=0,y=0,z=0;
  for(let i=0;i<n+40;i++){
    let r=rnd(), m=maps[0], acc=0;
    for(const mm of maps){ acc+=mm.w; if(r<=acc){ m=mm; break; } }
    const nx = m.a*x + m.b*y + m.e;
    const ny = m.c*x + m.d*y + m.f;
    const nz = z*0.92 + (rnd()-0.5)*0.02;
    x=nx; y=ny; z=nz;
    if(i>=40){
      const o=(i-40)*3;
      out[o]   = x*2.1;
      out[o+1] = (y-0.55)*2.1;
      out[o+2] = z*2.1;
    }
  }
  return out;
}

function hollowSphere(n, seed){
  const rnd = mulberry32(seed);
  const out = new Float32Array(n*3);
  for(let i=0;i<n;i++){
    const u = rnd()*2-1, th = rnd()*Math.PI*2;
    const r = Math.sqrt(1-u*u);
    out[i*3]   = Math.cos(th)*r;
    out[i*3+1] = u;
    out[i*3+2] = Math.sin(th)*r;
  }
  return out;
}

function build(structure, n, depth, seed){
  let a;
  if(structure==='sierpinski') a = sierpinskiTetra(n, seed);
  else if(structure==='menger') a = mengerPoints(n, depth, seed);
  else if(structure==='ifs') a = ifsTree(n, seed);
  else a = hollowSphere(n, seed);
  // normalise to a unit-ish sphere so the camera framing is stable
  let max=0;
  for(let i=0;i<a.length;i+=3){ const r=Math.hypot(a[i],a[i+1],a[i+2]); if(r>max) max=r; }
  const k = max>0 ? 1.15/max : 1;
  for(let i=0;i<a.length;i+=3){ a[i]*=k; a[i+1]*=k; a[i+2]*=k; }
  return a;
}

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{
  renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
}catch(err){
  document.getElementById('fallback').classList.add('on');
}
const state = { structure:'menger', points:120000, depth:3, size:1.4, spin:true };

if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x06070c, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x06070c, 0.20);
  const camera = new THREE.PerspectiveCamera(52, innerWidth/innerHeight, 0.01, 100);
  camera.position.set(2.35, 1.45, 0.95);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.rotateSpeed = 0.75;
  controls.zoomSpeed = 0.8;
  controls.minDistance = 1.2;
  controls.maxDistance = 9;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;

  const geometry = new THREE.BufferGeometry();
  let positions = new Float32Array(state.points*3);
  let colors = new Float32Array(state.points*3);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  function resizeBuffers(n){
    positions = new Float32Array(n*3);
    colors = new Float32Array(n*3);
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setDrawRange(0, n);
  }

  const material = new THREE.PointsMaterial({
    size: state.size*0.0044, vertexColors:true, transparent:true, opacity:0.58,
    depthWrite:false, blending:THREE.AdditiveBlending, sizeAttenuation:true
  });
  const cloud = new THREE.Points(geometry, material);
  scene.add(cloud);

  let current = build(state.structure, state.points, state.depth, 1337);
  let target = current.slice();
  let morphT = 1;
  const MORPH = 900;
  let morphStart = 0;

  function paintColors(){
    const c = new THREE.Color();
    for(let i=0;i<state.points;i++){
      const r = Math.hypot(positions[i*3], positions[i*3+1], positions[i*3+2]);
      const h = (0.52 + r*0.34) % 1;
      const l = 0.50 + Math.min(0.30, r*0.28);
      c.setHSL(h, 0.85, l);
      colors[i*3]=c.r; colors[i*3+1]=c.g; colors[i*3+2]=c.b;
    }
    geometry.attributes.color.needsUpdate = true;
  }

  function commit(arr){
    for(let i=0;i<state.points*3;i++) positions[i]=arr[i];
    geometry.attributes.position.needsUpdate = true;
    geometry.setDrawRange(0, state.points);
    paintColors();
    geometry.computeBoundingSphere();
    document.getElementById('stRadius').textContent = (geometry.boundingSphere?.radius ?? 0).toFixed(2);
  }
  commit(current);

  function morphTo(nextArr){
    const from = positions.slice(0, state.points*3);
    current = from;
    target = nextArr;
    morphStart = performance.now();
    morphT = 0;
  }

  function regenerate(animate){
    const next = build(state.structure, state.points, state.depth, 1337);
    if(animate) morphTo(next);
    else { commit(next); }
  }

  /* controls wiring */
  const elPoints = document.getElementById('rngPoints');
  const elDepth = document.getElementById('rngDepth');
  const elSize = document.getElementById('rngSize');
  const outPoints = document.getElementById('outPoints');
  const outDepth = document.getElementById('outDepth');
  const outSize = document.getElementById('outSize');

  elPoints.addEventListener('input', ()=>{
    state.points = +elPoints.value;
    outPoints.textContent = state.points.toLocaleString(lang==='ar'?'ar-EG':'en-US');
    document.getElementById('stPoints').textContent = outPoints.textContent;
    resizeBuffers(state.points);
    morphT = 1;
    regenerate(false);
  });
  elDepth.addEventListener('input', ()=>{
    state.depth = +elDepth.value;
    outDepth.textContent = state.depth;
    if(state.structure==='menger') regenerate(true);
  });
  elSize.addEventListener('input', ()=>{
    state.size = +elSize.value;
    outSize.textContent = state.size.toFixed(1);
    material.size = state.size*0.0044;
  });

  document.querySelectorAll('[data-structure]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      document.querySelectorAll('[data-structure]').forEach(b=>b.setAttribute('aria-pressed','false'));
      btn.setAttribute('aria-pressed','true');
      state.structure = btn.dataset.structure;
      document.getElementById('stStruct').textContent = t('names')[state.structure] || '';
      regenerate(true);
    });
  });

  const btnSpin = document.getElementById('btnSpin');
  btnSpin.addEventListener('click', ()=>{
    state.spin = !state.spin;
    controls.autoRotate = state.spin;
    btnSpin.setAttribute('aria-pressed', String(state.spin));
  });

  function resetView(){
    camera.position.set(2.35, 1.45, 0.95);
    controls.target.set(0,0,0);
    controls.update();
  }
  document.getElementById('btnReset').addEventListener('click', resetView);
  canvas.addEventListener('dblclick', resetView);

  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url; a.download = `fractal-${state.structure}.png`; a.click();
    toast(t('saved'));
  });

  /* fps + loop */
  let frames=0, last=performance.now(), fpsEl=document.getElementById('stFps');
  function tick(now){
    requestAnimationFrame(tick);
    if(morphT < 1){
      morphT = Math.min(1, (now - morphStart)/MORPH);
      const e = morphT<0.5 ? 2*morphT*morphT : 1-Math.pow(-2*morphT+2,2)/2;
      for(let i=0;i<state.points*3;i++) positions[i] = current[i] + (target[i]-current[i])*e;
      geometry.attributes.position.needsUpdate = true;
      if(morphT===1) paintColors();
    }
    controls.update();
    renderer.render(scene, camera);
    frames++;
    if(now-last>600){
      fpsEl.textContent = Math.round(frames*1000/(now-last));
      frames=0; last=now;
    }
  }
  requestAnimationFrame(tick);

  addEventListener('resize', ()=>{
    camera.aspect = innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  });

  /* theme affects fog + clear colour only slightly */
  const themeObs = ()=>{
    const light = document.documentElement.getAttribute('data-theme')==='light';
    renderer.setClearColor(light?0xf2f4fb:0x06070c, 1);
    scene.fog.color.setHex(light?0xf2f4fb:0x06070c);
    material.opacity = light?0.75:0.58;
  };
  new MutationObserver(themeObs).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  themeObs();
}

/* ---------------- ui glue ---------------- */
let toastTimer;
function toast(msg){
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>el.classList.remove('show'), 1800);
}

document.getElementById('btnLang').addEventListener('click', ()=>applyLang(lang==='en'?'ar':'en'));
document.getElementById('btnTheme').addEventListener('click', ()=>{
  const cur = document.documentElement.getAttribute('data-theme');
  applyTheme(cur==='light'?'dark':'light');
});
const about = document.getElementById('about');
document.getElementById('btnAbout').addEventListener('click', ()=>about.classList.add('open'));
document.getElementById('btnCloseAbout').addEventListener('click', ()=>about.classList.remove('open'));
about.addEventListener('click', e=>{ if(e.target===about) about.classList.remove('open'); });
addEventListener('keydown', e=>{ if(e.key==='Escape') about.classList.remove('open'); });

/* restore prefs */
let savedLang='en', savedTheme='dark';
try{
  savedLang = localStorage.getItem('fractal.lang') || 'en';
  savedTheme = localStorage.getItem('fractal.theme') || 'dark';
}catch(e){}
applyTheme(savedTheme);
applyLang(savedLang);
document.getElementById('stPoints').textContent = (120000).toLocaleString(savedLang==='ar'?'ar-EG':'en-US');
