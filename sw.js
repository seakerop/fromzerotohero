/* Service worker de FromZeroToHero (CONTRACT.md §19).
   scripts/plugin-sw.mjs rellena VERSION y las listas en cada compilación.

   - La app entera (HTML, JS, CSS, iconos) se guarda al instalar y se sirve
     siempre de ahí: abre igual de rápido con cobertura, sin ella o en el
     sótano de un gimnasio.
   - Una versión nueva se descarga en segundo plano y espera. No entra hasta
     que la app se lo dice, para no cambiar nada en mitad de un entreno.
   - Los dibujos van aparte y se bajan después, sin retrasar el arranque. */

const VERSION = '2026-12-30T15:15'
const FICHEROS = ["assets/index-0m5085NL.css","assets/index-C2vR-YOe.js","assets/index-oIqW_vAD.js","assets/web-ViuGGEde.js","favicon.svg","iconos/icono-180.png","iconos/icono-192.png","iconos/icono-512-maskable.png","iconos/icono-512.png","manifest.webmanifest"]
const DIBUJOS = ["img/ejercicios/abdominales.webp","img/ejercicios/abductores-maquina.webp","img/ejercicios/aductores-maquina.webp","img/ejercicios/aperturas-mancuernas.webp","img/ejercicios/aperturas-polea.webp","img/ejercicios/assault-bike.webp","img/ejercicios/bici-estatica.webp","img/ejercicios/buenos-dias.webp","img/ejercicios/burpees.webp","img/ejercicios/cargada-press.webp","img/ejercicios/cinta.webp","img/ejercicios/contractor.webp","img/ejercicios/crunch-en-polea.webp","img/ejercicios/cuerda-batalla.webp","img/ejercicios/cuerda.webp","img/ejercicios/curl-arana.webp","img/ejercicios/curl-barra.webp","img/ejercicios/curl-concentrado.webp","img/ejercicios/curl-femoral.webp","img/ejercicios/curl-mancuernas.webp","img/ejercicios/curl-martillo.webp","img/ejercicios/curl-muneca.webp","img/ejercicios/curl-polea.webp","img/ejercicios/curl-predicador.webp","img/ejercicios/dead-bug.webp","img/ejercicios/dead-hang.webp","img/ejercicios/dominadas.webp","img/ejercicios/elevaciones-colgado.webp","img/ejercicios/elevaciones-de-piernas.webp","img/ejercicios/elevaciones-frontales.webp","img/ejercicios/elevaciones-laterales.webp","img/ejercicios/eliptica.webp","img/ejercicios/empuje-trineo.webp","img/ejercicios/encogimientos.webp","img/ejercicios/escaladores.webp","img/ejercicios/escaleras.webp","img/ejercicios/extension-cuadriceps.webp","img/ejercicios/extension-sobre-cabeza.webp","img/ejercicios/extension-triceps-polea.webp","img/ejercicios/face-pull.webp","img/ejercicios/flexiones-inclinadas.webp","img/ejercicios/flexiones.webp","img/ejercicios/fondos-silla.webp","img/ejercicios/fondos.webp","img/ejercicios/gemelos-sentado.webp","img/ejercicios/gemelos.webp","img/ejercicios/giro-ruso.webp","img/ejercicios/hip-thrust.webp","img/ejercicios/hiperextensiones.webp","img/ejercicios/hollow-hold.webp","img/ejercicios/jalon-al-pecho.webp","img/ejercicios/jalon-estrecho.webp","img/ejercicios/kettlebell-swing.webp","img/ejercicios/nordic-curl.webp","img/ejercicios/pajaros.webp","img/ejercicios/paseo-granjero.webp","img/ejercicios/patada-de-gluteo.webp","img/ejercicios/patada-triceps.webp","img/ejercicios/peso-muerto-rumano.webp","img/ejercicios/peso-muerto-sumo.webp","img/ejercicios/peso-muerto.webp","img/ejercicios/pike-flexiones.webp","img/ejercicios/plancha-lateral.webp","img/ejercicios/plancha.webp","img/ejercicios/prensa.webp","img/ejercicios/press-arnold.webp","img/ejercicios/press-banca.webp","img/ejercicios/press-cerrado.webp","img/ejercicios/press-declinado.webp","img/ejercicios/press-frances.webp","img/ejercicios/press-hombro-mancuernas.webp","img/ejercicios/press-hombro-maquina.webp","img/ejercicios/press-inclinado-barra.webp","img/ejercicios/press-inclinado-mancuernas.webp","img/ejercicios/press-mancuernas.webp","img/ejercicios/press-militar.webp","img/ejercicios/press-pallof.webp","img/ejercicios/press-pecho-maquina.webp","img/ejercicios/puente-gluteo.webp","img/ejercicios/pullover-polea.webp","img/ejercicios/remo-al-menton.webp","img/ejercicios/remo-con-barra.webp","img/ejercicios/remo-con-mancuerna.webp","img/ejercicios/remo-en-maquina.webp","img/ejercicios/remo-invertido.webp","img/ejercicios/remo-maquina.webp","img/ejercicios/remo-polea-baja.webp","img/ejercicios/remo-t-bar.webp","img/ejercicios/rueda-abdominal.webp","img/ejercicios/saltos-cajon.webp","img/ejercicios/sentadilla-aire.webp","img/ejercicios/sentadilla-frontal.webp","img/ejercicios/sentadilla-goblet.webp","img/ejercicios/sentadilla-hack.webp","img/ejercicios/sentadilla.webp","img/ejercicios/sissy-squat.webp","img/ejercicios/ski-erg.webp","img/ejercicios/step-up.webp","img/ejercicios/superman.webp","img/ejercicios/thrusters.webp","img/ejercicios/zancada-inversa.webp","img/ejercicios/zancadas-bulgaras.webp","img/ejercicios/zancadas-sin-peso.webp","img/ejercicios/zancadas.webp"]

const CACHE_APP = `fzth-app-${VERSION}`
const CACHE_DIBUJOS = 'fzth-dibujos-4c5a59ad7d'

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
