(function(){
'use strict';
if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register("sw.js").catch(function(){})})}
var standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(standalone)return;
var APK='downloads/amer-karim-0.2.0-debug-f1008792.apk';
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
var cta=document.querySelector('.hero .cta')||document.querySelector('.cta');
var b=document.createElement('a');b.id='pwa-install';b.className='btn';
var ic=document.createElement('span');ic.className='pi-ic';ic.setAttribute('aria-hidden','true');ic.textContent='\u2913 ';
var tx=document.createElement('span');tx.className='pi-tx';tx.textContent='ثبّت التطبيق';
b.appendChild(ic);b.appendChild(tx);
b.setAttribute('aria-label','تحميل تطبيق أندرويد (ملف APK، تثبيت من مصادر غير معروفة)');
b.title='ملف APK لأندرويد. هتحتاج تسمح بالتثبيت من مصادر غير معروفة';
if(ios){b.href='#downloads';b.addEventListener('click',function(){alert('التطبيق ده ملف APK لأندرويد بس. على الآيفون: اضغط زر المشاركة ثم "إضافة إلى الشاشة الرئيسية".')})}
else{b.href=APK;b.setAttribute('download','amer-karim-0.2.0-debug.apk')}
if(cta){cta.appendChild(b)}else{var hero=document.getElementById('home');if(hero)hero.appendChild(b);else document.body.appendChild(b)}
})();
