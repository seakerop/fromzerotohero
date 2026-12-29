import { IconoBajar, IconoQuitar, IconoSubir } from './Iconos.jsx'
import { t } from '../i18n/idioma.js'

// Subir, bajar y quitar un elemento de una lista.
export default function Ordenar({ que, i, total, alMover, alQuitar }) {
  return (
    <span className="ordenar">
      <button type="button" disabled={i === 0} onClick={() => alMover(-1)} aria-label={t(`Subir ${que}`, `Move ${que} up`)}>
        <IconoSubir tam={18} />
      </button>
      <button type="button" disabled={i === total - 1} onClick={() => alMover(1)} aria-label={t(`Bajar ${que}`, `Move ${que} down`)}>
        <IconoBajar tam={18} />
      </button>
      <button type="button" className="ordenar-quitar" onClick={alQuitar} aria-label={t(`Quitar ${que}`, `Remove ${que}`)}>
        <IconoQuitar tam={18} />
      </button>
    </span>
  )
}
