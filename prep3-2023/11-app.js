/* دفعة 2023 — تالتة إعدادي. Encrypted archive, AES-GCM 256, key from PBKDF2-SHA256 (same scheme as the site's private gate). Nothing is sent anywhere. */
(function(){
"use strict";
var SALT_B64="DlRxudi0vvGRYfawv1EF4Q==";
var ITER=600000;
var BASE="";
var dec=new TextDecoder(), enc=new TextEncoder();

function b64ToBuf(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
function b64(buf){var a=new Uint8Array(buf),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);}

function deriveKek(pass){
  return crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]).then(function(m){
    return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:b64ToBuf(SALT_B64),iterations:ITER},m,256);
  });
}
function importAes(raw,usage){return crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,usage);}
function decryptBuf(key,buf){
  var iv=new Uint8Array(buf,0,12), ct=buf.slice(12);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:iv},key,ct);
}
function getBuf(url){
  return fetch(url,{credentials:"same-origin"}).then(function(r){
    if(!r.ok) throw new Error("fetch "+r.status);
    return r.arrayBuffer();
  });
}

/* ---------- state ---------- */
var DK=null, META=null, OFF=[], LENS=[], fullData=null;
var chunkCache=new Map(), tokCache=new Map(), seatCache=new Map();
var schools=[], schoolLetters=[];

/* ---------- chunk fetch (HTTP Range on one encrypted container) ---------- */
function chunkBuf(i){
  if(chunkCache.has(i)) return Promise.resolve(chunkCache.get(i));
  var off=OFF[i], len=LENS[i];
  var done=function(buf){ if(buf.byteLength!==len) throw new Error("short chunk"); chunkCache.set(i,buf); return buf; };
  return fetch("7-data.bin",{credentials:"same-origin",headers:{"Range":"bytes="+off+"-"+(off+len-1)}}).then(function(r){
    if(r.status===206) return r.arrayBuffer().then(done);
    if(r.status===200){
      return r.arrayBuffer().then(function(all){ fullData=all; return done(all.slice(off,off+len)); });
    }
    throw new Error("chunk "+r.status);
  });
}
function chunkPlain(i){ return chunkBuf(i).then(function(buf){ return decryptBuf(DK,buf); }); }

/* ---------- binary parsing ---------- */
function Reader(buf){
  this.b=new Uint8Array(buf); this.p=0;
}
Reader.prototype.varint=function(){
  var n=0,sh=0,x;
  do{ x=this.b[this.p++]; n+=(x&0x7f)*Math.pow(2,sh); sh+=7; }while(x&0x80);
  return n;
};
Reader.prototype.str=function(){
  var l=this.varint(), s=dec.decode(this.b.subarray(this.p,this.p+l)); this.p+=l; return s;
};

function parseSchoolChunk(buf){
  var r=new Reader(buf), n=r.varint(), out=new Array(n);
  for(var i=0;i<n;i++){ var name=r.str(), seat=r.varint(), score=r.varint(); out[i]={name:name,seat:seat,score:score}; }
  return out;
}
function parseNameChunk(buf){
  var r=new Reader(buf), n=r.varint(), out=new Array(n);
  for(var i=0;i<n;i++){ var name=r.str(), seat=r.varint(), score=r.varint(), si=r.varint(); out[i]={name:name,seat:seat,score:score,si:si}; }
  return out;
}
function parseTokShard(buf){
  var r=new Reader(buf), n=r.varint(), map=new Map();
  for(var i=0;i<n;i++){
    var tok=r.str(), c=r.varint(), ids=new Array(c), prev=0;
    for(var j=0;j<c;j++){ prev+=r.varint(); ids[j]=prev; }
    map.set(tok,ids);
  }
  return map;
}
function parseSeatShard(buf){
  var r=new Reader(buf), n=r.varint(), map=new Map(), s=0;
  for(var i=0;i<n;i++){ s+=r.varint(); var ni=r.varint(); map.set(s,ni); }
  return map;
}

/* ---------- helpers ---------- */
function norm(s){
  s=s.normalize("NFKC");
  s=s.replace(/[\u064B-\u0652\u0640\u0670\u06D6-\u06ED]/g,"");
  s=s.replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627");
  s=s.replace(/\u0629/g,"\u0647").replace(/\u0649/g,"\u064A").replace(/\u0624/g,"\u0648").replace(/\u0626/g,"\u064A").replace(/\u0621/g,"");
  s=s.replace(/[^\p{L}\p{N}]+/gu," ").replace(/\s+/g," ").trim();
  return s;
}
function fmtScore(s2){ var v=s2/2; return (v%1===0)?String(v):v.toFixed(1); }
function el(tag,cls,text){ var e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e; }
function $(id){ return document.getElementById(id); }
function show(id){ ["view-schools","view-results","view-school"].forEach(function(v){ $(v).hidden=(v!==id); }); }

