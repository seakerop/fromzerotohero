import { useState } from 'react'
import Avatar, { estacionDeMes, MOMENTOS_ARBOL, proximoMomento } from '../../components/Avatar.jsx'
import BarraXP from '../../components/BarraXP.jsx'
import Modal from '../../components/Modal.jsx'
import { diasCamino, etapaArbol, nivelDesdeXp } from '../../engine/motor.js'
import { descEtapaArbol, momentoTexto, nombreEtapa, nombreEtapaArbol } from '../../i18n/catalogo.js'
import { fmtNum, textoNivel } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

const ESTACIONES = {
  primavera: ['primavera', 'spring'],
  verano: ['verano', 'summer'],
  otono: ['otoño', 'autumn'],
  invierno: ['invierno', 'winter'],
}

function FichaArbol({ dias, onCerrar }) {
  const etapa = etapaArbol(dias)
  const proximo = proximoMomento(dias)
  const estacion = t(...ESTACIONES[estacionDeMes(new Date().getMonth() + 1)])
  return (
    <Modal titulo={t('Tu árbol', 'Your tree')} abierto onCerrar={onCerrar}>
      <div className="ficha-arbol">
        <Avatar dias={dias} tam={170} />
        <div>
          <div className="ficha-etapa">{nombreEtapaArbol(etapa)}</div>
          <p className="ficha-lema">«{descEtapaArbol(etapa)}»</p>
        </div>
        <p className="texto-suave ficha-datos">
          {t(`Día ${dias} del camino`, `Day ${dias} of the path`)}
          {proximo && t(` · próximo brote: día ${proximo.dia}`, ` · next bud: day ${proximo.dia}`)}
          <br />
          {t(`Es ${estacion}, y se le nota.`, `It is ${estacion}, and it shows.`)}
        </p>
        <p className="texto-suave ficha-como">
          {t(
            'Crece un paso cada día que entrenas, caminas o apuntas algo. Uno por día, sin atajos, y nunca retrocede: si faltas, te espera.',
            'It grows one step every day you train, walk or log something. One per day, no shortcuts, and it never recedes: if you are away, it waits.'
          )}
        </p>
        <h3 className="titulo-seccion">{t('Crónica', 'Chronicle')}</h3>
        <ul className="ficha-cronica">
          {MOMENTOS_ARBOL.map((m) => (
            <li key={m.dia} className={m.dia <= dias ? 'hecho' : undefined}>
              <span>{m.dia <= dias ? '✓' : '·'} {momentoTexto(m).etiqueta}</span>
              <span>{t(`día ${m.dia}`, `day ${m.dia}`)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  )
}

export default function Cabecera({ estado }) {
  const [ficha, setFicha] = useState(false)
  const nv = nivelDesdeXp(estado.progreso.xp)
  const dias = diasCamino(estado)
  return (
    <section className="panel panel-acento-oro home-carta">
      <button type="button" className="home-avatar" onClick={() => setFicha(true)} aria-label={t('Ver tu árbol', 'See your tree')}>
        <Avatar dias={dias} tam={104} />
      </button>
      <div className="home-carta-info">
        <h1 className="home-apodo">{estado.perfil.apodo}</h1>
        <p className="home-etapa">{nombreEtapa(nv.etapa)} · {textoNivel(nv)}</p>
        <BarraXP progreso={nv.progreso} etiqueta={`${fmtNum(nv.xpEnNivel)} / ${fmtNum(nv.xpParaSubir)} XP`} />
        <p className="texto-suave home-arbol">
          {nombreEtapaArbol(etapaArbol(dias))} · {t(`día ${dias}`, `day ${dias}`)}
        </p>
      </div>
      {ficha && <FichaArbol dias={dias} onCerrar={() => setFicha(false)} />}
    </section>
  )
}
