const c=document.getElementById('c'),g=c.getContext('2d');let W,H;function rs(){W=c.width=innerWidth;H=c.height=innerHeight}rs();addEventListener('resize',rs);
const N=1400,TW=12*Math.PI;let p=0;const q=new URLSearchParams(location.search);if(q.get('warm'))p=+q.get('warm');
function pt(i){const a=i/N*TW,r=Math.exp(Math.cos(a))-2*Math.cos(4*a)-Math.pow(Math.sin(a/12),5),S=Math.min(W,H)/7.5;return[W/2+S*r*Math.sin(a),H/2-S*r*Math.cos(a)+S*.2]}
function f(){g.fillStyle='rgba(0,0,0,1)';g.fillRect(0,0,W,H);const n=Math.min(N,Math.floor(p));g.lineWidth=2.2;g.shadowBlur=12;
for(let i=1;i<=n;i++){const a=pt(i-1),b=pt(i);g.strokeStyle='hsl('+(i/N*360)+',100%,60%)';g.shadowColor=g.strokeStyle;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();if(i%7==0){g.fillStyle='#fff';g.beginPath();g.arc(b[0],b[1],2.5,0,7);g.fill()}}
if(n>0&&n<N){const h=pt(n);g.shadowBlur=24;g.shadowColor='#fff';g.fillStyle='#fff';g.beginPath();g.arc(h[0],h[1],6,0,7);g.fill()}
p+=n>=N?0:5;if(p>N+240)p=0;requestAnimationFrame(f)}f();