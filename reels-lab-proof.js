(function(){
var $=function(i){return document.getElementById(i)};
document.querySelectorAll('#tabs button').forEach(function(b){b.onclick=function(){document.querySelectorAll('#tabs button').forEach(function(x){x.className=''});b.className='on';['a','b','c'].forEach(function(k){$('p'+k).hidden=k!==b.dataset.t});if(b.dataset.t==='b')num();if(b.dataset.t==='c')eu()}});
var S=[["1 + 1","نبدأ بالمطلوب"],["1 + S(0)","لأن 1 = S(0)"],["S(1 + 0)","قاعدة الجمع: a + S(b) = S(a + b)"],["S(1)","قاعدة الجمع: a + 0 = a"],["2","تعريف: 2 = S(1)  ∎"]];
var i=0,timer=null;
function render(){var h='';for(var k=0;k<=i;k++)h+='<div class="row">'+(k?'= ':'')+S[k][0]+'<small>'+S[k][1]+'</small></div>';$('steps').innerHTML=h}
$('nx').onclick=function(){if(i<S.length-1){i++;render()}};
$('rp').onclick=function(){i=0;render();clearInterval(timer)};
$('au').onclick=function(){clearInterval(timer);i=0;render();timer=setInterval(function(){if(i<S.length-1){i++;render()}else clearInterval(timer)},1200)};
render();
function simpson(f,a,b,n){var h=(b-a)/n,s=f(a)+f(b);for(var k=1;k<n;k++)s+=f(a+k*h)*(k%2?4:2);return s*h/3}
function num(){var b=+$('bb').value;$('bv').textContent=b;var n=4000;
 var a0=simpson(function(t){return Math.exp(-t)},0,b,n),a1=simpson(function(t){return t*Math.exp(-t)},0,b,n),s=simpson(function(t){return (1+t)*Math.exp(-t)},0,b,n),a2=simpson(function(t){return t*t*Math.exp(-t)},0,b,n);
 $('num').innerHTML='<div class="r">∫ e⁻ᵗ = <b>'+a0.toFixed(6)+'</b> (≈ 1)</div><div class="r">∫ t e⁻ᵗ = <b>'+a1.toFixed(6)+'</b> (≈ 1)</div><div class="r">∫ (1+t) e⁻ᵗ = <b>'+s.toFixed(6)+'</b></div><div class="r">∫ t² e⁻ᵗ = <b>'+a2.toFixed(6)+'</b> (≈ 2)</div><div class="r">الفرق = '+Math.abs(s-a2).toExponential(2)+'</div>'}
$('bb').oninput=num;
var c=$('cv'),g=c.getContext('2d');
function eu(){var x=+$('xs').value,N=+$('ns').value,re=0,im=0,t=[1,0];
 var pts=[[0,0]];re=1;im=0;pts=[[1,0]];var term=[1,0];
 for(var n=1;n<N;n++){var nr=-term[1]*x/n,ni=term[0]*x/n;term=[nr,ni];re+=nr;im+=ni;pts.push([re,im])}
 var mod=re*re+im*im;
 $('eu').innerHTML='<div class="r">cos x = '+Math.cos(x).toFixed(5)+' &nbsp; sin x = '+Math.sin(x).toFixed(5)+'</div><div class="r">المتسلسلة بـ '+N+' حد: ('+re.toFixed(5)+') + ('+im.toFixed(5)+')i</div><div class="r">|e^{ix}|² (متسلسلة) = '+mod.toFixed(5)+' ، cos²x+sin²x = '+(Math.cos(x)*Math.cos(x)+Math.sin(x)*Math.sin(x)).toFixed(5)+'</div><div class="r"><b>1 + 1 = '+(2*(Math.cos(x)*Math.cos(x)+Math.sin(x)*Math.sin(x))).toFixed(5)+'</b></div>';
 var d=fitCanvas(c,1),W=c.width,sc=W/2/1.6,cx=W/2,cy=W/2;g.clearRect(0,0,W,W);g.strokeStyle='#24325f';g.lineWidth=d;g.beginPath();g.moveTo(0,cy);g.lineTo(W,cy);g.moveTo(cx,0);g.lineTo(cx,W);g.stroke();g.strokeStyle='#4fd8ff';g.beginPath();g.arc(cx,cy,sc,0,7);g.stroke();
 g.strokeStyle='#ff7a59';g.lineWidth=2*d;g.beginPath();pts.forEach(function(p,k){var X=cx+p[0]*sc,Y=cy-p[1]*sc;k?g.lineTo(X,Y):g.moveTo(X,Y)});g.stroke();g.fillStyle='#fff';var p=pts[pts.length-1];g.beginPath();g.arc(cx+p[0]*sc,cy-p[1]*sc,5*d,0,7);g.fill();g.fillStyle='#7fd6c2';g.beginPath();g.arc(cx+Math.cos(x)*sc,cy-Math.sin(x)*sc,4*d,0,7);g.fill()}
$('xs').oninput=eu;$('ns').oninput=eu;addEventListener('resize',function(){if(!$('pc').hidden)eu()});
})();

