import { useState } from 'react'
import Confirmar from '../components/Confirmar.jsx'
import ElegirCopia from '../components/ElegirCopia.jsx'
import Guia from '../components/Guia.jsx'
import {
  IconoCalendario, IconoCopia, IconoCorazon, IconoEstrella, IconoFlecha, IconoFrasco, IconoGuia, IconoIdioma, IconoMovil,
  IconoPacto, IconoPasos, IconoPersona, IconoQuitar, IconoRecuperar, IconoReloj, IconoVersion,
} from '../components/Iconos.jsx'
import Instalar from '../components/Instalar.jsx'
import Novedades from '../components/Novedades.jsx'
import Opciones from '../components/Opciones.jsx'
import { useCopia } from '../components/useCopia.js'
import { aplicarCopia } from '../db/copia.js'
import { formatearFecha } from '../engine/fechas.js'
import { metaPasosDe, nivelDesdeXp } from '../engine/motor.js'
import { pausaAbierta } from '../engine/racha.js'
import { contar, fmtNum, letrasSemana, textoNivel, unir } from '../i18n/formato.js'
import { IDIOMAS, t } from '../i18n/idioma.js'
import { buscarVersion, ponerVersionNueva, usePwa, VERSION } from '../pwa.js'
import { esNativo } from '../salud/salud.js'
import BorrarTodo from './ajustes/BorrarTodo.jsx'
import Descanso, { textoDescanso } from './ajustes/Descanso.jsx'
import Dias from './ajustes/Dias.jsx'
import MetaPasos from './ajustes/MetaPasos.jsx'
import MisSuplementos from './ajustes/MisSuplementos.jsx'
import Nombre from './ajustes/Nombre.jsx'
import Pacto from './ajustes/Pacto.jsx'
import Salud from './ajustes/Salud.jsx'

const VENTANAS = {
  dias: Dias,
  descanso: Descanso,
  pasos: MetaPasos,
  salud: Salud,
  suplementos: MisSuplementos,
  nombre: Nombre,
  pacto: Pacto,
  guia: Guia,
  novedades: Novedades,
  instalar: Instalar,
  borrar: BorrarTodo,
}

function Contenido({ Icono, titulo, valor }) {
  return (
    <>
      <Icono tam={22} />
      <span className="aju-fila-titulo">{titulo}</span>
      {valor && <span className="texto-suave aju-fila-valor">{valor}</span>}
      <IconoFlecha tam={16} />
    </>
  )
}

function Fila({ alPulsar, peligro = false, ...contenido }) {
  return (
    <li>
      <button type="button" className={peligro ? 'aju-fila aju-peligro' : 'aju-fila'} onClick={alPulsar}>
        <Contenido {...contenido} />
      </button>
    </li>
  )
}

function Idioma({ estado, actualizarEstado }) {
  return (
    <li className="aju-fila">
      <IconoIdioma tam={22} />
      <span className="aju-fila-titulo">{t('Idioma', 'Language')}</span>
      <Opciones
        etiqueta={t('Idioma', 'Language')}
        opciones={IDIOMAS}
        valor={estado.ajustes.idioma || 'es'}
        onCambiar={(idioma) => actualizarEstado((e) => ({ ...e, ajustes: { ...e.ajustes, idioma } }))}
      />
    </li>
  )
}

