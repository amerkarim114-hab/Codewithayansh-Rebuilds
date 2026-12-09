const $=i=>document.getElementById(i);let n=0;const L=["Wrong button!","Nope!","Try again","Too slow","Never!","Oops!"];
function heart(x,y){const h=document.createElement('div');h.className='h';h.textContent='\u2665';h.style.left=x+'px';h.style.top=y+'px';document.body.appendChild(h);setTimeout(()=>h.remove(),2000)}
setInterval(()=>{if($('st').style.display!='none')heart(Math.random()*innerWidth,innerHeight)},400);
function go(){$('env').style.transform='rotate(-15deg) scale(1.2)';setTimeout(()=>{$('st').style.display='none';$('win').style.display='block'},800)}
$('bow').onclick=go;setTimeout(go,4000);
$('no').addEventListener('mouseenter',()=>{$('no').style.left=Math.random()*200+'px';$('no').style.top=150+Math.random()*180+'px';$('no').textContent=L[n++%6];$('yes').style.transform='scale('+(1+n*.08)+')'});
$('yes').onclick=()=>{$('q').textContent='Every day with you is my favorite day. Here is the forever I will give you.';$('no').style.display='none';$('yes').style.display='none';for(let i=0;i<40;i++)setTimeout(()=>heart(innerWidth/2+(Math.random()-.5)*300,innerHeight/2+100),i*40)};
