/* دفعة التاريخ – تالتة إعدادي 2023. Encrypted archive, AES-GCM 256, key from PBKDF2-SHA256 (same scheme as the site's private gate). Nothing is sent anywhere. */
(function(){
"use strict";
var SALT_B64="DlRxudi0vvGRYfawv1EF4Q==";
var ITER=600000;
var dec=new TextDecoder(), enc=new TextEncoder();

function b64ToBuf(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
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
var chunkCache=new Map();
var schools=[];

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
function Reader(buf){ this.b=new Uint8Array(buf); this.p=0; }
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

/* ---------- helpers ---------- */
function norm(s){
  s=s.normalize("NFKC");
  s=s.replace(/[\u064B-\u0652\u0640\u0670\u06D6-\u06ED]/g,"");
  s=s.replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627");
  s=s.replace(/\u0629/g,"\u0647").replace(/\u0649/g,"\u064A").replace(/\u0624/g,"\u0648").replace(/\u0626/g,"\u064A").replace(/\u0621/g,"");
  s=s.replace(/[^\p{L}\p{N}]+/gu," ").replace(/\s+/g," ").trim();
  return s;
}
function ar(n){ return Number(n).toLocaleString("ar-EG"); }
function fmtScore(s2){ var v=s2/2; return (v%1===0)?String(v):v.toFixed(1); }
function el(tag,cls,text){ var e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e; }
function $(id){ return document.getElementById(id); }
function show(id){ ["view-schools","view-school"].forEach(function(v){ $(v).hidden=(v!==id); }); }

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
  $("st-total").textContent=ar(META.total);
  schools=META.schools.map(function(s,i){ return {si:i,n:s.n,c:s.c,ch:s.ch}; });
  $("st-schools").textContent=ar(schools.length);
  renderSchools();
  $("sback").onclick=function(){ show("view-schools"); window.scrollTo({top:0}); };
}

/* ---------- schools list, grouped by first letter ---------- */
function letterOf(name){ var n=norm(name); return n? n[0] : "#"; }
function renderSchools(){
  var box=$("slist"); box.innerHTML="";
  var groups={}, order=[];
  schools.forEach(function(s){
    var L=letterOf(s.n);
    if(!groups[L]){ groups[L]={L:L,items:[]}; order.push(L); }
    groups[L].items.push(s);
  });
  order.sort(function(a,b){ return a.localeCompare(b,"ar"); });
  var frag=document.createDocumentFragment();
  order.forEach(function(L){
    var g=groups[L];
    g.items.sort(function(a,b){ return a.n.localeCompare(b.n,"ar"); });
    var h=el("div","lhead");
    h.appendChild(el("span",null,L));
    h.appendChild(el("i"));
    frag.appendChild(h);
    var ul=el("ul","slist");
    g.items.forEach(function(s){
      var li=el("li"), a=el("a");
      a.href="#";
      a.appendChild(el("span","nm",s.n));
      a.appendChild(el("span","ct",ar(s.c)+" طالب"));
      a.onclick=function(ev){ ev.preventDefault(); openSchool(s.si); };
      li.appendChild(a); ul.appendChild(li);
    });
    frag.appendChild(ul);
  });
  box.appendChild(frag);
  var total=schools.reduce(function(a,s){ return a+s.c; },0);
  $("slist-c").textContent="("+ar(schools.length)+" مدرسة · "+ar(total)+" طالب)";
}

/* ---------- one school, every student ---------- */
function studentRow(r){
  var li=el("li","row");
  var left=el("div");
  left.appendChild(el("div","n",r.name));
  left.appendChild(el("div","m","رقم الجلوس "+ar(r.seat)));
  li.appendChild(left);
  li.appendChild(el("div","sc",fmtScore(r.score)+" / 280"));
  return li;
}
function openSchool(si){
  show("view-school");
  var s=META.schools[si];
  $("sh").textContent=s.n;
  $("sh-count").textContent=ar(s.c)+" طالب";
  var ul=$("srows");
  ul.innerHTML="";
  ul.appendChild(el("li","loading","بيفتح…"));
  window.scrollTo({top:0,behavior:"smooth"});
  chunkPlain(s.ch).then(function(plain){
    var list=parseSchoolChunk(plain);
    var frag=document.createDocumentFragment();
    for(var i=0;i<list.length;i++) frag.appendChild(studentRow(list[i]));
    ul.innerHTML="";
    ul.appendChild(frag);
    $("sh-count").textContent=ar(list.length)+" طالب";
  }).catch(function(){
    ul.innerHTML="";
    ul.appendChild(el("li","empty","مش قادر أحمّل بيانات المدرسة. جرّب تاني."));
  });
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
