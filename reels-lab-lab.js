(function(){
var pages=[['reels-lab.html','الرئيسية'],['reels-lab-chase.html','المنحنيين'],['reels-lab-proof.html','١+١=٢'],['reels-lab-venom.html','زرار فينوم'],['reels-lab-love.html','الدوال بتحب'],['reels-lab-heart.html','القلب']];
var here=location.pathname;
var base='/';
var h=document.createElement('header');h.className='top';
h.innerHTML='<a class="nm" href="/">Eng. <b>Amer Karim</b></a><nav></nav>';
var nav=h.querySelector('nav');
pages.forEach(function(p){var a=document.createElement('a');a.href=base+p[0];a.textContent=p[1];
 if(here==='/'+p[0]||here==='/'+p[0].replace('.html',''))a.className='on';nav.appendChild(a)});
document.body.insertBefore(h,document.body.firstChild);
})();
window.fitCanvas=function(c,ar){var d=Math.min(window.devicePixelRatio||1,2);var w=c.clientWidth;c.width=Math.round(w*d);c.height=Math.round(w*ar*d);c.style.height=(w*ar)+'px';return d};
