
const cols=['#c98f86','#a56a62','#e7b3a8'],S=document.getElementById('cd');let out=0;
function build(){S.innerHTML='';out=0;S.classList.remove('out');[[0,284,220],[1,238,200],[2,192,180]].forEach((a,i)=>{const d=document.createElement('div');d.className='p';d.style.cssText=`top:${a[1]}px;width:${a[2]}px;margin-left:${-a[2]/2}px;background:${['#b9777a','#9c5f63','#d9a09b'][i]};animation-delay:${i*.6}s`;S.appendChild(d)});
 for(let i=0;i<5;i++){const x=170-85+i*42.5;const c=document.createElement('div');c.className='cn';c.style.cssText=`left:${x}px;top:148px;animation-delay:${2.2+i*.2}s`;c.innerHTML='<div class="fl"></div>';c.onclick=()=>{c.classList.add('out');if(++out==5)conf()};S.appendChild(c)}}
function conf(){for(let i=0;i<60;i++){const e=document.createElement('i');e.className='cf';e.style.cssText=`left:${Math.random()*100}vw;background:hsl(${Math.random()*360} 90% 65%);animation-delay:${Math.random()}s`;document.body.appendChild(e);setTimeout(()=>e.remove(),4200)}}
build();const t=document.getElementById('t'),n=document.getElementById('n');
document.getElementById('re').onclick=()=>{[t,n].forEach(e=>{e.style.animation='none';e.offsetWidth;e.style.animation=''});build()};
