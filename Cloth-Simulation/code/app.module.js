
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'DRAPE', tagline:'Cloth in 3D · Amer Karim',
    panelTitle:'The cloth', panelSub:'A grid of particles held together by distance constraints, stepped with verlet integration. Pin it, blow on it, drape it over the ball, or pull hard enough and it tears.',
    pFlag:'Flag', pCurtain:'Curtain', pDrape:'Over the ball', pFree:'Free fall',
    wind:'Wind', gravity:'Gravity', stiff:'Stiffness', tear:'Tear at',
    pause:'Pause', gust:'Gust', tearing:'Tearing', wire:'Wireframe', ball:'Ball', save:'Save image',
    statP:'particles', statC:'constraints', statS:'stretch', statFps:'fps',
    aboutTitle:'How cloth is simulated',
    aboutP1:'Each particle stores its current position and its previous one. Verlet integration moves it by the difference between the two plus the acceleration, which means velocity is never stored: it is the gap between this frame and the last. That makes constraints easy to enforce afterwards, because moving a particle automatically changes its velocity.',
    aboutP2:'Constraints are rest lengths between particles: structural ones to the neighbours, shear ones across the diagonals, and bend ones two cells apart so the sheet resists folding. Each pass walks every constraint and pushes both ends apart or together until they are the right distance apart again. More passes means a stiffer cloth.',
    aboutP3:'Wind is a force along one axis with a slow gust on top of it, gravity pulls down, and the ball is a sphere collider that pushes any particle that ends up inside it back to the surface. Tearing compares each constraint to its rest length and deletes it when it is stretched past the threshold, which is why the stretch reading drops when a sheet gives way.',
    math:'The physics', close:'Close', saved:'Image saved', gusted:'Gust', reset:'Cloth reset',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'قماش', tagline:'محاكاة قماش ثلاثية الأبعاد · عامر كريم',
    panelTitle:'القماش', panelSub:'شبكة نقط متمسكة بقيود مسافات، بتتحرك بطريقة فيرليه. علّقها، هبّ عليها هوا، ارميها على الكورة، أو اسحب جامد لحد ما تتقطع.',
    pFlag:'علم', pCurtain:'ستارة', pDrape:'على الكورة', pFree:'سقوط حر',
    wind:'الهوا', gravity:'الجذب', stiff:'الصلابة', tear:'يقطع عند',
    pause:'إيقاف', gust:'هبّة', tearing:'تمزيق', wire:'شبكي', ball:'الكورة', save:'حفظ صورة',
    statP:'نقط', statC:'قيود', statS:'الشد', statFps:'إطار/ث',
    aboutTitle:'القماش بيتحاكى إزاي',
    aboutP1:'كل نقطة بتخزن مكانها الحالي واللي قبله. طريقة فيرليه بتحركها بالفرق بين الاتنين زائد التسارع، يعني السرعة مش مخزنة أصلًا: هي الفرق بين الإطار ده واللي فاته. وده اللي بيخلي تطبيق القيود سهل بعدها، لأن تحريك النقطة بيغيّر سرعتها لوحده.',
    aboutP2:'القيود هي أطوال ثابتة بين النقط: قيود أساسية للجيران، وقيود قطرية للقص، وقيود على مسافة خليتين علشان القماش يقاوم الانثناء. كل لفة بتمشي على كل قيد وتزق الطرفين بعيد أو قريب لحد ما المسافة ترجع صح. لفات أكتر يعني قماش أصلب.',
    aboutP3:'الهوا قوة في اتجاه واحد وفوقها هبّات بطيئة، والجذب بيشد لتحت، والكورة مجسم كروي بيزق أي نقطة تدخل جواه لسطحه. التمزيق بيقارن كل قيد بطوله الأصلي وبيشيله لو اتمدد أكتر من الحد، علشان كده قراءة الشد بتنزل لما القماش يتقطع.',
    math:'الفيزياء', close:'إغلاق', saved:'تم حفظ الصورة', gusted:'هبّة', reset:'تم تصفير القماش',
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
  try{ localStorage.setItem('drape.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('drape.theme', next); }catch(e){}
}

/* ==CLOTH CORE== */
/* Verlet cloth, dependency free, so the same code can be tested in node. */
const CLOTH = (() => {
  function make(W, H, spacing, opts){
    const n = W*H;
    const pos = new Float32Array(n*3);
    const prev = new Float32Array(n*3);
    const pinned = new Uint8Array(n);
    for(let y=0;y<H;y++) for(let x=0;x<W;x++){
      const i = (y*W + x)*3;
      pos[i]   = prev[i]   = (x - (W-1)/2) * spacing;
      pos[i+1] = prev[i+1] = (H-1-y) * spacing * 0.5 + (opts && opts.top || 0);
      pos[i+2] = prev[i+2] = 0;
    }
    const cons = [];
    const add = (a,b,type) => {
      const i = a*3, j = b*3;
      const dx = pos[i]-pos[j], dy = pos[i+1]-pos[j+1], dz = pos[i+2]-pos[j+2];
      cons.push({a, b, rest: Math.hypot(dx,dy,dz), type, alive: true});
    };
    for(let y=0;y<H;y++) for(let x=0;x<W;x++){
      const i = y*W + x;
      if(x < W-1) add(i, i+1, 0);              // structural
      if(y < H-1) add(i, i+W, 0);
      if(x < W-1 && y < H-1){ add(i, i+W+1, 1); add(i+1, i+W, 1); }  // shear
      if(x < W-2) add(i, i+2, 2);              // bend
      if(y < H-2) add(i, i+2*W, 2);
    }
    return {W, H, n, pos, prev, pinned, cons, spacing};
  }

  function pin(cloth, which){
    cloth.pinned.fill(0);
    const {W, H} = cloth;
    if(which === 'flag'){                      // left edge
      for(let y=0;y<H;y++) cloth.pinned[y*W] = 1;
    } else if(which === 'curtain'){            // top row
      for(let x=0;x<W;x++) cloth.pinned[x] = 1;
    } else if(which === 'drape'){              // two top corners
      cloth.pinned[0] = 1; cloth.pinned[W-1] = 1;
    }
    return cloth;
  }

  /* one verlet step: gravity, wind, damping, then constraint passes */
  function step(cloth, p, dt, time, ball){
    const {n, pos, prev, pinned} = cloth;
    const damp = 0.995;
    const g = p.gravity * dt*dt;
    const gust = 1 + 0.55*Math.sin(time*0.9) + 0.25*Math.sin(time*2.3 + 1.1);
    const w = p.wind * dt*dt * gust;
    for(let i=0;i<n;i++){
      if(pinned[i]) continue;
      const k = i*3;
      const x = pos[k], y = pos[k+1], z = pos[k+2];
      let vx = (x - prev[k])*damp, vy = (y - prev[k+1])*damp, vz = (z - prev[k+2])*damp;
      // a particle may never jump more than half a cell in one step, which keeps
      // the solver in control even when the wind is strong or the frame is long
      const vmax = 0.5*cloth.spacing;
      const vm = Math.hypot(vx, vy, vz);
      if(vm > vmax){ const s2 = vmax/vm; vx *= s2; vy *= s2; vz *= s2; }
      prev[k] = x; prev[k+1] = y; prev[k+2] = z;
      // wind pushes along z, with a little swirl per particle
      pos[k]   = x + vx + w*Math.sin(y*1.7 + time);
      pos[k+1] = y + vy - g;
      pos[k+2] = z + vz + w;
    }
    for(let it=0; it<p.iterations; it++){
      for(let c=0;c<cloth.cons.length;c++){
        const con = cloth.cons[c];
        if(!con.alive) continue;
        const i = con.a*3, j = con.b*3;
        let dx = pos[j]-pos[i], dy = pos[j+1]-pos[i+1], dz = pos[j+2]-pos[i+2];
        const d = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1e-9;
        if(p.tearing && d > con.rest*p.tear){
          con.alive = false;
          continue;
        }
        let diff = (d - con.rest)/d;
        if(diff > 0.5) diff = 0.5; else if(diff < -0.5) diff = -0.5;
        const pi = pinned[con.a], pj = pinned[con.b];
        if(pi && pj) continue;
        let si = 0.5, sj = 0.5;
        if(pi){ si = 0; sj = 1; } else if(pj){ si = 1; sj = 0; }
        dx *= diff; dy *= diff; dz *= diff;
        pos[i]   += dx*si; pos[i+1] += dy*si; pos[i+2] += dz*si;
        pos[j]   -= dx*sj; pos[j+1] -= dy*sj; pos[j+2] -= dz*sj;
      }
      if(ball && ball.on){
        for(let i=0;i<n;i++){
          if(pinned[i]) continue;
          const k = i*3;
          const dx = pos[k]-ball.x, dy = pos[k+1]-ball.y, dz = pos[k+2]-ball.z;
          const d = Math.sqrt(dx*dx+dy*dy+dz*dz);
          if(d < ball.r && d > 1e-6){
            const s = ball.r/d;
            pos[k] = ball.x + dx*s; pos[k+1] = ball.y + dy*s; pos[k+2] = ball.z + dz*s;
          }
        }
      }
    }
    return cloth;
  }

  /* worst stretch across the live constraints, as a ratio */
  function stretch(cloth){
    const {pos, cons} = cloth;
    let worst = 1;
    for(let c=0;c<cons.length;c++){
      const con = cons[c];
      if(!con.alive) continue;
      const i = con.a*3, j = con.b*3;
      const dx = pos[j]-pos[i], dy = pos[j+1]-pos[i+1], dz = pos[j+2]-pos[i+2];
      const d = Math.sqrt(dx*dx+dy*dy+dz*dz);
      const r = d/con.rest;
      if(r > worst) worst = r;
    }
    return worst;
  }

  function aliveCount(cloth){
    let c = 0;
    for(let i=0;i<cloth.cons.length;i++) if(cloth.cons[i].alive) c++;
    return c;
  }

  function allFinite(cloth){
    for(let i=0;i<cloth.pos.length;i++) if(!Number.isFinite(cloth.pos[i])) return false;
    return true;
  }

  return { make, pin, step, stretch, aliveCount, allFinite };
})();
/* ==END CLOTH CORE== */

/* ---------------- state ---------------- */
const state = {
  preset:'drape', wind:0.55, gravity:9.8, iterations:4, tear:1.6,
  paused:false, tearing:false, wire:false, ball:true
};
const BALL = {on:true, x:0, y:-1.15, z:0.1, r:1.15};
let cloth = CLOTH.pin(CLOTH.make(34, 24, 0.13), 'flag');

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, innerWidth/innerHeight, 0.05, 200);
camera.position.set(1.4, 1.1, 7.4);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.target.set(0, 0.3, 0);
controls.minDistance = 2; controls.maxDistance = 20;

