
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'MOLECULE', tagline:'Real molecular geometry · Amer Karim',
    panelTitle:'Molecule', panelSub:'Six molecules built from their measured bond lengths and angles, not from a model file. Every angle under the model is computed from the coordinates you are looking at.',
    mWater:'water', mMethane:'methane', mAmmonia:'ammonia', mCo2:'carbon dioxide', mBenzene:'benzene', mSf6:'sulfur hexafluoride',
    atomSize:'Atom size', bondSize:'Bond thickness',
    spin:'Rotate', labels:'Labels', space:'Ball and stick', save:'Save image',
    statAtoms:'atoms', statBonds:'bonds', statMass:'mass', statFps:'fps',
    aboutTitle:'Where the shapes come from',
    aboutP1:'A molecule shape is not chosen, it is measured. Each model here is built from the published bond length and bond angle: water at 0.9584 Å and 104.45°, methane at 1.087 Å with the tetrahedral 109.47°, benzene as a flat hexagon with 1.39 Å carbons and 120° corners.',
    aboutP2:'The angles printed under the controls are not typed in. They are computed from the three coordinates of each pair of bonds, using the dot product of the two bond vectors, so if the geometry is wrong the number shows it.',
    aboutP3:'The colours follow the CPK convention used in chemistry: hydrogen white, carbon grey, oxygen red, nitrogen blue, fluorine pale green, sulfur yellow. Ball-and-stick keeps the atoms small so the bonds and the shape stay visible; turn it off for space-filling, where each atom is drawn at its van der Waals radius.',
    math:'The geometry', close:'Close', saved:'Image saved', angles:'Bond angles',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'جزيء', tagline:'هندسة جزيئية حقيقية · عامر كريم',
    panelTitle:'الجزيء', panelSub:'ستة جزيئات مبنية من أطوال وروابط وزوايا مقاسة، مش من ملف جاهز. كل زاوية تحت الموديل محسوبة من الإحداثيات اللي بتشوفها.',
    mWater:'ميّة', mMethane:'ميثان', mAmmonia:'نشادر', mCo2:'ثاني أكسيد الكربون', mBenzene:'بنزين', mSf6:'سادس فلوريد الكبريت',
    atomSize:'حجم الذرة', bondSize:'تخانة الرابطة',
    spin:'دوران', labels:'الأسماء', space:'كرات وعصيان', save:'حفظ صورة',
    statAtoms:'ذرات', statBonds:'روابط', statMass:'الكتلة', statFps:'إطار/ث',
    aboutTitle:'الأشكال بتيجي منين',
    aboutP1:'شكل الجزيء مش مختار، هو مقاس. كل موديل هنا مبني من طول الرابطة وزاوية الرابطة المنشورة: الميّة 0.9584 أنجستروم و104.45 درجة، الميثان 1.087 أنجستروم بزاوية رباعي الأوجه 109.47، والبنزين سداسي مسطح كربونه 1.39 أنجستروم وزواياه 120 درجة.',
    aboutP2:'الزوايا اللي مكتوبة تحت الأزرار مش مكتوبة بالإيد. هي محسوبة من الإحداثيات التلاتة لكل زوج روابط، بضرب نقطي لمتجهي الرابطة، فلو الهندسة غلط الرقم هو اللي هيبان.',
    aboutP3:'الألوان بتتبع عرف CPK المستخدم في الكيمياء: الهيدروجين أبيض، الكربون رمادي، الأكسجين أحمر، النيتروجين أزرق، الفلور أخضر فاتح، والكبريت أصفر. وضع الكرات والعصيان بيخلي الذرات صغيرة علشان الروابط والشكل يبانوا؛ اقفله يبقى ملء الفراغ، وكل ذرة بتترسم بنصف قطر فان دير فالس.',
    math:'الهندسة', close:'إغلاق', saved:'تم حفظ الصورة', angles:'زوايا الروابط',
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
  renderAngles();
  try{ localStorage.setItem('molecule.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('molecule.theme', next); }catch(e){}
}

/* ==GEOM CORE== */
/* Molecules built from published bond lengths and angles. Units: angstrom. */
const MOL = (() => {
  const v = (x,y,z) => ({x,y,z});
  const sub = (a,b) => v(a.x-b.x, a.y-b.y, a.z-b.z);
  const len = a => Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z);
  function angle(a, b, c){
    // angle at b, between the bonds b->a and b->c
    const u = sub(a,b), w = sub(c,b);
    const d = (u.x*w.x+u.y*w.y+u.z*w.z)/(len(u)*len(w));
    return Math.acos(Math.max(-1, Math.min(1, d))) * 180/Math.PI;
  }

  /* --- water: O at the origin, two O-H bonds of 0.9584 A at 104.45 deg --- */
  function water(){
    const r = 0.9584, half = 104.45/2 * Math.PI/180;
    const atoms = [
      {el:'O', p:v(0,0,0)},
      {el:'H', p:v(r*Math.sin(half), r*Math.cos(half), 0)},
      {el:'H', p:v(-r*Math.sin(half), r*Math.cos(half), 0)}
    ];
    return {name:'H2O', atoms, bonds:[[0,1],[0,2]]};
  }

  /* --- methane: tetrahedral, C-H 1.087 A --- */
  function methane(){
    const r = 1.087;
    const k = 1/Math.sqrt(3);
    const dirs = [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]];
    const atoms = [{el:'C', p:v(0,0,0)}];
    const bonds = [];
    dirs.forEach((d,i) => {
      atoms.push({el:'H', p:v(d[0]*k*r, d[1]*k*r, d[2]*k*r)});
      bonds.push([0, i+1]);
    });
    return {name:'CH4', atoms, bonds};
  }

  /* --- ammonia: N-H 1.012 A, H-N-H 106.7 deg, pyramidal --- */
  function ammonia(){
    const r = 1.012, a = 106.7*Math.PI/180;
    // three hydrogens 120 deg apart on a cone. For a cone half-angle phi, the angle
    // between two of them is cos t = cos^2 phi - 0.5 sin^2 phi, so phi follows from t.
    const cosT = Math.cos(a);
    const rad = Math.sqrt((1 - cosT)/1.5);
    const z = Math.sqrt(Math.max(0, 1 - rad*rad));
    const atoms = [{el:'N', p:v(0,0,0)}];
    const bonds = [];
    for(let i=0;i<3;i++){
      const th = i*2*Math.PI/3;
      atoms.push({el:'H', p:v(rad*Math.cos(th)*r, rad*Math.sin(th)*r, z*r)});
      bonds.push([0, i+1]);
    }
    // put the lone pair pointing down the -z side and centre the molecule
    let cz = 0; atoms.forEach(a2 => cz += a2.p.z); cz /= atoms.length;
    atoms.forEach(a2 => a2.p.z -= cz);
    return {name:'NH3', atoms, bonds};
  }

  /* --- carbon dioxide: linear, C=O 1.16 A --- */
  function co2(){
    const r = 1.16;
    return {name:'CO2', atoms:[{el:'O', p:v(0,0,r)},{el:'C', p:v(0,0,0)},{el:'O', p:v(0,0,-r)}], bonds:[[1,0],[1,2]]};
  }

  /* --- benzene: regular hexagon, C-C 1.39 A, C-H 1.09 A --- */
  function benzene(){
    const rc = 1.39, rh = rc + 1.09;
    const atoms = [], bonds = [];
    for(let i=0;i<6;i++){
      const th = i*Math.PI/3;
      atoms.push({el:'C', p:v(rc*Math.cos(th), 0, rc*Math.sin(th))});
    }
    for(let i=0;i<6;i++) bonds.push([i, (i+1)%6]);
    for(let i=0;i<6;i++){
      const th = i*Math.PI/3;
      atoms.push({el:'H', p:v(rh*Math.cos(th), 0, rh*Math.sin(th))});
      bonds.push([i, 6+i]);
    }
    return {name:'C6H6', atoms, bonds, aromatic:true};
  }

  /* --- sulfur hexafluoride: octahedral, S-F 1.564 A --- */
  function sf6(){
    const r = 1.564;
    const dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    const atoms = [{el:'S', p:v(0,0,0)}];
    const bonds = [];
    dirs.forEach((d,i) => { atoms.push({el:'F', p:v(d[0]*r, d[1]*r, d[2]*r)}); bonds.push([0, i+1]); });
    return {name:'SF6', atoms, bonds};
  }

  /* every distinct bond angle at a central atom, for the readout */
  function bondAngles(mol){
    const out = [];
    const byAtom = new Map();
    mol.bonds.forEach(([i,j]) => {
      if(!byAtom.has(i)) byAtom.set(i, []);
      if(!byAtom.has(j)) byAtom.set(j, []);
      byAtom.get(i).push(j);
      byAtom.get(j).push(i);
    });
    byAtom.forEach((nbrs, centre) => {
      for(let a=0;a<nbrs.length;a++) for(let b=a+1;b<nbrs.length;b++){
        const A = mol.atoms[nbrs[a]].p, B = mol.atoms[centre].p, C = mol.atoms[nbrs[b]].p;
        out.push({centre, a:nbrs[a], b:nbrs[b], angle:angle(A,B,C)});
      }
    });
    return out;
  }

  /* the distinct angle values, rounded, with a count */
  function distinctAngles(mol){
    const groups = new Map();
    bondAngles(mol).forEach(x => {
      const key = x.angle.toFixed(1);
      if(!groups.has(key)) groups.set(key, {angle:+key, count:0, centre:x.centre, a:x.a, b:x.b});
      groups.get(key).count++;
    });
    return [...groups.values()].sort((x,y)=>x.angle-y.angle);
  }

  const ATOMIC_MASS = {H:1.008, C:12.011, N:14.007, O:15.999, F:18.998, S:32.06};
  function mass(mol){ return mol.atoms.reduce((s,a) => s + (ATOMIC_MASS[a.el]||0), 0); }
  function bondLengths(mol){
    return mol.bonds.map(([i,j]) => len(sub(mol.atoms[i].p, mol.atoms[j].p)));
  }

  return {water, methane, ammonia, co2, benzene, sf6, angle, bondAngles, distinctAngles, mass, bondLengths};
})();
/* ==END GEOM CORE== */

