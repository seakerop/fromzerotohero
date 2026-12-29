import { useState } from 'react'
import Modal from '../../components/Modal.jsx'
import { LOGROS } from '../../data/logros.js'
import { formatearFecha } from '../../engine/fechas.js'
import { cuentaDeLogro } from '../../engine/logros.js'
import { descLogro, nombreLogro } from '../../i18n/catalogo.js'
import { fmtNum } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

const MAS_CERCA = 3

function Sello({ logro, conseguido }) {
  return <span className={conseguido ? 'sello sello-si' : 'sello'} aria-hidden="true">{logro.icono}</span>
}

function Cuenta({ logro, cuenta }) {
  return (
    <>
      {cuenta && <span className="meta-barra"><span style={{ width: `${(cuenta.llevas / cuenta.meta) * 100}%` }} /></span>}
      <span className="logro-cuenta">
        {cuenta && <span className="texto-suave">{fmtNum(cuenta.llevas)} / {fmtNum(cuenta.meta)}</span>}
        <span className="logro-xp">+{logro.xp} XP</span>
      </span>
    </>
  )
}

function Medallas({ titulo, logros, fechas, alAbrir }) {
  if (logros.length === 0) return null
  return (
    <>
      <h2 className="titulo-seccion">{titulo}</h2>
      <ul className="panel medallas">
        {logros.map((logro) => (
          <li key={logro.id}>
            <button type="button" className={fechas[logro.id] ? 'medalla' : 'medalla texto-suave'} onClick={() => alAbrir(logro)}>
              <Sello logro={logro} conseguido={Boolean(fechas[logro.id])} />
              {nombreLogro(logro)}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function Logros({ estado }) {
  const [abierto, setAbierto] = useState(null)
  const fechas = estado.progreso.logros
  const conseguidos = LOGROS.filter((l) => fechas[l.id]).sort((a, b) => fechas[b.id].localeCompare(fechas[a.id]))
  const pendientes = LOGROS.filter((l) => !fechas[l.id])
  const cerca = pendientes
    .map((logro) => ({ logro, cuenta: cuentaDeLogro(estado, logro.id) }))
    .filter(({ cuenta }) => cuenta && cuenta.llevas > 0)
    .sort((a, b) => b.cuenta.llevas / b.cuenta.meta - a.cuenta.llevas / a.cuenta.meta)
    .slice(0, MAS_CERCA)

  return (
    <>
      <section className="panel panel-acento-oro logros-resumen">
        <p><strong>{conseguidos.length}</strong> <span className="texto-suave">{t('de', 'of')} {LOGROS.length} {t('logros', 'achievements')}</span></p>
        <span className="meta-barra"><span style={{ width: `${(conseguidos.length / LOGROS.length) * 100}%` }} /></span>
      </section>

      {cerca.length > 0 && (
        <>
          <h2 className="titulo-seccion">{t('Los que tienes más cerca', 'The closest ones')}</h2>
          <ul className="panel logros-cerca">
            {cerca.map(({ logro, cuenta }) => (
              <li key={logro.id}>
                <Sello logro={logro} />
                <div>
                  <strong>{nombreLogro(logro)}</strong>
                  <p className="texto-suave">{descLogro(logro)}</p>
                  <Cuenta logro={logro} cuenta={cuenta} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <Medallas titulo={t('Conseguidos', 'Earned')} logros={conseguidos} fechas={fechas} alAbrir={setAbierto} />
      <Medallas
        titulo={t('Por conseguir', 'Still ahead')}
        logros={pendientes.filter((logro) => !cerca.some((c) => c.logro === logro))}
        fechas={fechas}
        alAbrir={setAbierto}
      />

      {abierto && (
        <Modal titulo={nombreLogro(abierto)} abierto onCerrar={() => setAbierto(null)}>
          <div className="logro-ficha">
            <Sello logro={abierto} conseguido={Boolean(fechas[abierto.id])} />
            <p>{descLogro(abierto)}</p>
            {fechas[abierto.id]
              ? <p className="logro-xp">{t(`Conseguido el ${formatearFecha(fechas[abierto.id])}`, `Earned on ${formatearFecha(fechas[abierto.id])}`)}</p>
              : <Cuenta logro={abierto} cuenta={cuentaDeLogro(estado, abierto.id)} />}
          </div>
        </Modal>
      )}
    </>
  )
}
