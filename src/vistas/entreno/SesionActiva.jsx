import { useEffect, useRef, useState } from 'react'
import Confirmar from '../../components/Confirmar.jsx'
import { IconoBajar, IconoCambiar, IconoNota, IconoQuitar, IconoSubir } from '../../components/Iconos.jsx'
import MenuAcciones from '../../components/MenuAcciones.jsx'
import Modal from '../../components/Modal.jsx'
import SelectorEjercicios from '../../components/SelectorEjercicios.jsx'
import TarjetaAviso from '../../components/TarjetaAviso.jsx'
import { desbloquearAudio } from '../../components/Temporizador.jsx'
import { crearEjercicio, ejercicioDe } from '../../engine/biblioteca.js'
import { claveDia, formatearFecha } from '../../engine/fechas.js'
import {
  anadirEjercicio, anadirSerie, aplicarPropuesta, cambiarEjercicio, editarSerie, ejercicioEnCurso,
  finOlvidado, marcarSerie, moverEjercicio, quitarEjercicio, quitarSerie, reponerEjercicio, resumenDeSesion, retomarSesion,
} from '../../engine/sesion.js'
import { nombreEjercicio } from '../../i18n/catalogo.js'
import { t } from '../../i18n/idioma.js'
import { EjercicioAbierto, EjercicioPlegado } from './EjercicioSesion.jsx'

// Que la pantalla no se apague entre series. Si el móvil no deja, no pasa nada.
function usePantallaEncendida() {
  useEffect(() => {
    let bloqueo = null
    let fuera = false
    const pedir = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        bloqueo = await navigator.wakeLock?.request('screen')
        if (fuera) bloqueo?.release().catch(() => {})
      } catch {
        bloqueo = null
      }
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      fuera = true
      document.removeEventListener('visibilitychange', pedir)
      bloqueo?.release().catch(() => {})
    }
  }, [])
}

function Cronometro({ desde }) {
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 1000)
    return () => clearInterval(reloj)
  }, [])
  const s = Math.max(0, Math.floor((ahora - desde) / 1000))
  const dos = (n) => String(n).padStart(2, '0')
  const horas = Math.floor(s / 3600)
  const resto = `${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`
  return <span className="ses-crono">{horas > 0 ? `${horas}:${resto}` : resto}</span>
}

function EditorNota({ valor, alGuardar, onCerrar }) {
  const [texto, setTexto] = useState(valor)
  return (
    <Modal
      titulo={t('Nota del ejercicio', 'Exercise note')}
      abierto
      conservar={texto !== valor}
      onCerrar={onCerrar}
      pie={<button type="button" className="btn btn-primario" onClick={() => alGuardar(texto.trim())}>{t('Guardar', 'Save')}</button>}
    >
      <label className="etiqueta" htmlFor="nota-ej">
        {t('La verás cada vez que lo hagas. Útil para el asiento, el agarre…', 'You will see it every time you do it. Handy for seat height, grip…')}
      </label>
      <textarea
        id="nota-ej"
        className="input"
        rows={3}
        maxLength={200}
        placeholder={t('Asiento en el 4, agarre ancho', 'Seat on 4, wide grip')}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
    </Modal>
  )
}

