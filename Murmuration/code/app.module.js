
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'MURMURATION', tagline:'Flocking in 3D · Amer Karim',
    panelTitle:'The flock', panelSub:'Every bird follows the same three local rules and nothing else. No leader, no path, no animation baked in advance. Click anywhere in the sky to drop a hawk.',
    pMurm:'Murmuration', pSwarm:'Loose swarm', pStorm:'Storm', pStream:'Stream',
    count:'Birds', sep:'Separation', ali:'Alignment', coh:'Cohesion', vision:'Vision', speed:'Speed',
    pause:'Pause', bounds:'Cage', trails:'Trails', hawk:'Hawk', save:'Save image',
    statOrder:'order', statSpeed:'mean speed', statBirds:'birds', statFps:'fps',
    aboutTitle:'Three rules and a hawk',
    aboutP1:'Each bird looks only at the neighbours inside its vision radius, and steers by three forces: separation pushes away from birds that are too close, alignment turns it toward the average heading of the group, and cohesion pulls it toward the average position. Nothing else is planned. The shapes you see are what those three local rules produce when hundreds of birds run them at once.',
    aboutP2:'Neighbours are found with a spatial hash grid: space is cut into cubes the size of the vision radius, so a bird only has to check the 27 cells around it instead of every other bird. That is what keeps a thousand birds at sixty frames a second.',
    aboutP3:'The order reading is the polarisation of the flock: the length of the average of all the birds unit heading vectors. One means every bird is flying the same way, near zero means the headings cancel out. Watch it jump when a hawk arrives, and climb back as the flock reforms.',
    math:'The rules', close:'Close', saved:'Image saved', dropped:'Hawk dropped', paused:'Paused', running:'Running',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'سِرب', tagline:'طيران جماعي ثلاثي الأبعاد · عامر كريم',
    panelTitle:'السرب', panelSub:'كل طير بيتبع نفس التلات قواعد المحلية ومفيش حاجة تانية. مفيش قائد، مفيش مسار، ومفيش حركة محفوظة مقدمًا. دوس في أي مكان في السما تحط صقر.',
    pMurm:'سرب متلاصق', pSwarm:'سرب مفتوح', pStorm:'عاصفة', pStream:'تيار',
    count:'عدد الطيور', sep:'التنافر', ali:'التوازي', coh:'التجاذب', vision:'مدى الرؤية', speed:'السرعة',
    pause:'إيقاف', bounds:'القفص', trails:'آثار', hawk:'الصقر', save:'حفظ صورة',
    statOrder:'الانتظام', statSpeed:'متوسط السرعة', statBirds:'طير', statFps:'إطار/ث',
    aboutTitle:'تلات قواعد وصقر',
    aboutP1:'كل طير بيبص بس على الجيران اللي جوه مدى رؤيته، وبيوجّه نفسه بتلات قوى: التنافر بيبعده عن الطيور القريبة أوي، والتوازي بيلفّه ناحية متوسط اتجاه المجموعة، والتجاذب بيشدّه ناحية متوسط مكانها. مفيش أي حاجة متخططة غير كده. الأشكال اللي بتشوفها دي نتيجة التلات قواعد المحلية لما مئات الطيور بتنفذها في نفس اللحظة.',
    aboutP2:'الجيران بيتلاقوا بشبكة تجزئة مكانية: الفضاء بيتقسم لمكعبات بحجم مدى الرؤية، فالطير بيبص على 27 خلية حواليه بدل ما يبص على كل الطيور التانية. ده اللي بيخلي ألف طير يمشوا على ستين إطار في الثانية.',
    aboutP3:'قراءة الانتظام هي استقطاب السرب: طول متوسط متجهات اتجاه كل الطيور بعد ما نخليها بطول واحد. الواحد معناه إن كل الطيور طايرة في نفس الاتجاه، والقريب من الصفر معناه إن الاتجاهات بيلغي بعضها. شوفها بتنط لما الصقر ييجي، وبترجع تطلع تاني والسرب بيتلم.',
    math:'القواعد', close:'إغلاق', saved:'تم حفظ الصورة', dropped:'تم إنزال الصقر', paused:'متوقف', running:'شغّال',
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
  document.getElementById('btnPause').textContent = paused ? t('pause') : t('pause');
  try{ localStorage.setItem('murmuration.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('murmuration.theme', next); }catch(e){}
}

/* ==SIM CORE== */
/* Plain-array boids, no dependencies, so the same code can be tested in node. */
const SIM = (() => {
  function makeRng(seed){
    let s = seed >>> 0;
    return function(){
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  function create(n, R, seed){
    const rng = makeRng(seed);
    const pos = new Float32Array(n*3), vel = new Float32Array(n*3);
    for(let i=0;i<n;i++){
      // random point inside the sphere
      let x,y,z,d2;
      do{ x = rng()*2-1; y = rng()*2-1; z = rng()*2-1; d2 = x*x+y*y+z*z; }while(d2 > 1 || d2 < 0.01);
      const r = Math.cbrt(d2) * R * 0.45;
      const k = r/Math.sqrt(d2);
      pos[i*3] = x*k; pos[i*3+1] = y*k*0.72; pos[i*3+2] = z*k;
      // random unit heading
      let vx,vy,vz,v2;
      do{ vx = rng()*2-1; vy = rng()*2-1; vz = rng()*2-1; v2 = vx*vx+vy*vy+vz*vz; }while(v2 > 1 || v2 < 0.05);
      const s = 1/Math.sqrt(v2);
      vel[i*3] = vx*s; vel[i*3+1] = vy*s; vel[i*3+2] = vz*s;
    }
    return { n, R, pos, vel };
  }

  /* a cheap deterministic stream for the per-bird jitter */
  let rndState = 2463534242;
  function rnd(){
    rndState ^= rndState << 13; rndState >>>= 0;
    rndState ^= rndState >>> 17;
    rndState ^= rndState << 5; rndState >>>= 0;
    return rndState / 4294967296;
  }

  /* spatial hash grid: key -> array of indices */
  const grid = new Map();
  function buildGrid(pos, n, cell){
    grid.clear();
    for(let i=0;i<n;i++){
      const cx = Math.floor(pos[i*3]/cell), cy = Math.floor(pos[i*3+1]/cell), cz = Math.floor(pos[i*3+2]/cell);
      const key = cx + ',' + cy + ',' + cz;
      let bucket = grid.get(key);
      if(!bucket){ bucket = []; grid.set(key, bucket); }
      bucket.push(i);
    }
  }

  /* one integration step. p: {sep, ali, coh, vision, speedMin, speedMax, maxForce} */
  function step(st, p, dt, hawk){
    const { n, R, pos, vel } = st;
    const vision = p.vision, v2 = vision*vision;
    const sepR = vision*0.55, sepR2 = sepR*sepR;
    buildGrid(pos, n, Math.max(vision, 0.6));
    const cell = Math.max(vision, 0.6);

    for(let i=0;i<n;i++){
      const px = pos[i*3], py = pos[i*3+1], pz = pos[i*3+2];
      const vx = vel[i*3], vy = vel[i*3+1], vz = vel[i*3+2];

      let sx=0, sy=0, sz=0;            // separation accumulator
      let ax=0, ay=0, az=0;            // alignment
      let cx=0, cy=0, cz=0;            // cohesion
      let count = 0;

      const gx = Math.floor(px/cell), gy = Math.floor(py/cell), gz = Math.floor(pz/cell);
      for(let ox=-1;ox<=1;ox++) for(let oy=-1;oy<=1;oy++) for(let oz=-1;oz<=1;oz++){
        const bucket = grid.get((gx+ox)+','+(gy+oy)+','+(gz+oz));
        if(!bucket) continue;
        for(let b=0;b<bucket.length;b++){
          const j = bucket[b];
          if(j === i) continue;
          const dx = px-pos[j*3], dy = py-pos[j*3+1], dz = pz-pos[j*3+2];
          const d2 = dx*dx+dy*dy+dz*dz;
          if(d2 > v2 || d2 < 1e-9) continue;
          const d = Math.sqrt(d2);
          if(d2 < sepR2){
            const w = 1/d2;
            sx += dx*w; sy += dy*w; sz += dz*w;
          }
          ax += vel[j*3]; ay += vel[j*3+1]; az += vel[j*3+2];
          cx += pos[j*3]; cy += pos[j*3+1]; cz += pos[j*3+2];
          count++;
        }
      }

      let fx=0, fy=0, fz=0;
      if(count > 0){
        // separation: away from the close neighbours
        fx += sx*p.sep; fy += sy*p.sep; fz += sz*p.sep;
        // alignment: toward the average heading, scaled to the cruising speed
        const al = Math.hypot(ax, ay, az) || 1;
        fx += (ax/al*p.speed - vx) * p.ali;
        fy += (ay/al*p.speed - vy) * p.ali;
        fz += (az/al*p.speed - vz) * p.ali;
        // cohesion: toward the average position
        fx += (cx/count - px) * p.coh;
        fy += (cy/count - py) * p.coh;
        fz += (cz/count - pz) * p.coh;
      }

      // the container: a soft spring back toward the middle of the sky,
      // plus a hard reflect after integration so nothing can escape
      const r = Math.hypot(px, py, pz);
      const kc = p.center + 4.0*Math.max(0, r/R - 0.72);
      fx -= px*kc; fy -= py*kc; fz -= pz*kc;

      // flee the hawk
      if(hawk && hawk.on){
        const dx = px-hawk.x, dy = py-hawk.y, dz = pz-hawk.z;
        const d2 = dx*dx+dy*dy+dz*dz, rr = hawk.radius*hawk.radius;
        if(d2 < rr && d2 > 1e-6){
          const d = Math.sqrt(d2);
          const w = (1 - d/hawk.radius);
          fx += dx/d * w * 26; fy += dy/d * w * 26; fz += dz/d * w * 26;
        }
      }

      // every bird senses a little imperfectly, which keeps the flock alive
      if(p.noise){
        fx += (rnd()*2-1)*p.noise; fy += (rnd()*2-1)*p.noise; fz += (rnd()*2-1)*p.noise;
      }

      // clamp the steering force so a bird cannot snap around
      const fm = Math.hypot(fx, fy, fz);
      if(fm > p.maxForce){ const k = p.maxForce/fm; fx *= k; fy *= k; fz *= k; }

      let nvx = vx + fx*dt, nvy = vy + fy*dt, nvz = vz + fz*dt;

      // keep the speed inside the cruise band
      const sp = Math.hypot(nvx, nvy, nvz) || 1e-6;
      let target = sp;
      if(sp < p.speedMin) target = p.speedMin;
      else if(sp > p.speedMax) target = p.speedMax;
      if(target !== sp){ const k = target/sp; nvx *= k; nvy *= k; nvz *= k; }

      let nx2 = px + nvx*dt, ny2 = py + nvy*dt, nz2 = pz + nvz*dt;

      // hard wall: reflect the heading and pull the bird back to the surface
      const rr = Math.hypot(nx2, ny2, nz2);
      if(rr > R){
        const ux = nx2/rr, uy = ny2/rr, uz = nz2/rr;
        const dot = nvx*ux + nvy*uy + nvz*uz;
        if(dot > 0){ nvx -= 2*dot*ux; nvy -= 2*dot*uy; nvz -= 2*dot*uz; }
        nx2 = ux*R*0.995; ny2 = uy*R*0.995; nz2 = uz*R*0.995;
      }

      vel[i*3] = nvx; vel[i*3+1] = nvy; vel[i*3+2] = nvz;
      pos[i*3]   = nx2;
      pos[i*3+1] = ny2;
      pos[i*3+2] = nz2;
    }
  }

  /* polarisation: |mean of the unit headings|, 0 loose to 1 tight */
  function order(st){
    const { n, vel } = st;
    let x=0, y=0, z=0;
    for(let i=0;i<n;i++){
      const s = Math.hypot(vel[i*3], vel[i*3+1], vel[i*3+2]) || 1e-6;
      x += vel[i*3]/s; y += vel[i*3+1]/s; z += vel[i*3+2]/s;
    }
    return Math.hypot(x, y, z)/n;
  }

  function meanSpeed(st){
    const { n, vel } = st;
    let s = 0;
    for(let i=0;i<n;i++) s += Math.hypot(vel[i*3], vel[i*3+1], vel[i*3+2]);
    return s/n;
  }

  return { create, step, order, meanSpeed, makeRng };
})();
/* ==END SIM CORE== */

/* ---------------- state ---------------- */
const R = 14;
const state = {
  n: 900, sep: 1.4, ali: 1.0, coh: 1.4, vision: 3.2, speed: 9,
  paused: false, bounds: false, trails: false, hawkOn: true
};
let sim = SIM.create(state.n, R, 20261128);
const hawk = { on: false, x: 0, y: 0, z: 0, radius: 6.5, vx: 0, vy: 0, vz: 0 };

const params = () => ({
  sep: state.sep, ali: state.ali, coh: state.coh,
  vision: state.vision,
  speed: state.speed,
  speedMin: state.speed*0.62, speedMax: state.speed*1.35,
  maxForce: state.speed*3.2, center: 2.0, noise: 1.1
});

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, innerWidth/innerHeight, 0.1, 400);
camera.position.set(6, 5.5, 30);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .07;
controls.minDistance = 8; controls.maxDistance = 70;
controls.autoRotate = true; controls.autoRotateSpeed = .25;
controls.enablePan = false;

scene.add(new THREE.AmbientLight(0xffffff, .75));
const key = new THREE.DirectionalLight(0xffe9c0, 1.6); key.position.set(6, 9, 8); scene.add(key);
const rim = new THREE.DirectionalLight(0xa78bfa, .9); rim.position.set(-8, -4, -6); scene.add(rim);

/* the cage */
const cage = new THREE.Mesh(
  new THREE.SphereGeometry(R, 32, 20),
  new THREE.MeshBasicMaterial({color:0xa78bfa, wireframe:true, transparent:true, opacity:.13})
);
cage.visible = false; scene.add(cage);

/* the hawk marker */
const hawkMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.55, 20, 14),
  new THREE.MeshStandardMaterial({color:0xf87171, emissive:0x7f1d1d, roughness:.4, metalness:.1})
);
hawkMesh.visible = false; scene.add(hawkMesh);
const hawkHalo = new THREE.Mesh(
  new THREE.SphereGeometry(hawk.radius, 20, 14),
  new THREE.MeshBasicMaterial({color:0xf87171, wireframe:true, transparent:true, opacity:.10})
);
hawkHalo.visible = false; scene.add(hawkHalo);

