import { t } from '../i18n/idioma.js'

// Un mensaje dentro de la página, con sus botones si los tiene.
// acciones: [{ texto, alPulsar }], la primera es la principal.
export default function TarjetaAviso({ icono, children, acciones = [], onCerrar }) {
  return (
    <section className="taviso">
      <span className="taviso-icono" aria-hidden="true">{icono}</span>
      <div className="taviso-cuerpo">
        {children}
        {acciones.length > 0 && (
          <div className="taviso-acciones">
            {acciones.map(({ texto, alPulsar }, i) => (
              <button key={texto} type="button" className={i === 0 ? 'btn' : 'btn btn-fantasma'} onClick={alPulsar}>
                {texto}
              </button>
            ))}
          </div>
        )}
      </div>
      {onCerrar && (
        <button type="button" className="taviso-cerrar" onClick={onCerrar} aria-label={t('Cerrar', 'Close')}>✕</button>
      )}
    </section>
  )
}
