/* Service worker de FromZeroToHero (CONTRACT.md §19).
   scripts/plugin-sw.mjs rellena VERSION y las listas en cada compilación.

   - La app entera (HTML, JS, CSS, iconos) se guarda al instalar y se sirve
     siempre de ahí: abre igual de rápido con cobertura, sin ella o en el
     sótano de un gimnasio.
   - Una versión nueva se descarga en segundo plano y espera. No entra hasta
     que la app se lo dice, para no cambiar nada en mitad de un entreno.
   - Los dibujos van aparte y se bajan después, sin retrasar el arranque. */

const VERSION = '__VERSION__'
const FICHEROS = __FICHEROS__
const DIBUJOS = __DIBUJOS__

const CACHE_APP = `fzth-app-${VERSION}`
const CACHE_DIBUJOS = 'fzth-dibujos-__HUELLA_DIBUJOS__'

// El servidor puede entregar durante unos minutos el index.html anterior, que
// apunta a ficheros que ya no existen. Si no es el de esta versión, la
// instalación falla a propósito y se reintenta más tarde.
async function guardarIndex(cache) {
  const respuesta = await fetch(`index.html?v=${VERSION}`, { cache: 'reload' })
  const texto = await respuesta.clone().text()
  if (!respuesta.ok || !texto.includes(VERSION)) throw new Error('index.html aún no es el de esta versión')
  await cache.put('index.html', respuesta)
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE_APP).then((cache) =>
      Promise.all([
        guardarIndex(cache),
        cache.addAll(FICHEROS.map((f) => new Request(f, { cache: 'reload' }))),
      ])
    )
  )
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) =>
        Promise.all(
          nombres
            .filter((n) => n.startsWith('fzth-') && n !== CACHE_APP && n !== CACHE_DIBUJOS)
            .map((n) => caches.delete(n))
        )
      )
      .then(() => self.clients.claim())
  )
})

async function bajarDibujos() {
  const cache = await caches.open(CACHE_DIBUJOS)
  const guardados = new Set((await cache.keys()).map((r) => r.url))
  for (const ruta of DIBUJOS) {
    if (guardados.has(new URL(ruta, self.registration.scope).href)) continue
    try {
      await cache.add(ruta)
    } catch {
      return // sin red: seguirá la próxima vez
    }
  }
}

self.addEventListener('message', (evento) => {
  const { tipo } = evento.data || {}
  if (tipo === 'activar') self.skipWaiting()
  if (tipo === 'version') evento.ports[0].postMessage(VERSION)
  if (tipo === 'dibujos') evento.waitUntil(bajarDibujos())
})

async function deCache(peticion, nombreCache, guardar) {
  const cache = await caches.open(nombreCache)
  const guardada = await cache.match(peticion)
  if (guardada) return guardada
  const respuesta = await fetch(peticion)
  if (guardar && respuesta.ok) cache.put(peticion, respuesta.clone())
  return respuesta
}

self.addEventListener('fetch', (evento) => {
  const { request } = evento
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (!url.href.startsWith(self.registration.scope)) return
  const ruta = url.href.slice(self.registration.scope.length).split(/[?#]/)[0]

  if (request.mode === 'navigate') {
    // Solo la app; cualquier otra página de la misma carpeta va a la red.
    if (ruta === '' || ruta === 'index.html') evento.respondWith(deCache('index.html', CACHE_APP, false))
    return
  }
  if (ruta.startsWith('img/ejercicios/')) evento.respondWith(deCache(request, CACHE_DIBUJOS, true))
  else if (FICHEROS.includes(ruta)) evento.respondWith(deCache(ruta, CACHE_APP, false))
})
