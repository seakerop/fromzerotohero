import Stepper from './Stepper.jsx'
import { pasoDePeso } from '../engine/sesion.js'
import { t } from '../i18n/idioma.js'

// Qué se ajusta en una serie según cómo se mida el ejercicio.
const CANTIDAD = {
  peso_reps: { unidad: 'reps', min: 1, max: 100 },
  reps: { unidad: 'reps', min: 1, max: 500 },
  segundos: { unidad: 's', paso: 5, min: 5, max: 3600 },
  tiempo: { unidad: 'min', min: 1, max: 600 },
}

export function MandoCantidad({ medida, valor, onCambiar, grande }) {
  const etiqueta = {
    segundos: t('Segundos', 'Seconds'),
    tiempo: t('Minutos', 'Minutes'),
  }[medida] || t('Repeticiones', 'Reps')
  return <Stepper {...CANTIDAD[medida]} etiqueta={etiqueta} valor={valor} onCambiar={onCambiar} grande={grande} />
}

export function MandoPeso({ ejercicio, valor, onCambiar, grande }) {
  return (
    <Stepper
      etiqueta={t('Peso', 'Weight')}
      unidad="kg"
      paso={pasoDePeso(ejercicio.equipo)}
      min={0}
      max={500}
      valor={valor}
      onCambiar={onCambiar}
      grande={grande}
    />
  )
}

export default function MandosSerie({ ejercicio, serie, onCambiar, grande }) {
  return (
    <div className="mandos">
      {ejercicio.medida === 'peso_reps' && (
        <MandoPeso ejercicio={ejercicio} valor={serie.pesoKg} onCambiar={(pesoKg) => onCambiar({ pesoKg })} grande={grande} />
      )}
      <MandoCantidad medida={ejercicio.medida} valor={serie.reps} onCambiar={(reps) => onCambiar({ reps })} grande={grande} />
    </div>
  )
}
