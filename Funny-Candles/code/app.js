const cs=[...document.querySelectorAll('.cd')];const g=document.getElementById('gl');
addEventListener('mousemove',e=>{g.style.left=e.clientX-60+'px';g.style.top=e.clientY-60+'px';g.style.opacity=document.body.classList.contains('dk')?1:0});
addEventListener('click',e=>{cs.forEach((c,i)=>{c.classList.toggle('off');c.classList.add('sq');setTimeout(()=>c.classList.remove('sq'),250)})});
addEventListener('keydown',e=>{if(e.key=='d'||e.key=='D')document.body.classList.toggle('dk')});
setInterval(()=>document.body.classList.toggle('dk'),5000);