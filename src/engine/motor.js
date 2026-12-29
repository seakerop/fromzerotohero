// Fachada del motor de juego (CONTRACT.md §7). PURO: sin efectos, sin
// Date.now() interno; aplicar() devuelve SIEMPRE un estado nuevo.

import { EJERCICIOS_SEED } from '../data/ejercicios.js'
import { logroPorId } from '../data/logros.js'
import { claveSemana, lunesDe, sumarDias } from './fechas.js'
import { nivelDesdeXp } from './niveles.js'
import { diasDeAccion, etapaArbol } from './arbol.js'
import { e1rm, detectarPRs } from './prs.js'
import { calcularRacha, planDeSemana } from './racha.js'
import { recalibrarBaseline } from './baseline.js'
import { evaluarLogros } from './logros.js'
import { reabrirMetas } from './metas.js'
import {
  MOTIVOS,
  XP_TABLA,
  xpSesion,
  metaPasosDe,
  xpCobradoDia,
  xpPasosParcial,
  yaCobradoDia,
  yaCobradoSemana,
} from './xp.js'

export { metaPasosDe, tramosDePasos } from './xp.js'

export { nivelDesdeXp } from './niveles.js'
export { statsActuales, statsExactas } from './stats.js'
export { calcularRacha, semanaEnCurso } from './racha.js'
export { pesosConMedia } from './pesoMedia.js'
export { diasDeAccion, etapaArbol, siguienteEtapaArbol } from './arbol.js'

// ---------------------------------------------------------------- estado

export function crearEstadoInicial(respuestas) {
  const {
    apodo,
    pesoKg = null,
    experiencia,
    pasosDia,
    diasEjercicioSemana,
    diasPlanificados,
    hoy,
  } = respuestas

  const plan = [...new Set(diasPlanificados || [])]
    .filter((d) => d >= 1 && d <= 7)
    .sort((a, b) => a - b)

  return {
    version: 1,
    perfil: { apodo, experiencia, creadoEl: hoy },
    baseline: {
      pasosDia,
      diasEjercicioSemana,
      pesoInicialKg: pesoKg,
      historial: [{ fecha: hoy, pasosDia }],
      ultimaRecalibracion: hoy,
    },
    ajustes: { diasPlanificados: plan, descansoSeg: 90, metaPasos: null },
    progreso: {
      xp: 0,
      logros: {},
      contadores: {
        sesionesTotales: 0,
        prsTotales: 0,
        diasPasosSobreBaseline: 0,
        semanasPerfectasClaves: [],
      },
      rachaMejor: 0,
      xpLog: [],
      anclaStats: {}, // vacío = la curva de stats arranca en el onboarding
    },
    ejercicios: EJERCICIOS_SEED.map((e) => ({ ...e })),
    rutinas: [],
    sesiones: [],
    sesionActiva: null,
    pasos: [],
    cuerpo: {
      pesos: pesoKg === null ? [] : [{ fecha: hoy, kg: pesoKg }], // primer punto de la gráfica; sin XP
      medidas: [],
      fotos: [],
    },
  }
}

// ---------------------------------------------------------------- aplicar

// Copia sobre la que trabaja el motor: nuevas las listas y objetos que va a
// tocar, compartido todo lo demás. Clonar el estado entero en cada evento
// costaba más cuanto más llevabas usando la app. Los elementos de las listas
// (una sesión, un registro) se comparten: aquí se sustituyen, no se editan.
function copiaDeTrabajo(estado) {
  const { progreso, cuerpo, baseline } = estado
  return {
    ...estado,
    baseline: { ...baseline, historial: [...(baseline.historial || [])] },
    progreso: {
      ...progreso,
      logros: { ...progreso.logros },
      contadores: {
        ...progreso.contadores,
        semanasPerfectasClaves: [...progreso.contadores.semanasPerfectasClaves],
      },
      xpLog: [...progreso.xpLog],
    },
    sesiones: [...estado.sesiones],
    pasos: [...estado.pasos],
    cuerpo: {
      ...cuerpo,
      pesos: [...cuerpo.pesos],
      medidas: [...cuerpo.medidas],
      fotos: [...cuerpo.fotos],
    },
  }
}

