import { useState } from 'react'
import { IconoFlecha, IconoVolver } from '../../components/Iconos.jsx'
import { TiraMinis } from '../../components/MiniEjercicio.jsx'
import Vacio from '../../components/Vacio.jsx'
import { claveDia, formatearFechaConDia, formatearMes } from '../../engine/fechas.js'
import { moverMes, semanasDelMes } from '../../engine/historial.js'
import { letrasSemana, nombresSemana } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'
import DetalleSesion from './DetalleSesion.jsx'
import { textoDeSesion } from './resumen.js'

const mesDe = (clave) => clave.slice(0, 7)

function Calendario({ mes, hoy, sesiones, alAbrir }) {
  const deFecha = new Map(sesiones.map((s) => [s.fecha, s]))
  return (
    <table className="cal">
      <thead>
        <tr>
          {letrasSemana().map((letra, i) => <th key={i} scope="col"><abbr title={nombresSemana()[i]}>{letra}</abbr></th>)}
        </tr>
      </thead>
      <tbody>
        {semanasDelMes(mes).map((semana, i) => (
          <tr key={i}>
            {semana.map((fecha, j) => {
              const sesion = deFecha.get(fecha)
              const numero = fecha && Number(fecha.slice(8))
              return (
                <td key={j} className={fecha === hoy ? 'cal-hoy' : undefined}>
                  {sesion ? (
                    <button type="button" onClick={() => alAbrir(sesion.id)} aria-label={`${numero}: ${sesion.nombreDia}`}>{numero}</button>
                  ) : numero}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default function Diario({ estado, actualizarEstado, avisar, irA }) {
  const hoy = claveDia()
  const { sesiones } = estado
  const [mes, setMes] = useState(mesDe(sesiones.length > 0 ? sesiones[sesiones.length - 1].fecha : hoy))
  const [abiertaId, setAbiertaId] = useState(null)

  if (sesiones.length === 0) {
    return (
      <Vacio
        titulo={t('Tu diario está por escribir', 'Your journal is yet to be written')}
        accion={{ texto: t('Ir a Entreno', 'Go to Workout'), alPulsar: () => irA('entreno') }}
      >
        {t(
          'Cada entreno que hagas quedará aquí con sus series, y podrás corregirlo si te equivocas.',
          'Every workout you do will stay here with its sets, and you can fix it if you make a mistake.'
        )}
      </Vacio>
    )
  }

  const delMes = sesiones.filter((s) => mesDe(s.fecha) === mes)
  const abierta = abiertaId && sesiones.find((s) => s.id === abiertaId)

  return (
    <>
      <section className="panel panel-acento-oro">
        <div className="cal-cab">
          <button type="button" className="rut-info" onClick={() => setMes(moverMes(mes, -1))} disabled={mes <= mesDe(sesiones[0].fecha)} aria-label={t('Mes anterior', 'Previous month')}>
            <IconoVolver tam={22} />
          </button>
          <h2 aria-live="polite">{formatearMes(mes)}</h2>
          <button type="button" className="rut-info" onClick={() => setMes(moverMes(mes, 1))} disabled={mes >= mesDe(hoy)} aria-label={t('Mes siguiente', 'Next month')}>
            <IconoFlecha tam={22} />
          </button>
        </div>
        <Calendario mes={mes} hoy={hoy} sesiones={delMes} alAbrir={setAbiertaId} />
        <p className="texto-suave cal-pie">
          {delMes.length === 1 ? t('1 entreno este mes', '1 workout this month') : t(`${delMes.length} entrenos este mes`, `${delMes.length} workouts this month`)}
        </p>
      </section>

      <div className="diario">
        {[...delMes].reverse().map((s) => (
          <button key={s.id} type="button" className="dia-fila" onClick={() => setAbiertaId(s.id)}>
            <span className="dia-fila-texto">
              <span className="diario-cab">
                <span className="dia-nombre">{s.nombreDia}</span>
                <span className="texto-suave">{formatearFechaConDia(s.fecha)}</span>
              </span>
              <TiraMinis ejercicios={s.ejercicios} />
              <span className="texto-suave dia-meta">{textoDeSesion(s)}</span>
            </span>
          </button>
        ))}
      </div>

      {abierta && (
        <DetalleSesion estado={estado} sesion={abierta} actualizarEstado={actualizarEstado} avisar={avisar} onCerrar={() => setAbiertaId(null)} />
      )}
    </>
  )
}
