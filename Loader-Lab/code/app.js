
const names=['Spinner','Bounce dots','Equalizer','Pulse','Ripple','Flip square','Progress bar','Orbit dots','Grid fade','Skeleton','Chase orbs','Heartbeat'];
const inner=[ '', '<i></i><i></i><i></i>','<i></i><i></i><i></i><i></i><i></i>','','<i></i><i></i>','','<i></i>',[...Array(8)].map((_,k)=>`<i style="transform:rotate(${k*45}deg);--k:${k}"></i>`).join(''),[...Array(9)].map((_,k)=>`<i style="animation-delay:${(k%3+(k/3|0))*.12}s"></i>`).join(''),'<i></i><i></i><i></i>','','\u2764'];
const g=document.getElementById('g');
names.forEach((n,k)=>{const c=document.createElement('div');c.className='c';c.innerHTML=`<div class="st"><div class="l${k+1}">${inner[k]}</div></div><b>${n}</b><small>click to copy CSS</small>`;
 c.onclick=()=>{const el=c.querySelector('.st>div');const css=`/* ${n} by Amer Karim */\n:root{--c:${col.value};--s:${sz.value}px;--t:${(sp.value/10).toFixed(1)}s}\n.${el.className}{...}\n<div class="${el.className}">${el.innerHTML.replace(/ style="[^"]*"/g,'')}</div>`;
  navigator.clipboard&&navigator.clipboard.writeText(css).catch(()=>{});const t=document.getElementById('toast');t.classList.add('on');setTimeout(()=>t.classList.remove('on'),1200)};g.appendChild(c)});
const root=document.documentElement;function up(){root.style.setProperty('--c',col.value);root.style.setProperty('--s',sz.value+'px');root.style.setProperty('--t',(sp.value/10)+'s');a.textContent=sz.value+'px';b.textContent=(sp.value/10).toFixed(1)+'s'}
[col,sz,sp].forEach(e=>e.oninput=up);up();
