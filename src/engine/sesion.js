// La sesión en curso (CONTRACT.md §16): cómo se prepara, cómo se edita y cuál
// es el siguiente día de la rutina. Puro: recibe la sesión y devuelve otra.
// Aquí las series sí llevan `hecha`; el motor la quita al guardar.

import { t } from '../i18n/idioma.js'
import { claveDia } from './fechas.js'
import { historicoEjercicio } from './motor.js'
import { reponer } from './rutinas.js'

const SERIES_POR_DEFECTO = 3
const REPS_POR_DEFECTO = { peso_reps: 8, reps: 10, segundos: 30, tiempo: 10 }

function repsPorDefecto(medida) {
  return REPS_POR_DEFECTO[medida] || 8
}

// Un ejercicio recién metido en un día de rutina.
export function objetivoNuevo(ejercicio) {
  return {
    ejercicioId: ejercicio.id,
    seriesObjetivo: ejercicio.medida === 'tiempo' ? 1 : SERIES_POR_DEFECTO,
    repsObjetivo: repsPorDefecto(ejercicio.medida),
    pesoObjetivoKg: null,
  }
}

// Lo que suma cada toque del ±: las mancuernas van de uno en uno.
export function pasoDePeso(equipo) {
  return equipo === 'mancuerna' ? 1 : 2.5
}

const BARRA_KG = 20
const CON_BARRA_LIGERA = ['biceps', 'triceps', 'antebrazo']

// La primera vez con barra se parte de la barra vacía y no de 0, que no
// existe. Los de brazo suelen ir con barras más ligeras: ahí no se supone nada.
export function pesoDePartida({ medida, equipo, grupo }) {
  return medida === 'peso_reps' && equipo === 'barra' && !CON_BARRA_LIGERA.includes(grupo) ? BARRA_KG : 0
}

function definicion(estado, ejercicioId) {
  return estado.ejercicios.find((x) => x.id === ejercicioId) || { medida: 'peso_reps' }
}

function medidaDe(estado, ejercicioId) {
  return definicion(estado, ejercicioId).medida
}

// Lo que hiciste la última vez; sin historia, el objetivo de la rutina; sin
// nada, un punto de partida razonable.
export function prellenarSeries(estado, ejercicioId, objetivo) {
  const ejercicio = definicion(estado, ejercicioId)
  const { ultimaVez } = historicoEjercicio(estado, ejercicioId)
  const ultimas = ultimaVez ? ultimaVez.series : []
  const total = (objetivo && objetivo.seriesObjetivo) || ultimas.length || SERIES_POR_DEFECTO
  return Array.from({ length: total }, (_, i) => {
    if (ultimas.length > 0) {
      const base = ultimas[Math.min(i, ultimas.length - 1)]
      return { pesoKg: base.pesoKg || 0, reps: base.reps, hecha: false }
    }
    return {
      pesoKg: (ejercicio.medida === 'peso_reps' ? objetivo?.pesoObjetivoKg : null) ?? pesoDePartida(ejercicio),
      reps: (objetivo && objetivo.repsObjetivo) || repsPorDefecto(ejercicio.medida),
      hecha: false,
    }
  })
}

export function sesionDeDia(estado, rutina, dia, { ahora, fechaObjetivo = null }) {
  return {
    iniciadaEn: ahora,
    fechaObjetivo,
    rutinaId: rutina.id,
    diaId: dia.id,
    nombreDia: (dia.nombre || '').trim() || t('Entreno', 'Workout'),
    ejercicios: dia.ejercicios.map((obj) => ({
      ejercicioId: obj.ejercicioId,
      series: prellenarSeries(estado, obj.ejercicioId, obj),
    })),
  }
}

export function sesionLibre(nombreDia, { ahora, fechaObjetivo = null }) {
  return { iniciadaEn: ahora, fechaObjetivo, rutinaId: null, diaId: null, nombreDia, ejercicios: [] }
}

// El objetivo que la rutina pone a ese ejercicio en el día que se entrena.
export function objetivoDe(estado, sesion, ejercicioId) {
  const rutina = estado.rutinas.find((r) => r.id === sesion.rutinaId)
  const dia = rutina && rutina.dias.find((d) => d.id === sesion.diaId)
  return (dia && dia.ejercicios.find((x) => x.ejercicioId === ejercicioId)) || null
}

function conEjercicio(sesion, iEj, fn) {
  return { ...sesion, ejercicios: sesion.ejercicios.map((ej, i) => (i === iEj ? fn(ej) : ej)) }
}

// Cambiar el peso de una serie arrastra a las de debajo que sigan intactas (a
// 0 o con el mismo peso que tenía esta). Nunca toca las hechas ni las que
// hayas puesto distintas a mano.
export function editarSerie(sesion, iEj, iSerie, cambio) {
  return conEjercicio(sesion, iEj, (ej) => {
    const pesoAnterior = ej.series[iSerie].pesoKg
    return {
      ...ej,
      series: ej.series.map((s, j) => {
        if (j === iSerie) return { ...s, ...cambio }
        const arrastra = cambio.pesoKg != null && j > iSerie && !s.hecha
        return arrastra && (s.pesoKg === 0 || s.pesoKg === pesoAnterior) ? { ...s, pesoKg: cambio.pesoKg } : s
      }),
    }
  })
}