export function aplicar(estado, evento) {
  const e = copiaDeTrabajo(estado)

  if (evento.tipo === 'tick_diario') {
    recalibrarBaseline(e, evento.hoy)
    anotarDiasCamino(e)
    // Al actualizar la app, la racha de hoy puede ser mejor que la apuntada.
    e.progreso.rachaMejor = Math.max(e.progreso.rachaMejor, calcularRacha(e, evento.hoy))
    return { estado: e, resultados: [] }
  }

  const xpAntes = e.progreso.xp
  const etapaArbolAntes = etapaArbol(diasCamino(e))
  const acc = { xp: [], pr: [], racha: null, sinEfecto: false }

  switch (evento.tipo) {
    case 'perfil_creado':
    case 'revisar': // sellar un pacto, cumplir una meta… sin XP: solo logros
      break
    case 'sesion_completada':
      aplicarSesion(e, evento, acc)
      break
    case 'pasos':
      aplicarPasos(e, evento, acc)
      break
    case 'peso':
      aplicarPeso(e, evento, acc, estado)
      break
    case 'medidas':
      aplicarMedidas(e, evento, acc)
      break
    case 'foto':
      aplicarFoto(e, evento, acc)
      break
    default:
      return { estado: e, resultados: [] }
  }

  if (acc.sinEfecto) return { estado: e, resultados: [] }

  const fechaEvento = evento.hoy || evento.fecha
  const logros = cobrarLogros(e, fechaEvento)

  const resultados = [...acc.xp, ...acc.pr, ...logros]
  const nivelAntes = nivelDesdeXp(xpAntes).nivel
  const detalle = nivelDesdeXp(e.progreso.xp)
  if (detalle.nivel > nivelAntes) {
    resultados.push({ tipo: 'nivel', nivel: detalle.nivel, etapa: detalle.etapa })
  }
  if (acc.racha) resultados.push(acc.racha)

  anotarDiasCamino(e)
  const etapaArbolAhora = etapaArbol(diasCamino(e))
  if (etapaArbolAhora.id !== etapaArbolAntes.id) {
    resultados.push({ tipo: 'arbol', etapa: etapaArbolAhora })
  }

  return { estado: e, resultados }
}

// Marca de agua de los días de acción: el Árbol del Héroe NUNCA retrocede,
// ni siquiera si se borra la única sesión de un día.
function anotarDiasCamino(e) {
  e.progreso.diasCaminoMax = Math.max(e.progreso.diasCaminoMax || 0, diasDeAccion(e))
}

export function diasCamino(estado) {
  return Math.max(diasDeAccion(estado), (estado.progreso && estado.progreso.diasCaminoMax) || 0)
}

function darXp(e, acc, fecha, cantidad, motivo) {
  e.progreso.xp += cantidad
  e.progreso.xpLog.push({ fecha, cantidad, motivo })
  acc.xp.push({ tipo: 'xp', cantidad, motivo })
}

// El XP de un logro va DENTRO del resultado 'logro' (no como 'xp' aparte),
// pero suma a progreso.xp y deja entrada en xpLog. Se itera hasta que no
// caigan más (un logro puede desbloquear otro, p. ej. 'hero' por su XP).
function cobrarLogros(e, fecha) {
  const resultados = []
  let nuevos = evaluarLogros(e)
  while (nuevos.length > 0) {
    for (const id of nuevos) {
      const logro = logroPorId(id)
      e.progreso.logros[id] = fecha
      e.progreso.xp += logro.xp
      e.progreso.xpLog.push({ fecha, cantidad: logro.xp, motivo: `Logro: ${logro.nombre}` })
      resultados.push({ tipo: 'logro', logro })
    }
    nuevos = evaluarLogros(e)
  }
  return resultados
}

// -------------------------------------------------------------- handlers

