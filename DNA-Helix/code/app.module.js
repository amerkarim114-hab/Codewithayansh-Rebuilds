
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'HELIX', tagline:'DNA in 3D · Amer Karim',
    panelTitle:'The molecule', panelSub:'B-DNA at its real proportions: 10.5 base pairs per turn, 3.4 Å between pairs, a 10 Å radius. Drag to orbit, and pull the fork slider to unwind it.',
    pB:'B-DNA', pA:'A-DNA', pZ:'Z-DNA', pLong:'Long strand',
    pairs:'Base pairs', twist:'Pairs per turn', rise:'Rise per pair', radius:'Radius', fork:'Fork', gc:'GC content',
    spin:'Rotate', bases:'Base pairs', labels:'Letters', reseed:'New sequence', save:'Save image',
    statLen:'length', statTurns:'turns', statRungs:'rungs', statFps:'fps',
    aboutTitle:'Why a DNA helix is a helix',
    aboutP1:'The two backbones are not drawn as a spiral: each point is placed on a circle of radius r, turned by 2π / n for every base pair up the axis, and lifted by rise. Two strands run antiparallel, offset by half a turn, so a rung joining pair i on one strand to pair i on the other always crosses the axis at the same place. That is what makes the groove pattern: a wide major groove and a narrow minor one.',
    aboutP2:'B-DNA, the form in your cells, has 10.5 pairs per turn, 3.4 Å of rise and a 10 Å radius, which puts one full turn at 35.7 Å. A-DNA is compressed and wider (11 pairs, 2.6 Å, 11.5 Å) and Z-DNA is left-handed, with 12 pairs per turn and a zigzag backbone. The presets set those real numbers.',
    aboutP3:'A rung is a pair of bases joined by hydrogen bonds: adenine only pairs with thymine (two bonds) and guanine only with cytosine (three). The fork slider opens the strands from one end the way a helicase does during replication, and the strand length, turn count and rung count are all computed from the same numbers that place the atoms.',
    math:'The geometry', close:'Close', saved:'Image saved', reseeded:'New sequence', 
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'حلزون', tagline:'الحمض النووي ثلاثي الأبعاد · عامر كريم',
    panelTitle:'الجزيء', panelSub:'شكل B-DNA بنسبه الحقيقية: 10.5 قاعدة كل لفة، 3.4 أنجستروم بين القاعدتين، ونصف قطر 10 أنجستروم. اسحب للدوران، وحرّك سلايدر الشوكة لتفك الحلزون.',
    pB:'B-DNA', pA:'A-DNA', pZ:'Z-DNA', pLong:'خيط طويل',
    pairs:'عدد القواعد', twist:'قواعد كل لفة', rise:'المسافة بين قاعدتين', radius:'نصف القطر', fork:'الشوكة', gc:'نسبة GC',
    spin:'دوران', bases:'أزواج القواعد', labels:'الحروف', reseed:'تسلسل جديد', save:'حفظ صورة',
    statLen:'الطول', statTurns:'اللفات', statRungs:'الدرجات', statFps:'إطار/ث',
    aboutTitle:'ليه الحمض النووي حلزون',
    aboutP1:'الخيطين مش مرسومين حلزون جاهز: كل نقطة بتتحط على دايرة نصف قطرها r، وبتتلف بمقدار 2π / n مع كل قاعدة لفوق المحور، وبتترفع بمقدار rise. الخيطين متضادين في الاتجاه ومتزحزحين نص لفة، فالدرجة اللي بتوصل القاعدة رقم i في خيط بالقاعدة رقم i في الخيط التاني بتعدي على المحور في نفس المكان دايمًا. وده اللي بيعمل الأخدود الواسع والأخدود الضيق.',
    aboutP2:'شكل B-DNA، اللي في خلاياك، عنده 10.5 قاعدة كل لفة، و3.4 أنجستروم ارتفاع، ونصف قطر 10 أنجستروم، يعني اللفة الكاملة 35.7 أنجستروم. شكل A-DNA مضغوط وأعرض (11 قاعدة، 2.6 أنجستروم، 11.5 أنجستروم)، وشكل Z-DNA شمالاوي اللفة، 12 قاعدة كل لفة والعمود الفقري متكسر زي الزجزاج. الأزرار بتظبط الأرقام الحقيقية دي.',
    aboutP3:'الدرجة عبارة عن قاعدتين متوصلتين بروابط هيدروجينية: الأدينين بيتوصل بالثايمين بس (رابطتين) والجوانين بالسيتوزين بس (تلات روابط). سلايدر الشوكة بيفتح الخيطين من طرف واحد زي ما إنزيم الهيليكيز بيعمل في التضاعف، والطول وعدد اللفات وعدد الدرجات كلهم محسوبين من نفس الأرقام اللي بتحط الذرات.',
    math:'الهندسة', close:'إغلاق', saved:'تم حفظ الصورة', reseeded:'تسلسل جديد',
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
  renderSequence();
  try{ localStorage.setItem('helix.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('helix.theme', next); }catch(e){}
}

/* ==GEOM CORE== */
/* The helix maths, free of THREE, so it can be checked in node. Units are angstrom. */
const GEOM = (() => {
  function makeRng(seed){
    let s = seed >>> 0;
    return function(){
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* a random sequence with a chosen GC fraction; A pairs with T, G with C */
  function sequence(n, gc, seed){
    const rng = makeRng(seed);
    const out = [];
    for(let i=0;i<n;i++){
      const r = rng();
      if(r < gc){
        out.push(rng() < 0.5 ? 'G' : 'C');
      } else {
        out.push(rng() < 0.5 ? 'A' : 'T');
      }
    }
    return out;
  }

  /* one strand: point i on a circle of radius r, angle i*2π/turn, height i*rise.
     dir = +1 or -1 gives the two antiparallel strands. */
  function strandPoint(i, p, dir){
    // both strands climb with the pair index; the second is turned half a turn
    // around the axis, which is what makes every rung cross the axis
    const th = i * 2*Math.PI / p.turn + (dir === 1 ? 0 : Math.PI);
    return {
      x: p.radius * Math.cos(th),
      y: i * p.rise,
      z: p.radius * Math.sin(th),
      th
    };
  }

  /* open the strands from the top: pair i is displaced outward by an amount
     that grows as the fork passes it. fork = number of pairs already opened. */
  function opening(i, n, fork){
    if(!fork) return 0;
    const fromTop = (n-1) - i;          // 0 at the top pair
    if(fromTop >= fork) return 0;
    const k = 1 - fromTop/fork;         // 1 at the very top, 0 at the fork
    return k*k;
  }

  /* the two ends of a rung, with the fork opening applied */
  function rung(i, n, p, fork){
    const a = strandPoint(i, p, 1);
    const b = strandPoint(i, p, -1);
    const o = opening(i, n, fork) * p.radius * 0.9;
    return {
      a: {x: a.x + (a.x >= 0 ? o : -o), y: a.y, z: a.z + (a.z >= 0 ? o*0.35 : -o*0.35)},
      b: {x: b.x + (b.x >= 0 ? o : -o), y: b.y, z: b.z + (b.z >= 0 ? o*0.35 : -o*0.35)}
    };
  }

  function rungLength(i, n, p, fork){
    const r = rung(i, n, p, fork);
    const dx = r.a.x-r.b.x, dy = r.a.y-r.b.y, dz = r.a.z-r.b.z;
    return Math.sqrt(dx*dx+dy*dy+dz*dz);
  }

  /* how many hydrogen bonds a pair has */
  function bonds(a, b){
    const x = a + b;
    if(x === 'AT' || x === 'TA') return 2;
    if(x === 'GC' || x === 'CG') return 3;
    return 0;
  }

  function gcFraction(seq){
    let g = 0;
    for(const s of seq) if(s === 'G' || s === 'C') g++;
    return seq.length ? g/seq.length : 0;
  }

  return { makeRng, sequence, strandPoint, rung, rungLength, bonds, gcFraction, opening };
})();
/* ==END GEOM CORE== */

/* ---------------- state ---------------- */
const state = {
  n: 32, turn: 10.5, rise: 3.4, radius: 10, fork: 0, gc: 0.5,
  spin: true, bases: true, labels: false, seed: 424242
};
let seq = GEOM.sequence(state.n, state.gc, state.seed);

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, innerWidth/innerHeight, 1, 2000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .07;
controls.autoRotate = true; controls.autoRotateSpeed = .55;
controls.enablePan = true;

scene.add(new THREE.AmbientLight(0xffffff, .55));
const key = new THREE.DirectionalLight(0xffffff, 1.8); key.position.set(30, 60, 40); scene.add(key);
const fill = new THREE.DirectionalLight(0x66e0ff, .8); fill.position.set(-40, -20, -30); scene.add(fill);
const warm = new THREE.DirectionalLight(0xd9f99d, .5); warm.position.set(0, -50, 20); scene.add(warm);

const root = new THREE.Group();
scene.add(root);

/* palettes for the four bases */
const BASE_COLORS = {
  A: new THREE.Color(0x38bdf8),   // adenine  - blue
  T: new THREE.Color(0xf472b6),   // thymine  - pink
  G: new THREE.Color(0xa3e635),   // guanine  - green
  C: new THREE.Color(0xfbbf24)    // cytosine - amber
};

const BACKBONE_COLORS = [new THREE.Color(0xe2f8ff), new THREE.Color(0xbfeaff)];

/* ---------------- build ---------------- */
let molecule = new THREE.Group();
root.add(molecule);
const disposables = [];
function clearMolecule(){
  molecule.traverse(o => { if(o.geometry) o.geometry.dispose(); });
  root.remove(molecule);
  molecule = new THREE.Group();
  root.add(molecule);
}

const sphereGeo = new THREE.SphereGeometry(1, 14, 10);
const cylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);

function baseMaterial(color){
  return new THREE.MeshStandardMaterial({color, roughness:.42, metalness:.12, emissive:color.clone().multiplyScalar(.18)});
}

/* a cylinder between two points */
function rungMesh(a, b, radius, color, opacity){
  const dir = new THREE.Vector3(b.x-a.x, b.y-a.y, b.z-a.z);
  const len = dir.length() || 0.0001;
  const mesh = new THREE.Mesh(cylinderGeo, new THREE.MeshStandardMaterial({
    color, roughness:.5, metalness:.05, transparent: opacity < 1, opacity
  }));
  mesh.position.set((a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir.clone().normalize());
  mesh.scale.set(radius, len, radius);
  return mesh;
}

function build(){
  clearMolecule();
  const p = { radius: state.radius, rise: state.rise, turn: state.turn };
  const n = state.n;
  const sphereGeoScale = Math.max(0.9, state.radius*0.13);

  /* backbones: a sphere at every pair plus a tube segment between them */
  for(const dir of [1, -1]){
    const mat = baseMaterial(BACKBONE_COLORS[dir === 1 ? 0 : 1]);
    mat.roughness = .35;
    for(let i=0;i<n;i++){
      const a = GEOM.strandPoint(i, p, dir);
      const s = new THREE.Mesh(sphereGeo, mat);
      s.position.set(a.x, a.y, a.z);
      s.scale.setScalar(sphereGeoScale);
      molecule.add(s);
      if(i < n-1){
        const b = GEOM.strandPoint(i+1, p, dir);
        molecule.add(rungMesh(a, b, sphereGeoScale*0.52, BACKBONE_COLORS[dir === 1 ? 0 : 1], 1));
      }
    }
  }

  /* base pairs: two half-rungs meeting at the axis, coloured by base */
  if(state.bases){
    for(let i=0;i<n;i++){
      const {a, b} = GEOM.rung(i, n, p, state.fork);
      const left = seq[i];
      const right = left === 'A' ? 'T' : left === 'T' ? 'A' : left === 'G' ? 'C' : 'G';
      // each base covers half the gap
      const midA = {x:(a.x+b.x)/2, y:a.y, z:(a.z+b.z)/2};
      molecule.add(rungMesh(a, midA, sphereGeoScale*0.34, BASE_COLORS[left], 1));
      molecule.add(rungMesh(b, midA, sphereGeoScale*0.34, BASE_COLORS[right], 1));
      // hydrogen bonds: 2 for A-T, 3 for G-C, drawn as thin dashed sticks
      const hb = GEOM.bonds(left, right);
      const perp = new THREE.Vector3(b.x-a.x, 0, b.z-a.z).normalize().multiplyScalar(0);
      for(let h=0;h<hb;h++){
        const off = (h - (hb-1)/2) * sphereGeoScale*0.55;
        const pa = {x:midA.x, y:midA.y + off, z:midA.z};
        const pb = {x:midA.x, y:midA.y + off, z:midA.z};
        const d = new THREE.Vector3(b.x-a.x, b.y-a.y, b.z-a.z).normalize().multiplyScalar(sphereGeoScale*0.16);
        pa.x -= d.x; pa.y -= d.y; pa.z -= d.z;
        pb.x += d.x; pb.y += d.y; pb.z += d.z;
        molecule.add(rungMesh(pa, pb, sphereGeoScale*0.09, 0xffffff, .55));
      }
    }
  }

  /* letters: a small sprite per base pair on the first strand */
  if(state.labels){
    for(let i=0;i<n;i++){
      const a = GEOM.strandPoint(i, p, 1);
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const cx = cv.getContext('2d');
      cx.fillStyle = '#' + BASE_COLORS[seq[i]].getHexString();
      cx.font = 'bold 46px ui-monospace,monospace';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText(seq[i], 32, 34);
      const tex = new THREE.CanvasTexture(cv);
      const spr = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthWrite:false}));
      spr.position.set(a.x*1.35, a.y, a.z*1.35);
      spr.scale.setScalar(sphereGeoScale*2.2);
      molecule.add(spr);
    }
  }

  /* frame the camera on the molecule */
  const height = (n-1)*state.rise;
  root.position.set(0, -height/2, 0);
  const dist = Math.max(height*1.55, state.radius*3.4);
  if(!controls._placed){ controls._placed = true; camera.position.set(dist*0.72, height*0.35, dist*0.72); }
  controls.target.set(0, 0, 0);

  /* readouts */
  document.getElementById('stLen').textContent = (height).toFixed(1) + ' Å';
  document.getElementById('stTurns').textContent = (n/state.turn).toFixed(2);
  document.getElementById('stRungs').textContent = state.fork ? (n - state.fork) : n;
  renderSequence();
}

