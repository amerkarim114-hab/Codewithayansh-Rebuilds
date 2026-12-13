/* Eng. Amer Karim - private archive gate. AES-GCM 256, key from PBKDF2-SHA256. Ciphertext only in the repo; decryption happens locally in the browser. Nothing is sent anywhere. */
(function(){
"use strict";
var SALT_B64 = "DlRxudi0vvGRYfawv1EF4Q==";
var ITER = 600000;
var SS_KEY = "eak-gk-v1";
var dec = new TextDecoder(), enc = new TextEncoder();

function b64ToBuf(b){var s=atob(b),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a.buffer;}
function bufToB64(b){var a=new Uint8Array(b),s="";for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s);}

function importRaw(raw){return crypto.subtle.importKey("raw",raw,{name:"AES-GCM"},false,["decrypt"]);}

function deriveKey(pass){
  return crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]).then(function(material){
    return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new Uint8Array(b64ToBuf(SALT_B64)),iterations:ITER},material,256);
  });
}

var KS_URL="/api/keyset", ksCache;
function getKeyset(){
  if(ksCache!==undefined)return Promise.resolve(ksCache);
  return fetch(KS_URL,{cache:"no-store"}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}).then(function(j){ksCache=j;return j;});
}
function deriveWith(pass,saltB64,iter){
  return crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveBits"]).then(function(material){
    return crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new Uint8Array(b64ToBuf(saltB64)),iterations:iter},material,256);
  });
}
/* One password for the whole site: it unwraps the site key, and the site key unwraps the key the older files were made with. Changing the password re-wraps only; no file is re-encrypted. */
function resolveOldKey(pass){
  return getKeyset().then(function(ks){
    if(!ks||!ks.wrapK||!ks.wrapOld)return Promise.reject(new Error("keyset"));
    return deriveWith(pass,ks.salt,ks.iter).then(function(kekBits){
      return crypto.subtle.importKey("raw",kekBits,{name:"AES-GCM"},false,["decrypt"]).then(function(kek){
        return decryptBuf(kek,b64ToBuf(ks.wrapK));
      }).then(function(kRaw){
        return crypto.subtle.importKey("raw",kRaw,{name:"AES-GCM"},false,["decrypt"]).then(function(k){
          return decryptBuf(k,b64ToBuf(ks.wrapOld));
        });
      });
    });
  });
}

function getStoredKey(){
  try{var b=sessionStorage.getItem(SS_KEY);if(!b)return Promise.resolve(null);return importRaw(b64ToBuf(b));}catch(e){return Promise.resolve(null);}
}
function storeKey(bits){try{sessionStorage.setItem(SS_KEY,bufToB64(bits));}catch(e){}}

function decryptBuf(key,buf){
  var iv=new Uint8Array(buf,0,12), ct=buf.slice(12);
  return crypto.subtle.decrypt({name:"AES-GCM",iv:iv},key,ct);
}

function fetchEnc(url){
  return fetch(url,{credentials:"same-origin"}).then(function(r){
    if(!r.ok)throw new Error("fetch "+r.status);
    return r.arrayBuffer();
  });
}

