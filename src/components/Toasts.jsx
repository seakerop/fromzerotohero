const ICONOS = {
  xp: '✨',
  pr: '🏆',
  logro: '🏅',
  nivel: '👑',
  racha: '🔥',
  error: '⚠️',
}

// Avisos breves arriba. Con `accion` llevan un botón («Deshacer»).
export default function Toasts({ lista, onAccion }) {
  if (lista.length === 0) return null
  return (
    <div className="toasts" role="status" aria-live="polite">
      {lista.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast-${toast.tipo}`}
          style={{ '--toast-dura': `${toast.duraMs}ms` }}
        >
          {ICONOS[toast.tipo] && <span className="toast-icono" aria-hidden="true">{ICONOS[toast.tipo]}</span>}
          <span className="toast-texto">{toast.texto}</span>
          {toast.accion && (
            <button type="button" className="toast-accion" onClick={() => onAccion(toast)}>
              {toast.accion.texto}
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
