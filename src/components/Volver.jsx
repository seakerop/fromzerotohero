import { IconoVolver } from './Iconos.jsx'

export default function Volver({ a, alPulsar }) {
  return (
    <button type="button" className="btn btn-fantasma volver" onClick={alPulsar}>
      <IconoVolver tam={18} /> {a}
    </button>
  )
}