// Marca (o desmarca) una serie. Al marcarla empieza el descanso, salvo que
// fuera la última de la sesión. `descanso` guarda hasta cuándo dura. En un
// entreno olvidado solo se completa lo de aquel día: ni descanso ni hora.
export function marcarSerie(sesion, iEj, iSerie, { ahora, descansoSeg }) {
  const hecha = !sesion.ejercicios[iEj].series[iSerie].hecha
  const nueva = editarSerie(sesion, iEj, iSerie, { hecha })
  if (!hecha || finOlvidado(sesion, ahora)) return nueva
  const quedan = ejercicioEnCurso(nueva) !== -1
  const descanso = quedan && descansoSeg > 0 ? { hasta: ahora + descansoSeg * 1000, total: descansoSeg } : null
  return { ...nueva, descanso, ultimaSerieEn: ahora }
}

// Pone el mismo peso y repeticiones en todas las series que quedan por hacer.
export function aplicarPropuesta(sesion, iEj, { pesoKg, reps }) {
  return conEjercicio(sesion, iEj, (ej) => ({
    ...ej,
    series: ej.series.map((s) => (s.hecha ? s : { ...s, pesoKg: pesoKg ?? s.pesoKg, reps })),
  }))
}

export function anadirSerie(sesion, iEj, medida) {
  return conEjercicio(sesion, iEj, (ej) => {
    const ultima = ej.series[ej.series.length - 1]
    const nueva = ultima
      ? { pesoKg: ultima.pesoKg, reps: ultima.reps, hecha: false }
      : { pesoKg: 0, reps: repsPorDefecto(medida), hecha: false }
    return { ...ej, series: [...ej.series, nueva] }
  })
}

export function quitarSerie(sesion, iEj, iSerie) {
  return conEjercicio(sesion, iEj, (ej) => ({ ...ej, series: ej.series.filter((_, j) => j !== iSerie) }))
}

export function quitarEjercicio(sesion, iEj) {
  return { ...sesion, ejercicios: sesion.ejercicios.filter((_, i) => i !== iEj) }
}

export function reponerEjercicio(sesion, iEj, ejercicio) {
  return { ...sesion, ejercicios: reponer(sesion.ejercicios, iEj, ejercicio, 'ejercicioId') }
}

export function moverEjercicio(sesion, iEj, dir) {
  const j = iEj + dir
  if (j < 0 || j >= sesion.ejercicios.length) return sesion
  const ejercicios = [...sesion.ejercicios]
  ;[ejercicios[iEj], ejercicios[j]] = [ejercicios[j], ejercicios[iEj]]
  return { ...sesion, ejercicios }
}

function ejercicioNuevo(estado, sesion, ejercicioId) {
  return { ejercicioId, series: prellenarSeries(estado, ejercicioId, objetivoDe(estado, sesion, ejercicioId)) }
}

export function anadirEjercicio(estado, sesion, ejercicioId) {
  return { ...sesion, ejercicios: [...sesion.ejercicios, ejercicioNuevo(estado, sesion, ejercicioId)] }
}

// La máquina está ocupada: otro ejercicio en el mismo sitio de la lista. Si
// del primero ya habías hecho series, se queda con ellas y el nuevo va detrás.
export function cambiarEjercicio(estado, sesion, iEj, ejercicioId) {
  const viejo = sesion.ejercicios[iEj]
  const hechas = viejo.series.filter((s) => s.hecha)
  const ejercicios = [...sesion.ejercicios]
  ejercicios.splice(iEj, 1, ...(hechas.length > 0 ? [{ ...viejo, series: hechas }] : []), ejercicioNuevo(estado, sesion, ejercicioId))
  return { ...sesion, ejercicios }
}

const pendiente = (ej) => ej.series.some((s) => !s.hecha)

// El ejercicio por el que vas: el primero con series por hacer a partir de
// `desde`, dando la vuelta. -1 si ya está todo hecho.
export function ejercicioEnCurso(sesion, desde = 0) {
  const n = sesion.ejercicios.length
  for (let k = 0; k < n; k++) {
    const i = (desde + k) % n
    if (pendiente(sesion.ejercicios[i])) return i
  }
  return -1
}

export function resumenDeSesion(sesion) {
  const series = sesion.ejercicios.flatMap((ej) => ej.series)
  const hechas = series.filter((s) => s.hecha)
  return {
    total: series.length,
    hechas: hechas.length,
    volumenKg: hechas.reduce((kg, s) => kg + (s.pesoKg > 0 ? s.pesoKg * s.reps : 0), 0),
  }
}