/* ---------------- state ---------------- */
const BUILDERS = {water:MOL.water, methane:MOL.methane, ammonia:MOL.ammonia, co2:MOL.co2, benzene:MOL.benzene, sf6:MOL.sf6};
const state = { mol:'water', atom:1, bond:1, spin:true, labels:true, space:false };
let molecule = BUILDERS.water();

/* CPK colours and van der Waals radii (angstrom) */
const ELEMENTS = {
  H:{color:0xffffff, r:1.20, name:'H'},
  C:{color:0x4b5563, r:1.70, name:'C'},
  N:{color:0x3b82f6, r:1.55, name:'N'},
  O:{color:0xef4444, r:1.52, name:'O'},
  F:{color:0xa7f3d0, r:1.47, name:'F'},
  S:{color:0xfacc15, r:1.80, name:'S'}
};

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth/innerHeight, 0.1, 200);
camera.position.set(4.2, 3.1, 5.6);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .07;
controls.autoRotate = true; controls.autoRotateSpeed = .7;
controls.minDistance = 2; controls.maxDistance = 24;

scene.add(new THREE.AmbientLight(0xffffff, .62));
const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(6, 9, 7); scene.add(key);
const fill = new THREE.DirectionalLight(0x7dd3fc, .7); fill.position.set(-7, -4, -5); scene.add(fill);
const warm = new THREE.DirectionalLight(0xfbbf24, .35); warm.position.set(2, -8, 3); scene.add(warm);

