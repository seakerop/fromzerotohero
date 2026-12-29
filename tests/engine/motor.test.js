import { describe, it, expect } from 'vitest'
import {
  crearEstadoInicial,
  aplicar,
  nivelDesdeXp,
  statsActuales,
  calcularRacha,
  historicoEjercicio,
  progresoEjercicio,
  pesosConMedia,
  medidaEfectiva,
  corregirSesion,
  borrarRegistro,
  reponerRegistro,
  diasCamino,
} from '../../src/engine/motor.js'
import { EJERCICIOS_SEED } from '../../src/data/ejercicios.js'

function respuestas(hoy = '2026-07-20', extra = {}) {
  return {
    apodo: 'Noa',
    pesoKg: 96.5,
    experiencia: 'algo',
    pasosDia: 4000,
    diasEjercicioSemana: 2,
    diasPlanificados: [1, 3, 5],
    hoy,
    ...extra,
  }
}

function estadoBase(hoy = '2026-07-20', extra = {}) {
  const inicial = crearEstadoInicial(respuestas(hoy, extra))
  return aplicar(inicial, { tipo: 'perfil_creado', hoy }).estado
}

function sesionCon(ejercicios, extra = {}) {
  return {
    rutinaId: null,
    diaId: null,
    nombreDia: 'Entreno libre',
    iniciadaEn: 1780000000000,
    duracionSeg: 3600,
    ejercicios: ejercicios.map(([ejercicioId, series]) => ({
      ejercicioId,
      series: series.map(([pesoKg, reps, hecha = true]) => ({ pesoKg, reps, hecha })),
    })),
    ...extra,
  }
}

function congelar(obj) {
  Object.freeze(obj)
  for (const valor of Object.values(obj)) {
    if (valor && typeof valor === 'object' && !Object.isFrozen(valor)) congelar(valor)
  }
  return obj
}

describe('crearEstadoInicial', () => {
  it('crea el estado completo del contrato', () => {
    const e = crearEstadoInicial(respuestas())
    expect(e.version).toBe(1)
    expect(e.perfil).toEqual({ apodo: 'Noa', experiencia: 'algo', creadoEl: '2026-07-20' })
    expect(e.baseline).toEqual({
      pasosDia: 4000,
      diasEjercicioSemana: 2,
      pesoInicialKg: 96.5,
      historial: [{ fecha: '2026-07-20', pasosDia: 4000 }],
      ultimaRecalibracion: '2026-07-20',
    })
    expect(e.ajustes).toEqual({ diasPlanificados: [1, 3, 5], descansoSeg: 90, metaPasos: null })
    expect(e.progreso.xp).toBe(0)
    expect(e.progreso.logros).toEqual({})
    expect(e.progreso.contadores).toEqual({
      sesionesTotales: 0,
      prsTotales: 0,
      diasPasosSobreBaseline: 0,
      semanasPerfectasClaves: [],
    })
    expect(e.progreso.rachaMejor).toBe(0)
    expect(e.progreso.xpLog).toEqual([])
    expect(e.ejercicios).toEqual(EJERCICIOS_SEED)
    expect(e.ejercicios).not.toBe(EJERCICIOS_SEED) // copia, no referencia
    expect(e.rutinas).toEqual([])
    expect(e.sesiones).toEqual([])
    expect(e.sesionActiva).toBeNull()
    expect(e.pasos).toEqual([])
    // El peso del onboarding arranca la gráfica; no da XP (xpLog vacío).
    expect(e.cuerpo.pesos).toEqual([{ fecha: '2026-07-20', kg: 96.5 }])
    expect(e.cuerpo.medidas).toEqual([])
    expect(e.cuerpo.fotos).toEqual([])
  })

  it('la biblioteca seed trae ~38 ejercicios y los 4 tipos de medida', () => {
    expect(EJERCICIOS_SEED.length).toBeGreaterThanOrEqual(38)
    const medidas = new Set(EJERCICIOS_SEED.map((x) => x.medida))
    expect(medidas).toEqual(new Set(['peso_reps', 'reps', 'tiempo', 'segundos']))
    const ids = EJERCICIOS_SEED.map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length) // ids únicos
    for (const id of ['press-banca', 'sentadilla', 'peso-muerto', 'dominadas', 'plancha', 'hip-thrust']) {
      expect(ids).toContain(id)
    }
  })

  it('el peso es opcional: sin él no hay apunte ni punto de partida', () => {
    const { pesoKg, ...sinPeso } = respuestas()
    const e = crearEstadoInicial(sinPeso)
    expect(e.cuerpo.pesos).toEqual([])
    expect(e.baseline.pesoInicialKg).toBeNull()
    expect(aplicar(e, { tipo: 'peso', fecha: '2026-07-21', kg: 80 }).estado.cuerpo.pesos).toEqual([{ fecha: '2026-07-21', kg: 80 }])
  })

  it('ordena y depura los días planificados', () => {
    const e = crearEstadoInicial(respuestas('2026-07-20', { diasPlanificados: [5, 1, 3, 5, 9] }))
    expect(e.ajustes.diasPlanificados).toEqual([1, 3, 5])
  })
})

