import 'fake-indexeddb/auto'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// El fallo de «Borrar todos los datos» en iOS: el guardado al ocultarse la
// página resucitaba lo recién borrado.

async function abrirApp() {
  vi.resetModules()
  return { ...(await import('../../src/db/db.js')), ...(await import('../../src/db/fotos.js')) }
}

const PERSONAJE = { perfil: { apodo: 'Zero' }, progreso: { xp: 42 } }

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})
afterEach(() => vi.restoreAllMocks())

describe('borrarTodo', () => {
  it('se lleva los datos y las fotos, y lo que intente guardarse después no entra', async () => {
    const app = await abrirApp()
    await app.guardarEstado(PERSONAJE)
    const foto = await app.guardarFoto({ fecha: '2026-07-20', tipo: 'frente', blob: new Blob(['x']) })

    await app.borrarTodo()
    await app.guardarEstado({ perfil: { apodo: 'Fantasma' } }) // el de pagehide
    await app.guardarFoto({ fecha: '2026-07-20', tipo: 'frente', blob: new Blob(['y']) })

    const alVolver = await abrirApp()
    expect(await alVolver.cargarEstado()).toBeNull()
    expect(await alVolver.cargarFoto(foto)).toBeNull()
  })

  it('no espera a que se cierren las demás ventanas', async () => {
    const otra = await abrirApp()
    await otra.guardarEstado(PERSONAJE)
    const app = await abrirApp()
    await app.cargarEstado()
    await app.borrarTodo()
    expect(await (await abrirApp()).cargarEstado()).toBeNull()
  })

  it('después se puede empezar de nuevo', async () => {
    const app = await abrirApp()
    await app.guardarEstado(PERSONAJE)
    await app.borrarTodo()
    const alVolver = await abrirApp()
    await alVolver.cargarEstado()
    await alVolver.guardarEstado({ perfil: { apodo: 'Otro' } })
    expect((await (await abrirApp()).cargarEstado()).perfil.apodo).toBe('Otro')
  })

  it('si falla lo dice, no borra nada y la app sigue guardando', async () => {
    const app = await abrirApp()
    await app.guardarEstado(PERSONAJE)
    vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementation(() => { throw new Error('no se puede') })
    await expect(app.borrarTodo()).rejects.toThrow('no se puede')
    vi.restoreAllMocks()
    expect((await app.cargarEstado()).progreso.xp).toBe(42)
    await app.guardarEstado({ ...PERSONAJE, progreso: { xp: 43 } })
    expect((await (await abrirApp()).cargarEstado()).progreso.xp).toBe(43)
  })
})
