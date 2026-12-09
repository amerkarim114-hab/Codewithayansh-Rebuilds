/* دفعة التاريخ – تالتة إعدادي 2023. Open page: the data is served as is, no password. Nothing is sent anywhere. */
(function(){
"use strict";
var SALT_B64="DlRxudi0vvGRYfawv1EF4Q==";
var ITER=600000;
var dec=new TextDecoder(), enc=new TextEncoder();
var ACCENTS=["#ef6f5a","#dd9500","#cf5b93","#7a68cf","#2e9c8d","#5f9f3c"];
function hexA(h,a){ var r=parseInt(h.slice(1,3),16), g=parseInt(h.slice(3,5),16), b=parseInt(h.slice(5,7),16); return "rgba("+r+","+g+","+b+","+a+")"; }

function b64ToBuf(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a;}
function deriveKek(pass){
  return crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]).then(function(m){
    return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:b64ToBuf(SALT_B64),iterations:ITER},m,256);
  });
}
function importAes(raw,usage){return crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,usage);}
function decryptBuf(key,buf){
  var u=(buf instanceof Uint8Array)?buf:new Uint8Array(buf);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:u.subarray(0,12)},key,u.subarray(12));
}
function getBuf(url){
  return fetch(url,{credentials:"same-origin"}).then(function(r){
    if(!r.ok) throw new Error("fetch "+r.status);
    return r.arrayBuffer();
  });
}

var KS_URL="/api/keyset", ksCache;
function getKeyset(){
  if(ksCache!==undefined)return Promise.resolve(ksCache);
  return fetch(KS_URL,{cache:"no-store"}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}).then(function(j){ksCache=j;return j;});
}
function deriveWith(pass,saltB64,iter){
  return crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]).then(function(m){
    return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new Uint8Array(b64ToBuf(saltB64)),iterations:iter},m,256);
  });
}
/* Same one-password scheme as the site gate: the password unwraps the site key, which unwraps the key this archive was encrypted with. */
function resolveOldKey(pass){
  return getKeyset().then(function(ks){
    if(!ks||!ks.wrapK||!ks.wrapOld)return Promise.reject(new Error("keyset"));
    return deriveWith(pass,ks.salt,ks.iter).then(function(kekBits){
      return importAes(kekBits,["decrypt"]).then(function(kek){
        return decryptBuf(kek,b64ToBuf(ks.wrapK));
      }).then(function(kRaw){
        return importAes(kRaw,["decrypt"]).then(function(k){
          return decryptBuf(k,b64ToBuf(ks.wrapOld));
        });
      });
    });
  });
}

/* ---------- state ---------- */
var DK=null, META=null, OFF=[], LENS=[], fullData=null;
var chunkCache=new Map(), tokCache=new Map();
var schools=[];

/* ---------- sections: one dataset per governorate ---------- */
var SECS={
  cairo:{id:"cairo",label:"القاهرة والقليوبية",sub:"نتيجة الشهادة الإعدادية 2023 — القاهرة والقليوبية، كل مدرسة بطلابها كاملين.",meta:"8-meta.bin?d=2026-12-09v2",data:"7-data.jpg?d=2026-12-09v2"},
  dak:{id:"dak",label:"الدقهلية",sub:"نتيجة الشهادة الإعدادية 2023 — الدقهلية، كل مدرسة بطلابها كاملين.",meta:"8-meta-dk.bin?d=2026-12-09v2",data:"7-data-dk.jpg?d=2026-12-09v2"},
  kfs:{id:"kfs",label:"كفر الشيخ",sub:"نتيجة الشهادة الإعدادية 2023 — كفر الشيخ، كل مدرسة بطلابها كاملين.",meta:"8-meta-kfs.bin?d=2026-12-09v2",data:"7-data-kfs.jpg?d=2026-12-09v2"},
  bs:{id:"bs",label:"بني سويف",sub:"نتيجة الشهادة الإعدادية 2023 — بني سويف، كل مدرسة بطلابها كاملين.",meta:"8-meta-bs.bin?d=2026-12-09v2",data:"7-data-bs.jpg?d=2026-12-09v2"},
  sg:{id:"sg",label:"سوهاج",sub:"نتيجة الشهادة الإعدادية 2023 — سوهاج، كل مدرسة بطلابها كاملين.",meta:"8-meta-sg.bin?d=2026-12-09v2",data:"7-data-sg.jpg?d=2026-12-09v2"},
  bh:{id:"bh",label:"البحيرة",sub:"نتيجة الشهادة الإعدادية 2023 — البحيرة، كل مدرسة بطلابها كاملين.",meta:"8-meta-bh.bin?d=2026-12-09v2",data:"7-data-bh.jpg?d=2026-12-09v2"},
  mt:{id:"mt",label:"مطروح",sub:"نتيجة الشهادة الإعدادية 2023 — مطروح، كل مدرسة بطلابها كاملين.",meta:"8-meta-mt.bin?d=2026-12-09v2",data:"7-data-mt.jpg?d=2026-12-09v2"},
  dm:{id:"dm",label:"دمياط",sub:"نتيجة الشهادة الإعدادية 2023 — دمياط، كل مدرسة بطلابها كاملين.",meta:"8-meta-dm.bin?d=2026-12-09v2",data:"7-data-dm.jpg?d=2026-12-09v2"},
  lx:{id:"lx",label:"الأقصر",sub:"نتيجة الشهادة الإعدادية 2023 — الأقصر، كل مدرسة بطلابها كاملين.",meta:"8-meta-lx.bin?d=2026-12-09v2",data:"7-data-lx.jpg?d=2026-12-09v2"},
  sz:{id:"sz",label:"السويس",sub:"نتيجة الشهادة الإعدادية 2023 — السويس، كل مدرسة بطلابها كاملين.",meta:"8-meta-sz.bin?d=2026-12-09v2",data:"7-data-sz.jpg?d=2026-12-09v2"},
  mn:{id:"mn",label:"المنيا",sub:"نتيجة الشهادة الإعدادية 2023 — المنيا، كل مدرسة بطلابها كاملين.",meta:"8-meta-mn.bin?d=2026-12-09v2",data:"7-data-mn.jpg?d=2026-12-09v2"},
  as:{id:"as",label:"أسوان",serial:true,sub:"نتيجة الشهادة الإعدادية 2023 — أسوان. الملف المنشور فيه رقم تسلسلي مش رقم جلوس، والأسماء مقطوعة في المصدر.",meta:"8-meta-as.bin?d=2026-12-09v2",data:"7-data-as.jpg?d=2026-12-09v2"},
  is:{id:"is",label:"الإسماعيلية",serial:true,sub:"نتيجة الشهادة الإعدادية 2023 — الإسماعيلية. الملف المنشور فيه رقم تسلسلي مش رقم جلوس.",meta:"8-meta-is.bin?d=2026-12-09v2",data:"7-data-is.jpg?d=2026-12-09v2"},
  rs:{id:"rs",label:"البحر الأحمر",sub:"نتيجة الشهادة الإعدادية 2023 — البحر الأحمر، كل مدرسة بطلابها كاملين.",meta:"8-meta-rs.bin?d=2026-12-09v2",data:"7-data-rs.jpg?d=2026-12-09v2"}
};
var CUR="cairo";
function seatWord(k){ var s=SECS[k||CUR]; return (s&&s.serial)?"تسلسل":"جلوس"; }
function serialNote(k){ var s=SECS[k||CUR]; return (s&&s.serial)?" — الأرقام هنا تسلسل مش جلوس":""; }
function metaUrl(){ return SECS[CUR].meta; }
function dataUrl(){ return SECS[CUR].data; }
function resetData(){
  META=null; LENS=[]; OFF=[]; fullData=null; IDX=null; schools=[]; openSi=null;
  chunkCache=new Map(); tokCache=new Map(); seatCache=new Map(); schoolLists=new Map();
  ranked=[]; rankOf={};
}