function aplicarSesion(e, evento, acc) {
  const hoy = evento.hoy
  const bruta = evento.sesion || {}

  const ejerciciosHechos = seriesLimpias(bruta.ejercicios)

  const totalSeries = ejerciciosHechos.reduce((n, ej) => n + ej.series.length, 0)
  if (totalSeries === 0) {
    acc.sinEfecto = true // no se guarda nada y resultados = []
    return
  }

  const rachaAntes = calcularRacha(e, hoy)

  // PRs contra el histórico ANTERIOR a esta sesión.
  const prs = detectarPRs(e, ejerciciosHechos)
  const prsConXp = prs.slice(0, XP_TABLA.maxPrsConXpSesion)

  // Tope: máx 2 sesiones con XP al día.
  const pagadasHoy = e.sesiones.filter((s) => s.fecha === hoy && s.xpGanado > 0).length
  const xpDeSesion = pagadasHoy < XP_TABLA.maxSesionesConXpDia ? xpSesion(totalSeries) : 0
  const xpDePrs = prsConXp.length * XP_TABLA.pr
  const xpGanado = xpDeSesion + xpDePrs

  const sesion = {
    id: idDeSesion(e.sesiones, bruta.iniciadaEn ?? hoy),
    fecha: hoy,
    rutinaId: bruta.rutinaId ?? null,
    diaId: bruta.diaId ?? null,
    nombreDia: bruta.nombreDia || 'Entreno libre',
    iniciadaEn: bruta.iniciadaEn ?? null,
    duracionSeg: bruta.duracionSeg ?? 0,
    ejercicios: ejerciciosHechos,
    xpGanado,
    prs: prs.map((p) => p.ejercicioId),
  }
  insertarPorFecha(e.sesiones, sesion)
  e.sesionActiva = null

  e.progreso.contadores.sesionesTotales += 1
  e.progreso.contadores.prsTotales += prs.length

  e.progreso.xp += xpGanado
  if (xpDeSesion > 0) {
    e.progreso.xpLog.push({ fecha: hoy, cantidad: xpDeSesion, motivo: MOTIVOS.SESION })
  }
  for (const p of prsConXp) {
    e.progreso.xpLog.push({ fecha: hoy, cantidad: XP_TABLA.pr, motivo: `PR: ${p.nombre}` })
  }
  if (xpGanado > 0) {
    acc.xp.push({ tipo: 'xp', cantidad: xpGanado, motivo: MOTIVOS.SESION })
  }

  const semanas = e.progreso.contadores.semanasPerfectasClaves
  if (!semanas.includes(claveSemana(hoy)) && semanaPerfecta(e, hoy)) {
    semanas.push(claveSemana(hoy))
    darXp(e, acc, hoy, XP_TABLA.semanaPerfecta, MOTIVOS.SEMANA_PERFECTA)
  }

  for (const p of prs) {
    acc.pr.push({ tipo: 'pr', ...p })
  }

  // También desde el último día entrenado: al apuntar AYER con hoy ya hecho, la
  // racha llega hasta hoy.
  const ultimaFecha = e.sesiones[e.sesiones.length - 1].fecha
  const rachaNueva = Math.max(calcularRacha(e, hoy), calcularRacha(e, ultimaFecha))
  if (rachaNueva > e.progreso.rachaMejor) e.progreso.rachaMejor = rachaNueva
  if (rachaNueva > rachaAntes) acc.racha = { tipo: 'racha', dias: rachaNueva }
}

// Único y determinista. Con el número no basta: al borrar una sesión vuelve a
// bajar, y podría salir uno ya usado.
function idDeSesion(sesiones, marca) {
  const usados = new Set(sesiones.map((s) => s.id))
  let n = sesiones.length + 1
  while (usados.has(`ses-${n}-${marca}`)) n += 1
  return `ses-${n}-${marca}`
}

// Semana perfecta (§8): tantos días entrenados como te habías propuesto esa
// semana, da igual cuáles. Requiere al menos 2 planificados (una pausa o la
// semana de estreno pueden dejar menos) y se premia una vez por semana ISO.
function semanaPerfecta(e, fecha) {
  const lunes = lunesDe(fecha)
  const domingo = sumarDias(lunes, 6)
  const plan = planDeSemana(e, lunes)
  if (plan.length < 2) return false
  const hechos = new Set(e.sesiones.map((s) => s.fecha).filter((f) => f >= lunes && f <= domingo))
  return hechos.size >= plan.length
}

