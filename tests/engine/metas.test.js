import { describe, expect, it } from 'vitest'
import { aplicar, crearEstadoInicial } from '../../src/engine/motor.js'
import {
  estadoDeMeta,
  fmtDeMeta,
  metaMasCercana,
  metasRecienCumplidas,
  nombreDeMeta,
  objetivoSugerido,
  pesoReferencia,
} from '../../src/engine/metas.js'
import {
  cuentaDeLogro,
  ejerciciosDistintos,
  evaluarLogros,
  repeticionesSinPeso,
  volumenTotal,
} from '../../src/engine/logros.js'

const plano = (x) => x.replaceAll('\u00a0', ' ')

function estadoBase(hoy = '2026-07-20') {
  const inicial = crearEstadoInicial({
    apodo: 'Noa', pesoKg: 96.5,
    experiencia: 'algo', pasosDia: 4000, diasEjercicioSemana: 2,
    diasPlanificados: [1, 3, 5], hoy,
  })
  return aplicar(inicial, { tipo: 'perfil_creado', hoy }).estado
}

function sesionCon(pesoKg, reps = 8, ejercicioId = 'press-banca') {
  return {
    rutinaId: null, diaId: null, nombreDia: 'Libre', iniciadaEn: 1780000000000,
    duracionSeg: 1800,
    ejercicios: [{ ejercicioId, series: [{ pesoKg, reps, hecha: true }] }],
  }
}

const metaMarca = (objetivo, inicial = 0) => ({
  id: 'm1', tipo: 'marca', ejercicioId: 'press-banca', objetivo, inicial,
  horizonte: 'medio', creadaEl: '2026-07-20', cumplidaEl: null,
})

describe('metas de marca en ejercicio', () => {
  it('mide contra el mejor peso levantado y calcula el porcentaje', () => {
    let e = estadoBase()
    e = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionCon(60) }).estado
    const st = estadoDeMeta(e, metaMarca(100))
    expect(st.actual).toBe(60)
    expect(st.pct).toBe(60)
    expect(st.cumplida).toBe(false)
  })

  it('se cumple al alcanzar el objetivo y clava el 100%', () => {
    let e = estadoBase()
    e = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionCon(100) }).estado
    const st = estadoDeMeta(e, metaMarca(100))
    expect(st.cumplida).toBe(true)
    expect(st.pct).toBe(100)
    expect(metasRecienCumplidas({ ...e, metas: [metaMarca(100)] })).toEqual(['m1'])
    expect(metasRecienCumplidas({ ...e, metas: [{ ...metaMarca(100), cumplidaEl: '2026-07-20' }] })).toEqual([])
  })

  it('sin historial no hay datos y el porcentaje respeta el punto de partida', () => {
    const e = estadoBase()
    expect(estadoDeMeta(e, metaMarca(100)).actual).toBe(null)
    let e2 = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionCon(70) }).estado
    // meta creada cuando ya levantaba 60: de 60 a 100, ir por 70 es el 25 %
    expect(estadoDeMeta(e2, metaMarca(100, 60)).pct).toBe(25)
  })
})

