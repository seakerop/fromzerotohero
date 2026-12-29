import { useState } from 'react'
import { IconoPasos, IconoPeso, IconoReloj } from '../../components/Iconos.jsx'
import Modal from '../../components/Modal.jsx'
import { claveDia, formatearFecha, sumarDias } from '../../engine/fechas.js'
import { leerKg, leerPasos } from '../../engine/medidas.js'
import { metaPasosDe } from '../../engine/motor.js'
import { pesosConMedia, ventanaPesoDe } from '../../engine/pesoMedia.js'
import { fmtKg, fmtNum } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

// Un dato del día: lo apuntado y, si falta o quieres cambiarlo, dónde escribirlo.
function Dato({ Icono, titulo, guardado, ejemplo, teclado, leer, error, alGuardar, avisar, children }) {
  const [texto, setTexto] = useState('')
  const [cambiando, setCambiando] = useState(false)
  const escribiendo = guardado === null || cambiando

  function guardar(ev) {
    ev.preventDefault()
    const valor = leer(texto)
    if (valor === null) {
      avisar(error, 'error')
      return
    }
    alGuardar(valor)
    setTexto('')
    setCambiando(false)
  }

  return (
    <form className="panel dato" onSubmit={guardar}>
      <div className="dato-titulo"><Icono tam={19} /> {titulo}</div>
      {guardado !== null && <div className="dato-valor">{guardado}</div>}
      {children}
      {escribiendo ? (
        <>
          <input
            className="input"
            type="text"
            inputMode={teclado}
            autoComplete="off"
            enterKeyHint="done"
            autoFocus={cambiando}
            placeholder={ejemplo}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            aria-label={titulo}
          />
          <button type="submit" className="btn" disabled={!texto.trim()}>{t('Guardar', 'Save')}</button>
        </>
      ) : (
        <button type="button" className="btn btn-fantasma" onClick={() => setCambiando(true)}>{t('Cambiar', 'Change')}</button>
      )}
    </form>
  )
}

function BarraPasos({ pasos, meta }) {
  const llena = pasos >= meta
  return (
    <div>
      <div className={llena ? 'pasos-barra pasos-barra-llena' : 'pasos-barra'}>
        <div className="pasos-barra-relleno" style={{ width: `${Math.min(100, (pasos / meta) * 100)}%` }} />
        {[25, 50, 75].map((x) => <span key={x} className="pasos-marca" style={{ left: `${x}%` }} />)}
      </div>
      <div className="texto-suave pasos-meta">
        {llena ? t('Meta del día cumplida', 'Daily goal met') : t(`meta: ${fmtNum(meta)}`, `goal: ${fmtNum(meta)}`)}
      </div>
    </div>
  )
}

function DatosDelDia({ estado, fecha, aplicarEvento, avisar }) {
  const pasos = estado.pasos.find((p) => p.fecha === fecha)
  const peso = estado.cuerpo.pesos.find((p) => p.fecha === fecha)
  const ultimoPeso = estado.cuerpo.pesos[estado.cuerpo.pesos.length - 1]
  const dias = ventanaPesoDe(estado)
  const { media } = (peso && pesosConMedia(estado).find((p) => p.fecha === fecha)) || {}

  // Si no da XP (ya lo dio hoy) hay que confirmar de otra forma que ha ido.
  function apuntar(evento, texto) {
    const resultados = aplicarEvento({ fecha, ...evento })
    if (resultados.length === 0) avisar(texto)
  }

  return (
    <div className="grid-2 datos">
      <Dato
        Icono={IconoPasos}
        titulo={t('Pasos', 'Steps')}
        guardado={pasos ? fmtNum(pasos.pasos) : null}
        ejemplo={t('6.000', '6,000')}
        teclado="numeric"
        leer={leerPasos}
        error={t('Escribe un número de pasos', 'Type a number of steps')}
        alGuardar={(n) => apuntar({ tipo: 'pasos', pasos: n, fuente: 'manual' }, t('Pasos guardados', 'Steps saved'))}
        avisar={avisar}
      >
        <BarraPasos pasos={pasos ? pasos.pasos : 0} meta={metaPasosDe(estado)} />
      </Dato>
      <Dato
        Icono={IconoPeso}
        titulo={t('Peso', 'Weight')}
        guardado={peso ? fmtKg(peso.kg) : null}
        ejemplo={fmtNum(ultimoPeso ? ultimoPeso.kg : 70.5)}
        teclado="decimal"
        leer={leerKg}
        error={t('Escribe tu peso en kilos', 'Type your weight in kilos')}
        alGuardar={(kg) => apuntar({ tipo: 'peso', kg }, t('Peso guardado', 'Weight saved'))}
        avisar={avisar}
      >
        {media != null && (
          <p className="texto-suave dato-extra">{t(`media de ${dias} días:`, `${dias}-day average:`)} {fmtKg(media)}</p>
        )}
      </Dato>
    </div>
  )
}

export default function Registro({ estado, aplicarEvento, avisar, irA }) {
  const [deAyer, setDeAyer] = useState(false)
  const hoy = claveDia()
  const ayer = sumarDias(hoy, -1)
  return (
    <>
      <h2 className="titulo-seccion">{t('Registro de hoy', "Today's log")}</h2>
      <DatosDelDia estado={estado} fecha={hoy} aplicarEvento={aplicarEvento} avisar={avisar} />
      {estado.perfil.creadoEl !== hoy && (
        <button type="button" className="btn btn-fantasma rut-boton-ancho" onClick={() => setDeAyer(true)}>
          <IconoReloj tam={18} /> {t('¿Te faltó ayer? Apúntalo', 'Missed yesterday? Log it')}
        </button>
      )}
      {deAyer && (
        <Modal titulo={t(`Ayer, ${formatearFecha(ayer)}`, `Yesterday, ${formatearFecha(ayer)}`)} abierto onCerrar={() => setDeAyer(false)}>
          <DatosDelDia estado={estado} fecha={ayer} aplicarEvento={aplicarEvento} avisar={avisar} />
          <button type="button" className="btn rut-boton-ancho" onClick={() => { setDeAyer(false); irA('entreno', { deAyer: true }) }}>
            {t('Apuntar un entreno de ayer', "Log yesterday's workout")}
          </button>
        </Modal>
      )}
    </>
  )
}
