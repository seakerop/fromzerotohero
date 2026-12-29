import { useState } from 'react'
import GraficaLinea from '../../components/GraficaLinea.jsx'
import Modal from '../../components/Modal.jsx'
import Opciones from '../../components/Opciones.jsx'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { leerCm } from '../../engine/medidas.js'
import { borrarRegistro, reponerRegistro } from '../../engine/motor.js'
import { fmtNum, unir } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'
import Apuntes from './Apuntes.jsx'

const MEDIDAS = [
  ['cinturaCm', () => t('Cintura', 'Waist')],
  ['pechoCm', () => t('Pecho', 'Chest')],
  ['brazoCm', () => t('Brazo', 'Arm')],
  ['musloCm', () => t('Muslo', 'Thigh')],
  ['caderaCm', () => t('Cadera', 'Hips')],
]

function Formulario({ ultimas, alGuardar, onCerrar }) {
  const [textos, setTextos] = useState({})
  const [mal, setMal] = useState(null)
  const escrito = Object.values(textos).some((x) => x.trim())

  function guardar(ev) {
    ev.preventDefault()
    const medidas = {}
    for (const [campo] of MEDIDAS) {
      const texto = (textos[campo] || '').trim()
      medidas[campo] = texto ? leerCm(texto) : null
      if (texto && medidas[campo] === null) {
        setMal(campo)
        return
      }
    }
    alGuardar(medidas)
  }

  return (
    <Modal titulo={t('Apuntar medidas', 'Log measurements')} abierto conservar={escrito} onCerrar={onCerrar}>
      <form className="medidas-form" onSubmit={guardar}>
        <p className="texto-suave">{t('En centímetros. Rellena solo las que quieras seguir.', 'In centimetres. Fill in only the ones you want to follow.')}</p>
        {MEDIDAS.map(([campo, nombre]) => (
          <label key={campo}>
            <span>{nombre()}</span>
            <input
              className="input"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={mal === campo}
              placeholder={ultimas[campo] ? fmtNum(ultimas[campo]) : ''}
              value={textos[campo] || ''}
              onChange={(ev) => { setMal(null); setTextos({ ...textos, [campo]: ev.target.value }) }}
            />
          </label>
        ))}
        {mal && <p className="medidas-mal">{t('Revisa la medida marcada: tiene que ser un número en centímetros.', 'Check the highlighted one: it must be a number in centimetres.')}</p>}
        <button type="submit" className="btn btn-primario btn-grande" disabled={!escrito}>
          {t('Guardar', 'Save')}
        </button>
      </form>
    </Modal>
  )
}

export default function Medidas({ estado, actualizarEstado, aplicarEvento, avisar }) {
  const [elegida, setElegida] = useState(null)
  const [modal, setModal] = useState(null) // 'apuntar' | 'ver'
  const { medidas } = estado.cuerpo

  const conDatos = MEDIDAS.filter(([campo]) => medidas.some((m) => m[campo] != null))
  // La elegida puede haberse quedado sin datos al quitar un registro.
  const campo = conDatos.some(([c]) => c === elegida) ? elegida : conDatos[0]?.[0]
  const puntos = medidas.filter((m) => m[campo] != null).map((m) => ({ x: m.fecha, y: m[campo] }))
  const ultimas = Object.assign({}, ...medidas.map((m) => Object.fromEntries(Object.entries(m).filter(([, v]) => v != null))))
  const ultimo = puntos[puntos.length - 1]

  function guardar(nuevas) {
    const hoy = claveDia()
    // Apuntar otra vez el mismo día completa lo que ya había, no lo pisa.
    const deHoy = medidas.find((m) => m.fecha === hoy) || {}
    const juntas = Object.fromEntries(MEDIDAS.map(([c]) => [c, nuevas[c] ?? deHoy[c] ?? null]))
    const resultados = aplicarEvento({ tipo: 'medidas', fecha: hoy, medidas: juntas })
    if (resultados.length === 0) avisar(t('Medidas guardadas', 'Measurements saved'))
    setModal(null)
  }

  function quitar(fecha) {
    const antes = medidas.find((m) => m.fecha === fecha)
    actualizarEstado((e) => borrarRegistro(e, 'medidas', fecha))
    avisar(t(`Quitadas las medidas del ${formatearFecha(fecha)}`, `Measurements from ${formatearFecha(fecha)} removed`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => actualizarEstado((e) => reponerRegistro(e, 'medidas', antes)),
    })
  }

  return (
    <>
      <h2 className="titulo-seccion">{t('Medidas', 'Measurements')}</h2>
      <section className="panel">
        {conDatos.length > 0 ? (
          <>
            <Opciones
              enFila
              etiqueta={t('Medidas', 'Measurements')}
              opciones={conDatos.map(([c, nombre]) => [c, nombre()])}
              valor={campo}
              onCambiar={setElegida}
            />
            <p className="cuerpo-dato">
              <strong>{fmtNum(ultimo.y)} cm</strong>
              <span className="texto-suave">{formatearFecha(ultimo.x)}</span>
            </p>
            <GraficaLinea unidad="cm" alto={160} series={[{ nombre: MEDIDAS.find(([c]) => c === campo)[1](), color: 'var(--acero-claro)', puntos }]} />
          </>
        ) : (
          <p className="texto-suave">
            {t(
              'Una cinta métrica cuenta cosas que la báscula no ve. Con una vez al mes basta.',
              'A tape measure tells you things the scale cannot see. Once a month is plenty.'
            )}
          </p>
        )}
        <button type="button" className="btn rut-boton-ancho" onClick={() => setModal('apuntar')}>{t('Apuntar medidas', 'Log measurements')}</button>
        {medidas.length > 0 && (
          <button type="button" className="btn btn-fantasma cuerpo-ver" onClick={() => setModal('ver')}>{t('Ver lo apuntado', 'See what is logged')}</button>
        )}
      </section>
      {modal === 'apuntar' && <Formulario ultimas={ultimas} alGuardar={guardar} onCerrar={() => setModal(null)} />}
      {modal === 'ver' && (
        <Apuntes
          titulo={t('Tus medidas', 'Your measurements')}
          registros={medidas.map((m) => ({
            fecha: m.fecha,
            texto: unir(MEDIDAS.filter(([c]) => m[c] != null).map(([c, nombre]) => `${nombre()}\u00a0${fmtNum(m[c])}`)),
          }))}
          alQuitar={quitar}
          onCerrar={() => setModal(null)}
        />
      )}
    </>
  )
}