/* ---------------- birds ---------------- */
/* one bird: two wings meeting at the body, so the silhouette reads as a bird */
function birdGeometry(){
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([
    0, 0, 0.34,   -0.92, 0.16, -0.30,   0, 0, -0.20,
    0, 0, 0.34,    0, 0, -0.20,          0.92, 0.16, -0.30
  ]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

const birdMat = new THREE.MeshStandardMaterial({
  vertexColors:true, side:THREE.DoubleSide, roughness:.75, metalness:.05, flatShading:true
});
let birds = null;
const MAXN = 1800;
const dummy = new THREE.Object3D();
const tmpQ = new THREE.Quaternion();
const fwd = new THREE.Vector3(0, 0, 1);
const dir = new THREE.Vector3();
const palette = [
  new THREE.Color(0xfff2d4), new THREE.Color(0xffd9a0), new THREE.Color(0xffc46b),
  new THREE.Color(0xe9e2ff), new THREE.Color(0xfff7e6)
];

function buildBirds(n){
  if(birds){ scene.remove(birds); birds.geometry.dispose(); birds.material.dispose(); }
  const geo = birdGeometry();
  const mat = birdMat.clone();
  const mesh = new THREE.InstancedMesh(geo, mat, MAXN);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const colors = new Float32Array(MAXN*3);
  const rng = SIM.makeRng(7717);
  for(let i=0;i<MAXN;i++){
    const c = palette[Math.floor(rng()*palette.length)];
    colors[i*3] = c.r; colors[i*3+1] = c.g; colors[i*3+2] = c.b;
  }
  mesh.geometry.setAttribute('color', new THREE.InstancedBufferAttribute(colors, 3));
  mesh.count = n;
  mesh.frustumCulled = false;
  birds = mesh;
  scene.add(birds);
}
buildBirds(state.n);

/* trails: a fixed ribbon of past positions for a sample of the flock */
const BIRD_SCALE = 0.42;
const TRAIL_N = 90, TRAIL_LEN = 34;
let trails = null, trailPositions = null, trailHead = 0, trailCount = 0;
function buildTrails(){
  if(trails){ scene.remove(trails); trails.geometry.dispose(); trails.material.dispose(); }
  const total = TRAIL_N * TRAIL_LEN;
  const pos = new Float32Array(total*3);
  const col = new Float32Array(total*3);
  const c = new THREE.Color();
  for(let b=0;b<TRAIL_N;b++){
    for(let s=0;s<TRAIL_LEN;s++){
      const k = b*TRAIL_LEN + s;
      const f = 1 - s/TRAIL_LEN;
      c.copy(palette[b % palette.length]).multiplyScalar(0.25 + 0.75*f);
      col[k*3] = c.r; col[k*3+1] = c.g; col[k*3+2] = c.b;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.LineBasicMaterial({vertexColors:true, transparent:true, opacity:.55});
  trails = new THREE.LineSegments(geo, mat);
  trails.frustumCulled = false;
  trails.visible = false;
  scene.add(trails);
  trailPositions = pos; trailHead = 0; trailCount = 0;
}
buildTrails();

/* faint stars so the sky has depth */
(function stars(){
  const N = 900, p = new Float32Array(N*3);
  const rng = SIM.makeRng(31337);
  for(let i=0;i<N;i++){
    const u = rng()*2-1, th = rng()*Math.PI*2, s = Math.sqrt(1-u*u), r = 90 + rng()*120;
    p[i*3] = Math.cos(th)*s*r; p[i*3+1] = u*r; p[i*3+2] = Math.sin(th)*s*r;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({color:0xdfe6ff, size:.55, transparent:true, opacity:.55, sizeAttenuation:true});
  scene.add(new THREE.Points(g, m));
})();

/* ---------------- interaction ---------------- */
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane();
const hit = new THREE.Vector3();
let downAt = null;

canvas.addEventListener('pointerdown', e => { downAt = {x:e.clientX, y:e.clientY, t:performance.now()}; });
canvas.addEventListener('pointerup', e => {
  if(!downAt) return;
  const moved = Math.hypot(e.clientX-downAt.x, e.clientY-downAt.y);
  const quick = performance.now() - downAt.t < 500;
  downAt = null;
  if(moved > 8 || !quick || !state.hawkOn) return;
  // drop the hawk on the plane through the flock centre facing the camera
  const ndc = new THREE.Vector2((e.clientX/innerWidth)*2-1, -(e.clientY/innerHeight)*2+1);
  raycaster.setFromCamera(ndc, camera);
  plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), new THREE.Vector3(0,0,0));
  if(!raycaster.ray.intersectPlane(plane, hit)) return;
  hawk.on = true;
  hawk.x = THREE.MathUtils.clamp(hit.x, -R, R);
  hawk.y = THREE.MathUtils.clamp(hit.y, -R, R);
  hawk.z = THREE.MathUtils.clamp(hit.z, -R, R);
  hawkMesh.visible = true; hawkHalo.visible = true;
  hawkMesh.position.set(hawk.x, hawk.y, hawk.z);
  hawkHalo.position.copy(hawkMesh.position);
  toast(t('dropped'));
});

/* ---------------- ui ---------------- */
const $ = id => document.getElementById(id);
let paused = false;

function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1600);
}

function syncSliders(){
  $('rngCount').value = state.n; $('outCount').textContent = state.n;
  $('rngSep').value = state.sep; $('outSep').textContent = state.sep.toFixed(2);
  $('rngAli').value = state.ali; $('outAli').textContent = state.ali.toFixed(2);
  $('rngCoh').value = state.coh; $('outCoh').textContent = state.coh.toFixed(2);
  $('rngVis').value = state.vision; $('outVis').textContent = state.vision.toFixed(1);
  $('rngSpd').value = state.speed; $('outSpd').textContent = state.speed.toFixed(1);
}

$('rngCount').addEventListener('input', e => {
  state.n = +e.target.value;
  $('outCount').textContent = state.n;
  if(state.n > sim.n){
    // grow: keep the existing flock, add fresh birds around it
    const grown = SIM.create(state.n, R, 991 + state.n);
    grown.pos.set(sim.pos.subarray(0, sim.n*3));
    grown.vel.set(sim.vel.subarray(0, sim.n*3));
    sim = grown;
  }
  sim.n = state.n;
  birds.count = state.n;
});
$('rngSep').addEventListener('input', e => { state.sep = +e.target.value; $('outSep').textContent = state.sep.toFixed(2); });
$('rngAli').addEventListener('input', e => { state.ali = +e.target.value; $('outAli').textContent = state.ali.toFixed(2); });
$('rngCoh').addEventListener('input', e => { state.coh = +e.target.value; $('outCoh').textContent = state.coh.toFixed(2); });
$('rngVis').addEventListener('input', e => { state.vision = +e.target.value; $('outVis').textContent = state.vision.toFixed(1); });
$('rngSpd').addEventListener('input', e => { state.speed = +e.target.value; $('outSpd').textContent = state.speed.toFixed(1); });

const PRESETS = {
  murmuration:{sep:1.4, ali:1.0, coh:1.4, vision:3.2, speed:9},
  swarm:{sep:0.9, ali:0.5, coh:0.5, vision:4.2, speed:6},
  storm:{sep:2.6, ali:1.1, coh:0.5, vision:2.4, speed:16},
  stream:{sep:1.2, ali:2.8, coh:0.35, vision:3.6, speed:11}
};
document.querySelectorAll('.preset').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset').forEach(b => b.setAttribute('aria-pressed', 'false'));
    btn.setAttribute('aria-pressed', 'true');
    Object.assign(state, PRESETS[btn.dataset.preset]);
    syncSliders();
  });
});