/* ---------- chunk fetch (HTTP Range on one encrypted container) ---------- */
function chunkBuf(i){
  /* keyed by governorate too: a read still in flight from the section he just left must never be
     handed to the new section, whose chunk numbers mean different bytes */
  var ck=CUR+"|"+i;
  if(chunkCache.has(ck)) return Promise.resolve(chunkCache.get(ck));
  var off=OFF[i], len=LENS[i];
  var done=function(buf){ if(buf.byteLength!==len) throw new Error("short chunk"); chunkCache.set(ck,buf); return buf; };
  if(fullData) return Promise.resolve(done(fullData.slice(off,off+len)));
  return fetch(dataUrl(),{credentials:"same-origin",headers:{"Range":"bytes="+off+"-"+(off+len-1)}}).then(function(r){
    if(r.status===206) return r.arrayBuffer().then(done);
    if(r.status===200){
      return r.arrayBuffer().then(function(all){ fullData=all; return done(all.slice(off,off+len)); });
    }
    throw new Error("chunk "+r.status);
  });
}
function chunkPlain(i){ return chunkBuf(i); }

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
function parseNameChunk(buf){
  var r=new Reader(buf), n=r.varint(), out=new Array(n);
  for(var i=0;i<n;i++){ var name=r.str(), seat=r.varint(), score=r.varint(), si=r.varint(); out[i]={name:name,seat:seat,score:score,si:si}; }
  return out;
}
function readTokList(r,cnt,B){
  /* a word's students are stored either as rising gaps or, when the word is common, as a
     bitmap of every student in the governorate — whichever is smaller on the wire */
  var ids=[], mode=r.b[r.p++];
  if(mode===1){
    var st=r.p;
    for(var k=0;k<B;k++){
      var byte=r.b[st+k]; if(!byte) continue;
      for(var bit=0;bit<8;bit++){ if(byte&(1<<bit)) ids.push(k*8+bit); }
    }
    r.p=st+B;
  }else{
    var prev=0;
    for(var j=0;j<cnt;j++){ prev+=r.varint(); ids.push(prev); }
  }
  return ids;
}
function parseTokShard(buf,B){
  var r=new Reader(buf), n=r.varint(), map=new Map();
  for(var i=0;i<n;i++){ var tok=r.str(), c=r.varint(); map.set(tok,readTokList(r,c,B)); }
  return map;
}

/* ---------- helpers ---------- */
function norm(s){
  s=s.normalize("NFKC");
  /* Arabic-Indic and Persian digits, and the Arabic thousands/decimal marks, so a seat typed as ٦٧٬٣٠٩ matches */
  s=s.replace(/[\u0660-\u0669]/g,function(d){ return String(d.charCodeAt(0)-0x0660); });
  s=s.replace(/[\u06F0-\u06F9]/g,function(d){ return String(d.charCodeAt(0)-0x06F0); });
  s=s.replace(/[\u066C\u066B,]/g,"");
  s=s.replace(/[\u064B-\u0652\u0640\u0670\u06D6-\u06ED]/g,"");
  s=s.replace(/[\u0623\u0625\u0622\u0671]/g,"\u0627");
  s=s.replace(/\u0629/g,"\u0647").replace(/\u0649/g,"\u064A").replace(/\u0624/g,"\u0648").replace(/\u0626/g,"\u064A").replace(/\u0621/g,"");
  s=s.replace(/[^\p{L}\p{N}]+/gu," ").replace(/\s+/g," ").trim();
  return s;
}
function ar(n){ return Number(n).toLocaleString("ar-EG"); }
function fmtScore(s2){ if(s2>=1000) return s2===1000?"غائب":"غير مكتوب"; var v=s2/2; return (v%1===0)?String(v):v.toFixed(1); }
function el(tag,cls,text){ var e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e; }
function $(id){ return document.getElementById(id); }
function show(id){ ["view-schools","view-results","view-compare"].forEach(function(v){ $(v).hidden=(v!==id); }); var h=$("hero"); if(h) h.hidden=(id!=="view-schools"); }

