
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'TERRAIN', tagline:'Procedural landscapes · Amer Karim',
    panelTitle:'Landscape', panelSub:'Height comes from stacked layers of value noise, not from a model file. Change the seed and you get a new world; drag to orbit and scroll to zoom.',
    pIslands:'Islands', pMountains:'Ridged mountains', pDunes:'Dunes', pCanyon:'Canyon',
    seed:'Seed', octaves:'Octaves', freq:'Frequency', amp:'Height', sea:'Sea level',
    autoRotate:'Auto-rotate', wire:'Wireframe', reseed:'New world', save:'Save image',
    statVerts:'vertices', statPeak:'peak', statLand:'land', statFps:'fps',
    aboutTitle:'Where the height comes from',
    aboutP1:'Value noise puts a random number on a grid and interpolates smoothly between the corners with a cubic curve, so neighbouring cells meet without a crease. One layer of it is too smooth to look like a landscape, so the height is a sum of layers at doubling frequency and halving amplitude, which is fractal Brownian motion.',
    aboutP2:'Ridged mode folds each layer with 1 − |2n − 1| before summing, which turns rounded hills into sharp crests. The sea level cuts the heightfield and everything below it is drawn as water, so the coastline is wherever the surface crosses that plane.',
    aboutP3:'Colour is a function of height and slope: sand near the water line, grass above it, rock on steep faces, snow near the peak. Every seed produces a different world from the same handful of numbers, and nothing is stored between loads.',
    math:'The noise', close:'Close', saved:'Image saved', built:'New world',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'تضاريس', tagline:'مناظر مولّدة · عامر كريم',
    panelTitle:'المنظر', panelSub:'الارتفاع جاي من طبقات ضوضاء متراكبة، مش من ملف جاهز. غيّر البذرة يطلعلك عالم جديد؛ اسحب للدوران وقرّب بعجلة الماوس.',
    pIslands:'جزر', pMountains:'جبال حادة', pDunes:'كثبان', pCanyon:'وادي',
    seed:'البذرة', octaves:'الطبقات', freq:'التردد', amp:'الارتفاع', sea:'منسوب البحر',
    autoRotate:'دوران تلقائي', wire:'شبكي', reseed:'عالم جديد', save:'حفظ صورة',
    statVerts:'رؤوس', statPeak:'القمة', statLand:'اليابسة', statFps:'إطار/ث',
    aboutTitle:'الارتفاع بيجي منين',
    aboutP1:'ضوضاء القيمة بتحط رقم عشوائي على شبكة وبتعمل استيفاء ناعم بين الأركان بمنحنى تكعيبي، فالأعمدة المجاورة تتقابل بدون كسر. طبقة واحدة ناعمة أكتر من إنها تبان تضاريس، فالارتفاع مجموع طبقات بتردد بيتضاعف وسعة بتنصّف، وده اسمه حركة براونية كسورية.',
    aboutP2:'الوضع الحاد بيطبق 1 − |2n − 1| على كل طبقة قبل الجمع، فبيحوّل التلال المدورة لقِمم حادة. منسوب البحر بيقطع سطح الارتفاع وكل اللي تحته بيتسحب ميّة، فالساحل هو المكان اللي السطح بيعدي فيه المستوى ده.',
    aboutP3:'اللون دالة في الارتفاع والانحدار: رمل قريب من الميّة، عشب فوقه، صخر على الوجوه الحادة، ثلج قرب القمة. كل بذرة بتطلع عالم مختلف من نفس الأرقام، ومفيش حاجة بتتخزن بين التحميلات.',
    math:'الضوضاء', close:'إغلاق', saved:'تم حفظ الصورة', built:'عالم جديد',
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
  try{ localStorage.setItem('terrain.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('terrain.theme', next); }catch(e){}
}

/* ---------------- noise ---------------- */
const state = { seed:7, octaves:5, freq:2.4, amp:0.55, sea:0.30, ridged:false, spin:true, wire:false };

function hash2(ix, iy, seed){
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1013904223);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
function smooth(t){ return t*t*(3-2*t); }
function valueNoise(x, y, seed){
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x-ix, fy = y-iy;
  const a = hash2(ix, iy, seed), b = hash2(ix+1, iy, seed);
  const c = hash2(ix, iy+1, seed), d = hash2(ix+1, iy+1, seed);
  const u = smooth(fx), v = smooth(fy);
  return (a*(1-u)+b*u)*(1-v) + (c*(1-u)+d*u)*v;
}
function fbm(x, y, seed, octaves, ridged){
  let sum = 0, amp = 1, norm = 0, f = 1;
  for(let o=0;o<octaves;o++){
    let n = valueNoise(x*f, y*f, seed + o*101);
    if(ridged) n = 1 - Math.abs(2*n - 1);
    sum += n*amp; norm += amp;
    amp *= 0.5; f *= 2;
  }
  return sum/norm;
}

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x05080c,1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0a1520, 0.022);
  const camera = new THREE.PerspectiveCamera(48, innerWidth/innerHeight, 0.05, 200);
  camera.position.set(3.2, 2.3, 3.6);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 1.2; controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI*0.495;
  controls.autoRotate = true; controls.autoRotateSpeed = .35;

  scene.add(new THREE.AmbientLight(0xffffff, .42));
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.0); sun.position.set(4,6,3); scene.add(sun);
  const sky = new THREE.DirectionalLight(0x88c4ff, .55); sky.position.set(-4,3,-4); scene.add(sky);

  const SIZE = 4, SEG = 190;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI/2);
  const mat = new THREE.MeshStandardMaterial({vertexColors:true, metalness:.02, roughness:.92, flatShading:false});
  const terrain = new THREE.Mesh(geo, mat);
  scene.add(terrain);

  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE*1.6, SIZE*1.6, 1, 1),
    new THREE.MeshStandardMaterial({color:0x1b6f9c, transparent:true, opacity:.72, metalness:.3, roughness:.25})
  );
  water.rotation.x = -Math.PI/2;
  scene.add(water);

  const cSand = new THREE.Color(0xd9c89a);
  const cGrass = new THREE.Color(0x3f7a3a);
  const cRock = new THREE.Color(0x6b6459);
  const cSnow = new THREE.Color(0xf2f6ff);

  let peak = 0, landFrac = 0;

  function build(){
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count*3);
    const col = new THREE.Color();
    const half = SIZE/2;
    let maxH = -1, land = 0;

    for(let i=0;i<pos.count;i++){
      const x = pos.getX(i), z = pos.getZ(i);
      const nx = (x + half)/SIZE, nz = (z + half)/SIZE;
      let h = fbm(nx*state.freq, nz*state.freq, state.seed, state.octaves, state.ridged);
      // island falloff so the edge of the tile dips below the water
      const dx = nx*2-1, dz = nz*2-1;
      const d = Math.min(1, Math.sqrt(dx*dx+dz*dz));
      if(!state.ridged) h = h * (1 - Math.pow(d, 2.4)*0.85);
      const height = (h - state.sea) * state.amp * 2.2;
      pos.setY(i, height);
      if(height > maxH) maxH = height;
      if(height > 0) land++;

      // colour by height and slope
      const rel = (h - state.sea);
      if(rel < 0.02) col.copy(cSand);
      else if(rel < 0.10) col.copy(cSand).lerp(cGrass, (rel-0.02)/0.08);
      else if(rel < 0.26) col.copy(cGrass).lerp(cRock, (rel-0.10)/0.16);
      else col.copy(cRock).lerp(cSnow, Math.min(1, (rel-0.26)/0.10));
      const shade = 0.86 + 0.14*Math.min(1, h);
      colors[i*3] = col.r*shade; colors[i*3+1] = col.g*shade; colors[i*3+2] = col.b*shade;
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colors,3));
    geo.computeVertexNormals();
    water.position.y = 0.0;

    peak = maxH; landFrac = land/pos.count;
    document.getElementById('stVerts').textContent = pos.count.toLocaleString('en-US');
    document.getElementById('stPeak').textContent = maxH.toFixed(2);
    document.getElementById('stLand').textContent = Math.round(landFrac*100) + '%';
  }

  /* ui */
  const bind = (id, outId, key, fmt, after)=>{
    const el = document.getElementById(id), out = document.getElementById(outId);
    el.addEventListener('input', ()=>{
      state[key] = +el.value;
      out.textContent = fmt ? fmt(state[key]) : state[key];
      if(after) after();
      build();
    });
    out.textContent = fmt ? fmt(state[key]) : state[key];
  };
  bind('rngSeed','outSeed','seed');
  bind('rngOct','outOct','octaves');
  bind('rngFreq','outFreq','freq', v=>v.toFixed(1));
  bind('rngAmp','outAmp','amp', v=>v.toFixed(2));
  bind('rngSea','outSea','sea', v=>v.toFixed(2));

  const PRESETS = {
    islands:   { octaves:5, freq:2.4, amp:0.55, sea:0.30, ridged:false },
    mountains: { octaves:7, freq:3.0, amp:0.85, sea:0.22, ridged:true },
    dunes:     { octaves:3, freq:1.2, amp:0.30, sea:0.10, ridged:false },
    canyon:    { octaves:6, freq:2.0, amp:0.95, sea:0.34, ridged:true }
  };
  function applyPreset(name){
    const p = PRESETS[name];
    state.octaves = p.octaves; state.freq = p.freq; state.amp = p.amp; state.sea = p.sea; state.ridged = p.ridged;
    document.getElementById('rngOct').value = p.octaves; document.getElementById('outOct').textContent = p.octaves;
    document.getElementById('rngFreq').value = p.freq; document.getElementById('outFreq').textContent = p.freq.toFixed(1);
    document.getElementById('rngAmp').value = p.amp; document.getElementById('outAmp').textContent = p.amp.toFixed(2);
    document.getElementById('rngSea').value = p.sea; document.getElementById('outSea').textContent = p.sea.toFixed(2);
    build();
  }
  document.querySelectorAll('[data-preset]').forEach(b=>{
    b.addEventListener('click', ()=>{
      document.querySelectorAll('[data-preset]').forEach(x=>x.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed','true');
      applyPreset(b.dataset.preset);
    });
  });
  const btnSpin = document.getElementById('btnSpin');
  btnSpin.addEventListener('click', ()=>{
    state.spin = !state.spin; controls.autoRotate = state.spin;
    btnSpin.setAttribute('aria-pressed', String(state.spin));
  });
  const btnWire = document.getElementById('btnWire');
  btnWire.addEventListener('click', ()=>{
    state.wire = !state.wire; mat.wireframe = state.wire;
    btnWire.setAttribute('aria-pressed', String(state.wire));
  });
  document.getElementById('btnNew').addEventListener('click', ()=>{
    state.seed = 1 + Math.floor(Math.random()*998);
    document.getElementById('rngSeed').value = state.seed;
    document.getElementById('outSeed').textContent = state.seed;
    build();
    toast(t('built') + ' · ' + state.seed);
  });
  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `terrain-${state.seed}.png`; a.click();
    toast(t('saved'));
  });
  canvas.addEventListener('dblclick', ()=>{ camera.position.set(3.2,2.3,3.6); controls.target.set(0,0,0); controls.update(); });

  build();

  let frames=0, last=performance.now();
  const fpsEl = document.getElementById('stFps');
  function tick(now){
    requestAnimationFrame(tick);
    controls.update();
    renderer.render(scene, camera);
    frames++;
    if(now-last>500){ fpsEl.textContent = Math.round(frames*1000/(now-last)); frames=0; last=now; }
  }
  requestAnimationFrame(tick);

  addEventListener('resize', ()=>{
    camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  });
  const onTheme = ()=>{
    const light = document.documentElement.getAttribute('data-theme')==='light';
    renderer.setClearColor(light?0xdbe7f2:0x05080c,1);
    scene.fog.color.setHex(light?0xdbe7f2:0x0a1520);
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
try{ sl = localStorage.getItem('terrain.lang')||'en'; st = localStorage.getItem('terrain.theme')||'dark'; }catch(e){}
applyTheme(st); applyLang(sl);
