
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ==ORRERY CORE== */
const ORRERY = (() => {
  const DEG = Math.PI / 180;
  // J2000 mean elements. a in AU, e, i/om/w in degrees, L0 mean longitude at J2000,
  // n = mean motion in degrees per day (360 / sidereal period in days).
  const PLANETS = [
    { name:'Mercury', a:0.38710, e:0.20563, i:7.005, om:48.331, w:29.124, L0:252.251, n:4.09235071, radius:0.383, color:0xb9a89a, period:87.969 },
    { name:'Venus',   a:0.72333, e:0.00677, i:3.395, om:76.680, w:54.884, L0:181.980, n:1.60212905, radius:0.949, color:0xe8cda2, period:224.701 },
    { name:'Earth',   a:1.00000, e:0.01671, i:0.000, om:0.000,  w:102.947,L0:100.464, n:0.98561009, radius:1.000, color:0x4f8fd6, period:365.256 },
    { name:'Mars',    a:1.52371, e:0.09339, i:1.850, om:49.558, w:286.502,L0:355.453, n:0.52403272, radius:0.532, color:0xc1502e, period:686.980 },
    { name:'Jupiter', a:5.20289, e:0.04839, i:1.304, om:100.464,w:273.867,L0:34.396, n:0.0830912, radius:11.21, color:0xd8a86b, period:4332.589 },
    { name:'Saturn',  a:9.53667, e:0.05386, i:2.485, om:113.666,w:339.392,L0:50.078, n:0.03345967, radius:9.45, color:0xe3d3a0, period:10759.22 },
    { name:'Uranus',  a:19.18916,e:0.04726, i:0.773, om:74.006, w:96.999, L0:314.055, n:0.01173196, radius:4.01, color:0x9fd8de, period:30685.4 },
    { name:'Neptune', a:30.06992,e:0.00859, i:1.770, om:131.784,w:273.187,L0:304.349, n:0.00598116, radius:3.88, color:0x5a7fd6, period:60189.0 }
  ];

  // solve Kepler's equation M = E - e sin E by Newton iteration
  function kepler(M, e){
    let E = M;
    for (let k = 0; k < 12; k++){
      const f = E - e * Math.sin(E) - M;
      const fp = 1 - e * Math.cos(E);
      const d = f / fp;
      E -= d;
      if (Math.abs(d) < 1e-12) break;
    }
    return E;
  }

  const norm = a => ((a % 360) + 360) % 360;

  // heliocentric ecliptic position in AU for a given time in days since J2000
  function position(p, days){
    const M = norm(p.L0 - p.om - p.w + p.n * days) * DEG;
    const E = kepler(M, p.e);
    const xv = p.a * (Math.cos(E) - p.e);
    const yv = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
    const v = Math.atan2(yv, xv);
    const r = Math.hypot(xv, yv);
    const w = p.w * DEG, om = p.om * DEG, i = p.i * DEG;
    const u = v + w;
    const x = r * (Math.cos(om) * Math.cos(u) - Math.sin(om) * Math.sin(u) * Math.cos(i));
    const y = r * (Math.sin(om) * Math.cos(u) + Math.cos(om) * Math.sin(u) * Math.cos(i));
    const z = r * (Math.sin(u) * Math.sin(i));
    return { x, y, z, r, v, E, M };
  }

  const daysSinceJ2000 = date => (date.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000;

  return { DEG, PLANETS, kepler, position, daysSinceJ2000, norm };
})();
/* ==END ORRERY CORE== */


/* ---------------- scene ---------------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.05, 400);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 2;
controls.maxDistance = 90;
controls.autoRotateSpeed = 0.25;

scene.add(new THREE.AmbientLight(0x8899bb, 0.55));
const sunLight = new THREE.PointLight(0xfff2cc, 900, 300, 2);
scene.add(sunLight);

/* starfield */
(function stars(){
  const N = 2600, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++){
    const r = 120 + Math.random() * 140;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
    pos[i*3+1] = r * Math.cos(ph) * 0.75;
    pos[i*3+2] = r * Math.sin(ph) * Math.sin(th);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color:0xbcd0ff, size:0.55, sizeAttenuation:true, transparent:true, opacity:0.85 })));
})();

/* sun */
const sun = new THREE.Mesh(new THREE.SphereGeometry(1.15, 40, 28), new THREE.MeshBasicMaterial({ color:0xffe9b0 }));
scene.add(sun);
(function glow(){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128,128,0,128,128,128);
  grd.addColorStop(0,'rgba(255,238,190,1)');
  grd.addColorStop(0.25,'rgba(255,206,120,.55)');
  grd.addColorStop(0.6,'rgba(255,170,80,.16)');
  grd.addColorStop(1,'rgba(255,150,60,0)');
  g.fillStyle = grd; g.fillRect(0,0,256,256);
  const tex = new THREE.CanvasTexture(c);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending }));
  spr.scale.set(9, 9, 1);
  scene.add(spr);
})();

/* scale helpers: compressed but monotonic */
const distScale = rAU => 4.6 * Math.log10(1 + rAU * 2.2);
const sizeScale = rEarth => 0.16 + 0.16 * Math.log10(1 + rEarth * 9);

const planets = [];
const trails = [];

ORRERY.PLANETS.forEach((p, idx) => {
  const size = sizeScale(p.radius);
  const mat = new THREE.MeshStandardMaterial({ color:p.color, roughness:0.75, metalness:0.15 });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 28, 20), mat);
  mesh.userData = { planet:p, index:idx };
  scene.add(mesh);

  if (p.name === 'Saturn'){
    const ring = new THREE.Mesh(new THREE.RingGeometry(size * 1.5, size * 2.4, 64), new THREE.MeshBasicMaterial({ color:0xe8dcb4, side:THREE.DoubleSide, transparent:true, opacity:0.55 }));
    ring.rotation.x = Math.PI / 2 - 0.42;
    mesh.add(ring);
  }

  /* orbit line sampled from the real ellipse */
  const pts = [];
  for (let k = 0; k <= 240; k++){
    const s = ORRERY.position(p, (k / 240) * p.period);
    const R = distScale(s.r);
    pts.push(new THREE.Vector3(s.x / s.r * R, s.z / s.r * R, s.y / s.r * R));
  }
  const line = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color:p.color, transparent:true, opacity:0.34 })
  );
  scene.add(line);

  /* trail behind the planet */
  const trailGeo = new THREE.BufferGeometry();
  const trailPos = new Float32Array(120 * 3);
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color:p.color, transparent:true, opacity:0.85 }));
  trail.frustumCulled = false;
  scene.add(trail);

  planets.push({ p, mesh, trail, trailPos, size });
});

/* ecliptic grid */
(function grid(){
  const g = new THREE.PolarGridHelper(38, 8, 6, 72, 0x22314a, 0x1a2536);
  g.position.y = -0.02;
  g.material.transparent = true;
  g.material.opacity = 0.45;
  scene.add(g);
})();

