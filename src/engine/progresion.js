// Siguiente paso de un ejercicio (CONTRACT.md §13 bis): progresión doble, la
// misma que explica la guía para novatos. Primero más repeticiones; cuando
// todas las series llegan a lo alto del rango, un poco más de peso. Es una
// propuesta que se puede ignorar, nunca una orden.

import { diasEntre } from './fechas.js'
import { historicoEjercicio } from './motor.js'

const DIAS_DE_PARON = 21

// Lo alto del rango para un objetivo de repeticiones: 8 → 12, 12 → 15…
export function topeDeReps(objetivo) {
  if (objetivo < 6) return objetivo + 2
  if (objetivo <= 10) return 12
  if (objetivo <= 12) return 15
  return objetivo + 5
}

// El salto más pequeño que suele haber en el gimnasio para ese material. Hay
// juegos de mancuernas de dos en dos (12, 14, 16) y de 2,5 en 2,5 (12,5, 15):
// el peso que ya usas dice cuál tienes.
export function saltoDePeso(equipo, pesoKg) {
  if (equipo === 'mancuerna') {
    if (pesoKg < 10) return 1
    return pesoKg % 2.5 === 0 ? 2.5 : 2
  }
  if (equipo === 'maquina' || equipo === 'polea') return pesoKg < 25 ? 2.5 : 5
  return 2.5
}

// null si no hay nada que proponer (nunca hecho, cardio…). Si no, uno de:
//  { tipo: 'peso', pesoKg, reps }            todas arriba: toca subir
//  { tipo: 'rango', pesoKg, reps, luegoKg }  llega a `reps` en todas y luego sube
//  { tipo: 'reps', reps }                    sin peso: una más que tu mejor serie
//  { tipo: 'segundos', reps }                cinco segundos más
//  { tipo: 'retomar', pesoKg, reps, dias }   vuelta tras semanas: más ligero
export function siguientePaso(estado, ejercicioId, objetivo, hoy) {
  const def = estado.ejercicios.find((x) => x.id === ejercicioId)
  if (!def || def.medida === 'tiempo') return null
  const { ultimaVez } = historicoEjercicio(estado, ejercicioId)
  if (!ultimaVez) return null

  const dias = diasEntre(ultimaVez.fecha, hoy)
  const deVuelta = dias > DIAS_DE_PARON
  const pesoKg = Math.max(...ultimaVez.series.map((s) => s.pesoKg || 0))
  // Las series al peso de trabajo; las de calentamiento no opinan.
  const reps = ultimaVez.series.filter((s) => (s.pesoKg || 0) === pesoKg).map((s) => s.reps)
  const peorSerie = Math.min(...reps)
  const mejorSerie = Math.max(...reps)

  if (def.medida === 'segundos') return deVuelta ? null : { tipo: 'segundos', reps: mejorSerie + 5 }
  if (def.medida === 'reps' || pesoKg === 0) return deVuelta ? null : { tipo: 'reps', reps: mejorSerie + 1 }

  // Sin objetivo de rutina (entreno libre) se deduce de cómo lo haces.
  const repsObjetivo = (objetivo && objetivo.repsObjetivo) || (peorSerie >= 12 ? 12 : 8)
  const salto = saltoDePeso(def.equipo, pesoKg)
  if (deVuelta) {
    const ligero = Math.min(Math.round((pesoKg * 0.9) / salto) * salto, pesoKg - salto)
    return ligero > 0 ? { tipo: 'retomar', pesoKg: ligero, reps: repsObjetivo, dias } : null
  }
  const tope = topeDeReps(repsObjetivo)
  if (reps.length >= 2 && peorSerie >= tope) return { tipo: 'peso', pesoKg: pesoKg + salto, reps: repsObjetivo }
  return { tipo: 'rango', pesoKg, reps: tope, luegoKg: pesoKg + salto }
}
