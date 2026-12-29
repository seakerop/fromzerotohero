import { describe, it, expect } from 'vitest'
import { crearEstadoInicial, aplicar, calcularRacha, semanaEnCurso } from '../../src/engine/motor.js'
import { cambiarPlan, pausaAbierta, pausar, planDeSemana, reanudar } from '../../src/engine/racha.js'
import { sumarDias } from '../../src/engine/fechas.js'

// Julio de 2026: lunes 20, miércoles 22, viernes 24, lunes 27.
// El plan por defecto es lunes, miércoles y viernes.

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

function sesionSimple() {
  return {
    rutinaId: null,
    diaId: null,
    nombreDia: 'Entreno libre',
    iniciadaEn: 1780000000000,
    duracionSeg: 1800,
    ejercicios: [
      { ejercicioId: 'press-banca', series: [{ pesoKg: 60, reps: 8, hecha: true }] },
    ],
  }
}

function entrenar(e, fechas) {
  return fechas.reduce(
    (estado, hoy) => aplicar(estado, { tipo: 'sesion_completada', hoy, sesion: sesionSimple() }).estado,
    e
  )
}

const conSesiones = (fechas, extra = {}) => entrenar(estadoBase('2026-07-20', extra), fechas)

// Semanas completas de lunes, miércoles y viernes a partir de un lunes.
function semanas(lunes, cuantas, dias = [0, 2, 4]) {
  return Array.from({ length: cuantas }, (_, i) => dias.map((d) => sumarDias(lunes, i * 7 + d))).flat()
}

describe('calcularRacha: lo básico', () => {
  it('sin sesiones es 0', () => {
    expect(calcularRacha(estadoBase(), '2026-07-20')).toBe(0)
  })

  it('sin días planificados es 0 aunque haya sesiones', () => {
    const e = conSesiones(['2026-07-20', '2026-07-22'])
    e.ajustes.diasPlanificados = []
    expect(calcularRacha(e, '2026-07-22')).toBe(0)
  })

  it('cuenta los entrenos cumplidos y cruza semanas', () => {
    const e = conSesiones(['2026-07-20', '2026-07-22', '2026-07-24', '2026-07-27'])
    expect(calcularRacha(e, '2026-07-22')).toBe(2)
    expect(calcularRacha(e, '2026-07-24')).toBe(3)
    expect(calcularRacha(e, '2026-07-26')).toBe(3) // el fin de semana es neutro
    expect(calcularRacha(e, '2026-07-27')).toBe(4)
  })

  it('el día en curso sin entrenar todavía no rompe', () => {
    const e = conSesiones(['2026-07-20', '2026-07-22'])
    expect(calcularRacha(e, '2026-07-24')).toBe(2)
  })

  it('entrenar de más no infla la racha', () => {
    const e = conSesiones(['2026-07-20', '2026-07-21', '2026-07-22', '2026-07-23', '2026-07-24', '2026-07-25'])
    expect(calcularRacha(e, '2026-07-25')).toBe(3)
  })
})

describe('mover un entreno de día', () => {
  it('dentro de la misma semana vale igual, antes o después', () => {
    // miércoles pasado al jueves; y la semana siguiente todo cambiado
    const e = conSesiones(['2026-07-20', '2026-07-23', '2026-07-24', '2026-07-28', '2026-07-30', '2026-08-01'])
    expect(calcularRacha(e, '2026-07-27')).toBe(3)
    expect(calcularRacha(e, '2026-08-03')).toBe(6)
  })

  it('un hueco de esta semana aún se puede recuperar: no rompe hasta que acaba', () => {
    const e = conSesiones([...semanas('2026-07-20', 1), '2026-07-29']) // lunes 27 sin entrenar
    expect(calcularRacha(e, '2026-07-31')).toBe(4)
    expect(calcularRacha(e, '2026-08-02')).toBe(4)
  })
})

