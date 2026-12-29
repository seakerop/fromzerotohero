// Cuándo merece la pena recordar que se guarde una copia: hay algo que perder
// y hace tiempo de la última. «Ahora no» lo calla dos semanas.

import { diasEntre } from './fechas.js'

const DIAS_SIN_COPIA = 30
const DIAS_DE_SILENCIO = 14
const SESIONES_MINIMAS = 8

export function tocaCopia(estado, hoy) {
  const { ultimaCopia, copiaPospuesta } = estado.ajustes
  // Una fecha que aún no ha llegado es de un reloj adelantado: como si no estuviera.
  const hace = (fecha) => (fecha && fecha <= hoy ? diasEntre(fecha, hoy) : Infinity)
  return estado.sesiones.length >= SESIONES_MINIMAS
    && hace(copiaPospuesta) >= DIAS_DE_SILENCIO
    && hace(ultimaCopia) >= DIAS_SIN_COPIA
}
