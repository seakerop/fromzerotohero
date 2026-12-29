import { useState } from 'react'
import { eventoDeSesion, kilosDeMas, repeticionesDe, resumenDeSesion } from '../engine/sesion.js'
import { t } from '../i18n/idioma.js'
import ElegirDia from './entreno/ElegirDia.jsx'
import Resumen from './entreno/Resumen.jsx'
import SesionActiva from './entreno/SesionActiva.jsx'

// Entrenar: elegir el día, la sesión en curso y lo que has conseguido.
// `extra.deAyer` abre directamente el modo «apuntar el de ayer».
export default function Entreno({ estado, actualizarEstado, aplicarEvento, irA, extra, avisar }) {
  const [resumen, setResumen] = useState(null)
  const sesion = estado.sesionActiva

  function empezar(nueva) {
    actualizarEstado((e) => ({ ...e, sesionActiva: nueva }))
    window.scrollTo(0, 0)
  }

  function terminar() {
    const evento = eventoDeSesion(sesion, Date.now())
    const datos = {
      ...resumenDeSesion(sesion),
      nombreDia: sesion.nombreDia,
      duracionSeg: evento.sesion.duracionSeg,
      repeticiones: repeticionesDe(estado, sesion),
      kilosDeMas: kilosDeMas(estado, sesion),
    }
    setResumen({ ...datos, resultados: aplicarEvento(evento, { silencioso: true }) })
    window.scrollTo(0, 0)
  }

  function descartar() {
    actualizarEstado((e) => ({ ...e, sesionActiva: null }))
    avisar(t('Entreno descartado', 'Workout discarded'), 'info', {
      texto: t('Deshacer', 'Undo'),
      // Si entretanto has empezado otro y ya llevas series, ese se respeta.
      alPulsar: () => actualizarEstado((e) => (
        e.sesionActiva && resumenDeSesion(e.sesionActiva).hechas > 0 ? e : { ...e, sesionActiva: sesion }
      )),
    })
    window.scrollTo(0, 0)
  }

  if (resumen) return <Resumen estado={estado} resumen={resumen} alSalir={() => irA('home')} avisar={avisar} />
  if (sesion) {
    return (
      <SesionActiva
        estado={estado}
        actualizarEstado={actualizarEstado}
        alTerminar={terminar}
        alDescartar={descartar}
        avisar={avisar}
      />
    )
  }
  return <ElegirDia estado={estado} alEmpezar={empezar} irA={irA} deAyerInicial={Boolean(extra && extra.deAyer)} />
}