function renderSequence(){
  const el = document.getElementById('seq');
  if(!el) return;
  let out = '';
  for(let i=0;i<seq.length;i++){
    const b = seq[i];
    out += (b === 'G' || b === 'C') ? '<i>' + b + '</i>' : '<b>' + b + '</b>';
    if((i+1) % 30 === 0) out += '<br>';
  }
  el.innerHTML = out;
}

/* ---------------- ui ---------------- */
const $ = id => document.getElementById(id);
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1600);
}
function sync(){
  $('rngPairs').value = state.n; $('outPairs').textContent = state.n;
  $('rngTwist').value = state.turn; $('outTwist').textContent = state.turn.toFixed(1);
  $('rngRise').value = state.rise; $('outRise').textContent = state.rise.toFixed(1);
  $('rngRad').value = state.radius; $('outRad').textContent = state.radius.toFixed(1);
  $('rngFork').value = state.fork; $('outFork').textContent = state.fork;
  $('rngGC').value = Math.round(state.gc*100); $('outGC').textContent = Math.round(state.gc*100) + '%';
}

$('rngPairs').addEventListener('input', e => {
  const n = +e.target.value;
  if(n > state.n) seq = seq.concat(GEOM.sequence(n - state.n, state.gc, state.seed + n));
  else seq = seq.slice(0, n);
  state.n = n; state.fork = Math.min(state.fork, n);
  sync(); build();
});
$('rngTwist').addEventListener('input', e => { state.turn = +e.target.value; $('outTwist').textContent = state.turn.toFixed(1); build(); });
$('rngRise').addEventListener('input', e => { state.rise = +e.target.value; $('outRise').textContent = state.rise.toFixed(1); build(); });
$('rngRad').addEventListener('input', e => { state.radius = +e.target.value; $('outRad').textContent = state.radius.toFixed(1); build(); });
$('rngFork').addEventListener('input', e => { state.fork = +e.target.value; $('outFork').textContent = state.fork; build(); });
$('rngGC').addEventListener('input', e => {
  state.gc = (+e.target.value)/100;
  $('outGC').textContent = Math.round(state.gc*100) + '%';
  seq = GEOM.sequence(state.n, state.gc, state.seed);
  build();
});

