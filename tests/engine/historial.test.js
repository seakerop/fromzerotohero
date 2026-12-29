import { describe, expect, it } from 'vitest'
import { cifrasDeSesion, ejerciciosHechos, marcasDe, moverMes, semanasDelMes, semanasDeEntreno } from '../../src/engine/historial.js'

const sesion = (fecha, ejercicios) => ({
  fecha,
  ejercicios: Object.entries(ejercicios).map(([ejercicioId, series]) => ({
    ejercicioId,
    series: series.map(([pesoKg, reps]) => ({ pesoKg, reps })),
  })),
})

const estado = {
  ejercicios: [
    { id: 'press-banca', medida: 'peso_reps' },
    { id: 'plancha', medida: 'segundos' },
    { id: 'fondos', medida: 'peso_reps' },
    { id: 'remo', medida: 'peso_reps' },
  ],
  sesiones: [
    sesion('2026-12-01', { 'press-banca': [[40, 10], [40, 8]], plancha: [[0, 30]] }),
    sesion('2026-12-03', { 'press-banca': [[45, 8]], fondos: [[0, 8]] }),
    sesion('2026-12-22', { 'press-banca': [[42.5, 8]], fondos: [[0, 11]] }),
  ],
}

describe('historial', () => {
  it('cifras de una sesión: las series sin peso cuentan como serie, no como kilos', () => {
    expect(cifrasDeSesion(estado.sesiones[0])).toEqual({ series: 3, kg: 720 })
  })

  it('las semanas sin entrenar aparecen vacías y no se comen el tiempo', () => {
    expect(semanasDeEntreno(estado, '2026-12-29')).toEqual([
      { lunes: '2026-11-30', entrenos: 2, series: 5, kg: 1080 },
      { lunes: '2026-12-07', entrenos: 0, series: 0, kg: 0 },
      { lunes: '2026-12-14', entrenos: 0, series: 0, kg: 0 },
      { lunes: '2026-12-21', entrenos: 1, series: 2, kg: 340 },
      { lunes: '2026-12-28', entrenos: 0, series: 0, kg: 0 },
    ])
    expect(semanasDeEntreno({ sesiones: [] }, '2026-12-29')).toEqual([])
  })

  it('ejercicios hechos, del más repetido al menos', () => {
    expect(ejerciciosHechos(estado).map((x) => [x.ejercicio.id, x.veces])).toEqual([
      ['press-banca', 3], ['fondos', 2], ['plancha', 1],
    ])
  })

  it('la mejor marca puede no ser la última', () => {
    expect(marcasDe(estado, 'press-banca')).toMatchObject({ medida: 'peso_reps', primera: 40, mejor: 45 })
    expect(marcasDe(estado, 'fondos')).toMatchObject({ medida: 'reps', primera: 8, mejor: 11 }) // sin lastre
    expect(marcasDe(estado, 'remo')).toMatchObject({ primera: null, mejor: null })
  })

  it('el calendario empieza en lunes y llena los huecos', () => {
    const semanas = semanasDelMes('2026-12') // el 1 es martes
    expect(semanas).toHaveLength(5)
    expect(semanas[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    expect(semanas[4].slice(3)).toEqual(['2026-12-31', null, null, null])
    expect(semanasDelMes('2027-02')).toHaveLength(4) // 28 días justos de lunes a domingo
  })

  it('pasar de mes cruza el año', () => {
    expect([moverMes('2026-12', 1), moverMes('2027-01', -1), moverMes('2026-07', -12)]).toEqual(['2027-01', '2026-12', '2025-07'])
  })
})
