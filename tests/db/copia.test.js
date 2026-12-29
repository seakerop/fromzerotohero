import 'fake-indexeddb/auto'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { simularVida } from '../simulacion.js'

const vida = simularVida({ hasta: '2026-12-29', dias: 30 })

async function abrirApp() {
  vi.resetModules()
  return {
    ...(await import('../../src/db/db.js')),
    ...(await import('../../src/db/fotos.js')),
    ...(await import('../../src/db/copia.js')),
  }
}

const foto = (texto, fecha) => ({ fecha, tipo: 'frente', blob: new Blob([texto], { type: 'image/jpeg' }) })
const enBase64 = (texto, fecha) => ({ fecha, tipo: 'frente', mime: 'image/jpeg', datos: btoa(texto) })

// Un personaje con una foto en el dispositivo, y la copia que va a recuperar.
async function conFoto() {
  const app = await abrirApp()
  const id = await app.guardarFoto(foto('la de aquí', '2026-12-01'))
  const estado = { ...vida, cuerpo: { ...vida.cuerpo, fotos: [{ id, fecha: '2026-12-01', tipo: 'frente' }] } }
  await app.guardarEstado(estado)
  return { app, id, estado, copia: { ...vida, perfil: { ...vida.perfil, apodo: 'Copia' } } }
}

async function cuantasFotos(app) {
  const bd = await app.abrirBD()
  return new Promise((listo) => {
    const peticion = bd.transaction(['fotos']).objectStore('fotos').count()
    peticion.onsuccess = () => listo(peticion.result)
  })
}

// El almacenamiento se llena al llegar a lo que diga `falla`.
function llenar(falla) {
  const { put } = IDBObjectStore.prototype
  vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (valor, clave) {
    if (falla(valor, clave)) throw new DOMException('No cabe', 'QuotaExceededError')
    return put.call(this, valor, clave)
  })
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})
afterEach(() => vi.restoreAllMocks())

describe('recuperar una copia', () => {
  it('deja puesto lo de la copia, fotos incluidas, y retira las de antes', async () => {
    const { app, id, copia } = await conFoto()
    const listo = await app.aplicarCopia({ estado: copia, fotos: [enBase64('la de la copia', '2026-11-01')] })
    expect(listo.cuerpo.fotos).toHaveLength(1)
    expect(await (await app.cargarFoto(listo.cuerpo.fotos[0].id)).text()).toBe('la de la copia')
    expect(await app.cargarFoto(id)).toBeNull()

    const alVolver = await (await abrirApp()).cargarEstado() // sin esperar a que la app guarde
    expect(alVolver.perfil.apodo).toBe('Copia')
    expect(alVolver.cuerpo.fotos).toEqual(listo.cuerpo.fotos)
  })

  it('una copia sin fotos no se lleva las que hay en el dispositivo', async () => {
    const { app, id, estado, copia } = await conFoto()
    const listo = await app.aplicarCopia({ estado: copia, fotos: [] })
    expect(listo.cuerpo.fotos).toEqual(estado.cuerpo.fotos)
    expect(await (await app.cargarFoto(id)).text()).toBe('la de aquí')
  })

  it('si no caben todas las fotos, todo sigue como estaba y no queda ninguna suelta', async () => {
    const { app, id, copia } = await conFoto()
    let van = 0
    llenar((valor) => valor.blob && ++van === 2)
    const fotos = [enBase64('una', '2026-11-01'), enBase64('dos', '2026-11-02')]
    await expect(app.aplicarCopia({ estado: copia, fotos })).rejects.toThrow('No cabe')
    vi.restoreAllMocks()
    expect(await cuantasFotos(app)).toBe(1)
    expect(await app.cargarFoto(id)).not.toBeNull()
    expect((await app.cargarEstado()).perfil.apodo).toBe('Noa')
  })

  it('si lo que no cabe es el estado, lo mismo', async () => {
    const { app, id, copia } = await conFoto()
    llenar((_, clave) => clave === 'v2')
    await expect(app.aplicarCopia({ estado: copia, fotos: [enBase64('una', '2026-11-01')] })).rejects.toThrow('No cabe')
    vi.restoreAllMocks()
    expect(await cuantasFotos(app)).toBe(1)
    expect(await app.cargarFoto(id)).not.toBeNull()
    expect((await app.cargarEstado()).perfil.apodo).toBe('Noa')
  })
})

describe('guardar una copia', () => {
  it('lo que se guarda se puede recuperar en otro dispositivo', async () => {
    const { app, estado } = await conFoto()
    const { fichero, sinFotos } = await app.prepararCopia(estado)
    expect(sinFotos).toBe(false)

    globalThis.indexedDB = new IDBFactory() // el móvil nuevo
    const nuevo = await abrirApp()
    const listo = await nuevo.aplicarCopia(await nuevo.leerCopia(fichero))
    expect(listo.sesiones).toEqual(estado.sesiones)
    expect(listo.progreso).toEqual(estado.progreso)
    expect(await (await nuevo.cargarFoto(listo.cuerpo.fotos[0].id)).text()).toBe('la de aquí')
  })
})
