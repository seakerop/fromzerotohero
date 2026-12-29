// Lo que cuenta Progreso: las semanas, el calendario y cada ejercicio desde
// el primer día hasta hoy. Solo lee; no cambia nada.

import { diaISO, lunesDe, sumarDias } from './fechas.js'
import { medidaEfectiva, progresoEjercicio } from './motor.js'

const kilosDe = (series) => series.reduce((kg, s) => kg + (s.pesoKg > 0 ? s.pesoKg * s.reps : 0), 0)

export function cifrasDeSesion(sesion) {
  const series = sesion.ejercicios.flatMap((ej) => ej.series)
  return { series: series.length, kg: kilosDe(series) }
}

// Las últimas semanas, también las vacías: el tiempo no se encoge porque no
// entrenaras. Empieza en la primera que tenga algo.
export function semanasDeEntreno(estado, hoy, cuantas = 12) {
  const actual = lunesDe(hoy)
  const semanas = Array.from({ length: cuantas }, (_, i) => (
    { lunes: sumarDias(actual, 7 * (i - cuantas + 1)), entrenos: 0, series: 0, kg: 0 }
  ))
  const porLunes = new Map(semanas.map((s) => [s.lunes, s]))
  for (const sesion of estado.sesiones) {
    const semana = porLunes.get(lunesDe(sesion.fecha))
    if (!semana) continue
    const { series, kg } = cifrasDeSesion(sesion)
    semana.entrenos += 1
    semana.series += series
    semana.kg += kg
  }
  const primera = semanas.findIndex((s) => s.entrenos > 0)
  return primera === -1 ? [] : semanas.slice(primera)
}

// Los ejercicios que has hecho alguna vez, del más repetido al menos.
export function ejerciciosHechos(estado) {
  const veces = new Map()
  for (const sesion of estado.sesiones) {
    for (const id of new Set(sesion.ejercicios.map((ej) => ej.ejercicioId))) veces.set(id, (veces.get(id) || 0) + 1)
  }
  return estado.ejercicios
    .filter((ej) => veces.has(ej.id))
    .map((ejercicio) => ({ ejercicio, veces: veces.get(ejercicio.id) }))
    .sort((a, b) => b.veces - a.veces)
}

const CAMPO_MARCA = { peso_reps: 'mejorPesoKg', reps: 'mejorReps', segundos: 'mejorSegundos', tiempo: 'mejorMinutos' }

// La marca de cada sesión en la medida que toca: { medida, marcas, primera,
// mejor }. Con esto se dice «35 → 47,5 kg».
export function marcasDe(estado, ejercicioId) {
  const medida = medidaEfectiva(estado, ejercicioId)
  const marcas = progresoEjercicio(estado, ejercicioId).map((d) => ({ fecha: d.fecha, valor: d[CAMPO_MARCA[medida]] }))
  const valores = marcas.map((m) => m.valor)
  return { medida, marcas, primera: valores[0] ?? null, mejor: valores.length > 0 ? Math.max(...valores) : null }
}

// Un mes ('2026-12') en semanas de lunes a domingo; null en los huecos.
export function semanasDelMes(mes) {
  const primero = `${mes}-01`
  const dias = Array(diaISO(primero) - 1).fill(null)
  for (let f = primero; f.startsWith(mes); f = sumarDias(f, 1)) dias.push(f)
  while (dias.length % 7 !== 0) dias.push(null)
  return Array.from({ length: dias.length / 7 }, (_, i) => dias.slice(i * 7, i * 7 + 7))
}

export function moverMes(mes, n) {
  const [a, m] = mes.split('-').map(Number)
  const total = a * 12 + (m - 1) + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}