describe('perdón: un entreno perdido cada cuatro semanas', () => {
  it('un único hueco ni suma ni rompe', () => {
    const fechas = semanas('2026-07-20', 3).filter((f) => f !== '2026-07-29')
    const e = conSesiones(fechas)
    expect(calcularRacha(e, '2026-08-10')).toBe(8)
  })

  it('dos huecos en la misma semana la cortan: queda lo de después del último', () => {
    const e = conSesiones([...semanas('2026-07-20', 1), '2026-07-31', ...semanas('2026-08-03', 1)])
    expect(calcularRacha(e, '2026-08-09')).toBe(4) // viernes 31 + los tres de agosto
  })

  it('no perdona dos veces en menos de cuatro semanas', () => {
    // faltan el viernes 24 de julio y el viernes 7 de agosto
    const fechas = semanas('2026-07-20', 4).filter((f) => f !== '2026-07-24' && f !== '2026-08-07')
    const e = conSesiones(fechas)
    // semana del 17 en curso: 0; del 10: 3; del 3: perdonada (2); del 27: 3; la
    // del 20 ya no se perdona y tras su hueco del viernes no queda nada.
    expect(calcularRacha(e, '2026-08-17')).toBe(3 + 2 + 3)
  })

  it('pasadas cuatro semanas vuelve a perdonar', () => {
    const fechas = semanas('2026-07-20', 6).filter((f) => f !== '2026-07-24' && f !== '2026-08-21')
    const e = conSesiones(fechas)
    expect(calcularRacha(e, '2026-08-31')).toBe(18 - 2)
  })

  it('una semana entera en blanco (con 3 planificados) sí la corta', () => {
    const e = conSesiones(semanas('2026-07-20', 2))
    expect(calcularRacha(e, '2026-08-09')).toBe(6)
    expect(calcularRacha(e, '2026-08-10')).toBe(0)
  })
})

describe('la semana de estreno', () => {
  it('no cuenta como perdidos los días anteriores a crear el personaje', () => {
    const e = entrenar(estadoBase('2026-07-23'), ['2026-07-24', ...semanas('2026-07-27', 1)])
    expect(planDeSemana(e, '2026-07-20')).toEqual(['2026-07-24'])
    expect(calcularRacha(e, '2026-08-02')).toBe(4)
  })
})

describe('cambiar los días planificados', () => {
  it('no reescribe las semanas ya vividas', () => {
    let e = conSesiones(semanas('2026-07-20', 2)) // seis entrenos cumplidos
    e = cambiarPlan(e, [2, 4], '2026-08-04')
    expect(e.ajustes.diasPlanificados).toEqual([2, 4])
    expect(e.ajustes.planesPasados).toEqual([{ hasta: '2026-08-03', dias: [1, 3, 5] }])
    expect(calcularRacha(e, '2026-08-04')).toBe(6)
    e = entrenar(e, ['2026-08-04', '2026-08-06'])
    expect(calcularRacha(e, '2026-08-10')).toBe(8)
  })

  it('probar varios planes la misma semana guarda el antiguo una sola vez', () => {
    let e = conSesiones(semanas('2026-07-20', 2))
    for (const plan of [[1, 3], [1], [], [2], [2, 4], [2, 4, 6]]) e = cambiarPlan(e, plan, '2026-08-04')
    expect(e.ajustes.planesPasados).toEqual([{ hasta: '2026-08-03', dias: [1, 3, 5] }])
    expect(calcularRacha(e, '2026-08-04')).toBe(6)
  })

  it('un cambio hecho con el reloj adelantado no deja el plan viejo mandando', () => {
    let e = cambiarPlan(conSesiones(semanas('2026-07-20', 1)), [2, 4], '2027-06-01')
    e = cambiarPlan(e, [2, 4, 6], '2026-07-28')
    expect(planDeSemana(e, '2026-08-03')).toEqual(['2026-08-04', '2026-08-06', '2026-08-08'])
  })

  it('en la semana de estreno no hay pasado que guardar', () => {
    const e = cambiarPlan(estadoBase('2026-07-22'), [2, 4, 9, 4], '2026-07-23')
    expect(e.ajustes.diasPlanificados).toEqual([2, 4])
    expect(e.ajustes.planesPasados).toBeUndefined()
  })
})

