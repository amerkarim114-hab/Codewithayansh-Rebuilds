
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ==CLOCK CORE== */
const CLOCK = (() => {
  const MODULE = 0.06;
  const BEAT_SECONDS = 1;
  const PENDULUM_PERIOD = 2;
  const TRAIN = {
    barrel: { wheel: 80, pinion: 0 },
    center: { wheel: 64, pinion: 8 },
    third:  { wheel: 60, pinion: 8 },
    fourth: { wheel: 50, pinion: 10 },
    escape: { wheel: 15, pinion: 10 }
  };
  const ORDER = ['barrel','center','third','fourth','escape'];

  const radius = teeth => MODULE * teeth / 2;
  const beatsPerMinute = () => 60 / BEAT_SECONDS;
  const escapeRevsPerMinute = () => beatsPerMinute() / TRAIN.escape.wheel;
  const reduction = () => (TRAIN.center.wheel / TRAIN.third.pinion)
                        * (TRAIN.third.wheel  / TRAIN.fourth.pinion)
                        * (TRAIN.fourth.wheel / TRAIN.escape.pinion);
  const centerRevsPerMinute = () => escapeRevsPerMinute() / reduction();
  const barrelRevsPerMinute = () => centerRevsPerMinute() * (TRAIN.center.pinion / TRAIN.barrel.wheel);

  function angles(t){
    const beats = Math.floor(t / BEAT_SECONDS);
    const escape = beats * (2 * Math.PI / TRAIN.escape.wheel);
    const fourth = -escape * (TRAIN.escape.pinion / TRAIN.fourth.wheel);
    const third  = -fourth * (TRAIN.fourth.pinion / TRAIN.third.wheel);
    const center = -third  * (TRAIN.third.pinion  / TRAIN.center.wheel);
    const barrel = -center * (TRAIN.center.pinion / TRAIN.barrel.wheel);
    return { barrel, center, third, fourth, escape, beats };
  }
  const pendulumAngle = (t, amp) => amp * Math.cos(2 * Math.PI * t / PENDULUM_PERIOD);
  const anchorAngle   = (t, amp) => 0.55 * amp * Math.cos(2 * Math.PI * t / PENDULUM_PERIOD);

  function handAngles(secondsOfDay){
    const s = secondsOfDay % 60;
    const m = (secondsOfDay / 60) % 60;
    const h = (secondsOfDay / 3600) % 12;
    return {
      hour:   2 * Math.PI * h / 12,
      minute: 2 * Math.PI * m / 60,
      second: 2 * Math.PI * Math.floor(s) / 60
    };
  }

  function layout(){
    const pos = { barrel: { x: 0, y: 0 } };
    const turn = [-35, 40, -40, 35].map(d => d * Math.PI / 180);
    for (let i = 1; i < ORDER.length; i++){
      const prev = ORDER[i-1], cur = ORDER[i];
      const d = radius(TRAIN[prev].wheel) + radius(TRAIN[cur].pinion);
      const a = turn[i-1];
      pos[cur] = { x: pos[prev].x + d * Math.cos(a), y: pos[prev].y + d * Math.sin(a) };
    }
    return pos;
  }

  return { MODULE, BEAT_SECONDS, PENDULUM_PERIOD, TRAIN, ORDER, radius,
           beatsPerMinute, escapeRevsPerMinute, reduction, centerRevsPerMinute,
           barrelRevsPerMinute, angles, pendulumAngle, anchorAngle, handAngles, layout };
})();
/* ==END CLOCK CORE== */

