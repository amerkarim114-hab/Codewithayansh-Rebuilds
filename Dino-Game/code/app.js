
const cv=document.getElementById('c'),g=cv.getContext('2d'),st=document.getElementById('st');const GY=250;
let run=false,y=0,vy=0,obs=[],sp=6,score=0,T=0,over=false,bot=location.search.includes('bot');
function reset(){y=0;vy=0;obs=[];sp=6;score=0;over=false}
function start(){reset();run=true;st.style.display='none'}
function jump(){if(!run){start();return}if(y===0){vy=15}}
st.onclick=e=>{e.stopPropagation();start()};addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='ArrowUp'){e.preventDefault();jump()}});cv.addEventListener('pointerdown',jump);
function dinoDraw(x,yy,leg){g.fillStyle='#fff';g.strokeStyle='#222';g.lineWidth=3;g.beginPath();g.roundRect(x,yy-52,34,40,8);g.fill();g.stroke();
g.beginPath();g.roundRect(x+16,yy-72,34,26,8);g.fill();g.stroke();g.fillStyle='#222';g.beginPath();g.arc(x+40,yy-62,3,0,7);g.fill();
g.beginPath();g.moveTo(x,yy-40);g.lineTo(x-18,yy-30);g.lineTo(x,yy-24);g.stroke();
g.beginPath();g.moveTo(x+10,yy-12);g.lineTo(x+10,yy+(leg?0:-4));g.moveTo(x+26,yy-12);g.lineTo(x+26,yy+(leg?-4:0));g.stroke()}
function cactus(x,h){g.strokeStyle='#222';g.fillStyle='#fff';g.lineWidth=3;g.beginPath();g.roundRect(x,GY-h,16,h,7);g.fill();g.stroke();g.beginPath();g.roundRect(x-12,GY-h*.7,12,10,4);g.roundRect(x-12,GY-h*.7-18,8,26,4);g.roundRect(x+16,GY-h*.55,12,10,4);g.roundRect(x+22,GY-h*.55-16,8,24,4);g.stroke()}
function frame(){T++;g.fillStyle='#fff';g.fillRect(0,0,900,320);g.strokeStyle='#222';g.lineWidth=3;g.beginPath();g.moveTo(0,GY);g.lineTo(900,GY);g.stroke();
g.fillStyle='#bbb';for(let i=0;i<30;i++)g.fillRect((i*97+(-T*sp*.5))%900+(((i*97-T*sp*.5)%900)<0?900:0)-0,GY+10+(i%3)*14,10+i%3*6,2);
if(run){if(T%90===1||(!obs.length)&&T%40===1){if(Math.random()<.9)obs.push({x:960,h:40+Math.random()*30|0})}
if(obs.length===0||obs[obs.length-1].x<520-Math.random()*200){if(T%25===0)obs.push({x:960,h:40+(Math.random()*30|0)})}
if(bot&&obs[0]&&obs[0].x>90&&obs[0].x<190&&y===0)vy=15;
vy-=.8;y=Math.max(0,y+vy);if(y===0&&vy<0)vy=0;obs.forEach(o=>o.x-=sp);obs=obs.filter(o=>o.x>-40);sp+=.002;score+=sp*.02;
for(const o of obs){if(o.x<84&&o.x>40&&y<o.h-6){run=false;over=true;st.textContent='Game over - Restart';st.style.display='block'}}}
obs.forEach(o=>cactus(o.x,o.h));dinoDraw(60,GY-y,(T>>3)%2);g.fillStyle='#222';g.font='bold 22px monospace';g.textAlign='right';g.fillText(String(Math.floor(score)).padStart(5,'0'),880,34);
if(bot&&over)start();requestAnimationFrame(frame)}
if(bot)start();const warm=+new URLSearchParams(location.search).get('warm')|0;if(warm){const f=window.requestAnimationFrame;window.requestAnimationFrame=()=>{};for(let i=0;i<warm;i++)frame();window.requestAnimationFrame=f}frame();