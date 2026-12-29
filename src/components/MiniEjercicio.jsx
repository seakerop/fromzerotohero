import { useState } from 'react'

// Miniatura del dibujo de un ejercicio: siempre visible allá donde aparezca
// uno, para reconocerlo a simple vista. Los que creas tú no tienen dibujo:
// llevan su inicial.
export default function MiniEjercicio({ id, chica = false }) {
  const [sinDibujo, setSinDibujo] = useState(null) // el id que falló
  return (
    <span className={chica ? 'mini-ej mini-ej-chica' : 'mini-ej'} aria-hidden="true">
      {sinDibujo === id
        ? <span className="mini-ej-inicial">{id[0]}</span>
        : <img src={`img/ejercicios/${id}.webp`} alt="" loading="lazy" onError={() => setSinDibujo(id)} />}
    </span>
  )
}

// Los ejercicios de un día en miniatura; si no caben, cuántos quedan.
export function TiraMinis({ ejercicios, max = 8 }) {
  const quedan = ejercicios.length - max
  return (
    <span className="tira-minis">
      {ejercicios.slice(0, quedan > 0 ? max - 1 : max).map((x) => (
        <MiniEjercicio key={x.ejercicioId} chica id={x.ejercicioId} />
      ))}
      {quedan > 0 && <span className="mini-ej mini-ej-chica mini-ej-resto">+{quedan + 1}</span>}
    </span>
  )
}
