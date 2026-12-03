(function(){
'use strict';
var D=document;
function el(t,c,x){var e=D.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function safe(u){return typeof u==='string'&&/^https:\/\//.test(u)}
function link(h,t,cls){var a=el('a',cls||'btn sm',t);a.href=h;if(/^https?:/.test(h)){a.target='_blank';a.rel='noopener noreferrer'}return a}
var CAT={'Educational lab':'معمل تعليمي','Hub / portfolio / tool':'موقع رئيسي / أداة','Math / simulation tool':'رياضيات ومحاكاة','Template / rebuild':'قالب / إعادة بناء','UI experiment':'تجربة تصميم','Archive candidate':'مرشح للأرشفة'};
var LIFE={curriculum:'تعليمي',unverified:'لسه متراجعش',Static:'ثابت',Experimental:'تجريبي'};
function get(u){return fetch(u,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json()})}
var grid=D.getElementById('eco-grid');
if(grid){get('eco/ecosystem.json').then(function(d){
  var all=d.projects,cat='all',q='',shown=12,STEP=12;
  D.getElementById('eco-meta').textContent='لقطة بتاريخ '+d.snapshotDate+'. الحالات تقديرية من مراجعة، مش تأكيد إنتاج.';
  var f=D.getElementById('eco-filters'),cats=['all'].concat(Object.keys(CAT).filter(function(k){return all.some(function(p){return p.category===k})}));
  function draw(){
    grid.textContent='';var n=0;
    all.forEach(function(p){
      if(cat!=='all'&&p.category!==cat)return;
      if(q&&p.repo.toLowerCase().indexOf(q)<0)return;
      if(n>=shown)return;
      n++;var li=el('li','eco-item');li.appendChild(el('h3',null,p.repo.replace(/-/g,' ')));
      var t=el('div');t.appendChild(el('span','tag',CAT[p.category]||p.category));t.appendChild(el('span','tag',LIFE[p.lifecycle]||p.lifecycle));li.appendChild(t);
      var host='';try{host=new URL(p.deployUrl).host}catch(e){}var env=safe(p.deployUrl)?('البيئة: منشور على '+(host.indexOf('github.io')>-1?'GitHub Pages':host.indexOf('vercel.app')>-1?'Vercel':host)):'البيئة: مفيش رابط نشر مباشر — الريبو بس';li.appendChild(el('p','eco-meta',env));
      var l=el('div','links');if(safe(p.deployUrl))l.appendChild(link(p.deployUrl,'افتح الموقع','btn sm pri'));if(safe(p.repoUrl))l.appendChild(link(p.repoUrl,'الكود'));li.appendChild(l);grid.appendChild(li)});
    var total=0;all.forEach(function(p){if(cat!=='all'&&p.category!==cat)return;if(q&&p.repo.toLowerCase().indexOf(q)<0)return;total++});
    D.getElementById('eco-none').hidden=total>0;D.getElementById('eco-count').textContent=total;
    var em=document.getElementById('eco-more');if(em){em.hidden=total<=shown;em.textContent='أظهر '+STEP+' كمان (متبقي '+(total-shown)+')'}
  }
  cats.forEach(function(k,i){var b=el('button',null,k==='all'?'الكل':CAT[k]);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',i===0?'true':'false');b.onclick=function(){cat=k;shown=STEP;Array.prototype.forEach.call(f.children,function(x){x.setAttribute('aria-selected','false')});b.setAttribute('aria-selected','true');draw()};f.appendChild(b)});
  D.getElementById('eco-q').addEventListener('input',function(e){q=e.target.value.trim().toLowerCase();shown=STEP;draw()});
  var em=document.getElementById('eco-more');if(em)em.onclick=function(){shown+=STEP;draw()};
  draw();
}).catch(function(){grid.appendChild(el('li',null,'تعذر تحميل القائمة.'))})}
var dl=D.getElementById('dl-list');
if(dl){get('downloads/releases.json').then(function(d){
  dl.textContent='';
  d.releases.forEach(function(r){var c=el('article','card');
    c.appendChild(el('h3',null,r.title||('أندرويد '+r.version+(r.channel==='debug'?' (نسخة تجريبية)':''))));
    c.appendChild(el('p',null,r.notes));
    var m='الإصدار '+r.version+' · '+r.date;if(r.size)m+=' · '+Math.round(r.size/1024)+' كيلوبايت';if(r.min_android)m+=' · أندرويد '+r.min_android+' وأحدث';
    c.appendChild(el('p','eco-meta',m));
    var w=el('div','rel');w.appendChild(link(r.url,'نزّل التطبيق (APK)','btn pri'));c.appendChild(w);
    var sh=el('code',null,'SHA-256: '+r.sha256);sh.style.display='block';sh.style.wordBreak='break-all';sh.style.marginTop='10px';c.appendChild(sh);
    dl.appendChild(c)});
  if(d.releases.length&&d.how){var n=el('article','card');n.appendChild(el('h3',null,'طريقة التثبيت'));n.appendChild(el('p',null,d.how));dl.appendChild(n)}
}).catch(function(){})}
var up=D.getElementById('up-list');
if(up){get('eco/updates.json').then(function(d){d.updates.forEach(function(u){var li=el('li');li.appendChild(el('time',null,u.date));li.appendChild(el('b',null,u.title));li.appendChild(el('p','eco-meta',u.detail));up.appendChild(li)})}).catch(function(){})}
})();
