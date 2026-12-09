
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let rot=0,vel=.012,drag=null;addEventListener('pointerdown',e=>drag=e.clientX);addEventListener('pointermove',e=>{if(drag!=null){vel=(e.clientX-drag)*.0008;drag=e.clientX}});addEventListener('pointerup',()=>{drag=null});
const pts=[];for(let i=0;i<220;i++){const t=i/220*Math.PI*2;pts.push([16*Math.sin(t)**3,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))])}
const LAY=26;function frame(){g.fillStyle='#000';g.fillRect(0,0,W,H);if(drag==null)vel+=(.012-vel)*.02;rot+=vel;const s=Math.min(W,H)/40,cx=W/2,cy=H/2+s*1.5,dep=s*.9;
 const cs=Math.cos(rot),sn=Math.sin(rot);
 for(let l=0;l<LAY;l++){const z=(l/(LAY-1)-.5)*2*dep;g.beginPath();pts.forEach((p,i)=>{const x=p[0]*s*cs-z*sn,zz=p[0]*s*sn+z*cs,per=1+zz/(s*60);const X=cx+x*per,Y=cy+p[1]*s*per;i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();const sh=Math.round(150+60*Math.cos(rot*1+l*.1));g.strokeStyle=`rgb(${sh+60},${Math.round(sh*.5)},${Math.round(sh*.75)})`;g.lineWidth=2.2;g.stroke()}
 requestAnimationFrame(frame)}
const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){rot=warm*.012}frame();
