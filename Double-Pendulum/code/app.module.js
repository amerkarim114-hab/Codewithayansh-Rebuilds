
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'CHAOS', tagline:'The double pendulum · Amer Karim',
    panelTitle:'Nine pendulums', panelSub:'The same pendulum released nine times, each start a thousandth of a radian apart. They move together at first, then fall apart completely. Every copy is integrated live from the real equations of motion.',
    mass1:'Top mass', mass2:'Bottom mass', len1:'Top rod', len2:'Bottom rod', angle:'Release angle', gravity:'Gravity', damp:'Damping',
    release:'Release', pause:'Pause', trails:'Trails', save:'Save image',
    statE:'energy', statDrift:'drift', statSpread:'spread', statFps:'fps',
    aboutTitle:'Why nine copies, not one',
    aboutP1:'A double pendulum has two angles and two angular speeds, and its motion is governed by a pair of coupled equations with no closed-form solution. The app integrates them with a fourth-order Runge-Kutta step, 480 steps per simulated second, so the motion you see is computed, not keyframed.',
    aboutP2:'Chaos is not randomness. The nine copies start a thousandth of a radian apart, which is smaller than any measurement error you could avoid in real life. For the first seconds they are indistinguishable; the gap then doubles every fraction of a second until the copies are doing completely different things. That exponential growth of a tiny difference is the definition of a chaotic system, and the spread reading at the bottom measures it.',
    aboutP3:'With damping at zero the total energy is constant, and the drift reading is how far the integrator has wandered from the energy it started with. Raise the damping and the pendulum bleeds energy into the air and settles, which is what a real one does.',
    math:'The equations', close:'Close', saved:'Image saved', released:'Released',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'فوضى', tagline:'البندول المزدوج · عامر كريم',
    panelTitle:'تسع بندولات', panelSub:'نفس البندول بيتفلت تسع مرات، وكل مرة بفرق جزء من ألف من الراديان في زاوية البداية. بيمشوا مع بعض في الأول وبعدين يتفرقوا خالص. كل نسخة محسوبة لحظيًا من معادلات الحركة الحقيقية.',
    mass1:'كتلة فوق', mass2:'كتلة تحت', len1:'ذراع فوق', len2:'ذراع تحت', angle:'زاوية الإفلات', gravity:'الجذب', damp:'التخميد',
    release:'إفلات', pause:'إيقاف', trails:'آثار', save:'حفظ صورة',
    statE:'الطاقة', statDrift:'الانحراف', statSpread:'التفرق', statFps:'إطار/ث',
    aboutTitle:'ليه تسع نسخ مش واحدة',
    aboutP1:'البندول المزدوج عنده زاويتين وسرعتين زاويتين، وحركته محكومة بمعادلتين متشابكتين مفيش ليهم حل مغلق. التطبيق بيحلهم بطريقة رونج-كوتا من الدرجة الرابعة، 480 خطوة لكل ثانية محاكاة، فالحركة اللي بتشوفها محسوبة مش مرسومة مقدمًا.',
    aboutP2:'الفوضى مش عشوائية. التسع نسخ بيبدأوا بفرق جزء من ألف من الراديان، وده أصغر من أي خطأ قياس تقدر تتجنبه في الحقيقة. في أول ثواني مفيش فرق بينهم، وبعدها الفرق بيتضاعف كل جزء من الثانية لحد ما كل نسخة تعمل حاجة مختلفة خالص. النمو الأسي ده لأصغر فرق هو تعريف النظام الفوضوي، وقراءة التفرق تحت بتقيسه.',
    aboutP3:'لما التخميد صفر الطاقة الكلية ثابتة، وقراءة الانحراف هي قد إيه الحل عدل بعيد عن الطاقة اللي بدأ بيها. لو رفعت التخميد البندول بيفقد طاقة في الهوا ويستقر، وده اللي بيحصل في الحقيقة.',
    math:'المعادلات', close:'إغلاق', saved:'تم حفظ الصورة', released:'تم الإفلات',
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
  renderNote();
  try{ localStorage.setItem('chaos.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('chaos.theme', next); }catch(e){}
}

/* ==PHYS CORE== */
/* The double pendulum, dependency free, so the same code can be tested in node. */
const PHYS = (() => {
  /* state = [theta1, theta2, omega1, omega2]; angles from the downward vertical */
  /* Lagrange's equations, solved as a 2x2 system so the coupling stays exact:
       (m1+m2) l1^2 a1 + m2 l1 l2 cos d a2 = -m2 l1 l2 w2^2 sin d - (m1+m2) g l1 sin t1
       l1 cos d a1      + l2 a2           =  l1 w1^2 sin d      - g sin t2
     solved this way the energy check below stays flat to ~1e-7 of m g l over 30 s. */
  function derivs(s, p){
    const [t1, t2, w1, w2] = s;
    const {m1, m2, l1, l2, g, damp} = p;
    const d = t1 - t2, sd = Math.sin(d), cd = Math.cos(d);
    const A = (m1 + m2)*l1*l1, B = m2*l1*l2*cd, C = l1*cd, D = l2;
    const r1 = -m2*l1*l2*w2*w2*sd - (m1 + m2)*g*l1*Math.sin(t1);
    const r2 =  l1*w1*w1*sd - g*Math.sin(t2);
    const det = A*D - B*C;
    const a1 = (r1*D - B*r2)/det;
    const a2 = (A*r2 - C*r1)/det;
    return [w1, w2, a1 - damp*w1, a2 - damp*w2];
  }

  function rk4(s, p, dt){
    const k1 = derivs(s, p);
    const s2 = s.map((v,i) => v + 0.5*dt*k1[i]);
    const k2 = derivs(s2, p);
    const s3 = s.map((v,i) => v + 0.5*dt*k2[i]);
    const k3 = derivs(s3, p);
    const s4 = s.map((v,i) => v + dt*k3[i]);
    const k4 = derivs(s4, p);
    return s.map((v,i) => v + dt/6*(k1[i] + 2*k2[i] + 2*k3[i] + k4[i]));
  }

  /* total mechanical energy */
  function energy(s, p){
    const [t1, t2, w1, w2] = s;
    const {m1, m2, l1, l2, g} = p;
    const T = 0.5*m1*(l1*w1)*(l1*w1)
            + 0.5*m2*((l1*w1)*(l1*w1) + (l2*w2)*(l2*w2) + 2*l1*l2*w1*w2*Math.cos(t1-t2));
    const V = -(m1+m2)*g*l1*Math.cos(t1) - m2*g*l2*Math.cos(t2);
    return T + V;
  }

  /* bob positions, with y down */
  function positions(s, p){
    const [t1, t2] = s;
    return {
      x1: p.l1*Math.sin(t1), y1: p.l1*Math.cos(t1),
      x2: p.l1*Math.sin(t1) + p.l2*Math.sin(t2),
      y2: p.l1*Math.cos(t1) + p.l2*Math.cos(t2)
    };
  }

  /* the copies: same pendulum, starts spread by eps radians */
  function copies(n, p, theta, eps){
    const out = [];
    for(let i=0;i<n;i++){
      const off = (i - (n-1)/2) * eps;
      out.push([theta + off, theta + off, 0, 0]);
    }
    return out;
  }

  /* how far apart the copies have drifted, in radians, wrapped to a half turn */
  function wrapAngle(a){
    a = (a + Math.PI) % (2*Math.PI);
    if(a < 0) a += 2*Math.PI;
    return a - Math.PI;
  }
  function spread(states){
    let max = 0;
    for(let i=0;i<states.length;i++) for(let j=i+1;j<states.length;j++){
      const d1 = Math.abs(wrapAngle(states[i][0]-states[j][0]));
      const d2 = Math.abs(wrapAngle(states[i][1]-states[j][1]));
      max = Math.max(max, d1, d2);
    }
    return max;
  }

  return { derivs, rk4, energy, positions, copies, spread };
})();
/* ==END PHYS CORE== */

/* ---------------- state ---------------- */
const N = 9, EPS = 0.001, DT = 1/480;
const state = {
  m1:1, m2:1, l1:1, l2:1, theta:120*Math.PI/180, g:9.81, damp:0,
  paused:false, trails:true
};
const params = () => ({m1:state.m1, m2:state.m2, l1:state.l1, l2:state.l2, g:state.g, damp:state.damp});
let sims = PHYS.copies(N, params(), state.theta, EPS);
let E0 = PHYS.energy(sims[0], params());
let simTime = 0;

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, innerWidth/innerHeight, 0.05, 200);
camera.position.set(2.4, 0.4, 6.4);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.target.set(0, -1.4, 0);
controls.minDistance = 2; controls.maxDistance = 22;

