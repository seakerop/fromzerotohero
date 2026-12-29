import { useRef } from 'react'
import { IconoCompartir } from './Iconos.jsx'
import Modal from './Modal.jsx'
import TarjetaGesta, { compartirTarjeta } from './TarjetaGesta.jsx'
import { t } from '../i18n/idioma.js'

// Tu semana en una imagen, lista para mandar.
export default function ModalGesta({ estado, avisar, onCerrar }) {
  const ref = useRef(null)
  return (
    <Modal
      titulo={t('Tu gesta de la semana', 'Your feat of the week')}
      abierto
      onCerrar={onCerrar}
      pie={(
        <button type="button" className="btn btn-primario" onClick={() => compartirTarjeta(ref.current, avisar)}>
          <IconoCompartir tam={20} /> {t('Compartir', 'Share')}
        </button>
      )}
    >
      <div className="gesta-marco">
        <TarjetaGesta ref={ref} estado={estado} />
      </div>
      <p className="texto-suave gesta-nota">
        {t('Se comparte como imagen: exactamente lo que ves, nada más.', 'Shared as an image: exactly what you see, nothing more.')}
      </p>
    </Modal>
  )
}