describe('aplicar es puro e inmutable', () => {
  const eventos = [
    { tipo: 'perfil_creado', hoy: '2026-07-20' },
    {
      tipo: 'sesion_completada',
      hoy: '2026-07-20',
      sesion: sesionCon([['press-banca', [[60, 8], [60, 8]]]]),
    },
    { tipo: 'pasos', fecha: '2026-07-20', pasos: 6000, fuente: 'manual' },
    { tipo: 'peso', fecha: '2026-07-20', kg: 95 },
    { tipo: 'medidas', fecha: '2026-07-20', medidas: { cinturaCm: 100 } },
    { tipo: 'foto', fecha: '2026-07-20', fotoId: 'f1', fotoTipo: 'frente' },
    { tipo: 'tick_diario', hoy: '2026-08-01' },
  ]

  for (const evento of eventos) {
    it(`no muta el estado de entrada con '${evento.tipo}'`, () => {
      const e = estadoBase()
      const foto = JSON.stringify(e)
      congelar(e) // cualquier mutación lanzaría en modo estricto
      const { estado } = aplicar(e, evento)
      expect(JSON.stringify(e)).toBe(foto)
      expect(estado).not.toBe(e)
    })
  }

  it('un evento desconocido devuelve estado equivalente y sin resultados', () => {
    const e = estadoBase()
    const { estado, resultados } = aplicar(e, { tipo: 'meteorito', hoy: '2026-07-20' })
    expect(resultados).toEqual([])
    expect(estado).toEqual(e)
    expect(estado).not.toBe(e)
  })
})

describe('sesion_completada: filtrado y resultados', () => {
  it('filtra series no hechas y ejercicios vacíos; guarda series limpias', () => {
    const e = estadoBase()
    const { estado } = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-20',
      sesion: sesionCon([
        ['press-banca', [[60, 8, true], [60, 8, false], [62.5, 6, true]]],
        ['sentadilla', [[80, 5, false]]],
      ]),
    })
    const sesion = estado.sesiones[0]
    expect(sesion.ejercicios).toEqual([
      { ejercicioId: 'press-banca', series: [{ pesoKg: 60, reps: 8 }, { pesoKg: 62.5, reps: 6 }] },
    ])
    expect(sesion.xpGanado).toBe(50 + 5 * 2)
    expect(sesion.fecha).toBe('2026-07-20')
    expect(sesion.id).toBeTruthy()
    expect(sesion.nombreDia).toBe('Entreno libre')
  })

  it('si todas las series quedan sin hacer no guarda nada y resultados = []', () => {
    const e = estadoBase()
    const { estado, resultados } = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-20',
      sesion: sesionCon([['press-banca', [[60, 8, false]]]]),
    })
    expect(resultados).toEqual([])
    expect(estado.sesiones).toEqual([])
    expect(estado.progreso.contadores.sesionesTotales).toBe(0)
    expect(estado.progreso.xp).toBe(e.progreso.xp)
  })

  it('limpia sesionActiva al completar', () => {
    const e = estadoBase()
    e.sesionActiva = { iniciadaEn: 1, rutinaId: null, diaId: null, nombreDia: 'Torso', ejercicios: [] }
    const { estado } = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-20',
      sesion: sesionCon([['press-banca', [[60, 8]]]]),
    })
    expect(estado.sesionActiva).toBeNull()
  })

  it('los resultados salen en el orden del contrato: xp, pr, logro, nivel, racha', () => {
    let e = estadoBase()
    e = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-20',
      sesion: sesionCon([['press-banca', [[60, 8], [60, 8], [60, 8]]]]),
    }).estado
    // Miércoles planificado, con PR, con logro (mas_fuerte), cruza nivel y crece la racha.
    const { resultados } = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-22',
      sesion: sesionCon([['press-banca', [[70, 8], [70, 8], [70, 8]]]]),
    })
    expect(resultados.map((r) => r.tipo)).toEqual(['xp', 'pr', 'logro', 'nivel', 'racha'])
    expect(resultados[0].motivo).toBe('Sesión completada')
    expect(resultados[0].cantidad).toBe(65 + 40) // sesión + PR dentro del mismo resultado
    expect(resultados[2].logro.id).toBe('mas_fuerte')
  })
})

