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
var sd=document.getElementById('stepdata');if(sd){var S=JSON.parse(sd.textContent),st=document.getElementById('stxt');[].forEach.call(document.querySelectorAll('#stepper button'),function(b){b.onclick=function(){[].forEach.call(document.querySelectorAll('#stepper button'),function(x){x.setAttribute('aria-selected',x===b)});st.textContent=S[+b.dataset.i]}})}
[].forEach.call(document.querySelectorAll('.ctabs button'),function(b){b.onclick=function(){[].forEach.call(document.querySelectorAll('.ctabs button'),function(x){x.setAttribute('aria-selected',x===b)});[].forEach.call(document.querySelectorAll('.cpanel'),function(p){p.hidden=p.dataset.p!==b.dataset.c})}});
var g=document.getElementById('gate');if(g){var gr=document.getElementById('gres');g.addEventListener('change',function(){var c=g.querySelectorAll('input'),n=0;[].forEach.call(c,function(i){i.closest('li').classList.toggle('done',i.checked);if(i.checked)n++});gr.textContent=n===c.length?'كده المشروع جاهز. انشره.':(n?n+' من '+c.length:'')})}
var rqi=document.getElementById('rq');
function showDoc(d){[].forEach.call(document.querySelectorAll('.rtabs button'),function(x){x.setAttribute('aria-selected',x.dataset.d===d)});[].forEach.call(document.querySelectorAll('.rdoc'),function(p){p.hidden=p.dataset.doc!==d})}
[].forEach.call(document.querySelectorAll('.rtabs button'),function(b){b.onclick=function(){showDoc(b.dataset.d)}});
[].forEach.call(document.querySelectorAll('.ridx a'),function(a){a.addEventListener('click',function(){var t=document.querySelector(a.getAttribute('href'));if(t)t.open=true})});
function openHash(){var h=location.hash;if(h.indexOf('#ref-')===0){var t=document.querySelector(h);if(t){showDoc(t.closest('.rdoc').dataset.doc);t.open=true;t.scrollIntoView()}}}
window.addEventListener('hashchange',openHash);openHash();
if(rqi){rqi.addEventListener('input',function(){var q=rqi.value.trim().toLowerCase(),first=null;[].forEach.call(document.querySelectorAll('.rdoc'),function(d){var any=0;[].forEach.call(d.querySelectorAll('.rs'),function(s){var m=!q||s.textContent.toLowerCase().indexOf(q)>-1;s.hidden=!m;s.open=!!q&&m;if(m){any++;if(!first)first=d.dataset.doc}});d.querySelector('.rnone').hidden=any>0});if(q&&first){var cur=document.querySelector('.rdoc:not([hidden])');var has=cur&&cur.querySelector('.rs:not([hidden])');if(!has)showDoc(first)}})}
var cp=document.getElementById('copy');if(cp)cp.onclick=function(){var t='amerkarimahmed114@gmail.com';var d=function(){cp.textContent='اتنسخ ✓';setTimeout(function(){cp.textContent='انسخ الإيميل'},2000)};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(d,function(){prompt('انسخ الإيميل',t)})}else{prompt('انسخ الإيميل',t)}};
})();

/* mail button: open Gmail app / Gmail web with a prefilled message; plain mailto stays as the no-JS fallback */
(function(root){
var TO='amerkarimahmed114@gmail.com',SU='\u0631\u0633\u0627\u0644\u0629 \u0644\u0640 Eng. Amer Karim',BODY='\u0627\u0646\u0627 \u0634\u0648\u0641\u062a \u0627\u0644\u0645\u0648\u0642\u0639 \u0628\u062a\u0627\u0639\u0643 \u0648\u062d\u0628\u064a\u062a\u0647 \u062c\u062f\u0627 \u0648\u0639\u0627\u064a\u0632 \u0627\u062a\u0639\u0631\u0641 \u0639\u0644\u064a\u0643 \u0645\u0646 \u062e\u0644\u0627\u0644 \u0627\u0644\u0644\u064a\u0646\u0643\n\n';
var e=encodeURIComponent;
function web(){return 'https://mail.google.com/mail/?view=cm&fs=1&to='+e(TO)+'&su='+e(SU)+'&body='+e(BODY)}
function ios(){return 'googlegmail://co?to='+e(TO)+'&subject='+e(SU)+'&body='+e(BODY)}
function android(){return 'intent://'+TO+'#Intent;scheme=mailto;action=android.intent.action.SENDTO;package=com.google.android.gm;S.android.intent.extra.SUBJECT='+e(SU)+';S.android.intent.extra.TEXT='+e(BODY)+';S.browser_fallback_url='+e(web())+';end'}
function kind(ua,tp){ua=ua||'';if(/android/i.test(ua))return 'android';if(/iphone|ipad|ipod/i.test(ua)||(/Macintosh/.test(ua)&&tp>1))return 'ios';return 'desktop'}
root.AmerMail={web:web,ios:ios,android:android,kind:kind};
if(typeof document==='undefined')return;
var b=document.getElementById('mailbtn');if(!b)return;
b.addEventListener('click',function(ev){
 var k=kind(navigator.userAgent,navigator.maxTouchPoints);
 ev.preventDefault();
 if(k==='android'){location.href=android()}
 else if(k==='ios'){var hidden=false,onv=function(){if(document.hidden)hidden=true};document.addEventListener('visibilitychange',onv);location.href=ios();setTimeout(function(){document.removeEventListener('visibilitychange',onv);if(!hidden&&!document.hidden)location.href=web()},1500)}
 else{var w=window.open(web(),'_blank','noopener');if(!w)location.href=web()}
});
})(typeof window!=='undefined'?window:globalThis);
