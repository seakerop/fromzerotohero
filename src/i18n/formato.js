// Formato de números, pesos, tiempos y series en el idioma activo. Un único
// sitio: antes cada vista tenía el suyo y no decían lo mismo.

import { localeNum, t } from './idioma.js'
import { nombreEjercicio } from './catalogo.js'

// 'always' porque el español no agrupa los de cuatro cifras (4500) y al lado
// de un 12.000 parecía un despiste.
export function fmtNum(n, decimales = 2) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString(localeNum(), { maximumFractionDigits: decimales, useGrouping: 'always' })
}

// Espacio que no parte la línea: «17 kg × 10» no puede quedar con el 10 solo
// en el renglón de abajo.
const E = '\u00a0'

// «15 series · 52 min»: si no cabe, el punto se queda en la línea de arriba.
export function unir(partes) {
  return partes.filter(Boolean).join(`${E}· `)
}

// «1 serie», «12 series».
export function contar(n, uno, varios) {
  return `${fmtNum(n)}${E}${n === 1 ? uno : varios}`
}

export function fmtKg(kg) {
  return `${fmtNum(kg)}${E}kg`
}

// Kilos movidos: 850 kg, 3.283 kg, 16,4 t.
export function fmtVolumen(kg) {
  if (kg < 10000) return `${fmtNum(kg, 0)}${E}kg`
  return `${fmtNum(kg / 1000, 1)}${E}t`
}

// 45 → «45 s»; 90 → «1:30».
export function fmtSegundos(s) {
  if (s < 60) return `${s}${E}s`
  return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
}

// Duración de una sesión: «52 min», «1 h 05 min».
export function fmtDuracion(segundos) {
  const min = Math.max(1, Math.round(segundos / 60))
  if (min < 60) return `${min}${E}min`
  return `${Math.floor(min / 60)}${E}h${E}${String(min % 60).padStart(2, '0')}${E}min`
}

export function unidadDe(medida) {
  return { reps: 'reps', tiempo: 'min', segundos: 's' }[medida] || 'kg'
}

export function nombreMedida(medida) {
  if (medida === 'reps') return t('repeticiones', 'reps')
  if (medida === 'tiempo') return t('minutos', 'minutes')
  if (medida === 'segundos') return t('segundos', 'seconds')
  return t('peso × repeticiones', 'weight × reps')
}

const reps = (n) => contar(n, 'rep', 'reps')

// Una serie suelta: «62,5 kg × 5», «12 reps», «45 s», «20 min».
export function fmtSerie(medida, serie) {
  if (medida === 'tiempo') return `${serie.reps}${E}min`
  if (medida === 'segundos') return fmtSegundos(serie.reps)
  if (medida === 'reps' || !(serie.pesoKg > 0)) return reps(serie.reps)
  return `${fmtKg(serie.pesoKg)}${E}×${E}${serie.reps}`
}

// Todas las series de una vez: si el peso no cambia, se dice una sola vez
// («45 kg × 12 · 12 · 11»).
export function fmtSeries(medida, series) {
  if (series.length === 0) return ''
  if (medida === 'tiempo') return `${unir(series.map((s) => s.reps))}${E}min`
  if (medida === 'segundos') return unir(series.map((s) => fmtSegundos(s.reps)))
  if (series.length === 1) return fmtSerie(medida, series[0])
  const sinPeso = medida === 'reps' || series.every((s) => !(s.pesoKg > 0))
  if (sinPeso) return `${unir(series.map((s) => s.reps))}${E}reps`
  const mismoPeso = series.every((s) => s.pesoKg === series[0].pesoKg)
  if (mismoPeso) return `${fmtKg(series[0].pesoKg)}${E}×${E}${unir(series.map((s) => s.reps))}`
  return unir(series.map((s) => `${fmtNum(s.pesoKg)}×${s.reps}`))
}

// Una marca suelta, sin repeticiones: «47,5 kg», «12 reps», «1:10», «20 min».
export function fmtMarca(medida, valor) {
  return medida === 'peso_reps' ? fmtKg(valor) : fmtSerie(medida, { reps: valor })
}

// De dónde partías y hasta dónde has llegado: «35 → 47,5 kg».
export function fmtMejora(medida, primera, mejor) {
  if (!(mejor > primera)) return fmtMarca(medida, mejor)
  const desde = medida === 'segundos' ? fmtSegundos(primera) : fmtNum(primera)
  return `${desde}${E}→${E}${fmtMarca(medida, mejor)}`
}

// Un récord del motor, en el idioma activo: { nombre, detalle }.
export function textoRecord(pr, ejercicios) {
  const def = ejercicios.find((x) => x.id === pr.ejercicioId)
  return { nombre: def ? nombreEjercicio(def) : pr.nombre, detalle: fmtSerie(pr.medida, pr) }
}

const MOTIVOS_EN = {
  'Sesión completada': 'Session complete',
  'Pasos registrados': 'Steps logged',
  'Pasos sobre tu base': 'Step bar filled',
  'Peso registrado': 'Weight logged',
  'Medidas registradas': 'Measurements logged',
  'Foto de progreso': 'Progress photo',
  'Semana perfecta': 'Perfect week',
  'Entreno borrado': 'Workout deleted',
}

const MOTIVOS_ES = { 'Pasos sobre tu base': 'Barra de pasos completa' }

// Los motivos del xpLog son claves en español (el motor las usa para no
// cobrar dos veces); aquí se convierten en texto para la pantalla.
export function textoMotivo(motivo) {
  return t(MOTIVOS_ES[motivo] || motivo, MOTIVOS_EN[motivo] || motivo)
}

// Los siete días en una letra, de lunes a domingo, y su nombre para lectores
// de pantalla.
export function letrasSemana() {
  return t(['L', 'M', 'X', 'J', 'V', 'S', 'D'], ['M', 'T', 'W', 'T', 'F', 'S', 'S'])
}

export function nombresSemana() {
  return t(
    ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
    ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  )
}

// «Nivel 12»; pasado Hero, «Nivel 27 ★★».
export function textoNivel({ nivel, estrellas }) {
  const marca = estrellas > 5 ? ` ★×${estrellas}` : estrellas > 0 ? ` ${'★'.repeat(estrellas)}` : ''
  return `${t('Nivel', 'Level')} ${nivel}${marca}`
}
