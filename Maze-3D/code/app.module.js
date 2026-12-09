
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/* ---------------- i18n ---------------- */
const DICT = {
  en:{
    brand:'LABYRINTH', tagline:'A 3D maze · Amer Karim',
    panelTitle:'The maze', panelSub:'Carved by recursive backtracking on a grid of cells, then built in 3D with a wall on every edge the carve never crossed. A perfect maze: exactly one path between any two cells, and no loops.',
    size:'Size', height:'Wall height', seed:'Seed',
    solve:'Solve', walk:'Walk it', spin:'Rotate', newMaze:'New maze', save:'Save image',
    statCells:'cells', statWalls:'walls', statPath:'path', statFps:'fps',
    aboutTitle:'How the maze is carved',
    aboutP1:'Start with every cell walled off. Pick a cell, mark it visited, and walk to a random unvisited neighbour, knocking down the wall between the two and moving on. When a cell has no unvisited neighbours left, step back until one does. That is recursive backtracking, and it produces long winding corridors rather than the short dead ends of a random walk.',
    aboutP2:'Because every cell is visited exactly once and exactly one wall is removed each time a new cell is entered, the result has cells minus one openings: a tree. A tree has exactly one path between any two cells and no loops, which is what makes the maze perfect.',
    aboutP3:'The solve is a breadth-first search from the entrance, which finds the shortest path through the corridors. The walk mode flies the camera down that path so you can see the maze from the inside, at eye height.',
    math:'The algorithm', close:'Close', saved:'Image saved', newOne:'New maze',
    fbTitle:'This needs WebGL', fbText:'Your browser could not start a 3D context. Try a recent Chrome, Firefox, Safari or Edge with hardware acceleration on.'
  },
  ar:{
    brand:'متاهة', tagline:'متاهة ثلاثية الأبعاد · عامر كريم',
    panelTitle:'المتاهة', panelSub:'محفورة بالتراجع العودي على شبكة خلايا، وبعدين مبنية بثلاثة أبعاد بحيطة على كل حرف الحفر ما عداهوش. متاهة كاملة: مسار واحد بس بين أي خليتين، ومفيش حلقات مقفولة.',
    size:'الحجم', height:'ارتفاع الحيطة', seed:'البذرة',
    solve:'حلّها', walk:'امشي فيها', spin:'دوران', newMaze:'متاهة جديدة', save:'حفظ صورة',
    statCells:'خلايا', statWalls:'حيطان', statPath:'المسار', statFps:'إطار/ث',
    aboutTitle:'المتاهة بتتحفر إزاي',
    aboutP1:'ابدأ وكل خلية مسدودة بحيطان. اختار خلية، علّمها إنها اتزارت، وامشي لخلية مجاورة ما اتزارتش، هد الحيطة اللي بينهم وكمّل. لما تخلص الجيران، ارجع لورا لحد ما تلاقي خلية ليها جار جديد. ده اسمه التراجع العودي، وبيطلع ممرات طويلة متعرجة مش نهايات قصيرة زي المشي العشوائي.',
    aboutP2:'علشان كل خلية بتتزار مرة واحدة بس وحيطة واحدة بتتهد كل مرة تدخل خلية جديدة، الناتج فيه عدد خلايا ناقص واحد فتحة: شجرة. والشجرة ليها مسار واحد بس بين أي خليتين ومفيش فيها حلقات، وده اللي بيخلي المتاهة كاملة.',
    aboutP3:'الحل بحث بالعرض من المدخل، وده بيلاقي أقصر مسار في الممرات. وضع المشي بيطير الكاميرا على المسار ده علشان تشوف المتاهة من جوه على ارتفاع العين.',
    math:'الخوارزمية', close:'إغلاق', saved:'تم حفظ الصورة', newOne:'متاهة جديدة',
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
  try{ localStorage.setItem('labyrinth.lang', lang); }catch(e){}
}
function applyTheme(next){
  document.documentElement.setAttribute('data-theme', next);
  try{ localStorage.setItem('labyrinth.theme', next); }catch(e){}
}

/* ==MAZE CORE== */
/* Maze generation and solving, dependency free, so it can be tested in node. */
const MAZE = (() => {
  function makeRng(seed){
    let s = (seed >>> 0) || 1;
    return function(){
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }

  /* walls[i] is a 4-bit mask: 1 north, 2 east, 4 south, 8 west. Set means walled. */
  function carve(n, seed){
    const rng = makeRng(seed);
    const walls = new Uint8Array(n*n).fill(15);
    const seen = new Uint8Array(n*n);
    const stack = [];
    const idx = (x,y) => y*n + x;
    let cx = 0, cy = 0;
    seen[idx(cx,cy)] = 1;
    let visited = 1;
    const DIRS = [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];  // dx,dy,wall,opposite
    while(visited < n*n){
      const options = [];
      for(const d of DIRS){
        const nx = cx + d[0], ny = cy + d[1];
        if(nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        if(seen[idx(nx,ny)]) continue;
        options.push([nx, ny, d[2], d[3]]);
      }
      if(options.length){
        const pick = options[Math.floor(rng()*options.length)];
        walls[idx(cx,cy)] &= ~pick[2];
        walls[idx(pick[0],pick[1])] &= ~pick[3];
        stack.push([cx,cy]);
        cx = pick[0]; cy = pick[1];
        seen[idx(cx,cy)] = 1;
        visited++;
      } else if(stack.length){
        const back = stack.pop();
        cx = back[0]; cy = back[1];
      } else break;
    }
    return {n, walls};
  }

  /* breadth-first solve from (0,0) to (n-1,n-1) */
  function solve(maze){
    const {n, walls} = maze;
    const idx = (x,y) => y*n + x;
    const prev = new Int32Array(n*n).fill(-1);
    const seen = new Uint8Array(n*n);
    const q = [0];
    seen[0] = 1;
    const DIRS = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
    while(q.length){
      const cur = q.shift();
      const x = cur % n, y = (cur - x)/n;
      if(cur === n*n-1) break;
      for(const d of DIRS){
        if(walls[cur] & d[2]) continue;      // walled
        const nx = x + d[0], ny = y + d[1];
        if(nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const ni = idx(nx,ny);
        if(seen[ni]) continue;
        seen[ni] = 1;
        prev[ni] = cur;
        q.push(ni);
      }
    }
    const path = [];
    let cur = n*n-1;
    if(!seen[cur]) return path;
    while(cur !== -1){ path.push(cur); cur = prev[cur]; }
    return path.reverse();
  }

  /* counts used by the readouts, and by the tests */
  function openEdges(maze){
    const {n, walls} = maze;
    let open = 0;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const i = y*n + x;
      if(x < n-1 && !(walls[i] & 2)) open++;
      if(y < n-1 && !(walls[i] & 4)) open++;
    }
    return open;
  }
  function wallSegments(maze){
    const {n, walls} = maze;
    let count = 0;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){
      const i = y*n + x;
      if(walls[i] & 1) count++;
      if(walls[i] & 8) count++;
      if(y === n-1 && (walls[i] & 4)) count++;
      if(x === n-1 && (walls[i] & 2)) count++;
    }
    return count;
  }
  /* every cell reachable from the entrance? */
  function connected(maze){
    const {n, walls} = maze;
    const seen = new Uint8Array(n*n);
    const stack = [0];
    seen[0] = 1;
    let count = 1;
    const DIRS = [[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]];
    while(stack.length){
      const cur = stack.pop();
      const x = cur % n, y = (cur - x)/n;
      for(const d of DIRS){
        if(walls[cur] & d[2]) continue;
        const nx = x + d[0], ny = y + d[1];
        if(nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const ni = y*n + x + d[0] + d[1]*n;
        if(seen[ni]) continue;
        seen[ni] = 1; count++;
        stack.push(ni);
      }
    }
    return count === n*n;
  }
  return { carve, solve, openEdges, wallSegments, connected, makeRng };
})();
/* ==END MAZE CORE== */

/* ---------------- state ---------------- */
const state = { n:18, height:1, seed:7, solve:false, walk:false, spin:true };
let maze = MAZE.carve(state.n, state.seed);
let path = MAZE.solve(maze);

/* ---------------- scene ---------------- */
const canvas = document.getElementById('stage');
let renderer;
try{ renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, preserveDrawingBuffer:true, powerPreference:'high-performance'}); }
catch(e){ document.getElementById('fallback').classList.add('on'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, innerWidth/innerHeight, 0.05, 400);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.autoRotate = true; controls.autoRotateSpeed = .4;

scene.add(new THREE.AmbientLight(0xffffff, .55));
const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(12, 26, 10); scene.add(key);
const rim = new THREE.DirectionalLight(0x22d3ee, .8); rim.position.set(-14, 8, -12); scene.add(rim);

const root = new THREE.Group();
scene.add(root);

const CELL = 1.6;
const wallMat = new THREE.MeshStandardMaterial({color:0x8fa3b8, roughness:.72, metalness:.12});
const floorMat = new THREE.MeshStandardMaterial({color:0x12212e, roughness:.9, metalness:.05});
const pathMat = new THREE.MeshStandardMaterial({color:0xa3e635, emissive:0x3f6212, roughness:.4, metalness:.1});
const endMat = new THREE.MeshStandardMaterial({color:0x22d3ee, emissive:0x0e7490, roughness:.35, metalness:.2});

let mazeGroup = new THREE.Group();
root.add(mazeGroup);
let pathGroup = new THREE.Group();
root.add(pathGroup);

const boxGeo = new THREE.BoxGeometry(1, 1, 1);

function clearGroup(g){
  g.traverse(o => { if(o.isMesh && o.geometry !== boxGeo) o.geometry.dispose(); });
  while(g.children.length) g.remove(g.children[0]);
}

function build(){
  clearGroup(mazeGroup);
  clearGroup(pathGroup);
  const {n, walls} = maze;
  const off = (n*CELL)/2;

  // floor
  const floor = new THREE.Mesh(new THREE.BoxGeometry(n*CELL, 0.2, n*CELL), floorMat);
  floor.position.set(0, -0.1, 0);
  mazeGroup.add(floor);

  // walls, one thin box per walled edge
  const t = 0.14, h = state.height;
  const addWall = (x, z, w, d) => {
    const m = new THREE.Mesh(boxGeo, wallMat);
    m.scale.set(w, h, d);
    m.position.set(x, h/2, z);
    mazeGroup.add(m);
  };
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const i = y*n + x;
    const cx = x*CELL - off + CELL/2;
    const cz = y*CELL - off + CELL/2;
    if(walls[i] & 1) addWall(cx, cz - CELL/2, CELL, t);
    if(walls[i] & 8) addWall(cx - CELL/2, cz, t, CELL);
    if(y === n-1 && (walls[i] & 4)) addWall(cx, cz + CELL/2, CELL, t);
    if(x === n-1 && (walls[i] & 2)) addWall(cx + CELL/2, cz, t, CELL);
  }

  // the solved path, drawn as a low glowing ribbon of tiles
  if(state.solve && path.length){
    for(let k=0;k<path.length;k++){
      const i = path[k];
      const x = (i % n), y = Math.floor(i/n);
      const tile = new THREE.Mesh(boxGeo, pathMat);
      tile.scale.set(CELL*0.42, 0.06, CELL*0.42);
      tile.position.set(x*CELL - off + CELL/2, 0.06, y*CELL - off + CELL/2);
      pathGroup.add(tile);
    }
    // start and end markers
    const start = new THREE.Mesh(new THREE.SphereGeometry(CELL*0.16, 16, 12), endMat);
    start.position.set(-off + CELL/2, 0.24, -off + CELL/2);
    pathGroup.add(start);
    const end = new THREE.Mesh(new THREE.SphereGeometry(CELL*0.16, 16, 12), endMat);
    end.position.set(off - CELL/2, 0.24, off - CELL/2);
    pathGroup.add(end);
  }

  // frame the camera on the whole board
  const span = n*CELL;
  if(!state.walk){
    controls.autoRotate = state.spin;
    camera.position.set(span*0.72, span*0.86, span*0.96);
    controls.target.set(0, 0, 0);
    camera.fov = 52; camera.updateProjectionMatrix();
  }

  document.getElementById('stCells').textContent = n*n;
  document.getElementById('stWalls').textContent = MAZE.wallSegments(maze);
  document.getElementById('stPath').textContent = path.length ? path.length : '—';
}

/* ---------------- walk mode ---------------- */
let walkT = 0;
function walkStep(dt){
  if(!path.length) return;
  const {n} = maze;
  const off = (n*CELL)/2;
  walkT += dt * 0.9;
  const total = path.length - 1;
  if(total < 1) return;
  const f = Math.min(total, walkT % (total + 6));
  const k = Math.floor(f);
  const frac = f - k;
  const iA = path[Math.min(k, total)];
  const iB = path[Math.min(k+1, total)];
  const ax = (iA % n)*CELL - off + CELL/2, az = Math.floor(iA/n)*CELL - off + CELL/2;
  const bx = (iB % n)*CELL - off + CELL/2, bz = Math.floor(iB/n)*CELL - off + CELL/2;
  const px = ax + (bx-ax)*frac, pz = az + (bz-az)*frac;
  const eye = Math.min(1.05, state.height*0.62);
  camera.position.set(px, eye, pz);
  const look = new THREE.Vector3(bx, eye, bz);
  camera.lookAt(look);
}

/* ---------------- ui ---------------- */
const $ = id => document.getElementById(id);
function toast(msg){
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t); el._t = setTimeout(()=>el.classList.remove('show'), 1600);
}
function rebuild(){
  maze = MAZE.carve(state.n, state.seed);
  path = MAZE.solve(maze);
  build();
}

