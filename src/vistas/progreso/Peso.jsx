import { useState } from 'react'
import GraficaLinea from '../../components/GraficaLinea.jsx'
import Opciones from '../../components/Opciones.jsx'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { leerKg } from '../../engine/medidas.js'
import { borrarRegistro, reponerRegistro } from '../../engine/motor.js'
import { pesosConMedia, VENTANAS_PESO, ventanaPesoDe } from '../../engine/pesoMedia.js'
import { fmtKg, fmtNum } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'
import Apuntes from './Apuntes.jsx'

export default function Peso({ estado, actualizarEstado, aplicarEvento, avisar }) {
  const [texto, setTexto] = useState('')
  const [verApuntes, setVerApuntes] = useState(false)
  const dias = ventanaPesoDe(estado)
  const datos = pesosConMedia(estado)
  const conMedia = datos.filter((d) => d.media !== null)
  const ultimo = datos[datos.length - 1]

  function guardar(ev) {
    ev.preventDefault()
    const kg = leerKg(texto)
    if (kg === null) {
      avisar(t('Escribe tu peso en kilos', 'Type your weight in kilos'), 'error')
      return
    }
    if (aplicarEvento({ tipo: 'peso', fecha: claveDia(), kg }).length === 0) avisar(t('Peso guardado', 'Weight saved'))
    setTexto('')
  }

  function quitar(fecha) {
    const antes = estado.cuerpo.pesos.find((p) => p.fecha === fecha)
    actualizarEstado((e) => borrarRegistro(e, 'pesos', fecha))
    avisar(t(`Quitado el peso del ${formatearFecha(fecha)}`, `Weight from ${formatearFecha(fecha)} removed`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => actualizarEstado((e) => reponerRegistro(e, 'pesos', antes)),
    })
  }

  return (
    <>
      <h2 className="titulo-seccion">{t('Peso', 'Weight')}</h2>
      <section className="panel">
        {ultimo ? (
          <>
            <p className="cuerpo-dato">
              <strong>{fmtKg(ultimo.media ?? ultimo.kg)}</strong>
              <span className="texto-suave">
                {ultimo.media !== null
                  ? t(`media de los últimos ${dias} días`, `average of the last ${dias} days`)
                  : formatearFecha(ultimo.fecha)}
              </span>
            </p>
            <GraficaLinea
              unidad="kg"
              alto={190}
              series={[
                { nombre: t('Cada día', 'Each day'), color: 'var(--texto-suave)', fino: true, puntos: datos.map((d) => ({ x: d.fecha, y: d.kg })) },
                { nombre: t(`Media de ${dias} días`, `${dias}-day average`), color: 'var(--oro)', puntos: conMedia.map((d) => ({ x: d.fecha, y: d.media })) },
              ]}
            />
            <div className="ventanas">
              <span className="texto-suave">{t('Media de', 'Average of')}</span>
              <Opciones
                etiqueta={t('Días que cuenta la media', 'Days in the average')}
                opciones={VENTANAS_PESO.map((v) => [v, t(`${v} días`, `${v} days`)])}
                valor={dias}
                onCambiar={(ventanaPesoDias) => actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, ventanaPesoDias } }))}
              />
            </div>
            <p className="texto-suave nota">
              {t(
                'El peso baila de un día para otro; la media enseña hacia dónde va. Cuantos más días, más tranquila la línea. Es solo información: subir o bajar no da ni quita nada.',
                'Weight wobbles from day to day; the average shows where it is heading. The more days, the calmer the line. It is only information: going up or down earns and costs nothing.'
              )}
            </p>
          </>
        ) : (
          <p className="texto-suave">
            {t(
              'Si te interesa seguirlo, apúntalo cuando quieras y aquí saldrá su gráfica. Es solo información: subir o bajar no da ni quita nada.',
              'If you care to follow it, log it whenever you like and its chart will show here. It is only information: going up or down earns and costs nothing.'
            )}
          </p>
        )}
        <form className="fila cuerpo-form" onSubmit={guardar}>
          <input
            className="input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            placeholder={ultimo ? fmtNum(ultimo.kg) : t('70,5', '70.5')}
            aria-label={t('Peso de hoy en kilos', "Today's weight in kilos")}
            value={texto}
            onChange={(ev) => setTexto(ev.target.value)}
          />
          <button type="submit" className="btn" disabled={!texto.trim()}>{t('Apuntar hoy', 'Log today')}</button>
        </form>
        {datos.length > 0 && (
          <button type="button" className="btn btn-fantasma cuerpo-ver" onClick={() => setVerApuntes(true)}>
            {t('Ver lo apuntado', 'See what is logged')}
          </button>
        )}
      </section>
      {verApuntes && (
        <Apuntes
          titulo={t('Tus pesos', 'Your weights')}
          registros={datos.map((d) => ({ fecha: d.fecha, texto: fmtKg(d.kg) }))}
          alQuitar={quitar}
          onCerrar={() => setVerApuntes(false)}
        />
      )}
    </>
  )
}
