/* Eng. Amer Karim service worker. Precache the app shell only (HTML/CSS/JS/icons); encrypted media and big files are cached on demand by the stale-while-revalidate handler below, so install stays light. */
var V='eak-v101',SHELL=["./","index.html","style.css","fonts.css","theme.js","i18n.js","app.js","projects.js","eco.js","pwa.js","manifest.webmanifest","favicon.png","amer.jpg","amer-bg.jpg","icon-192.png","icon-512.png"];
self.addEventListener('install',function(e){e.waitUntil(caches.open(V).then(function(c){return Promise.all(SHELL.map(function(u){return c.add(u).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==V}).map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.indexOf('/api/')===0||u.pathname.indexOf('/downloads/')===0)return;
  if(r.headers.get('range')){e.respondWith(caches.match(r.url).then(function(m){return m||fetch(r)}));return}
  if(r.mode==='navigate'){
    e.respondWith(fetch(r).then(function(res){var cp=res.clone();caches.open(V).then(function(c){c.put(r,cp)});return res}).catch(function(){return caches.match(r).then(function(m){return m||caches.match('index.html')})}));return}
  e.respondWith(caches.match(r).then(function(m){
    var net=fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone();caches.open(V).then(function(c){c.put(r,cp)})}return res}).catch(function(){return m});
    return m||net}))});
