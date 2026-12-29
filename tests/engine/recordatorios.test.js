import { describe, expect, it } from 'vitest'
import { tocaCopia } from '../../src/engine/recordatorios.js'

const con = (ajustes, sesiones = 20) => ({ ajustes, sesiones: Array.from({ length: sesiones }, () => ({})) })
const HOY = '2026-12-29'

describe('recordatorio de copia', () => {
  it('sale cuando hay algo que perder y nunca se ha guardado o hace un mes', () => {
    expect(tocaCopia(con({}), HOY)).toBe(true)
    expect(tocaCopia(con({ ultimaCopia: '2026-11-29' }), HOY)).toBe(true)
    expect(tocaCopia(con({ ultimaCopia: '2026-12-10' }), HOY)).toBe(false)
  })

  it('no molesta a quien acaba de empezar', () => {
    expect(tocaCopia(con({}, 3), HOY)).toBe(false)
  })

  it('«ahora no» lo calla dos semanas', () => {
    expect(tocaCopia(con({ copiaPospuesta: '2026-12-20' }), HOY)).toBe(false)
    expect(tocaCopia(con({ copiaPospuesta: '2026-12-15' }), HOY)).toBe(true)
  })

  it('una fecha que no ha llegado (el reloj iba adelantado) no lo calla', () => {
    expect(tocaCopia(con({ ultimaCopia: '2027-06-01' }), HOY)).toBe(true)
    expect(tocaCopia(con({ copiaPospuesta: '2027-06-01' }), HOY)).toBe(true)
  })
})