function mimeOf(path){
  var m=path.match(/\.([a-z0-9]+)\.enc$/i);var ext=m?m[1].toLowerCase():"";
  return {jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",ogg:"audio/ogg",mp3:"audio/mpeg",mp4:"video/mp4",pdf:"application/pdf",webm:"video/webm"}[ext]||"application/octet-stream";
}

var SHIMMER_ID="eak-shimmer-css";
function ensureShimmer(){
  if(document.getElementById(SHIMMER_ID))return;
  var st=document.createElement("style");st.id=SHIMMER_ID;
  st.textContent="[data-enc]{background-image:linear-gradient(100deg,rgba(255,255,255,.05) 30%,rgba(255,255,255,.13) 50%,rgba(255,255,255,.05) 70%);background-size:220% 100%;animation:eakShimmer 1.1s linear infinite}[data-theme=light] [data-enc]{background-image:linear-gradient(100deg,rgba(0,0,0,.04) 30%,rgba(0,0,0,.09) 50%,rgba(0,0,0,.04) 70%)}@keyframes eakShimmer{from{background-position:120% 0}to{background-position:-20% 0}}.enc-missing{opacity:.3}";
  (document.head||document.documentElement).appendChild(st);
}

/* Photos are decrypted in small batches, in page order, so the first screenful
   appears in a second or two instead of the whole page staying blank while every
   file downloads at once. Same key, same files, same look once loaded. */
function hydrateMedia(key,root){
  var scope=root||document;
  var nodes=Array.prototype.slice.call(scope.querySelectorAll("[data-enc]"));
  if(!nodes.length)return Promise.resolve(0);
  ensureShimmer();
  var i=0,CONC=6,done=0;
  function one(node){
    var url=node.getAttribute("data-enc");
    return fetchEnc(url).then(function(buf){return decryptBuf(key,buf);}).then(function(plain){
      var blob=new Blob([plain],{type:mimeOf(url)});
      var obj=URL.createObjectURL(blob);
      if(node.tagName==="IMG"||node.tagName==="AUDIO"||node.tagName==="VIDEO"||node.tagName==="SOURCE"){node.src=obj;}
      else if(node.tagName==="A"){node.addEventListener("click",function(ev){ev.preventDefault();window.open(obj,"_blank");});node.setAttribute("href","#");}
      node.removeAttribute("data-enc");done++;
    }).catch(function(){node.removeAttribute("data-enc");node.classList.add("enc-missing");});
  }
  function next(){
    if(i>=nodes.length)return Promise.resolve(done);
    var batch=nodes.slice(i,i+CONC);i+=CONC;
    return Promise.all(batch.map(one)).then(next);
  }
  return next();
}

function renderPage(key,target){
  return fetchEnc(target).then(function(buf){return decryptBuf(key,buf);}).then(function(plain){
    var htmlText=dec.decode(plain);
    document.open();document.write(htmlText);document.close();
    return new Promise(function(res){
      var started=false;
      var go=function(){if(started)return;started=true;hydrateMedia(key).then(res,function(){res();});};
      if(document.readyState==="complete"){setTimeout(go,30);}
      else{window.addEventListener("load",function(){setTimeout(go,30);},{once:true});}
      setTimeout(go,1500);
    });
  });
}

function openFile(key,target){
  return fetchEnc(target).then(function(buf){return decryptBuf(key,buf);}).then(function(plain){
    var blob=new Blob([plain],{type:mimeOf(target)});
    window.open(URL.createObjectURL(blob),"_blank");
  });
}

function fail(msg){
  var e=document.getElementById("gate-err");if(e){e.textContent=msg;e.hidden=false;}
  var b=document.getElementById("gate-btn");if(b){b.disabled=false;b.textContent="افتح";}
}

function attemptUnlock(pass,onFail){
  resolveOldKey(pass).then(function(bits){
    return importRaw(bits).then(function(key){
      var target=document.body.getAttribute("data-target");
      var kind=document.body.getAttribute("data-kind")||"page";
      var p=(kind==="file")?openFile(key,target):renderPage(key,target);
      return p.then(function(){storeKey(bits);});
    });
  }).catch(onFail);
}

function unlock(pass){
  var b=document.getElementById("gate-btn");if(b){b.disabled=true;b.textContent="لحظة…";}
  var e=document.getElementById("gate-err");if(e)e.hidden=true;
  var trimmed=pass.trim();
  var wrong=function(){fail("كلمة السر مش صح. جرّب تاني.");};
  attemptUnlock(pass,function(){
    if(trimmed&&trimmed!==pass){attemptUnlock(trimmed,wrong);}else{wrong();}
  });
}

document.addEventListener("DOMContentLoaded",function(){
  var form=document.getElementById("gate-form");
  if(!form)return;
  form.addEventListener("submit",function(ev){
    ev.preventDefault();
    var i=document.getElementById("gate-pass");
    if(i&&i.value)unlock(i.value);
  });
  getStoredKey().then(function(key){
    if(!key)return;
    var target=document.body.getAttribute("data-target");
    var kind=document.body.getAttribute("data-kind")||"page";
    var p=(kind==="file")?openFile(key,target):renderPage(key,target);
    p.catch(function(){try{sessionStorage.removeItem(SS_KEY);}catch(e){}});
  });
});
})();
