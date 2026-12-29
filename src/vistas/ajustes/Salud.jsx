import Modal from '../../components/Modal.jsx'
import { t } from '../../i18n/idioma.js'
import { pedirPermisoPasos, saludDisponible } from '../../salud/salud.js'
import { sincronizarPasosSalud } from '../../salud/sincronizarPasos.js'

// Apple Salud / Health Connect. Solo existe en la app nativa.
export default function Salud({ estado, actualizarEstado, aplicarEvento, avisar, onCerrar }) {
  const conectada = estado.ajustes.saludConectada === true

  function poner(saludConectada) {
    actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, saludConectada } }))
  }

  async function conectar() {
    const { disponible, motivo } = await saludDisponible()
    if (!disponible) {
      avisar(t(`Salud no está disponible aquí${motivo ? ` (${motivo})` : ''}`, `Health is not available here${motivo ? ` (${motivo})` : ''}`), 'error')
    } else if (!(await pedirPermisoPasos())) {
      avisar(t('No se pudo abrir el permiso de Salud', 'Could not open the Health permission'), 'error')
    } else {
      poner(true) // App trae los pasos en cuanto lo ve
    }
  }

  async function sincronizar() {
    const cambios = await sincronizarPasosSalud(() => estado, aplicarEvento)
    if (cambios === 0) avisar(t('Tus pasos ya estaban al día', 'Your steps were already up to date'))
  }

  return (
    <Modal titulo={t('Pasos automáticos', 'Automatic steps')} abierto onCerrar={onCerrar}>
      <p className="texto-suave">
        {conectada
          ? t(
              'Tus pasos del móvil y del reloj entran solos al abrir la app. Si apuntas a mano un número mayor, se queda el tuyo.',
              'Your phone and watch steps come in by themselves when you open the app. If you log a larger number by hand, yours stays.'
            )
          : t(
              'La app puede leer los pasos que ya cuentan tu móvil y tu reloj. Solo lee pasos, y no salen de tu móvil.',
              'The app can read the steps your phone and watch already count. It reads only steps, and they never leave your phone.'
            )}
      </p>
      {conectada ? (
        <>
          <button type="button" className="btn rut-boton-ancho" onClick={sincronizar}>{t('Traerlos ahora', 'Bring them in now')}</button>
          <button type="button" className="btn btn-fantasma rut-boton-ancho" onClick={() => poner(false)}>{t('Desconectar', 'Disconnect')}</button>
        </>
      ) : (
        <button type="button" className="btn btn-primario btn-grande" onClick={conectar}>{t('Conectar con Salud', 'Connect to Health')}</button>
      )}
    </Modal>
  )
}
