// La app instalada: service worker, versiones nuevas e instalación
// (CONTRACT.md §19).

import { useSyncExternalStore } from 'react'

export const VERSION = __VERSION__

const UNA_HORA = 3600000
const RATO_FUERA = 10 * 60000

// ---------------------------------------------------------------- estado

// Lo que la pantalla necesita saber; se sustituye entero en cada cambio para
// que React lo note.
let situacion = { versionNueva: false, instalable: false, instalada: estaInstalada() }
const oyentes = new Set()

function cambiar(parte) {
  situacion = { ...situacion, ...parte }
  oyentes.forEach((fn) => fn())
}

function suscribir(fn) {
  oyentes.add(fn)
  return () => oyentes.delete(fn)
}

const leerSituacion = () => situacion

export function usePwa() {
  return useSyncExternalStore(suscribir, leerSituacion, leerSituacion)
}

// ------------------------------------------------------------ instalación

export function estaInstalada() {
  if (typeof window === 'undefined') return false
  return esAppNativa() || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
}

function esAppNativa() {
  return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())
}

// 'ios' | 'android' | 'ordenador'. El iPad se presenta como un Mac: lo delata
// la pantalla táctil.
export function sistema() {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  return /Android/.test(ua) ? 'android' : 'ordenador'
}

let peticionInstalar = null

export async function instalar() {
  if (!peticionInstalar) return
  peticionInstalar.prompt()
  const { outcome } = await peticionInstalar.userChoice
  peticionInstalar = null
  cambiar({ instalable: false, instalada: outcome === 'accepted' || situacion.instalada })
}

function vigilarInstalacion() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // la invitación sale donde toca, no cuando quiera el navegador
    peticionInstalar = e
    cambiar({ instalable: true })
  })
  window.addEventListener('appinstalled', () => cambiar({ instalable: false, instalada: true }))
}

// ---------------------------------------------------------------- versiones

let registro = null
let enEspera = null
let recargarAlEntrar = false

function preguntarVersion(worker) {
  return new Promise((resolver) => {
    const canal = new MessageChannel()
    canal.port1.onmessage = (e) => resolver(e.data)
    worker.postMessage({ tipo: 'version' }, [canal.port2])
    setTimeout(() => resolver(null), 1500)
  })
}

async function alInstalarse(worker) {
  // Primera instalación, o esta página ya es la nueva: que entre y ya está.
  if (!navigator.serviceWorker.controller || (await preguntarVersion(worker)) === VERSION) {
    worker.postMessage({ tipo: 'activar' })
    return
  }
  enEspera = worker
  cambiar({ versionNueva: true })
}

export function ponerVersionNueva() {
  if (!enEspera) return
  recargarAlEntrar = true
  enEspera.postMessage({ tipo: 'activar' })
}

// true si ha encontrado algo nuevo (se está bajando o espera turno).
export async function buscarVersion() {
  if (!registro) return false
  await registro.update()
  return Boolean(registro.installing || registro.waiting)
}

function pedirDibujos() {
  if (navigator.connection && navigator.connection.saveData) return
  navigator.serviceWorker.ready.then((r) => r.active.postMessage({ tipo: 'dibujos' }))
}

// Con algo a medias (un entreno) la app no se recarga sola.
let ocupada = false
export function marcarOcupada(si) {
  ocupada = si
}

async function registrar() {
  try {
    registro = await navigator.serviceWorker.register('./sw.js')
  } catch (error) {
    console.warn('Sin service worker: la app funciona, pero no sin conexión.', error)
    return
  }
  if (registro.waiting) alInstalarse(registro.waiting)
  registro.addEventListener('updatefound', () => {
    const worker = registro.installing
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') alInstalarse(worker)
    })
  })
  setTimeout(pedirDibujos, 4000)
}

export function iniciarPwa() {
  vigilarInstalacion()
  // En la app nativa los ficheros ya van dentro; en desarrollo estorbaría.
  if (esAppNativa() || !import.meta.env.PROD || !('serviceWorker' in navigator)) return

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recargarAlEntrar) window.location.reload()
  })

  // Después de cargar, para no quitarle ancho de banda al arranque.
  if (document.readyState === 'complete') registrar()
  else window.addEventListener('load', registrar)

  let seFueEn = 0
  let ultimaBusqueda = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      seFueEn = Date.now()
      return
    }
    if (enEspera && Date.now() - seFueEn > RATO_FUERA && !ocupada) {
      ponerVersionNueva()
    } else if (Date.now() - ultimaBusqueda > UNA_HORA) {
      ultimaBusqueda = Date.now()
      buscarVersion().catch(() => {})
    }
  })
}