describe('meta de peso corporal (informativa, sobre la media)', () => {
  it('funciona hacia abajo y hacia arriba sin juicio', () => {
    const e = estadoBase()
    e.cuerpo.pesos = [{ fecha: '2026-07-20', kg: 96 }]
    expect(pesoReferencia(e)).toBe(96)
    const bajar = { id: 'p1', tipo: 'peso', objetivo: 90, inicial: 96, horizonte: 'largo', creadaEl: '2026-07-20', cumplidaEl: null }
    expect(estadoDeMeta(e, bajar).pct).toBe(0)
    e.cuerpo.pesos = [{ fecha: '2026-07-20', kg: 93 }]
    expect(estadoDeMeta(e, bajar).pct).toBe(50)
    e.cuerpo.pesos = [{ fecha: '2026-07-20', kg: 89.5 }]
    expect(estadoDeMeta(e, bajar).cumplida).toBe(true)

    const subir = { ...bajar, id: 'p2', objetivo: 75, inicial: 70 }
    e.cuerpo.pesos = [{ fecha: '2026-07-20', kg: 72 }]
    expect(estadoDeMeta(e, subir).pct).toBe(40)
    expect(estadoDeMeta(e, subir).cumplida).toBe(false)
  })

  it('se mide sobre la media de la ventana elegida', () => {
    const e = estadoBase()
    e.cuerpo.pesos = Array.from({ length: 20 }, (_, i) => ({ fecha: `2026-07-${10 + i}`, kg: i < 10 ? 100 : 90 }))
    expect(pesoReferencia(e)).toBe(92.9) // 14 días: 4 de 100 y 10 de 90
    e.ajustes.ventanaPesoDias = 7
    expect(pesoReferencia(e)).toBe(90)
    e.cuerpo.pesos = []
    expect(pesoReferencia(e)).toBeNull()
  })
})

describe('meta de sesiones y la más cercana', () => {
  it('cuenta sesiones totales desde el punto de partida', () => {
    let e = estadoBase()
    for (const dia of ['2026-07-20', '2026-07-22', '2026-07-24', '2026-07-27']) {
      e = aplicar(e, { tipo: 'sesion_completada', hoy: dia, sesion: sesionCon(40) }).estado
    }
    const meta = { id: 's1', tipo: 'sesiones', objetivo: 10, inicial: 0, horizonte: 'corto', creadaEl: '2026-07-20', cumplidaEl: null }
    expect(estadoDeMeta(e, meta)).toMatchObject({ actual: 4, pct: 40, cumplida: false })

    e.metas = [meta, metaMarca(41, 0)]
    expect(metaMasCercana(e).meta.id).toBe('m1') // 40/41 ≈ 97 % gana a 40 %
    expect(plano(nombreDeMeta(e, meta))).toBe('10 entrenos en total')
    expect(plano(nombreDeMeta(e, metaMarca(100)))).toBe('Press banca: 100 kg')
  })
})

describe('crear una meta', () => {
  const plancha = { tipo: 'marca', ejercicioId: 'plancha' }

  it('en dominadas o fondos se puede contar por repeticiones aunque luego haya lastre', () => {
    let e = estadoBase()
    const fondos = { ...metaMarca(15), ejercicioId: 'fondos', medida: 'reps' }
    e = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionCon(0, 9, 'fondos') }).estado
    e = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-22', sesion: sesionCon(5, 6, 'fondos') }).estado
    expect(estadoDeMeta(e, fondos)).toMatchObject({ actual: 9, pct: 60 })
    expect(plano(nombreDeMeta(e, fondos))).toBe('Fondos: 15 reps')
  })

  it('cada medida se escribe con su unidad', () => {
    const e = estadoBase()
    expect(plano(fmtDeMeta(e, plancha, 90))).toBe('1:30')
    expect(plano(fmtDeMeta(e, { tipo: 'peso' }, 80.5))).toBe('80,5 kg')
    expect(fmtDeMeta(e, { tipo: 'sesiones' }, 1)).toBe('1 entreno')
  })

  it('sugiere un poco más de lo que ya haces, y para el peso no opina', () => {
    let e = estadoBase()
    expect(objetivoSugerido(e, metaMarca())).toBe(20) // sin historia
    e = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: sesionCon(47.5) }).estado
    expect(objetivoSugerido(e, metaMarca())).toBe(52.5)
    expect(objetivoSugerido(e, plancha)).toBe(15)
    expect(objetivoSugerido(e, { tipo: 'sesiones' })).toBe(10)
    expect(objetivoSugerido(e, { tipo: 'peso' })).toBe(96.5)
  })
})

