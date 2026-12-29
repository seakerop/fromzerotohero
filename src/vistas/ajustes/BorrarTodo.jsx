import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { borrarTodo } from '../../db/db.js'
import { t } from '../../i18n/idioma.js'

export default function BorrarTodo({ avisar, copia, onCerrar }) {
  const [texto, setTexto] = useState('')
  const palabra = t('BORRAR', 'DELETE')

  async function borrar(ev) {
    ev.preventDefault()
    if (texto.trim().toUpperCase() !== palabra) return
    try {
      await borrarTodo()
      window.location.reload()
    } catch (error) {
      console.error(error)
      avisar(t('No se ha podido borrar. Cierra la app del todo y vuelve a probar.', 'It could not be deleted. Close the app completely and try again.'), 'error')
    }
  }

  return (
    <Modal titulo={t('Borrar todos mis datos', 'Delete all my data')} abierto onCerrar={onCerrar}>
      <form className="aju-form" onSubmit={borrar}>
        <p>
          {t(
            'Se borran de este dispositivo tus entrenos, tus medidas, tus fotos y tu personaje. No se puede deshacer.',
            'Your workouts, measurements, photos and character are deleted from this device. It cannot be undone.'
          )}
        </p>
        <button type="button" className="btn" onClick={copia.guardar}>{copia.texto(t('Guardar antes una copia', 'Save a backup first'))}</button>
        <label>
          <span className="etiqueta">{t(`Escribe ${palabra} para confirmar`, `Type ${palabra} to confirm`)}</span>
          <input
            className="input"
            type="text"
            autoCapitalize="characters"
            autoComplete="off"
            value={texto}
            onChange={(ev) => setTexto(ev.target.value)}
          />
        </label>
        <button type="submit" className="btn btn-peligro btn-grande" disabled={texto.trim().toUpperCase() !== palabra}>
          {t('Borrar para siempre', 'Delete forever')}
        </button>
      </form>
    </Modal>
  )
}
