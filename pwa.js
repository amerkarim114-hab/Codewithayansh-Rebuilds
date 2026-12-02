(function(){
'use strict';
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})}
var dp=null,standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(standalone)return;
var b=document.createElement('button');b.type='button';b.id='pwa-install';b.hidden=true;b.textContent='ثبّت التطبيق';
b.setAttribute('aria-label','تثبيت تطبيق Eng Amer Karim');document.body.appendChild(b);
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;b.hidden=false});
b.addEventListener('click',function(){
  if(dp){dp.prompt();dp.userChoice.then(function(){dp=null;b.hidden=true})}
  else{alert(document.documentElement.lang==='en'?'On iPhone: tap the Share button then "Add to Home Screen".':'على الآيفون: اضغط زر المشاركة ثم "إضافة إلى الشاشة الرئيسية".')}});
window.addEventListener('appinstalled',function(){b.hidden=true});
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);if(ios)b.hidden=false;
})();