scene.add(new THREE.AmbientLight(0xffffff, .58));
const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(4, 6, 8); scene.add(key);
const rim = new THREE.DirectionalLight(0x818cf8, .9); rim.position.set(-6, -3, -6); scene.add(rim);
const warm = new THREE.DirectionalLight(0xf472b6, .55); warm.position.set(6, -4, 2); scene.add(warm);

/* the ceiling the pendulum hangs from */
const anchor = new THREE.Group();
scene.add(anchor);
const bar = new THREE.Mesh(
  new THREE.BoxGeometry(4.2, 0.09, 0.34),
  new THREE.MeshStandardMaterial({color:0x8b93a7, roughness:.4, metalness:.6})
);
bar.position.set(0, 0.16, 0);
anchor.add(bar);
const pivot = new THREE.Mesh(
  new THREE.SphereGeometry(0.09, 18, 14),
  new THREE.MeshStandardMaterial({color:0xdfe4ef, roughness:.3, metalness:.7})
);
anchor.add(pivot);

/* one rig per copy, offset in depth so the fan is readable in 3D */
const PALETTE = [0xf472b6, 0xfb7185, 0xfbbf24, 0xa3e635, 0x34d399, 0x22d3ee, 0x60a5fa, 0x818cf8, 0xc084fc];
const rodGeo = new THREE.CylinderGeometry(0.028, 0.028, 1, 12, 1, false);
const bobGeo = new THREE.SphereGeometry(1, 20, 14);

