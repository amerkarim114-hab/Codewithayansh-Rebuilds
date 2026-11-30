// Morphing particles to text: a sphere of particles that flies into any word you type.
// Three.js draws the points, GSAP animates their positions.
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
camera.position.z = 14;

const COUNT = 9000;
const geometry = new THREE.BufferGeometry();
const positions = new Float32Array(COUNT * 3);
const colors = new Float32Array(COUNT * 3);
geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
const material = new THREE.PointsMaterial({ size: 0.04, vertexColors: true, transparent: true, opacity: 0.65, depthWrite: false });
const particles = new THREE.Points(geometry, material);
scene.add(particles);

function circlePoints() {
  const out = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const u = Math.random(), v = Math.random();
    const theta = 2 * Math.PI * u, phi = Math.acos(2 * v - 1), r = 3.2;
    out[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    out[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    out[i * 3 + 2] = r * Math.cos(phi);
  }
  return out;
}

function createTextPoints(text) {
  const c = document.createElement("canvas");
  const w = 1024, h = 256;
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.textAlign = "center"; g.textBaseline = "middle";
  let size = 200;
  g.font = `800 ${size}px Arial`;
  while (g.measureText(text).width > w - 40 && size > 30) { size -= 6; g.font = `800 ${size}px Arial`; }
  g.fillText(text, w / 2, h / 2);
  const data = g.getImageData(0, 0, w, h).data;
  const pts = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) {
    if (data[(y * w + x) * 4 + 3] > 128) pts.push([(x - w / 2) / 80, -(y - h / 2) / 80]);
  }
  const out = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const p = pts.length ? pts[Math.floor(Math.random() * pts.length)] : [0, 0];
    out[i * 3] = p[0] + (Math.random() - 0.5) * 0.04;
    out[i * 3 + 1] = p[1] + (Math.random() - 0.5) * 0.04;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
  }
  return out;
}

function paint(mix) {
  // violet to cyan gradient, shifted by x position
  for (let i = 0; i < COUNT; i++) {
    const x = positions[i * 3];
    const t = Math.min(1, Math.max(0, (x + 6) / 12));
    colors[i * 3] = (0.45 + 0.1 * t) * (1 - mix) + (0.55 - 0.3 * t) * mix;
    colors[i * 3 + 1] = (0.4 + 0.1 * t) * (1 - mix) + (0.45 + 0.4 * t) * mix;
    colors[i * 3 + 2] = 0.95;
  }
  geometry.attributes.color.needsUpdate = true;
}

let spin = true;
const state = { mix: 0 };
function morphToCircle() {
  const target = circlePoints();
  spin = true;
  gsap.to(state, { mix: 0, duration: 2 });
  tween(target);
}
function morphToText(text) {
  const textPoints = createTextPoints(text);
  spin = false;
  gsap.to(particles.rotation, { x: 0, y: 0, duration: 1.2, ease: "power2.inOut" });
  gsap.to(state, { mix: 1, duration: 2 });
  tween(textPoints);
  setTimeout(() => { morphToCircle(); }, 4000);
}
// Same idea as the reel: loop over the position array and tween each coordinate.
function tween(target) {
  const from = Float32Array.from(positions);
  const k = { t: 0 };
  gsap.to(k, {
    t: 1, duration: 2, ease: "power2.inOut",
    onUpdate: () => {
      for (let i = 0; i < positions.length; i++) positions[i] = from[i] + (target[i] - from[i]) * k.t;
      geometry.attributes.position.needsUpdate = true;
    }
  });
}

positions.set(circlePoints());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

// Mouse / touch: the whole cloud tilts toward the pointer, and dragging spins the sphere.
const pointer = { x: 0, y: 0, down: false, lx: 0, ly: 0 };
addEventListener("pointermove", (e) => {
  pointer.x = (e.clientX / innerWidth - 0.5) * 2; pointer.y = (e.clientY / innerHeight - 0.5) * 2;
  if (pointer.down && spin) { particles.rotation.y += (e.clientX - pointer.lx) * 0.01; particles.rotation.x += (e.clientY - pointer.ly) * 0.01; }
  pointer.lx = e.clientX; pointer.ly = e.clientY;
});
addEventListener("pointerdown", (e) => { pointer.down = true; pointer.lx = e.clientX; pointer.ly = e.clientY; });
addEventListener("pointerup", () => { pointer.down = false; });
function loop() {
  camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.05;
  camera.position.y += (-pointer.y * 0.8 - camera.position.y) * 0.05;
  camera.lookAt(0, 0, 0);
  if (spin) { particles.rotation.y += 0.004; particles.rotation.x += 0.0015; }
  paint(state.mix);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
loop();

document.getElementById("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const v = document.getElementById("text").value.trim();
  if (v) morphToText(v);
});
// Greeting so the page shows the effect on first load.
setTimeout(() => morphToText("Amer Karim"), 1200);
