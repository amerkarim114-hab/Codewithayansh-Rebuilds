(function(){
var L={all:'الكل',big:'المنصات الكبرى',love:'قلوب وحب',game:'ألعاب',sci:'علوم ومحاكاة',tool:'أدوات',algo:'خوارزميات',ui:'واجهات',art:'فن وحركة'};
var P=window.PROJECTS||[],cur='all',q='',shown=60,STEP=60;
var grid=document.getElementById('grid'),more=document.getElementById('more'),none=document.getElementById('none'),cnt=document.getElementById('count'),fl=document.getElementById('filters');
function esc(s){return s.replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
Object.keys(L).forEach(function(k){var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',k==='all');b.textContent=L[k];b.onclick=function(){cur=k;shown=STEP;[].forEach.call(fl.children,function(x){x.setAttribute('aria-selected',x===b)});render()};fl.appendChild(b)});
function list(){var s=q.trim().toLowerCase();return P.filter(function(p){var okc=cur==='all'||(cur==='big'?p.star:p.c===cur);return okc&&(!s||(p.t+' '+p.f).toLowerCase().indexOf(s)>-1)})}
function render(){var l=list();cnt.textContent=P.length;none.hidden=l.length>0;var v=l.slice(0,shown);
grid.innerHTML=v.map(function(p){return '<li><a href="'+encodeURI(p.f)+'/" target="_blank" rel="noopener"><b>'+esc(p.t)+'</b><span class="tag">'+L[p.c]+'</span>'+(p.star?'<span class="star">★ كبير</span>':'')+'</a></li>'}).join('');
more.hidden=l.length<=shown;more.textContent='عرض المزيد ('+(l.length-shown)+')'}
more.onclick=function(){shown+=STEP;render()};
document.getElementById('q').addEventListener('input',function(e){q=e.target.value;shown=STEP;render()});
var nav=document.getElementById('nav'),bg=document.getElementById('burger');
bg.onclick=function(){var o=nav.classList.toggle('open');bg.setAttribute('aria-expanded',o)};
nav.addEventListener('click',function(){nav.classList.remove('open')});
render();
var cp=document.getElementById('copy');if(cp)cp.onclick=function(){var t='amerkarimahmed114@gmail.com';var d=function(){cp.textContent='اتنسخ ✓';setTimeout(function(){cp.textContent='انسخ الإيميل'},2000)};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(d,function(){prompt('انسخ الإيميل',t)})}else{prompt('انسخ الإيميل',t)}};
})();
