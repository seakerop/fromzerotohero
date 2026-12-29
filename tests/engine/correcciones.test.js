import { describe, expect, it } from 'vitest'
import { estadoDeMeta, metasRecienCumplidas } from '../../src/engine/metas.js'
import { aplicar, borrarRegistro, borrarSesion, corregirSesion, crearEstadoInicial } from '../../src/engine/motor.js'
import { MOTIVOS, XP_TABLA, xpSesion } from '../../src/engine/xp.js'

// Corregir o quitar un apunte equivocado tiene que dejar las cosas como si no
// hubiera existido, sin castigar a nadie. Lunes: 6, 13 y 20 de julio de 2026.

function nuevo(hoy = '2026-07-06') {
  const inicial = crearEstadoInicial({
    apodo: 'Test', pesoKg: 80, experiencia: 'algo', pasosDia: 4500,
    diasEjercicioSemana: 2, diasPlanificados: [1, 3, 5], hoy,
  })
  return aplicar(inicial, { tipo: 'perfil_creado', hoy }).estado
}

const press = (pesoKg, reps = 8) => [{ ejercicioId: 'press-banca', series: [{ pesoKg, reps, hecha: true }] }]

function entrenar(e, hoy, ejercicios = press(40)) {
  const sesion = { rutinaId: null, diaId: null, nombreDia: 'Libre', iniciadaEn: Date.parse(`${hoy}T18:00:00Z`), duracionSeg: 1800, ejercicios }
  return aplicar(e, { tipo: 'sesion_completada', hoy, sesion }).estado
}

const prsDe = (e) => e.sesiones.map((s) => s.prs.length)
const sumaDelRegistro = (e) => e.progreso.xpLog.reduce((n, x) => n + x.cantidad, 0)
const sellar = (e, hoy) => ({
  ...e,
  metas: e.metas.map((m) => (metasRecienCumplidas(e).includes(m.id) ? { ...m, cumplidaEl: hoy } : m)),
})

describe('los récords que vinieron después', () => {
  // 40, 450 (era un 45), 50 y 52,5: el 450 les quitó el récord a los otros dos.
  const conError = [[40, '2026-07-06'], [450, '2026-07-08'], [50, '2026-07-10'], [52.5, '2026-07-13']]
    .reduce((e, [kg, dia]) => entrenar(e, dia, press(kg)), nuevo())

  it('aparecen al corregir el peso que los tapaba', () => {
    expect(prsDe(conError)).toEqual([0, 1, 0, 0])
    const bien = corregirSesion(conError, conError.sesiones[1].id, press(45))
    expect(prsDe(bien)).toEqual([0, 1, 1, 1])
    expect(bien.progreso.contadores.prsTotales).toBe(3)
    expect(bien.progreso.xp).toBe(conError.progreso.xp) // ni da ni quita XP
  })

  it('y también al borrar ese entreno', () => {
    const bien = borrarSesion(conError, conError.sesiones[1].id)
    expect(prsDe(bien)).toEqual([0, 1, 1])
    expect(bien.progreso.contadores.prsTotales).toBe(2)
  })

  it('los de otros ejercicios no se tocan', () => {
    let e = entrenar(nuevo(), '2026-07-06', [...press(40), { ejercicioId: 'sentadilla', series: [{ pesoKg: 60, reps: 8, hecha: true }] }])
    e = entrenar(e, '2026-07-08', [{ ejercicioId: 'sentadilla', series: [{ pesoKg: 70, reps: 8, hecha: true }] }])
    const bien = corregirSesion(e, e.sesiones[0].id, [...press(42.5), e.sesiones[0].ejercicios[1]])
    expect(bien.sesiones[1]).toEqual(e.sesiones[1])
  })

  it('guardar sin haber cambiado nada no cambia nada, ni un récord de otra época', () => {
    const e = structuredClone(conError)
    e.sesiones[2].prs = ['press-banca'] // lo dio una versión con otras reglas
    expect(corregirSesion(e, e.sesiones[2].id, structuredClone(e.sesiones[2].ejercicios))).toEqual(e)
  })
})

describe('el premio de la semana perfecta', () => {
  const semana = ['2026-07-06', '2026-07-08', '2026-07-10'].reduce((e, dia) => entrenar(e, dia), nuevo())
  const premios = (e) => e.progreso.contadores.semanasPerfectasClaves

  it('se va con el entreno que la completaba, y vuelve si se repite', () => {
    expect(premios(semana)).toEqual(['2026-W28'])
    const sin = borrarSesion(semana, semana.sesiones[2].id)
    expect(premios(sin)).toEqual([])
    expect(semana.progreso.xp - sin.progreso.xp).toBe(xpSesion(1) + XP_TABLA.semanaPerfecta)
    const otra = entrenar(sin, '2026-07-10')
    expect(premios(otra)).toEqual(['2026-W28'])
    expect(otra.progreso.xp).toBe(semana.progreso.xp)
  })

  it('se queda si la semana sigue completa sin ese entreno', () => {
    const conDeMas = entrenar(semana, '2026-07-11')
    const sin = borrarSesion(conDeMas, conDeMas.sesiones[3].id)
    expect(premios(sin)).toEqual(['2026-W28'])
    expect(sin.progreso.xp).toBe(semana.progreso.xp)
  })

  it('no se lo lleva un cambio de plan posterior', () => {
    const e = { ...semana, ajustes: { ...semana.ajustes, planesPasados: [{ hasta: '2026-07-13', dias: [1, 2, 3, 4, 5] }] } }
    expect(premios(borrarSesion(e, e.sesiones[2].id))).toEqual(['2026-W28'])
  })
})

