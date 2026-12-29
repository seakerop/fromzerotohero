import GraficasEjercicio from './GraficasEjercicio.jsx'
import Modal from './Modal.jsx'
import { nombreEjercicio } from '../i18n/catalogo.js'

// Tus estadísticas de un ejercicio, hermana de la ficha de técnica.
export default function EstadisticasEjercicio({ estado, ejercicio, onCerrar }) {
  return (
    <Modal titulo={nombreEjercicio(ejercicio)} abierto onCerrar={onCerrar}>
      <GraficasEjercicio estado={estado} ejercicio={ejercicio} />
    </Modal>
  )
}
