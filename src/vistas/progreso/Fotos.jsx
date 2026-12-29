import { useEffect, useState } from 'react'
import Confirmar from '../../components/Confirmar.jsx'
import Modal from '../../components/Modal.jsx'
import Opciones from '../../components/Opciones.jsx'
import { borrarFoto, cargarFoto, guardarFoto } from '../../db/fotos.js'
import { encogerFoto } from '../../encogerFoto.js'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import { t } from '../../i18n/idioma.js'

const POSTURAS = [
  ['frente', () => t('De frente', 'Front')],
  ['lado', () => t('De lado', 'Side')],
  ['espalda', () => t('De espaldas', 'Back')],
]
const DE_ENTRADA = 9

// Una foto guardada en el dispositivo.
function Foto({ foto, className }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let viva = true
    let creada = null
    cargarFoto(foto.id).then((blob) => {
      if (!viva || !blob) return
      creada = URL.createObjectURL(blob)
      setUrl(creada)
    }).catch(() => {}) // se queda el hueco
    return () => {
      viva = false
      if (creada) URL.revokeObjectURL(creada)
    }
  }, [foto.id])
  if (!url) return <span className={`${className} foto-hueco`} />
  return <img className={className} src={url} alt={t(`Foto del ${formatearFecha(foto.fecha)}`, `Photo from ${formatearFecha(foto.fecha)}`)} />
}

// Dos fotos de la misma postura, lado a lado: la primera y la última, o las
// que elijas.
function Comparador({ fotos }) {
  const [ids, setIds] = useState([null, null])
  const elegidas = [
    fotos.find((f) => f.id === ids[0]) || fotos[0],
    fotos.find((f) => f.id === ids[1]) || fotos[fotos.length - 1],
  ]
  const nombres = [t('Antes', 'Before'), t('Después', 'After')]
  return (
    <div className="grid-2 fotos-comparar">
      {elegidas.map((foto, i) => (
        <div key={nombres[i]}>
          <Foto key={foto.id} foto={foto} className="foto" />
          <label>
            <span className="etiqueta">{nombres[i]}</span>
            <select className="input" value={foto.id} onChange={(ev) => setIds(ids.map((id, j) => (j === i ? ev.target.value : id)))}>
              {fotos.map((f) => <option key={f.id} value={f.id}>{formatearFecha(f.fecha)}</option>)}
            </select>
          </label>
        </div>
      ))}
    </div>
  )
}

export default function Fotos({ estado, actualizarEstado, aplicarEvento, avisar }) {
  const { fotos } = estado.cuerpo
  const [postura, setPostura] = useState(fotos.length > 0 ? fotos[fotos.length - 1].tipo : 'frente')
  const [guardando, setGuardando] = useState(false)
  const [abierta, setAbierta] = useState(null)
  const [borrando, setBorrando] = useState(false)
  const [cuantas, setCuantas] = useState(DE_ENTRADA)

  const deEsta = fotos.filter((f) => f.tipo === postura).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const ultimas = [...deEsta].reverse()

  async function anadir(ev) {
    const fichero = ev.target.files && ev.target.files[0]
    ev.target.value = ''
    if (!fichero) return
    setGuardando(true)
    try {
      const fecha = claveDia()
      const id = await guardarFoto({ fecha, tipo: postura, blob: await encogerFoto(fichero) })
      const resultados = aplicarEvento({ tipo: 'foto', fecha, fotoId: id, fotoTipo: postura })
      if (resultados.length === 0) avisar(t('Foto guardada', 'Photo saved'))
    } catch (error) {
      console.error(error)
      avisar(t('No se ha podido guardar la foto', 'The photo could not be saved'), 'error')
    } finally {
      setGuardando(false)
    }
  }

  function borrar() {
    const { id } = abierta
    setBorrando(false)
    setAbierta(null)
    actualizarEstado((e) => ({ ...e, cuerpo: { ...e.cuerpo, fotos: e.cuerpo.fotos.filter((f) => f.id !== id) } }))
    borrarFoto(id).catch((error) => console.error(error))
    avisar(t('Foto borrada', 'Photo deleted'))
  }

  return (
    <>
      <h2 className="titulo-seccion">{t('Fotos', 'Photos')}</h2>
      <section className="panel">
        <Opciones
          enFila
          etiqueta={t('Postura', 'Pose')}
          opciones={POSTURAS.map(([id, nombre]) => [id, nombre()])}
          valor={postura}
          onCambiar={(id) => { setPostura(id); setCuantas(DE_ENTRADA) }}
        />

        {deEsta.length >= 2 && <Comparador key={postura} fotos={deEsta} />}

        {deEsta.length > 0 ? (
          <div className="fotos-grid">
            {ultimas.slice(0, cuantas).map((f) => (
              <button key={f.id} type="button" onClick={() => setAbierta(f)}>
                <Foto foto={f} className="foto" />
                <span className="texto-suave">{formatearFecha(f.fecha)}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="texto-suave">
            {t(
              'Dos fotos separadas por unos meses cuentan más que cualquier número. No salen de tu dispositivo.',
              'Two photos a few months apart say more than any number. They never leave your device.'
            )}
          </p>
        )}
        {ultimas.length > cuantas && (
          <button type="button" className="btn btn-fantasma cuerpo-ver" onClick={() => setCuantas(cuantas + DE_ENTRADA)}>{t('Ver más', 'See more')}</button>
        )}

        <label className={guardando ? 'btn rut-boton-ancho fotos-anadir fotos-guardando' : 'btn rut-boton-ancho fotos-anadir'}>
          {guardando ? t('Guardando…', 'Saving…') : t('Añadir foto', 'Add photo')}
          <input type="file" accept="image/*" onChange={anadir} disabled={guardando} />
        </label>
      </section>

      {abierta && (
        <Modal
          titulo={formatearFecha(abierta.fecha)}
          abierto
          onCerrar={() => setAbierta(null)}
          pie={<button type="button" className="btn btn-fantasma" onClick={() => setBorrando(true)}>{t('Borrar', 'Delete')}</button>}
        >
          <Foto foto={abierta} className="foto-grande" />
        </Modal>
      )}
      {borrando && (
        <Confirmar titulo={t('¿Borrar esta foto?', 'Delete this photo?')} aceptar={t('Borrar', 'Delete')} onAceptar={borrar} onCerrar={() => setBorrando(false)}>
          <p>{t('No se puede recuperar.', 'It cannot be recovered.')}</p>
        </Confirmar>
      )}
    </>
  )
}