$('btnPause').addEventListener('click', e => {
  paused = !paused;
  e.currentTarget.setAttribute('aria-pressed', String(paused));
  toast(paused ? t('paused') : t('running'));
});
$('btnBounds').addEventListener('click', e => {
  state.bounds = !state.bounds;
  cage.visible = state.bounds;
  e.currentTarget.setAttribute('aria-pressed', String(state.bounds));
});
$('btnTrails').addEventListener('click', e => {
  state.trails = !state.trails;
  trails.visible = state.trails;
  if(state.trails) trailCount = 0;
  e.currentTarget.setAttribute('aria-pressed', String(state.trails));
});
$('btnHawk').addEventListener('click', e => {
  state.hawkOn = !state.hawkOn;
  e.currentTarget.setAttribute('aria-pressed', String(state.hawkOn));
  if(!state.hawkOn){ hawk.on = false; hawkMesh.visible = false; hawkHalo.visible = false; }
});
$('btnShot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'murmuration-amer-karim.png';
  a.click();
  toast(t('saved'));
});
$('btnAbout').addEventListener('click', () => $('about').classList.add('on'));
$('btnCloseAbout').addEventListener('click', () => $('about').classList.remove('on'));
$('about').addEventListener('click', e => { if(e.target === $('about')) $('about').classList.remove('on'); });
$('btnLang').addEventListener('click', () => applyLang(lang === 'en' ? 'ar' : 'en'));
$('btnTheme').addEventListener('click', () => {
  const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  applyTheme(next);
});

