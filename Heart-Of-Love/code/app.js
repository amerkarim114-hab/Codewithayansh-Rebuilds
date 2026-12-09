
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H;function rs(){const r=cv.getBoundingClientRect();W=cv.width=r.width;H=cv.height=r.height}rs();addEventListener('resize',rs);
const rows=[[2,2],[1,3],[1,4],[1,5],[1,5],[1,5],[2,4],[3,3],[4,2],[5,1]];// heart pattern as widths
const pat=[".##.##.","#######","#######","#######",".#####.","..###..","...#..."];
const cells=[];pat.forEach((r,y)=>[...r].forEach((c,x)=>{if(c=='#')cells.push([x,y])}));
let t0=performance.now(),placed=0;
function man(x,y,s,arm){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle='#333';g.lineWidth=2.4;g.fillStyle='#fff';g.lineCap='round';
 g.beginPath();g.ellipse(0,-6,15,14,0,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(0,26,18,24,0,0,7);g.fill();g.stroke();
 g.fillStyle='#333';g.beginPath();g.arc(-5,-8,1.8,0,7);g.arc(5,-8,1.8,0,7);g.fill();g.beginPath();g.arc(0,-2,4,.2,2.9);g.stroke();
 g.beginPath();g.moveTo(16,18);g.lineTo(34+arm*8,6-arm*10);g.stroke();g.fillStyle='#e8a5b4';g.beginPath();g.arc(38+arm*8,3-arm*10,5,0,7);g.fill();g.restore()}
function frame(now){const t=(now-t0)/1000;g.clearRect(0,0,W,H);const cs=Math.min(W,H)/11,ox=W*.58-cs*3.5,oy=H*.14;
 placed=Math.min(cells.length,Math.floor(Math.max(0,t-.8)*7));
 man(W*.2,H*.62,Math.min(W,H)/260,Math.sin(t*6)*.5+.5);
 for(let i=0;i<placed;i++){const [x,y]=cells[i],age=Math.min(1,(t-.8-i/7)*4);const px=ox+x*cs,py=oy+y*cs*.95;g.save();g.translate(px+cs/2,py+cs/2);g.scale(.4+.6*age,.4+.6*age);g.fillStyle='#c4143a';g.beginPath();const r=cs*.4;g.moveTo(0,r*.8);g.bezierCurveTo(-r*1.4,-r*.2,-r*.6,-r*1.1,0,-r*.4);g.bezierCurveTo(r*.6,-r*1.1,r*1.4,-r*.2,0,r*.8);g.fill();g.restore()}
 const tt=t-.8-cells.length/7;if(tt>0){g.globalAlpha=Math.min(1,tt);g.fillStyle='#e0426b';g.font=`italic ${Math.min(W,H)/9}px "Brush Script MT",Georgia,cursive`;g.textAlign='center';g.fillText('I Love You',W*.62,H*.92);g.globalAlpha=1}
 requestAnimationFrame(frame)}
document.getElementById('re').onclick=()=>{t0=performance.now()};const w=+new URLSearchParams(location.search).get('t');if(w)t0-=w*1000;requestAnimationFrame(frame);