describe('selectores', () => {
  function estadoConHistorial() {
    let e = estadoBase()
    e = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-20',
      sesion: sesionCon([
        ['press-banca', [[60, 8], [60, 8]]],
        ['flexiones', [[0, 12]]],
        ['plancha', [[0, 30]]],
        ['cinta', [[0, 20]]],
      ]),
    }).estado
    e = aplicar(e, {
      tipo: 'sesion_completada',
      hoy: '2026-07-22',
      sesion: sesionCon([
        ['press-banca', [[62.5, 5], [60, 10]]],
        ['flexiones', [[0, 15]]],
        ['plancha', [[0, 45]]],
        ['cinta', [[0, 25]]],
      ]),
    }).estado
    return e
  }

  it('historicoEjercicio: killer feature de la última vez + mejores marcas', () => {
    const e = estadoConHistorial()
    const h = historicoEjercicio(e, 'press-banca')
    expect(h.vecesHecho).toBe(2)
    expect(h.ultimaVez.fecha).toBe('2026-07-22')
    expect(h.ultimaVez.series).toEqual([{ pesoKg: 62.5, reps: 5 }, { pesoKg: 60, reps: 10 }])
    expect(h.mejorPesoKg).toBe(62.5)
    expect(h.mejor1rmKg).toBe(80) // 60 × 10
    expect(h.serie1rm).toEqual({ pesoKg: 60, reps: 10 })
    expect(h.mejorReps).toBeNull()
    expect(h.mejorMinutos).toBeNull()
  })

  it('historicoEjercicio con repeticiones, segundos y minutos', () => {
    const e = estadoConHistorial()
    const flex = historicoEjercicio(e, 'flexiones')
    expect(flex.mejorReps).toBe(15)
    expect(flex.mejorPesoKg).toBeNull()
    expect(historicoEjercicio(e, 'plancha')).toMatchObject({ mejorSegundos: 45, mejorMinutos: null })
    expect(historicoEjercicio(e, 'cinta')).toMatchObject({ mejorMinutos: 25, mejorSegundos: null })
  })

  it('historicoEjercicio de un ejercicio nunca hecho', () => {
    const h = historicoEjercicio(estadoBase(), 'sentadilla')
    expect(h).toEqual({
      vecesHecho: 0,
      ultimaVez: null,
      mejorPesoKg: null,
      mejor1rmKg: null,
      mejorReps: null,
      mejorMinutos: null,
      mejorSegundos: null,
      serie1rm: null,
    })
  })

  it('un ejercicio con peso hecho siempre a pelo se cuenta por repeticiones', () => {
    let e = estadoBase()
    const fondos = (hoy, series) => {
      e = aplicar(e, { tipo: 'sesion_completada', hoy, sesion: sesionCon([['fondos', series]]) }).estado
    }
    fondos('2026-07-20', [[0, 8], [0, 6]])
    expect(medidaEfectiva(e, 'fondos')).toBe('reps')
    expect(historicoEjercicio(e, 'fondos')).toMatchObject({ mejorReps: 8, mejorPesoKg: null, mejor1rmKg: null })
    expect(progresoEjercicio(e, 'fondos')[0].mejorReps).toBe(8)
    fondos('2026-07-22', [[5, 6]]) // primer lastre: pasa a contarse por peso
    expect(medidaEfectiva(e, 'fondos')).toBe('peso_reps')
    expect(historicoEjercicio(e, 'fondos')).toMatchObject({ mejorPesoKg: 5, mejorReps: null })
  })

  it('borrar un apunte equivocado no quita XP ni deja volver a cobrarlo', () => {
    let e = aplicar(estadoConHistorial(), { tipo: 'peso', fecha: '2026-07-23', kg: 800 }).estado
    const { xp } = e.progreso
    const dias = diasCamino(e)
    const antes = e.cuerpo.pesos
    e = borrarRegistro(e, 'pesos', '2026-07-23')
    expect(reponerRegistro(e, 'pesos', { fecha: '2026-07-23', kg: 800 }).cuerpo.pesos).toEqual(antes)
    expect(e.cuerpo.pesos.some((p) => p.fecha === '2026-07-23')).toBe(false)
    expect([e.progreso.xp, diasCamino(e)]).toEqual([xp, dias])
    const corregido = aplicar(e, { tipo: 'peso', fecha: '2026-07-23', kg: 80 })
    expect(corregido.resultados).toEqual([])
    expect(corregido.estado.cuerpo.pesos.at(-1)).toEqual({ fecha: '2026-07-23', kg: 80 })
  })

  it('progresoEjercicio da la serie temporal por sesión', () => {
    const e = estadoConHistorial()
    expect(progresoEjercicio(e, 'press-banca')).toEqual([
      { fecha: '2026-07-20', mejorPesoKg: 60, e1rmKg: 76 },
      { fecha: '2026-07-22', mejorPesoKg: 62.5, e1rmKg: 80 },
    ])
    expect(progresoEjercicio(e, 'flexiones')).toEqual([
      { fecha: '2026-07-20', mejorPesoKg: null, e1rmKg: null, mejorReps: 12 },
      { fecha: '2026-07-22', mejorPesoKg: null, e1rmKg: null, mejorReps: 15 },
    ])
    expect(progresoEjercicio(e, 'plancha')[1].mejorSegundos).toBe(45)
    expect(progresoEjercicio(e, 'cinta')[1].mejorMinutos).toBe(25)
  })

  it('pesosConMedia promedia por DÍAS: da igual cada cuánto te peses', () => {
    const e = estadoBase()
    e.cuerpo.pesos = [
      { fecha: '2026-08-01', kg: 100 },
      { fecha: '2026-08-08', kg: 98 },
      { fecha: '2026-08-14', kg: 96 },
      { fecha: '2026-08-15', kg: 95 },
      { fecha: '2026-09-30', kg: 90 },
    ]
    expect(pesosConMedia(e, 7).map((p) => p.media)).toEqual([null, null, 97, 95.5, null])
    expect(pesosConMedia(e, 14).map((p) => p.media)).toEqual([null, 99, 98, 96.3, null])
    expect(pesosConMedia(e, 30).map((p) => p.media)).toEqual([null, 99, 98, 97.3, null])
  })

  it('la ventana del peso son 14 días salvo que elijas otra', () => {
    const e = estadoBase()
    e.cuerpo.pesos = [{ fecha: '2026-08-01', kg: 100 }, { fecha: '2026-08-11', kg: 98 }]
    expect(pesosConMedia(e)[1].media).toBe(99)
    e.ajustes.ventanaPesoDias = 7
    expect(pesosConMedia(e)[1].media).toBeNull()
    e.ajustes.ventanaPesoDias = 'mucho'
    expect(pesosConMedia(e)[1].media).toBe(99)
  })

  it('corregirSesion arregla la historia y los récords sin tocar el XP', () => {
    let e = estadoBase()
    for (const [hoy, kg] of [['2026-07-20', 45], ['2026-07-22', 450]]) {
      e = aplicar(e, { tipo: 'sesion_completada', hoy, sesion: sesionCon([['press-banca', [[kg, 8]]]]) }).estado
    }
    const xp = e.progreso.xp
    expect(e.progreso.contadores.prsTotales).toBe(1)
    const id = e.sesiones[1].id
    const bien = corregirSesion(e, id, [{ ejercicioId: 'press-banca', series: [{ pesoKg: 45, reps: 8 }] }])
    expect(historicoEjercicio(bien, 'press-banca').mejorPesoKg).toBe(45)
    expect(bien.sesiones[1].prs).toEqual([])
    expect(bien.progreso.contadores.prsTotales).toBe(0)
    expect(bien.progreso.xp).toBe(xp)
    expect(e.sesiones[1].ejercicios[0].series[0].pesoKg).toBe(450) // el original no se toca
    // vaciarla o equivocarse de id no hace nada
    expect(corregirSesion(e, id, []).sesiones[1].ejercicios).toHaveLength(1)
    expect(corregirSesion(e, 'nada', [{ ejercicioId: 'x', series: [{ pesoKg: 1, reps: 1 }] }])).toEqual(e)
  })

  it('los reexports de la fachada funcionan', () => {
    const e = estadoBase()
    expect(nivelDesdeXp(e.progreso.xp).nivel).toBe(1)
    expect(statsActuales(e).fuerza).toBe(12)
    expect(calcularRacha(e, '2026-07-20')).toBe(0)
  })
})
