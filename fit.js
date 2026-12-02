/* Letter-fit: size each .letterrow text block to its video height (side-by-side layout only). */
(function(){
"use strict";
function ps(t){return t.querySelectorAll("p");}
function fits(t){return t.scrollHeight<=t.clientHeight+1;}
function setFS(t,v){ps(t).forEach(function(p){p.style.fontSize=v+"px";});}
function setLH(t,v){ps(t).forEach(function(p){p.style.lineHeight=v;});}
function reset(t){t.style.height="";t.style.overflow="";ps(t).forEach(function(p){p.style.fontSize="";p.style.lineHeight="";p.style.margin="";});}
function fitRow(row){
  var v=row.querySelector("video"),t=row.querySelector(".ltext");
  if(!v||!t)return;
  if(getComputedStyle(row).flexDirection==="column"){reset(t);return;}
  var H=v.getBoundingClientRect().height;
  if(H<40)return;
  t.style.height=H+"px";t.style.overflow="hidden";
  ps(t).forEach(function(p){p.style.margin="0";});
  setLH(t,1.9);
  var lo=8,hi=40,i,mid;
  for(i=0;i<16;i++){mid=(lo+hi)/2;setFS(t,mid);if(fits(t)){lo=mid;}else{hi=mid;}}
  setFS(t,lo);
  var a=1.1,b=8;
  for(i=0;i<16;i++){mid=(a+b)/2;setLH(t,mid);if(fits(t)){a=mid;}else{b=mid;}}
  setLH(t,a);
}
function fitAll(){document.querySelectorAll(".letterrow").forEach(fitRow);}
var tmr=null;
function queue(){if(tmr)clearTimeout(tmr);tmr=setTimeout(fitAll,90);}
document.querySelectorAll(".letterrow video").forEach(function(v){
  if(v.readyState>=1)queue();
  v.addEventListener("loadedmetadata",queue);
  v.addEventListener("loadeddata",queue);
});
window.addEventListener("resize",queue);
window.addEventListener("load",queue);
queue();
})();
