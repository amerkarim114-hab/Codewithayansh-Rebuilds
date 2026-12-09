
const c=document.getElementById('c'),g=c.getContext('2d');g.imageSmoothingEnabled=false;const GY=210,LW=3000;
const K={};addEventListener('keydown',e=>{K[e.key]=1;if([' ','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault()});addEventListener('keyup',e=>K[e.key]=0);
const tb=(id,k)=>{const b=document.getElementById(id);b.onpointerdown=()=>K[k]=1;b.onpointerup=b.onpointerleave=()=>K[k]=0};tb('bl','ArrowLeft');tb('br','ArrowRight');tb('bj',' ');
let P,gob,blocks,coins,pipes,plats,cam,state='menu',coin=0,score=0,lives=3,t=0,clouds=[];
function init(){P={x:40,y:GY-24,vx:0,vy:0,w:16,h:24,on:0,dir:1};cam=0;
 pipes=[[300,34],[560,48],[900,34],[1400,48],[1900,34],[2300,48]].map(a=>({x:a[0],h:a[1],w:32}));
 plats=[[180,150,4],[420,140,3],[700,150,5],[1050,140,4],[1250,150,3],[1600,140,5],[2000,150,4],[2450,140,5]].map(a=>({x:a[0],y:a[1],n:a[2]}));
 blocks=[[200,100],[216,100],[440,92],[760,100],[1100,92],[1650,92],[2050,100]].map(a=>({x:a[0],y:a[1],hit:0,b:0}));
 coins=[];for(let i=0;i<36;i++)coins.push({x:120+i*76+(i%3)*10,y:120+Math.sin(i)*34,got:0});
 gob=[];for(let i=0;i<16;i++)gob.push({x:360+i*170+(i%2)*40,y:GY-16,vx:-.5,dead:0});
 clouds=[];for(let i=0;i<14;i++)clouds.push({x:i*230,y:20+(i*37%60)})}
function solids(){const s=[];pipes.forEach(p=>s.push({x:p.x,y:GY-p.h,w:p.w,h:p.h}));plats.forEach(p=>s.push({x:p.x,y:p.y,w:p.n*16,h:16}));blocks.forEach(b=>s.push({x:b.x,y:b.y,w:16,h:16,b}));return s}
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function die(){lives--;document.getElementById('li').textContent=lives;if(lives<=0){state='over';show('GAME OVER');lives=3;coin=0;score=0;document.getElementById('li').textContent=3}else{P.x=Math.max(40,P.x-200);P.y=40;P.vy=0}}
function show(t){document.getElementById('ot').textContent=t;document.getElementById('go').textContent='START';document.getElementById('ov').style.display='flex'}
document.getElementById('go').onclick=()=>{init();coin=0;score=0;upd();state='play';document.getElementById('ov').style.display='none'};
function upd(){document.getElementById('co').textContent=coin;document.getElementById('sc').textContent=score}
function step(){t++;if(state!=='play')return;
 const l=K.ArrowLeft||K.a,r=K.ArrowRight||K.d,j=K[' ']||K.ArrowUp||K.w;
 if(l){P.vx=Math.max(-2.2,P.vx-.25);P.dir=-1}else if(r){P.vx=Math.min(2.2,P.vx+.25);P.dir=1}else P.vx*=.8;
 if(j&&P.on){P.vy=-6.2;P.on=0}P.vy+=.3;
 const S=solids();P.x+=P.vx;P.x=Math.max(0,Math.min(LW,P.x));S.forEach(s=>{if(hit(P,s)){P.x=P.vx>0?s.x-P.w:s.x+s.w;P.vx=0}});
 P.y+=P.vy;P.on=0;S.forEach(s=>{if(hit(P,s)){if(P.vy>0){P.y=s.y-P.h;P.vy=0;P.on=1}else{P.y=s.y+s.h;P.vy=1;if(s.b&&!s.b.hit){s.b.hit=1;s.b.b=8;coin++;score+=100;upd()}}}});
 if(P.y+P.h>=GY){P.y=GY-P.h;P.vy=0;P.on=1}
 blocks.forEach(b=>{if(b.b>0)b.b--});
 coins.forEach(k=>{if(!k.got&&Math.abs(k.x-P.x-8)<12&&Math.abs(k.y-P.y-12)<16){k.got=1;coin++;score+=50;upd()}});
 gob.forEach(e=>{if(e.dead)return;e.x+=e.vx;if(pipes.some(p=>e.x<p.x+p.w&&e.x+16>p.x))e.vx*=-1,e.x+=e.vx*3;
  if(hit(P,{x:e.x,y:e.y,w:16,h:16})){if(P.vy>0&&P.y+P.h-e.y<14){e.dead=20;P.vy=-4.5;score+=200;upd()}else die()}});
 if(P.x>LW-60){state='win';show('YOU WIN!');}
 cam=Math.max(0,Math.min(LW-500,P.x-200))}
function brick(x,y,w){g.fillStyle='#c84c0c';g.fillRect(x,y,w,16);g.fillStyle='#000';for(let i=0;i<w;i+=16){g.fillRect(x+i,y,1,16);}g.fillRect(x,y+8,w,1);g.fillRect(x,y,w,1);g.fillRect(x,y+15,w,1)}
function draw(){g.fillStyle='#5c94fc';g.fillRect(0,0,500,250);g.save();g.translate(-Math.floor(cam),0);
 clouds.forEach(k=>{g.fillStyle='#fff';const x=k.x;g.fillRect(x,k.y+8,40,12);g.fillRect(x+8,k.y,24,12);g.fillRect(x+4,k.y+4,32,16)});
 for(let i=0;i<LW;i+=320){g.fillStyle='#00a800';g.beginPath();g.moveTo(i+60,GY);g.quadraticCurveTo(i+110,GY-70,i+170,GY);g.fill()}
 g.fillStyle='#c84c0c';g.fillRect(0,GY,LW+100,40);g.fillStyle='#000';for(let i=0;i<LW;i+=16)g.fillRect(i,GY,1,40);g.fillRect(0,GY+16,LW+100,1);g.fillRect(0,GY+32,LW+100,1);
 pipes.forEach(p=>{const y=GY-p.h;g.fillStyle='#00a800';g.fillRect(p.x+2,y+10,p.w-4,p.h-10);g.fillRect(p.x,y,p.w,12);g.fillStyle='#064';g.fillRect(p.x+p.w-6,y,4,p.h);g.fillStyle='#8f8';g.fillRect(p.x+4,y+2,4,p.h-4)});
 plats.forEach(p=>brick(p.x,p.y,p.n*16));
 blocks.forEach(b=>{const y=b.y-(b.b>0?4:0);g.fillStyle=b.hit?'#8a6a3a':'#fc9838';g.fillRect(b.x,y,16,16);g.fillStyle='#000';g.fillRect(b.x,y,16,1);g.fillRect(b.x,y+15,16,1);if(!b.hit){g.fillStyle='#fff';g.font='bold 12px monospace';g.fillText('?',b.x+4,y+13)}});
 coins.forEach(k=>{if(k.got)return;const w=Math.abs(Math.sin((t+k.x)/10))*8+2;g.fillStyle='#fc0';g.fillRect(k.x-w/2+4,k.y,w,12)});
 gob.forEach(e=>{if(e.dead>1){e.dead--;g.fillStyle='#8b4513';g.fillRect(e.x,e.y+12,16,4);return}if(e.dead)return;g.fillStyle='#a05020';g.beginPath();g.arc(e.x+8,e.y+8,8,Math.PI,0);g.fill();g.fillRect(e.x,e.y+7,16,5);g.fillStyle='#fff';g.fillRect(e.x+3,e.y+5,4,4);g.fillRect(e.x+9,e.y+5,4,4);g.fillStyle='#000';g.fillRect(e.x+4,e.y+6,2,3);g.fillRect(e.x+10,e.y+6,2,3);g.fillStyle='#000';const f=Math.floor(t/10)%2;g.fillRect(e.x+(f?0:3),e.y+13,5,3);g.fillRect(e.x+(f?11:8),e.y+13,5,3)});
 // flag
 g.fillStyle='#fff';g.fillRect(LW-30,GY-120,3,120);g.fillStyle='#0a0';g.fillRect(LW-27,GY-118,22,14);
 // mario
 if(P){g.save();g.translate(P.x+8,P.y);if(P.dir<0)g.scale(-1,1);const w=Math.abs(P.vx)>.3&&P.on?Math.floor(t/5)%2:0;
  g.fillStyle='#e4201b';g.fillRect(-8,0,16,4);g.fillRect(-4,-3,12,4);g.fillStyle='#ffb27a';g.fillRect(-6,4,12,7);g.fillStyle='#6b3a14';g.fillRect(-6,4,3,3);g.fillRect(2,7,6,2);g.fillStyle='#000';g.fillRect(3,5,2,2);
  g.fillStyle='#e4201b';g.fillRect(-6,11,12,6);g.fillStyle='#2038ec';g.fillRect(-6,14,12,6);g.fillStyle='#ffb27a';g.fillRect(-9,12,3,4);g.fillRect(6,12,3,4);
  g.fillStyle='#6b3a14';if(!P.on){g.fillRect(-8,20,6,4);g.fillRect(3,19,6,4)}else{g.fillRect(-8+w*2,20,6,4);g.fillRect(3-w*2,20,6,4)}g.restore()}
 g.restore()}
function loop(){step();draw();requestAnimationFrame(loop)}
init();const q=new URLSearchParams(location.search).get('demo');if(q){state='play';document.getElementById('ov').style.display='none';P.x=250;K.ArrowRight=1;for(let i=0;i<70;i++){if(i%40==10)K[' ']=1;else K[' ']=0;step()}K.ArrowRight=0;K[' ']=0;}
loop();
