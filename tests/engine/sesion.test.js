import { describe, expect, it } from 'vitest'
import { aplicar } from '../../src/engine/motor.js'
import {
  anadirEjercicio, anadirSerie, aplicarPropuesta, cambiarEjercicio, editarSerie, ejercicioEnCurso,
  eventoDeSesion, finOlvidado, kilosDeMas, marcarSerie, minutosDeDia, moverEjercicio, prellenarSeries,
  proximoDia, quitarEjercicio, quitarSerie, repeticionesDe, resumenDeSesion, retomarSesion, sesionDeDia,
  sesionLibre, sesionSinEstrenar,
} from '../../src/engine/sesion.js'
import { rutinaDesdePlantilla, simularVida } from '../simulacion.js'

const AHORA = Date.parse('2026-12-29T18:00:00')
const vida = simularVida({ hasta: '2026-12-29', dias: 60 })
const nuevo = { ...simularVida({ hasta: '2026-12-29', dias: 0 }), rutinas: [rutinaDesdePlantilla('fb-abc')] }

function sesionDe(series) {
  return { ...sesionLibre('Libre', { ahora: AHORA }), ejercicios: [{ ejercicioId: 'press-banca', series }] }
}
const s = (pesoKg, reps, hecha = false) => ({ pesoKg, reps, hecha })

describe('preparar la sesión', () => {
  it('sin historia usa el objetivo de la rutina, con su unidad', () => {
    expect(prellenarSeries(nuevo, 'press-banca', { seriesObjetivo: 4, repsObjetivo: 6, pesoObjetivoKg: 40 }))
      .toEqual([s(40, 6), s(40, 6), s(40, 6), s(40, 6)])
    expect(prellenarSeries(nuevo, 'plancha', null)).toEqual([s(0, 30), s(0, 30), s(0, 30)])
  })

  it('la primera vez con barra parte de la barra vacía, salvo los de brazo', () => {
    const pesoDe = (id) => prellenarSeries(nuevo, id, null)[0].pesoKg
    expect(['sentadilla', 'press-militar', 'peso-muerto'].map(pesoDe)).toEqual([20, 20, 20])
    expect(['curl-barra', 'press-pecho-maquina', 'curl-mancuernas', 'fondos'].map(pesoDe)).toEqual([0, 0, 0, 0])
  })

  it('con historia repite lo de la última vez, serie a serie', () => {
    const { ultimaVez } = { ultimaVez: vida.sesiones.at(-1).ejercicios[0] }
    const series = prellenarSeries(vida, ultimaVez.ejercicioId, { seriesObjetivo: ultimaVez.series.length + 1, repsObjetivo: 8 })
    expect(series.slice(0, -1).map(({ pesoKg, reps }) => ({ pesoKg, reps }))).toEqual(ultimaVez.series)
    expect(series.at(-1)).toMatchObject(ultimaVez.series.at(-1))
    expect(series.every((x) => x.hecha === false)).toBe(true)
  })

  it('un día de la rutina trae todos sus ejercicios', () => {
    const rutina = nuevo.rutinas[0]
    const sesion = sesionDeDia(nuevo, rutina, rutina.dias[1], { ahora: AHORA })
    expect(sesion.ejercicios.map((x) => x.ejercicioId)).toEqual(rutina.dias[1].ejercicios.map((x) => x.ejercicioId))
    expect(sesion).toMatchObject({ rutinaId: rutina.id, diaId: rutina.dias[1].id, fechaObjetivo: null })
  })
})

