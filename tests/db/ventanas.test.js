import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { beforeEach, describe, expect, it, vi } from 'vitest'

// La app instalada y una pestaña del navegador comparten los datos. Cada
// importación tras resetModules es una ventana más: su módulo y su conexión.
async function ventana() {
  vi.resetModules()
  return import('../../src/db/db.js')
}

// Lo que haría la versión de antes, que no sabe nada de todo esto.
async function versionAntigua(xp) {
  const { abrirBD } = await ventana()
  const bd = await abrirBD()
  return new Promise((listo) => {
    const transaccion = bd.transaction(['estado'], 'readwrite')
    transaccion.objectStore('estado').put(personaje(xp), 'v1')
    transaccion.oncomplete = listo
  })
}

async function vaciarComoElNavegador() {
  const bd = await (await ventana()).abrirBD()
  return new Promise((listo) => {
    const transaccion = bd.transaction(['estado'], 'readwrite')
    transaccion.objectStore('estado').clear()
    transaccion.oncomplete = listo
  })
}

const personaje = (xp) => ({ perfil: { apodo: 'Zero' }, progreso: { xp } })
const conXp = (estado, xp) => ({ ...estado, progreso: { ...estado.progreso, xp } })
const guardado = async () => (await ventana()).cargarEstado()

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})

describe('al actualizar desde la versión anterior', () => {
  it('se parte de lo suyo, y lo que siga guardando ella ya no pisa nada', async () => {
    await versionAntigua(42)
    const nueva = await ventana()
    const estado = await nueva.cargarEstado()
    expect(estado.progreso.xp).toBe(42)

    await nueva.guardarEstado(conXp(estado, 50))
    await versionAntigua(43) // seguía abierta en otra ventana
    expect((await guardado()).progreso.xp).toBe(50)
  })
})

describe('dos ventanas a la vez', () => {
  async function dosVentanas() {
    const [a, b] = [await ventana(), await ventana()]
    await a.guardarEstado(personaje(10))
    return { a, b, enA: await a.cargarEstado(), enB: await b.cargarEstado() }
  }

  it('la que no tiene nada nuevo no pisa lo apuntado en la otra', async () => {
    const { a, b, enA, enB } = await dosVentanas()
    await b.guardarEstado(conXp(enB, 20))
    await a.guardarEstado(enA) // al ocultarse
    expect((await guardado()).progreso.xp).toBe(20)
  })

  it('al volver recoge lo de la otra, una sola vez', async () => {
    const { a, b, enA, enB } = await dosVentanas()
    expect(await a.loDeOtraVentana(enA)).toBeUndefined()
    await b.guardarEstado(conXp(enB, 20))
    const recogido = await a.loDeOtraVentana(enA)
    expect(recogido.progreso.xp).toBe(20)
    expect(await a.loDeOtraVentana(recogido)).toBeUndefined()
    await a.guardarEstado(recogido) // no lo reescribe: la otra no tiene por qué recargar
    expect(await b.loDeOtraVentana(await b.cargarEstado())).toBeUndefined()
  })

  it('con algo aún sin guardar aquí, manda lo de aquí', async () => {
    const { a, b, enA, enB } = await dosVentanas()
    await b.guardarEstado(conXp(enB, 20))
    expect(await a.loDeOtraVentana(conXp(enA, 30))).toBeUndefined()
  })

  it('si la otra lo borra todo se entera, y no lo resucita', async () => {
    const { a, b, enA } = await dosVentanas()
    await b.borrarTodo()
    await a.guardarEstado(enA)
    expect(await a.loDeOtraVentana(enA)).toBeNull()
    expect(await guardado()).toBeNull()
  })

  it('desde la bienvenida ve el personaje creado en la otra', async () => {
    const [a, b] = [await ventana(), await ventana()]
    expect(await a.cargarEstado()).toBeNull()
    await b.guardarEstado(personaje(25))
    expect((await a.loDeOtraVentana(null)).progreso.xp).toBe(25)
  })
})

describe('si el navegador vacía la base de datos por su cuenta', () => {
  it('lo de la ventana abierta se vuelve a guardar en vez de darse por borrado', async () => {
    const a = await ventana()
    const estado = personaje(10)
    await a.guardarEstado(estado)
    await vaciarComoElNavegador()
    expect(await a.loDeOtraVentana(estado)).toBeUndefined()
    await a.guardarEstado(estado)
    expect((await guardado()).progreso.xp).toBe(10)
  })
})
