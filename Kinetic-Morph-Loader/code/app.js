const D=4500,$=s=>document.querySelector(s),is=[...document.querySelectorAll('#c i')];let t0=performance.now();
function ease(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2}
function f(now){const p=Math.min(1,(now-t0)/D),e=ease(p);$('#pc').firstChild.nodeValue=Math.floor(e*100);$('#bar b').style.width=e*100+'%';
const ph=Math.floor(p*4);is.forEach((q,k)=>{q.style.borderRadius=(ph%2==1?'50%':'4px');q.style.transform='rotate('+(p>.8?(p-.8)*900:0)+'deg) scale('+(1+.15*Math.sin(p*20+k))+')'});
$('#lab').textContent=p<.3?'INITIALIZING':p<.7?'LOADING':p<1?'FINALIZING':'DONE';
if(p<1)requestAnimationFrame(f);else{$('#hey').classList.add('on');setTimeout(()=>{$('#hey').classList.remove('on');t0=performance.now();requestAnimationFrame(f)},2600)}}
requestAnimationFrame(f);