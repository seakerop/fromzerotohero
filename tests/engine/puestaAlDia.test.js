import { describe, expect, it } from 'vitest'
import { EJERCICIOS_SEED } from '../../src/data/ejercicios.js'
import { historicoEjercicio, statsActuales } from '../../src/engine/motor.js'
import { statsLineales } from '../../src/engine/stats.js'
import { estadoDeMeta } from '../../src/engine/metas.js'
import { ponerAlDia } from '../../src/engine/puestaAlDia.js'
import { migrar } from '../../src/db/db.js'
import { simularVida } from '../simulacion.js'

const AGUANTES = ['plancha', 'plancha-lateral', 'hollow-hold', 'dead-hang']

// Un personaje tal y como lo dejaba la versión de septiembre.
function deSeptiembre() {
  const e = simularVida({ hasta: '2026-12-29', dias: 150 })
  delete e.progreso.anclaStats
  const enMinutos = (ej) => (AGUANTES.includes(ej.ejercicioId) ? { ...ej, series: ej.series.map((s) => ({ ...s, reps: 1 })) } : ej)
  return {
    ...e,
    ejercicios: [
      ...e.ejercicios
        .filter((x) => x.id !== 'ski-erg')
        .map((x) => (AGUANTES.includes(x.id) ? { ...x, medida: 'tiempo' } : x))
        .map((x) => (x.id === 'press-banca' ? { ...x, equipo: undefined } : x)),
      { id: 'mio', nombre: 'Isometría propia', grupo: 'core', medida: 'tiempo', personalizado: true },
    ],
    sesiones: e.sesiones.map((s) => ({ ...s, ejercicios: s.ejercicios.map(enMinutos) })),
    rutinas: e.rutinas.map((r) => ({
      ...r,
      dias: r.dias.map((d) => ({
        ...d,
        ejercicios: d.ejercicios.map((x) => (AGUANTES.includes(x.ejercicioId) ? { ...x, repsObjetivo: 1 } : x)),
      })),
    })),
    sesionActiva: {
      iniciadaEn: 1, rutinaId: null, diaId: null, nombreDia: 'x',
      ejercicios: [{ ejercicioId: 'plancha', series: [{ pesoKg: 0, reps: 2, hecha: true }] }],
    },
    metas: [{ id: 'm', tipo: 'marca', ejercicioId: 'plancha', objetivo: 3, inicial: 1, horizonte: 'medio', creadaEl: '2026-08-01', cumplidaEl: null }],
  }
}

describe('ponerAlDia', () => {
  it('es idempotente y no toca el original', () => {
    const viejo = deSeptiembre()
    const copia = structuredClone(viejo)
    const una = ponerAlDia(viejo)
    expect(viejo).toEqual(copia)
    expect(ponerAlDia(una)).toEqual(una)
  })

  it('completa la biblioteca sin pisar lo tuyo', () => {
    const e = ponerAlDia(deSeptiembre())
    for (const s of EJERCICIOS_SEED) expect(e.ejercicios.some((x) => x.id === s.id), s.id).toBe(true)
    expect(e.ejercicios.find((x) => x.id === 'press-banca').equipo).toBe('barra')
    expect(e.ejercicios.find((x) => x.id === 'mio')).toMatchObject({ medida: 'tiempo', personalizado: true })
  })

  it('pasa los ejercicios de aguantar de minutos a segundos, historia incluida', () => {
    const viejo = deSeptiembre()
    const e = ponerAlDia(viejo)
    expect(e.ejercicios.find((x) => x.id === 'plancha').medida).toBe('segundos')
    expect(historicoEjercicio(e, 'plancha').mejorSegundos).toBe(60)
    expect(e.sesionActiva.ejercicios[0].series[0].reps).toBe(120)
    const enRutina = e.rutinas[0].dias.flatMap((d) => d.ejercicios).find((x) => x.ejercicioId === 'plancha')
    expect(enRutina.repsObjetivo).toBe(60)
    expect(e.metas[0]).toMatchObject({ objetivo: 180, inicial: 60 })
    expect(estadoDeMeta(e, e.metas[0]).pct).toBe(estadoDeMeta(viejo, viejo.metas[0]).pct)
    // el cardio sigue en minutos
    expect(e.ejercicios.find((x) => x.id === 'cinta').medida).toBe('tiempo')
  })

  it('ninguna stat baja al cambiar de fórmula', () => {
    const viejo = deSeptiembre()
    const antes = statsLineales(viejo)
    const e = ponerAlDia(viejo)
    const ahora = statsActuales(e)
    for (const stat of Object.keys(antes)) expect(ahora[stat], stat).toBeGreaterThanOrEqual(antes[stat])
    expect(ahora.resistencia).toBeGreaterThan(antes.resistencia) // esta iba demasiado lenta
  })

  it('un personaje sin nada hecho no necesita ancla', () => {
    const e = ponerAlDia(migrar({ perfil: { apodo: 'Zero' } }))
    expect(e.progreso.anclaStats).toEqual({})
    expect(ponerAlDia(migrar({})).progreso.anclaStats).toBeUndefined() // sin perfil no hay personaje
  })
})