describe('pausa (vacaciones, lesión)', () => {
  it('ni suma ni rompe, y al volver la racha sigue donde estaba', () => {
    let e = conSesiones(semanas('2026-07-20', 2)) // 6
    e = pausar(e, '2026-08-03')
    expect(pausaAbierta(e)).toEqual({ desde: '2026-08-03', hasta: null })
    expect(calcularRacha(e, '2026-08-20')).toBe(6)
    e = reanudar(e, '2026-08-24')
    expect(pausaAbierta(e)).toBeNull()
    expect(e.ajustes.pausas).toEqual([{ desde: '2026-08-03', hasta: '2026-08-23' }])
    e = entrenar(e, ['2026-08-24'])
    expect(calcularRacha(e, '2026-08-24')).toBe(7)
  })

  it('a mitad de semana respeta lo ya entrenado', () => {
    let e = conSesiones([...semanas('2026-07-20', 1), '2026-07-27'])
    e = pausar(e, '2026-07-28')
    expect(calcularRacha(e, '2026-08-05')).toBe(4)
  })

  it('pausar el mismo día en que has entrenado no te quita ese entreno', () => {
    for (const dia of ['2026-07-28', '2026-07-29']) { // no planificado y planificado
      const e = conSesiones([...semanas('2026-07-20', 1), dia])
      expect(calcularRacha(pausar(e, dia), dia)).toBe(calcularRacha(e, dia))
    }
  })

  it('lo que entrenes en pausa suma, sin pasar de lo planificado', () => {
    const e = pausar(conSesiones(semanas('2026-07-20', 1)), '2026-07-27')
    expect(calcularRacha(entrenar(e, ['2026-07-29']), '2026-08-10')).toBe(4)
    expect(calcularRacha(entrenar(e, semanas('2026-07-27', 1, [0, 1, 2, 3, 4])), '2026-08-10')).toBe(6)
  })

  it('pausar dos veces no duplica y cerrarla el mismo día no deja rastro', () => {
    let e = pausar(pausar(estadoBase(), '2026-07-21'), '2026-07-22')
    expect(e.ajustes.pausas).toHaveLength(1)
    e = reanudar(pausar(estadoBase(), '2026-07-21'), '2026-07-21')
    expect(e.ajustes.pausas).toEqual([])
  })
})

describe('semanaEnCurso', () => {
  it('da los siete días con lo que pasó en cada uno', () => {
    const e = conSesiones(['2026-07-20', '2026-07-23'])
    const s = semanaEnCurso(e, '2026-07-23')
    expect(s.dias).toHaveLength(7)
    expect(s.planificados).toBe(3)
    expect(s.hechos).toBe(2)
    expect(s.cumplida).toBe(false)
    expect(s.dias[0]).toMatchObject({ fecha: '2026-07-20', hecho: true, planificado: true, futuro: false })
    expect(s.dias[3]).toMatchObject({ fecha: '2026-07-23', hecho: true, planificado: false, esHoy: true })
    expect(s.dias[4]).toMatchObject({ hecho: false, planificado: true, futuro: true })
  })

  it('se cumple con tantos entrenos como planificados, sean los días que sean', () => {
    const e = conSesiones(['2026-07-21', '2026-07-23', '2026-07-25'])
    expect(semanaEnCurso(e, '2026-07-25').cumplida).toBe(true)
  })
})

describe('racha al completar sesión (vía aplicar)', () => {
  it('emite resultado racha solo si creció, y va el último', () => {
    const r = aplicar(estadoBase(), { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionSimple() })
    expect(r.resultados.find((x) => x.tipo === 'racha')).toEqual({ tipo: 'racha', dias: 1 })
    expect(r.resultados[r.resultados.length - 1].tipo).toBe('racha')
  })

  it('la segunda sesión del mismo día no la mueve', () => {
    const e = conSesiones(['2026-07-20'])
    const r = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionSimple() })
    expect(r.resultados.some((x) => x.tipo === 'racha')).toBe(false)
  })

  it('un entreno en día no planificado cuenta mientras falten por cumplir', () => {
    const r = aplicar(estadoBase(), { tipo: 'sesion_completada', hoy: '2026-07-21', sesion: sesionSimple() })
    expect(r.resultados.find((x) => x.tipo === 'racha')).toEqual({ tipo: 'racha', dias: 1 })
  })

  it('rachaMejor guarda el máximo y no baja al romperse', () => {
    let e = conSesiones(semanas('2026-07-20', 2))
    expect(e.progreso.rachaMejor).toBe(6)
    e = entrenar(e, ['2026-08-24']) // tres semanas después
    expect(calcularRacha(e, '2026-08-24')).toBe(1)
    expect(e.progreso.rachaMejor).toBe(6)
  })
})

describe('semana perfecta', () => {
  const premios = (r) => r.resultados.filter((x) => x.motivo === 'Semana perfecta').length

  it('cae con el último entreno que faltaba, aunque se haya movido', () => {
    const e = conSesiones(['2026-07-20', '2026-07-23'])
    const r = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-25', sesion: sesionSimple() })
    expect(premios(r)).toBe(1)
    expect(r.estado.progreso.contadores.semanasPerfectasClaves).toEqual(['2026-W30'])
    const otra = aplicar(r.estado, { tipo: 'sesion_completada', hoy: '2026-07-26', sesion: sesionSimple() })
    expect(premios(otra)).toBe(0)
  })

  it('no se regala con menos de dos planificados', () => {
    const e = estadoBase('2026-07-20', { diasPlanificados: [1] })
    const r = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionSimple() })
    expect(premios(r)).toBe(0)
  })
})