describe('logros nuevos (tanda 2)', () => {
  // El fallo de septiembre: estas cuentas pedían `hecha`, un campo que el
  // motor NO guarda, y daban siempre cero. La prueba de entonces escribía las
  // sesiones a mano con ese campo puesto y por eso pasaba.
  it('cuentan lo que el motor guarda de verdad', () => {
    let e = estadoBase()
    e = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-20', sesion: {
      ...sesionCon(100, 10),
      ejercicios: [
        { ejercicioId: 'press-banca', series: [{ pesoKg: 100, reps: 10, hecha: true }, { pesoKg: 100, reps: 10, hecha: false }] },
        { ejercicioId: 'flexiones', series: [{ pesoKg: 0, reps: 15, hecha: true }] },
        { ejercicioId: 'fondos', series: [{ pesoKg: 0, reps: 5, hecha: true }] },
        { ejercicioId: 'plancha', series: [{ pesoKg: 0, reps: 45, hecha: true }] },
      ],
    } }).estado
    expect(e.sesiones[0].ejercicios[0].series).toEqual([{ pesoKg: 100, reps: 10 }])
    expect(volumenTotal(e)).toBe(1000)
    expect(ejerciciosDistintos(e)).toBe(4)
    expect(repeticionesSinPeso(e)).toBe(20) // ni los kilos ni los segundos son repeticiones
  })

  it('diez_toneladas, forjador, pacto_sellado y primera_meta se evalúan', () => {
    const e = estadoBase()
    e.sesiones = [{ fecha: '2026-07-20', ejercicios: [{ ejercicioId: 'peso-muerto', series: [{ pesoKg: 400, reps: 25 }] }] }]
    expect(evaluarLogros(e)).toContain('diez_toneladas')
    expect(evaluarLogros(e)).not.toContain('cien_toneladas')
    expect(cuentaDeLogro(e, 'cien_toneladas')).toEqual({ llevas: 10000, meta: 100000 })
    expect(cuentaDeLogro(e, 'diez_toneladas')).toEqual({ llevas: 10000, meta: 10000 })
    expect(cuentaDeLogro(e, 'el_retorno')).toBeNull()

    e.ejercicios = [...e.ejercicios, { id: 'mi-ej', nombre: 'Mi ejercicio', grupo: 'core', medida: 'reps', personalizado: true }]
    e.pacto = { nombre: 'Javi', selladoEl: '2026-07-20' }
    e.metas = [{ ...metaMarca(50), cumplidaEl: '2026-07-21' }]
    const ids = evaluarLogros(e)
    expect(ids).toContain('forjador')
    expect(ids).toContain('pacto_sellado')
    expect(ids).toContain('primera_meta')
    expect(ids).not.toContain('cinco_metas')
  })

  it('las metas de peso no dan logros: la báscula no da XP por ninguna puerta', () => {
    const e = estadoBase()
    const peso = (id) => ({ id, tipo: 'peso', objetivo: 90, inicial: 96, horizonte: 'largo', creadaEl: '2026-07-20', cumplidaEl: '2026-07-25' })
    e.metas = ['a', 'b', 'c', 'd', 'e'].map(peso)
    expect(evaluarLogros(e)).not.toContain('primera_meta')
    expect(cuentaDeLogro(e, 'cinco_metas')).toEqual({ llevas: 0, meta: 5 })
    e.metas.push({ ...metaMarca(50), cumplidaEl: '2026-07-25' })
    expect(evaluarLogros(e)).toContain('primera_meta')
    expect(evaluarLogros(e)).not.toContain('cinco_metas')
  })

  it('el motor cobra primera_meta con el siguiente evento tras sellar la meta', () => {
    let e = estadoBase()
    e.metas = [{ ...metaMarca(50), cumplidaEl: '2026-07-21' }]
    const { estado, resultados } = aplicar(e, { tipo: 'sesion_completada', hoy: '2026-07-21', sesion: sesionCon(50) })
    const logros = resultados.filter((r) => r.tipo === 'logro').map((r) => r.logro.id)
    expect(logros).toContain('primera_meta')
    expect(estado.progreso.logros.primera_meta).toBe('2026-07-21')
  })
})
