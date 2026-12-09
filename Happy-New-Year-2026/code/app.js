
const num=document.getElementById('num');let ds=[];function build(){num.innerHTML='';ds=[];'2025'.split('').forEach((c,i)=>{const d=document.createElement('div');d.className='d';const s=document.createElement('span');s.innerHTML=(i==3?['5','6']:[c,c]).map(x=>`<div style="height:1.1em">${x}</div>`).join('');d.appendChild(s);num.appendChild(d);ds.push(s)})}
const cv=document.getElementById('c'),g=cv.getContext('2d');let W,H,dpr;function rs(){dpr=devicePixelRatio||1;W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)}rs();addEventListener('resize',rs);
let ps=[],t0=0,fired=0,ph=0;function boom(x,y){const h=Math.random()*360;for(let i=0;i<70;i++){const a=Math.random()*6.283,v=1+Math.random()*5;ps.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,h})}}
addEventListener('pointerdown',e=>boom(e.clientX,e.clientY));
function start(){document.body.classList.remove('pop','on');build();t0=performance.now();ph=0;fired=0;ps=[]}
function tick(now){const t=(now-t0)/1000;if(ph==0&&t>1.2){ph=1;ds[3].style.transform='translateY(-1.1em)'}if(ph==1&&t>3){ph=2;document.body.classList.add('pop')}if(ph==2&&t>3.4){ph=3;document.body.classList.add('on');for(let i=0;i<5;i++)setTimeout(()=>boom(W*(.15+Math.random()*.7),H*(.15+Math.random()*.4)),i*350)}
 if(ph==3&&t>6&&Math.random()<.03)boom(W*(.1+Math.random()*.8),H*(.1+Math.random()*.4));
 g.fillStyle='rgba(10,10,92,.25)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';ps.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.99;p.l-=.012;g.fillStyle=`hsla(${p.h},100%,65%,${Math.max(0,p.l)})`;g.fillRect(p.x,p.y,3,3)});ps=ps.filter(p=>p.l>0);g.globalCompositeOperation='source-over';requestAnimationFrame(tick)}
document.getElementById('re').onclick=start;start();requestAnimationFrame(tick);