scene.add(new THREE.AmbientLight(0xffffff, .55));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 7, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0x38bdf8, .9); rim.position.set(-6, -2, -4); scene.add(rim);
const warm = new THREE.DirectionalLight(0xf472b6, .5); warm.position.set(3, -5, 4); scene.add(warm);

/* the ball the cloth can drape over */
const ballMesh = new THREE.Mesh(
  new THREE.SphereGeometry(BALL.r, 48, 32),
  new THREE.MeshStandardMaterial({color:0x64748b, roughness:.35, metalness:.55})
);
ballMesh.position.set(BALL.x, BALL.y, BALL.z);
scene.add(ballMesh);

/* the cloth mesh */
let geo, mesh, wireMesh;
const colorA = new THREE.Color(0x38bdf8), colorB = new THREE.Color(0xf472b6);

function buildClothMesh(){
  const {W, H} = cloth;
  if(geo){ geo.dispose(); scene.remove(mesh); scene.remove(wireMesh); }
  geo = new THREE.BufferGeometry();
  const posAttr = new THREE.Float32BufferAttribute(new Float32Array(cloth.n*3), 3);
  geo.setAttribute('position', posAttr);
  const colors = new Float32Array(cloth.n*3);
  const c = new THREE.Color();
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const i = y*W + x;
    const f = y/(H-1);
    c.copy(colorA).lerp(colorB, f*0.85);
    colors[i*3] = c.r; colors[i*3+1] = c.g; colors[i*3+2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const idx = [];
  for(let y=0;y<H-1;y++) for(let x=0;x<W-1;x++){
    const a = y*W + x, b = a+1, c2 = a+W, d = c2+1;
    idx.push(a, c2, b, b, c2, d);
  }
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors:true, side:THREE.DoubleSide, roughness:.72, metalness:.06, flatShading:false
  });
  mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  wireMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color:0x0b1220, wireframe:true, transparent:true, opacity:.28
  }));
  wireMesh.frustumCulled = false;
  wireMesh.visible = state.wire;
  scene.add(wireMesh);
}