// Quita las series sin hacer y los ejercicios que se quedan vacíos. Lo que se
// guarda no lleva `hecha`: una serie guardada es una serie hecha.
function seriesLimpias(ejercicios) {
  return (ejercicios || [])
    .map((ej) => ({
      ejercicioId: ej.ejercicioId,
      series: (ej.series || [])
        .filter((s) => s.hecha !== false)
        .map((s) => ({ pesoKg: s.pesoKg, reps: s.reps })),
    }))
    .filter((ej) => ej.series.length > 0)
}

function aplicarPasos(e, evento, acc) {
  const { fecha, pasos } = evento
  reemplazarPorFecha(e.pasos, { fecha, pasos, fuente: evento.fuente || 'manual' })

  // Escalonado: cuanto más caminas, más suma (CONTRACT §8). Se cobra por
  // diferencia con lo ya pagado hoy, así corregir al alza paga lo que falta
  // y corregir a la baja nunca retira XP ya ganado.
  const meta = metaPasosDe(e)
  const debido = xpPasosParcial(pasos, meta)
  const cobrado = xpCobradoDia(e.progreso.xpLog, fecha, MOTIVOS.PASOS)
  if (debido > cobrado) {
    darXp(e, acc, fecha, debido - cobrado, MOTIVOS.PASOS)
  }

  // Completar la barra: premio y marca del día (alimenta 'camino_diario').
  if (pasos >= meta && !yaCobradoDia(e.progreso.xpLog, fecha, MOTIVOS.PASOS_BONUS)) {
    e.progreso.contadores.diasPasosSobreBaseline += 1
    darXp(e, acc, fecha, XP_TABLA.pasosMetaDiaria, MOTIVOS.PASOS_BONUS)
  }
}

function aplicarPeso(e, evento, acc, antes) {
  const { fecha, kg } = evento
  reemplazarPorFecha(e.cuerpo.pesos, { fecha, kg })
  if (antes.cuerpo.pesos.some((p) => p.fecha === fecha)) reabrirMetas(e, antes, fecha)
  // El XP premia el acto de registrar, JAMÁS el valor ni su variación.
  if (!yaCobradoDia(e.progreso.xpLog, fecha, MOTIVOS.PESO)) {
    darXp(e, acc, fecha, XP_TABLA.peso, MOTIVOS.PESO)
  }
}

function aplicarMedidas(e, evento, acc) {
  const { fecha, medidas } = evento
  reemplazarPorFecha(e.cuerpo.medidas, { fecha, ...medidas })
  if (!yaCobradoSemana(e.progreso.xpLog, fecha, MOTIVOS.MEDIDAS)) {
    darXp(e, acc, fecha, XP_TABLA.medidas, MOTIVOS.MEDIDAS)
  }
}

function aplicarFoto(e, evento, acc) {
  e.cuerpo.fotos.push({ id: evento.fotoId, fecha: evento.fecha, tipo: evento.fotoTipo })
  if (!yaCobradoSemana(e.progreso.xpLog, evento.fecha, MOTIVOS.FOTO)) {
    darXp(e, acc, evento.fecha, XP_TABLA.foto, MOTIVOS.FOTO)
  }
}

// Mantiene la lista ordenada por fecha ascendente; misma fecha: reemplaza.
function reemplazarPorFecha(lista, item) {
  const i = lista.findIndex((x) => x.fecha === item.fecha)
  if (i >= 0) {
    lista[i] = item
    return
  }
  insertarPorFecha(lista, item)
}

function insertarPorFecha(lista, item) {
  let i = lista.length
  while (i > 0 && lista[i - 1].fecha > item.fecha) i--
  lista.splice(i, 0, item)
}

