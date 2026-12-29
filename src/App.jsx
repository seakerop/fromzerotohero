import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NIVEL, useAtras } from './atras.js'
import { estacionDeMes, MENSAJES_ESTACION, momentosEntre } from './components/Avatar.jsx'
import LimiteError, { PantallaDeFallo } from './components/LimiteError.jsx'
import Novedades from './components/Novedades.jsx'
import TabBar from './components/TabBar.jsx'
import Temporizador from './components/Temporizador.jsx'
import Toasts from './components/Toasts.jsx'
import { NOVEDADES } from './data/novedades.js'
import { cargarEstado, guardarEstado, loDeOtraVentana } from './db/db.js'
import { claveDia, diasEntre } from './engine/fechas.js'
import { evaluarLogros } from './engine/logros.js'
import { metasRecienCumplidas, nombreDeMeta } from './engine/metas.js'
import { aplicar, crearEstadoInicial, diasCamino } from './engine/motor.js'
import { ponerAlDia } from './engine/puestaAlDia.js'
import { sesionSinEstrenar } from './engine/sesion.js'
import { mensajeEstacion, momentoTexto, nombreEtapa, nombreEtapaArbol, nombreLogro } from './i18n/catalogo.js'
import { textoMotivo, textoRecord, unir } from './i18n/formato.js'
import { establecerIdioma, idiomaInicial, t } from './i18n/idioma.js'
import { marcarOcupada } from './pwa.js'
import { sincronizarPasosSalud } from './salud/sincronizarPasos.js'
import Ajustes from './vistas/Ajustes.jsx'
import Entreno from './vistas/Entreno.jsx'
import Home from './vistas/Home.jsx'
import Onboarding from './vistas/Onboarding.jsx'
import Progreso from './vistas/Progreso.jsx'
import Rutinas from './vistas/Rutinas.jsx'

const VISTAS = { home: Home, entreno: Entreno, rutinas: Rutinas, progreso: Progreso, ajustes: Ajustes }

const TOAST_MS = 4200
const TOAST_CON_ACCION_MS = 7000
const MAX_TOASTS = 3

let idToast = 0