function syncGeometry(){
  const pos = geo.getAttribute('position');
  const arr = pos.array;
  arr.set(cloth.pos);
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

function reset(preset){
  const W = 34, H = 24;
  cloth = CLOTH.make(W, H, 0.13);
  CLOTH.pin(cloth, preset);
  // the flag hangs from the left edge; shift it so it fills the view nicely
  if(preset === 'flag'){
    for(let i=0;i<cloth.n;i++){ cloth.pos[i*3+1] += 0.9; cloth.prev[i*3+1] += 0.9; }
  } else if(preset === 'curtain'){
    for(let i=0;i<cloth.n;i++){ cloth.pos[i*3+1] += 0.55; cloth.prev[i*3+1] += 0.55; }
  } else if(preset === 'drape'){
    for(let i=0;i<cloth.n;i++){ cloth.pos[i*3+1] += 0.2; cloth.prev[i*3+1] += 0.2; }
  } else {
    for(let i=0;i<cloth.n;i++){ cloth.pos[i*3+1] += 2.2; cloth.prev[i*3+1] += 2.2; }
  }
  // the sphere has to sit where the cloth can actually reach it, or the
  // "over the ball" preset would just hang in the air above it
  BALL.y = (preset === 'drape') ? 0.45 : -1.15;
  ballMesh.position.set(BALL.x, BALL.y, BALL.z);
  buildClothMesh();
  syncGeometry();
  updateStats();
}

/* ---------------- ui ---------------- */
const $ = id => document.getElementById(id);
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1600);
}
function updateStats(){
  $('stP').textContent = cloth.n;
  $('stC').textContent = CLOTH.aliveCount(cloth);
  $('stS').textContent = CLOTH.stretch(cloth).toFixed(2) + '×';
}