/* ---------------- state ---------------- */
const J2000 = Date.UTC(2000, 0, 1, 12, 0, 0);
const state = {
  days: ORRERY.daysSinceJ2000(new Date()),
  playing: true,
  speed: 6,             // days per second
  trails: true,
  focus: null,
  camTarget: new THREE.Vector3(0, 0, 0)
};

const $ = id => document.getElementById(id);
const fmtDate = d => {
  const dt = new Date(J2000 + d * 86400000);
  return dt.toISOString().slice(0, 10);
};
function toast(m){
  const el = $('toast'); el.textContent = m; el.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 1600);
}

/* planet buttons */
ORRERY.PLANETS.forEach((p, i) => {
  const b = document.createElement('button');
  b.innerHTML = '<i style="background:#' + p.color.toString(16).padStart(6,'0') + '"></i>' + p.name;
  b.onclick = () => { state.focus = (state.focus === i ? null : i); updateFocus(); };
  $('planetButtons').appendChild(b);
});

$('btnPlay').onclick = e => {
  state.playing = !state.playing;
  e.currentTarget.setAttribute('aria-pressed', String(state.playing));
  e.currentTarget.textContent = state.playing ? 'Running' : 'Paused';
};
$('btnToday').onclick = () => {
  state.days = ORRERY.daysSinceJ2000(new Date());
  $('dateRange').value = Math.max(0, Math.round(state.days));
  toast('Back to today');
};
$('btnTrails').onclick = e => {
  state.trails = !state.trails;
  e.currentTarget.setAttribute('aria-pressed', String(state.trails));
  trails.forEach(t => t.visible = state.trails);
};
$('btnTop').onclick = () => {
  controls.target.set(0,0,0);
  camera.position.set(0, 34, 0.001);
  camera.up.set(0, 0, -1);
  toast('Top view');
};
$('btnAbout').onclick = () => $('sheetWrap').classList.add('open');
$('btnClose').onclick = () => $('sheetWrap').classList.remove('open');
$('sheetWrap').onclick = e => { if (e.target.id === 'sheetWrap') $('sheetWrap').classList.remove('open'); };
addEventListener('keydown', e => { if (e.key === 'Escape') $('sheetWrap').classList.remove('open'); });

$('dateRange').oninput = e => {
  state.days = Number(e.target.value);
  state.playing = false;
  $('btnPlay').setAttribute('aria-pressed','false');
  $('btnPlay').textContent = 'Paused';
};

function updateFocus(){
  if (state.focus === null){
    $('stFocus').textContent = 'Sun';
    $('stDist').textContent = '0.00';
    $('stPeriod').textContent = '—';
    controls.target.set(0,0,0);
  } else {
    const q = planets[state.focus];
    $('stFocus').textContent = q.p.name;
    const s = ORRERY.position(q.p, state.days);
    $('stDist').textContent = s.r.toFixed(3);
    $('stPeriod').textContent = (q.p.period / 365.25).toFixed(2) + ' yr';
    controls.target.copy(q.mesh.position);
  }
}

/* click to focus */
const ray = new THREE.Raycaster();
const pointer = new THREE.Vector2();
canvas.addEventListener('pointerdown', ev => {
  pointer.x = (ev.clientX / innerWidth) * 2 - 1;
  pointer.y = -(ev.clientY / innerHeight) * 2 + 1;
});
canvas.addEventListener('pointerup', ev => {
  if (document.getElementById('learn').classList.contains('on')) return;
  const nx = (ev.clientX / innerWidth) * 2 - 1;
  const ny = -(ev.clientY / innerHeight) * 2 + 1;
  if (Math.abs(nx - pointer.x) > 0.02 || Math.abs(ny - pointer.y) > 0.02) return; // it was a drag
  ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
  const hit = ray.intersectObjects(planets.map(q => q.mesh), false)[0];
  if (hit){
    const i = planets.findIndex(q => q.mesh === hit.object);
    state.focus = (state.focus === i ? null : i);
    updateFocus();
  }
});

/* camera start */
camera.position.set(0, 13, 21);
camera.lookAt(0, 0, 0);

/* ---------------- loop ---------------- */
const clk = new THREE.Clock();
let acc = 0, frames = 0, fps = 0;

function place(days){
  planets.forEach(q => {
    const s = ORRERY.position(q.p, days);
    const R = distScale(s.r);
    const x = s.x / s.r * R, y = s.z / s.r * R, z = s.y / s.r * R;
    q.mesh.position.set(x, y, z);
    // trail: shift history
    if (state.trails){
      const arr = q.trailPos;
      for (let k = arr.length - 3; k >= 3; k -= 3){
        arr[k] = arr[k-3]; arr[k+1] = arr[k-2]; arr[k+2] = arr[k-1];
      }
      arr[0] = x; arr[1] = y; arr[2] = z;
      q.trail.geometry.attributes.position.needsUpdate = true;
      q.trail.visible = true;
    } else {
      q.trail.visible = false;
    }
  });
}