/* ---------- unlock ---------- */
function unlock(pass){
  var btn=$("go"), err=$("gerr");
  btn.disabled=true; btn.textContent="لحظة…"; err.hidden=true;
  var attempt=function(p){
    return resolveOldKey(p).then(function(kekBits){
      return importAes(kekBits,["decrypt"]).then(function(kek){
        return getBuf("9-k.bin?d=2026-12-09v2").then(function(w){ return decryptBuf(kek,w); });
      });
    }).then(function(dkRaw){
      DK=dkRaw;
      return importAes(DK,["decrypt"]);
    }).then(function(k){
      DK=k;
      return getBuf(metaUrl());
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
  var g=$("gate"); if(g) g.hidden=true;
  $("app").hidden=false;
  $("st-total").textContent=ar(META.total);
  schools=META.schools.map(function(s,i){ return {si:i,n:s.n,c:s.c,ch:s.ch}; });
  $("st-schools").textContent=ar(schools.length);
  renderSchools();
  setTimeout(function(){ try{ warmSeatShards(); }catch(e){} }, 1200);
  setTimeout(function(){
    /* drop shard caches from older data versions so the phone's storage does not fill up */
    if(!self.caches||!caches.keys) return;
    var keep={};
    Object.keys(SECS).forEach(function(k){ keep["prep3-"+dver(SECS[k].data)]=1; keep["prep3-"+dver(SECS[k].meta)]=1; });
    caches.keys().then(function(ns){ ns.forEach(function(n){ if(n.indexOf("prep3-")===0&&!keep[n]) caches.delete(n); }); }).catch(function(){});
  }, 8000);
  $("rback").onclick=function(){ $("q").value=""; show("view-schools"); window.scrollTo({top:0}); };
  var t=null;
  $("q").addEventListener("input",function(){
    var v=this.value;
    if(t) cancelAnimationFrame(t);
    t=requestAnimationFrame(function(){ t=null; doSearch(v); });
  });
  $("clr").onclick=function(){ $("q").value=""; show("view-schools"); $("q").focus(); };
  var mbs=document.querySelectorAll("#smodes button");
  for(var mi=0;mi<mbs.length;mi++){ mbs[mi].onclick=function(){ setMode(this.getAttribute("data-mode")); }; }
  $("cmpopen").onclick=function(){ show("view-compare"); fillCompareSelects(); window.scrollTo({top:0}); };
  $("cback").onclick=function(){ show("view-schools"); window.scrollTo({top:0}); };
  $("cmpgo").onclick=runCompare;
  wireTabs();
  syncTabs();
  loadTotals();
}
/* ---------- combined total across every section, read from each section's own meta ---------- */
var TOTALS=null;
function paintTotals(){
  var t=$("st-all"); if(!t) return;
  if(!TOTALS){ t.textContent="\u2026"; return; }
  t.textContent=ar(TOTALS.stu)+" \u0637\u0627\u0644\u0628 \u00b7 "+ar(TOTALS.sch)+" \u0645\u062f\u0631\u0633\u0629";
}
function loadTotals(){
  if(TOTALS){ paintTotals(); return; }
  var ids=Object.keys(SECS);
  Promise.all(ids.map(function(k){
    return fetch(SECS[k].meta,{credentials:"same-origin"}).then(function(r){ return r.json(); }).catch(function(){ return null; });
  })).then(function(ms){
    var stu=0, sch=0, ok=ms.length>0;
    ms.forEach(function(m,mi){ if(m&&m.schools&&m.lens) GMETA[ids[mi]]=m; });
    ms.forEach(function(m){ if(!m||typeof m.total!=="number"||!m.schools||!m.schools.length){ ok=false; return; } stu+=m.total; sch+=m.schools.length; });
    if(ok) TOTALS={stu:stu, sch:sch};
    paintTotals();
  });
}
function syncTabs(){
  var tabs=document.querySelectorAll("[data-gov]");
  for(var i=0;i<tabs.length;i++){
    var on=tabs[i].getAttribute("data-gov")===CUR;
    tabs[i].classList.toggle("on",on);
    tabs[i].setAttribute("aria-selected",on?"true":"false");
  }
  var sub=document.querySelector(".sub2"); if(sub) sub.textContent=SECS[CUR].sub;
  var h=$("hint");
  if(h) h.textContent = MODE==="all" ? "بتبحث في كل المحافظات مع بعض — كل نتيجة مكتوب جنبها محافظتها" : (META ? ("البحث شغال في "+ar(META.total)+" طالب في "+SECS[CUR].label+" — اكتب اسم الطالب"+(SECS[CUR].serial?" (الأرقام هنا تسلسل مش جلوس)":" أو رقم الجلوس")) : ("بنجهّز نتيجة "+SECS[CUR].label+"…"));
}
function wireTabs(){
  var tabs=document.querySelectorAll("[data-gov]");
  for(var ti=0;ti<tabs.length;ti++){
    if(tabs[ti].getAttribute("data-wired")==="1") continue;
    tabs[ti].setAttribute("data-wired","1");
    tabs[ti].onclick=function(){ var id=this.getAttribute("data-gov"); if(id!==CUR) switchSection(id); };
  }
}
function switchSection(id){
  if(!SECS[id]||id===CUR) return;
  CUR=id; resetData();
  syncTabs();
  $("q").value="";
  show("view-schools");
  $("st-total").textContent="…"; $("st-schools").textContent="…";
  $("slist").innerHTML=""; $("slist-c").textContent="";
  var msg="بنجهّز نتيجة "+SECS[id].label+"…";
  var h=$("hint"); if(h) h.textContent=msg;
  var ph=el("div","empty",msg);
  ph.style.padding="22px 12px"; ph.style.textAlign="center";
  $("slist").appendChild(ph);
  boot(true);
}

/* ---------- schools ranked by their results, each opening in place ---------- */
var ranked=[], rankOf={}, openSi=null, schoolLists=new Map();

function buildRanking(){
  /* strictly the seating order of the original file: each school's lowest seat number, ascending */
  var ms=META.minSeat||[];
  ranked=schools.map(function(s){ return s.si; });
  ranked.sort(function(a,b){ return (ms[a]||0)-(ms[b]||0); });
  rankOf={};
  ranked.forEach(function(si,i){ rankOf[si]=i+1; });
}
function renderSchools(){
  buildRanking();
  var box=$("slist"); box.innerHTML="";
  var frag=document.createDocumentFragment();
  ranked.forEach(function(si,idx){
    var s=META.schools[si], ac=ACCENTS[idx%ACCENTS.length];
    var li=el("li","scard");
    li.setAttribute("data-si",String(si));
    li.style.setProperty("--ac",ac);
    li.style.setProperty("--acbg",hexA(ac,0.06));
    li.style.setProperty("--acbg2",hexA(ac,0.13));
    li.style.setProperty("--acbd",hexA(ac,0.35));
    var head=el("button","shead"); head.type="button"; head.setAttribute("aria-expanded","false");
    head.appendChild(el("span","srk",ar(idx+1)));
    var main=el("span","smain");
    main.appendChild(el("span","snm",s.n));
    head.appendChild(main);
    var chev=el("span","schev");
    chev.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    head.appendChild(chev);
    var panel=el("div","spanel"), inner=el("div","sinner");
    panel.appendChild(inner);
    li.appendChild(head); li.appendChild(panel);
    head.onclick=function(){ toggleSchool(si,li,panel,inner,head); };
    frag.appendChild(li);
  });
  box.appendChild(frag);
  var total=schools.reduce(function(a,s){ return a+s.c; },0);
  $("slist-c").textContent="("+ar(schools.length)+" مدرسة · "+ar(total)+" طالب)";
  var h=$("hint");
  if(h) h.textContent="المدارس مرتبة حسب أرقام الجلوس. اضغط على أي مدرسة تفتح طلابها هنا من غير ما تسيب الصفحة.";
}

function closeCard(li,panel,head){
  if(!li) return;
  li.classList.remove("open");
  panel.style.maxHeight="0px";
  if(head) head.setAttribute("aria-expanded","false");
}
function toggleSchool(si,li,panel,inner,head){
  if(li.classList.contains("open")){
    closeCard(li,panel,head);
    if(openSi===si) openSi=null;
    return;
  }
  var prev=document.querySelector(".scard.open");
  if(prev) closeCard(prev,prev.querySelector(".spanel"),prev.querySelector(".shead"));
  openSi=si;
  li.classList.add("open");
  head.setAttribute("aria-expanded","true");
  if(inner.getAttribute("data-loaded")){ panel.style.maxHeight=inner.scrollHeight+"px"; return; }
  fillPanel(si,inner,panel);
}
function fillPanel(si,inner,panel){
  inner.innerHTML="";
  var bar=el("div","sbar2");
  var count=el("span",null,"بيحمّل الطلاب…");
  var pbtn=el("button","pbtn","⤓ تحميل PDF"); pbtn.type="button";
  pbtn.onclick=function(){ downloadPdf(si,pbtn); };
  bar.appendChild(count); bar.appendChild(pbtn);
  inner.appendChild(bar);
  var ul=el("ul","rows"); inner.appendChild(ul);
  panel.style.maxHeight=inner.scrollHeight+"px";
  chunkPlain(META.schools[si].ch).then(function(plain){
    var list=parseSchoolChunk(plain);
    schoolLists.set(CUR+"|"+si,list);
    var frag=document.createDocumentFragment();
    for(var i=0;i<list.length;i++) frag.appendChild(studentRow(list[i],false));
    ul.innerHTML=""; ul.appendChild(frag);
    count.textContent=ar(list.length)+" طالب — مرتبين بأرقام الجلوس من الأصغر للأكبر";
    inner.setAttribute("data-loaded","1");
    if(openSi===si) panel.style.maxHeight=inner.scrollHeight+"px";
  }).catch(function(){
    ul.innerHTML="";
    ul.appendChild(el("li","empty","مش قادر أحمّل بيانات المدرسة. جرّب تاني."));
    panel.style.maxHeight=inner.scrollHeight+"px";
  });
}
function revealSchool(si){
  show("view-schools");
  $("q").value="";
  var li=document.querySelector('.scard[data-si="'+si+'"]');
  if(!li){ window.scrollTo({top:0}); return; }
  if(!li.classList.contains("open")) li.querySelector(".shead").click();
  setTimeout(function(){ li.scrollIntoView({behavior:"smooth",block:"center"}); },70);
}

/* ---------- student row ---------- */
function studentRow(r, showSchool){
  var li=el("li","row");
  var left=el("div");
  left.appendChild(el("div","n",r.name));
  var m=el("div","m");
  if(r.seat>0) m.appendChild(document.createTextNode(seatWord()+" "+ar(r.seat)));
  if(showSchool && r.si!=null){
    if(r.seat>0) m.appendChild(document.createTextNode(" · "));
    var a=el("a",null,META.schools[r.si].n);
    a.href="#";
    a.onclick=function(ev){ ev.preventDefault(); revealSchool(r.si); };
    m.appendChild(a);
  }
  left.appendChild(m);
  li.appendChild(left);
  li.appendChild(el("div","sc",r.score>=1000?fmtScore(r.score):(fmtScore(r.score)+" / 280")));
  return li;
}


/* ---------- in-memory index: every student searchable without the network ---------- */
var IDX=null, idxState="idle", idxProg=0, pendingQuery=null;
var PAGE=50;

function updateIdxNote(){
  var h=$("hint"); if(!h) return;
  h.textContent="المدارس مرتبة حسب أرقام الجلوس. البحث شغال على طول: اكتب أي جزء من الاسم أو رقم الجلوس."+serialNote();
}
function startIndexBuild(){
  if(idxState==="loading"||IDX) return;
  idxState="loading"; idxProg=0; updateIdxNote();
  var nt=META.ntChunks, base=META.schools.length;
  var names=[], norms=[], seats=[], scs=[], sis=[], seatMap=new Map();
  var pos=0;
  fetch(dataUrl(),{credentials:"same-origin"}).then(function(r){
    if(!r.ok) throw new Error("data "+r.status);
    return r.arrayBuffer();
  }).then(function(all){
    fullData=all;
    var step=function(){
      if(pos>=nt){
        IDX={names:names,norms:norms,seats:seats,scs:scs,sis:sis,seatMap:seatMap};
        idxState="ready"; idxProg=100; updateIdxNote();
        if(pendingQuery!==null){ var q=pendingQuery; pendingQuery=null; doSearch(q); }
        return;
      }
      var batch=Math.min(10,nt-pos), jobs=[];
      for(var k=0;k<batch;k++){
        jobs.push((function(ch){
          return chunkPlain(ch).then(function(plain){
            var recs=parseNameChunk(plain);
            for(var i=0;i<recs.length;i++){
              var r=recs[i];
              names.push(r.name); norms.push(norm(r.name));
              seats.push(r.seat); scs.push(r.score); sis.push(r.si);
              if(!seatMap.has(r.seat)) seatMap.set(r.seat,names.length-1);
            }
          }).catch(function(){});
        })(base+pos+k));
      }
      pos+=batch;
      Promise.all(jobs).then(function(){
        idxProg=Math.round(pos*100/nt);
        updateIdxNote();
        setTimeout(step,0);
      });
    };
    step();
  }).catch(function(){ idxState="error"; updateIdxNote(); });
}

function rowsFor(list, showSchool){
  var ul=$("rows");
  var frag=document.createDocumentFragment();
  for(var i=0;i<list.length;i++) frag.appendChild(studentRow(list[i],showSchool));
  ul.appendChild(frag);
}
function moreBtn(hits, shown){
  var ul=$("rows");
  var li=el("li","morewrap");
  var b=el("button","ghost","عرض "+ar(Math.min(PAGE,hits.length-shown))+" نتيجة كمان");
  b.type="button";
  b.onclick=function(){
    li.remove();
    var next=hits.slice(shown,shown+PAGE);
    rowsFor(next.map(function(i){ return {name:IDX.names[i],seat:IDX.seats[i],score:IDX.scs[i],si:IDX.sis[i]}; }),true);
    if(shown+PAGE<hits.length) moreBtn(hits,shown+PAGE);
  };
  li.appendChild(b); ul.appendChild(li);
}
function fastSearch(raw,seq){
  var ul=$("rows");
  if(/^[0-9]{3,6}$/.test(raw)){
    var seat=parseInt(raw,10), i=IDX.seatMap.get(seat);
    if(i==null){ ul.innerHTML=""; ul.appendChild(el("li","empty","مفيش طالب برقم الجلوس "+ar(seat)+".")); $("rc").textContent=""; return; }
    ul.innerHTML="";
    rowsFor([{name:IDX.names[i],seat:IDX.seats[i],score:IDX.scs[i],si:IDX.sis[i]}],true);
    $("rc").textContent="(نتيجة برقم الجلوس)";
    return;
  }
  var toks=norm(raw).split(" ").filter(function(t){ return t.length>=2; });
  if(!toks.length){ ul.innerHTML=""; ul.appendChild(el("li","empty","اكتب حرفين على الأقل من الاسم، أو رقم الجلوس.")); $("rc").textContent=""; return; }
  var n=IDX.norms.length, hits=[];
  for(var i=0;i<n;i++){
    var s2=IDX.norms[i], ok=true;
    for(var t=0;t<toks.length;t++){ if(s2.indexOf(toks[t])<0){ ok=false; break; } }
    if(ok) hits.push(i);
  }
  ul.innerHTML="";
  if(!hits.length){ ul.appendChild(el("li","empty","مفيش طالب بالاسم ده. جرّب تكتب جزء من الاسم بس.")); $("rc").textContent=""; return; }
  /* seat number decides the order, ascending; the exact name he typed is pinned first */
  hits.sort(function(a,b){ return IDX.seats[a]-IDX.seats[b] || (IDX.names[a]<IDX.names[b]?-1:1); });
  var want=norm(raw), exact=-1;
  for(var e=0;e<hits.length;e++){ if(IDX.norms[hits[e]]===want){ exact=hits[e]; break; } }
  if(exact>=0){ hits.splice(hits.indexOf(exact),1); hits.unshift(exact); }
  rowsFor(hits.slice(0,PAGE).map(function(i){ return {name:IDX.names[i],seat:IDX.seats[i],score:IDX.scs[i],si:IDX.sis[i]}; }),true);
  $("rc").textContent="("+ar(hits.length)+" نتيجة)";
  if(hits.length>PAGE) moreBtn(hits,PAGE);
}

function doSearch(q){
  var raw=(q||"").trim();
  if(!raw){ show("view-schools"); return; }
  if(MODE==="all"){ globalSearch(raw); return; }
  show("view-results");
  $("rh").firstChild.nodeValue="النتائج ";
  /* shard search: one small slice of the file per word, not the whole 9-16 MB container */
  legacySearch(raw);
}

/* ---------- search by name, across every school ---------- */
var searchSeq=0, MAX_HITS=300;
var curSchoolSi=null, curSchoolList=null, statsCache=new Map(), cmpFilled=false;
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
  var tk=CUR+"|"+shard.ch, B=Math.ceil(META.total/8);
  if(tokCache.has(tk)) return Promise.resolve(tokCache.get(tk));
  return chunkPlain(shard.ch).then(function(p){ var m=parseTokShard(p,B); tokCache.set(tk,m); return m; });
}
var seatCache=new Map();
function parseSeatShard(buf){
  var r=new Reader(buf), n=r.varint(), map=new Map(), s=0;
  for(var i=0;i<n;i++){ s+=r.varint(); var ni=r.varint(); map.set(s,ni); }
  return map;
}
function idsForToken(tok,isLast){
  var shards;
  if(isLast){
    var hi=tok+"\uffff";
    shards=[];
    for(var i=0;i<META.tok.length;i++){ var s=META.tok[i]; if(s.k===tok[0] && s.hi>=tok && s.lo<=hi) shards.push(s); }
  } else {
    shards=[findTokShard(tok)];
  }
  var uniq=[];
  shards.forEach(function(s){ if(s && uniq.indexOf(s)<0) uniq.push(s); });
  if(!uniq.length) return Promise.resolve([]);
  return Promise.all(uniq.map(tokShard)).then(function(maps){
    var ids=[];
    maps.forEach(function(m){
      m.forEach(function(list,tk){
        if(tk.lastIndexOf(tok,0)!==0) return;
        for(var j=0;j<list.length;j++) ids.push(list[j]);
      });
    });
    return ids;
  });
}
function seatShardFor(seat){
  var g=Math.floor(seat/5000), best=null;
  for(var i=0;i<META.seat.length;i++){ if(META.seat[i].g===g){ best=META.seat[i]; break; } }
  return best||META.seat[0];
}
function seatShard(shard){
  var sk=CUR+"|"+shard.ch;
  if(seatCache.has(sk)) return Promise.resolve(seatCache.get(sk));
  return chunkPlain(shard.ch).then(function(p){ var m=parseSeatShard(p); seatCache.set(sk,m); return m; });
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
function renderSecPage(hits,from){
  var seq=searchSeq, ul=$("rows");
  var slice=hits.slice(from,from+PAGE);
  if(!slice.length) return;
  var old=document.getElementById("smore"); if(old) old.remove();
  recordsFor(slice).then(function(recs){
    if(seq!==searchSeq) return;
    var frag=document.createDocumentFragment();
    recs.forEach(function(r){ frag.appendChild(studentRow(r,true)); });
    ul.appendChild(frag);
    if(from+PAGE<hits.length){
      var w=el("li","morewrap"); w.id="smore";
      var b=el("button","ghost","عرض "+ar(Math.min(PAGE,hits.length-from-PAGE))+" نتيجة كمان");
      b.type="button";
      b.onclick=function(){ w.remove(); renderSecPage(hits,from+PAGE); };
      w.appendChild(b); ul.appendChild(w);
    }
  }).catch(function(){});
}
function legacySearch(q){
  var seq=++searchSeq;
  var raw=(q||"").trim();
  var ul=$("rows");
  if(!raw){ show("view-schools"); return; }
  show("view-results");
  $("rh").firstChild.nodeValue="النتائج ";
  $("rc").textContent="";
  ul.innerHTML="<li class='loading'>بيدوّر…</li>";
  window.scrollTo({top:0});

  var nq=norm(raw);
  if(/^[0-9]{1,6}$/.test(nq) && SECS[CUR].serial){
    return empty("القسم ده أرقامه تسلسل مش جلوس — ابحث بالاسم.");
  }
  if(/^[0-9]{3,6}$/.test(nq)){
    var seat=parseInt(nq,10);
    seatShard(seatShardFor(seat)).then(function(m){
      if(seq!==searchSeq) return;
      var ni=m.get(seat);
      if(ni==null) return empty("مفيش طالب برقم الجلوس "+ar(seat)+".");
      return recordsFor([ni]).then(function(recs){
        if(seq!==searchSeq) return;
        if(!recs.length) return empty("مفيش طالب برقم الجلوس "+ar(seat)+".");
        ul.innerHTML="";
        recs.forEach(function(r){ ul.appendChild(studentRow(r,true)); });
        $("rc").textContent="(نتيجة برقم الجلوس)";
      });
    }).catch(function(){ if(seq===searchSeq) empty("حصلت مشكلة في التحميل. جرّب تاني."); });
    return;
  }

  var toks=nq.split(" ").filter(function(t){ return t.length>=2; });
  if(!toks.length){ show("view-schools"); return; }
  /* every word must be a whole word in the index, except the last one: that is the word he is still typing */
  Promise.all(toks.map(function(t){ return idsForToken(t, true); })).then(function(lists){
    if(seq!==searchSeq) return;
    if(lists.some(function(l){ return !l.length; })){ return empty("مفيش طالب بالاسم ده. جرّب تكتب جزء من الاسم بس."); }
    lists.sort(function(a,b){ return a.length-b.length; });
    var base=lists[0], others=lists.slice(1);
    var hits=base.filter(function(id){
      for(var i=0;i<others.length;i++){ if(others[i].indexOf(id)<0) return false; }
      return true;
    });
    if(!hits.length){ return empty("مفيش طالب بالاسم ده. جرّب تكتب جزء من الاسم بس."); }
    ul.innerHTML="";
    $("rc").textContent="("+ar(hits.length)+" نتيجة)";
    renderSecPage(hits,0);
  }).catch(function(){
    if(seq===searchSeq) empty("حصلت مشكلة في التحميل. جرّب تاني.");
  });

  function empty(msg){
    if(seq!==searchSeq) return;
    ul.innerHTML="";
    ul.appendChild(el("li","empty",msg));
  }
}

/* ---------- one search across every governorate ---------- */
var GMETA={}, MODE="sec", gSeq=0;
function gMetaReady(){
  var ks=Object.keys(SECS);
  for(var i=0;i<ks.length;i++){ if(!GMETA[ks[i]]) return false; }
  return true;
}
function waitMeta(){
  return new Promise(function(res){
    var t=0;
    (function chk(){ if(gMetaReady()||t++>50) return res(); setTimeout(chk,100); })();
  });
}
function gCtx(k){
  var m=GMETA[k]; if(!m||!m.lens) return null;
  if(!m.__off){ var off=[],o=0; for(var i=0;i<m.lens.length;i++){ off.push(o); o+=m.lens[i]; } m.__off=off; }
  if(!m.__cache) m.__cache=new Map();
  return {k:k,m:m,url:SECS[k].data,off:m.__off,cache:m.__cache};
}
/* ---------- bytes on the wire, kept across visits in Cache Storage ---------- */
function dver(u){ var m=/[?&]d=([^&]+)/.exec(u); return m?m[1]:"0"; }
function netBytes(url,range){
  var key=location.origin+"/__p3/"+encodeURIComponent(url+"|"+range);
  var cname="prep3-"+dver(url);
  var open=(self.caches&&self.caches.open)?caches.open(cname).catch(function(){ return null; }):Promise.resolve(null);
  return open.then(function(c){ return c?c.match(key).catch(function(){ return null; }):null; }).then(function(hit){
    if(hit) return hit.arrayBuffer();
    return fetch(url,{credentials:"same-origin",headers:{"Range":range}}).then(function(r){
      if(r.status!==206&&r.status!==200) throw new Error("http "+r.status);
      return r.arrayBuffer().then(function(b){
        if(r.status===206&&b.byteLength<=400000&&self.caches){
          caches.open(cname).then(function(c){ return c.put(key,new Response(b,{headers:{"content-type":"application/octet-stream"}})); }).catch(function(){});
        }
        return b;
      });
    });
  });
}
function gChunk(ctx,ch){
  var hit=ctx.cache.get(ch); if(hit) return Promise.resolve(hit);
  var off=ctx.off[ch], len=ctx.m.lens[ch];
  var p=netBytes(ctx.url,"bytes="+off+"-"+(off+len-1)).then(function(b){
    return b.byteLength===len?b:b.slice(off,off+len);
  }).then(function(buf){ if(buf.byteLength!==len) throw new Error("short chunk"); ctx.cache.set(ch,buf); return buf; });
  p=p.catch(function(){
    /* a range read was refused (some hosts serve these compressed, which breaks byte offsets): read it whole once and slice */
    if(!ctx.full){
      ctx.full=fetch(ctx.url,{credentials:"same-origin"}).then(function(r){ return r.arrayBuffer(); });
    }
    return ctx.full.then(function(all){
      var slice=all.slice(off,off+len);
      if(slice.byteLength!==len) throw new Error("short chunk");
      ctx.cache.set(ch,slice);
      return slice;
    });
  });
  ctx.cache.set(ch,p);
  return p;
}
function gTokMap(ctx,shard){
  return gChunk(ctx,shard.ch).then(function(buf){ return parseTokShard(buf,Math.ceil(ctx.m.total/8)); });
}
function parseTokEntries(buf,B){
  var r=new Reader(buf), m=new Map();
  while(r.p<r.b.length){ var tok=r.str(), n=r.varint(); m.set(tok,readTokList(r,n,B)); }
  return m;
}
function gRange(ctx,ch,from,to){
  var key="r"+ch+":"+from+"-"+to, hit=ctx.cache.get(key);
  if(hit) return Promise.resolve(hit);
  var off=ctx.off[ch]+from, len=to-from;
  var p=netBytes(ctx.url,"bytes="+off+"-"+(off+len-1)).then(function(b){
    return b.byteLength===len?b:b.slice(off,off+len);
  }).then(function(buf){ if(buf.byteLength!==len) throw new Error("short range"); ctx.cache.set(key,buf); return buf; });
  ctx.cache.set(key,p);
  return p;
}
function gIdsForToken(ctx,tok){
  var hi=tok+"\uffff", two=tok.slice(0,2), jobs=[];
  for(var i=0;i<ctx.m.tok.length;i++){
    var s=ctx.m.tok[i];
    if(s.k!==tok[0] || s.hi<tok || s.lo>hi) continue;
    if(!s.b || !s.b.length){ jobs.push(gTokMap(ctx,s)); continue; }
    var b=s.b, i0=-1, i1=-1, bl=s.bl||2, key=tok.slice(0,bl);
    for(var j=0;j<b.length;j++){
      var B=b[j][0];
      var inc=(tok.length>=bl)?(B===key):(B.lastIndexOf(tok,0)===0);
      if(inc){ if(i0<0) i0=j; i1=j; }
    }
    if(i0<0){ jobs.push(gTokMap(ctx,s)); continue; }
    var from=b[i0][1], to=(i1+1<b.length)?b[i1+1][1]:ctx.m.lens[s.ch];
    jobs.push(gRange(ctx,s.ch,from,to).then(function(b){ return parseTokEntries(b,Math.ceil(ctx.m.total/8)); }));
  }
  if(!jobs.length) return Promise.resolve([]);
  return Promise.all(jobs).then(function(maps){
    var ids=[];
    maps.forEach(function(m){
      m.forEach(function(list,tk){
        if(tk.lastIndexOf(tok,0)!==0) return;
        for(var j2=0;j2<list.length;j2++) ids.push(list[j2]);
      });
    });
    return ids;
  });
}
function gTokBytes(m,tok){
  /* the bytes this word really costs: its bucket window when the meta has offsets, else the whole shard */
  var hi=tok+"\uffff", n=0;
  for(var i=0;i<m.tok.length;i++){
    var s=m.tok[i];
    if(s.k!==tok[0] || s.hi<tok || s.lo>hi) continue;
    if(!s.b||!s.b.length){ n+=m.lens[s.ch]; continue; }
    var bl=s.bl||2, key=tok.slice(0,bl), i0=-1, i1=-1;
    for(var j=0;j<s.b.length;j++){
      var B=s.b[j][0];
      var inc=(tok.length>=bl)?(B===key):(B.lastIndexOf(tok,0)===0);
      if(inc){ if(i0<0) i0=j; i1=j; }
    }
    if(i0<0){ n+=m.lens[s.ch]; continue; }
    var from=s.b[i0][1], to=(i1+1<s.b.length)?s.b[i1+1][1]:m.lens[s.ch];
    n+=to-from;
  }
  return n;
}
function warmSeatShards(){
  /* quietly pull the seat lists while he is still reading the schools, so a seat search answers at once */
  waitMeta().then(function(){
    var ks=Object.keys(SECS).filter(function(k){ return GMETA[k]&&!SECS[k].serial; }), i=0;
    function step(){
      if(i>=ks.length) return;
      var k=ks[i++], ctx=gCtx(k);
      if(!ctx){ setTimeout(step,80); return; }
      gSeatMap(ctx,0).catch(function(){}).then(function(){ setTimeout(step,150); });
    }
    step();
  });
}
function gSeatMap(ctx,seat){
  var g=Math.floor(seat/5000), best=null;
  for(var i=0;i<ctx.m.seat.length;i++){ if(ctx.m.seat[i].g===g){ best=ctx.m.seat[i]; break; } }
  if(!best) best=ctx.m.seat[0];
  if(!best) return Promise.resolve(null);
  return gChunk(ctx,best.ch).then(function(buf){ return parseSeatShard(buf); });
}
function gRecords(ctx,ids){
  var ns=ctx.m.ntSize, base=ctx.m.schools.length, need={};
  ids.forEach(function(id){ need[base+Math.floor(id/ns)]=true; });
  var keys=Object.keys(need).map(Number);
  return Promise.all(keys.map(function(ch){
    return gChunk(ctx,ch).then(function(buf){ return {ch:ch,recs:parseNameChunk(buf)}; });
  })).then(function(parts){
    var map={};
    parts.forEach(function(p){ map[p.ch]=p.recs; });
    var out=[];
    ids.forEach(function(id){
      var recs=map[base+Math.floor(id/ns)];
      if(recs){ var r=recs[id%ns]; if(r) out.push(r); }
    });
    return out;
  });
}
function gRow(r,k){
  var m=GMETA[k], li=el("li","row");
  var left=el("div");
  var head=el("div","n");
  head.appendChild(el("span","gov",SECS[k].label));
  head.appendChild(document.createTextNode(" "+r.name));
  left.appendChild(head);
  var mm=el("div","m");
  if(r.seat>0) mm.appendChild(document.createTextNode(seatWord(k)+" "+ar(r.seat)));
  if(r.si!=null&&m&&m.schools[r.si]){
    if(r.seat>0) mm.appendChild(document.createTextNode(" · "));
    var a=el("a",null,m.schools[r.si].n);
    a.href="#";
    a.onclick=function(ev){ ev.preventDefault(); openInSection(k,r.si); };
    mm.appendChild(a);
  }
  left.appendChild(mm);
  li.appendChild(left);
  li.appendChild(el("div","sc",r.score>=1000?fmtScore(r.score):(fmtScore(r.score)+" / 280")));
  return li;
}
function openInSection(k,si){
  if(k===CUR){ revealSchool(si); return; }
  switchSection(k);
  var tries=0;
  (function wait(){
    var card=document.querySelector('.scard[data-si="'+si+'"]');
    if(card){ revealSchool(si); return; }
    if(++tries>100) return;
    setTimeout(wait,100);
  })();
}
function globalSearch(raw){
  var seq=++gSeq, ul=$("rows"), rawq=(raw||"").trim();
  if(!rawq){ show("view-schools"); return; }
  show("view-results");
  $("rh").firstChild.nodeValue="النتائج في كل المحافظات ";
  $("rc").textContent="";
  window.scrollTo({top:0});
  var nq=norm(rawq);
  var isSeat=/^[0-9]{1,6}$/.test(nq);
  var toks=nq.split(" ").filter(function(t){ return t.length>=2; });
  if(!isSeat&&!toks.length){
    ul.innerHTML="";
    ul.appendChild(el("li","empty","اكتب حرفين على الأقل من الاسم، أو رقم الجلوس."));
    return;
  }
  ul.innerHTML="<li class='loading'>بيدوّر في كل المحافظات…</li>";
  waitMeta().then(function(){
    if(seq!==gSeq) return;
    var ks=Object.keys(SECS).filter(function(k){ return GMETA[k]; });
    if(isSeat) seatAll(ks,parseInt(nq,10),seq,ul);
    else nameAll(ks,toks,nq,seq,ul);
  });
}
function seatAll(ks,seat,seq,ul){
  ks=ks.filter(function(k){ return !SECS[k].serial; });
  Promise.all(ks.map(function(k){
    var ctx=gCtx(k); if(!ctx) return Promise.resolve([]);
    return gSeatMap(ctx,seat).then(function(m){
      if(!m||!m.has(seat)) return [];
      return gRecords(ctx,[m.get(seat)]).then(function(recs){
        return recs.map(function(r){ return {k:k,r:r}; });
      });
    }).catch(function(){ return []; });
  })).then(function(parts){
    if(seq!==gSeq) return;
    var hits=[];
    parts.forEach(function(p){ hits=hits.concat(p); });
    ul.innerHTML="";
    if(!hits.length){
      ul.appendChild(el("li","empty","مفيش طالب برقم الجلوس "+ar(seat)+" في أي محافظة."));
      return;
    }
    var frag=document.createDocumentFragment();
    hits.forEach(function(h){ frag.appendChild(gRow(h.r,h.k)); });
    ul.appendChild(frag);
    $("rc").textContent=hits.length>1?("(نفس الرقم في "+ar(hits.length)+" محافظات)"):"(نتيجة واحدة)";
  });
}
var GS=null;
function nameAll(ks,toks,nq,seq,ul){
  /* every word has to start a word in the index, so intersecting the word lists gives the exact
     number of students — no sampling, no ceiling. Names are read a page at a time. */
  var g={seq:seq,toks:toks,order:ks,parts:{},done:0,total:0,shown:0,started:false,busy:false};
  GS=g;
  $("rc").textContent="(…)";
  ks.forEach(function(k){
    var ctx=gCtx(k);
    if(!ctx){ g.done++; return; }
    Promise.all(toks.map(function(t){ return gIdsForToken(ctx,t); })).then(function(lists){
      var ids=[];
      if(!lists.some(function(l){ return !l.length; })){
        lists.sort(function(a,b){ return a.length-b.length; });
        var base=lists[0], others=lists.slice(1);
        for(var i=0;i<base.length;i++){
          var id=base[i], ok=true;
          for(var j=0;j<others.length;j++){ if(others[j].indexOf(id)<0){ ok=false; break; } }
          if(ok) ids.push(id);
        }
      }
      if(seq!==gSeq) return;
      g.parts[k]={ids:ids,cur:0};
      g.total+=ids.length; g.done++;
      if(g.total>0&&!g.started){ g.started=true; loadMoreG(); return; }
      if(g.done>=g.order.length){
        if(g.total===0){
          ul.innerHTML="";
          ul.appendChild(el("li","empty","مفيش طالب بالاسم ده. جرّب تكتب جزء من الاسم بس."));
          $("rc").textContent="";
        }else{
          $("rc").textContent="("+ar(g.total)+" نتيجة)";
          var w=document.getElementById("gmore"); if(w) w.remove();
          loadMoreG();
        }
      }
    }).catch(function(){
      if(seq!==gSeq) return;
      g.parts[k]={ids:[],cur:0}; g.done++;
    });
  });
}
function loadMoreG(){
  var g=GS; if(!g||g.busy) return;
  var seq=g.seq, ul=$("rows");
  if(seq!==gSeq) return;
  var take=4, jobs=[], batch=[], any=false;
  g.order.forEach(function(k){
    var p=g.parts[k];
    if(!p||p.cur>=p.ids.length) return;
    var ctx=gCtx(k); if(!ctx) return;
    var slice=p.ids.slice(p.cur,p.cur+take); p.cur+=slice.length; any=true;
    jobs.push(gRecords(ctx,slice).then(function(recs){
      recs.forEach(function(r){ batch.push({k:k,r:r}); });
    }).catch(function(){}));
  });
  if(!any){ var o=document.getElementById("gmore"); if(o) o.remove(); return; }
  g.busy=true;
  Promise.all(jobs).then(function(){
    g.busy=false;
    if(seq!==gSeq) return;
    if(g.shown===0) ul.innerHTML="";
    var old=document.getElementById("gmore"); if(old) old.remove();
    batch.sort(function(a,b){ return (a.r.seat||0)-(b.r.seat||0) || (a.k<b.k?-1:1); });
    var frag=document.createDocumentFragment();
    batch.forEach(function(o){ frag.appendChild(gRow(o.r,o.k)); });
    ul.appendChild(frag);
    g.shown+=batch.length;
    var left=g.total-g.shown;
    if(left>0&&g.shown<40&&batch.length){ loadMoreG(); return; }
    if(left>0||g.done<g.order.length){
      var w=el("li","morewrap"); w.id="gmore";
      var b=el("button","ghost",left>0?("عرض "+ar(Math.min(take*g.order.length,left))+" نتيجة كمان"):"كمّل التحميل");
      b.type="button";
      b.onclick=function(){ loadMoreG(); };
      w.appendChild(b); ul.appendChild(w);
    }
    $("rc").textContent=(g.done<g.order.length)?"(…)":("("+ar(g.total)+" نتيجة)");
  });
}
function setMode(m){
  MODE=(m==="all")?"all":"sec";
  var bs=document.querySelectorAll("#smodes button");
  for(var i=0;i<bs.length;i++) bs[i].classList.toggle("on",bs[i].getAttribute("data-mode")===MODE);
  var q=$("q");
  if(q) q.placeholder=MODE==="all"?"ابحث في كل المحافظات: اسم الطالب أو رقم الجلوس…":"اكتب اسم الطالب أو رقم الجلوس…";
  var h=$("hint");
  if(h) h.textContent=MODE==="all"
    ? "بتبحث في كل المحافظات مع بعض — كل نتيجة مكتوب جنبها محافظتها"
    : (META?("البحث شغال في "+ar(META.total)+" طالب في "+SECS[CUR].label+" — اكتب اسم الطالب أو رقم الجلوس"+serialNote()):("بنجهّز نتيجة "+SECS[CUR].label+"…"));
  if(q&&q.value.trim()) doSearch(q.value);
}

/* ---------- PDF download: drawn here in the browser, no print dialog ---------- */
function pdfFileName(si){
  var n=META.schools[si].n.replace(/[\\/:*?"<>|]+/g,"-").replace(/\s+/g," ").trim();
  return n+" - تالتة إعدادي 2023.pdf";
}
function b64Bytes(b64){ var s=atob(b64), a=new Uint8Array(s.length); for(var i=0;i<s.length;i++) a[i]=s.charCodeAt(i); return a; }
var PDFW=1240, PDFH=1754, PDFM=64, PDFROW=46, PDFTOP=330;
var PDF_PHOTO=null;
function loadPdfPhoto(){
  if(PDF_PHOTO) return Promise.resolve(PDF_PHOTO);
  return new Promise(function(res){
    var im=new Image();
    im.onload=function(){ PDF_PHOTO=im; res(im); };
    im.onerror=function(){ res(null); };
    im.src="../amer-264.jpg";
  });
}
/* brand band: his photo + the app name and address, on every page */
function pdfHeader(ctx, photo){
  var W=PDFW, M=PDFM, top=40, bandH=150;
  ctx.fillStyle="#fdf1dd"; ctx.fillRect(M, top, W-2*M, bandH);
  ctx.strokeStyle="#e2c79b"; ctx.lineWidth=2; ctx.strokeRect(M+1, top+1, W-2*M-2, bandH-2);
  var d=104, cx=W-M-26-d/2, cy=top+bandH/2;
  if(photo && photo.width){
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, d/2, 0, Math.PI*2); ctx.closePath(); ctx.clip();
    var sc=Math.max(d/photo.width, d/photo.height), sw=d/sc, sh=d/sc;
    ctx.drawImage(photo, (photo.width-sw)/2, (photo.height-sh)/2, sw, sh, cx-d/2, cy-d/2, d, d);
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, d/2, 0, Math.PI*2); ctx.strokeStyle="#c98a2e"; ctx.lineWidth=3; ctx.stroke();
  }
  var rx=cx-d/2-22;
  ctx.textAlign="right"; ctx.textBaseline="middle";
  ctx.fillStyle="#33260f"; ctx.font="800 40px Tajawal, system-ui, sans-serif";
  ctx.fillText("Eng. Amer Karim", rx, cy-21);
  ctx.fillStyle="#8a5a12"; ctx.font="700 23px Tajawal, system-ui, sans-serif";
  ctx.fillText("eng-amer-karim.vercel.app", rx, cy+26);
  ctx.textAlign="left";
  ctx.fillStyle="#7a3d00"; ctx.font="800 30px Tajawal, system-ui, sans-serif";
  ctx.fillText("دفعة التاريخ", M+26, cy-20);
  ctx.fillStyle="#836b52"; ctx.font="600 22px Tajawal, system-ui, sans-serif";
  ctx.fillText("تالتة إعدادي 2023", M+26, cy+24);
}
function drawPdfPage(ctx, si, list, from, to, pageNo, pageCount, photo){
  var W=PDFW, H=PDFH, M=PDFM;
  ctx.fillStyle="#ffffff"; ctx.fillRect(0,0,W,H);
  ctx.direction="rtl"; ctx.textBaseline="middle";
  pdfHeader(ctx, photo);
  ctx.fillStyle="#33260f"; ctx.textAlign="center"; ctx.font="700 40px Tajawal, system-ui, sans-serif";
  ctx.fillText(META.schools[si].n, W/2, 244);
  ctx.fillStyle="#836b52"; ctx.font="500 24px Tajawal, system-ui, sans-serif";
  ctx.fillText("دفعة التاريخ – تالتة إعدادي 2023 · "+ar(list.length)+" طالب · الدرجة النهائية 280", W/2, 288);
  var top=PDFTOP, bottom=H-96, rowH=PDFROW;
  var cNum=90, cSeat=170, cScore=150, cName=W-2*M-cNum-cSeat-cScore;
  var xNum=W-M-cNum, xSeat=xNum-cSeat, xName=xSeat-cName, xScore=M;
  function cell(x,w,y,h,fill){ ctx.fillStyle=fill; ctx.fillRect(x,y,w,h); }
  cell(M, W-2*M, top, rowH, "#f4e6d1");
  ctx.fillStyle="#5b4222"; ctx.font="700 26px Tajawal, system-ui, sans-serif"; ctx.textAlign="center";
  var midY=top+rowH/2;
  ctx.fillText("#", xNum+cNum/2, midY);
  ctx.fillText(SECS[CUR].serial?"التسلسل":"رقم الجلوس", xSeat+cSeat/2, midY);
  ctx.textAlign="right"; ctx.fillText("اسم الطالب", xName+cName-12, midY);
  ctx.textAlign="center"; ctx.fillText("المجموع", xScore+cScore/2, midY);
  var y=top+rowH;
  for(var i=from;i<to;i++){
    var r=list[i];
    if((i-from)%2===1) cell(M, W-2*M, y, rowH, "#fdf8f0");
    ctx.fillStyle="#33260f"; ctx.font="500 26px Tajawal, system-ui, sans-serif"; ctx.textAlign="center";
    var cy=y+rowH/2;
    ctx.fillText(ar(i+1), xNum+cNum/2, cy);
    ctx.fillText(r.seat>0?ar(r.seat):"", xSeat+cSeat/2, cy);
    ctx.textAlign="right";
    var nm=r.name;
    while(nm.length>52 && ctx.measureText(nm).width>cName-24) nm=nm.slice(0,-2);
    ctx.fillText(nm, xName+cName-12, cy);
    ctx.textAlign="center"; ctx.fillStyle="#7a3d00";
    ctx.fillText(fmtScore(r.score), xScore+cScore/2, cy);
    y+=rowH;
  }
  ctx.strokeStyle="#e6d3b6"; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(M,top); ctx.lineTo(W-M,top); ctx.lineTo(W-M,y); ctx.lineTo(M,y); ctx.closePath(); ctx.stroke();
  var cols=[xNum,xSeat,xName,xScore,xScore+cScore];
  ctx.beginPath();
  for(var c=0;c<cols.length;c++){ ctx.moveTo(cols[c],top); ctx.lineTo(cols[c],y); }
  for(var yy=top;yy<=y;yy+=rowH){ ctx.moveTo(M,yy); ctx.lineTo(W-M,yy); }
  ctx.stroke();
  ctx.strokeStyle="#e2c79b"; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(M, H-88); ctx.lineTo(W-M, H-88); ctx.stroke();
  ctx.fillStyle="#5b4222"; ctx.font="700 23px Tajawal, system-ui, sans-serif"; ctx.textAlign="center";
  ctx.fillText("صفحة "+ar(pageNo)+" من "+ar(pageCount)+" · Eng. Amer Karim · eng-amer-karim.vercel.app/prep3-2023", W/2, H-52);
}
function buildPdf(pages){
  var pw=595.28, ph=841.89, chunks=[], off={}, len=0;
  function put(x){ var b=(typeof x==="string")?new TextEncoder().encode(x):x; chunks.push(b); len+=b.length; }
  function beginObj(n){ off[n]=len; put(n+" 0 obj\n"); }
  var nObj=2+pages.length*3, i;
  put("%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n");
  beginObj(1); put("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  var kids=[]; for(i=0;i<pages.length;i++) kids.push((3+i*3)+" 0 R");
  beginObj(2); put("<< /Type /Pages /Count "+pages.length+" /Kids ["+kids.join(" ")+"] >>\nendobj\n");
  for(i=0;i<pages.length;i++){
    var p=pages[i], pageObj=3+i*3, contObj=4+i*3, imgObj=5+i*3;
    var content="q "+pw.toFixed(2)+" 0 0 "+ph.toFixed(2)+" 0 0 cm /Im0 Do Q";
    beginObj(pageObj);
    put("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+pw.toFixed(2)+" "+ph.toFixed(2)+"] /Resources << /XObject << /Im0 "+imgObj+" 0 R >> >> /Contents "+contObj+" 0 R >>\nendobj\n");
    beginObj(contObj); put("<< /Length "+content.length+" >>\nstream\n"+content+"\nendstream\nendobj\n");
    beginObj(imgObj);
    put("<< /Type /XObject /Subtype /Image /Width "+p.w+" /Height "+p.h+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+p.jpeg.length+" >>\nstream\n");
    put(p.jpeg); put("\nendstream\nendobj\n");
  }
  var xref=len;
  put("xref\n0 "+(nObj+1)+"\n0000000000 65535 f \n");
  for(var n=1;n<=nObj;n++) put(("0000000000"+(off[n]||0)).slice(-10)+" 00000 n \n");
  put("trailer\n<< /Size "+(nObj+1)+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
  var total=0; for(var c=0;c<chunks.length;c++) total+=chunks[c].length;
  var out=new Uint8Array(total), pos=0;
  for(var c2=0;c2<chunks.length;c2++){ out.set(chunks[c2],pos); pos+=chunks[c2].length; }
  return out;
}
function downloadPdf(si, btn){
  var list=schoolLists.get(CUR+"|"+si);
  if(!list) return;
  var label=btn?btn.textContent:"";
  if(btn){ btn.disabled=true; btn.textContent="بيجهّز الملف…"; }
  var finish=function(){ if(btn){ btn.disabled=false; btn.textContent=label; } };
  var fontsReady=(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve());
  Promise.all([fontsReady, loadPdfPhoto()]).then(function(res){
    var photo=res[1];
    try{
      var perPage=Math.floor((PDFH-96-PDFTOP)/PDFROW), total=list.length, nPages=Math.max(1,Math.ceil(total/perPage)), pages=[];
      for(var p=0;p<nPages;p++){
        var cv=document.createElement("canvas"); cv.width=PDFW; cv.height=PDFH;
        var ctx=cv.getContext("2d");
        drawPdfPage(ctx,si,list,p*perPage,Math.min(total,(p+1)*perPage),p+1,nPages,photo);
        pages.push({jpeg:b64Bytes(cv.toDataURL("image/jpeg",0.88).split(",")[1]),w:1240,h:1754});
      }
      var bytes=buildPdf(pages);
      var url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
      var a=document.createElement("a");
      a.href=url; a.download=pdfFileName(si); a.rel="noopener";
      document.body.appendChild(a); a.click();
      setTimeout(function(){ URL.revokeObjectURL(url); if(a.parentNode) a.parentNode.removeChild(a); finish(); },3000);
    }catch(e){ finish(); }
  });
}

/* ---------- printable school sheet ---------- */

/* ---------- compare two schools ---------- */
function pct(a,b){ return b? Math.round(a*100/b) : 0; }
/* searchable pickers: type any part of a school name, tap it */
var picked={A:null,B:null};
function pickRows(q){
  var t=norm(q||""), toks=t?t.split(" ").filter(function(x){return x.length>0;}):[], out=[];
  for(var i=0;i<schools.length;i++){
    var sc=schools[i];
    if(!sc._n) sc._n=norm(sc.n);
    var ok=true;
    for(var k=0;k<toks.length;k++){ if(sc._n.indexOf(toks[k])<0){ ok=false; break; } }
    if(ok) out.push(sc);
  }
  out.sort(function(a,b){
    if(toks.length){
      var ap=a._n.indexOf(t), bp=b._n.indexOf(t);
      if((ap===0)!==(bp===0)) return ap===0?-1:1;
      if(ap!==bp) return ap-bp;
    }
    return a._n.localeCompare(b._n,"ar");
  });
  return out;
}
function openPick(w){
  var ul=$("cmp"+w+"list"), q=$("cmp"+w+"q");
  if(!ul||!q) return;
  var rows=pickRows(q.value).slice(0,8);
  ul.innerHTML="";
  if(!rows.length){
    ul.appendChild(el("li","empty","مفيش مدرسة بالاسم ده"));
  }else{
    rows.forEach(function(sc){
      var li=el("li");
      li.appendChild(el("b",null,sc.n));
      li.appendChild(el("span",null,ar(sc.c)+" طالب"));
      li.onmousedown=function(ev){ ev.preventDefault(); };
      li.onclick=function(){ chooseSchool(w,sc.si); };
      ul.appendChild(li);
    });
  }
  ul.hidden=false;
  q.setAttribute("aria-expanded","true");
}
function closePick(w){
  var ul=$("cmp"+w+"list"), q=$("cmp"+w+"q");
  if(ul) ul.hidden=true;
  if(q) q.setAttribute("aria-expanded","false");
}
function chooseSchool(w,si){
  picked[w]=si;
  $("cmp"+w+"q").value=META.schools[si].n;
  closePick(w);
}
function fillCompareSelects(){
  ["A","B"].forEach(function(w){
    var q=$("cmp"+w+"q");
    if(!q||q._wired) return;
    q._wired=1;
    q.addEventListener("focus",function(){ openPick(w); });
    q.addEventListener("input",function(){
      if(picked[w]!=null&&META.schools[picked[w]].n!==q.value) picked[w]=null;
      openPick(w);
    });
    q.addEventListener("keydown",function(ev){
      if(ev.key==="Enter"){
        ev.preventDefault();
        var first=$("cmp"+w+"list").querySelector("li:not(.empty)");
        if(first) first.click();
      }else if(ev.key==="Escape"){ closePick(w); }
    });
  });
  document.addEventListener("mousedown",function(ev){
    ["A","B"].forEach(function(w){
      var ul=$("cmp"+w+"list");
      if(!ul||ul.hidden) return;
      if(!ul.contains(ev.target)&&ev.target!==$("cmp"+w+"q")) closePick(w);
    });
  });
  cmpFilled=true;
}
function schoolStats(si){
  if(statsCache.has(si)) return Promise.resolve(statsCache.get(si));
  return chunkPlain(META.schools[si].ch).then(function(plain){
    var list=parseSchoolChunk(plain), n=list.length;
    var sum=0, max=-1, min=Infinity, maxName="", o250=0, o200=0, arr=[], m=0;
    for(var i=0;i<n;i++){
      var sc=list[i].score;
      if(sc>=1000) continue;
      m++;
      sum+=sc; arr.push(sc);
      if(sc>max){ max=sc; maxName=list[i].name; }
      if(sc<min) min=sc;
      if(sc/2>=250) o250++;
      if(sc/2>=200) o200++;
    }
    arr.sort(function(a,b){ return a-b; });
    var med = m ? (m%2 ? arr[(m-1)/2] : (arr[m/2-1]+arr[m/2])/2) : 0;
    var st={n:n, scored:m, max:max<0?0:max, min:m?min:0, avg:m?sum/m:0, med:med, o250:o250, o200:o200, maxName:maxName};
    statsCache.set(si,st);
    return st;
  });
}
function statCard(si,st,other){
  var sc=META.schools[si];
  var card=el("div","cmpcard");
  card.appendChild(el("h3",null,sc.n));
  card.appendChild(el("p","sub","طلاب المدرسة في الكشف: "+ar(st.n)));
  var dl=el("dl");
  function kv(label,val,better){
    var row=el("div","kv");
    row.appendChild(el("dt",null,label));
    var dd=el("dd",null,val);
    if(better) dd.className="win";
    row.appendChild(dd); dl.appendChild(row);
  }
  kv("عدد الطلاب", ar(st.n), st.n>other.n);
  kv("أعلى مجموع", fmtScore(st.max)+" / 280", st.max>other.max);
  kv("أقل مجموع", fmtScore(st.min)+" / 280", st.min>other.min);
  kv("المتوسط", fmtScore(st.avg), st.avg>other.avg);
  kv("الوسيط", fmtScore(st.med), st.med>other.med);
  kv("طلاب 250 أو أكتر", ar(st.o250)+" ("+pct(st.o250,st.n)+"%)", st.o250>other.o250);
  kv("طلاب 200 أو أكتر", ar(st.o200)+" ("+pct(st.o200,st.n)+"%)", st.o200>other.o200);
  card.appendChild(dl);
  if(st.maxName) card.appendChild(el("p","cmpfirst","الأول في المدرسة: "+st.maxName));
  return card;
}
function runCompare(){
  var a=picked.A, b=picked.B;
  var out=$("cmpout");
  if(a==null||b==null){
    out.innerHTML="";
    out.appendChild(el("div","cmpempty","اختار مدرستين من القايمة الأول — اكتب أي جزء من الاسم واضغط على المدرسة."));
    return;
  }
  out.innerHTML="";
  out.appendChild(el("div","cmpempty","بيحسب…"));
  Promise.all([schoolStats(a),schoolStats(b)]).then(function(r){
    out.innerHTML="";
    out.appendChild(statCard(a,r[0],r[1]));
    out.appendChild(statCard(b,r[1],r[0]));
  }).catch(function(){
    out.innerHTML="";
    out.appendChild(el("div","cmpempty","حصلت مشكلة في التحميل. جرّب تاني."));
  });
}

/* ---------- boot: the page is open, nothing to unlock ---------- */
function boot(scrollAfter){
  var sec=CUR;
  getBuf(metaUrl()).then(function(buf){
    if(sec!==CUR) return;
    META=JSON.parse(dec.decode(buf));
    LENS=META.lens;
    OFF=[]; var o=0;
    for(var i=0;i<LENS.length;i++){ OFF.push(o); o+=LENS[i]; }
    start();
    if(scrollAfter) setTimeout(function(){
      var box=$("slist");
      if(box) window.scrollTo({top:Math.max(0,box.getBoundingClientRect().top+window.scrollY-92),behavior:"smooth"});
    },120);
  }).catch(function(){
    if(sec!==CUR) return;
    var w=document.querySelector(".wrap")||document.body;
    var p=document.createElement("p");
    p.className="empty";
    p.textContent="مش قادر أحمّل البيانات. حدّث الصفحة.";
    w.insertBefore(p,w.firstChild);
  });
}
document.addEventListener("DOMContentLoaded",function(){ wireTabs(); boot(); });
})();
