
import * as THREE from 'three';
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,200);cam.position.set(0,6,14);cam.lookAt(0,0,0);
const r=new THREE.WebGLRenderer({antialias:true});r.setSize(innerWidth,innerHeight);r.setPixelRatio(Math.min(devicePixelRatio,2));document.body.appendChild(r.domElement);
addEventListener('resize',()=>{r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()});
const shapes={Galaxy:(i,n)=>{const rad=Math.pow(Math.random(),.75)*9,arm=Math.floor(Math.random()*3)*Math.PI*2/3,t=arm+rad*.7+(Math.random()-.5)*(1.3-rad*.1);return [Math.cos(t)*rad+(Math.random()-.5)*1.2,(Math.random()-.5)*(1.6-rad*.12),Math.sin(t)*rad+(Math.random()-.5)*1.2,rad/9]},
Cube:(i,n)=>{const f=Math.random()*3|0,s=Math.random()<.5?-1:1,p=[(Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2];p[f]=s;return [p[0]*5,p[1]*5,p[2]*5,Math.random()]},
Sphere:(i,n)=>{const u=Math.random()*2-1,a=Math.random()*Math.PI*2,s=Math.sqrt(1-u*u);return [s*Math.cos(a)*6,u*6,s*Math.sin(a)*6,(u+1)/2]},
Torus:(i,n)=>{const a=Math.random()*Math.PI*2,b=Math.random()*Math.PI*2;return [(6+2*Math.cos(b))*Math.cos(a),2*Math.sin(b),(6+2*Math.cos(b))*Math.sin(a),b/6.28]},
Heart:(i,n)=>{const t=Math.random()*Math.PI*2,k=Math.pow(Math.random(),.3),x=16*Math.pow(Math.sin(t),3),y=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t);const z=(Math.random()-.5)*6*k;return [x*.4*k,y*.4*k,z,k]}};
let cur='Galaxy',pts=null;const $=id=>document.getElementById(id);
function build(){if(pts){scene.remove(pts);pts.geometry.dispose()}const n=+$('cnt').value,pos=new Float32Array(n*3),col=new Float32Array(n*3),c=new THREE.Color();
 for(let i=0;i<n;i++){const p=shapes[cur](i,n);pos.set([p[0],p[1],p[2]],i*3);c.setHSL((+$('hu').value/360+p[3]*.25)%1,.85,.45+p[3]*.25);col.set([c.r,c.g,c.b],i*3)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));
 pts=new THREE.Points(g,new THREE.PointsMaterial({size:+$("sz").value*.02,vertexColors:true,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(pts);code()}
function code(){$('cv').textContent=$('cnt').value;$('code').textContent=`shape: ${cur}\nparticles: ${$('cnt').value}\nsize: ${$('sz').value}\nspin: ${$('sp').value}\nhue: ${$('hu').value}`}
for(const k of Object.keys(shapes)){const b=document.createElement('button');b.textContent=k;b.onclick=()=>{cur=k;[...$('tabs').children].forEach(x=>x.classList.toggle('on',x===b));build()};$('tabs').appendChild(b);if(k==cur)b.classList.add('on')}
['cnt','hu'].forEach(i=>$(i).oninput=build);['sz','sp'].forEach(i=>$(i).oninput=()=>{if(pts)pts.material.size=+$('sz').value*.02;code()});
$('cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText($('code').textContent);
let mx=0,my=0,drag=false,rx=.75,ry=0;addEventListener('pointerdown',e=>{drag=true;mx=e.clientX;my=e.clientY});addEventListener('pointerup',()=>drag=false);
addEventListener('pointermove',e=>{if(drag){ry+=(e.clientX-mx)*.006;rx+=(e.clientY-my)*.006;mx=e.clientX;my=e.clientY}});
addEventListener('wheel',e=>{cam.position.z=Math.max(5,Math.min(30,cam.position.z+e.deltaY*.01))});
build();const warm=+new URLSearchParams(location.search).get('warm')|0;
function tick(){ry+=+$('sp').value*.0015;pts.rotation.y=ry;pts.rotation.x=rx;r.render(scene,cam)}
for(let i=0;i<warm;i++)ry+=.01;
r.setAnimationLoop(tick);
