import { TiraMinis } from '../../components/MiniEjercicio.jsx'
import { claveDia } from '../../engine/fechas.js'
import { semanaEnCurso } from '../../engine/motor.js'
import { proximoDia, sesionDeDia } from '../../engine/sesion.js'
import { t } from '../../i18n/idioma.js'
import { resumenDeDia } from '../entreno/ElegirDia.jsx'

// El siguiente entreno, a un toque. En día de descanso informa y no empuja; sin
// días fijos, o si aún no has hecho el primero, cualquier día es bueno.
export default function HoyToca({ estado, actualizarEstado, irA }) {
  const toca = proximoDia(estado)

  if (!toca) {
    return (
      <>
        <h2 className="titulo-seccion titulo-bosque">{t('Tu primer plan', 'Your first plan')}</h2>
        <section className="panel panel-acento-bosque dia-toca">
          <p>
            {t(
              'Elige una rutina recomendada y aquí te saldrá cada día lo que toca.',
              'Pick a recommended routine and every day you will see here what is next.'
            )}
          </p>
          <button type="button" className="btn btn-primario btn-grande" onClick={() => irA('rutinas', { ver: 'plantillas' })}>
            {t('Elegir rutina', 'Pick a routine')}
          </button>
          <button type="button" className="btn btn-fantasma" onClick={() => irA('entreno')}>
            {t('Prefiero ir por libre', 'I would rather go free')}
          </button>
        </section>
      </>
    )
  }

  const { rutina, dia } = toca
  const hoy = semanaEnCurso(estado, claveDia()).dias.find((d) => d.esHoy)
  const primera = estado.sesiones.length === 0
  const descansa = !primera && !hoy.hecho && !hoy.planificado && estado.ajustes.diasPlanificados.length > 0
  let titulo = t('Próxima gesta', 'Next quest')
  if (primera) titulo = t('Tu primera gesta', 'Your first quest')
  else if (hoy.planificado && !hoy.hecho) titulo = t('Hoy toca', "Today's quest")

  function empezar() {
    actualizarEstado((e) => ({ ...e, sesionActiva: sesionDeDia(e, rutina, dia, { ahora: Date.now() }) }))
    irA('entreno')
  }

  return (
    <>
      <h2 className="titulo-seccion titulo-bosque">{titulo}</h2>
      <section className="panel panel-acento-bosque dia-toca">
        <div className="dia-nombre dia-nombre-grande">{dia.nombre || t('Entreno', 'Workout')}</div>
        <TiraMinis ejercicios={dia.ejercicios} />
        <p className="texto-suave dia-meta">
          {resumenDeDia(estado, dia)}
          {primera && <><br />{t('Cuando quieras: te va guiando ejercicio a ejercicio.', 'Whenever you like: it guides you exercise by exercise.')}</>}
          {hoy.hecho && <><br />{t('Hoy ya has entrenado: esto es lo que viene.', 'You already trained today: this is what comes next.')}</>}
          {descansa && <><br />{t('Hoy toca descansar, que también cuenta.', 'Today is for resting, which counts too.')}</>}
        </p>
        {descansa && (
          <button type="button" className="btn" onClick={empezar}>{t('Entrenar hoy igualmente', 'Train today anyway')}</button>
        )}
        {!descansa && !hoy.hecho && (
          <button type="button" className="btn btn-primario btn-grande" onClick={empezar}>{t('Empezar', 'Start')}</button>
        )}
      </section>
    </>
  )
}
