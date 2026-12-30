const cacheName='erfino1'
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','./app.js','./manifest.webmanifest','./icon.svg'])))
self.onfetch=e=>{
 if(e.request.method==='GET')e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
}
