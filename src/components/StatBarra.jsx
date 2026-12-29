// Atributo de 5 a 99. `valor` puede llevar decimales: el número se enseña
// entero, pero la barra se mueve en cada entreno.
export default function StatBarra({ nombre, Icono, valor, tono }) {
  return (
    <div className={`statbarra statbarra-${tono}`}>
      <div className="statbarra-cab">
        <Icono tam={18} />
        <span>{nombre}</span>
        <span className="statbarra-valor">{Math.floor(valor)}</span>
      </div>
      <div className="statbarra-pista">
        <div className="statbarra-relleno" style={{ width: `${(valor / 99) * 100}%` }} />
      </div>
    </div>
  )
}
