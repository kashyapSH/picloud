/* PiCloud only caches its bundled shell. No server endpoints or personal files. */
const SCOPE = new URL('./', self.location.href).pathname;
const PREFIX = `picloud-shell-${SCOPE}-`;
const CACHE = PREFIX + '0.1.0-2';
const FILES = ['./','./index.html','./styles.css','./app.mjs','./model.mjs','./operations.mjs','./manifest.webmanifest','./assets/icon-192.png','./assets/icon-512.png','./assets/apple-touch-icon.png','./assets/icon.svg',...Array.from({length:6},(_,i)=>`./assets/photo-${i+1}.svg`)];
const URLS = new Set(FILES.map(path=>new URL(path,self.location.href).href));
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin||!url.pathname.startsWith(SCOPE))return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).catch(()=>caches.match(new URL('./index.html',self.location.href).href)));
  }else if(URLS.has(url.href)){
    event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
  }
});
