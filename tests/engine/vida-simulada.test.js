import { describe, expect, it } from 'vitest'
import { LOGROS } from '../../src/data/logros.js'
import { aplicar, nivelDesdeXp, progresoEjercicio, statsActuales, totalPorSesion } from '../../src/engine/motor.js'
import { semanasDeEntreno } from '../../src/engine/historial.js'
import { cuentaDeLogro, ejerciciosDistintos, repeticionesSinPeso, volumenTotal } from '../../src/engine/logros.js'
import { simularVida } from '../simulacion.js'

// Comprobaciones de conjunto sobre meses de uso que pasan por el motor real.
// Si una regla deja de encajar con lo que de verdad se guarda, salta aquí.

const HOY = '2026-12-29'
const medioAnio = simularVida({ hasta: HOY, dias: 180 })
const enCasa = simularVida({ hasta: HOY, dias: 180, plantilla: 'casa-abc' })
const dosAnios = simularVida({ hasta: HOY, dias: 730, plantilla: 'torso-pierna', plan: [1, 2, 4, 5] })

describe('medio año en el gimnasio', () => {
  it('los kilos y la variedad cuentan, y sus logros caen', () => {
    expect(volumenTotal(medioAnio)).toBeGreaterThan(50000)
    expect(ejerciciosDistintos(medioAnio)).toBeGreaterThan(10)
    expect(medioAnio.progreso.logros.diez_toneladas).toBeTruthy()
    const semanal = semanasDeEntreno(medioAnio, HOY, 53).reduce((s, x) => s + x.kg, 0)
    expect(volumenTotal(medioAnio)).toBeCloseTo(semanal, 0)
  })

  it('el XP total es exactamente la suma del registro', () => {
    for (const e of [medioAnio, enCasa, dosAnios]) {
      expect(e.progreso.xpLog.reduce((s, x) => s + x.cantidad, 0)).toBe(e.progreso.xp)
    }
  })

  it('a los seis meses aún queda viaje: ni nivel máximo ni stats al tope', () => {
    expect(nivelDesdeXp(medioAnio.progreso.xp).nivel).toBeGreaterThan(18)
    expect(nivelDesdeXp(medioAnio.progreso.xp).nivel).toBeLessThan(30)
    for (const v of Object.values(statsActuales(medioAnio))) expect(v).toBeLessThan(85)
  })

  it('la gráfica de cada ejercicio de la rutina tiene un punto por sesión', () => {
    const id = medioAnio.rutinas[0].dias[0].ejercicios[0].ejercicioId
    const veces = medioAnio.sesiones.filter((s) => s.ejercicios.some((x) => x.ejercicioId === id)).length
    expect(progresoEjercicio(medioAnio, id)).toHaveLength(veces)
  })
})

describe('medio año en casa, sin pesas', () => {
  it('también hay récords, repeticiones y logros propios', () => {
    expect(volumenTotal(enCasa)).toBe(0)
    expect(repeticionesSinPeso(enCasa)).toBeGreaterThan(1000)
    expect(enCasa.progreso.contadores.prsTotales).toBeGreaterThan(5)
    for (const id of ['mas_fuerte', 'mil_repeticiones', 'primera_semana']) {
      expect(enCasa.progreso.logros[id], id).toBeTruthy()
    }
  })
})

describe('dos años', () => {
  it('siguen llegando niveles y estrellas después de Hero', () => {
    const n = nivelDesdeXp(dosAnios.progreso.xp)
    expect(n.etapa.id).toBe('hero')
    expect(n.estrellas).toBeGreaterThan(5)
    expect(n.xpParaSubir).toBeGreaterThan(0)
    expect(dosAnios.progreso.logros.mas_alla).toBeTruthy()
  })
})

describe('logros', () => {
  it('ninguno es imposible: todos caen con datos que el motor puede guardar', () => {
    let e = structuredClone(dosAnios)
    // lo que no simula la vida: fotos, pacto, ejercicio propio, metas, variedad
    e = aplicar(e, { tipo: 'foto', fecha: HOY, fotoId: 'f', fotoTipo: 'frente' }).estado
    e.pacto = { nombre: 'Marta', selladoEl: HOY }
    e.ejercicios.push({ id: 'mio', nombre: 'Mío', grupo: 'core', medida: 'reps', personalizado: true })
    e.metas = Array.from({ length: 5 }, (_, i) => ({ id: `m${i}`, tipo: 'sesiones', objetivo: 1, inicial: 0, cumplidaEl: HOY }))
    e.progreso.rachaMejor = 60
    e.progreso.contadores.diasPasosSobreBaseline = 120
    const series = (pesoKg, reps, n = 1) => Array.from({ length: n }, () => ({ pesoKg, reps, hecha: true }))
    e = aplicar(e, {
      tipo: 'sesion_completada', hoy: HOY,
      sesion: {
        nombreDia: 'Todo', iniciadaEn: 1, duracionSeg: 60,
        ejercicios: e.ejercicios.slice(0, 40).map((x) => ({ ejercicioId: x.id, series: series(200, 20, 5) })),
      },
    }).estado
    e = aplicar(e, {
      tipo: 'sesion_completada', hoy: HOY,
      sesion: { nombreDia: 'Reps', iniciadaEn: 2, duracionSeg: 60, ejercicios: [{ ejercicioId: 'flexiones', series: series(0, 100, 100) }] },
    }).estado
    // siete días seguidos con la barra de pasos llena
    for (let d = 1; d <= 7; d++) {
      e = aplicar(e, { tipo: 'pasos', fecha: `2026-12-0${d}`, pasos: 40000, fuente: 'manual' }).estado
    }
    const faltan = LOGROS.filter((l) => !e.progreso.logros[l.id]).map((l) => l.id)
    expect(faltan).toEqual([])
  })

  it('la cuenta que se enseña coincide con la condición que lo concede', () => {
    for (const e of [medioAnio, enCasa, dosAnios]) {
      for (const l of LOGROS) {
        const c = cuentaDeLogro(e, l.id)
        if (!c) continue
        if (c.llevas >= c.meta) expect(e.progreso.logros[l.id], l.id).toBeTruthy()
        else expect(e.progreso.logros[l.id], l.id).toBeUndefined()
      }
    }
  })
})

describe('total por sesión', () => {
  const vida = simularVida({ hasta: '2026-12-29', dias: 90 })

  it('hay un total por cada sesión con ese ejercicio y cuadra con sus series', () => {
    const id = 'press-banca'
    const con = vida.sesiones.filter((s) => s.ejercicios.some((ej) => ej.ejercicioId === id))
    const totales = totalPorSesion(vida, id)
    expect(totales).toHaveLength(con.length)
    expect(totales.length).toBeGreaterThan(5)
    const series = con.at(-1).ejercicios.find((ej) => ej.ejercicioId === id).series
    expect(totales.at(-1).total).toBe(series.reduce((n, s) => n + s.pesoKg * s.reps, 0))
    expect(totales.every((x) => x.total > 0)).toBe(true)
  })
})
