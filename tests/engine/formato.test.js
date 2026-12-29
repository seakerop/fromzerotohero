import { afterEach, describe, expect, it } from 'vitest'
import { establecerIdioma } from '../../src/i18n/idioma.js'
import { fmtDuracion, fmtMejora, fmtNum, fmtSegundos, fmtSerie, fmtSeries, fmtVolumen, textoMotivo, textoRecord } from '../../src/i18n/formato.js'
import { MOTIVOS } from '../../src/engine/xp.js'

afterEach(() => establecerIdioma('es'))

// Las cifras llevan espacios que no parten la línea; aquí se comparan como si
// fueran normales para que las pruebas se lean.
const plano = (x) => x.replaceAll('\u00a0', ' ')

describe('formato', () => {
  it('los miles llevan siempre separador, también con cuatro cifras', () => {
    expect(fmtNum(4500)).toBe('4.500')
    expect(fmtNum(62.5)).toBe('62,5')
    establecerIdioma('en')
    expect(fmtNum(4500)).toBe('4,500')
    expect(fmtNum(62.5)).toBe('62.5')
    expect(fmtNum(null)).toBe('—')
  })

  it('kilos movidos, segundos y duración', () => {
    expect([3283, 16400].map((kg) => plano(fmtVolumen(kg)))).toEqual(['3.283 kg', '16,4 t'])
    expect([45, 60, 95].map((s) => plano(fmtSegundos(s)))).toEqual(['45 s', '1:00', '1:35'])
    expect([20, 3120, 3900].map((s) => plano(fmtDuracion(s)))).toEqual(['1 min', '52 min', '1 h 05 min'])
  })

  it('series según su medida', () => {
    const s = (pesoKg, reps) => ({ pesoKg, reps })
    const series = (...args) => plano(fmtSeries(...args))
    expect(plano(fmtSerie('peso_reps', s(62.5, 5)))).toBe('62,5 kg × 5')
    expect(plano(fmtSerie('peso_reps', s(0, 12)))).toBe('12 reps')
    expect([plano(fmtSerie('reps', s(0, 1))), series('reps', [s(0, 1)])]).toEqual(['1 rep', '1 rep'])
    expect(series('peso_reps', [s(45, 12), s(45, 12), s(45, 11)])).toBe('45 kg × 12 · 12 · 11')
    expect(series('peso_reps', [s(40, 12), s(45, 10)])).toBe('40×12 · 45×10')
    expect(series('peso_reps', [s(0, 12), s(0, 10)])).toBe('12 · 10 reps')
    expect(series('segundos', [s(0, 45), s(0, 70)])).toBe('45 s · 1:10')
    expect(series('tiempo', [s(0, 20)])).toBe('20 min')
    expect(series('reps', [])).toBe('')
  })

  it('una serie nunca se parte entre dos líneas', () => {
    expect(fmtSerie('peso_reps', { pesoKg: 17.5, reps: 10 })).not.toMatch(/ /)
  })

  it('récords y motivos hablan el idioma activo', () => {
    const ejercicios = [{ id: 'press-banca', nombre: 'Press banca', personalizado: false }]
    const pr = { ejercicioId: 'press-banca', nombre: 'Press banca', medida: 'peso_reps', pesoKg: 62.5, reps: 5 }
    const record = () => {
      const { nombre, detalle } = textoRecord(pr, ejercicios)
      return `${nombre}: ${plano(detalle)}`
    }
    expect(record()).toBe('Press banca: 62,5 kg × 5')
    establecerIdioma('en')
    expect(record()).toBe('Bench press: 62.5 kg × 5')
    for (const motivo of Object.values(MOTIVOS)) {
      expect(textoMotivo(motivo), motivo).not.toBe(motivo) // ningún motivo se queda en español
    }
  })
})

describe('marcas', () => {
  it('se dice de dónde partías solo si has mejorado', () => {
    const mejora = (...args) => plano(fmtMejora(...args))
    expect(mejora('peso_reps', 35, 47.5)).toBe('35 → 47,5 kg')
    expect(mejora('peso_reps', 40, 40)).toBe('40 kg')
    expect(mejora('segundos', 30, 70)).toBe('30 s → 1:10')
    expect(mejora('reps', 8, 12)).toBe('8 → 12 reps')
  })
})
