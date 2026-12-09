
const $=id=>document.getElementById(id),card=$('card'),bg=$('bg');
const cols=['#ffd166','#06d6a0','#ef476f','#118ab2','#ffffff'];
for(let i=0;i<7;i++){const b=document.createElement('div');b.className='bl';const s=120+Math.random()*180;b.style.cssText=`width:${s}px;height:${s}px;left:${Math.random()*90}%;top:${Math.random()*90}%;background:${cols[i%5]};animation-delay:${-i*2}s;animation-duration:${10+i*2}s`;bg.appendChild(b)}
function hex(h,a){const n=parseInt(h.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${a})`}
function up(){const b=$('blur').value,o=$('op').value/100,bo=$('bo').value/100,r=$('rd').value,s=$('sa').value,t=$('tc').value;
 const css=`background: ${hex(t,o)};\nbackdrop-filter: blur(${b}px) saturate(${s}%);\nborder: 1px solid ${hex(t,bo)};\nborder-radius: ${r}px;\nbox-shadow: 0 8px 32px rgba(0,0,0,.25);`;
 card.style.cssText+=';'+css.replace(/\n/g,'');card.style.webkitBackdropFilter=`blur(${b}px) saturate(${s}%)`;$('css').textContent=css;
 [['v1',b],['v2',o],['v3',bo],['v4',r],['v5',s]].forEach(([i,v])=>$(i).textContent=v)}
['blur','op','bo','rd','sa','tc'].forEach(i=>$(i).oninput=up);up();
$('cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText($('css').textContent);
let drag=false,ox=0,oy=0,cx=innerWidth/2-90,cy=innerHeight/2;card.style.left=cx+'px';card.style.top=cy+'px';
card.onpointerdown=e=>{drag=true;ox=e.clientX-cx;oy=e.clientY-cy;card.setPointerCapture(e.pointerId);card.style.cursor='grabbing'};
card.onpointerup=()=>{drag=false;card.style.cursor='grab'};
addEventListener('pointermove',e=>{if(drag){cx=e.clientX-ox;cy=e.clientY-oy;card.style.left=cx+'px';card.style.top=cy+'px'}
 const dx=(e.clientX-cx)/innerWidth,dy=(e.clientY-cy)/innerHeight;card.style.setProperty('--ry',(dx*20)+'deg');card.style.setProperty('--rx',(-dy*20)+'deg')});