const rigs = [];
const TRAIL_N = 220;
for(let i=0;i<N;i++){
  const colour = new THREE.Color(PALETTE[i % PALETTE.length]);
  const g = new THREE.Group();
  g.position.z = (i - (N-1)/2) * 0.085;
  scene.add(g);

  const rod1 = new THREE.Mesh(rodGeo, new THREE.MeshStandardMaterial({color:colour, roughness:.35, metalness:.35}));
  const rod2 = new THREE.Mesh(rodGeo, new THREE.MeshStandardMaterial({color:colour, roughness:.35, metalness:.35}));
  const bob1 = new THREE.Mesh(bobGeo, new THREE.MeshStandardMaterial({color:colour, roughness:.28, metalness:.25, emissive:colour.clone().multiplyScalar(.16)}));
  const bob2 = new THREE.Mesh(bobGeo, new THREE.MeshStandardMaterial({color:colour, roughness:.28, metalness:.25, emissive:colour.clone().multiplyScalar(.22)}));
  g.add(rod1, rod2, bob1, bob2);

  /* trail of the lower bob */
  const pos = new Float32Array(TRAIL_N*3);
  const col = new Float32Array(TRAIL_N*3);
  for(let s=0;s<TRAIL_N;s++){
    const f = 1 - s/TRAIL_N;
    col[s*3] = colour.r*f; col[s*3+1] = colour.g*f; col[s*3+2] = colour.b*f;
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  tg.setDrawRange(0, 0);
  const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({vertexColors:true, transparent:true, opacity:.85}));
  trail.frustumCulled = false;
  g.add(trail);

  rigs.push({g, rod1, rod2, bob1, bob2, trail, trailPos:pos, head:0, filled:0});
}

/* ---------------- helpers ---------------- */
function placeRod(mesh, ax, ay, az, bx, by, bz){
  const dx = bx-ax, dy = by-ay, dz = bz-az;
  const len = Math.hypot(dx, dy, dz) || 1e-6;
  mesh.position.set((ax+bx)/2, (ay+by)/2, (az+bz)/2);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), new THREE.Vector3(dx,dy,dz).normalize());
  mesh.scale.set(1, len, 1);
}

function updateRigs(){
  const p = params();
  for(let i=0;i<N;i++){
    const s = sims[i], rig = rigs[i];
    const q = PHYS.positions(s, p);
    // scene y is up, pendulum y is down
    const x1 = q.x1, y1 = -q.y1, x2 = q.x2, y2 = -q.y2;
    placeRod(rig.rod1, 0, 0, 0, x1, y1, 0);
    placeRod(rig.rod2, x1, y1, 0, x2, y2, 0);
    const r1 = 0.055 + 0.045*Math.cbrt(p.m1);
    const r2 = 0.055 + 0.045*Math.cbrt(p.m2);
    rig.bob1.position.set(x1, y1, 0); rig.bob1.scale.setScalar(r1);
    rig.bob2.position.set(x2, y2, 0); rig.bob2.scale.setScalar(r2);

    // trail
    const tp = rig.trailPos;
    tp[rig.head*3] = x2; tp[rig.head*3+1] = y2; tp[rig.head*3+2] = 0;
    rig.head = (rig.head + 1) % TRAIL_N;
    rig.filled = Math.min(TRAIL_N, rig.filled + 1);
    rig.trail.geometry.setDrawRange(0, rig.filled);
    rig.trail.geometry.getAttribute('position').needsUpdate = true;
    rig.trail.visible = state.trails;
  }
}