function frame(){
  const dt = Math.min(clk.getDelta(), 0.06);
  if (state.playing){
    state.days += dt * state.speed;
    $('dateRange').value = Math.max(0, Math.min(18262, Math.round(state.days)));
  }
  place(state.days);

  if (state.focus !== null){
    const q = planets[state.focus];
    const want = q.mesh.position.clone().add(new THREE.Vector3(0, q.size * 4 + 1.2, q.size * 6 + 3));
    camera.position.lerp(want, Math.min(1, dt * 1.6));
    controls.target.lerp(q.mesh.position, Math.min(1, dt * 2.2));
  }

  if (window.__LEARN && document.getElementById('learn').classList.contains('on')) { window.__LEARN.update(dt); } else {
  controls.update();
  renderer.render(scene, camera); }

  acc += dt; frames++;
  if (acc > 0.4){
    fps = Math.round(frames / acc); frames = 0; acc = 0;
    $('stDate').textContent = fmtDate(state.days);
    $('stSpeed').textContent = state.playing ? state.speed.toFixed(0) : '0';
    if (state.focus !== null) updateFocus();
  }
  requestAnimationFrame(frame);
}
place(state.days);
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ================= LEARN MODE: enter a planet, Kepler lab ================= */
const LEARN = (() => {
  const G = 6.674e-11, DEG = Math.PI / 180;
  /* physical data: GM-based so g and escape speed are computed, not typed */
  const PHYS = {
    Mercury:{ M:3.301e23, R:2439.7e3, rot:58.646, retro:false, T:167,  atm:'almost none',        tilt:0.03 },
    Venus:  { M:4.867e24, R:6051.8e3, rot:243.02, retro:true,  T:464,  atm:'92 bar, CO2',        tilt:177.4 },
    Earth:  { M:5.972e24, R:6371.0e3, rot:0.99727,retro:false, T:15,   atm:'1 bar, N2 and O2',   tilt:23.44 },
    Mars:   { M:6.417e23, R:3396.2e3, rot:1.02596,retro:false, T:-63,  atm:'0.006 bar, CO2',     tilt:25.19 },
    Jupiter:{ M:1.898e27, R:71492e3,  rot:0.41354,retro:false, T:-110, atm:'1 bar at the cloud tops, H2 and He', tilt:3.13 },
    Saturn: { M:5.683e26, R:60268e3,  rot:0.44401,retro:false, T:-140, atm:'1 bar at the cloud tops, H2 and He', tilt:26.73 },
    Uranus: { M:8.681e25, R:25559e3,  rot:0.71833,retro:true,  T:-195, atm:'1 bar at the cloud tops, H2, He, CH4', tilt:97.77 },
    Neptune:{ M:1.024e26, R:24764e3,  rot:0.67125,retro:false, T:-200, atm:'1 bar at the cloud tops, H2, He, CH4', tilt:28.32 }
  };
  const gOf = n => G * PHYS[n].M / (PHYS[n].R ** 2);
  const vEsc = n => Math.sqrt(2 * G * PHYS[n].M / PHYS[n].R);
  const solarDay = n => { const P = PHYS[n], Tor = ORRERY.PLANETS.find(p => p.name === n).period;
    return 1 / (1 / P.rot + (P.retro ? 1 : -1) / Tor); };            /* 1/Tsolar = 1/Trot -/+ 1/Torb */
  const irradiance = n => 1361 / (ORRERY.PLANETS.find(p => p.name === n).a ** 2);  /* inverse square law */
  const pressureKPa = h => 101.325 * Math.exp(-h / 8434);          /* isothermal scale height 8.434 km */
  const tempAt = h => 15 - 6.5 * h / 1000;                          /* standard lapse rate, troposphere */
  const gAt = h => 9.80665 * (6371000 / (6371000 + h)) ** 2;
  const pyr = (b, h) => ({ slope: Math.atan(2 * h / b) / DEG, vol: b * b * h / 3 });
  const eq = n => n === 'Venus' ? Math.abs(solarDay(n)) : solarDay(n);

  /* ---------- value noise ---------- */
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function hash(i, j, s){ let h = (i * 374761393 + j * 668265263 + s * 1274126177) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vn(x, y, s){ const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx*fx*(3-2*fx), v = fy*fy*(3-2*fy);
    const a = hash(i,j,s), b = hash(i+1,j,s), c = hash(i,j+1,s), d = hash(i+1,j+1,s); return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v; }
  function fbm(x, y, s, o = 5){ let a = .5, f = 1, t = 0; for (let k = 0; k < o; k++){ t += a * vn(x*f, y*f, s+k); f *= 2; a *= .5; } return t; }

  /* ---------- Earth terrain: plains, a river, a mountain range ---------- */
  const riverX = z => 25 * Math.sin(z * 0.018) + 8 * Math.sin(z * 0.05);
  const WATER = 0.4;
  function earthH(x, z){
    const mt = sm(-60, -170, z);
    let h = 1.6 + 1.2 * fbm(x * .02, z * .02, 3, 4);
    h += mt * (26 + 38 * fbm(x * .012 + 5, z * .012, 7, 5));
    h += 52 * Math.exp(-(((x + 40) ** 2) + ((z + 165) ** 2)) / 1500);
    const wr = (1 - sm(5, 15, Math.abs(x - riverX(z)))) * sm(-20, -5, z);
    return h * (1 - wr) + (-0.6) * wr;
  }
  const PEAK = { x:-40, z:-165 };

  /* ---------- other planets ---------- */
  function craterField(x, z, seed, n, rmin, rmax, depth){
    let d = 0;
    for (let k = 0; k < n; k++){
      const cx = (hash(k, 1, seed) - .5) * 380, cz = (hash(k, 2, seed) - .5) * 380, r = rmin + hash(k, 3, seed) ** 2 * (rmax - rmin);
      const q = Math.hypot(x - cx, z - cz) / r;
      if (q < 1.25) d += q < 1 ? -depth * (1 - q * q) : depth * .5 * (1 - sm(1, 1.25, q)) * 0.6;
    }
    return d;
  }
  const PROFILE = {
    Mercury:{ sky:0x000000, fog:0x050505, c1:[.45,.42,.40], c2:[.70,.66,.62], H:(x,z)=> 3 + 3*fbm(x*.03,z*.03,11,4) + craterField(x,z,5,46,6,26,3.2) - 14*Math.exp(-((x-30)**2+(z+40)**2)/9000), amp:1 },
    Venus:  { sky:0xb35a1c, fog:0xb8672a, c1:[.55,.30,.12], c2:[.90,.55,.25], H:(x,z)=> 3 + 6*fbm(x*.012,z*.012,21,5) + 40*Math.exp(-((x+70)**2+(z-30)**2)/2600), amp:1 },
    Mars:   { sky:0xc79a76, fog:0xc98c64, c1:[.55,.23,.10], c2:[.88,.52,.30], H:(x,z)=> {
      let h = 4 + 3*fbm(x*.03,z*.03,31,4) + craterField(x,z,9,22,5,16,2);
      const r = Math.hypot(x+70, z+70); h += 46 * (1 - sm(0, 85, r)) ** 1.1 - (r < 14 ? 5 * (1 - r/14) : 0);
      h -= 15 * (1 - sm(0, 20, Math.abs(z - 80 - 6*Math.sin(x*.03)))) * sm(-170, -90, x) * (1 - sm(110, 170, x));
      return h; }, amp:1 },
    Jupiter:{ sky:0x8a6a48, fog:0xa9825a, cloud:[[.82,.64,.42],[.95,.88,.78],[.66,.40,.25],[.86,.74,.58]], amp:.4 },
    Saturn: { sky:0x9a8760, fog:0xb8a577, cloud:[[.90,.82,.58],[.96,.92,.78],[.80,.70,.45],[.88,.80,.60]], amp:.3 },
    Uranus: { sky:0x5ea8b0, fog:0x7fc4cb, cloud:[[.62,.86,.88],[.72,.92,.94],[.55,.80,.84],[.66,.88,.90]], amp:.15 },
    Neptune:{ sky:0x1d3fa8, fog:0x2c58c8, cloud:[[.28,.45,.88],[.42,.58,.95],[.20,.34,.72],[.34,.50,.90]], amp:.35 }
  };
  function gasH(n, x, z){
    const band = Math.sin(z * .045 + 1.7 * fbm(x * .01, z * .02, 41, 3));
    return PROFILE[n].amp * (2.4 * band + 3 * fbm(x * .02 + z * .002, z * .05, 42, 4));
  }
  function heightFn(n){ if (n === 'Earth') return earthH; const P = PROFILE[n]; return P.H ? P.H : (x, z) => gasH(n, x, z); }

  /* ---------- landmarks: info and which lesson to show ---------- */
  const LM = {
    Earth:[
      { id:'giza',  name:'The Pyramids of Giza', x:-70, z:62, lesson:'pyramid', text:'Three great pyramids on the west bank of the Nile. The largest, the Great Pyramid of Khufu, was about 146.6 m tall with a square base about 230.3 m on a side. Use the sliders to see how the base and height set the slope angle and the volume of stone. Press Cutaway to see inside.' },
      { id:'nile',  name:'The River Nile', x:0, z:40, lesson:'river', text:'The Nile flows from south to north. Water in a channel obeys the continuity equation: the volume that passes each second, Q, equals the cross-section area A times the speed v. If the river gets narrower the water speeds up.' },
      { id:'sinai', name:'Mount Catherine (Sinai)', x:PEAK.x, z:PEAK.z, lesson:'altitude', text:'At 2,629 m this is the highest peak in Egypt. Going up, the air gets thinner and colder, and gravity gets very slightly weaker. Drag the altitude slider and read the three laws at work. You can also hover anywhere on the ground to read its altitude.' },
      { id:'village', name:'A village on the Nile', x:46, z:30, lesson:'solar', text:'Flat-roofed houses of brick and stone sit on the bank, just above the flood line, close to water and fields. Every roof gets sunlight. How much power a roof could collect depends on its area, the sunlight reaching it and the efficiency of the panels.' }
    ],
    Mercury:[{ id:'caloris', name:'Caloris Basin', x:30, z:-40, lesson:'sunday', text:'An enormous impact basin about 1,550 km wide, one of the largest in the solar system. Mercury turns exactly three times for every two orbits, so a sunrise-to-sunrise day lasts two Mercury years. The lesson below computes it.' }],
    Venus:[{ id:'maxwell', name:'Maxwell Montes', x:-70, z:30, lesson:'sunday', text:'The highest mountain range on Venus, about 11 km high. Venus turns backwards (retrograde), so the Sun rises in the west and a solar day is much shorter than its sidereal rotation. The lesson below computes it.' }],
    Mars:[
      { id:'olympus', name:'Olympus Mons', x:-70, z:-70, lesson:'olympus', text:'The tallest volcano known in the solar system, about 21.9 km high, roughly 2.5 times Mount Everest. Low gravity lets Mars hold a mountain this tall. Use the slider to compare the energy to climb it here and on Earth.' },
      { id:'valles', name:'Valles Marineris', x:0, z:80, lesson:'weightOnly', text:'A canyon system about 4,000 km long and up to 7 km deep, long enough to cross the whole of Egypt many times over. It is thought to have formed as the crust cracked and spread.' }
    ],
    Jupiter:[{ id:'grs', name:'The Great Red Spot', x:35, z:-25, lesson:'weightOnly', text:'A storm bigger than Earth, observed for centuries, turning anticlockwise. Jupiter has no solid ground: this view is a cloud deck. Its fast spin (a day of under 10 hours) stretches the clouds into bands.' }],
    Saturn:[{ id:'hex', name:'The polar hexagon', x:0, z:40, lesson:'weightOnly', text:'A six-sided jet stream circles Saturn\'s north pole. Saturn is the least dense planet: its average density is below that of water.' }],
    Uranus:[{ id:'tilt', name:'The tilted axis', x:20, z:20, lesson:'weightOnly', text:'Uranus spins almost on its side, tilted about 98 degrees, and it turns retrograde. Each pole gets about 42 years of sunlight, then 42 years of darkness.' }],
    Neptune:[{ id:'wind', name:'The fastest winds', x:-30, z:10, lesson:'weightOnly', text:'The winds on Neptune blow at over 2,000 km/h, the fastest measured on any planet, even though it receives so little sunlight.' }]
  };

  /* ---------- DOM + 3D ---------- */
  const S = 400, N = 180;
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .1, 2500);
  const ctl = new OrbitControls(cam, canvas); ctl.enabled = false; ctl.enableDamping = true; ctl.maxPolarAngle = Math.PI / 2.02; ctl.minDistance = 4; ctl.maxDistance = 380;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x555566, 0.95); sc.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff0d0, 1.8); dir.position.set(120, 180, 80); sc.add(dir);
  let world = null, hOf = null, cur = null, terr = null, water = null, pickables = [], flight = null, cutaway = null, pyrMesh = null, mPerUnit = 50, hover = new THREE.Vector2(), hoverOn = false;
  const ray = new THREE.Raycaster();
  const el = id => document.getElementById(id);
  const state2 = { mode: 'space', planet: null, lm: null };

  function color(n, x, z, h, hMax){
    const t = clamp(h / hMax, 0, 1);
    if (n === 'Earth'){
      if (h < WATER + .35) return [.80, .73, .50];                          /* wet sand */
      const rocky = sm(20, 70, h), snowy = sm(78, 95, h);
      const g = [.55 - .2 * fbm(x * .1, z * .1, 2, 3), .60, .28];             /* fields / desert edge */
      const desert = sm(10, 50, Math.abs(x - riverX(z))); /* fields near river, desert away */
      const base = [g[0] * (1 - desert) + .83 * desert, g[1] * (1 - desert) + .70 * desert, g[2] * (1 - desert) + .45 * desert];
      let c = base.map((v, i) => v * (1 - rocky) + [.52, .45, .40][i] * rocky);
      return c.map((v, i) => v * (1 - snowy) + .96 * snowy);
    }
    const P = PROFILE[n];
    if (P.cloud){ const b = Math.sin(z * .045 + 1.7 * fbm(x * .01, z * .02, 41, 3)); const k = (b + 1) / 2 * 3, i = Math.floor(k) % 4, j = (i + 1) % 4, f = k - Math.floor(k);
      return P.cloud[i].map((v, q) => v * (1 - f) + P.cloud[j][q] * f); }
    return P.c1.map((v, i) => v * (1 - t) + P.c2[i] * t);
  }

  function house(x, z, y, s){
    const g = new THREE.Group();
    const w = (1.6 + Math.random() * .9) * s, d = (1.6 + Math.random() * .8) * s, hh = (1.4 + Math.random() * 1.2) * s;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), new THREE.MeshStandardMaterial({ color: [0xd9c7a1, 0xcfb88a, 0xe6d8b8, 0xbfa77a][Math.floor(Math.random() * 4)], roughness: .9 }));
    body.position.y = hh / 2; g.add(body);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, .18 * s, d * 1.06), new THREE.MeshStandardMaterial({ color: 0x9a8a6a })); roof.position.y = hh + .09 * s; g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(.4 * s, .8 * s, .06 * s), new THREE.MeshStandardMaterial({ color: 0x5a3a22 })); door.position.set(0, .4 * s, d / 2 + .02); g.add(door);
    g.position.set(x, y, z); g.rotation.y = Math.random() * Math.PI; return g;
  }
  function palm(x, z, y){
    const g = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x7a5a38 })); t.position.y = 1.6; g.add(t);
    for (let k = 0; k < 6; k++){ const l = new THREE.Mesh(new THREE.ConeGeometry(.35, 2.2, 4), new THREE.MeshStandardMaterial({ color: 0x2f7a3a })); l.position.set(Math.cos(k) * .9, 3.2, Math.sin(k) * .9); l.rotation.z = Math.cos(k) * 1.1; l.rotation.x = -Math.sin(k) * 1.1; g.add(l); }
    g.position.set(x, y, z); return g;
  }
  function pyramid(x, z, y, base, hgt, name){
    const geo = new THREE.ConeGeometry(base / Math.SQRT2, hgt, 4, 1); geo.rotateY(Math.PI / 4);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd8bf86, roughness: .95, flatShading: true }));
    m.position.set(x, y + hgt / 2 - .3, z); m.userData.lm = name; return m;
  }

  function build(name){
    if (world){ sc.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    world = new THREE.Group(); sc.add(world); pickables = []; water = null; pyrMesh = null; cutaway = null;
    hOf = heightFn(name);
    const geo = new THREE.PlaneGeometry(S, S, N, N); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    let hMax = 1;
    for (let i = 0; i < pos.count; i++){ const h = hOf(pos.getX(i), pos.getZ(i)); pos.setY(i, h); if (h > hMax) hMax = h; }
    for (let i = 0; i < pos.count; i++){ const c = color(name, pos.getX(i), pos.getZ(i), pos.getY(i), hMax); col[i*3] = c[0]; col[i*3+1] = c[1]; col[i*3+2] = c[2]; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
    terr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: name !== 'Earth' && !PROFILE[name].cloud }));
    world.add(terr);
    const P = name === 'Earth' ? { sky: 0x78b7ec, fog: 0xa9d0ee } : PROFILE[name];
    sc.background = new THREE.Color(P.sky);
    sc.fog = new THREE.Fog(P.fog, 120, name === 'Earth' ? 700 : 330);
    hemi.intensity = name === 'Mercury' ? .45 : .95; dir.intensity = name === 'Mercury' ? 2.6 : 1.8;
    if (name === 'Earth'){
      mPerUnit = 2629 / (hOf(PEAK.x, PEAK.z) - WATER);
      water = new THREE.Mesh(new THREE.PlaneGeometry(S, S), new THREE.MeshStandardMaterial({ color: 0x2c78c4, transparent: true, opacity: .82, roughness: .25, metalness: .1 }));
      water.rotation.x = -Math.PI / 2; water.position.y = WATER; world.add(water); water.userData.lm = 'nile'; pickables.push(water);
      /* pyramids, Khufu is the big one */
      const gy = (x, z) => hOf(x, z);
      const P1 = pyramid(-70, 62, gy(-70, 62), 23.0, 14.66, 'giza'), P2 = pyramid(-100, 76, gy(-100, 76), 21.5, 13.6, 'giza'), P3 = pyramid(-124, 92, gy(-124, 92), 10.8, 6.7, 'giza');
      [P1, P2, P3].forEach(m => { world.add(m); pickables.push(m); }); pyrMesh = P1;
      /* village houses on the east bank, away from the water */
      const hs = new THREE.Group();
      for (let k = 0; k < 40; k++){
        const z = 10 + hash(k, 5, 8) * 40, dx = 12 + hash(k, 6, 8) * 26, x = riverX(z) + dx;
        const y = hOf(x, z); if (y < WATER + .5) continue; const h = house(x, z, y, 1.3); h.userData.lm = 'village'; hs.add(h); pickables.push(...h.children);
        h.children.forEach(c => c.userData.lm = 'village');
      }
      world.add(hs);
      /* palms along the banks */
      for (let k = 0; k < 90; k++){
        const z = -50 + hash(k, 9, 4) * 220, side = hash(k, 10, 4) > .5 ? 1 : -1, x = riverX(z) + side * (7 + hash(k, 11, 4) * 14);
        const y = hOf(x, z); if (y < WATER + .4 || y > 6) continue; world.add(palm(x, z, y));
      }
      /* the peak gets a visible marker flag */
      const pk = new THREE.Mesh(new THREE.ConeGeometry(2, 5, 8), new THREE.MeshStandardMaterial({ color: 0xff5555 })); pk.position.set(PEAK.x, hOf(PEAK.x, PEAK.z) + 2.5, PEAK.z); pk.userData.lm = 'sinai'; world.add(pk); pickables.push(pk, terr);
      terr.userData.lm = null;
    }
    /* other planets: a beacon over each landmark so it can be clicked */
    (LM[name] || []).forEach(L => {
      if (name === 'Earth') return;
      const y = hOf(L.x, L.z);
      const b = new THREE.Mesh(new THREE.ConeGeometry(2.6, 9, 10), new THREE.MeshStandardMaterial({ color: 0xffd08a, emissive: 0x442200 }));
      b.position.set(L.x, y + 6, L.z); b.rotation.x = Math.PI; b.userData.lm = L.id; world.add(b); pickables.push(b);
    });
    world.userData.hMax = hMax;
  }

  /* ---------- left panel: planet facts and the weight calculator ---------- */
  function leftPanel(name){
    const P = PHYS[name], g = gOf(name), pl = ORRERY.PLANETS.find(p => p.name === name);
    const sd = solarDay(name);
    el('lnLeft').innerHTML =
      '<h3>' + name.toUpperCase() + '</h3>' +
      '<div class="kv"><span>Gravity g = GM / R&sup2;</span><b>' + g.toFixed(2) + ' m/s&sup2;</b>' +
      '<span>Escape speed &radic;(2GM/R)</span><b>' + (vEsc(name) / 1000).toFixed(2) + ' km/s</b>' +
      '<span>Radius</span><b>' + (P.R / 1000).toFixed(0) + ' km</b>' +
      '<span>Distance from the Sun</span><b>' + pl.a.toFixed(3) + ' AU</b>' +
      '<span>Sunlight, S = 1361 / a&sup2;</span><b>' + irradiance(name).toFixed(0) + ' W/m&sup2;</b>' +
      '<span>Rotation (sidereal)</span><b>' + (P.retro ? '-' : '') + P.rot.toFixed(3) + ' d</b>' +
      '<span>Sunrise to sunrise</span><b>' + Math.abs(sd).toFixed(2) + ' d</b>' +
      '<span>Year</span><b>' + pl.period.toFixed(1) + ' d</b>' +
      '<span>Axis tilt</span><b>' + P.tilt + '&deg;</b>' +
      '<span>Mean temperature</span><b>' + P.T + ' &deg;C</b>' +
      '<span>Air</span><b style="max-width:150px;font-weight:600">' + P.atm + '</b></div>' +
      '<h4>YOUR WEIGHT HERE</h4><p>Weight is the pull of gravity on your mass: W = m g. Your mass does not change from planet to planet, your weight does.</p>' +
      '<label>Your mass: <b id="wm">50</b> kg</label><input type="range" id="wms" min="20" max="120" value="50" />' +
      '<div class="out" id="wo"></div>' +
      '<h4>PLACES TO VISIT</h4><div class="places" id="lnPlaces"></div>';
    const upd = () => { const m = Number(el('wms').value); el('wm').textContent = m; el('wo').innerHTML = 'On ' + name + ' you weigh <b>' + (m * g).toFixed(0) + ' N</b> (' + (m * g / 9.80665).toFixed(1) + ' kg-force). On Earth: ' + (m * 9.80665).toFixed(0) + ' N.'; };
    el('wms').oninput = upd; upd();
    (LM[name] || []).forEach(L => { const b = document.createElement('button'); b.className = 'pill'; b.textContent = L.name; b.onclick = () => visit(L.id); el('lnPlaces').appendChild(b); });
  }

  /* ---------- lessons in the right panel ---------- */
  function slider(id, label, min, max, val, step){ return '<label>' + label + ': <b id="' + id + 'v">' + val + '</b></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" value="' + val + '" step="' + step + '" />'; }
  function lessons(L, name){
    const box = el('lnRight'); box.classList.add('on');
    let html = '<h3>' + L.name.toUpperCase() + '</h3><p>' + L.text + '</p>';
    if (L.lesson === 'pyramid') html += '<h4>THE LAW: GEOMETRY OF A PYRAMID</h4><p>Slope angle = arctan(2h / b). Volume = b&sup2; h / 3, one third of the box that would hold it.</p>' + slider('pb', 'Base b (m)', 100, 300, 230.3, .1) + slider('ph', 'Height h (m)', 60, 200, 146.6, .1) + '<div class="out" id="pout"></div>';
    if (L.lesson === 'river') html += '<h4>THE LAW: CONTINUITY, Q = A v</h4><p>Cross-section A = width x depth. Water that enters must leave, so a smaller area means a faster flow.</p>' + slider('rw', 'Width (m)', 100, 1500, 500, 10) + slider('rd', 'Depth (m)', 1, 20, 6, .5) + slider('rv', 'Speed (m/s)', .2, 3, 1, .05) + '<div class="out" id="rout"></div><div class="out" id="rout2"></div>';
    if (L.lesson === 'altitude') html += '<h4>THREE LAWS ON THE WAY UP</h4><p>Pressure falls exponentially, p = p0 e<sup>-h/H</sup> with H about 8.4 km. Temperature falls about 6.5 &deg;C per km. Gravity falls as g = g0 (R / (R + h))&sup2;.</p>' + slider('ah', 'Altitude h (m)', 0, 8849, 2629, 1) + '<div class="out" id="aout"></div>';
    if (L.lesson === 'solar') html += '<h4>THE LAW: POWER = SUNLIGHT x AREA x EFFICIENCY</h4><p>P = S A &eta;. On Earth about 1000 W/m&sup2; reaches the ground at noon when the sky is clear.</p>' + slider('sa', 'Roof area A (m&sup2;)', 5, 100, 30, 1) + slider('se', 'Panel efficiency &eta; (%)', 5, 30, 20, 1) + slider('ss', 'Sunlight S (W/m&sup2;)', 100, 1000, 1000, 10) + '<div class="out" id="sout"></div>';
    if (L.lesson === 'sunday'){ const sd = solarDay(name), P = PHYS[name], pl = ORRERY.PLANETS.find(p => p.name === name);
      html += '<h4>THE LAW: 1 / T<sub>solar</sub> = 1 / T<sub>spin</sub> ' + (P.retro ? '+' : '-') + ' 1 / T<sub>orbit</sub></h4><p>The planet must turn a little more than once (or a little less, if it spins backwards) to bring the Sun back to the same place in its sky, because it has moved along its orbit.</p>' +
        '<div class="out">Spin: <b>' + (P.retro ? '-' : '') + P.rot.toFixed(3) + ' d</b><br>Orbit: <b>' + pl.period.toFixed(2) + ' d</b><br>Sunrise to sunrise: <b>' + Math.abs(sd).toFixed(2) + ' d</b> = <b>' + (Math.abs(sd) / pl.period).toFixed(2) + ' years</b></div>'; }
    if (L.lesson === 'olympus') html += '<h4>THE LAW: POTENTIAL ENERGY, E = m g h</h4><p>Energy needed to lift a mass m up a height h. Because Mars has weaker gravity, the same climb costs less energy per metre.</p>' + slider('om', 'Mass m (kg)', 20, 120, 70, 1) + slider('oh', 'Height climbed (km)', 1, 22, 21.9, .1) + '<div class="out" id="oout"></div>';
    if (L.lesson === 'weightOnly') html += '<h4>TRY THIS</h4><p>Change your mass in the left panel and watch your weight here. Compare the escape speed of this planet with Earth\'s (11.19 km/s): a rocket must reach it to leave for good.</p>';
    box.innerHTML = html;
    const $$ = id => el(id);
    const bind = (ids, f) => ids.forEach(i => $$(i).oninput = () => { $$(i + 'v').textContent = $$(i).value; f(); });
    if (L.lesson === 'pyramid'){ const f = () => { const b = +$$('pb').value, h = +$$('ph').value, r = pyr(b, h); $$('pout').innerHTML = 'Slope angle <b>' + r.slope.toFixed(2) + '&deg;</b><br>Volume <b>' + (r.vol / 1e6).toFixed(3) + ' million m&sup3;</b><br>Cube-root size: <b>' + Math.cbrt(r.vol).toFixed(0) + ' m</b> on a side if it were a cube'; if (pyrMesh) pyrMesh.scale.set(b / 230.3, h / 146.6, b / 230.3); }; bind(['pb', 'ph'], f); f(); }
    if (L.lesson === 'river'){ const f = () => { const w = +$$('rw').value, d = +$$('rd').value, v = +$$('rv').value; $$('rout').innerHTML = 'Area A = <b>' + (w * d).toFixed(0) + ' m&sup2;</b>'; $$('rout2').innerHTML = 'Flow Q = A v = <b>' + (w * d * v).toFixed(0) + ' m&sup3;/s</b> (' + (w * d * v * 86400 / 1e9).toFixed(2) + ' km&sup3; per day)'; }; bind(['rw', 'rd', 'rv'], f); f(); }
    if (L.lesson === 'altitude'){ const f = () => { const h = +$$('ah').value; $$('aout').innerHTML = 'Pressure <b>' + pressureKPa(h).toFixed(1) + ' kPa</b> (' + (pressureKPa(h) / 101.325 * 100).toFixed(0) + '% of sea level)<br>Temperature <b>' + tempAt(h).toFixed(1) + ' &deg;C</b><br>Gravity <b>' + gAt(h).toFixed(4) + ' m/s&sup2;</b>'; }; bind(['ah'], f); f(); }
    if (L.lesson === 'solar'){ const f = () => { const A = +$$('sa').value, e = +$$('se').value / 100, S = +$$('ss').value; const P = S * A * e; $$('sout').innerHTML = 'Power P = <b>' + (P / 1000).toFixed(2) + ' kW</b><br>Energy in 5 sun-hours: <b>' + (P * 5 / 1000).toFixed(1) + ' kWh</b> per day'; }; bind(['sa', 'se', 'ss'], f); f(); }
    if (L.lesson === 'olympus'){ const f = () => { const m = +$$('om').value, h = +$$('oh').value * 1000; const eM = m * gOf('Mars') * h, eE = m * 9.80665 * h; $$('oout').innerHTML = 'On Mars E = <b>' + (eM / 1e6).toFixed(2) + ' MJ</b><br>On Earth, same height: <b>' + (eE / 1e6).toFixed(2) + ' MJ</b>'; }; bind(['om', 'oh'], f); f(); }
  }

  /* ---------- cutaway of the pyramid ---------- */
  function setCutaway(on){
    if (!pyrMesh) return;
    pyrMesh.material.transparent = on; pyrMesh.material.opacity = on ? .22 : 1; pyrMesh.material.depthWrite = !on; pyrMesh.material.needsUpdate = true;
    if (on && !cutaway){
      cutaway = new THREE.Group();
      const m = new THREE.MeshStandardMaterial({ color: 0x8a6a3a, emissive: 0x221400 });
      const add = (w, h, d, x, y, z, rx, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), c ? new THREE.MeshStandardMaterial({ color: c, emissive: 0x332200 }) : m); b.position.set(x, y, z); if (rx) b.rotation.x = rx; cutaway.add(b); };
      const p = pyrMesh.position, y0 = p.y - 7.3;
      add(2.4, 1.2, 2.0, 0, y0 + 5.8, 0, 0, 0xe0b050);                  /* King's chamber */
      add(1.2, 4.2, 1.2, 0, y0 + 3.4, 0.2, 0.55, 0xc79a50);             /* Grand Gallery */
      add(1.0, 1.0, 1.6, 0, y0 + 1.5, 2.5, 0, 0xa07a40);                /* Queen's chamber */
      add(.8, .8, 5, 0, y0 + .2, 5.5, 0, 0x6a4a28);                     /* descending passage */
      cutaway.position.set(p.x, 0, p.z); world.add(cutaway);
    }
    if (cutaway) cutaway.visible = on;
  }

  /* ---------- navigation ---------- */
  function fly(toPos, toTarget, dur = 1.3){ flight = { p0: cam.position.clone(), t0: ctl.target.clone(), p1: toPos, t1: toTarget, t: 0, dur }; }
  function enter(name){
    state2.mode = 'planet'; state2.planet = name; state2.lm = null;
    build(name);
    el('learn').classList.add('on'); document.body.classList.add('learning'); el('lnLeft').style.display = ''; leftPanel(name);
    el('lnRight').classList.remove('on'); el('lnPlanet').style.display = 'none'; el('lnCut').style.display = 'none';
    controls.enabled = false; ctl.enabled = true;
    cam.position.set(0, 80, 210); ctl.target.set(0, 0, 0);
    fly(new THREE.Vector3(0, 55, 150), new THREE.Vector3(0, 0, 0), 1.6);
    toast('You are on ' + name);
  }
  function visit(id){
    const L = (LM[state2.planet] || []).find(x => x.id === id); if (!L) return;
    state2.lm = id;
    const y = hOf(L.x, L.z);
    const dist = id === 'sinai' ? 90 : id === 'giza' ? 50 : id === 'nile' ? 60 : id === 'village' ? 38 : id === 'olympus' ? 120 : 70;
    fly(new THREE.Vector3(L.x + dist * .6, y + dist * .45 + (id === 'sinai' ? 40 : 0), L.z + dist * .8), new THREE.Vector3(L.x, y + (id === 'sinai' ? 30 : 4), L.z), 1.4);
    lessons(L, state2.planet);
    el('lnPlanet').style.display = ''; el('lnCut').style.display = id === 'giza' ? '' : 'none'; setCutaway(false); el('lnCut').textContent = 'Cutaway';
  }
  function backToPlanet(){
    state2.lm = null; el('lnRight').classList.remove('on'); el('lnPlanet').style.display = 'none'; el('lnCut').style.display = 'none'; setCutaway(false);
    if (pyrMesh) pyrMesh.scale.set(1, 1, 1);
    fly(new THREE.Vector3(0, 55, 150), new THREE.Vector3(0, 0, 0), 1.2);
  }
  function leave(){
    state2.mode = 'space'; el('learn').classList.remove('on'); document.body.classList.remove('learning'); ctl.enabled = false; controls.enabled = true; flight = null;
    state.focus = ORRERY.PLANETS.findIndex(p => p.name === state2.planet); updateFocus();
  }

  /* pointer: hover readout, click to visit */
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointermove', e => { if (state2.mode !== 'planet') return; hover.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); hoverOn = true; });
  canvas.addEventListener('pointerup', e => {
    if (state2.mode !== 'planet' || !down) return;
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam);
    const hit = ray.intersectObjects(pickables, false).find(h => h.object.userData.lm);
    if (hit) visit(hit.object.userData.lm);
  });
  el('lnBack').onclick = leave; el('lnPlanet').onclick = backToPlanet;
  el('lnCut').onclick = () => { const on = el('lnCut').textContent === 'Cutaway'; setCutaway(on); el('lnCut').textContent = on ? 'Solid' : 'Cutaway'; };

  function update(dt){
    if (flight){ flight.t += dt / flight.dur; const k = sm(0, 1, flight.t); cam.position.lerpVectors(flight.p0, flight.p1, k); ctl.target.lerpVectors(flight.t0, flight.t1, k); if (flight.t >= 1) flight = null; }
    ctl.update();
    if (water) water.material.color.setHSL(.58 + .01 * Math.sin(performance.now() * .001), .6, .42);
    if (hoverOn && terr){
      ray.setFromCamera(hover, cam); const h = ray.intersectObject(terr, false)[0];
      if (h){ const y = h.point.y;
        if (state2.planet === 'Earth'){ const alt = Math.max(0, (y - WATER) * mPerUnit); el('lnRead').innerHTML = 'Altitude <b>' + alt.toFixed(0) + ' m</b> &middot; pressure ' + pressureKPa(alt).toFixed(1) + ' kPa &middot; air ' + tempAt(alt).toFixed(1) + ' &deg;C &middot; g ' + gAt(alt).toFixed(4); }
        else el('lnRead').innerHTML = 'Height index <b>' + y.toFixed(1) + '</b> &middot; local g ' + gOf(state2.planet).toFixed(2) + ' m/s&sup2;'; }
      hoverOn = false;
    }
    renderer.render(sc, cam);
  }
  addEventListener('resize', () => { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

  /* ---------- Kepler lab ---------- */
  const K = { name: 'Mercury', e: 0.2056 };
  function kInit(){
    const sel = el('kPlanet'); ORRERY.PLANETS.forEach(p => { const o = document.createElement('option'); o.textContent = p.name; sel.appendChild(o); });
    sel.value = 'Mercury';
    sel.onchange = () => { K.name = sel.value; K.e = ORRERY.PLANETS.find(p => p.name === K.name).e; el('kE').value = K.e; kDraw(); };
    el('kE').value = K.e; el('kE').oninput = () => { K.e = +el('kE').value; kDraw(); };
    el('kDt').oninput = kDraw;
    el('kClose').onclick = () => el('kepler').classList.remove('on');
    el('kepler').onclick = e => { if (e.target.id === 'kepler') el('kepler').classList.remove('on'); };
    let rows = '<tr><th>Planet</th><th>a (AU)</th><th>T (yr)</th><th>T&sup2;/a&sup3;</th></tr>';
    ORRERY.PLANETS.forEach(p => { const T = p.period / 365.25; rows += '<tr><td>' + p.name + '</td><td>' + p.a.toFixed(3) + '</td><td>' + T.toFixed(3) + '</td><td>' + (T * T / p.a ** 3).toFixed(4) + '</td></tr>'; });
    el('kTable').innerHTML = rows;
  }
  /* sweep: area of the orbit between mean anomalies M1 and M2 by summing small triangles from the focus (the Sun) */
  function sweepArea(a, e, M1, M2, steps = 400){
    let A = 0, pe = null;
    for (let k = 0; k <= steps; k++){ const M = M1 + (M2 - M1) * k / steps, E = ORRERY.kepler(((M % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI), e), x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e * e) * Math.sin(E);
      if (pe) A += .5 * Math.abs(pe[0] * y - pe[1] * x); pe = [x, y]; }
    return A;
  }
  function kDraw(){
    const c = el('kCanvas'), g = c.getContext('2d'), W = c.width, H = c.height;
    const p = ORRERY.PLANETS.find(q => q.name === K.name), a = p.a, e = K.e, b = a * Math.sqrt(1 - e * e);
    const f = +el('kDt').value, dM = 2 * Math.PI * f;
    el('kEv').textContent = e.toFixed(3); el('kDtv').textContent = f.toFixed(2);
    const sc2 = Math.min((W - 40) / (2 * a), (H - 40) / (2 * b)) * .95, ox = W / 2 + a * e * sc2 * -1 + 0, oy = H / 2;   /* Sun at the focus placed so the ellipse is centred */
    const cx = W / 2, cy = H / 2, sunX = cx + a * e * sc2, sunY = cy;                                                  /* focus */
    g.clearRect(0, 0, W, H); g.fillStyle = '#050914'; g.fillRect(0, 0, W, H);
    const P2 = (x, y) => [sunX + x * sc2, sunY - y * sc2];
    g.strokeStyle = 'rgba(127,178,255,.8)'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k <= 200; k++){ const E = k / 200 * 2 * Math.PI, [X, Y] = P2(a * (Math.cos(E) - e), b * Math.sin(E)); k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
    const wedge = (M0, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(sunX, sunY); for (let k = 0; k <= 60; k++){ const M = M0 + dM * k / 60, E = ORRERY.kepler(((M % (2*Math.PI)) + 2*Math.PI) % (2*Math.PI), e), [X, Y] = P2(a * (Math.cos(E) - e), b * Math.sin(E)); g.lineTo(X, Y); } g.closePath(); g.fill(); };
    wedge(-dM / 2, 'rgba(255,208,138,.55)');             /* around perihelion (M = 0) */
    wedge(Math.PI - dM / 2, 'rgba(127,255,190,.45)');    /* around aphelion (M = pi) */
    g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(sunX, sunY, 7, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - a * e * sc2, cy, 3, 0, 7); g.fill();          /* empty focus */
    g.fillStyle = '#9fb3d9'; g.font = '12px sans-serif'; g.fillText('Sun (focus 1)', sunX + 8, sunY - 8); g.fillText('focus 2', cx - a * e * sc2 - 20, cy + 16);
    const A1 = sweepArea(a, e, -dM / 2, dM / 2), A2 = sweepArea(a, e, Math.PI - dM / 2, Math.PI + dM / 2), Atot = Math.PI * a * b;
    const rp = a * (1 - e), ra = a * (1 + e);
    el('kL1').innerHTML = 'a = <b>' + a.toFixed(4) + ' AU</b>, e = <b>' + e.toFixed(4) + '</b><br>perihelion a(1-e) = <b>' + rp.toFixed(4) + ' AU</b>, aphelion a(1+e) = <b>' + ra.toFixed(4) + ' AU</b><br>Speed ratio at perihelion / aphelion = (1+e)/(1-e) = <b>' + ((1 + e) / (1 - e)).toFixed(3) + '</b>';
    el('kL2').innerHTML = 'Orange wedge (perihelion): <b>' + A1.toFixed(6) + ' AU&sup2;</b><br>Green wedge (aphelion): <b>' + A2.toFixed(6) + ' AU&sup2;</b><br>Difference: <b>' + (Math.abs(A1 - A2) / A1 * 100).toExponential(1) + ' %</b>. Each is ' + (A1 / Atot * 100).toFixed(1) + '% of the ellipse, which is the fraction of the period (' + (f * 100).toFixed(0) + '%).';
  }
  kInit();
  return { visit, enter, update, kDraw, gOf, vEsc, solarDay, irradiance, pressureKPa, tempAt, gAt, pyr, sweepArea, PHYS, earthH, heightFn, LM, sm };
})();
window.__LEARN = LEARN;

/* HUD hooks */
(function(){
  const row = document.createElement('div'); row.className = 'row'; row.style.marginTop = '10px';
  row.innerHTML = '<button class="pill" id="btnEnter">Enter planet</button><button class="pill" id="btnKepler">Kepler lab</button>';
  $('planetButtons').after(row);
  const pick = () => state.focus === null ? 2 : state.focus;
  const refresh = () => { $('btnEnter').textContent = 'Enter ' + ORRERY.PLANETS[pick()].name; };
  $('btnEnter').onclick = () => LEARN.enter(ORRERY.PLANETS[pick()].name);
  $('btnKepler').onclick = () => { $('kepler').classList.add('on'); LEARN.kDraw(); };
  setInterval(refresh, 400); refresh();
  canvas.addEventListener('dblclick', ev => {
    if (document.getElementById('learn').classList.contains('on')) return;
    ray.setFromCamera(new THREE.Vector2(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1), camera);
    const hit = ray.intersectObjects(planets.map(q => q.mesh), false)[0];
    if (hit) LEARN.enter(hit.object.userData.planet.name);
  });
})();