/* ---------- unlock ---------- */
function unlock(pass){
  var btn=$("go"), err=$("gerr");
  btn.disabled=true; btn.textContent="لحظة…"; err.hidden=true;
  var attempt=function(p){
    return deriveKek(p).then(function(kekBits){
      return importAes(kekBits,["decrypt"]).then(function(kek){
        return getBuf("9-k.bin").then(function(w){ return decryptBuf(kek,w); });
      });
    }).then(function(dkRaw){
      DK=dkRaw;
      return importAes(DK,["decrypt"]);
    }).then(function(k){
      DK=k;
      return getBuf("8-meta.bin");
    }).then(function(mb){
      return decryptBuf(DK,mb);
    }).then(function(plain){
      META=JSON.parse(dec.decode(plain));
      LENS=META.lens;
      OFF=[]; var o=0;
      for(var i=0;i<LENS.length;i++){ OFF.push(o); o+=LENS[i]; }
      start();
    });
  };
  attempt(pass).catch(function(){
    var t=pass.trim();
    if(t && t!==pass){ attempt(t).catch(fail); } else { fail(); }
  });
  function fail(){
    btn.disabled=false; btn.textContent="افتح";
    err.textContent="كلمة السر مش صح. جرّب تاني."; err.hidden=false;
  }
}

/* ---------- boot ---------- */
function start(){
  $("gate").hidden=true; $("app").hidden=false;
  $("st-total").textContent=META.total.toLocaleString("ar-EG");
  schools=META.schools.slice();
  $("st-schools").textContent=schools.length.toLocaleString("ar-EG");
  buildLetters();
  renderSchools();
  bindUi();
}

/* ---------- schools list ---------- */
var letterFilter=null, schoolShown=0, SCHOOL_PAGE=40;
function letterOf(name){ var n=norm(name); return n? n[0] : "#"; }
function buildLetters(){
  var seen={}, order=[];
  schools.forEach(function(s){ var L=letterOf(s.n); if(!seen[L]){seen[L]=0; order.push(L);} seen[L]+=s.c; });
  order.sort(function(a,b){ return a.localeCompare(b,"ar"); });
  schoolLetters=order.map(function(L){ return {L:L,c:seen[L]}; });
  var box=$("letters"); box.innerHTML="";
  var all=el("button",null,"الكل"); all.setAttribute("aria-pressed","true");
  all.onclick=function(){ letterFilter=null; syncLetters(); renderSchools(); };
  box.appendChild(all);
  schoolLetters.forEach(function(o){
    var b=el("button",null,o.L);
    b.setAttribute("aria-pressed","false");
    b.onclick=function(){ letterFilter=o.L; syncLetters(); renderSchools(); };
    box.appendChild(b);
  });
  function syncLetters(){
    Array.prototype.forEach.call(box.children,function(b,i){
      b.setAttribute("aria-pressed", String((i===0&&!letterFilter)||(letterFilter&&b.textContent===letterFilter)));
    });
  }
  window.__syncLetters=syncLetters;
}
function filteredSchools(){
  if(!letterFilter) return schools;
  return schools.filter(function(s){ return letterOf(s.n)===letterFilter; });
}
function renderSchools(){
  var list=filteredSchools();
  var total=list.reduce(function(a,s){return a+s.c;},0);
  $("slist-c").textContent="("+list.length.toLocaleString("ar-EG")+" مدرسة · "+total.toLocaleString("ar-EG")+" طالب)";
  schoolShown=0;
  $("slist").innerHTML="";
  moreSchools();
}
function moreSchools(){
  var list=filteredSchools();
  var ul=$("slist");
  var end=Math.min(list.length,schoolShown+SCHOOL_PAGE);
  for(var i=schoolShown;i<end;i++){
    (function(s,idx){
      var li=el("li"), a=el("a");
      a.href="#";
      a.appendChild(el("span","nm",s.n));
      a.appendChild(el("span","ct",s.c.toLocaleString("ar-EG")+" طالب"));
      a.onclick=function(ev){ ev.preventDefault(); openSchool(idx); };
      li.appendChild(a); ul.appendChild(li);
    })(list[i], schools.indexOf(list[i]));
  }
  schoolShown=end;
  $("smore").hidden = end>=list.length;
  $("smore").textContent="عرض مدارس أكتر ("+(list.length-end).toLocaleString("ar-EG")+" فاضلة)";
}

