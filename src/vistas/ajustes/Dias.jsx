import ElegirDias from '../../components/ElegirDias.jsx'
import Modal from '../../components/Modal.jsx'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { cambiarPlan, pausaAbierta, pausar, reanudar } from '../../engine/racha.js'
import { t } from '../../i18n/idioma.js'

export default function Dias({ estado, actualizarEstado, onCerrar }) {
  const hoy = claveDia()
  const pausa = pausaAbierta(estado)
  return (
    <Modal titulo={t('Días de entreno', 'Training days')} abierto onCerrar={onCerrar}>
      <ElegirDias dias={estado.ajustes.diasPlanificados} onCambiar={(dias) => actualizarEstado((e) => cambiarPlan(e, dias, hoy))} />
      <p className="texto-suave nota">
        {t(
          'La racha va por semanas: puedes mover un entreno a otro día y descansar no rompe nada. Si cambias el plan, las semanas pasadas se quedan como estaban.',
          'Your streak runs by weeks: you can move a workout to another day, and resting breaks nothing. If you change the plan, past weeks stay as they were.'
        )}
      </p>
      <h3 className="aju-subtitulo">{t('Poner en pausa', 'Pause')}</h3>
      <p className="texto-suave nota">
        {pausa
          ? t(
              `En pausa desde el ${formatearFecha(pausa.desde)}. No se te pide nada; si entrenas, suma igual.`,
              `Paused since ${formatearFecha(pausa.desde)}. Nothing is asked of you; if you train, it still counts.`
            )
          : t('Vacaciones, una lesión, un mes complicado: la racha se queda como está y te espera.', 'Holidays, an injury, a hard month: your streak stays as it is and waits for you.')}
      </p>
      <button type="button" className="btn rut-boton-ancho" onClick={() => actualizarEstado((e) => (pausa ? reanudar(e, hoy) : pausar(e, hoy)))}>
        {pausa ? t('Volver a contar', 'Start counting again') : t('Pausar la racha', 'Pause the streak')}
      </button>
    </Modal>
  )
}
