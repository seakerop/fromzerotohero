import { leerCopia } from '../db/copia.js'
import { t } from '../i18n/idioma.js'

// Botón que abre el selector de ficheros y entrega la copia ya leída.
export default function ElegirCopia({ className, children, alElegir, avisar }) {
  async function leer(ev) {
    const [fichero] = ev.target.files
    ev.target.value = '' // para poder elegir otra vez el mismo
    if (!fichero) return
    try {
      alElegir(await leerCopia(fichero))
    } catch (error) {
      avisar(error.message || t('Ese fichero no es una copia de la app', 'That file is not a backup of the app'), 'error')
    }
  }
  return (
    <label className={`elegir-copia ${className}`}>
      {children}
      <input type="file" accept="application/json,.json" onChange={leer} />
    </label>
  )
}
