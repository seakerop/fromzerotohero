import Modal from './Modal.jsx'

// Lista de acciones sobre algo: [{ Icono, texto, alPulsar, peligro, apagada }].
export default function MenuAcciones({ titulo, acciones, onCerrar }) {
  return (
    <Modal titulo={titulo} abierto onCerrar={onCerrar}>
      <div className="menu">
        {acciones.map(({ Icono, texto, alPulsar, peligro, apagada }) => (
          <button
            key={texto}
            type="button"
            className={peligro ? 'menu-accion menu-peligro' : 'menu-accion'}
            disabled={apagada}
            onClick={alPulsar}
          >
            <Icono tam={20} /> {texto}
          </button>
        ))}
      </div>
    </Modal>
  )
}
