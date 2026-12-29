// Racha (CONTRACT.md §12). Manda la SEMANA, no el día exacto: cuenta los
// entrenos que te habías propuesto y has cumplido, seguidos.
//  - Mover un entreno a otro día de la misma semana vale igual.
//  - Descansar no rompe nada y la semana en curso no rompe hasta que termina.
//  - Un entreno perdido cada cuatro semanas se perdona (no suma, no rompe).
//  - Cambiar los días planificados no reescribe las semanas pasadas.
//  - En pausa (vacaciones, lesión) no se pide nada; si entrenas, suma.

import { lunesDe, sumarDias } from './fechas.js'

const SEMANAS_ENTRE_PERDONES = 4

// El plan que estaba en vigor en la semana de ese lunes. `planesPasados`
// guarda solo los antiguos: [{ hasta: lunes en que dejó de valer, dias }].
function planVigente(estado, lunes) {
  const ajustes = estado.ajustes || {}
  for (const viejo of ajustes.planesPasados || []) {
    if (lunes < viejo.hasta) return viejo.dias || []
  }
  return ajustes.diasPlanificados || []
}

function enPausa(estado, fecha) {
  return ((estado.ajustes && estado.ajustes.pausas) || []).some(
    (p) => fecha >= p.desde && (!p.hasta || fecha <= p.hasta)
  )
}

// Las fechas planificadas de esa semana, sin las de antes de crear el personaje.
function planEntero(estado, lunes) {
  const nacio = estado.perfil && estado.perfil.creadoEl
  return planVigente(estado, lunes)
    .map((d) => sumarDias(lunes, d - 1))
    .filter((f) => !nacio || f >= nacio)
    .sort()
}

// Las que se piden: las que caen en una pausa, no.
export function planDeSemana(estado, lunes) {
  return planEntero(estado, lunes).filter((f) => !enPausa(estado, f))
}

function hechosDeSemana(fechas, lunes, hasta) {
  const hechos = []
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(lunes, i)
    if (f <= hasta && fechas.has(f)) hechos.push(f)
  }
  return hechos
}

// Entrenos cumplidos DESPUÉS del último que se quedó sin hacer. Los hechos en
// días no planificados cubren los huecos más recientes: siempre a favor.
function colaDeSemana(plan, hechos) {
  const cumplidos = new Set(hechos.filter((f) => plan.includes(f)))
  let extras = hechos.length - cumplidos.size
  let cola = 0
  for (const f of [...plan].reverse()) {
    if (!cumplidos.has(f)) {
      if (extras === 0) return cola
      extras -= 1
    }
    cola += 1
  }
  return cola
}

export function calcularRacha(estado, hoy) {
  const fechas = new Set(estado.sesiones.map((s) => s.fecha))
  if (fechas.size === 0) return 0
  const primera = [...fechas].sort()[0]
  const semanaActual = lunesDe(hoy)
  const tope = lunesDe(primera)

  let racha = 0
  let desdeElPerdon = Infinity // semanas desde el último perdón usado
  for (let lunes = semanaActual; lunes >= tope; lunes = sumarDias(lunes, -7)) {
    desdeElPerdon += 1
    const plan = planDeSemana(estado, lunes)
    const hechos = hechosDeSemana(fechas, lunes, lunes === semanaActual ? hoy : sumarDias(lunes, 6))
    const cumplidos = Math.min(hechos.length, planEntero(estado, lunes).length)
    if (lunes === semanaActual || cumplidos >= plan.length) {
      racha += cumplidos
      continue
    }
    if (plan.length - cumplidos === 1 && desdeElPerdon >= SEMANAS_ENTRE_PERDONES) {
      racha += cumplidos
      desdeElPerdon = 0
      continue
    }
    racha += colaDeSemana(plan, hechos)
    break
  }
  return racha
}

// La semana en curso para pintarla: siete días con lo que pasó en cada uno.
export function semanaEnCurso(estado, hoy) {
  const lunes = lunesDe(hoy)
  const fechas = new Set(estado.sesiones.map((s) => s.fecha))
  const plan = planDeSemana(estado, lunes)
  const dias = Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i)
    return {
      fecha,
      diaISO: i + 1,
      hecho: fechas.has(fecha),
      planificado: plan.includes(fecha),
      esHoy: fecha === hoy,
      futuro: fecha > hoy,
      pausa: enPausa(estado, fecha),
    }
  })
  const hechos = dias.filter((d) => d.hecho).length
  return {
    dias,
    hechos,
    planificados: plan.length,
    cumplida: plan.length > 0 && hechos >= plan.length,
  }
}

// Cambia los días planificados guardando el plan antiguo para las semanas ya
// vividas. El plan nuevo vale desde el lunes de esta semana.
export function cambiarPlan(estado, dias, hoy) {
  const ajustes = estado.ajustes || {}
  const nuevos = [...new Set(dias || [])].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b)
  const lunes = lunesDe(hoy)
  // Un plan «pasado» que acaba en el futuro es de cuando el reloj iba adelantado.
  const pasados = (ajustes.planesPasados || []).filter((p) => p.hasta <= lunes)
  const nacio = estado.perfil && estado.perfil.creadoEl
  const yaGuardadoEstaSemana = pasados.length > 0 && pasados[pasados.length - 1].hasta === lunes
  const haySemanasVividas = !nacio || lunesDe(nacio) < lunes
  if (!yaGuardadoEstaSemana && haySemanasVividas) {
    pasados.push({ hasta: lunes, dias: [...(ajustes.diasPlanificados || [])] })
  }
  const salida = { ...ajustes, diasPlanificados: nuevos }
  if (pasados.length > 0) salida.planesPasados = pasados
  return { ...estado, ajustes: salida }
}

export function pausaAbierta(estado) {
  const pausas = (estado.ajustes && estado.ajustes.pausas) || []
  return pausas.find((p) => !p.hasta) || null
}

export function pausar(estado, hoy) {
  if (pausaAbierta(estado)) return estado
  const pausas = [...(estado.ajustes.pausas || []), { desde: hoy, hasta: null }]
  return { ...estado, ajustes: { ...estado.ajustes, pausas } }
}

// Al volver, hoy ya cuenta como día normal. Una pausa abierta y cerrada el
// mismo día no deja rastro.
export function reanudar(estado, hoy) {
  const ayer = sumarDias(hoy, -1)
  const pausas = (estado.ajustes.pausas || [])
    .map((p) => (p.hasta ? p : { ...p, hasta: ayer }))
    .filter((p) => p.hasta >= p.desde)
  return { ...estado, ajustes: { ...estado.ajustes, pausas } }
}