/* ---------------- scene ---------------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x08090c);
scene.fog = new THREE.Fog(0x08090c, 20, 46);

const camera = new THREE.PerspectiveCamera(46, innerWidth/innerHeight, 0.05, 120);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 5;
controls.maxDistance = 26;
controls.maxPolarAngle = Math.PI * 0.62;
controls.autoRotateSpeed = 0.45;

scene.add(new THREE.HemisphereLight(0xfff2d8, 0x14161c, 0.95));
const front = new THREE.DirectionalLight(0xfff0d8, 1.35); front.position.set(2, 1.5, 12); scene.add(front);
const key = new THREE.DirectionalLight(0xffe6bd, 2.1); key.position.set(6, 9, 9); scene.add(key);
const rim = new THREE.DirectionalLight(0x9fd8ff, 1.1); rim.position.set(-8, 3, -7); scene.add(rim);
const fill = new THREE.PointLight(0xffb066, 22, 30, 2); fill.position.set(-4, -3, 6); scene.add(fill);

const brass = new THREE.MeshStandardMaterial({ color:0xd9a441, metalness:0.92, roughness:0.28 });
const brassDark = new THREE.MeshStandardMaterial({ color:0x8a6520, metalness:0.9, roughness:0.42 });
const steel = new THREE.MeshStandardMaterial({ color:0xc9d4e2, metalness:0.95, roughness:0.22 });
const plateMat = new THREE.MeshStandardMaterial({ color:0x1b1d22, metalness:0.6, roughness:0.55 });

/* ---------------- gears ---------------- */
function gearGeometry(teeth, r, thickness, toothDepth){
  const shape = new THREE.Shape();
  const step = 2 * Math.PI / teeth;
  const root = r - toothDepth * 0.55;
  const tip = r + toothDepth * 0.45;
  for (let i = 0; i < teeth; i++){
    const a0 = i * step;
    const pts = [[root, a0], [tip, a0 + step * 0.22], [tip, a0 + step * 0.5], [root, a0 + step * 0.72]];
    pts.forEach(([rad, ang], k) => {
      const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad;
      if (i === 0 && k === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  if (r > 0.9){
    for (let h = 0; h < 5; h++){
      const a = h * 2 * Math.PI / 5;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.19, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled:true, bevelSize:0.012, bevelThickness:0.012, bevelSegments:1, curveSegments:14 });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

const pos = CLOCK.layout();
const wheelGroup = new THREE.Group();
scene.add(wheelGroup);

const wheels = {};
CLOCK.ORDER.forEach(name => {
  const spec = CLOCK.TRAIN[name];
  const r = CLOCK.radius(spec.wheel);
  const isEscape = name === 'escape';
  const geo = gearGeometry(spec.wheel, r, isEscape ? 0.05 : 0.16, isEscape ? 0.16 : 0.13);
  const mat = isEscape ? steel : (name === 'barrel' ? brassDark : brass);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[name].x, pos[name].y, 0);
  wheelGroup.add(mesh);

  if (spec.pinion){
    const pg = gearGeometry(spec.pinion, CLOCK.radius(spec.pinion), 0.3, 0.1);
    const pm = new THREE.Mesh(pg, steel);
    pm.position.set(pos[name].x, pos[name].y, 0.02);
    wheelGroup.add(pm);
  }

  const arb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.62, 12), steel);
  arb.rotation.x = Math.PI / 2;
  arb.position.set(pos[name].x, pos[name].y, 0);
  wheelGroup.add(arb);

  wheels[name] = mesh;
});

/* ---------------- anchor ---------------- */
const escapePos = pos.escape;
const escapeR = CLOCK.radius(CLOCK.TRAIN.escape.wheel);
const anchor = new THREE.Group();
anchor.position.set(escapePos.x, escapePos.y + escapeR + 0.42, 0.14);
scene.add(anchor);
(function buildAnchor(){
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.07), steel);
  anchor.add(bar);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.07), steel);
  stem.position.y = 0.24; anchor.add(stem);
  [-0.72, 0.72].forEach((x, i) => {
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.08), brass);
    pallet.position.set(x, -0.17, 0);
    pallet.rotation.z = i === 0 ? 0.42 : -0.42;
    anchor.add(pallet);
  });
})();

/* ---------------- pendulum ---------------- */
const pendulum = new THREE.Group();
pendulum.position.set(-5.75, 3.45, -0.55);
scene.add(pendulum);
(function buildPendulum(){
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 4.7, 10), steel);
  rod.position.y = -2.35; pendulum.add(rod);
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.12, 40), brass);
  bob.rotation.x = Math.PI / 2; bob.position.y = -4.35; pendulum.add(bob);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), steel);
  cap.position.set(0, -4.35, 0.1); pendulum.add(cap);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 20), steel);
  pendulum.add(hook);
})();

/* ---------------- backdrop ---------------- */
const plateBox = (function buildBackdrop(){
  const xs = CLOCK.ORDER.map(n => pos[n].x), ys = CLOCK.ORDER.map(n => pos[n].y);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 17), new THREE.MeshStandardMaterial({ color:0x101216, metalness:0.4, roughness:0.9 }));
  back.position.set(2, 0.2, -3.1);
  scene.add(back);
  return {
    minX: Math.min(...xs) - 2.9, maxX: Math.max(...xs) + 2.9,
    minY: Math.min(...ys) - 2.6, maxY: Math.max(...ys) + 2.8
  };
})();