/* ---------------- loop ---------------- */
let last = performance.now(), acc = 0, fps = 60, fpsAcc = 0, fpsN = 0, statT = 0;
const STEP = 1/60;
let clockT = 0;

function placeBirds(){
  const pos = sim.pos, vel = sim.vel, n = sim.n;
  for(let i=0;i<n;i++){
    const px = pos[i*3], py = pos[i*3+1], pz = pos[i*3+2];
    const vx = vel[i*3], vy = vel[i*3+1], vz = vel[i*3+2];
    dummy.position.set(px, py, pz);
    dir.set(vx, vy, vz).normalize();
    tmpQ.setFromUnitVectors(fwd, dir);
    dummy.quaternion.copy(tmpQ);
    // wing beat: the span opens and closes a little, out of phase per bird
    const flap = 0.62 + 0.38*Math.abs(Math.sin(clockT*7 + i*1.7));
    dummy.scale.set(flap*BIRD_SCALE, BIRD_SCALE, BIRD_SCALE);
    dummy.updateMatrix();
    birds.setMatrixAt(i, dummy.matrix);
  }
  birds.instanceMatrix.needsUpdate = true;
  birds.count = n;
}

function updateTrails(){
  if(!state.trails) return;
  const pos = sim.pos;
  const segs = TRAIL_N * (TRAIL_LEN-1);
  const head = trailHead % TRAIL_LEN;
  const sample = Math.min(TRAIL_N, sim.n);
  for(let b=0;b<TRAIL_N;b++){
    const i = b % Math.max(1, sample);
    const k = (b*TRAIL_LEN + head)*3;
    trailPositions[k] = pos[i*3]; trailPositions[k+1] = pos[i*3+1]; trailPositions[k+2] = pos[i*3+2];
  }
  trailHead++;
  // rebuild the segment pairs from the ring buffer
  const geo = trails.geometry;
  const arr = geo.getAttribute('position').array;
  let w = 0;
  for(let b=0;b<TRAIL_N;b++){
    for(let s=0;s<TRAIL_LEN-1;s++){
      const a1 = ((b*TRAIL_LEN) + ((trailHead + s) % TRAIL_LEN))*3;
      const a2 = ((b*TRAIL_LEN) + ((trailHead + s + 1) % TRAIL_LEN))*3;
      arr[w++] = trailPositions[a1]; arr[w++] = trailPositions[a1+1]; arr[w++] = trailPositions[a1+2];
      arr[w++] = trailPositions[a2]; arr[w++] = trailPositions[a2+1]; arr[w++] = trailPositions[a2+2];
    }
  }
  geo.getAttribute('position').needsUpdate = true;
  geo.setDrawRange(0, segs*2);
}

