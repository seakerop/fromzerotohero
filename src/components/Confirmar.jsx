import Modal from './Modal.jsx'
import { t } from '../i18n/idioma.js'

// «¿Seguro?» con dos botones: siempre igual, para todo lo que no se puede
// deshacer con un toque.
export default function Confirmar({ titulo, children, aceptar, cancelar, peligro = true, onAceptar, onCerrar }) {
  return (
    <Modal
      titulo={titulo}
      abierto
      onCerrar={onCerrar}
      pie={(
        <>
          <button type="button" className="btn" onClick={onCerrar}>{cancelar || t('Cancelar', 'Cancel')}</button>
          <button type="button" className={peligro ? 'btn btn-peligro' : 'btn btn-primario'} onClick={onAceptar}>
            {aceptar}
          </button>
        </>
      )}
    >
      {children}
    </Modal>
  )
}