/* ---------- school view ---------- */
var curSchool=null, curStudents=null, studentsShown=0, STUD_PAGE=60;
function openSchool(si){
  curSchool=si; curStudents=null;
  show("view-school");
  var s=META.schools[si];
  $("sh").innerHTML="";
  $("sh").appendChild(document.createTextNode(s.n+" "));
  var sm=el("small",null,"("+s.c.toLocaleString("ar-EG")+" طالب)");
  $("sh").appendChild(sm);
  $("srows").innerHTML="<li class='loading'>بيفتح…</li>";
  $("sq").value="";
  chunkPlain(s.ch).then(function(plain){
    curStudents=parseSchoolChunk(plain);
    studentsShown=0; $("srows").innerHTML="";
    moreStudents();
  }).catch(function(){ $("srows").innerHTML="<li class='empty'>مش قادر أحمّل بيانات المدرسة. جرّب تاني.</li>"; });
  window.scrollTo({top:0,behavior:"smooth"});
}
function studentRow(r, showSchool){
  var li=el("li","row");
  var left=el("div");
  left.appendChild(el("div","n",r.name));
  var m=el("div","m");
  m.appendChild(document.createTextNode("جلوس "+r.seat));
  if(showSchool){
    m.appendChild(document.createTextNode(" · "));
    var a=el("a",null,META.schools[r.si].n);
    a.href="#";
    a.onclick=function(ev){ ev.preventDefault(); openSchool(r.si); };
    m.appendChild(a);
  }
  left.appendChild(m);
  var sc=el("div","sc");
  sc.appendChild(el("span","chip s",fmtScore(r.score)+" / 280"));
  li.appendChild(left); li.appendChild(sc);
  return li;
}
function moreStudents(){
  var ul=$("srows");
  var list=curStudents||[];
  var f=norm($("sq").value||"");
  var view=list;
  if(f){
    var parts=f.split(" ");
    view=list.filter(function(r){
      var n=norm(r.name), s=String(r.seat);
      return parts.every(function(p){ return n.indexOf(p)>=0 || s.indexOf(p)>=0; });
    });
  }
  ul.innerHTML="";
  if(!view.length){ ul.innerHTML="<li class='empty'>مفيش طالب بالاسم أو الرقم ده في المدرسة دي.</li>"; $("srowsmore").hidden=true; return; }
  var end=Math.min(view.length,STUD_PAGE);
  for(var i=0;i<end;i++) ul.appendChild(studentRow(view[i],false));
  $("srowsmore").hidden = end>=view.length;
  $("srowsmore").textContent="عرض طلاب أكتر ("+(view.length-end).toLocaleString("ar-EG")+" فاضل)";
}

