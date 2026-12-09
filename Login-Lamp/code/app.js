const b=document.body,tg=()=>{b.classList.toggle('on');const c=document.getElementById('cord');c.style.height='90px';setTimeout(()=>c.style.height='70px',150)};
lamp.onclick=tg;addEventListener('keydown',e=>{if(e.key=='l'||e.key=='L'&&document.activeElement.tagName!='INPUT')tg()});
f.onsubmit=e=>{e.preventDefault();m.textContent=u.value?('Welcome, '+u.value+'!'):'Enter a username'};
if(location.search.includes('on'))b.classList.add('on');