function frame(now){
  const dt = Math.min(0.05, (now-last)/1000);
  last = now; clockT += dt;
  fpsAcc += dt; fpsN++;
  if(fpsAcc > 0.4){ fps = fpsN/fpsAcc; fpsAcc = 0; fpsN = 0; }

  if(!paused){
    acc += dt;
    let guard = 0;
    while(acc >= STEP && guard++ < 4){ SIM.step(sim, params(), STEP, hawk); acc -= STEP; }
    if(hawk.on){
      // the hawk drifts slowly through the flock
      hawk.x += Math.sin(clockT*0.7)*dt*1.6;
      hawk.y += Math.cos(clockT*0.5)*dt*1.1;
      hawk.z += Math.cos(clockT*0.9)*dt*1.4;
      hawkMesh.position.set(hawk.x, hawk.y, hawk.z);
      hawkHalo.position.copy(hawkMesh.position);
    }
    placeBirds();
    updateTrails();
  }

  controls.update();
  renderer.render(scene, camera);

  if(now - statT > 250){
    statT = now;
    const o = SIM.order(sim);
    $('stOrder').textContent = o.toFixed(2);
    $('barOrder').style.width = (o*100).toFixed(0) + '%';
    $('stSpeed').textContent = SIM.meanSpeed(sim).toFixed(1);
    $('stN').textContent = sim.n;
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
  const sl = localStorage.getItem('murmuration.lang'); if(sl) applyLang(sl);
  const th = localStorage.getItem('murmuration.theme'); if(th) applyTheme(th);
}catch(e){}
syncSliders();
requestAnimationFrame(frame);