// Borra una sesión registrada por error. Neto cero, sin castigo y sin farmeo:
// se va el XP que dio, también el de la semana si era ella la que la
// completaba. Los logros ya celebrados, la mejor racha y el árbol se quedan.
// Puro: devuelve estado nuevo.
export function borrarSesion(estado, sesionId) {
  const e = copiaDeTrabajo(estado)
  const i = e.sesiones.findIndex((s) => s.id === sesionId)
  if (i === -1) return e
  anotarDiasCamino(e) // fija la marca ANTES de quitar: el árbol no retrocede
  const [sesion] = e.sesiones.splice(i, 1)
  const { fecha } = sesion
  const c = e.progreso.contadores
  c.sesionesTotales = Math.max(0, c.sesionesTotales - 1)
  c.prsTotales = Math.max(0, c.prsTotales - (sesion.prs || []).length)

  let xp = sesion.xpGanado || 0
  const semana = claveSemana(fecha)
  if (c.semanasPerfectasClaves.includes(semana) && semanaPerfecta(estado, fecha) && !semanaPerfecta(e, fecha)) {
    c.semanasPerfectasClaves = c.semanasPerfectasClaves.filter((x) => x !== semana)
    xp += XP_TABLA.semanaPerfecta
  }
  xp = Math.min(xp, e.progreso.xp)
  if (xp > 0) {
    e.progreso.xp -= xp
    e.progreso.xpLog.push({ fecha, cantidad: -xp, motivo: MOTIVOS.BORRADO })
  }

  rehacerRecords(e, i, sesion.ejercicios)
  reabrirMetas(e, estado, fecha)
  return e
}

// Corrige una sesión ya guardada (un 450 que era un 45). Arregla la historia
// y los récords, pero ni da ni quita XP. Vaciarla no hace nada: para eso está
// borrarla.
export function corregirSesion(estado, sesionId, ejercicios) {
  const e = copiaDeTrabajo(estado)
  const i = e.sesiones.findIndex((s) => s.id === sesionId)
  const limpios = seriesLimpias(ejercicios)
  if (i === -1 || limpios.length === 0) return e
  const sesion = e.sesiones[i]
  if (JSON.stringify(limpios) === JSON.stringify(sesion.ejercicios)) return e
  e.sesiones[i] = { ...sesion, ejercicios: limpios }
  rehacerRecords(e, i, [...sesion.ejercicios, ...limpios])
  reabrirMetas(e, estado, sesion.fecha)
  return e
}

// Al cambiar o quitar un entreno, el listón de los que vinieron después es
// otro: un 450 que era un 45 les había quitado sus récords.
function rehacerRecords(e, desde, ejercicios) {
  const tocados = new Set(ejercicios.map((ej) => ej.ejercicioId))
  const c = e.progreso.contadores
  for (let i = desde; i < e.sesiones.length; i++) {
    const sesion = e.sesiones[i]
    const antes = sesion.prs || []
    const suyos = sesion.ejercicios.filter((ej) => tocados.has(ej.ejercicioId))
    if (suyos.length === 0 && !antes.some((id) => tocados.has(id))) continue
    const records = detectarPRs({ ...e, sesiones: e.sesiones.slice(0, i) }, suyos)
    const prs = [...antes.filter((id) => !tocados.has(id)), ...records.map((p) => p.ejercicioId)]
    e.sesiones[i] = { ...sesion, prs }
    c.prsTotales = Math.max(0, c.prsTotales - antes.length + prs.length)
  }
}

// Quita un apunte equivocado ('pesos', 'medidas' o 'pasos'). El XP no se toca:
// fue por apuntar, y esa fecha no se vuelve a cobrar.
export function borrarRegistro(estado, lista, fecha) {
  const e = copiaDeTrabajo(estado)
  anotarDiasCamino(e) // el árbol tampoco retrocede por corregir
  const quitar = (registros) => registros.filter((x) => x.fecha !== fecha)
  if (lista === 'pasos') e.pasos = quitar(e.pasos)
  else e.cuerpo[lista] = quitar(e.cuerpo[lista])
  if (lista === 'pesos') reabrirMetas(e, estado, fecha)
  return e
}

// Deshace lo anterior: el apunte vuelve a su sitio tal como estaba.
export function reponerRegistro(estado, lista, registro) {
  const e = copiaDeTrabajo(estado)
  reemplazarPorFecha(lista === 'pasos' ? e.pasos : e.cuerpo[lista], registro)
  return e
}

// ------------------------------------------------------------- selectores

