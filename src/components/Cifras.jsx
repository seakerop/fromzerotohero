// Tres números en fila con su nombre debajo: [[cifra, de qué], …].
export default function Cifras({ datos }) {
  return (
    <div className="cifras">
      {datos.map(([cifra, deQue]) => (
        <div key={deQue} className="panel">
          <strong>{cifra}</strong>
          <span className="texto-suave">{deQue}</span>
        </div>
      ))}
    </div>
  )
}
