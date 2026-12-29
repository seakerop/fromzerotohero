// Vida simulada: meses de uso generados pasando SIEMPRE por el motor real,
// nunca escribiendo el estado a mano. Los datos de prueba hechos a mano
// tapaban fallos (llevaban campos que el motor no guarda), así que las
// pruebas de conjunto y las capturas de pantalla salen de aquí.
//
// En el navegador, con `npm run dev`:
//   const m = await import('/tests/simulacion.js')
//   const estado = m.simularVida({ hasta: '2026-12-29' })

import { aplicar, crearEstadoInicial } from '../src/engine/motor.js'
import { claveDia, diaISO, sumarDias } from '../src/engine/fechas.js'
import { sesionDeDia } from '../src/engine/sesion.js'
import { PLANTILLAS } from '../src/data/plantillas-rutinas.js'

// Azar con semilla: misma entrada, misma vida.
function azar(semilla) {
  let s = semilla >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const PESO_INICIAL = {
  'sentadilla': 50, 'sentadilla-goblet': 14, 'press-banca': 40, 'peso-muerto-rumano': 40,
  'prensa': 80, 'remo-polea-baja': 35, 'jalon-al-pecho': 40, 'press-hombro-mancuernas': 12.5,
  'curl-femoral': 25, 'curl-barra': 17.5, 'press-pecho-maquina': 35, 'elevaciones-laterales': 6,
}

export function rutinaDesdePlantilla(id) {
  const p = PLANTILLAS.find((x) => x.id === id)
  return {
    id: `rut-${id}`,
    nombre: p.nombre,
    dias: p.dias.map((d, i) => ({
      id: `dia-${id}-${i}`,
      nombre: d.nombre,
      ejercicios: d.ejercicios.map((e) => ({ ...e, pesoObjetivoKg: null })),
    })),
  }
}

// Alguien que usa todo lo que guarda la app, con un entreno a medias.
export function vidaCompleta({ hasta, dias }) {
  const e = simularVida({ hasta, dias })
  const [rutina] = e.rutinas
  const inicio = sumarDias(hasta, -dias)
  const meta = (id, resto) => ({ id, inicial: 0, horizonte: 'medio', creadaEl: inicio, cumplidaEl: null, ...resto })
  return {
    ...e,
    ajustes: {
      ...e.ajustes,
      planesPasados: [{ hasta: sumarDias(hasta, 1 - diaISO(hasta)), dias: [1, 3] }],
      pausas: [{ desde: inicio, hasta: sumarDias(inicio, 1) }],
    },
    sesionActiva: sesionDeDia(e, rutina, rutina.dias[0], { ahora: Date.parse(`${hasta}T18:00:00`) }),
    cuerpo: {
      ...e.cuerpo,
      medidas: [{ fecha: inicio, cinturaCm: 90 }, { fecha: hasta, cinturaCm: 89 }],
      fotos: [{ id: 'f1', fecha: inicio, tipo: 'frente' }],
    },
    metas: [
      meta('m1', { tipo: 'peso', objetivo: 80, inicial: 84 }),
      meta('m2', { tipo: 'sesiones', objetivo: 1, cumplidaEl: hasta }),
      meta('m3', { tipo: 'marca', ejercicioId: 'press-banca', objetivo: 60 }),
    ],
    suplementos: { pauta: ['creatina'], tomas: { [hasta]: ['creatina'] } },
    pacto: { nombre: 'Marta', selladoEl: inicio, ultimoAvisoSemana: null },
    arbolVisto: { dia: 5, estacion: 'invierno', fecha: hasta },
    notas: { 'press-banca': 'Banco en el 4' },
  }
}

export function simularVida({
  hasta = claveDia(),
  dias = 150,
  plantilla = 'fb-abc',
  plan = [1, 3, 5],
  apodo = 'Noa',
  semilla = 7,
  asistencia = 0.93,
  parcheInicial = null,
} = {}) {
  const r = azar(semilla)
  const inicio = sumarDias(hasta, -dias)
  let e = aplicar(
    crearEstadoInicial({
      apodo, pesoKg: 84, experiencia: 'algo',
      pasosDia: 5000, diasEjercicioSemana: 1, diasPlanificados: plan, hoy: inicio,
    }),
    { tipo: 'perfil_creado', hoy: inicio },
  ).estado
  if (parcheInicial) e = parcheInicial(e)

  const rutina = rutinaDesdePlantilla(plantilla)
  e = { ...e, rutinas: [rutina] }
  const medidaDe = new Map(e.ejercicios.map((x) => [x.id, x.medida]))
  const nivel = new Map() // ejercicioId -> { peso, reps }
  let turno = 0
  let kg = 84

  for (let i = 0; i <= dias; i++) {
    const hoy = sumarDias(inicio, i)
    const esHoyReal = i === dias
    e = aplicar(e, { tipo: 'tick_diario', hoy }).estado

    // Pasos: dos de cada tres días, subiendo despacio con los meses.
    if (r() < 0.66 && !esHoyReal) {
      const pasos = Math.round(4200 + i * 14 + r() * 4200)
      e = aplicar(e, { tipo: 'pasos', fecha: hoy, pasos, fuente: 'manual' }).estado
    }
    // Báscula: dos o tres veces por semana, con el ruido real de un cuerpo.
    if (i > 0 && r() < 0.34) {
      kg = 84 - i * 0.028 + (r() - 0.5) * 1.6
      e = aplicar(e, { tipo: 'peso', fecha: hoy, kg: Math.round(kg * 10) / 10 }).estado
    }
    if (i > 0 && i % 35 === 0) {
      e = aplicar(e, {
        tipo: 'medidas', fecha: hoy,
        medidas: { cinturaCm: 92 - i / 35, pechoCm: 101 + i / 70, brazoCm: 34 + i / 90, musloCm: null, caderaCm: null },
      }).estado
    }

    const toca = plan.includes(diaISO(hoy)) && !esHoyReal
    const fueraUnaSemana = i >= 60 && i < 69 // un parón real: vacaciones
    if (toca && !fueraUnaSemana && r() < asistencia) {
      const dia = rutina.dias[turno % rutina.dias.length]
      turno += 1
      const ejercicios = dia.ejercicios.map((obj) => {
        const medida = medidaDe.get(obj.ejercicioId)
        const n = nivel.get(obj.ejercicioId) || {
          peso: medida === 'peso_reps' ? PESO_INICIAL[obj.ejercicioId] ?? 20 : 0,
          reps: Math.max(1, obj.repsObjetivo - 2),
        }
        const series = Array.from({ length: obj.seriesObjetivo }, (_, j) => ({
          pesoKg: n.peso,
          reps: Math.max(1, n.reps - (j > 1 && r() < 0.4 ? 1 : 0)),
          hecha: true,
        }))
        // Progresión doble, a su ritmo: reps hasta el objetivo + 2 y entonces peso.
        if (r() < 0.62) {
          if (n.reps < obj.repsObjetivo + 2) n.reps += 1
          else if (medida === 'peso_reps') { n.peso += n.peso < 20 ? 1 : 2.5; n.reps = Math.max(1, obj.repsObjetivo - 2) }
        }
        nivel.set(obj.ejercicioId, n)
        return { ejercicioId: obj.ejercicioId, series }
      })
      e = aplicar(e, {
        tipo: 'sesion_completada', hoy,
        sesion: {
          rutinaId: rutina.id, diaId: dia.id, nombreDia: dia.nombre,
          iniciadaEn: Date.parse(`${hoy}T18:00:00`), duracionSeg: 2700 + Math.round(r() * 1500), ejercicios,
        },
      }).estado
    }
  }
  return e
}
