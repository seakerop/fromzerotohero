import { letrasSemana, nombresSemana } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'

// Los siete días en una fila. dias: [1…7], con el lunes como 1.
export default function ElegirDias({ dias, onCambiar }) {
  const nombres = nombresSemana()
  return (
    <div className="elegir-dias" role="group" aria-label={t('Días de entreno', 'Training days')}>
      {letrasSemana().map((letra, i) => {
        const dia = i + 1
        const activo = dias.includes(dia)
        return (
          <button
            key={dia}
            type="button"
            className={activo ? 'chip chip-activo' : 'chip'}
            aria-pressed={activo}
            aria-label={nombres[i]}
            onClick={() => onCambiar(activo ? dias.filter((d) => d !== dia) : [...dias, dia].sort((a, b) => a - b))}
          >
            {letra}
          </button>
        )
      })}
    </div>
  )
}
