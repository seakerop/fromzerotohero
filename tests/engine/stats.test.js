import { describe, it, expect } from 'vitest'
import { crearEstadoInicial, aplicar, statsActuales, statsExactas } from '../../src/engine/motor.js'

function estadoBase(hoy = '2026-07-20', extra = {}) {
  const inicial = crearEstadoInicial({
    apodo: 'Noa',
    pesoKg: 96.5,
    experiencia: 'algo',
    pasosDia: 4000,
    diasEjercicioSemana: 2,
    diasPlanificados: [1, 3, 5],
    hoy,
    ...extra,
  })
  return aplicar(inicial, { tipo: 'perfil_creado', hoy }).estado
}

describe('stats iniciales del onboarding', () => {
  it('derivan de experiencia, pasos y días de ejercicio', () => {
    const s = statsActuales(estadoBase())
    expect(s).toEqual({ fuerza: 12, resistencia: 10, constancia: 10 })
  })

  it('fuerza0: ninguna 5, algo 12, habitual 20', () => {
    expect(statsActuales(estadoBase('2026-07-20', { experiencia: 'ninguna' })).fuerza).toBe(5)
    expect(statsActuales(estadoBase('2026-07-20', { experiencia: 'habitual' })).fuerza).toBe(20)
  })

  it('resistencia0 por tramos de pasos', () => {
    expect(statsActuales(estadoBase('2026-07-20', { pasosDia: 2999 })).resistencia).toBe(5)
    expect(statsActuales(estadoBase('2026-07-20', { pasosDia: 3000 })).resistencia).toBe(10)
    expect(statsActuales(estadoBase('2026-07-20', { pasosDia: 6000 })).resistencia).toBe(16)
    expect(statsActuales(estadoBase('2026-07-20', { pasosDia: 9999 })).resistencia).toBe(16)
    expect(statsActuales(estadoBase('2026-07-20', { pasosDia: 10000 })).resistencia).toBe(22)
  })

  it('constancia0 por días de ejercicio actuales', () => {
    expect(statsActuales(estadoBase('2026-07-20', { diasEjercicioSemana: 0 })).constancia).toBe(5)
    expect(statsActuales(estadoBase('2026-07-20', { diasEjercicioSemana: 2 })).constancia).toBe(10)
    expect(statsActuales(estadoBase('2026-07-20', { diasEjercicioSemana: 4 })).constancia).toBe(16)
    expect(statsActuales(estadoBase('2026-07-20', { diasEjercicioSemana: 6 })).constancia).toBe(22)
  })
})

describe('la curva', () => {
  it('sube desde el primer entreno y cada vez más despacio', () => {
    const e = estadoBase()
    const fuerza = (sesiones, records) => {
      e.progreso.contadores.sesionesTotales = sesiones
      e.progreso.contadores.prsTotales = records
      return statsExactas(e).fuerza
    }
    const cero = fuerza(0, 0)
    const semana = fuerza(3, 2)
    const medioAnio = fuerza(78, 60)
    const unAnio = fuerza(156, 90)
    expect(cero).toBe(12)
    expect(semana - cero).toBeGreaterThan(1.5)
    expect(medioAnio).toBeGreaterThan(50)
    expect(medioAnio).toBeLessThan(65)
    expect(unAnio).toBeGreaterThan(65)
    expect(unAnio).toBeLessThan(80)
    expect(unAnio - medioAnio).toBeLessThan(medioAnio - cero)
  })

  it('resistencia: días con la barra de pasos llena y días de cardio', () => {
    const e = estadoBase()
    e.progreso.contadores.diasPasosSobreBaseline = 20
    const soloPasos = statsExactas(e).resistencia
    expect(soloPasos).toBeGreaterThan(20)
    e.sesiones = [
      { fecha: '2026-07-20', ejercicios: [{ ejercicioId: 'cinta', series: [{ pesoKg: 0, reps: 20 }] }] },
      { fecha: '2026-07-20', ejercicios: [{ ejercicioId: 'bici-estatica', series: [{ pesoKg: 0, reps: 20 }] }] },
      { fecha: '2026-07-22', ejercicios: [{ ejercicioId: 'press-banca', series: [{ pesoKg: 60, reps: 8 }] }] },
    ]
    const conCardio = statsExactas(e).resistencia
    e.sesiones = []
    e.progreso.contadores.diasPasosSobreBaseline = 21 // dos cardios el mismo día = un día
    expect(statsExactas(e).resistencia).toBeCloseTo(conCardio, 8)
  })

  it('constancia: semanas perfectas y mejor racha', () => {
    const e = estadoBase()
    e.progreso.contadores.semanasPerfectasClaves = ['2026-W28', '2026-W29', '2026-W30']
    const tres = statsExactas(e).constancia
    e.progreso.rachaMejor = 14
    expect(statsExactas(e).constancia).toBeGreaterThan(tres)
    expect(tres).toBeGreaterThan(17)
  })

  it('resistencia0 usa los pasos del onboarding, no el baseline recalibrado', () => {
    const e = estadoBase()
    e.baseline.pasosDia = 12000 // recalibraciones posteriores no cambian el punto de partida
    expect(statsActuales(e).resistencia).toBe(10)
  })

  it('nunca pasa de 99', () => {
    const e = estadoBase()
    e.progreso.contadores.sesionesTotales = 5000
    e.progreso.contadores.prsTotales = 2000
    e.progreso.contadores.diasPasosSobreBaseline = 5000
    e.progreso.contadores.semanasPerfectasClaves = Array.from({ length: 520 }, (_, n) => `w${n}`)
    e.progreso.rachaMejor = 1000
    for (const v of Object.values(statsActuales(e))) {
      expect(v).toBeGreaterThanOrEqual(98)
      expect(v).toBeLessThanOrEqual(99)
    }
  })

  it('con ancla sigue desde el valor que ya tenías', () => {
    const e = estadoBase()
    e.progreso.contadores.sesionesTotales = 40
    e.progreso.contadores.prsTotales = 50
    e.progreso.anclaStats = { fuerza: { valor: 82, puntos: 70 } }
    expect(statsActuales(e).fuerza).toBe(82)
    e.progreso.contadores.prsTotales = 80
    expect(statsActuales(e).fuerza).toBeGreaterThan(82)
    expect(statsActuales(e).fuerza).toBeLessThan(90)
  })
})