export default function Ajustes(props) {
  const { estado, actualizarEstado, avisar, irA, extra } = props
  const { ajustes, perfil, pacto, suplementos } = estado
  const [abierta, setAbierta] = useState(extra ? extra.ver : null)
  const [recuperada, setRecuperada] = useState(null)
  const copia = useCopia({ estado, actualizarEstado, avisar })
  const { versionNueva, instalada } = usePwa()

  const letras = letrasSemana()
  const nSuplementos = suplementos ? suplementos.pauta.length : 0
  const Ventana = VENTANAS[abierta]
  const abrir = (ventana) => () => setAbierta(ventana)

  async function usarCopia() {
    const elegida = recuperada
    setRecuperada(null)
    try {
      const listo = await aplicarCopia(elegida)
      actualizarEstado(() => listo)
      irA('home')
      avisar(t('Copia recuperada', 'Backup restored'))
    } catch (error) {
      console.error(error)
      avisar(t('No se ha podido recuperar la copia. Tus datos siguen como estaban.', 'The backup could not be restored. Your data is as it was.'), 'error')
    }
  }

  async function actualizar() {
    if (versionNueva) {
      ponerVersionNueva()
      return
    }
    try {
      avisar((await buscarVersion())
        ? t('Hay una versión nueva: se está bajando', 'There is a new version: it is downloading')
        : t('Tienes la última versión', 'You have the latest version'))
    } catch {
      avisar(t('Hace falta conexión para comprobarlo', 'You need a connection to check'), 'error')
    }
  }

  return (
    <div className="vista">
      <h1 className="vista-titulo">{t('Ajustes', 'Settings')}</h1>

      <h2 className="titulo-seccion">{t('Tu plan', 'Your plan')}</h2>
      <ul className="panel aju-lista">
        <Fila
          Icono={IconoCalendario}
          titulo={t('Días de entreno', 'Training days')}
          valor={pausaAbierta(estado) ? t('En pausa', 'Paused') : ajustes.diasPlanificados.map((d) => letras[d - 1]).join(' ') || t('Sin elegir', 'Not set')}
          alPulsar={abrir('dias')}
        />
        <Fila Icono={IconoReloj} titulo={t('Descanso entre series', 'Rest between sets')} valor={textoDescanso(ajustes.descansoSeg)} alPulsar={abrir('descanso')} />
        <Fila Icono={IconoPasos} titulo={t('Meta de pasos', 'Step goal')} valor={fmtNum(metaPasosDe(estado))} alPulsar={abrir('pasos')} />
        {esNativo() && (
          <Fila Icono={IconoCorazon} titulo={t('Pasos automáticos', 'Automatic steps')} valor={ajustes.saludConectada ? t('Sí', 'On') : t('No', 'Off')} alPulsar={abrir('salud')} />
        )}
        <Fila Icono={IconoFrasco} titulo={t('Suplementos', 'Supplements')} valor={nSuplementos > 0 ? String(nSuplementos) : t('Ninguno', 'None')} alPulsar={abrir('suplementos')} />
      </ul>

      <h2 className="titulo-seccion">{t('Tú', 'You')}</h2>
      <ul className="panel aju-lista">
        <Fila Icono={IconoPersona} titulo={t('Nombre', 'Name')} valor={perfil.apodo} alPulsar={abrir('nombre')} />
        <Fila Icono={IconoPacto} titulo={t('El pacto', 'The Pact')} valor={pacto && pacto.nombre ? t(`Con ${pacto.nombre}`, `With ${pacto.nombre}`) : t('Sin sellar', 'Not sealed')} alPulsar={abrir('pacto')} />
        <Idioma estado={estado} actualizarEstado={actualizarEstado} />
      </ul>

      <h2 className="titulo-seccion">{t('Tus datos', 'Your data')}</h2>
      <ul className="panel aju-lista">
        <Fila
          Icono={IconoCopia}
          titulo={t('Guardar una copia', 'Save a backup')}
          valor={copia.texto(ajustes.ultimaCopia ? formatearFecha(ajustes.ultimaCopia) : t('Aún ninguna', 'None yet'))}
          alPulsar={copia.guardar}
        />
        <li>
          <ElegirCopia className="aju-fila" alElegir={setRecuperada} avisar={avisar}>
            <Contenido Icono={IconoRecuperar} titulo={t('Recuperar una copia', 'Restore a backup')} />
          </ElegirCopia>
        </li>
        <Fila Icono={IconoQuitar} titulo={t('Borrar todos mis datos', 'Delete all my data')} alPulsar={abrir('borrar')} peligro />
      </ul>
      <p className="texto-suave aju-pie">
        {t(
          'Todo vive en este dispositivo, sin cuenta ni servidor. Si cambias de móvil, la copia se lo lleva todo, fotos incluidas.',
          'Everything lives on this device, with no account and no server. If you change phone, the backup takes it all with you, photos included.'
        )}
      </p>

      <h2 className="titulo-seccion">{t('La app', 'The app')}</h2>
      <ul className="panel aju-lista">
        <Fila Icono={IconoGuia} titulo={t('Cómo funciona', 'How it works')} alPulsar={abrir('guia')} />
        <Fila Icono={IconoEstrella} titulo={t('Novedades', "What's new")} alPulsar={abrir('novedades')} />
        {!instalada && <Fila Icono={IconoMovil} titulo={t('Instalar la app', 'Install the app')} alPulsar={abrir('instalar')} />}
        {!esNativo() && (
          <Fila
            Icono={IconoVersion}
            titulo={versionNueva ? t('Poner la versión nueva', 'Switch to the new version') : t('Buscar actualización', 'Check for updates')}
            valor={formatearFecha(VERSION.slice(0, 10))}
            alPulsar={actualizar}
          />
        )}
      </ul>
      <p className="texto-suave aju-pie">
        {t('El XP sale de lo que haces, nunca de lo que pesas.', 'XP comes from what you do, never from what you weigh.')}
      </p>

      {Ventana && <Ventana {...props} copia={copia} logros={[]} onCerrar={abrir(null)} />}
      {recuperada && (
        <Confirmar titulo={t('¿Usar esta copia?', 'Use this backup?')} aceptar={t('Reemplazar', 'Replace')} onAceptar={usarCopia} onCerrar={() => setRecuperada(null)}>
          <p>
            {unir([
              recuperada.estado.perfil.apodo,
              textoNivel(nivelDesdeXp(recuperada.estado.progreso.xp)),
              contar(recuperada.estado.sesiones.length, t('entreno', 'workout'), t('entrenos', 'workouts')),
              recuperada.fotos.length > 0 && contar(recuperada.fotos.length, t('foto', 'photo'), t('fotos', 'photos')),
            ])}
          </p>
          <p className="texto-suave nota">
            {t('Sustituye todo lo que hay ahora en este dispositivo.', 'It replaces everything currently on this device.')}
            {recuperada.fotos.length === 0 && estado.cuerpo.fotos.length > 0 && (
              <> {t('Esta copia no trae fotos: las que tienes aquí se quedan.', 'This backup has no photos: the ones you have here will stay.')}</>
            )}
          </p>
        </Confirmar>
      )}
    </div>
  )
}
