import { describe, expect, it } from 'vitest'
import { crearEstadoInicial } from '../../src/engine/motor.js'
import { saltoDePeso, siguientePaso, topeDeReps } from '../../src/engine/progresion.js'

function estadoCon(ejercicioId, series, fecha = '2026-07-20') {
  const e = crearEstadoInicial({
    apodo: 'Noa', pesoKg: 90, experiencia: 'algo',
    pasosDia: 4000, diasEjercicioSemana: 2, diasPlanificados: [1, 3, 5], hoy: '2026-07-01',
  })
  e.sesiones = [{ id: 's1', fecha, ejercicios: [{ ejercicioId, series: series.map(([pesoKg, reps]) => ({ pesoKg, reps })) }] }]
  return e
}

describe('siguientePaso: progresión doble', () => {
  it('la primera vez no propone nada', () => {
    expect(siguientePaso(estadoCon('sentadilla', [[50, 8]]), 'press-banca', null, '2026-07-22')).toBeNull()
  })

  it('por debajo del rango: llega arriba en todas y luego sube', () => {
    const e = estadoCon('press-banca', [[45, 12], [45, 12], [45, 11]])
    expect(siguientePaso(e, 'press-banca', { repsObjetivo: 8 }, '2026-07-22')).toEqual({
      tipo: 'rango', pesoKg: 45, reps: 12, luegoKg: 47.5,
    })
  })

  it('todas arriba: un poco más de peso y de vuelta al objetivo', () => {
    const e = estadoCon('press-banca', [[45, 12], [45, 12], [45, 13]])
    expect(siguientePaso(e, 'press-banca', { repsObjetivo: 8 }, '2026-07-22')).toEqual({
      tipo: 'peso', pesoKg: 47.5, reps: 8,
    })
  })

  it('una sola serie arriba no basta para subir', () => {
    const e = estadoCon('press-banca', [[45, 12]])
    expect(siguientePaso(e, 'press-banca', { repsObjetivo: 8 }, '2026-07-22').tipo).toBe('rango')
  })

  it('las series de calentamiento no cuentan', () => {
    const e = estadoCon('press-banca', [[20, 5], [45, 12], [45, 12]])
    expect(siguientePaso(e, 'press-banca', { repsObjetivo: 8 }, '2026-07-22')).toMatchObject({ tipo: 'peso', pesoKg: 47.5 })
  })

  it('sin rutina deduce el objetivo de cómo lo haces', () => {
    const e = estadoCon('gemelos', [[50, 15], [50, 15]])
    expect(siguientePaso(e, 'gemelos', null, '2026-07-22')).toEqual({ tipo: 'peso', pesoKg: 55, reps: 12 })
  })

  it('sin pesas: una repetición más, o cinco segundos', () => {
    expect(siguientePaso(estadoCon('flexiones', [[0, 10], [0, 8]]), 'flexiones', { repsObjetivo: 10 }, '2026-07-22')).toEqual({ tipo: 'reps', reps: 11 })
    expect(siguientePaso(estadoCon('fondos', [[0, 6]]), 'fondos', { repsObjetivo: 8 }, '2026-07-22')).toEqual({ tipo: 'reps', reps: 7 })
    expect(siguientePaso(estadoCon('plancha', [[0, 30]]), 'plancha', { repsObjetivo: 30 }, '2026-07-22')).toEqual({ tipo: 'segundos', reps: 35 })
  })

  it('el cardio no tiene siguiente paso', () => {
    expect(siguientePaso(estadoCon('cinta', [[0, 20]]), 'cinta', { repsObjetivo: 20 }, '2026-07-22')).toBeNull()
  })

  it('tras un parón propone empezar más ligero, sin reproche ni prisa', () => {
    const e = estadoCon('press-banca', [[60, 12], [60, 12]])
    expect(siguientePaso(e, 'press-banca', { repsObjetivo: 8 }, '2026-08-10').tipo).toBe('peso') // 21 días
    expect(siguientePaso(e, 'press-banca', { repsObjetivo: 8 }, '2026-08-24')).toEqual({
      tipo: 'retomar', pesoKg: 55, reps: 8, dias: 35,
    })
    // con pesos mínimos no propone cero kilos
    const ligero = estadoCon('elevaciones-laterales', [[1, 12]])
    expect(siguientePaso(ligero, 'elevaciones-laterales', null, '2026-08-24')).toBeNull()
  })

  it('topes y saltos razonables', () => {
    expect([5, 8, 10, 12, 15].map(topeDeReps)).toEqual([7, 12, 12, 15, 20])
    expect(saltoDePeso('mancuerna', 6)).toBe(1)
    expect(saltoDePeso('mancuerna', 16)).toBe(2) // juego de 12, 14, 16…
    expect(saltoDePeso('mancuerna', 17.5)).toBe(2.5) // juego de 15, 17,5, 20…
    expect(saltoDePeso('maquina', 60)).toBe(5)
    expect(saltoDePeso('barra', 100)).toBe(2.5)
    expect(saltoDePeso(undefined, 30)).toBe(2.5) // ejercicio propio sin material
  })
})
