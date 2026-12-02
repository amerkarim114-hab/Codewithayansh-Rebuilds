(function(){
  var q = document.getElementById('sq'), out = document.getElementById('sr'), idx = [];
  var pre = new URLSearchParams(location.search).get('q'); if(pre) q.value = pre;
  fetch('search-index.json').then(function(r){return r.json()}).then(function(d){ idx = d; run(); }).catch(function(){ out.innerHTML = '<p class="sub">تعذر تحميل الفهرس.</p>'; });
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]}); }
  function run(){
    var v = (q.value||'').trim();
    if(!v){ out.innerHTML = '<p class="sub">اكتب كلمة للبحث في الأرشيف والمستندات والألبومات.</p>'; return; }
    var hits = idx.filter(function(e){ return ((e.t||'') + ' ' + (e.x||'')).indexOf(v) !== -1; });
    if(!hits.length){ out.innerHTML = '<p class="sub">لا نتائج عن «' + esc(v) + '».</p>'; return; }
    out.innerHTML = '<p class="sub">' + hits.length + ' نتيجة</p><ul class="sres">' + hits.map(function(e){
      return '<li><a href="' + encodeURI(e.u) + '">' + esc(e.t) + '</a> <span class="stag">' + esc(e.s) + '</span><p>' + esc(e.x) + '…</p></li>';
    }).join('') + '</ul>';
  }
  q.addEventListener('input', run);
})();
