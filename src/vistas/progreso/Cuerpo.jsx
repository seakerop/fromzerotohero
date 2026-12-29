import Fotos from './Fotos.jsx'
import Medidas from './Medidas.jsx'
import Peso from './Peso.jsx'

export default function Cuerpo(props) {
  return (
    <>
      <Peso {...props} />
      <Medidas {...props} />
      <Fotos {...props} />
    </>
  )
}