/* ---------------- dial + hands ---------------- */
function dialTexture(){
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#f1e6d2'; g.beginPath(); g.arc(S/2, S/2, S/2 - 4, 0, Math.PI*2); g.fill();
  g.strokeStyle = '#2a2016'; g.lineWidth = 3; g.beginPath(); g.arc(S/2, S/2, S/2 - 12, 0, Math.PI*2); g.stroke();
  for (let i = 0; i < 60; i++){
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const long = i % 5 === 0;
    const r1 = S/2 - 26, r2 = S/2 - (long ? 56 : 40);
    g.strokeStyle = long ? '#241b12' : '#7a6a55';
    g.lineWidth = long ? 6 : 2.4;
    g.beginPath();
    g.moveTo(S/2 + Math.cos(a)*r1, S/2 + Math.sin(a)*r1);
    g.lineTo(S/2 + Math.cos(a)*r2, S/2 + Math.sin(a)*r2);
    g.stroke();
  }
  g.fillStyle = '#241b12';
  g.font = '600 46px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let n = 1; n <= 12; n++){
    const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
    g.fillText(String(n), S/2 + Math.cos(a) * (S/2 - 100), S/2 + Math.sin(a) * (S/2 - 100));
  }
  g.font = '500 15px Georgia, serif'; g.fillStyle = '#6b5a44';
  g.fillText('AMER KARIM', S/2, S/2 + 112);
  g.fillText('DEADBEAT · 60 BEATS', S/2, S/2 - 92);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

const dialGroup = new THREE.Group();
const dialR = 2.0;
dialGroup.position.set(-2.75, 1.15, 0.62);
scene.add(dialGroup);
(function buildDial(){
  const disc = new THREE.Mesh(new THREE.CircleGeometry(dialR, 64), new THREE.MeshStandardMaterial({ map: dialTexture(), roughness:0.85, metalness:0.02 }));
  dialGroup.add(disc);
  dialGroup.add(new THREE.Mesh(new THREE.TorusGeometry(dialR, 0.055, 12, 64), brass));
  const back = new THREE.Mesh(new THREE.CircleGeometry(dialR * 1.02, 64), plateMat);
  back.position.z = -0.06; dialGroup.add(back);
})();

const hands = {};
(function buildHands(){
  const mk = (len, wid, mat, z) => {
    const g = new THREE.BoxGeometry(wid, len, 0.035);
    g.translate(0, len / 2 - len * 0.12, 0);
    const m = new THREE.Mesh(g, mat);
    m.position.z = z;
    dialGroup.add(m);
    return m;
  };
  const dark = new THREE.MeshStandardMaterial({ color:0x14110c, roughness:0.5 });
  hands.hour   = mk(1.02, 0.11, dark, 0.09);
  hands.minute = mk(1.55, 0.075, dark, 0.13);
  hands.second = mk(1.68, 0.028, new THREE.MeshStandardMaterial({ color:0xb3402a, roughness:0.45 }), 0.17);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 16), brass);
  pin.rotation.x = Math.PI / 2; pin.position.z = 0.16; dialGroup.add(pin);
})();

/* ---------------- state ---------------- */
const start = new Date();
const state = {
  t: start.getHours()*3600 + start.getMinutes()*60 + start.getSeconds(),
  running: true,
  slow: false,
  power: 0.82,
  amp: 0.115,
  spin: true,
  fps: 0
};

const $ = id => document.getElementById(id);
function fmt(t){
  const s = Math.floor(((t % 86400) + 86400) % 86400);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = n => String(n).padStart(2, '0');
  return p(h) + ':' + p(m) + ':' + p(sec);
}
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('on');
  clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('on'), 1800);
}

$('btnWind').onclick = () => {
  state.power = Math.min(1, state.power + 0.34);
  if (!state.running){ state.running = true; }
  toast('Wound. Power ' + Math.round(state.power * 100) + '%');
};
$('btnRun').onclick = e => {
  state.running = !state.running;
  e.currentTarget.setAttribute('aria-pressed', String(state.running));
  e.currentTarget.textContent = state.running ? 'Running' : 'Stopped';
};
$('btnSlow').onclick = e => {
  state.slow = !state.slow;
  e.currentTarget.setAttribute('aria-pressed', String(state.slow));
};
$('btnSpin').onclick = e => {
  state.spin = !state.spin;
  e.currentTarget.setAttribute('aria-pressed', String(state.spin));
  controls.autoRotate = state.spin;
};
$('btnAbout').onclick = () => $('sheetWrap').classList.add('open');
$('btnClose').onclick = () => $('sheetWrap').classList.remove('open');
$('sheetWrap').onclick = e => { if (e.target.id === 'sheetWrap') $('sheetWrap').classList.remove('open'); };
addEventListener('keydown', e => { if (e.key === 'Escape') $('sheetWrap').classList.remove('open'); });