describe('editar la sesión', () => {
  it('el peso arrastra a las series de debajo que siguen intactas', () => {
    const antes = sesionDe([s(0, 8), s(0, 8), s(30, 8), s(0, 8, true)])
    const despues = editarSerie(antes, 0, 0, { pesoKg: 40 })
    expect(despues.ejercicios[0].series.map((x) => x.pesoKg)).toEqual([40, 40, 30, 0])
    expect(antes.ejercicios[0].series[0].pesoKg).toBe(0)
  })

  it('las repeticiones no arrastran', () => {
    const despues = editarSerie(sesionDe([s(40, 8), s(40, 8)]), 0, 0, { reps: 10 })
    expect(despues.ejercicios[0].series.map((x) => x.reps)).toEqual([10, 8])
  })

  it('usar la propuesta cambia solo lo que falta por hacer', () => {
    const despues = aplicarPropuesta(sesionDe([s(40, 12, true), s(40, 12), s(40, 11)]), 0, { pesoKg: 42.5, reps: 8 })
    expect(despues.ejercicios[0].series).toEqual([s(40, 12, true), s(42.5, 8), s(42.5, 8)])
  })

  it('una propuesta sin peso respeta el que hubiera', () => {
    const despues = aplicarPropuesta(sesionDe([s(0, 9)]), 0, { reps: 10 })
    expect(despues.ejercicios[0].series).toEqual([s(0, 10)])
  })

  it('añade y quita series', () => {
    const una = sesionDe([s(40, 8, true)])
    const dos = anadirSerie(una, 0, 'peso_reps')
    expect(dos.ejercicios[0].series).toEqual([s(40, 8, true), s(40, 8)])
    expect(quitarSerie(dos, 0, 0).ejercicios[0].series).toEqual([s(40, 8)])
    expect(anadirSerie(sesionDe([]), 0, 'segundos').ejercicios[0].series).toEqual([s(0, 30)])
  })

  it('mueve, quita, añade y cambia ejercicios sin perder el sitio', () => {
    const rutina = nuevo.rutinas[0]
    const sesion = sesionDeDia(nuevo, rutina, rutina.dias[0], { ahora: AHORA })
    const ids = (x) => x.ejercicios.map((e) => e.ejercicioId)
    const [a, b, ...resto] = ids(sesion)
    expect(ids(moverEjercicio(sesion, 0, 1))).toEqual([b, a, ...resto])
    expect(moverEjercicio(sesion, 0, -1)).toBe(sesion)
    expect(ids(quitarEjercicio(sesion, 0))).toEqual([b, ...resto])
    expect(ids(anadirEjercicio(nuevo, sesion, 'dominadas')).at(-1)).toBe('dominadas')
    expect(ids(cambiarEjercicio(nuevo, sesion, 1, 'dominadas'))).toEqual([a, 'dominadas', ...resto])
  })

  it('cambiar un ejercicio a medias conserva las series que ya habías hecho', () => {
    const despues = cambiarEjercicio(nuevo, sesionDe([s(40, 8, true), s(40, 7, true), s(40, 8)]), 0, 'fondos')
    expect(despues.ejercicios.map((x) => x.ejercicioId)).toEqual(['press-banca', 'fondos'])
    expect(despues.ejercicios[0].series).toEqual([s(40, 8, true), s(40, 7, true)])
    expect(resumenDeSesion(despues).hechas).toBe(2)
    expect(ejercicioEnCurso(despues)).toBe(1)
  })

  it('un día sin nombre se guarda con uno', () => {
    const [rutina] = nuevo.rutinas
    expect(sesionDeDia(nuevo, rutina, { ...rutina.dias[0], nombre: ' ' }, { ahora: AHORA }).nombreDia).toBe('Entreno')
  })
})

describe('por dónde voy', () => {
  const sesion = {
    ejercicios: [
      { ejercicioId: 'a', series: [s(0, 1, true)] },
      { ejercicioId: 'b', series: [s(0, 1, true), s(0, 1)] },
      { ejercicioId: 'c', series: [s(0, 1)] },
    ],
  }

  it('el primero con algo por hacer, dando la vuelta', () => {
    expect(ejercicioEnCurso(sesion)).toBe(1)
    expect(ejercicioEnCurso(sesion, 2)).toBe(2)
    const sinC = { ejercicios: sesion.ejercicios.slice(0, 2) }
    expect(ejercicioEnCurso(sinC, 0)).toBe(1)
    expect(ejercicioEnCurso({ ejercicios: [sesion.ejercicios[1], sesion.ejercicios[0]] }, 1)).toBe(0)
  })

  it('-1 cuando está todo hecho o no hay nada', () => {
    expect(ejercicioEnCurso({ ejercicios: [sesion.ejercicios[0]] })).toBe(-1)
    expect(ejercicioEnCurso({ ejercicios: [] })).toBe(-1)
  })

  it('cuenta series y kilos hechos', () => {
    expect(resumenDeSesion(sesionDe([s(40, 10, true), s(40, 10), s(0, 10, true)])))
      .toEqual({ total: 3, hechas: 2, volumenKg: 400 })
  })
})

