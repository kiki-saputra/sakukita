const cacheName = 'sakukita-shell-v51'
const assets = ['./plus.js','./studio.js','./flow.js','./bulk.js','./details.js','./smart.js','./lock.js','./templates.js','./rupiah.js','./journal.js','./vendor/caveat/semibold.ttf','./rapor.js','./vendor/dmserif/regular.ttf','./vendor/dmserif/italic.ttf','./simulation.js','./reports.js','./finance.js','./vendor/exceljs.js','./vendor/jspdf.js','./vendor/supabase.js','./cloud.js','./CLOUD.md','./','./app.js','./style.css','./install.js','./manifest.webmanifest','./icon-b-192.png','./icon-b-512.png']
const root = self.registration.scope
const urls = assets.map(path => new URL(path, root).href)
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(urls.map(url => new Request(url, {cache:'reload'})))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(name=>/^sakukita-shell-v[0-9]+$/.test(name)&&Number(name.split('-v')[1])<Number(cacheName.split('-v')[1]))
  await Promise.all(old.map(name=>caches.delete(name)))
  await self.clients.claim()
})()))
self.addEventListener('fetch', event => {
  const request = event.request
  const url = new URL(request.url)
  const key = url.origin + url.pathname
  if (request.method !== 'GET' || !urls.includes(key)) return
  event.respondWith((async () => {
    const cache = await caches.open(cacheName)
    const cached = await cache.match(key)
    // Keep each release together even when the network is slow or offline.
    if (cached && request.mode !== 'navigate' && (!url.search || url.search === '?v=51')) return cached
    const controller = new AbortController()
    const timeout = cached ? setTimeout(() => controller.abort(), 4000) : null
    try {
      const response = await fetch(request, {signal: controller.signal, cache:'no-cache'})
      return response.ok ? response : cached || response
    } catch {
      return cached || Response.error()
    } finally {
      clearTimeout(timeout)
    }
  })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window'})
  const current=windows.find(w=>w.url.startsWith(root))
  if(current)return current.focus()
  return self.clients.openWindow(root)
 })())
})