export default function SesionActiva({ estado, actualizarEstado, alTerminar, alDescartar, avisar }) {
  const sesion = estado.sesionActiva
  const { ejercicios } = sesion
  const [abierto, setAbierto] = useState(() => ejercicioEnCurso(sesion)) // -1: ninguno
  const [serieElegida, setSerieElegida] = useState(null) // null: la primera sin hacer
  const [modal, setModal] = useState(null)
  const tarjetas = useRef([])
  const final = useRef(null)
  const reciencargada = useRef(true)
  const olvidada = finOlvidado(sesion, Date.now())
  usePantallaEncendida()

  // Al pasar de ejercicio, que quede arriba y no haya que buscarlo.
  useEffect(() => {
    const alEntrar = reciencargada.current
    reciencargada.current = false
    if (alEntrar && (abierto <= 0 || olvidada)) return
    const destino = abierto === -1 ? final.current : tarjetas.current[abierto]
    const suave = !alEntrar && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    destino?.scrollIntoView({ block: abierto === -1 ? 'center' : 'start', behavior: suave ? 'smooth' : 'auto' })
  }, [abierto])

  function editar(fn) {
    actualizarEstado((e) => (e.sesionActiva ? { ...e, sesionActiva: fn(e.sesionActiva, e) } : e))
  }

  function abrir(iEj) {
    setSerieElegida(null)
    setAbierto(iEj)
  }

  function marcar(iEj, iSerie) {
    desbloquearAudio() // solo se puede dentro de un toque; sonará luego
    const descansoSeg = sesion.fechaObjetivo ? 0 : estado.ajustes.descansoSeg
    const nueva = marcarSerie(sesion, iEj, iSerie, { ahora: Date.now(), descansoSeg })
    editar(() => nueva)
    setSerieElegida(null)
    const quedan = nueva.ejercicios[iEj].series.some((s) => !s.hecha)
    if (!quedan) setAbierto(ejercicioEnCurso(nueva, iEj + 1))
  }

  function elegir(ejercicio) {
    if (modal.tipo === 'cambiar') {
      const { iEj } = modal
      editar((s, e) => cambiarEjercicio(e, s, iEj, ejercicio.id))
      // Con series hechas, el de antes se queda en su sitio y el nuevo va detrás.
      abrir(ejercicios[iEj].series.some((s) => s.hecha) ? iEj + 1 : iEj)
    } else {
      editar((s, e) => anadirEjercicio(e, s, ejercicio.id))
      abrir(ejercicios.length) // ha entrado el último
    }
    setModal(null)
  }

  function crearYElegir(datos) {
    const { estado: nuevo, ejercicio } = crearEjercicio(estado, datos)
    actualizarEstado((e) => ({ ...e, ejercicios: nuevo.ejercicios }))
    elegir(ejercicio)
  }

  function mover(iEj, dir) {
    editar((s) => moverEjercicio(s, iEj, dir))
    setAbierto(iEj + dir)
    setModal(null)
  }

  function quitar(iEj) {
    const quitado = ejercicios[iEj]
    const nombre = nombreEjercicio(ejercicioDe(estado, quitado.ejercicioId))
    editar((s) => quitarEjercicio(s, iEj))
    abrir(ejercicios.length > 1 ? Math.min(iEj, ejercicios.length - 2) : -1)
    setModal(null)
    avisar(t(`${nombre}: quitado`, `${nombre}: removed`), 'info', {
      texto: t('Deshacer', 'Undo'),
      alPulsar: () => {
        editar((s) => reponerEjercicio(s, iEj, quitado))
        abrir(iEj)
      },
    })
  }

  function guardarNota(ejercicioId, nota) {
    actualizarEstado((e) => {
      const { [ejercicioId]: _vieja, ...resto } = e.notas || {}
      return { ...e, notas: nota ? { ...resto, [ejercicioId]: nota } : resto }
    })
    setModal(null)
  }

  const { total, hechas } = resumenDeSesion(sesion)
  const todoHecho = total > 0 && hechas === total
  const pendientes = total - hechas
  const idAbierto = modal && modal.iEj !== undefined && ejercicios[modal.iEj] ? ejercicios[modal.iEj].ejercicioId : null

  function pedirTerminar() {
    if (hechas === 0) setModal({ tipo: 'descartar' })
    else if (pendientes > 0) setModal({ tipo: 'terminar' })
    else alTerminar()
  }

  return (
    <div className="vista ses">
      <header className="ses-cab">
        <h1 className="ses-titulo">{sesion.nombreDia || t('Entreno', 'Workout')}</h1>
        <span className="texto-suave ses-datos">
          {!sesion.fechaObjetivo && !olvidada && <><Cronometro desde={sesion.iniciadaEn} /> · </>}
          {hechas}/{total} {t('series', 'sets')}
        </span>
        <div className="ses-barra" aria-hidden="true">
          <div style={{ transform: `scaleX(${total > 0 ? hechas / total : 0})` }} />
        </div>
      </header>

      {sesion.fechaObjetivo && (
        <p className="aviso">
          {t(
            `Estás apuntando el entreno de ayer (${formatearFecha(sesion.fechaObjetivo)}).`,
            `You are logging yesterday's workout (${formatearFecha(sesion.fechaObjetivo)}).`
          )}
        </p>
      )}
      {olvidada && (
        <TarjetaAviso
          icono="🕯️"
          acciones={[
            { texto: t('Guardarlo', 'Save it'), alPulsar: pedirTerminar },
            { texto: t('Seguir ahora', 'Carry on now'), alPulsar: () => editar((s) => retomarSesion(s, Date.now())) },
          ]}
        >
          {claveDia(new Date(olvidada)) === claveDia()
            ? t(
                'Este entreno lleva horas parado. Marca lo que falte y guárdalo con la hora de tu última serie, o sigue donde lo dejaste.',
                'This workout has been idle for hours. Tick anything missing and save it up to your last set, or pick up where you left off.'
              )
            : t(
                `Este entreno se quedó abierto el ${formatearFecha(claveDia(new Date(olvidada)))}. Marca lo que falte y guárdalo con esa fecha, o sigue donde lo dejaste.`,
                `This workout was left open on ${formatearFecha(claveDia(new Date(olvidada)))}. Tick anything missing and save it under that date, or pick up where you left off.`
              )}
        </TarjetaAviso>
      )}
      {ejercicios.length === 0 && (
        <p className="texto-suave rut-vacio">
          {t('El campo de batalla está listo. Añade tu primer ejercicio.', 'The battlefield is ready. Add your first exercise.')}
        </p>
      )}

      {ejercicios.map(({ ejercicioId, series }, iEj) => {
        const ejercicio = ejercicioDe(estado, ejercicioId)
        const esteAbierto = iEj === abierto
        return (
          <section
            key={ejercicioId}
            ref={(nodo) => { tarjetas.current[iEj] = nodo }}
            className={esteAbierto ? 'panel panel-acento-oro ses-ej' : 'ses-ej'}
          >
            {esteAbierto ? (
              <EjercicioAbierto
                estado={estado}
                sesion={sesion}
                ejercicio={ejercicio}
                series={series}
                iSerie={serieElegida ?? series.findIndex((s) => !s.hecha)}
                alCambiar={(iSerie, cambio) => editar((s) => editarSerie(s, iEj, iSerie, cambio))}
                alMarcar={(iSerie) => marcar(iEj, iSerie)}
                alAbrirSerie={setSerieElegida}
                alUsarPropuesta={(p) => editar((s) => aplicarPropuesta(s, iEj, p))}
                alAnadirSerie={() => { setSerieElegida(null); editar((s) => anadirSerie(s, iEj, ejercicio.medida)) }}
                alQuitarSerie={() => { setSerieElegida(null); editar((s) => quitarSerie(s, iEj, series.findLastIndex((x) => !x.hecha))) }}
                alAbrirMenu={() => setModal({ tipo: 'menu', iEj })}
              />
            ) : (
              <EjercicioPlegado ejercicio={ejercicio} series={series} alAbrir={() => abrir(iEj)} />
            )}
          </section>
        )
      })}

      <button type="button" className="btn rut-boton-ancho" onClick={() => setModal({ tipo: 'anadir' })}>
        ＋ {t('Añadir ejercicio', 'Add exercise')}
      </button>

      <div ref={final} className="ses-final">
        {todoHecho && <p>{t('Todas las series hechas.', 'All sets done.')}</p>}
        <button type="button" className={todoHecho || olvidada ? 'btn btn-primario btn-grande' : 'btn btn-grande'} onClick={pedirTerminar}>
          {t('Terminar entreno', 'Finish workout')}
        </button>
        <button type="button" className="btn btn-fantasma" onClick={() => setModal({ tipo: 'descartar' })}>
          {t('Descartar', 'Discard')}
        </button>
      </div>

      {modal && (modal.tipo === 'anadir' || modal.tipo === 'cambiar') && (
        <Modal
          titulo={modal.tipo === 'anadir' ? t('Añadir ejercicio', 'Add exercise') : t('Cambiar por otro', 'Swap for another')}
          abierto
          onCerrar={() => setModal(null)}
        >
          <SelectorEjercicios
            estado={estado}
            grupoInicial={idAbierto ? ejercicioDe(estado, idAbierto).grupo : undefined}
            yaPuestos={ejercicios.map((x) => x.ejercicioId)}
            alElegir={elegir}
            alCrear={crearYElegir}
          />
        </Modal>
      )}
      {modal && modal.tipo === 'menu' && idAbierto && (
        <MenuAcciones
          titulo={nombreEjercicio(ejercicioDe(estado, idAbierto))}
          onCerrar={() => setModal(null)}
          acciones={[
            { Icono: IconoCambiar, texto: t('Cambiar por otro', 'Swap for another'), alPulsar: () => setModal({ tipo: 'cambiar', iEj: modal.iEj }) },
            { Icono: IconoNota, texto: t('Escribir una nota', 'Write a note'), alPulsar: () => setModal({ tipo: 'nota', iEj: modal.iEj }) },
            { Icono: IconoSubir, texto: t('Hacerlo antes', 'Do it sooner'), alPulsar: () => mover(modal.iEj, -1), apagada: modal.iEj === 0 },
            { Icono: IconoBajar, texto: t('Hacerlo después', 'Do it later'), alPulsar: () => mover(modal.iEj, 1), apagada: modal.iEj === ejercicios.length - 1 },
            { Icono: IconoQuitar, texto: t('Quitar de esta sesión', 'Remove from this session'), alPulsar: () => quitar(modal.iEj), peligro: true },
          ]}
        />
      )}
      {modal && modal.tipo === 'nota' && idAbierto && (
        <EditorNota
          valor={(estado.notas && estado.notas[idAbierto]) || ''}
          alGuardar={(nota) => guardarNota(idAbierto, nota)}
          onCerrar={() => setModal(null)}
        />
      )}
      {modal && modal.tipo === 'terminar' && (
        <Confirmar
          titulo={t('Terminar entreno', 'Finish workout')}
          aceptar={t('Terminar', 'Finish')}
          cancelar={t('Seguir', 'Keep going')}
          peligro={false}
          onAceptar={() => { setModal(null); alTerminar() }}
          onCerrar={() => setModal(null)}
        >
          <p>
            {hechas === 1
              ? t('Se guardará la serie que has hecho.', 'The set you did will be saved.')
              : t(`Se guardarán las ${hechas} series que has hecho.`, `The ${hechas} sets you did will be saved.`)}{' '}
            {pendientes === 1
              ? t('Queda 1 sin marcar, y no pasa nada.', '1 is left unmarked, and that is fine.')
              : t(`Quedan ${pendientes} sin marcar, y no pasa nada.`, `${pendientes} are left unmarked, and that is fine.`)}
          </p>
        </Confirmar>
      )}
      {modal && modal.tipo === 'descartar' && (
        <Confirmar
          titulo={t('Descartar entreno', 'Discard workout')}
          aceptar={t('Descartar', 'Discard')}
          cancelar={t('Seguir', 'Keep going')}
          onAceptar={alDescartar}
          onCerrar={() => setModal(null)}
        >
          <p>
            {hechas === 0
              ? t('Aún no has marcado ninguna serie, así que no hay nada que guardar. ¿Lo dejas por hoy?', 'You have not marked any set yet, so there is nothing to save. Leave it for today?')
              : t('No se guardará nada de lo que llevas hecho.', 'Nothing you have done so far will be saved.')}
          </p>
        </Confirmar>
      )}
    </div>
  )
}