describe('marcar series', () => {
  const opciones = { ahora: AHORA, descansoSeg: 90 }

  it('empieza el descanso y apunta la hora', () => {
    const una = marcarSerie(sesionDe([s(40, 8), s(40, 8)]), 0, 0, opciones)
    expect(una.ejercicios[0].series[0].hecha).toBe(true)
    expect(una).toMatchObject({ descanso: { hasta: AHORA + 90000, total: 90 }, ultimaSerieEn: AHORA })
  })

  it('en la última serie de la sesión no hay descanso que valga', () => {
    expect(marcarSerie(sesionDe([s(40, 8, true), s(40, 8)]), 0, 1, opciones).descanso).toBeNull()
  })

  it('con el descanso apagado tampoco, y desmarcar no lo toca', () => {
    expect(marcarSerie(sesionDe([s(40, 8), s(40, 8)]), 0, 0, { ...opciones, descansoSeg: 0 }).descanso).toBeNull()
    const una = marcarSerie(sesionDe([s(40, 8), s(40, 8)]), 0, 0, opciones)
    const ninguna = marcarSerie(una, 0, 0, { ...opciones, ahora: AHORA + 5000 })
    expect(ninguna.ejercicios[0].series[0].hecha).toBe(false)
    expect(ninguna.descanso).toEqual(una.descanso)
  })
})

describe('lo que se cuenta al terminar', () => {
  const vida = simularVida({ hasta: '2026-12-29', dias: 40 })
  const ultima = vida.sesiones.at(-1)
  const repetida = {
    ...ultima,
    ejercicios: ultima.ejercicios.map((ej) => ({ ...ej, series: ej.series.map((x) => ({ ...x, hecha: true })) })),
  }

  it('compara con la última vez de ese mismo día y solo si va a más', () => {
    expect(kilosDeMas(vida, repetida)).toBeNull()
    const [primero, ...resto] = repetida.ejercicios
    const mas = { ...repetida, ejercicios: [{ ...primero, series: [...primero.series, s(100, 5, true)] }, ...resto] }
    expect(kilosDeMas(vida, mas)).toBe(500)
    const menos = { ...repetida, ejercicios: [primero] }
    expect(kilosDeMas(vida, menos)).toBeNull()
    expect(kilosDeMas(vida, { ...repetida, diaId: null })).toBeNull()
  })

  it('cuenta repeticiones, no segundos ni minutos', () => {
    const mixta = {
      ejercicios: [
        { ejercicioId: 'press-banca', series: [s(40, 8, true), s(40, 8)] },
        { ejercicioId: 'plancha', series: [s(0, 45, true)] },
      ],
    }
    expect(repeticionesDe(vida, mixta)).toBe(8)
  })
})

describe('sesiones olvidadas', () => {
  const HORA = 3600000
  const olvidada = { ...sesionDe([s(40, 10, true), s(40, 10)]), ultimaSerieEn: AHORA + HORA }

  it('se guardan con el día y la duración de la última serie', () => {
    const evento = eventoDeSesion(olvidada, AHORA + 50 * HORA)
    expect(evento.hoy).toBe('2026-12-29')
    expect(evento.sesion.duracionSeg).toBe(3600)
  })

  it('marcar lo que faltaba no les cambia la fecha ni arranca un descanso', () => {
    const completa = marcarSerie(olvidada, 0, 1, { ahora: AHORA + 20 * HORA, descansoSeg: 90 })
    expect(completa.descanso).toBe(olvidada.descanso)
    const evento = eventoDeSesion(completa, AHORA + 20 * HORA)
    expect([evento.hoy, evento.sesion.duracionSeg]).toEqual(['2026-12-29', 3600])
  })

  it('si sigues ahora, es de hoy y las horas de en medio no cuentan', () => {
    const ahora = AHORA + 20 * HORA
    const seguida = retomarSesion(olvidada, ahora)
    expect(finOlvidado(seguida, ahora)).toBeNull()
    const evento = eventoDeSesion(seguida, ahora + HORA / 2)
    expect([evento.hoy, evento.sesion.duracionSeg]).toEqual(['2026-12-30', 5400])
  })

  it('un descanso largo no es un olvido', () => {
    expect(finOlvidado(olvidada, AHORA + 2 * HORA)).toBeNull()
    expect(eventoDeSesion(olvidada, AHORA + 2 * HORA).sesion.duracionSeg).toBe(7200)
  })

  it('sin una sola serie y de hace medio día, no hay nada que guardar', () => {
    const vacia = sesionDe([s(40, 10)])
    expect(sesionSinEstrenar(vacia, AHORA + HORA)).toBe(false)
    expect(sesionSinEstrenar(vacia, AHORA + 13 * HORA)).toBe(true)
    expect(sesionSinEstrenar(olvidada, AHORA + 13 * HORA)).toBe(false)
  })
})

