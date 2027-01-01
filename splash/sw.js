const shell='cnt-shell-type-42',pack='cnt-reading-3'
const core=['art-map.json','public-art/list.json','rar/reader.js','rar/unrar.js','rar/unrar.bin','rar/Extractor.js','sync.js','direct.js','account.js','Account.html','formats.js','book-import.js','device-reader.js','pdf/pdf.js','pdf/worker.js','covers.js','covers.css','cover-art.json','pronunciation-license.txt','Reader.html','Study.html','Navigate.html','Gallery.html','Study-Next.html','bridge.js','imports.js','shelves.css','collection.css','catalogue.js','lexicon.js','lexicon.css','offline.js','reading.json','favicon.svg']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(shell)
 await c.addAll(core.map(k=>new Request(new URL(k,self.location),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const previous=await caches.open('cnt-reading-2'),current=await caches.open(pack)
 const removed=new URL('editions/1452.txt',self.location)
 await Promise.all([previous.delete(removed),current.delete(removed)])
 for(const request of await previous.keys()){
 if(!await current.match(request)){
 const saved=await previous.match(request)
 if(saved)await current.put(request,saved)
 }
 await previous.delete(request)
 }
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),k=u.pathname.slice(new URL('./',self.location).pathname.length)
 if(u.origin!==location.origin||r.method!=='GET'||r.headers.has('range'))return
 if(!k||k==='index.html'){
 e.respondWith(fetch(r).then(x=>x.ok?x:Promise.reject()).catch(()=>Response.redirect(new URL('Reader.html',self.location).href)));return
 }
 if(core.includes(k)||k==='three.module.js'||k==='three.core.js'){
 e.respondWith((async()=>{const c=await caches.open(shell)
 try{const x=await fetch(r);if(x.ok){await c.put(k,x.clone());return x}}catch{}
 return await c.match(k)||Response.error()})());return
 }
 if(/^editions\/\d+\.txt$|^public-art\/.*\.(jpg|webp)$|^covers\/\d+\.jpg$|^lex\/[a-z]\.bin$|^assets\/.*\.(txt|json|jpeg|webp|woff2|png|jpg)$/.test(k)){
 e.respondWith((async()=>{const c=await caches.open(pack),old=await c.match(k);if(old)return old
 const x=await fetch(r);if(x.ok)await c.put(k,x.clone()).catch(()=>{});return x})())
 }
})