document.querySelectorAll('.preset').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.preset').forEach(b => b.setAttribute('aria-pressed','false'));
    btn.setAttribute('aria-pressed','true');
    state.preset = btn.dataset.preset;
    reset(state.preset);
  });
});
$('rngWind').addEventListener('input', e => { state.wind = +e.target.value; $('outWind').textContent = state.wind.toFixed(2); });
$('rngG').addEventListener('input', e => { state.gravity = +e.target.value; $('outG').textContent = state.gravity.toFixed(2); });
$('rngIter').addEventListener('input', e => { state.iterations = +e.target.value; $('outIter').textContent = state.iterations; });
$('rngTear').addEventListener('input', e => { state.tear = +e.target.value; $('outTear').textContent = state.tear.toFixed(2) + '×'; });
$('btnPause').addEventListener('click', e => {
  state.paused = !state.paused;
  e.currentTarget.setAttribute('aria-pressed', String(state.paused));
});
$('btnGust').addEventListener('click', () => {
  const {pos, prev} = cloth;
  for(let i=0;i<cloth.n;i++){
    prev[i*3+2] -= 0.05 + Math.random()*0.03;
  }
  toast(t('gusted'));
});
$('btnTear').addEventListener('click', e => {
  state.tearing = !state.tearing;
  e.currentTarget.setAttribute('aria-pressed', String(state.tearing));
});
$('btnWire').addEventListener('click', e => {
  state.wire = !state.wire;
  if(wireMesh) wireMesh.visible = state.wire;
  e.currentTarget.setAttribute('aria-pressed', String(state.wire));
});
$('btnBall').addEventListener('click', e => {
  state.ball = !state.ball;
  BALL.on = state.ball;
  ballMesh.visible = state.ball;
  e.currentTarget.setAttribute('aria-pressed', String(state.ball));
});
$('btnShot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'drape-amer-karim.png';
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
const DT = 1/120;
let last = performance.now(), acc = 0, simTime = 0, fps = 60, fpsAcc = 0, fpsN = 0, statT = 0;
function frame(now){
  const dt = Math.min(0.05, (now-last)/1000); last = now;
  fpsAcc += dt; fpsN++;
  if(fpsAcc > 0.4){ fps = fpsN/fpsAcc; fpsAcc = 0; fpsN = 0; }

  if(!state.paused){
    acc += dt;
    let guard = 0;
    const p = {gravity:state.gravity, wind:state.wind, iterations:state.iterations, tearing:state.tearing, tear:state.tear};
    while(acc >= DT && guard++ < 6){
      CLOTH.step(cloth, p, DT, simTime, BALL);
      acc -= DT; simTime += DT;
    }
    syncGeometry();
  }
  controls.update();
  renderer.render(scene, camera);

  if(now - statT > 250){ statT = now; $('stFps').textContent = Math.round(fps); updateStats(); }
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
  const sl = localStorage.getItem('drape.lang'); if(sl) applyLang(sl);
  const th = localStorage.getItem('drape.theme'); if(th) applyTheme(th);
}catch(e){}
reset('drape');
requestAnimationFrame(frame);
