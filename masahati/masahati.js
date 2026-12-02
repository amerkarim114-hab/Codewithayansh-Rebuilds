(function(){
'use strict';
/* ============ Prayer times: astronomical calculation (Egyptian method: Fajr 19.5°, Isha 17.5°), Cairo ============ */
var LAT=30.0444, LNG=31.2357, FAJR=19.5, ISHA=17.5, RISE=0.833;
function fix(x,n){x%=n;return x<0?x+n:x}
function dsin(d){return Math.sin(d*Math.PI/180)}
function dcos(d){return Math.cos(d*Math.PI/180)}
function dtan(d){return Math.tan(d*Math.PI/180)}
function julian(y,m,d){if(m<=2){y-=1;m+=12}var A=Math.floor(y/100),B=2-A+Math.floor(A/4);
  return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function sunPos(jd){
  var D=jd-2451545.0;
  var g=fix(357.529+0.98560028*D,360),q=fix(280.459+0.98564736*D,360);
  var L=fix(q+1.915*dsin(g)+0.020*dsin(2*g),360);
  var e=23.439-0.00000036*D;
  var RA=fix(Math.atan2(dcos(e)*dsin(L),dcos(L))*180/Math.PI/15,24);
  return {decl:Math.asin(dsin(e)*dsin(L))*180/Math.PI,eqt:q/15-RA};
}
function cairoOffset(date){
  var f=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  var p={};f.formatToParts(date).forEach(function(x){p[x.type]=x.value});
  var asCairo=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
  return (asCairo-date.getTime())/3600000;
}
function angleTime(ang,decl,mid,dir){
  var c=(-dsin(ang)-dsin(decl)*dsin(LAT))/(dcos(decl)*dcos(LAT));
  return mid+dir/15*Math.acos(c)*180/Math.PI;
}
function prayerTimes(y,m,d){
  var tz=cairoOffset(new Date(Date.UTC(y,m-1,d,12,0,0)));
  var jd=julian(y,m,d),sp=sunPos(jd);
  var mid=fix(12-sp.eqt,24);
  var asrA=-(180/Math.PI)*Math.atan(1/(1+dtan(Math.abs(LAT-sp.decl))));
  var t={
    fajr:angleTime(FAJR,sp.decl,mid,-1),
    sunrise:angleTime(RISE,sp.decl,mid,-1),
    dhuhr:mid,
    asr:angleTime(asrA,sp.decl,mid,1),
    maghrib:angleTime(RISE,sp.decl,mid,1),
    isha:angleTime(ISHA,sp.decl,mid,1)
  };
  var adj=tz-LNG/15,out={};
  Object.keys(t).forEach(function(k){out[k]=fix(t[k]+adj,24)});
  return out;
}
function fmtTime(h){
  var H=Math.floor(h),M=Math.round((h-H)*60);
  if(M===60){M=0;H=(H+1)%24}
  var ap=H<12?'ص':'م',h12=H%12;if(h12===0)h12=12;
  return h12+':'+(M<10?'0':'')+M+' '+ap;
}
var NAMES={fajr:'الفجر',sunrise:'الشروق',dhuhr:'الظهر',asr:'العصر',maghrib:'المغرب',isha:'العشاء'};
var ORDER=['fajr','sunrise','dhuhr','asr','maghrib','isha'];

function cairoNow(){
  var f=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  var p={};f.formatToParts(new Date()).forEach(function(x){p[x.type]=x.value});
  return {y:+p.year,m:+p.month,d:+p.day,hh:+p.hour,mm:+p.minute};
}
function renderPrayer(){
  var box=document.getElementById('pt-body');if(!box)return;
  var n=cairoNow(),t=prayerTimes(n.y,n.m,n.d);
  var nowH=n.hh+n.mm/60,next=null,nextH=null;
  for(var i=0;i<ORDER.length;i++){var k=ORDER[i];if(k==='sunrise')continue;if(t[k]>nowH){next=k;nextH=t[k];break}}
  if(!next){var tm=prayerTimes(n.y,n.m,n.d+1);next='fajr';nextH=tm.fajr+24}
  var days=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  var wd=days[new Date(Date.UTC(n.y,n.m-1,n.d)).getUTCDay()];
  var html='<p class="pt-date">'+wd+' '+n.d+'/'+(n.m)+'/'+n.y+' — بتوقيت القاهرة</p><ul class="pt-list">';
  ORDER.forEach(function(k){
    html+='<li'+(k===next?' class="next"':'')+'><span>'+NAMES[k]+'</span><b>'+fmtTime(t[k])+'</b></li>';
  });
  html+='</ul>';
  var left=nextH-nowH,lm=Math.round(left*60),lh=Math.floor(lm/60);
  html+='<p class="pt-next">الصلاة الجاية: <b>'+NAMES[next]+'</b> بعد '+(lh>0?lh+' ساعة و':'')+(lm%60)+' دقيقة</p>';
  box.innerHTML=html;
}

/* ============ local storage helpers (all data stays on this device) ============ */
function load(k,def){try{var v=localStorage.getItem('masahati.'+k);return v?JSON.parse(v):def}catch(e){return def}}
function save(k,v){localStorage.setItem('masahati.'+k,JSON.stringify(v))}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}

/* ============ library: books ============ */
function renderBooks(){
  var books=load('books',[]),ul=document.getElementById('books-list');if(!ul)return;
  if(!books.length){ul.innerHTML='<li class="empty">لسه مفيش كتب. ضيف أول كتاب من الفورم فوق.</li>';return}
  ul.innerHTML=books.map(function(b,i){
    var pct=b.total>0?Math.min(100,Math.round(100*b.read/b.total)):0;
    return '<li class="book"><b>'+esc(b.title)+'</b>'+(b.author?' <span class="muted">— '+esc(b.author)+'</span>':'')+
      '<div class="bar"><i style="width:'+pct+'%"></i></div>'+
      '<span class="muted">'+b.read+' / '+b.total+' صفحة ('+pct+'%)</span>'+
      '<div class="row"><button class="btn sm" data-bread="'+i+'">حدّث التقدم</button> <button class="btn sm" data-bdel="'+i+'">امسح</button></div></li>';
  }).join('');
}
/* ============ library: quotes ============ */
function renderQuotes(){
  var q=load('quotes',[]),ul=document.getElementById('quotes-list');if(!ul)return;
  if(!q.length){ul.innerHTML='<li class="empty">لسه مفيش اقتباسات.</li>';return}
  ul.innerHTML=q.map(function(x,i){
    return '<li class="quote"><p>«'+esc(x.text)+'»</p>'+(x.src?'<span class="muted">— '+esc(x.src)+'</span>':'')+
      ' <button class="btn sm" data-qdel="'+i+'">امسح</button></li>';
  }).join('');
}
/* ============ diary ============ */
function todayKey(){var n=cairoNow();return n.y+'-'+(n.m<10?'0':'')+n.m+'-'+(n.d<10?'0':'')+n.d}
function renderDiary(){
  var diary=load('diary',{}),ta=document.getElementById('diary-text'),list=document.getElementById('diary-list');
  if(!ta)return;
  var k=todayKey();
  document.getElementById('diary-day').textContent='يوميات '+k;
  if(document.activeElement!==ta)ta.value=diary[k]||'';
  var keys=Object.keys(diary).sort().reverse();
  list.innerHTML=keys.length?keys.map(function(d){
    return '<li><button class="btn sm" data-day="'+d+'">'+d+'</button> <span class="muted">'+esc(diary[d].slice(0,60))+(diary[d].length>60?'…':'')+'</span></li>';
  }).join(''):'<li class="empty">لسه مفيش يوميات محفوظة.</li>';
}

/* ============ tabs ============ */
function showTab(id){
  ['library','diary','prayer'].forEach(function(t){
    document.getElementById('tab-'+t).hidden=(t!==id);
    document.querySelector('[data-tab="'+t+'"]').setAttribute('aria-selected',String(t===id));
  });
  if(id==='prayer')renderPrayer();
  if(id==='library'){renderBooks();renderQuotes()}
  if(id==='diary')renderDiary();
}

document.addEventListener('DOMContentLoaded',function(){
  document.querySelectorAll('[data-tab]').forEach(function(b){
    b.addEventListener('click',function(){showTab(b.getAttribute('data-tab'))});
  });
  var bf=document.getElementById('book-form');
  bf.addEventListener('submit',function(e){
    e.preventDefault();
    var t=bf.title.value.trim(),total=parseInt(bf.total.value,10);
    if(!t||!(total>0))return;
    var books=load('books',[]);
    books.push({title:t,author:bf.author.value.trim(),total:total,read:0});
    save('books',books);bf.reset();renderBooks();
  });
  document.getElementById('books-list').addEventListener('click',function(e){
    var b=e.target,books=load('books',[]);
    if(b.hasAttribute('data-bdel')){books.splice(+b.getAttribute('data-bdel'),1);save('books',books);renderBooks()}
    if(b.hasAttribute('data-bread')){
      var i=+b.getAttribute('data-bread'),v=prompt('وصلت لصفحة كام؟',books[i].read);
      if(v===null)return;v=parseInt(v,10);
      if(!isFinite(v)||v<0)return;
      books[i].read=Math.min(v,books[i].total);save('books',books);renderBooks();
    }
  });
  var qf=document.getElementById('quote-form');
  qf.addEventListener('submit',function(e){
    e.preventDefault();
    var t=qf.qtext.value.trim();if(!t)return;
    var q=load('quotes',[]);q.push({text:t,src:qf.qsrc.value.trim()});
    save('quotes',q);qf.reset();renderQuotes();
  });
  document.getElementById('quotes-list').addEventListener('click',function(e){
    var b=e.target;
    if(b.hasAttribute('data-qdel')){var q=load('quotes',[]);q.splice(+b.getAttribute('data-qdel'),1);save('quotes',q);renderQuotes()}
  });
  var df=document.getElementById('diary-form'),ta=document.getElementById('diary-text'),cur=todayKey();
  df.addEventListener('submit',function(e){
    e.preventDefault();
    var diary=load('diary',{});
    if(ta.value.trim())diary[cur]=ta.value;else delete diary[cur];
    save('diary',diary);renderDiary();
    document.getElementById('diary-saved').textContent='اتحفظت ✓';
    setTimeout(function(){document.getElementById('diary-saved').textContent=''},2000);
  });
  document.getElementById('diary-list').addEventListener('click',function(e){
    var b=e.target;
    if(b.hasAttribute('data-day')){cur=b.getAttribute('data-day');
      var diary=load('diary',{});ta.value=diary[cur]||'';
      document.getElementById('diary-day').textContent='يوميات '+cur;
      ta.focus();
    }
  });
  showTab('prayer');
  setInterval(renderPrayer,60000);
});
})();
