const CACHE='mizan-v16';
const SHELL=[
  './','./index.html','./style.css?v=7','./app.js?v=7','./vendor/firebase-app-compat.js','./vendor/firebase-auth-compat.js','./vendor/firebase-firestore-compat.js','./manifest.json','./cvlib.js?v=2','./extras.js?v=4','./cert.js?v=1','./verify.html',
  './img/icon-192.png','./img/icon-512.png',
  './fonts/cairo-400.woff2','./fonts/cairo-700.woff2',
  './data/topics.json','./data/dict.json',
  './data/topic1.json','./data/topic2.json','./data/topic3.json','./data/topic4.json','./data/topic5.json',
  './data/topic6.json','./data/topic7.json','./data/topic8.json','./data/topic9.json','./data/topic10.json',
  './data/note1.json','./data/note2.json','./data/note3.json','./data/note4.json','./data/note5.json',
  './data/note6.json','./data/note7.json','./data/note8.json','./data/note9.json','./data/note10.json'
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(
    fetch(e.request).then(r=>{
      if(r.ok){const c=r.clone();caches.open(CACHE).then(ca=>ca.put(e.request,c)).catch(()=>{})}
      return r;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||caches.match('./index.html')))
  );
});