const root = new THREE.Group();
scene.add(root);
let group = new THREE.Group();
root.add(group);

const sphereGeo = new THREE.SphereGeometry(1, 24, 18);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, false);

function clear(){
  group.traverse(o => { if(o.geometry && o.geometry !== sphereGeo && o.geometry !== cylGeo) o.geometry.dispose(); });
  root.remove(group);
  group = new THREE.Group();
  root.add(group);
}

function bondMesh(a, b, radius, color){
  const A = new THREE.Vector3(a.x, a.y, a.z), B = new THREE.Vector3(b.x, b.y, b.z);
  const d = new THREE.Vector3().subVectors(B, A);
  const m = new THREE.Mesh(cylGeo, new THREE.MeshStandardMaterial({color, roughness:.45, metalness:.15}));
  m.position.copy(A).add(B).multiplyScalar(.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.clone().normalize());
  m.scale.set(radius, d.length(), radius);
  return m;
}

function labelSprite(text, color){
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#' + new THREE.Color(color).getHexString();
  cx.font = 'bold 58px "Segoe UI",system-ui,sans-serif';
  cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.fillText(text, 48, 52);
  const tex = new THREE.CanvasTexture(cv);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthWrite:false, depthTest:false}));
  spr.scale.setScalar(0.5);
  return spr;
}

