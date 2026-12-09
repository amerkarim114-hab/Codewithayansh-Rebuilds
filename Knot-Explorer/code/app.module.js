
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'KNOT', tagline:'Torus knots · Amer Karim',
    panelTitle:'Winding', panelSub:'A torus knot is a single closed loop on the surface of a doughnut that goes p times around the hole and q times through it. Change either number and the knot rebuilds.',
    p:'p · around the hole', q:'q · through the hole', tube:'Tube radius', radius:'Torus radius',
    autoRotate:'Auto-rotate', wire:'Wireframe', curve:'Show curve', save:'Save image',
    statPQ:'p, q', statLen:'length', statTris:'triangles', statFps:'fps',
    aboutTitle:'What makes it a knot',
    aboutP1:'Draw a loop on a doughnut that wraps p times around the ring and q times through the hole. If p and q share no factor, the loop closes only after p turns and the result is a single knotted circle. If they share a factor, you get several separate loops instead of one knot, and the page says so.',
    aboutP2:'The curve used here is x = (R + r·cos(qt/p))·cos t, y = (R + r·cos(qt/p))·sin t, z = r·sin(qt/p), sampled from t = 0 to 2πp and swept into a tube. The length readout is the summed distance along that polyline, so it grows with both p and q.',
    aboutP3:'Colour follows the tangent direction, so you can follow the loop with your eye: hue changes as the curve turns, and the seam where the colours meet is where the loop closes. The (p,q) and (q,p) knots are the same knot seen from a different angle.',
    math:'The topology', close:'Close', saved:'Image saved', linked:'p and q share a factor: this is a link of separate loops, not one knot',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'عقدة', tagline:'عقد الطارة · عامر كريم',
    panelTitle:'اللف', panelSub:'عقدة الطارة حلقة واحدة مقفولة على سطح الطارة، بتلف p مرة حوالين الفتحة و q مرة من جواها. غيّر أي رقم والعقدة بتتبني من جديد.',
    p:'p · حوالين الفتحة', q:'q · من جوه الفتحة', tube:'نصف قطر الأنبوب', radius:'نصف قطر الطارة',
    autoRotate:'دوران تلقائي', wire:'شبكي', curve:'إظهار المنحنى', save:'حفظ صورة',
    statPQ:'p، q', statLen:'الطول', statTris:'مثلثات', statFps:'إطار/ث',
    aboutTitle:'إيه اللي بيخليها عقدة',
    aboutP1:'ارسم حلقة على طارة بتلف p مرة حوالين الحلقة و q مرة من جوه الفتحة. لو p و q مفيش بينهم قاسم مشترك، الحلقة بتقفل بعد p لفة والنتيجة دایرة معقودة واحدة. لو بينهم قاسم مشترك، بتطلع كذا حلقة منفصلة مش عقدة واحدة، والصفحة بتقولك كده.',
    aboutP2:'المنحنى هنا x = (R + r·cos(qt/p))·cos t و y = (R + r·cos(qt/p))·sin t و z = r·sin(qt/p)، بيتأخذ من t = 0 لـ 2πp وبيتحول لأنبوب. قراءة الطول هي مجموع المسافات على الخط ده، فبتزيد مع p و q.',
    aboutP3:'اللون بيتبع اتجاه المماس، فتقدر تتابع الحلقة بعينك: الصبغة بتتغير مع دوران المنحنى، والمكان اللي الألوان بتلتقي فيه هو مكان قفل الحلقة. العقدة (p,q) هي نفس العقدة (q,p) من زاوية تانية.',
    math:'التوبولوجي', close:'إغلاق', saved:'تم حفظ الصورة', linked:'p و q بينهم قاسم مشترك: دي حلقات منفصلة مش عقدة واحدة',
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
  try{ localStorage.setItem('knot.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('knot.theme', next); }catch(e){}
}

const gcd = (a,b)=> b ? gcd(b, a%b) : a;

/* ---------------- curve ---------------- */
const state = { p:2, q:3, tube:0.16, R:1, spin:true, wire:false, showCurve:false };

function torusPoint(u, p, q, R, r){
  const c = R + r*Math.cos(q*u/p);
  return new THREE.Vector3(c*Math.cos(u), c*Math.sin(u), r*Math.sin(q*u/p));
}

function buildCurve(){
  const { p, q, R } = state;
  const r = 0.45;
  const steps = Math.max(240, Math.min(2400, p*q*90));
  const pts = [];
  const T = Math.PI*2*p;
  for(let i=0;i<=steps;i++){
    pts.push(torusPoint(T*i/steps, p, q, R, r));
  }
  return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
}

/* ---------------- scene ---------------- */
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
  camera.position.set(2.6, 2.0, 3.4);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 1.2; controls.maxDistance = 14;
  controls.autoRotate = true; controls.autoRotateSpeed = .5;

  scene.add(new THREE.AmbientLight(0xffffff, .55));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3,4,5); scene.add(key);
  const fill = new THREE.DirectionalLight(0x88bbff, .8); fill.position.set(-4,-2,-3); scene.add(fill);

  const mat = new THREE.MeshStandardMaterial({color:0xffffff, metalness:.25, roughness:.35, vertexColors:true, wireframe:false});
  const lineMat = new THREE.LineBasicMaterial({color:0x22d3ee, transparent:true, opacity:.9});

  let mesh = null, line = null;

  function disposeObj(o){ if(!o) return; scene.remove(o); o.geometry.dispose(); }

  function rebuild(){
    const curve = buildCurve();
    const tubular = Math.max(200, Math.min(1600, state.p*state.q*120));
    const radial = 20;
    const geo = new THREE.TubeGeometry(curve, tubular, state.tube, radial, false);

    // colour by tangent direction
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count*3);
    const c = new THREE.Color();
    const P = new THREE.Vector3(), Q = new THREE.Vector3(), T = new THREE.Vector3();
    for(let i=0;i<pos.count;i++){
      const tParam = (i/(pos.count-1));
      const tt = curve.getPointAt(Math.min(0.999999, tParam));
      const tan = curve.getTangentAt(Math.min(0.999999, tParam));
      c.setHSL((0.55 + 0.5*Math.atan2(tan.y, tan.x)/(Math.PI*2) + 1) % 1, 0.72, 0.58);
      colors[i*3] = c.r; colors[i*3+1] = c.g; colors[i*3+2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors,3));

    disposeObj(mesh); disposeObj(line);
    mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    const lp = new THREE.BufferGeometry().setFromPoints(curve.getPoints(600));
    line = new THREE.Line(lp, lineMat);
    line.visible = state.showCurve;
    scene.add(line);

    // stats
    let len = 0;
    const pts = curve.getPoints(900);
    for(let i=1;i<pts.length;i++) len += pts[i].distanceTo(pts[i-1]);
    document.getElementById('stLen').textContent = len.toFixed(1);
    document.getElementById('stTris').textContent = (geo.index ? geo.index.count/3 : pos.count/3).toLocaleString('en-US');
    document.getElementById('stPQ').textContent = state.p + ',' + state.q;
    if(gcd(state.p, state.q) > 1) toast(t('linked'));
  }

  /* ui */
  const elP = document.getElementById('rngP'), elQ = document.getElementById('rngQ');
  const elTube = document.getElementById('rngTube'), elR = document.getElementById('rngR');
  function syncUI(){
    document.getElementById('outP').textContent = state.p;
    document.getElementById('outQ').textContent = state.q;
    document.getElementById('outTube').textContent = state.tube.toFixed(2);
    document.getElementById('outR').textContent = state.R.toFixed(2);
    elP.value = state.p; elQ.value = state.q; elTube.value = state.tube; elR.value = state.R;
    document.querySelectorAll('[data-p]').forEach(b=>{
      b.setAttribute('aria-pressed', String(+b.dataset.p===state.p && +b.dataset.q===state.q));
    });
  }
  elP.addEventListener('input', ()=>{ state.p = +elP.value; syncUI(); rebuild(); });
  elQ.addEventListener('input', ()=>{ state.q = +elQ.value; syncUI(); rebuild(); });
  elTube.addEventListener('input', ()=>{ state.tube = +elTube.value; syncUI(); rebuild(); });
  elR.addEventListener('input', ()=>{ state.R = +elR.value; syncUI(); rebuild(); });
  document.querySelectorAll('[data-p]').forEach(b=>{
    b.addEventListener('click', ()=>{
      state.p = +b.dataset.p; state.q = +b.dataset.q; syncUI(); rebuild();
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
  const btnCurve = document.getElementById('btnCurve');
  btnCurve.addEventListener('click', ()=>{
    state.showCurve = !state.showCurve;
    if(line) line.visible = state.showCurve;
    btnCurve.setAttribute('aria-pressed', String(state.showCurve));
  });
  document.getElementById('btnShot').addEventListener('click', ()=>{
    renderer.render(scene, camera);
    const a = document.createElement('a');
    a.href = renderer.domElement.toDataURL('image/png');
    a.download = `knot-${state.p}-${state.q}.png`; a.click();
    toast(t('saved'));
  });
  canvas.addEventListener('dblclick', ()=>{ camera.position.set(2.6,2.0,3.4); controls.target.set(0,0,0); controls.update(); });

  rebuild(); syncUI();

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
    renderer.setClearColor(light?0xf1f1f9:0x05060c,1);
  };
  new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  onTheme();
}

let toastTimer;
function toast(m){ const el=document.getElementById('toast'); el.textContent=m; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2200); }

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
try{ sl = localStorage.getItem('knot.lang')||'en'; st = localStorage.getItem('knot.theme')||'dark'; }catch(e){}
applyTheme(st); applyLang(sl);