/* ---------- search ---------- */
var searchSeq=0, resultIds=[], resultShown=0, RES_PAGE=40, resultRecords=[];
function findTokShard(tok){
  var L=tok[0];
  for(var i=0;i<META.tok.length;i++){
    var s=META.tok[i];
    if(s.k===L && tok>=s.lo && tok<=s.hi) return s;
  }
  for(var j=0;j<META.tok.length;j++){ if(META.tok[j].k===L) return META.tok[j]; }
  return null;
}
function tokShard(shard){
  if(tokCache.has(shard.ch)) return Promise.resolve(tokCache.get(shard.ch));
  return chunkPlain(shard.ch).then(function(p){ var m=parseTokShard(p); tokCache.set(shard.ch,m); return m; });
}
function seatShardFor(seat){
  var g=Math.floor(seat/5000), best=null;
  for(var i=0;i<META.seat.length;i++){ if(META.seat[i].g===g){ best=META.seat[i]; break; } }
  return best||META.seat[0];
}
function seatShard(shard){
  if(seatCache.has(shard.ch)) return Promise.resolve(seatCache.get(shard.ch));
  return chunkPlain(shard.ch).then(function(p){ var m=parseSeatShard(p); seatCache.set(shard.ch,m); return m; });
}
function nameChunkOf(ni){ return META.schools.length + Math.floor(ni/META.ntSize); }
function recordsFor(ids){
  var need={}, out=[];
  ids.forEach(function(id){ need[nameChunkOf(id)]=true; });
  var keys=Object.keys(need).map(Number);
  return Promise.all(keys.map(function(ch){ return chunkPlain(ch).then(function(p){ return {ch:ch,recs:parseNameChunk(p)}; }); })).then(function(parts){
    var map={};
    parts.forEach(function(p){ map[p.ch]=p.recs; });
    ids.forEach(function(id){
      var recs=map[nameChunkOf(id)];
      if(recs){ var r=recs[id%META.ntSize]; if(r) out.push(r); }
    });
    return out;
  });
}
function doSearch(q){
  var seq=++searchSeq;
  var raw=(q||"").trim();
  if(!raw){ show("view-schools"); $("hint").textContent="مثال: محمد طارق — أو رقم الجلوس زي 46334"; return; }
  var numeric=/^[0-9]{3,6}$/.test(raw);
  show("view-results");
  $("rh").firstChild.nodeValue="النتائج ";
  $("rc").textContent="";
  $("rows").innerHTML="<li class='loading'>بيدوّر…</li>";
  $("rmore").hidden=true;
  if(numeric){
    var seat=parseInt(raw,10), shard=seatShardFor(seat);
    seatShard(shard).then(function(m){
      if(seq!==searchSeq) return;
      var ni=m.get(seat);
      if(ni==null){ noResults("مفيش طالب برقم الجلوس "+seat+"."); return; }
      return recordsFor([ni]).then(function(recs){
        if(seq!==searchSeq) return;
        resultRecords=recs; resultShown=0;
        $("rc").textContent="(نتيجة برقم الجلوس)";
        $("rows").innerHTML="";
        recs.forEach(function(r){ $("rows").appendChild(studentRow(r,true)); });
      });
    }).catch(err);
    return;
  }
  var toks=norm(raw).split(" ").filter(function(t){ return t.length>=2; });
  if(!toks.length){ noResults("اكتب حرفين على الأقل من الاسم، أو رقم الجلوس."); return; }
  var shards=toks.map(findTokShard);
  if(shards.some(function(s){ return !s; })){ noResults("مفيش نتائج للاسم ده."); return; }
  var uniq=[]; shards.forEach(function(s){ if(uniq.indexOf(s)<0) uniq.push(s); });
  Promise.all(uniq.map(tokShard)).then(function(maps){
    if(seq!==searchSeq) return;
    var lists=toks.map(function(t,idx){ var m=maps[uniq.indexOf(shards[idx])]; return m.get(t)||[]; });
    lists.sort(function(a,b){ return a.length-b.length; });
    var base=lists[0], others=lists.slice(1);
    var hits=base.filter(function(id){
      for(var i=0;i<others.length;i++){ if(others[i].indexOf(id)<0) return false; }
      return true;
    });
    if(!hits.length){ noResults("مفيش طالب بالاسم ده. جرّب تكتب جزء من الاسم بس."); return; }
    var take=hits.slice(0,RES_PAGE*4);
    return recordsFor(take).then(function(recs){
      if(seq!==searchSeq) return;
      var want=toks;
      recs=recs.filter(function(r){ var n=norm(r.name); return want.every(function(t){ return n.indexOf(t)>=0; }); });
      resultRecords=recs; resultShown=0;
      $("rc").textContent="("+recs.length.toLocaleString("ar-EG")+" نتيجة)";
      $("rows").innerHTML="";
      moreResults();
      if(!recs.length) noResults("مفيش طالب بالاسم ده.");
    });
  }).catch(err);
  function err(){ if(seq===searchSeq) $("rows").innerHTML="<li class='empty'>حصلت مشكلة في التحميل. جرّب تاني.</li>"; }
}
function noResults(msg){
  resultRecords=[]; $("rows").innerHTML="<li class='empty'></li>";
  $("rows").firstChild.textContent=msg; $("rmore").hidden=true;
}
function moreResults(){
  var end=Math.min(resultRecords.length,resultShown+RES_PAGE);
  for(var i=resultShown;i<end;i++) $("rows").appendChild(studentRow(resultRecords[i],true));
  resultShown=end;
  $("rmore").hidden = end>=resultRecords.length;
  $("rmore").textContent="عرض نتائج أكتر ("+(resultRecords.length-end).toLocaleString("ar-EG")+" فاضلة)";
}

/* ---------- ui bindings ---------- */
function bindUi(){
  var t=null;
  $("q").addEventListener("input",function(){ clearTimeout(t); var v=this.value; t=setTimeout(function(){ doSearch(v); },260); });
  $("clr").onclick=function(){ $("q").value=""; doSearch(""); $("q").focus(); };
  $("rback").onclick=function(){ $("q").value=""; doSearch(""); };
  $("sback").onclick=function(){ show("view-schools"); window.scrollTo({top:0}); };
  $("smore").onclick=moreSchools;
  $("rmore").onclick=moreResults;
  $("srowsmore").onclick=function(){ STUD_PAGE+=60; moreStudents(); };
  var t2=null;
  $("sq").addEventListener("input",function(){ clearTimeout(t2); t2=setTimeout(function(){ STUD_PAGE=60; moreStudents(); },200); });
}

/* ---------- gate ---------- */
document.addEventListener("DOMContentLoaded",function(){
  var form=$("gform");
  form.addEventListener("submit",function(ev){
    ev.preventDefault();
    var v=$("pass").value;
    if(v) unlock(v);
  });
  var p=$("pass"); if(p) p.focus();
});
})();