// Repeticiones hechas en total, para cuando no hay kilos que contar.
export function repeticionesDe(estado, sesion) {
  return sesion.ejercicios
    .filter((ej) => ['peso_reps', 'reps'].includes(medidaDe(estado, ej.ejercicioId)))
    .flatMap((ej) => ej.series.filter((s) => s.hecha))
    .reduce((n, s) => n + s.reps, 0)
}

// Cuántos kilos más que la última vez que hiciste este mismo día de rutina.
// null si no hay con qué comparar o si hoy han sido menos: eso no se dice.
export function kilosDeMas(estado, sesion) {
  const anterior = [...estado.sesiones].reverse().find((s) => s.diaId && s.diaId === sesion.diaId)
  if (!anterior) return null
  const antes = anterior.ejercicios
    .flatMap((ej) => ej.series)
    .reduce((kg, s) => kg + (s.pesoKg > 0 ? s.pesoKg * s.reps : 0), 0)
  const diferencia = Math.round(resumenDeSesion(sesion).volumenKg - antes)
  return antes > 0 && diferencia > 0 ? diferencia : null
}

const TRES_HORAS = 3 * 3600000

// Te fuiste sin darle a terminar: pasadas tres horas de la última serie, el
// entreno acabó entonces y no cuando vuelves a abrir la app. null si no.
export function finOlvidado(sesion, ahora) {
  const ultima = sesion.ultimaSerieEn
  return !sesion.fechaObjetivo && ultima && ahora - ultima > TRES_HORAS ? ultima : null
}

// Seguir ahora con un entreno olvidado: las horas de en medio no cuentan.
export function retomarSesion(sesion, ahora) {
  return { ...sesion, iniciadaEn: sesion.iniciadaEn + ahora - sesion.ultimaSerieEn, ultimaSerieEn: ahora }
}

// Empezada hace horas y sin una sola serie: no hay nada que conservar.
export function sesionSinEstrenar(sesion, ahora) {
  return ahora - sesion.iniciadaEn > 4 * TRES_HORAS && resumenDeSesion(sesion).hechas === 0
}

// El evento que entiende el motor. Un entreno apuntado al día siguiente no
// tiene duración real que contar.
export function eventoDeSesion(sesion, ahora) {
  const fin = finOlvidado(sesion, ahora) || ahora
  const hoy = sesion.fechaObjetivo || claveDia(new Date(fin))
  const duracionSeg = sesion.fechaObjetivo ? 0 : Math.max(1, Math.round((fin - sesion.iniciadaEn) / 1000))
  const { rutinaId, diaId, nombreDia, iniciadaEn, ejercicios } = sesion
  return { tipo: 'sesion_completada', hoy, sesion: { rutinaId, diaId, nombreDia, iniciadaEn, duracionSeg, ejercicios } }
}

// El día que toca: el siguiente al último que hiciste de esa rutina, en
// rotación. Si la última rutina ya no existe, la primera que tenga días.
export function proximoDia(estado) {
  const conEjercicios = (r) => r.dias.some((d) => d.ejercicios.length > 0)
  const ultima = [...estado.sesiones].reverse().find((s) => s.rutinaId)
  const usada = ultima && estado.rutinas.find((r) => r.id === ultima.rutinaId && conEjercicios(r))
  const rutina = usada || estado.rutinas.find(conEjercicios)
  if (!rutina) return null
  const anterior = usada ? rutina.dias.findIndex((d) => d.id === ultima.diaId) : -1
  for (let k = 1; k <= rutina.dias.length; k++) {
    const dia = rutina.dias[(anterior + k) % rutina.dias.length]
    if (dia.ejercicios.length > 0) return { rutina, dia }
  }
  return null
}

const SEGUNDOS_POR_SERIE = 45
const DESCANSO_HABITUAL = 90 // para quien ha quitado la cuenta atrás

// Hay entrenos antiguos que se quedaron abiertos hasta el día siguiente.
const duracionCreible = (seg) => seg >= 600 && seg <= 4 * 3600

// Cuánto se tarda, en minutos y de cinco en cinco: lo que has tardado tú las
// últimas veces o, si es la primera, una cuenta con las series y el descanso.
export function minutosDeDia(estado, dia) {
  const reales = estado.sesiones
    .filter((s) => s.diaId === dia.id && duracionCreible(s.duracionSeg))
    .slice(-3)
    .map((s) => s.duracionSeg)
  const segundos = reales.length > 0
    ? reales.reduce((a, b) => a + b, 0) / reales.length
    : dia.ejercicios.reduce((seg, obj) => {
        const medida = medidaDe(estado, obj.ejercicioId)
        const trabajo = medida === 'tiempo' ? obj.repsObjetivo * 60 : SEGUNDOS_POR_SERIE
        return seg + obj.seriesObjetivo * (trabajo + (estado.ajustes.descansoSeg || DESCANSO_HABITUAL))
      }, 0)
  return Math.max(5, Math.round(segundos / 300) * 5)
}
