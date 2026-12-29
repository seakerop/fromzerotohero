import { describe, expect, it } from 'vitest'
import { leerCm, leerKg, leerNumero, leerPasos } from '../../src/engine/medidas.js'

describe('lo que se escribe a mano', () => {
  it('kilos y centímetros con coma o punto, a un decimal', () => {
    expect([leerKg('72,4'), leerKg(' 72.46 '), leerCm('88')]).toEqual([72.4, 72.5, 88])
  })

  it('un dedazo no pasa', () => {
    for (const malo of ['', '724', '7,2', 'abc', '-70']) expect(leerKg(malo), malo).toBeNull()
    expect(leerCm('2')).toBeNull()
  })

  it('pasos con o sin separador de miles', () => {
    expect(['8500', '8.500', '8,500', '8 500'].map(leerPasos)).toEqual([8500, 8500, 8500, 8500])
    for (const malo of ['', 'muchos', '9999999', '-5']) expect(leerPasos(malo), malo).toBeNull()
  })

  it('en lo que se cuenta de uno en uno, el punto separa miles', () => {
    const entero = (texto) => leerNumero(texto, { entero: true })
    expect(['13.000', '7,000', '1.500', '12500', '8,5', '9'].map(entero)).toEqual([13000, 7000, 1500, 12500, 9, 9])
    expect(['1.500', '12,5', '9'].map((x) => leerNumero(x))).toEqual([1.5, 12.5, 9])
    expect([entero(''), entero('diez')]).toEqual([NaN, NaN])
  })
})