(function(){
var rl=document.getElementById('rl');
function fr(a,b){return '<span class="fr"><span>'+a+'</span><span>'+b+'</span></span>'}
function P(x){return '<span class="pa">'+x+'</span>'}
var lim='<span class="lim">lim<sub>b→∞</sub></span>';
var integ='<span class="int">∫<sub>0</sub><sup>b</sup></span>';
var S1='( 1 + '+fr('ix','1!')+' − '+fr('x²','2!')+' − '+fr('ix³','3!')+' + … )';
var steps=[
 [2000,['Proving &nbsp;1 + 1 = 2']],
 [700,['1 + 1 = 2']],
 [650,['1 + 1']],
 [700,['0! + 1']],
 [700,['Γ(0 + 1) − e<sup>iπ</sup>']],
 [800,['Γ(1) − e<sup>x</sup> = 1 + '+fr('x','1!')+' + '+fr('x²','2!')+' + '+fr('x³','3!')+' + …']],
 [800,['<span class="int">∫<sub>0</sub><sup>∞</sup></span> x e<sup>−x</sup> dx &nbsp;&nbsp; 1 − e<sup>x</sup> = 1 + '+fr('x','1!')+' + '+fr('x²','2!')+' + '+fr('x³','3!')+' + …']],
 [900,[lim+' '+integ+' x e<sup>−x</sup> dx − ( e<sup>ix</sup> = 1 + '+fr('ix','1!')+' − '+fr('x²','2!')+' − '+fr('ix³','3!')+' + …, )']],
 [900,[lim+' '+integ+' −e<sup>−x</sup> dx','− [ ( 1 − '+fr('x²','2!')+' + '+fr('x⁴','4!')+' − '+fr('x⁶','6!')+' + … ) + i ( x − '+fr('x³','3!')+' + '+fr('x⁵','5!')+' − '+fr('x⁷','7!')+' + … ) ]']],
 [900,[lim+' − [ e<sup>−x²</sup> ]<sub>0</sub><sup>b</sup>','− [ ( Σ<sub>n=0</sub><sup>∞</sup> '+fr('(−1)<sup>n</sup>','(2n)!')+' x<sup>2n</sup> ) + i ( Σ<sub>n=0</sub><sup>∞</sup> '+fr('(−1)<sup>n</sup>','(2n+1)!')+' x<sup>2n+1</sup> ) ]']],
 [900,['− [ '+fr('1','e<sup>∞²</sup>')+' − '+fr('1','1')+' ]','− [ ( Σ<sub>n=0</sub><sup>∞</sup> '+fr('(−1)<sup>n</sup>','(2n)!')+' x<sup>2n</sup> ) + i ( Σ<sub>n=0</sub><sup>∞</sup> '+fr('(−1)<sup>n</sup>','(2n+1)!')+' x<sup>2n+1</sup> ) ]']],
 [900,['− [ '+fr('1','e<sup>∞²</sup>')+' − '+fr('1','1')+' ] − [ cos x + i sin x ]']],
 [700,['− ( &nbsp; ) − [ 1 &nbsp; + i &nbsp; ]']],
 [800,['1 − [ −1 ]']],
 [700,['2']],
 [1800,['<span class="boxed">1 + 1 = 2</span>']]
];
var timers=[];
function show(i){rl.innerHTML='';steps[i][1].forEach(function(h,k){var d=document.createElement('div');d.className='ln '+(k?'second':'first');d.innerHTML=h;rl.appendChild(d);requestAnimationFrame(function(){requestAnimationFrame(function(){d.classList.add('on')})})})}
function play(){timers.forEach(clearTimeout);timers=[];var t=0;steps.forEach(function(s,i){timers.push(setTimeout(function(){show(i)},t));t+=s[0]});timers.push(setTimeout(play,t+1500))}
document.getElementById('rr').onclick=play;play();
})();