describe('guardar la sesión', () => {
  it('el evento pasa por el motor y solo guarda lo hecho', () => {
    const sesion = sesionDe([s(40, 10, true), s(40, 10)])
    const { estado } = aplicar(nuevo, eventoDeSesion(sesion, AHORA + 45 * 60 * 1000))
    expect(estado.sesiones.at(-1)).toMatchObject({
      fecha: '2026-12-29', duracionSeg: 2700,
      ejercicios: [{ ejercicioId: 'press-banca', series: [{ pesoKg: 40, reps: 10 }] }],
    })
  })

  it('la de ayer va con fecha de ayer y sin duración', () => {
    const evento = eventoDeSesion({ ...sesionDe([s(40, 10, true)]), fechaObjetivo: '2026-12-28' }, AHORA)
    expect(evento.hoy).toBe('2026-12-28')
    expect(evento.sesion.duracionSeg).toBe(0)
  })
})

describe('qué día toca', () => {
  const [d1, d2, d3] = nuevo.rutinas[0].dias
  const con = (sesiones, rutinas = nuevo.rutinas) => ({ ...nuevo, rutinas, sesiones })
  const hecha = (diaId, rutinaId = nuevo.rutinas[0].id) => ({ rutinaId, diaId })

  it('empieza por el primero y va en rotación', () => {
    expect(proximoDia(con([])).dia).toBe(d1)
    expect(proximoDia(con([hecha(d1.id)])).dia).toBe(d2)
    expect(proximoDia(con([hecha(d3.id)])).dia).toBe(d1)
  })

  it('un entreno libre no mueve la rotación', () => {
    expect(proximoDia(con([hecha(d1.id), { rutinaId: null, diaId: null }])).dia).toBe(d2)
  })

  it('se salta los días vacíos y las rutinas borradas o sin ejercicios', () => {
    const vacio = { ...d2, ejercicios: [] }
    const rutina = { ...nuevo.rutinas[0], dias: [d1, vacio, d3] }
    expect(proximoDia(con([hecha(d1.id)], [rutina])).dia).toBe(d3)
    expect(proximoDia(con([hecha('x', 'borrada')])).dia).toBe(d1)
    expect(proximoDia(con([], [{ id: 'r', nombre: 'Vacía', dias: [vacio] }]))).toBeNull()
    expect(proximoDia(con([], []))).toBeNull()
  })
})

describe('cuánto se tarda', () => {
  const dia = nuevo.rutinas[0].dias[0]

  it('la primera vez hace la cuenta con series y descanso', () => {
    const minutos = minutosDeDia(nuevo, dia)
    expect(minutos % 5).toBe(0)
    expect(minutos).toBeGreaterThanOrEqual(25)
    expect(minutos).toBeLessThanOrEqual(60)
  })

  it('después, lo que tardas tú', () => {
    const sesiones = [3000, 3600, 4200].map((duracionSeg) => ({ diaId: dia.id, duracionSeg }))
    expect(minutosDeDia({ ...nuevo, sesiones }, dia)).toBe(60)
    for (const duracionSeg of [30, 16 * 3600]) { // ni un toque sin querer ni uno abierto hasta mañana
      expect(minutosDeDia({ ...nuevo, sesiones: [{ diaId: dia.id, duracionSeg }] }, dia)).toBe(minutosDeDia(nuevo, dia))
    }
  })
})
