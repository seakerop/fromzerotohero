import { IconoRacha } from '../../components/Iconos.jsx'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { calcularRacha, semanaEnCurso } from '../../engine/motor.js'
import { pausaAbierta, reanudar } from '../../engine/racha.js'
import { letrasSemana, nombresSemana } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

function textoDia(d) {
  if (d.hecho) return t('entrenado', 'trained')
  if (d.pausa) return t('en pausa', 'paused')
  if (d.planificado) return t('día de entreno', 'training day')
  return t('descanso', 'rest')
}

export default function Semana({ estado, actualizarEstado, irA }) {
  const hoy = claveDia()
  const racha = calcularRacha(estado, hoy)
  const { dias, hechos, planificados, cumplida } = semanaEnCurso(estado, hoy)
  const pausa = pausaAbierta(estado)
  const letras = letrasSemana()
  const nombres = nombresSemana()

  return (
    <>
      <h2 className="titulo-seccion titulo-brasa">{t('Tu semana', 'Your week')}</h2>
      <section className="panel panel-acento-brasa">
        <div className="semana-dias">
          {dias.map((d, i) => (
            <div
              key={d.fecha}
              className={['semana-dia', d.planificado && 'semana-plan', d.hecho && 'semana-hecho', d.esHoy && 'semana-hoy'].filter(Boolean).join(' ')}
              role="img"
              aria-label={`${nombres[i]}: ${textoDia(d)}`}
            >
              <span>{letras[i]}</span>
              <span className="semana-marca">{d.hecho ? '✓' : d.planificado ? '·' : ''}</span>
            </div>
          ))}
        </div>

        {estado.ajustes.diasPlanificados.length === 0 ? (
          <div className="semana-pie">
            <span className="texto-suave">{t('Elige tus días de entreno y empieza tu racha.', 'Pick your training days and start your streak.')}</span>
            <button type="button" className="btn" onClick={() => irA('ajustes', { ver: 'dias' })}>{t('Elegir', 'Pick')}</button>
          </div>
        ) : pausa ? (
          <div className="semana-pie">
            <span className="texto-suave">
              {t(`En pausa desde el ${formatearFecha(pausa.desde)}.`, `Paused since ${formatearFecha(pausa.desde)}.`)}{' '}
              {racha > 0
                ? t(`Tu racha de ${racha} te espera.`, `Your streak of ${racha} is waiting.`)
                : t('Vuelve cuando quieras.', 'Come back whenever you like.')}
            </span>
            <button type="button" className="btn" onClick={() => actualizarEstado((e) => reanudar(e, hoy))}>{t('Volver', 'Resume')}</button>
          </div>
        ) : (
          <div className="semana-pie">
            <span className="semana-racha">
              <IconoRacha tam={22} />
              <strong>{racha}</strong>
              <span>
                {racha === 1 ? t('entreno cumplido', 'workout streak') : t('entrenos cumplidos', 'workout streak')}
                {estado.progreso.rachaMejor > racha && (
                  <span className="texto-suave">{t('tu mejor racha', 'your best')}: {estado.progreso.rachaMejor}</span>
                )}
              </span>
            </span>
            {planificados > 0 && (
              <span className={cumplida ? 'semana-cuenta semana-cumplida' : 'semana-cuenta'}>
                {cumplida && '✓ '}{hechos}/{planificados}
              </span>
            )}
          </div>
        )}
      </section>
    </>
  )
}