function build(){
  clear();
  const atoms = molecule.atoms, bonds = molecule.bonds;
  // centre the molecule
  let cx=0, cy=0, cz=0;
  atoms.forEach(a => { cx += a.p.x; cy += a.p.y; cz += a.p.z; });
  cx /= atoms.length; cy /= atoms.length; cz /= atoms.length;

  // bonds first so atoms sit on top
  bonds.forEach(([i,j]) => {
    const A = atoms[i].p, B = atoms[j].p;
    const isAromatic = molecule.aromatic && Math.abs(i-j) === 1 || (molecule.aromatic && Math.abs(i-j) === 5);
    const col = molecule.aromatic ? 0x94a3b8 : 0x9aa4b2;
    const r = 0.085 * state.bond * (isAromatic ? 1.15 : 1);
    group.add(bondMesh({x:A.x-cx,y:A.y-cy,z:A.z-cz}, {x:B.x-cx,y:B.y-cy,z:B.z-cz}, r, col));
  });

  atoms.forEach(a => {
    const el = ELEMENTS[a.el] || ELEMENTS.C;
    const rad = (state.space ? el.r : el.r*0.22) * state.atom;
    const mesh = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({
      color: el.color, roughness: state.space ? .55 : .34, metalness: .22,
      transparent: state.space, opacity: state.space ? .92 : 1
    }));
    mesh.position.set(a.p.x-cx, a.p.y-cy, a.p.z-cz);
    mesh.scale.setScalar(rad);
    group.add(mesh);
    if(state.labels && !state.space){
      const spr = labelSprite(a.el, a.el === 'C' ? 0xdbeafe : el.color);
      spr.position.set(a.p.x-cx, a.p.y-cy + rad + 0.22, a.p.z-cz);
      group.add(spr);
    }
  });

  // frame
  let maxR = 0;
  atoms.forEach(a => { maxR = Math.max(maxR, Math.hypot(a.p.x-cx, a.p.y-cy, a.p.z-cz)); });
  const want = maxR*4.6 + 2.4;
  const dirv = camera.position.clone().normalize();
  if(!controls._framed){ controls._framed = true; }
  camera.position.copy(dirv.multiplyScalar(want));
  controls.target.set(0,0,0);

  // readouts
  document.getElementById('stAtoms').textContent = atoms.length;
  document.getElementById('stBonds').textContent = bonds.length;
  document.getElementById('stMass').textContent = MOL.mass(molecule).toFixed(2);
  renderAngles();
  renderLegend();
}

function renderAngles(){
  const el = document.getElementById('angles');
  if(!el) return;
  const rows = MOL.distinctAngles(molecule);
  const bonds = MOL.bondLengths(molecule);
  const bmin = Math.min(...bonds), bmax = Math.max(...bonds);
  let html = '<div><b>' + t('angles') + '</b></div>';
  rows.slice(0, 4).forEach(r => {
    const a = molecule.atoms[r.centre].el;
    const b = molecule.atoms[r.a].el;
    const c = molecule.atoms[r.b].el;
    html += '<div><code>' + b + '–' + a + '–' + c + '</code> ' + r.angle.toFixed(1) + '°' + (r.count > 1 ? ' ×' + r.count : '') + '</div>';
  });
  html += '<div style="margin-top:6px"><b>' + (lang === 'ar' ? 'أطوال الروابط' : 'Bond lengths') + '</b> ' +
          (Math.abs(bmax-bmin) < 0.005 ? bmin.toFixed(3) : bmin.toFixed(3) + '–' + bmax.toFixed(3)) + ' Å</div>';
  el.innerHTML = html;
}

function renderLegend(){
  const el = document.getElementById('legend');
  if(!el) return;
  const seen = new Set();
  let html = '';
  molecule.atoms.forEach(a => {
    if(seen.has(a.el)) return;
    seen.add(a.el);
    const el2 = ELEMENTS[a.el];
    html += '<span><i style="background:#' + new THREE.Color(el2.color).getHexString() + '"></i>' + a.el + '</span>';
  });
  el.innerHTML = html;
}

/* ---------------- ui ---------------- */
const $ = id => document.getElementById(id);
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1600);
}

document.querySelectorAll('.mol').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mol').forEach(b => b.setAttribute('aria-pressed','false'));
    btn.setAttribute('aria-pressed','true');
    state.mol = btn.dataset.mol;
    molecule = BUILDERS[state.mol]();
    controls._framed = false;
    build();
  });
});

$('rngAtom').addEventListener('input', e => { state.atom = +e.target.value; $('outAtom').textContent = state.atom.toFixed(2); build(); });
$('rngBond').addEventListener('input', e => { state.bond = +e.target.value; $('outBond').textContent = state.bond.toFixed(2); build(); });
$('btnSpin').addEventListener('click', e => {
  state.spin = !state.spin; controls.autoRotate = state.spin;
  e.currentTarget.setAttribute('aria-pressed', String(state.spin));
});
$('btnLabels').addEventListener('click', e => {
  state.labels = !state.labels;
  e.currentTarget.setAttribute('aria-pressed', String(state.labels));
  build();
});
$('btnSpace').addEventListener('click', e => {
  state.space = !state.space;
  e.currentTarget.setAttribute('aria-pressed', String(state.space));
  e.currentTarget.textContent = state.space ? (lang === 'ar' ? 'ملء الفراغ' : 'Space filling') : t('space');
  build();
});
$('btnShot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'molecule-amer-karim.png';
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
  const sl = localStorage.getItem('molecule.lang'); if(sl) applyLang(sl);
  const th = localStorage.getItem('molecule.theme'); if(th) applyTheme(th);
}catch(e){}
build();
requestAnimationFrame(frame);