const PRESETS = {
  b:{n:32, turn:10.5, rise:3.4, radius:10, fork:0},
  a:{n:32, turn:11, rise:2.6, radius:11.5, fork:0},
  z:{n:32, turn:12, rise:3.7, radius:9, fork:0},
  long:{n:96, turn:10.5, rise:3.4, radius:10, fork:8}
};
document.querySelectorAll('.preset').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset').forEach(b => b.setAttribute('aria-pressed','false'));
    btn.setAttribute('aria-pressed','true');
    const p = PRESETS[btn.dataset.preset];
    Object.assign(state, p);
    if(state.n !== seq.length) seq = GEOM.sequence(state.n, state.gc, state.seed);
    controls._placed = false;
    sync(); build();
  });
});

$('btnSpin').addEventListener('click', e => {
  state.spin = !state.spin;
  controls.autoRotate = state.spin;
  e.currentTarget.setAttribute('aria-pressed', String(state.spin));
});
$('btnBases').addEventListener('click', e => {
  state.bases = !state.bases;
  e.currentTarget.setAttribute('aria-pressed', String(state.bases));
  build();
});
$('btnLabels').addEventListener('click', e => {
  state.labels = !state.labels;
  e.currentTarget.setAttribute('aria-pressed', String(state.labels));
  build();
});
$('btnNew').addEventListener('click', () => {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  seq = GEOM.sequence(state.n, state.gc, state.seed);
  build();
  toast(t('reseeded'));
});
$('btnShot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'helix-amer-karim.png';
  a.click();
  toast(t('saved'));
});
$('btnAbout').addEventListener('click', () => $('about').classList.add('on'));
$('btnCloseAbout').addEventListener('click', () => $('about').classList.remove('on'));
$('about').addEventListener('click', e => { if(e.target === $('about')) $('about').classList.remove('on'); });
$('btnLang').addEventListener('click', () => applyLang(lang === 'en' ? 'ar' : 'en'));
$('btnTheme').addEventListener('click', () => {
  applyTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
});

/* ---------------- loop ---------------- */
let last = performance.now(), fps = 60, fpsAcc = 0, fpsN = 0, statT = 0;
function frame(now){
  const dt = (now-last)/1000; last = now;
  fpsAcc += dt; fpsN++;
  if(fpsAcc > 0.4){ fps = fpsN/fpsAcc; fpsAcc = 0; fpsN = 0; }
  controls.update();
  renderer.render(scene, camera);
  if(now - statT > 300){ statT = now; $('stFps').textContent = Math.round(fps); }
  requestAnimationFrame(frame);
}
function resize(){
  camera.aspect = innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio||1, 2));
  renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', resize);
resize();

try{
  const sl = localStorage.getItem('helix.lang'); if(sl) applyLang(sl);
  const th = localStorage.getItem('helix.theme'); if(th) applyTheme(th);
}catch(e){}
sync();
build();
requestAnimationFrame(frame);
