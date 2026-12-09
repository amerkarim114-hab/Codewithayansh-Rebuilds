
const cv=document.getElementById('cv'),g=cv.getContext('2d'),S=840,M=90,A=S-2*M;let p=[.25,.1,.25,1];
const presets={'ease':[.25,.1,.25,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1],'back':[.68,-.55,.27,1.55],'bounce-ish':[.5,1.8,.5,.6],'snap':[.9,0,.1,1]};
const pre=document.getElementById('pre');let on='ease';
for(const k in presets){const b=document.createElement('button');b.textContent=k;b.onclick=()=>{p=[...presets[k]];on=k;mark()};pre.appendChild(b)}
function mark(){[...pre.children].forEach(b=>b.classList.toggle('on',b.textContent==on));document.getElementById('val').textContent=`cubic-bezier(${p.map(v=>+v.toFixed(2)).join(', ')})`}
mark();document.getElementById('cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(document.getElementById('val').textContent);
const X=v=>M+v*A,Y=v=>S-M-v*A*0.82-A*0.09;
function bez(t,a,b){const u=1-t;return 3*u*u*t*a+3*u*t*t*b+t*t*t}
function ease(x){let lo=0,hi=1,t=x;for(let i=0;i<24;i++){t=(lo+hi)/2;if(bez(t,p[0],p[2])<x)lo=t;else hi=t}return bez(t,p[1],p[3])}
let drag=-1;
function pos(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*S/r.width,(e.clientY-r.top)*S/r.height]}
cv.onpointerdown=e=>{const[x,y]=pos(e);for(let i=0;i<2;i++){if(Math.hypot(x-X(p[i*2]),y-Y(p[i*2+1]))<40)drag=i}cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(drag<0)return;const[x,y]=pos(e);p[drag*2]=Math.max(0,Math.min(1,(x-M)/A));p[drag*2+1]=Math.max(-1,Math.min(2.5,(S-M-A*0.09-y)/(A*0.82)));on='';mark()};
cv.onpointerup=()=>drag=-1;
function draw(){g.clearRect(0,0,S,S);g.strokeStyle='#243056';g.lineWidth=2;for(let i=0;i<=10;i++){g.beginPath();g.moveTo(X(i/10),Y(-0.1));g.lineTo(X(i/10),Y(1.1));g.stroke();g.beginPath();g.moveTo(X(0),Y(i/10));g.lineTo(X(1),Y(i/10));g.stroke()}
 g.strokeStyle='#5a6aa3';g.setLineDash([10,10]);g.beginPath();g.moveTo(X(0),Y(0));g.lineTo(X(1),Y(1));g.stroke();g.setLineDash([]);
 g.strokeStyle='#ff5ea8';g.lineWidth=3;g.beginPath();g.moveTo(X(0),Y(0));g.lineTo(X(p[0]),Y(p[1]));g.moveTo(X(1),Y(1));g.lineTo(X(p[2]),Y(p[3]));g.stroke();
 g.strokeStyle='#7ef0c4';g.lineWidth=8;g.lineCap='round';g.beginPath();for(let i=0;i<=100;i++){const t=i/100,x=bez(t,p[0],p[2]),y=bez(t,p[1],p[3]);i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y))}g.stroke();
 for(let i=0;i<2;i++){g.fillStyle='#ff5ea8';g.beginPath();g.arc(X(p[i*2]),Y(p[i*2+1]),20,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=4;g.stroke()}
 const T=((performance.now()+(+new URLSearchParams(location.search).get('t')||0))%2400)/2400,k=T<.85?T/.85:1,e=ease(k);
 const w=document.querySelector('.track').clientWidth-54;document.getElementById('b1').style.transform=`translateX(${e*w}px)`;document.getElementById('b2').style.transform=`translateX(${k*w}px)`;
 const b3=document.getElementById('b3');b3.style.transform=`scale(${.4+e*1.2}) rotate(${e*180}deg)`;b3.style.opacity=Math.max(.15,Math.min(1,.3+e*.7));
 g.fillStyle='#ffb86b';g.beginPath();g.arc(X(k),Y(e),14,0,7);g.fill();
 requestAnimationFrame(draw)}draw();
