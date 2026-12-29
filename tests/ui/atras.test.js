import { describe, expect, it } from 'vitest'
import { crearPila, NIVEL } from '../../src/atras.js'

// Un historial de juguete con la misma pega que el real: back() no es
// inmediato, el popstate llega después.
function montar(estadoInicial = null) {
  const entradas = [null]
  if (estadoInicial) entradas.push(estadoInicial)
  let i = entradas.length - 1
  const cola = []
  const historial = {
    get state() { return entradas[i] },
    pushState(estado) { entradas.splice(i + 1); entradas.push(estado); i += 1 },
    back() { cola.push(() => mover(-1)) },
  }
  const pila = crearPila({ historial, luego: (fn) => cola.push(fn) })
  let salidas = 0
  function mover(paso) {
    if (i + paso < 0) { salidas += 1; return }
    i += paso
    pila.alVolver({ state: entradas[i] })
  }
  const reposar = () => { while (cola.length > 0) cola.shift()() }
  return {
    pila,
    reposar,
    gesto() { mover(-1); reposar() },
    adelante() { if (i < entradas.length - 1) mover(1); reposar() },
    posicion: () => i,
    salidas: () => salidas,
  }
}

function abrible(m, nivel = NIVEL.modal) {
  const cosa = { abierto: true, soltar: null }
  cosa.soltar = m.pila.apuntar(() => cosa.cerrar(), nivel)
  cosa.cerrar = () => { cosa.abierto = false; cosa.soltar() }
  return cosa
}

describe('atrás', () => {
  it('cierra lo abierto y no se sale de la app', () => {
    const m = montar()
    const modal = abrible(m)
    m.reposar()
    expect(m.posicion()).toBe(1)
    m.gesto()
    expect(modal.abierto).toBe(false)
    expect(m.posicion()).toBe(0)
    expect(m.salidas()).toBe(0)
    m.gesto()
    expect(m.salidas()).toBe(1)
  })

  it('va de uno en uno, del modal a la vista, da igual el orden en que se apuntaron', () => {
    const m = montar()
    const modal = abrible(m, NIVEL.modal)
    const sub = abrible(m, NIVEL.subvista)
    const vista = abrible(m, NIVEL.vista)
    m.reposar()
    m.gesto()
    expect([modal.abierto, sub.abierto, vista.abierto]).toEqual([false, true, true])
    m.gesto()
    expect([sub.abierto, vista.abierto]).toEqual([false, true])
    m.gesto()
    expect(vista.abierto).toBe(false)
    expect(m.salidas()).toBe(0)
    expect(m.posicion()).toBe(0)
  })

  it('cerrar con el botón no deja un «atrás» muerto', () => {
    const m = montar()
    const modal = abrible(m)
    m.reposar()
    modal.cerrar()
    m.reposar()
    expect(m.posicion()).toBe(0)
    m.gesto()
    expect(m.salidas()).toBe(1)
  })

  it('cerrar uno y abrir otro a la vez no toca el historial', () => {
    const m = montar()
    const uno = abrible(m)
    m.reposar()
    uno.cerrar()
    const otro = abrible(m)
    m.reposar()
    expect(m.posicion()).toBe(1)
    m.gesto()
    expect(otro.abierto).toBe(false)
  })

  it('abrir algo mientras aún está volviendo no se descuadra', () => {
    const m = montar()
    const uno = abrible(m)
    m.reposar()
    uno.cerrar()
    m.pila.programar()
    const cola = []
    cola.push(abrible(m))
    m.reposar()
    expect(m.posicion()).toBe(1)
    m.gesto()
    expect(cola[0].abierto).toBe(false)
    expect(m.salidas()).toBe(0)
  })

  it('«adelante» no cierra nada', () => {
    const m = montar()
    abrible(m)
    m.reposar()
    m.gesto()
    m.adelante()
    expect(m.posicion()).toBe(0)
    expect(m.salidas()).toBe(0)
  })

  it('tras recargar con una entrada suelta, la recoge', () => {
    const m = montar({ 'fzth-atras': true })
    m.pila.programar()
    m.reposar()
    expect(m.posicion()).toBe(0)
  })

  it('Escape solo cierra modales', () => {
    const m = montar()
    const sub = abrible(m, NIVEL.subvista)
    expect(m.pila.alEscape()).toBe(false)
    const modal = abrible(m)
    expect(m.pila.alEscape()).toBe(true)
    expect([sub.abierto, modal.abierto]).toEqual([true, false])
  })
})