function medidaDe(estado, ejercicioId) {
  const def = estado.ejercicios.find((x) => x.id === ejercicioId)
  return def ? def.medida : 'peso_reps'
}

function sesionesCon(estado, ejercicioId) {
  const salida = []
  for (const sesion of estado.sesiones) {
    const series = sesion.ejercicios
      .filter((ej) => ej.ejercicioId === ejercicioId)
      .flatMap((ej) => ej.series)
    if (series.length > 0) salida.push({ fecha: sesion.fecha, series })
  }
  return salida
}

// Cómo contar el progreso de un ejercicio: unos fondos son de peso ×
// repeticiones, pero si nunca les has puesto lastre lo que progresa son las
// repeticiones, y enseñar «0 kg» no dice nada.
export function medidaEfectiva(estado, ejercicioId) {
  const medida = medidaDe(estado, ejercicioId)
  if (medida !== 'peso_reps') return medida
  const sesiones = sesionesCon(estado, ejercicioId)
  if (sesiones.length === 0) return medida
  return sesiones.every((s) => s.series.every((x) => !(x.pesoKg > 0))) ? 'reps' : medida
}

export function historicoEjercicio(estado, ejercicioId) {
  const medida = medidaEfectiva(estado, ejercicioId)
  const sesiones = sesionesCon(estado, ejercicioId)
  const h = {
    vecesHecho: sesiones.length,
    ultimaVez: null,
    mejorPesoKg: null,
    mejor1rmKg: null,
    mejorReps: null,
    mejorMinutos: null,
    mejorSegundos: null,
    serie1rm: null,
  }
  if (sesiones.length === 0) return h

  const ultima = sesiones[sesiones.length - 1]
  h.ultimaVez = { fecha: ultima.fecha, series: ultima.series.map((s) => ({ ...s })) }

  for (const serie of sesiones.flatMap((s) => s.series)) {
    if (medida === 'peso_reps') {
      if (h.mejorPesoKg === null || serie.pesoKg > h.mejorPesoKg) h.mejorPesoKg = serie.pesoKg
      const r = e1rm(serie.pesoKg, serie.reps)
      if (r > 0 && (h.mejor1rmKg === null || r > h.mejor1rmKg)) {
        h.mejor1rmKg = r
        h.serie1rm = { pesoKg: serie.pesoKg, reps: serie.reps }
      }
    } else {
      const campo = CAMPO_MEJOR[medida]
      if (h[campo] === null || serie.reps > h[campo]) h[campo] = serie.reps
    }
  }
  return h
}

const CAMPO_MEJOR = { reps: 'mejorReps', tiempo: 'mejorMinutos', segundos: 'mejorSegundos' }

// Todo lo movido en cada sesión con ese ejercicio: kilos (peso × reps) o, sin
// peso, repeticiones, segundos o minutos sumados. [{ fecha, total }].
export function totalPorSesion(estado, ejercicioId) {
  const conPeso = medidaEfectiva(estado, ejercicioId) === 'peso_reps'
  return sesionesCon(estado, ejercicioId).map(({ fecha, series }) => ({
    fecha,
    total: series.reduce((n, s) => n + (conPeso ? s.pesoKg * s.reps : s.reps), 0),
  }))
}

// Serie temporal por sesión. Para 'peso_reps': mejor peso y máximo estimado;
// para el resto, la mejor serie en su propia medida.
export function progresoEjercicio(estado, ejercicioId) {
  const medida = medidaEfectiva(estado, ejercicioId)
  return sesionesCon(estado, ejercicioId).map(({ fecha, series }) => {
    if (medida !== 'peso_reps') {
      const mejor = Math.max(...series.map((s) => s.reps))
      return { fecha, mejorPesoKg: null, e1rmKg: null, [CAMPO_MEJOR[medida]]: mejor }
    }
    const estimados = series.map((s) => e1rm(s.pesoKg, s.reps)).filter((r) => r !== null)
    return {
      fecha,
      mejorPesoKg: Math.max(...series.map((s) => s.pesoKg)),
      e1rmKg: estimados.length > 0 ? Math.max(...estimados) : null,
    }
  })
}
