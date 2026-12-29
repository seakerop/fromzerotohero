import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { t } from '../../i18n/idioma.js'

export default function Nombre({ estado, actualizarEstado, onCerrar }) {
  const [texto, setTexto] = useState(estado.perfil.apodo)

  function guardar(ev) {
    ev.preventDefault()
    const apodo = texto.trim()
    if (!apodo) return
    actualizarEstado((e) => ({ ...e, perfil: { ...e.perfil, apodo } }))
    onCerrar()
  }

  return (
    <Modal titulo={t('Tu nombre', 'Your name')} abierto onCerrar={onCerrar}>
      <form className="aju-form" onSubmit={guardar}>
        <input
          className="input"
          type="text"
          maxLength={20}
          autoComplete="off"
          enterKeyHint="done"
          aria-label={t('Tu nombre', 'Your name')}
          value={texto}
          onChange={(ev) => setTexto(ev.target.value)}
        />
        <button type="submit" className="btn btn-primario btn-grande" disabled={!texto.trim()}>{t('Guardar', 'Save')}</button>
      </form>
    </Modal>
  )
}
