// Fechas con corte de día a las 04:00 (CONTRACT.md §5).
// Clave de día: 'YYYY-MM-DD'. Nadie fuera de aquí llama a toISOString().

import { idioma } from '../i18n/idioma.js'

const MS_DIA = 86400000
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function pad2(n) {
  return String(n).padStart(2, '0')
}

function partes(clave) {
  const [a, m, d] = clave.split('-').map(Number)
  return { a, m, d }
}

function aUTC(clave) {
  const { a, m, d } = partes(clave)
  return Date.UTC(a, m - 1, d)
}

function claveDesdeUTC(ms) {
  const f = new Date(ms)
  return `${f.getUTCFullYear()}-${pad2(f.getUTCMonth() + 1)}-${pad2(f.getUTCDate())}`
}

// Clave del día con corte a las 04:00: una sesión a la 01:30 del martes
// cuenta como lunes. Con la hora del reloj y no restando cuatro horas, que las
// noches del cambio de hora son tres o cinco.
export function claveDia(d = new Date()) {
  const dia = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < 4 ? 1 : 0), 12)
  return `${dia.getFullYear()}-${pad2(dia.getMonth() + 1)}-${pad2(dia.getDate())}`
}

// Semana ISO ('2026-W29'): lunes primer día; la semana 1 es la del primer jueves.
export function claveSemana(clave) {
  const { a, m, d } = partes(clave)
  const fecha = new Date(Date.UTC(a, m - 1, d))
  const dia = fecha.getUTCDay() || 7
  fecha.setUTCDate(fecha.getUTCDate() + 4 - dia) // jueves de esa semana
  const anio = fecha.getUTCFullYear()
  const inicio = Date.UTC(anio, 0, 1)
  const semana = Math.ceil(((fecha.getTime() - inicio) / MS_DIA + 1) / 7)
  return `${anio}-W${pad2(semana)}`
}

// Día ISO de la semana: 1=lunes … 7=domingo.
export function diaISO(clave) {
  const { a, m, d } = partes(clave)
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay() || 7
}

// Días de claveA a claveB (positivo si claveB es posterior).
export function diasEntre(claveA, claveB) {
  return Math.round((aUTC(claveB) - aUTC(claveA)) / MS_DIA)
}

export function sumarDias(clave, n) {
  return claveDesdeUTC(aUTC(clave) + n * MS_DIA)
}

// Lunes de la semana de esa clave.
export function lunesDe(clave) {
  return sumarDias(clave, -(diaISO(clave) - 1))
}

// Para UI: '21 jul' (es) o 'Jul 21' (en), según el idioma activo. Lo que ya
// queda lejos lleva el año: si no, «28 dic» sería ayer y también hace tres años.
const MESES_CORTOS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DIAS_SIN_ANIO = 300

export function formatearFecha(clave, hoy = claveDia()) {
  const { a, m, d } = partes(clave)
  const lejos = Math.abs(diasEntre(clave, hoy)) > DIAS_SIN_ANIO
  if (idioma() === 'en') return `${MESES_CORTOS_EN[m - 1]} ${d}${lejos ? `, ${a}` : ''}`
  return `${d} ${MESES_CORTOS[m - 1]}${lejos ? ` ${a}` : ''}`
}

const enUTC = (clave, opciones) => new Date(aUTC(clave)).toLocaleDateString(idioma(), { ...opciones, timeZone: 'UTC' })

// 'lun, 21 jul' / 'Mon, Jul 21'
export function formatearFechaConDia(clave, hoy = claveDia()) {
  return `${enUTC(clave, { weekday: 'short' })}, ${formatearFecha(clave, hoy)}`
}

// 'diciembre de 2026' / 'December 2026', a partir de '2026-12'.
export function formatearMes(mes) {
  return enUTC(`${mes}-01`, { month: 'long', year: 'numeric' })
}
