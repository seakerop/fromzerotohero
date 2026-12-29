import Deslizador from '../../components/Deslizador.jsx'
import Modal from '../../components/Modal.jsx'
import { metaPasosDe } from '../../engine/motor.js'
import { fmtNum } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

const conMeta = (estado, metaPasos) => ({ ...estado, ajustes: { ...estado.ajustes, metaPasos } })

export default function MetaPasos({ estado, actualizarEstado, onCerrar }) {
  const meta = metaPasosDe(estado)
  const sugerida = metaPasosDe(conMeta(estado, null))
  return (
    <Modal titulo={t('Meta de pasos', 'Step goal')} abierto onCerrar={onCerrar}>
      <Deslizador
        etiqueta={t('Pasos al día', 'Steps a day')}
        valor={meta}
        min={2000}
        max={20000}
        paso={250}
        onCambiar={(pasos) => actualizarEstado((e) => conMeta(e, pasos))}
      />
      <p className="texto-suave nota">
        {t(
          'Es la barra de cada día: cada cuarto suma XP y llenarla suma más. No hace falta llegar a 10.000, que fue el lema de un podómetro de los sesenta: con unos 7.000 ya se nota casi todo lo bueno de caminar.',
          'This is your daily bar: every quarter earns XP and filling it earns more. You do not need 10,000, which was a slogan for a 1960s pedometer: around 7,000 already brings most of the good of walking.'
        )}
      </p>
      {meta !== sugerida && (
        <button type="button" className="btn btn-fantasma rut-boton-ancho" onClick={() => actualizarEstado((e) => conMeta(e, null))}>
          {t(`Usar la sugerida para ti: ${fmtNum(sugerida)}`, `Use the one suggested for you: ${fmtNum(sugerida)}`)}
        </button>
      )}
    </Modal>
  )
}
