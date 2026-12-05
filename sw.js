const CACHE='mizan-v1';
const SHELL=[
  './','./index.html','./style.css?v=1','./app.js?v=1','./manifest.json',
  './img/icon-192.png','./img/icon-512.png',
  './fonts/cairo-400.woff2','./fonts/cairo-700.woff2',
  './data/topics.json',
  './data/topic1.json','./data/topic2.json','./data/topic3.json','./data/topic4.json','./data/topic5.json',
  './data/topic6.json','./data/topic7.json','./data/topic8.json','./data/topic9.json','./data/topic10.json'
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||fetch(e.request)));
});
