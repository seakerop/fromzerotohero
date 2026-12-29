import { Component, useState } from 'react'
import { aplicarCopia, copiaDeEmergencia } from '../db/copia.js'
import { t } from '../i18n/idioma.js'
import { ponerVersionNueva, usePwa } from '../pwa.js'
import ElegirCopia from './ElegirCopia.jsx'

// Si algo se rompe al pintar, en vez de una pantalla en blanco: qué ha
// pasado, que los datos siguen ahí y cómo seguir. `total`: no funciona nada
// más, así que desde aquí también se puede recuperar una copia.
export function PantallaDeFallo({ titulo, texto, onReintentar, total = false }) {
  const [nota, setNota] = useState(null)
  const { versionNueva } = usePwa() // puede que el fallo ya esté arreglado

  async function guardarCopia() {
    const resultado = await copiaDeEmergencia().catch(() => 'fallo')
    setNota({
      guardada: t('Copia guardada, sin las fotos. Ponla en un sitio seguro.', 'Backup saved, without the photos. Keep it somewhere safe.'),
      pendiente: t('Ya está lista: toca otra vez.', 'It is ready: tap again.'),
      vacia: t('No hay nada guardado en este dispositivo.', 'There is nothing saved on this device.'),
      fallo: t('No se ha podido leer lo que hay guardado. Cierra la app del todo y vuelve a probar.', 'What is saved could not be read. Close the app completely and try again.'),
    }[resultado] || null)
  }

  async function usarCopia(copia) {
    try {
      await aplicarCopia(copia)
      window.location.reload()
    } catch (error) {
      console.error(error)
      setNota(t('No se ha podido recuperar la copia.', 'The backup could not be restored.'))
    }
  }

  return (
    <div className="fallo">
      <div className="fallo-icono" aria-hidden="true">🛠️</div>
      <h1 className="fallo-titulo">{titulo}</h1>
      <p className="texto-suave">{texto}</p>
      <button type="button" className="btn btn-primario btn-grande" onClick={versionNueva ? ponerVersionNueva : onReintentar}>
        {versionNueva ? t('Poner la versión nueva', 'Switch to the new version') : t('Volver a intentarlo', 'Try again')}
      </button>
      <button type="button" className="btn" onClick={guardarCopia}>
        {t('Guardar una copia de mis datos', 'Save a copy of my data')}
      </button>
      {total && (
        <ElegirCopia className="btn btn-fantasma" alElegir={usarCopia} avisar={setNota}>{t('Recuperar una copia', 'Restore a backup')}</ElegirCopia>
      )}
      <p role="status">{nota}</p>
    </div>
  )
}

export default class LimiteError extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <PantallaDeFallo
        total={this.props.total}
        titulo={t('Esta pantalla se ha atascado', 'This screen got stuck')}
        texto={t(
          'Es un fallo de la app, no tuyo. Tus datos siguen guardados en este dispositivo.',
          'It is a bug in the app, not something you did. Your data is still saved on this device.'
        )}
        onReintentar={() => {
          this.setState({ error: null })
          if (this.props.onReintentar) this.props.onReintentar()
        }}
      />
    )
  }
}
