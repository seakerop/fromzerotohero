// Una sección que aún no tiene nada que enseñar: qué saldrá aquí y, si ayuda,
// un botón para empezar.
export default function Vacio({ titulo, children, accion }) {
  return (
    <section className="panel vacio">
      <p><strong>{titulo}</strong></p>
      <p className="texto-suave">{children}</p>
      {accion && <button type="button" className="btn btn-primario" onClick={accion.alPulsar}>{accion.texto}</button>}
    </section>
  )
}
