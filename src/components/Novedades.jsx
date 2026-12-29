import Modal from './Modal.jsx'
import { NOVEDADES } from '../data/novedades.js'
import { unir } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'
import { nombreLogro } from '../i18n/catalogo.js'

// Se enseña una vez tras actualizar. Si la revisión ha reconocido logros que
// ya se merecían, se dice aquí y no con una ristra de avisos.
export default function Novedades({ logros, onCerrar }) {
  return (
    <Modal
      titulo={t('Novedades', "What's new")}
      abierto
      onCerrar={onCerrar}
      pie={<button type="button" className="btn btn-primario" onClick={onCerrar}>{t('Entendido', 'Got it')}</button>}
    >
      <ul className="novedades">
        {NOVEDADES.puntos.map((p) => {
          const [titulo, texto] = t(p.es, p.en)
          return (
            <li key={p.icono}>
              <span className="novedades-icono" aria-hidden="true">{p.icono}</span>
              <span>
                <strong>{titulo}</strong>
                <span className="texto-suave">{texto}</span>
              </span>
            </li>
          )
        })}
        {logros.length > 0 && (
          <li>
            <span className="novedades-icono" aria-hidden="true">🏅</span>
            <span>
              <strong>
                {logros.length === 1
                  ? t('Tenías un logro pendiente', 'You had an achievement pending')
                  : t(`Tenías ${logros.length} logros pendientes`, `You had ${logros.length} achievements pending`)}
              </strong>
              <span className="texto-suave">
                {t('Unos son nuevos y otros no se podían conseguir por un fallo nuestro. Ya cuentan: ', 'Some are new and others could not be earned because of a bug on our side. They count now: ')}
                {unir(logros.map((l) => nombreLogro(l)))}.
              </span>
            </span>
          </li>
        )}
      </ul>
    </Modal>
  )
}
