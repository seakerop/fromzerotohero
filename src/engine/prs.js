// Récords y máximo estimado (CONTRACT.md §13). La primera sesión de un
// ejercicio fija el listón y NO es récord. Qué cuenta según la medida:
//  - peso_reps: más peso que nunca o más máximo estimado. Si siempre lo has
//    hecho sin peso (fondos, por ejemplo), más repeticiones.
//  - reps: más repeticiones en una serie.
//  - segundos: aguantar más.
//  - tiempo (cardio): no hay récord; más minutos no es necesariamente mejor.

// Epley: peso × (1 + reps/30), redondeado a 0,5 kg. Válido con 1 ≤ reps ≤ 12.
export function e1rm(pesoKg, reps) {
  if (!Number.isFinite(pesoKg) || !Number.isFinite(reps)) return null
  if (reps < 1 || reps > 12) return null
  return Math.round(pesoKg * (1 + reps / 30) * 2) / 2
}

function formatearKg(kg) {
  return String(kg).replace('.', ',')
}

const CON_RECORD = new Set(['peso_reps', 'reps', 'segundos'])

function seriesDe(ejercicios, ejercicioId) {
  return ejercicios.filter((x) => x.ejercicioId === ejercicioId).flatMap((x) => x.series)
}

function maximo(series, valor) {
  let mejor = null
  for (const s of series) {
    const v = valor(s)
    if (v !== null && Number.isFinite(v) && (mejor === null || v > mejor.v)) mejor = { v, serie: s }
  }
  return mejor
}

// La serie que bate el récord, o null.
function serieRecord(medida, antes, hoy) {
  if (medida !== 'peso_reps') {
    const liston = maximo(antes, (s) => s.reps)
    const mejor = maximo(hoy, (s) => s.reps)
    return mejor && liston && mejor.v > liston.v ? mejor.serie : null
  }

  const pesoAntes = maximo(antes, (s) => s.pesoKg)
  const pesoHoy = hoy.reduce(
    (m, s) => (!m || s.pesoKg > m.pesoKg || (s.pesoKg === m.pesoKg && s.reps > m.reps) ? s : m),
    null
  )
  if (pesoAntes && pesoHoy && pesoHoy.pesoKg > pesoAntes.v) return pesoHoy

  const unoAntes = maximo(antes, (s) => e1rm(s.pesoKg, s.reps))
  const unoHoy = maximo(hoy, (s) => e1rm(s.pesoKg, s.reps))
  if (unoAntes && unoHoy && unoHoy.v > unoAntes.v) return unoHoy.serie

  // Nunca ha llevado peso: el progreso son las repeticiones.
  if (pesoAntes && pesoAntes.v === 0 && pesoHoy && pesoHoy.pesoKg === 0) {
    const repsAntes = maximo(antes, (s) => s.reps)
    if (pesoHoy.reps > repsAntes.v) return pesoHoy
  }
  return null
}

function detalleDe(medida, serie) {
  if (medida === 'segundos') return `${serie.reps} s`
  if (medida === 'reps' || serie.pesoKg === 0) return `${serie.reps} reps`
  return `${formatearKg(serie.pesoKg)} kg × ${serie.reps}`
}

// Récords de una sesión CONTRA el histórico previo (estado sin la sesión de
// hoy). Máx 1 por ejercicio, en el orden de la sesión:
// [{ ejercicioId, nombre, detalle, medida, pesoKg, reps }].
export function detectarPRs(estado, ejerciciosSesion) {
  const prs = []
  const procesados = new Set()
  for (const { ejercicioId } of ejerciciosSesion) {
    if (procesados.has(ejercicioId)) continue
    procesados.add(ejercicioId)
    const def = estado.ejercicios.find((x) => x.id === ejercicioId)
    if (!def || !CON_RECORD.has(def.medida)) continue

    const antes = estado.sesiones.flatMap((s) => seriesDe(s.ejercicios, ejercicioId))
    if (antes.length === 0) continue // primera vez: fija el listón

    const serie = serieRecord(def.medida, antes, seriesDe(ejerciciosSesion, ejercicioId))
    if (!serie) continue
    prs.push({
      ejercicioId,
      nombre: def.nombre,
      detalle: detalleDe(def.medida, serie),
      medida: def.medida,
      pesoKg: serie.pesoKg,
      reps: serie.reps,
    })
  }
  return prs
}
