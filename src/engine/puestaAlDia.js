// Pone al día un personaje de una versión anterior: se llama al abrir la app
// y al importar una copia. Puro e idempotente; nunca quita nada.

import { EJERCICIOS_SEED } from '../data/ejercicios.js'
import { puntosStats, statsExactas, statsLineales } from './stats.js'

// La biblioteca crece con las versiones: añade los ejercicios que falten (por
// id, sin pisar los tuyos) y completa el material de los antiguos.
function ampliarBiblioteca(estado) {
  const porId = new Map(EJERCICIOS_SEED.map((s) => [s.id, s]))
  const ejercicios = estado.ejercicios.map((x) => {
    const seed = porId.get(x.id)
    return seed && !x.equipo && seed.equipo ? { ...x, equipo: seed.equipo } : x
  })
  const tengo = new Set(ejercicios.map((x) => x.id))
  const faltan = EJERCICIOS_SEED.filter((s) => !tengo.has(s.id)).map((s) => ({ ...s }))
  return { ...estado, ejercicios: [...ejercicios, ...faltan] }
}

// Los ejercicios de aguantar se apuntaban en minutos enteros, y nadie hace
// planchas de minutos enteros: ahora van en segundos, con su historia.
function aguantesEnSegundos(estado) {
  const enSegundos = new Set(EJERCICIOS_SEED.filter((s) => s.medida === 'segundos').map((s) => s.id))
  const convertir = new Set(
    estado.ejercicios.filter((x) => enSegundos.has(x.id) && x.medida === 'tiempo').map((x) => x.id)
  )
  if (convertir.size === 0) return estado

  const x60 = (n) => (Number.isFinite(n) ? Math.round(n * 60) : n)
  const enSesion = (sesion) => ({
    ...sesion,
    ejercicios: (sesion.ejercicios || []).map((ej) =>
      convertir.has(ej.ejercicioId)
        ? { ...ej, series: ej.series.map((s) => ({ ...s, reps: x60(s.reps) })) }
        : ej
    ),
  })
  return {
    ...estado,
    ejercicios: estado.ejercicios.map((x) => (convertir.has(x.id) ? { ...x, medida: 'segundos' } : x)),
    sesiones: estado.sesiones.map(enSesion),
    sesionActiva: estado.sesionActiva ? enSesion(estado.sesionActiva) : estado.sesionActiva,
    rutinas: estado.rutinas.map((r) => ({
      ...r,
      dias: (r.dias || []).map((d) => ({
        ...d,
        ejercicios: (d.ejercicios || []).map((ej) =>
          convertir.has(ej.ejercicioId) ? { ...ej, repsObjetivo: x60(ej.repsObjetivo) } : ej
        ),
      })),
    })),
    ...(estado.metas && {
      metas: estado.metas.map((m) =>
        m.tipo === 'marca' && convertir.has(m.ejercicioId)
          ? { ...m, objetivo: x60(m.objetivo), inicial: x60(m.inicial) }
          : m
      ),
    }),
  }
}

// Las stats pasaron de línea recta a curva. Quien ya jugaba conserva su valor
// como suelo y sigue desde ahí: ninguna stat baja por actualizar.
function anclarStats(estado) {
  if (!estado.perfil || estado.progreso.anclaStats) return estado
  const antes = statsLineales(estado)
  const ahora = statsExactas(estado)
  const puntos = puntosStats(estado)
  const anclaStats = {}
  for (const stat of Object.keys(antes)) {
    if (antes[stat] > ahora[stat]) anclaStats[stat] = { valor: antes[stat], puntos: puntos[stat] }
  }
  return { ...estado, progreso: { ...estado.progreso, anclaStats } }
}

export function ponerAlDia(estado) {
  return anclarStats(aguantesEnSegundos(ampliarBiblioteca(estado)))
}