$('tbBarrel').textContent = CLOCK.TRAIN.barrel.wheel + ' teeth';
$('tbCenter').textContent = CLOCK.TRAIN.center.wheel + ' / ' + CLOCK.TRAIN.center.pinion;
$('tbThird').textContent  = CLOCK.TRAIN.third.wheel + ' / ' + CLOCK.TRAIN.third.pinion;
$('tbFourth').textContent = CLOCK.TRAIN.fourth.wheel + ' / ' + CLOCK.TRAIN.fourth.pinion;
$('tbEscape').textContent = CLOCK.TRAIN.escape.wheel + ' / ' + CLOCK.TRAIN.escape.pinion;
$('tbBeats').textContent  = CLOCK.beatsPerMinute() + ' per minute';
$('tbEscRev').textContent = CLOCK.escapeRevsPerMinute().toFixed(2) + ' per minute';
$('tbCenRev').textContent = Math.round(60 * CLOCK.centerRevsPerMinute()) + ' per hour';

/* ---------------- camera framing ---------------- */
const bounds = { minX: -6.4, maxX: 7.5, minY: -2.9, maxY: 3.6 };
const centre = new THREE.Vector3((bounds.minX + bounds.maxX) / 2, (bounds.minY + bounds.maxY) / 2 + 0.1, 0);
const spanX = bounds.maxX - bounds.minX, spanY = bounds.maxY - bounds.minY;
const aspect = innerWidth / innerHeight;
const needH = spanY * 1.62, needW = spanX * 1.34 / aspect;
const dist = Math.max(needH, needW) / (2 * Math.tan(23 * Math.PI / 180));
camera.position.set(centre.x + dist * 0.04, centre.y + dist * 0.10, dist * 1.02);
controls.target.copy(centre);
controls.autoRotate = state.spin;
camera.lookAt(centre);

/* ---------------- loop ---------------- */
const clk = new THREE.Clock();
let acc = 0, frames = 0;
function frame(){
  const dt = Math.min(clk.getDelta(), 0.05);
  const speed = state.slow ? 0.16 : 1;

  if (state.running && state.power > 0.001){
    const before = Math.floor(state.t);
    state.t += dt * speed;
    const beats = Math.floor(state.t) - before;
    if (beats > 0) state.power = Math.max(0, state.power - 0.0016 * beats);
  } else if (state.power <= 0.001){
    state.running = false;
  }

  const targetAmp = 0.115 * (0.30 + 0.70 * state.power);
  state.amp += (targetAmp - state.amp) * Math.min(1, dt * 3);

  const a = CLOCK.angles(state.t);
  wheels.barrel.rotation.z = a.barrel;
  wheels.center.rotation.z = a.center;
  wheels.third.rotation.z  = a.third;
  wheels.fourth.rotation.z = a.fourth;
  wheels.escape.rotation.z = a.escape;
  anchor.rotation.z = CLOCK.anchorAngle(state.t, state.amp);
  pendulum.rotation.z = CLOCK.pendulumAngle(state.t, state.amp);

  const h = CLOCK.handAngles(state.t);
  hands.hour.rotation.z   = -h.hour;
  hands.minute.rotation.z = -h.minute;
  hands.second.rotation.z = -h.second;

  controls.update();
  renderer.render(scene, camera);

  acc += dt; frames++;
  if (acc > 0.5){
    state.fps = Math.round(frames / acc); frames = 0; acc = 0;
    $('stTime').textContent = fmt(state.t);
    $('stBeats').textContent = Math.floor(state.t).toLocaleString();
    $('stAmp').textContent = (state.amp * 180 / Math.PI).toFixed(1) + '\u00B0';
    $('stFps').textContent = state.fps;
    $('stPower').style.width = (state.power * 100).toFixed(0) + '%';
    const runBtn = $('btnRun');
    runBtn.setAttribute('aria-pressed', String(state.running));
    runBtn.textContent = state.running ? 'Running' : 'Stopped';
  }
  requestAnimationFrame(frame);
}
frame();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