$('rngSize').addEventListener('input', e => { state.n = +e.target.value; $('outSize').textContent = state.n; rebuild(); });
$('rngH').addEventListener('input', e => { state.height = +e.target.value; $('outH').textContent = state.height.toFixed(2); build(); });
$('rngSeed').addEventListener('input', e => { state.seed = +e.target.value; $('outSeed').textContent = state.seed; rebuild(); });
$('btnSolve').addEventListener('click', e => {
  state.solve = !state.solve;
  e.currentTarget.setAttribute('aria-pressed', String(state.solve));
  build();
});
$('btnWalk').addEventListener('click', e => {
  state.walk = !state.walk;
  e.currentTarget.setAttribute('aria-pressed', String(state.walk));
  controls.enabled = !state.walk;
  controls.autoRotate = state.walk ? false : state.spin;
  if(state.walk){
    state.solve = true; $('btnSolve').setAttribute('aria-pressed','true');
    walkT = 0;
    build();
    camera.fov = 70; camera.updateProjectionMatrix();
  } else {
    camera.fov = 52; camera.updateProjectionMatrix();
    build();
  }
});
$('btnSpin').addEventListener('click', e => {
  state.spin = !state.spin;
  controls.autoRotate = state.spin && !state.walk;
  e.currentTarget.setAttribute('aria-pressed', String(state.spin));
});
$('btnNew').addEventListener('click', () => {
  state.seed = (state.seed * 7919 + 13) % 999 + 1;
  $('rngSeed').value = state.seed; $('outSeed').textContent = state.seed;
  rebuild();
  toast(t('newOne'));
});
$('btnShot').addEventListener('click', () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'labyrinth-amer-karim.png';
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
  const dt = Math.min(0.05, (now-last)/1000); last = now;
  fpsAcc += dt; fpsN++;
  if(fpsAcc > 0.4){ fps = fpsN/fpsAcc; fpsAcc = 0; fpsN = 0; }
  if(state.walk) walkStep(dt);
  else controls.update();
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
  const sl = localStorage.getItem('labyrinth.lang'); if(sl) applyLang(sl);
  const th = localStorage.getItem('labyrinth.theme'); if(th) applyTheme(th);
}catch(e){}
build();
requestAnimationFrame(frame);