export default function App() {
  const [estado, setEstado] = useState(null)
  const [fase, setFase] = useState('cargando') // 'cargando' | 'lista' | 'fallo'
  const [ruta, setRuta] = useState({ vista: 'home', extra: null, visita: 0 })
  const [toasts, setToasts] = useState([])
  const [susurro, setSusurro] = useState(null)
  const [novedades, setNovedades] = useState(null) // logros reconocidos al actualizar
  const [idiomaElegido, setIdiomaElegido] = useState(idiomaInicial) // hasta que haya personaje
  const estadoRef = useRef(null)
  const timerGuardado = useRef(null)
  const avisadoDeFallo = useRef(false)

  // El idioma vive en el estado; fijarlo aquí hace que t() lo vea al pintar.
  const idiomaDe = (e) => (e && e.ajustes.idioma) || idiomaElegido
  const idiomaActivo = idiomaDe(estado)
  establecerIdioma(idiomaActivo)

  // Único sitio que cambia el estado. La referencia va por delante del
  // render: dos eventos en el mismo gesto se encadenan en vez de pisarse.
  function fijar(nuevo) {
    estadoRef.current = nuevo
    setEstado(nuevo)
  }

  // ---------------------------------------------------------------- avisos

  function quitarToast(id) {
    setToasts((lista) => lista.filter((x) => x.id !== id))
  }

  // accion: { texto, alPulsar } pone un botón en el aviso («Deshacer»).
  function avisar(texto, tipo = 'info', accion = null) {
    const id = ++idToast
    const duraMs = accion ? TOAST_CON_ACCION_MS : TOAST_MS
    // Uno igual sustituye al anterior, salvo que lleve un «Deshacer» pendiente.
    setToasts((lista) => [...lista.filter((x) => x.accion || x.texto !== texto), { id, tipo, texto, accion, duraMs }].slice(-MAX_TOASTS))
    setTimeout(() => quitarToast(id), duraMs)
  }

  // Un gesto puede traer varios premios: se cuentan juntos, no en ristra.
  function anunciar(resultados) {
    const de = (tipo) => resultados.filter((r) => r.tipo === tipo)
    const xp = de('xp')
    if (xp.length > 0) {
      const total = xp.reduce((n, r) => n + r.cantidad, 0)
      avisar(`+${total} XP · ${textoMotivo(xp[xp.length - 1].motivo)}`, 'xp')
    }
    for (const r of de('pr')) {
      const { nombre, detalle } = textoRecord(r, estadoRef.current.ejercicios)
      avisar(t(`Récord en ${nombre}: ${detalle}`, `Record on ${nombre}: ${detalle}`), 'pr')
    }
    const logros = de('logro').map((r) => r.logro)
    if (logros.length === 1) {
      const [l] = logros
      avisar(t(`Logro: ${nombreLogro(l)} (+${l.xp} XP)`, `Achievement: ${nombreLogro(l)} (+${l.xp} XP)`), 'logro')
    } else if (logros.length > 1) {
      const nombres = unir(logros.map((l) => nombreLogro(l)))
      avisar(t(`${logros.length} logros: ${nombres}`, `${logros.length} achievements: ${nombres}`), 'logro')
    }
    for (const r of de('nivel')) {
      avisar(t(`Nivel ${r.nivel} · ${nombreEtapa(r.etapa)}`, `Level ${r.nivel} · ${nombreEtapa(r.etapa)}`), 'nivel')
    }
    for (const r of de('brote')) avisar(`🌿 ${momentoTexto(r.momento).mensaje}`)
    for (const r of de('arbol')) {
      avisar(t(`Tu árbol ha crecido: ${nombreEtapaArbol(r.etapa)}`, `Your tree has grown: ${nombreEtapaArbol(r.etapa)}`), 'nivel')
    }
  }

  // ---------------------------------------------------------------- estado

  // El susurro del árbol: si algo cambió desde la última visita, UNA tarjeta
  // lo cuenta (sin hipérboles y sin premiar el mero abrir). Nunca un
  // reproche: si no hay novedad tras días fuera, solo una bienvenida.
  function marcarArbolVisto(e, contarlo) {
    const dias = diasCamino(e)
    const estacion = estacionDeMes(new Date().getMonth() + 1)
    const hoy = claveDia()
    const visto = e.arbolVisto
    if (contarlo && visto) {
      const lineas = []
      const nuevos = momentosEntre(visto.dia ?? 0, dias)
      if (nuevos.length > 0) lineas.push(momentoTexto(nuevos[nuevos.length - 1]).mensaje)
      if (visto.estacion && visto.estacion !== estacion) lineas.push(mensajeEstacion(estacion, MENSAJES_ESTACION))
      if (lineas.length === 0 && visto.fecha && diasEntre(visto.fecha, hoy) >= 7) {
        lineas.push(t(
          'Tu árbol sigue aquí, igual que lo dejaste. Hoy puede crecer.',
          'Your tree is still here, just as you left it. Today it can grow.'
        ))
      }
      if (lineas.length > 0) setSusurro({ lineas })
    }
    return { ...e, arbolVisto: { dia: dias, estacion, fecha: hoy } }
  }

  // silencioso: quien llama ya enseña los premios en su propia pantalla.
  function aplicarEvento(evento, { silencioso = false } = {}) {
    const antes = diasCamino(estadoRef.current)
    const { estado: nuevo, resultados } = aplicar(estadoRef.current, evento)
    const despues = diasCamino(nuevo)
    fijar(despues > antes ? marcarArbolVisto(nuevo, false) : nuevo)
    const brotes = momentosEntre(antes, despues)
    if (brotes.length > 0 && !resultados.some((r) => r.tipo === 'arbol')) {
      resultados.push({ tipo: 'brote', momento: brotes[brotes.length - 1] })
    }
    if (!silencioso) anunciar(resultados)
    return resultados
  }

  // Cambios que no son eventos del motor. Algunos (corregir un entreno, un
  // pacto, una meta, un ejercicio propio) también pueden dar un logro.
  function actualizarEstado(mutador) {
    const antes = estadoRef.current
    const nuevo = mutador(antes)
    fijar(nuevo)
    if (!nuevo || !nuevo.perfil || !antes) return
    const cambia = ['sesiones', 'pacto', 'metas', 'ejercicios'].some((campo) => nuevo[campo] !== antes[campo])
    if (cambia && evaluarLogros(nuevo).length > 0) aplicarEvento({ tipo: 'revisar', hoy: claveDia() })
  }

  function crearPersonaje(respuestas) {
    const hoy = claveDia()
    const { rutina, dondeEntrena, ...perfil } = respuestas
    const inicial = crearEstadoInicial({ ...perfil, hoy })
    const conAjustes = {
      ...inicial,
      ajustes: { ...inicial.ajustes, idioma: idiomaActivo, dondeEntrena, novedades: NOVEDADES.id },
      rutinas: rutina ? [rutina] : [],
    }
    fijar(marcarArbolVisto(conAjustes, false))
    aplicarEvento({ tipo: 'perfil_creado', hoy })
    irA('home')
  }

  function usarCopia(copia) {
    abrir(copia) // puede ser de hace meses, o de otra versión
    irA('home')
    avisar(t(`Hola de nuevo, ${copia.perfil.apodo}`, `Welcome back, ${copia.perfil.apodo}`))
  }

  // Al abrir o al volver: el día puede haber cambiado, y una sesión que se
  // empezó hace horas sin hacer nada en ella ya no es una sesión en curso.
  function ponerEnHoy(e) {
    const { estado: nuevo } = aplicar(e, { tipo: 'tick_diario', hoy: claveDia() })
    const { sesionActiva } = nuevo
    return sesionActiva && sesionSinEstrenar(sesionActiva, Date.now()) ? { ...nuevo, sesionActiva: null } : nuevo
  }

  function abrir(guardado) {
    const hoy = claveDia()
    establecerIdioma(idiomaDe(guardado)) // el susurro se redacta ya
    const alDia = ponerEnHoy(ponerAlDia(guardado))
    if (!alDia.perfil) {
      fijar(alDia)
      return
    }
    const { estado: revisado, resultados } = aplicar(alDia, { tipo: 'revisar', hoy })
    fijar(marcarArbolVisto({ ...revisado, ajustes: { ...revisado.ajustes, novedades: NOVEDADES.id } }, true))
    if (revisado.ajustes.novedades === NOVEDADES.id) anunciar(resultados)
    else setNovedades(resultados.filter((r) => r.tipo === 'logro').map((r) => r.logro))
  }

  useEffect(() => {
    // Sin esto el móvil puede vaciar la base de datos por falta de espacio.
    navigator.storage?.persist?.().catch(() => {})
    cargarEstado()
      .then((guardado) => {
        if (guardado) abrir(guardado)
        setFase('lista')
      })
      .catch((error) => {
        // Nunca caer en la bienvenida: crear un personaje pisaría los datos.
        console.error(error)
        setFase('fallo')
      })
  }, [])

  // -------------------------------------------------------------- guardado

  async function guardar() {
    clearTimeout(timerGuardado.current)
    if (!estadoRef.current) return
    try {
      await guardarEstado(estadoRef.current)
      avisadoDeFallo.current = false
    } catch (error) {
      console.error(error)
      if (avisadoDeFallo.current) return
      avisadoDeFallo.current = true
      avisar(t(
        'No se han podido guardar los últimos cambios. Guarda una copia desde Ajustes.',
        'The latest changes could not be saved. Save a backup from Settings.'
      ), 'error')
    }
  }

  useEffect(() => {
    if (!estado) return undefined
    timerGuardado.current = setTimeout(guardar, 300)
    return () => clearTimeout(timerGuardado.current)
  }, [estado])

  // Al volver: otra ventana ha podido guardar, o borrarlo todo, mientras esta
  // dormía; y puede haber cambiado el día. Sin nada nuevo no se toca el estado,
  // para no volver a guardarlo.
  async function alVolver() {
    const antes = estadoRef.current
    const deOtra = await loDeOtraVentana(antes).catch(() => undefined)
    if (deOtra === null && antes) {
      window.location.reload()
      return
    }
    if (deOtra && estadoRef.current === antes) {
      fijar(deOtra)
      // La vista empieza de cero: podía tener abierto algo que ya no existe.
      setRuta((r) => ({ vista: r.vista, extra: null, visita: r.visita + 1 }))
    }
    const e = estadoRef.current
    if (!e || !e.perfil) return
    const nuevo = ponerEnHoy(e)
    const otroDia = !e.arbolVisto || e.arbolVisto.fecha !== claveDia()
    if (otroDia) fijar(marcarArbolVisto(nuevo, true))
    else if (nuevo.sesionActiva !== e.sesionActiva) fijar(nuevo)
  }

  // Al ocultarse, guardar ya: iOS duerme la app al instante. `focus` es para
  // dos ventanas a la vista, donde ninguna llega a ocultarse.
  useEffect(() => {
    if (fase !== 'lista') return undefined
    const alCambiar = () => (document.visibilityState === 'hidden' ? guardar() : alVolver())
    document.addEventListener('visibilitychange', alCambiar)
    window.addEventListener('focus', alVolver)
    window.addEventListener('pagehide', guardar)
    return () => {
      document.removeEventListener('visibilitychange', alCambiar)
      window.removeEventListener('focus', alVolver)
      window.removeEventListener('pagehide', guardar)
    }
  }, [fase])

  // Pasos de Apple Salud / Health Connect: solo en la app nativa y con Salud
  // conectada en Ajustes. Al conectarla, al abrir y al volver, como mucho una
  // vez al minuto.
  const ultimaSincro = useRef(0)
  const saludConectada = Boolean(estado && estado.ajustes.saludConectada)
  useEffect(() => {
    if (fase !== 'lista' || !saludConectada) return undefined
    async function sincronizar() {
      if (document.visibilityState !== 'visible' || Date.now() - ultimaSincro.current < 60000) return
      ultimaSincro.current = Date.now()
      try {
        await sincronizarPasosSalud(() => estadoRef.current, aplicarEvento)
      } catch {
        // Si Salud falla, los pasos se pueden escribir a mano igual.
      }
    }
    sincronizar()
    document.addEventListener('visibilitychange', sincronizar)
    return () => document.removeEventListener('visibilitychange', sincronizar)
  }, [fase, saludConectada])

  // Sella las metas que se acaban de cumplir. Al quedar selladas, no reentra.
  useEffect(() => {
    if (!estado || !estado.perfil) return
    const nuevas = metasRecienCumplidas(estado)
    if (nuevas.length === 0) return
    const hoy = claveDia()
    for (const meta of estado.metas.filter((m) => nuevas.includes(m.id))) {
      avisar(t(`🎯 Meta cumplida: ${nombreDeMeta(estado, meta)}`, `🎯 Goal reached: ${nombreDeMeta(estado, meta)}`), 'logro')
    }
    actualizarEstado((e) => ({
      ...e,
      metas: e.metas.map((m) => (nuevas.includes(m.id) ? { ...m, cumplidaEl: hoy } : m)),
    }))
  }, [estado])

  // ------------------------------------------------------------ navegación

  // extra: con qué abrir la vista (una pestaña, un día de rutina…).
  function irA(vista, extra = null) {
    setRuta((r) => ({ vista, extra, visita: r.visita + 1 }))
  }

  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [ruta.visita])

  useAtras(ruta.vista !== 'home', () => irA('home'), NIVEL.vista)

  useEffect(() => {
    document.documentElement.lang = idiomaActivo
  }, [idiomaActivo])

  const entrenando = Boolean(estado && estado.sesionActiva)
  useEffect(() => marcarOcupada(entrenando), [entrenando])

  // --------------------------------------------------------------- pintado

  if (fase === 'cargando') {
    return <div className="app-carga" role="status">{t('Cargando…', 'Loading…')}</div>
  }

  if (fase === 'fallo') {
    return (
      <PantallaDeFallo
        total
        titulo={t('No se han podido abrir tus datos', 'Your data could not be opened')}
        texto={t(
          'Siguen en este dispositivo: a veces basta con cerrar la app del todo y volver a entrar.',
          'It is still on this device: sometimes closing the app completely and opening it again is enough.'
        )}
        onReintentar={() => window.location.reload()}
      />
    )
  }

  const avisos = (
    <Toasts
      lista={toasts}
      onAccion={(toast) => {
        quitarToast(toast.id)
        toast.accion.alPulsar()
      }}
    />
  )

  if (!estado || !estado.perfil) {
    return (
      <>
        <Onboarding alTerminar={crearPersonaje} alUsarCopia={usarCopia} alCambiarIdioma={setIdiomaElegido} avisar={avisar} />
        {avisos}
      </>
    )
  }

  const Vista = VISTAS[ruta.vista]
  const descanso = estado.sesionActiva && estado.sesionActiva.descanso

  function cambiarDescanso(nuevo) {
    actualizarEstado((e) => (e.sesionActiva ? { ...e, sesionActiva: { ...e.sesionActiva, descanso: nuevo } } : e))
  }

  return (
    <div className={descanso ? 'app app-descansando' : 'app'}>
      <main className="app-contenido">
        <LimiteError key={ruta.visita} onReintentar={() => irA('home')}>
          <Vista
            estado={estado}
            actualizarEstado={actualizarEstado}
            aplicarEvento={aplicarEvento}
            irA={irA}
            extra={ruta.extra}
            avisar={avisar}
            susurro={susurro}
            cerrarSusurro={() => setSusurro(null)}
          />
        </LimiteError>
      </main>
      {descanso && (
        <Temporizador
          hasta={descanso.hasta}
          total={descanso.total}
          alAlargar={(seg) => cambiarDescanso({ hasta: Math.max(descanso.hasta, Date.now()) + seg * 1000, total: descanso.total + seg })}
          alCerrar={() => cambiarDescanso(null)}
        />
      )}
      <TabBar activa={ruta.vista} entrenando={entrenando} onCambiar={(vista) => irA(vista)} />
      {novedades && <Novedades logros={novedades} onCerrar={() => setNovedades(null)} />}
      {avisos}
    </div>
  )
}