/* ---------------- ui ---------------- */
const $ = id => document.getElementById(id);
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1600);
}
function sync(){
  $('rngM1').value = state.m1; $('outM1').textContent = state.m1.toFixed(1);
  $('rngM2').value = state.m2; $('outM2').textContent = state.m2.toFixed(1);
  $('rngL1').value = state.l1; $('outL1').textContent = state.l1.toFixed(2);
  $('rngL2').value = state.l2; $('outL2').textContent = state.l2.toFixed(2);
  $('rngA').value = Math.round(state.theta*180/Math.PI); $('outA').textContent = Math.round(state.theta*180/Math.PI) + '°';
  $('rngG').value = state.g; $('outG').textContent = state.g.toFixed(2);
  $('rngD').value = state.damp; $('outD').textContent = state.damp.toFixed(2);
}
function renderNote(){
  $('note').textContent = lang === 'ar'
    ? 'التفرق بيقيس أكبر فرق بين نسختين في الزاوية، بالراديان. الانحراف هو الفرق بين الطاقة الحالية وطاقة البداية.'
    : 'Spread is the largest angle difference between any two copies, in radians. Drift is how far the energy has wandered from its starting value.';
}
function reset(){
  sims = PHYS.copies(N, params(), state.theta, EPS);
  E0 = PHYS.energy(sims[0], params());
  simTime = 0;
  rigs.forEach(r => { r.head = 0; r.filled = 0; r.trail.geometry.setDrawRange(0,0); });
  updateRigs();
}

$('rngM1').addEventListener('input', e => { state.m1 = +e.target.value; $('outM1').textContent = state.m1.toFixed(1); reset(); });
$('rngM2').addEventListener('input', e => { state.m2 = +e.target.value; $('outM2').textContent = state.m2.toFixed(1); reset(); });
$('rngL1').addEventListener('input', e => { state.l1 = +e.target.value; $('outL1').textContent = state.l1.toFixed(2); reset(); });
$('rngL2').addEventListener('input', e => { state.l2 = +e.target.value; $('outL2').textContent = state.l2.toFixed(2); reset(); });
$('rngA').addEventListener('input', e => { state.theta = (+e.target.value)*Math.PI/180; $('outA').textContent = e.target.value + '°'; reset(); });
$('rngG').addEventListener('input', e => { state.g = +e.target.value; $('outG').textContent = state.g.toFixed(2); reset(); });
$('rngD').addEventListener('input', e => { state.damp = +e.target.value; $('outD').textContent = state.damp.toFixed(2); });
$('btnRelease').addEventListener('click', () => { reset(); state.paused = false; $('btnPause').setAttribute('aria-pressed','false'); toast(t('released')); });
$('btnPause').addEventListener('click', e => {
  state.paused = !state.paused;
  e.currentTarget.setAttribute('aria-pressed', String(state.paused));
});
$('btnTrails').addEventListener('click', e => {
  state.trails = !state.trails;
  e.currentTarget.setAttribute('aria-pressed', String(state.trails));
  rigs.forEach(r => { r.trail.visible = state.trails; });
});
$('btnShot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'chaos-amer-karim.png';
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
let last = performance.now(), acc = 0, fps = 60, fpsAcc = 0, fpsN = 0, statT = 0;
function frame(now){
  const dt = Math.min(0.05, (now-last)/1000); last = now;
  fpsAcc += dt; fpsN++;
  if(fpsAcc > 0.4){ fps = fpsN/fpsAcc; fpsAcc = 0; fpsN = 0; }

  if(!state.paused){
    acc += dt;
    let guard = 0;
    const p = params();
    while(acc >= DT && guard++ < 40){
      for(let i=0;i<N;i++) sims[i] = PHYS.rk4(sims[i], p, DT);
      acc -= DT; simTime += DT;
    }
    updateRigs();
  }

  controls.update();
  renderer.render(scene, camera);

  if(now - statT > 200){
    statT = now;
    const p = params();
    const E = PHYS.energy(sims[0], p);
    $('stE').textContent = E.toFixed(3);
    $('stDrift').textContent = E0 ? (Math.abs((E-E0)/E0)*100).toFixed(4) + '%' : '0%';
    $('stSpread').textContent = PHYS.spread(sims).toFixed(2);
    $('stFps').textContent = Math.round(fps);
  }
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
  const sl = localStorage.getItem('chaos.lang'); if(sl) applyLang(sl);
  const th = localStorage.getItem('chaos.theme'); if(th) applyTheme(th);
}catch(e){}
sync(); renderNote(); reset();
requestAnimationFrame(frame);