describe('el registro de XP', () => {
  it('cuadra con el total también después de borrar', () => {
    const e = ['2026-07-06', '2026-07-08', '2026-07-10'].reduce((x, dia) => entrenar(x, dia), nuevo())
    expect(sumaDelRegistro(e)).toBe(e.progreso.xp)
    const sin = borrarSesion(e, e.sesiones[2].id)
    expect(sumaDelRegistro(sin)).toBe(sin.progreso.xp)
    expect(sin.progreso.xpLog.at(-1)).toEqual({ fecha: '2026-07-10', cantidad: sin.progreso.xp - e.progreso.xp, motivo: MOTIVOS.BORRADO })
  })

  it('un tercer entreno del día, que no da XP, no ocupa el sitio de otro', () => {
    let e = ['2026-07-06', '2026-07-06', '2026-07-06'].reduce((x, dia) => entrenar(x, dia), nuevo())
    expect(e.sesiones.map((s) => s.xpGanado > 0)).toEqual([true, true, false])
    e = entrenar(borrarSesion(e, e.sesiones[0].id), '2026-07-06')
    expect(e.sesiones.map((s) => s.xpGanado > 0)).toEqual([true, false, true])
  })
})

describe('la mejor racha', () => {
  it('se apunta también al abrir, aunque hoy no se entrene', () => {
    // Un personaje de una versión anterior, donde mover un entreno la cortaba.
    const e = ['2026-07-06', '2026-07-09', '2026-07-10'].reduce((x, dia) => entrenar(x, dia), nuevo())
    e.progreso.rachaMejor = 1
    expect(aplicar(e, { tipo: 'tick_diario', hoy: '2026-07-12' }).estado.progreso.rachaMejor).toBe(3)
  })
})

describe('las metas selladas por un apunte equivocado', () => {
  const conMeta = (e, meta) => ({ ...e, metas: [{ id: 'm', inicial: 40, horizonte: 'medio', creadaEl: '2026-07-06', cumplidaEl: null, ...meta }] })
  const marca = { tipo: 'marca', ejercicioId: 'press-banca', objetivo: 100 }

  it('vuelven a estar en marcha al corregirlo o borrarlo', () => {
    let e = entrenar(conMeta(entrenar(nuevo(), '2026-07-06'), marca), '2026-07-08', press(450))
    e = sellar(e, '2026-07-08')
    expect(e.metas[0].cumplidaEl).toBe('2026-07-08')
    const id = e.sesiones[1].id
    expect(corregirSesion(e, id, press(45)).metas[0].cumplidaEl).toBeNull()
    expect(borrarSesion(e, id).metas[0].cumplidaEl).toBeNull()
    expect(corregirSesion(e, id, press(105)).metas[0].cumplidaEl).toBe('2026-07-08') // sigue cumplida
  })

  it('lo mismo con el peso, se corrija encima o se quite', () => {
    let e = conMeta(nuevo(), { tipo: 'peso', objetivo: 75, inicial: 80 })
    e = sellar(aplicar(e, { tipo: 'peso', fecha: '2026-07-08', kg: 60 }).estado, '2026-07-08')
    expect(e.metas[0].cumplidaEl).toBe('2026-07-08')
    expect(aplicar(e, { tipo: 'peso', fecha: '2026-07-08', kg: 80 }).estado.metas[0].cumplidaEl).toBeNull()
    expect(borrarRegistro(e, 'pesos', '2026-07-08').metas[0].cumplidaEl).toBeNull()
  })

  describe('alejarse después de cumplir la de peso no la reabre', () => {
    // Cumplida el día 8 con 74 kg; a finales de mes la media vuelve a 79.
    let e = conMeta(nuevo(), { tipo: 'peso', objetivo: 75, inicial: 80 })
    e = sellar({ ...e, cuerpo: { ...e.cuerpo, pesos: [{ fecha: '2026-07-06', kg: 74 }, { fecha: '2026-07-08', kg: 74 }] } }, '2026-07-08')
    for (const fecha of ['2026-07-24', '2026-07-25']) e = aplicar(e, { tipo: 'peso', fecha, kg: 79 }).estado

    it('ni al quitar un apunte de entonces', () => {
      expect(estadoDeMeta(e, e.metas[0]).cumplida).toBe(false)
      expect(borrarRegistro(e, 'pesos', '2026-07-06').metas[0].cumplidaEl).toBe('2026-07-08')
    })

    it('ni al corregir uno equivocado de ahora', () => {
      const conError = aplicar(e, { tipo: 'peso', fecha: '2026-07-26', kg: 40 }).estado
      expect(estadoDeMeta(conError, e.metas[0]).cumplida).toBe(true)
      expect(aplicar(conError, { tipo: 'peso', fecha: '2026-07-26', kg: 79 }).estado.metas[0].cumplidaEl).toBe('2026-07-08')
    })
  })
})
