
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'TESSERACT', tagline:'Four dimensions · Amer Karim',
    panelTitle:'Polytope', panelSub:'Each shape is turning in four dimensions. What you see is its shadow in three, and the shadow changes shape as the fourth direction comes round.',
    rxy:'Rotation XY', rxw:'Rotation XW', ryw:'Rotation YW', rzw:'Rotation ZW', dist:'4D eye distance',
    autoRotate:'Auto-rotate', vertices:'Vertices', reset:'Reset view', save:'Save image',
    statV:'vertices', statE:'edges', statC:'cells', statFps:'fps',
    aboutTitle:'Turning something you cannot see',
    aboutP1:'A rotation in four dimensions happens in a plane, not around an axis. In three dimensions a plane has one line left over, so we call it the axis of rotation; in four dimensions a plane leaves two directions untouched, so there is no single axis to point at. That is why the sliders here are named by pairs: XY, XW, YW, ZW.',
    aboutP2:'The projection is a perspective divide in the fourth coordinate: scale = d / (d − w), applied to x, y and z. A vertex with w near the eye distance is magnified, one on the far side is shrunk, and the whole shape appears to turn inside out as it rotates through the fourth direction.',
    aboutP3:'The three shapes are the regular polytopes with the smallest coordinates: the 8-cell or tesseract (16 vertices, 32 edges, 8 cubic cells), the 5-cell (5 vertices, 10 edges, 5 tetrahedral cells) and the 16-cell (8 vertices, 24 edges, 16 tetrahedral cells). Every edge is drawn between two vertices that differ in exactly one coordinate for the tesseract, or between any two non-antipodal vertices for the 16-cell.',
    math:'The geometry', close:'Close', saved:'Image saved',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'تسراكت', tagline:'البعد الرابع · عامر كريم',
    panelTitle:'المجسم', panelSub:'كل شكل بيلف في أربعة أبعاد. اللي بتشوفه ظله في ثلاثة أبعاد، والظل بيتغير شكله مع دورة البعد الرابع.',
    rxy:'دوران XY', rxw:'دوران XW', ryw:'دوران YW', rzw:'دوران ZW', dist:'مسافة العين في البعد الرابع',
    autoRotate:'دوران تلقائي', vertices:'الرؤوس', reset:'إعادة العرض', save:'حفظ صورة',
    statV:'رؤوس', statE:'أضلاع', statC:'خلايا', statFps:'إطار/ث',
    aboutTitle:'إزاي تلف حاجة مش شايفها',
    aboutP1:'الدوران في أربعة أبعاد بيحصل في مستوى، مش حول محور. في ثلاثة أبعاد المستوى بيسيب خط واحد، فبنسميه محور الدوران؛ في أربعة أبعاد المستوى بيسيب اتجاهين، فمفيش محور واحد تشاور عليه. عشان كده الشرائح هنا مسمّاة بأزواج: XY و XW و YW و ZW.',
    aboutP2:'الإسقاط عبارة عن قسمة منظورية في الإحداثي الرابع: scale = d / (d − w) على x و y و z. الرأس اللي w بتاعته قريبة من مسافة العين بيتكبّر، واللي على الناحية البعيدة بيتصغّر، والشكل كله يبان بيقلب نفسه وهو بيلف في البعد الرابع.',
    aboutP3:'الأشكال الثلاثة هي المجسمات المنتظمة بأصغر إحداثيات: 8-cell أو تسراكت (16 رأس، 32 ضلع، 8 خلايا مكعبة)، و5-cell (5 رؤوس، 10 أضلاع، 5 خلايا رباعية)، و16-cell (8 رؤوس، 24 ضلع، 16 خلية رباعية). كل ضلع بيوصل رأسين مختلفين في إحداثي واحد بس في التسراكت، أو أي رأسين غير متقابلين في 16-cell.',
    math:'الهندسة', close:'إغلاق', saved:'تم حفظ الصورة',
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
  try{ localStorage.setItem('tess.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('tess.theme', next); }catch(e){}
}

/* ---------------- polytopes ---------------- */
function normalise(p){
  let maxR = 0;
  for(const v of p.verts) maxR = Math.max(maxR, Math.hypot(v[0],v[1],v[2],v[3]));
  if(maxR > 0){ const k = 2/maxR; p.verts = p.verts.map(v=>v.map(x=>x*k)); }
  return p;
}

function buildPolytope(kind){
  if(kind==='tesseract'){
    const verts = [];
    for(let i=0;i<16;i++){
      verts.push([
        (i&1)?1:-1, (i&2)?1:-1, (i&4)?1:-1, (i&8)?1:-1
      ]);
    }
    const edges = [];
    for(let i=0;i<16;i++) for(let b=0;b<4;b++){
      const j = i ^ (1<<b);
      if(j>i) edges.push([i,j]);
    }
    return normalise({ verts, edges, cells:8 });
  }
  if(kind==='pentachoron'){
    // regular 5-cell: build a 4-simplex recursively so every pair of vertices is the same distance apart
    let verts = [[]];
    for(let d=1; d<=4; d++){
      const R = Math.hypot(...verts[0]);
      const h = Math.sqrt(Math.max(0, 1 - R*R));
      const shift = -h/(d+1);
      const out = verts.map(v=>{ const nv = v.slice(); nv.push(shift); return nv; });
      const apex = new Array(d).fill(0);
      apex[d-1] = h + shift;
      out.push(apex);
      verts = out;
    }
    verts = verts.map(v=>v.map(x=>x*2));   // edge length 2, like the tesseract
    const edges = [];
    for(let i=0;i<5;i++) for(let j=i+1;j<5;j++) edges.push([i,j]);
    return normalise({ verts, edges, cells:5 });
  }
  // 16-cell
  const verts = [];
  for(let axis=0;axis<4;axis++) for(const s of [1,-1]){
    const v = [0,0,0,0]; v[axis] = s; verts.push(v);
  }
  const edges = [];
  for(let i=0;i<verts.length;i++) for(let j=i+1;j<verts.length;j++){
    let antipodal = true;
    for(let k=0;k<4;k++) if(verts[i][k] !== -verts[j][k]) { antipodal = false; break; }
    if(!antipodal) edges.push([i,j]);
  }
  return normalise({ verts, edges, cells:16 });
}

/* ---------------- scene ---------------- */
const state = { kind:'tesseract', spin:true, dots:true, dist:3.2,
  speed:{xy:0.35, xw:0.55, yw:0.25, zw:0},
  angle:{xy:0, xw:0, yw:0, zw:0} };

const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

if(renderer){
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x05060c,1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, innerWidth/innerHeight, 0.01, 100);
  camera.position.set(0, 0.6, 4.2);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 1.5; controls.maxDistance = 12;

  let poly = buildPolytope(state.kind);
  let positions = null, colors = null;

  const lineGeo = new THREE.BufferGeometry();
  const lineMat = new THREE.LineBasicMaterial({vertexColors:true, transparent:true, opacity:.95});
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  scene.add(lines);

  const dotGeo = new THREE.BufferGeometry();
  const dotMat = new THREE.PointsMaterial({size:0.055, vertexColors:true, transparent:true, opacity:.95, sizeAttenuation:true});
  const dots = new THREE.Points(dotGeo, dotMat);
  scene.add(dots);

  function rebuild(){
    poly = buildPolytope(state.kind);
    positions = new Float32Array(poly.verts.length*3);
    colors = new Float32Array(poly.verts.length*3);
    const lp = new Float32Array(poly.edges.length*2*3);
    const lc = new Float32Array(poly.edges.length*2*3);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(lp,3));
    lineGeo.setAttribute('color', new THREE.BufferAttribute(lc,3));
    dotGeo.setAttribute('position', new THREE.BufferAttribute(positions,3));
    dotGeo.setAttribute('color', new THREE.BufferAttribute(colors,3));
    document.getElementById('stV').textContent = poly.verts.length;
    document.getElementById('stE').textContent = poly.edges.length;
    document.getElementById('stC').textContent = poly.cells;
  }

  const cNear = new THREE.Color(0x22d3ee);
  const cFar = new THREE.Color(0xf0abfc);

  function project(v){
    const [x,y,z,w] = v;
    const d = state.dist;
    const k = d / (d - w);
    return [x*k, y*k, z*k, w];
  }

  function rotate(v){
    let [x,y,z,w] = v;
    const a = state.angle;
    // XY
    let c = Math.cos(a.xy), s = Math.sin(a.xy);
    let nx = c*x - s*y, ny = s*x + c*y; x = nx; y = ny;
    // XW
    c = Math.cos(a.xw); s = Math.sin(a.xw);
    nx = c*x - s*w; let nw = s*x + c*w; x = nx; w = nw;
    // YW
    c = Math.cos(a.yw); s = Math.sin(a.yw);
    ny = c*y - s*w; nw = s*y + c*w; y = ny; w = nw;
    // ZW
    c = Math.cos(a.zw); s = Math.sin(a.zw);
    let nz = c*z - s*w; nw = s*z + c*w; z = nz; w = nw;
    return [x,y,z,w];
  }

  function update(){
    const proj = poly.verts.map(v=>project(rotate(v)));
    // vertices
    for(let i=0;i<proj.length;i++){
      const p = proj[i];
      positions[i*3] = p[0]*0.55; positions[i*3+1] = p[1]*0.55; positions[i*3+2] = p[2]*0.55;
      const wNorm = Math.max(0, Math.min(1, (p[3]+1.6)/3.2));
      const col = cNear.clone().lerp(cFar, wNorm);
      colors[i*3] = col.r; colors[i*3+1] = col.g; colors[i*3+2] = col.b;
    }
    dotGeo.attributes.position.needsUpdate = true;
    dotGeo.attributes.color.needsUpdate = true;
    // edges
    const lp = lineGeo.attributes.position.array;
    const lc = lineGeo.attributes.color.array;
    let k = 0;
    for(const [i,j] of poly.edges){
      const a = proj[i], b = proj[j];
      lp[k*3] = a[0]*0.55; lp[k*3+1] = a[1]*0.55; lp[k*3+2] = a[2]*0.55; k++;
      lp[k*3] = b[0]*0.55; lp[k*3+1] = b[1]*0.55; lp[k*3+2] = b[2]*0.55; k++;
    }
    // colour edges by their own endpoints
    k = 0;
    for(const [i,j] of poly.edges){
      lc[k*3] = colors[i*3]; lc[k*3+1] = colors[i*3+1]; lc[k*3+2] = colors[i*3+2]; k++;
      lc[k*3] = colors[j*3]; lc[k*3+1] = colors[j*3+1]; lc[k*3+2] = colors[j*3+2]; k++;
    }
    lineGeo.attributes.position.needsUpdate = true;
    lineGeo.attributes.color.needsUpdate = true;
  }

  rebuild(); update();

  /* ---------------- ui ---------------- */
  const bindSpeed = (id, outId, key)=>{
    const el = document.getElementById(id), out = document.getElementById(outId);
    el.addEventListener('input', ()=>{
      state.speed[key] = +el.value;
      out.textContent = (+el.value).toFixed(2);
    });
    out.textContent = (+el.value).toFixed(2);
  };
  bindSpeed('rngXY','outXY','xy');
  bindSpeed('rngXW','outXW','xw');
  bindSpeed('rngYW','outYW','yw');
  bindSpeed('rngZW','outZW','zw');

  const elDist = document.getElementById('rngDist');
  elDist.addEventListener('input', ()=>{
    state.dist = +elDist.value;
    document.getElementById('outDist').textContent = state.dist.toFixed(1);
  });

  document.querySelectorAll('[data-poly]').forEach(b=>{
    b.addEventListener('click', ()=>{
      document.querySelectorAll('[data-poly]').forEach(x=>x.setAttribute('aria-pressed','false'));
      b.setAttribute('aria-pressed','true');
      state.kind = b.dataset.poly;
      rebuild(); update();
    });
  });
  const btnSpin = document.getElementById('btnSpin');
  btnSpin.addEventListener('click', ()=>{
    state.spin = !state.spin;
    btnSpin.setAttribute('aria-pressed', String(state.spin));
  });
  const btnDots = document.getElementById('btnDots');
  btnDots.addEventListener('click', ()=>{
    state.dots = !state.dots;
    btnDots.setAttribute('aria-pressed', String(state.dots));
    dots.visible = state.dots;
  });
  document.getElementById('btnReset').addEventListener('click', ()=>{
    state.angle = {xy:0,xw:0,yw:0,zw:0};
    camera.position.set(0,0.6,4.2); controls.target.set(0,0,0); controls.update();
    update();
  });
  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `tesseract-${state.kind}.png`; a.click();
    toast(t('saved'));
  });
  canvas.addEventListener('dblclick', ()=>{ camera.position.set(0,0.6,4.2); controls.target.set(0,0,0); controls.update(); });

  let frames=0, last=performance.now(), prev=performance.now();
  const fpsEl = document.getElementById('stFps');
  function tick(now){
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now-prev)/1000); prev = now;
    if(state.spin){
      for(const k of Object.keys(state.angle)) state.angle[k] += state.speed[k]*dt;
      update();
    }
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
    renderer.setClearColor(light?0xf0f1f9:0x05060c,1);
    dotMat.opacity = light?0.95:0.95;
  };
  new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  onTheme();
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
try{ sl = localStorage.getItem('tess.lang')||'en'; st = localStorage.getItem('tess.theme')||'dark'; }catch(e){}
applyTheme(st); applyLang(sl);
