import { useState } from 'react'
import FilaEjercicio from './FilaEjercicio.jsx'
import FormEjercicio from './FormEjercicio.jsx'
import { IconoLupa, IconoQuitar } from './Iconos.jsx'
import Modal from './Modal.jsx'
import Opciones from './Opciones.jsx'
import { EQUIPAMIENTO, GRUPOS } from '../data/ejercicios.js'
import { ejerciciosRecientes, sinAcentos } from '../engine/biblioteca.js'
import { nombreEjercicio, nombreEquipamiento, nombreGrupo } from '../i18n/catalogo.js'
import { unir } from '../i18n/formato.js'
import { t } from '../i18n/idioma.js'

function musculoYMaterial(ejercicio) {
  return unir([nombreGrupo(ejercicio.grupo), ejercicio.equipo && nombreEquipamiento(ejercicio.equipo)])
}

// Todas las palabras, en cualquier orden y sin acentos: «press mancuerna»
// encuentra «Press con mancuernas».
function encaja(ejercicio, palabras) {
  const texto = sinAcentos([
    ejercicio.nombre,
    nombreEjercicio(ejercicio),
    nombreGrupo(ejercicio.grupo),
    nombreEquipamiento(ejercicio.equipo) || '',
  ].join(' '))
  return palabras.every((p) => texto.includes(p))
}

// La biblioteca con buscador. Con `alElegir` cada fila es un botón; con
// `alCrear`, si no encuentras el tuyo lo creas ahí mismo. `yaPuestos`: ids que
// no se ofrecen; si los buscas, salen y se dice que ya están.
export default function SelectorEjercicios({ estado, grupoInicial = 'todos', yaPuestos = [], alElegir, alBorrar, alCrear }) {
  const [busqueda, setBusqueda] = useState('')
  const [grupo, setGrupo] = useState(grupoInicial)
  const [equipo, setEquipo] = useState('todos')
  const [creando, setCreando] = useState(false)

  function filtrar(nuevoGrupo, nuevoEquipo) {
    setGrupo(nuevoGrupo)
    setEquipo(nuevoEquipo)
  }

  // El músculo que venía puesto era una sugerencia: si buscas, es en todos.
  function buscar(texto) {
    setBusqueda(texto)
    if (grupo === grupoInicial) setGrupo('todos')
  }

  const palabras = sinAcentos(busqueda).split(/\s+/).filter(Boolean)
  const libre = (ej) => !yaPuestos.includes(ej.id)
  const conFiltros = grupo !== 'todos' || equipo !== 'todos'
  const lista = estado.ejercicios.filter((ej) =>
    (palabras.length > 0 || libre(ej)) &&
    (grupo === 'todos' || ej.grupo === grupo) &&
    // Los personalizados antiguos no tienen material: pasan cualquier filtro.
    (equipo === 'todos' || !ej.equipo || ej.equipo === equipo) &&
    encaja(ej, palabras)
  )
  const recientes = alElegir && palabras.length === 0 && !conFiltros ? ejerciciosRecientes(estado).filter(libre) : []
  const fila = (ejercicio) => (
    <FilaEjercicio
      key={ejercicio.id}
      estado={estado}
      ejercicio={ejercicio}
      detalle={libre(ejercicio) ? musculoYMaterial(ejercicio) : t('Ya está puesto', 'Already added')}
      alPulsar={alElegir && libre(ejercicio) ? () => alElegir(ejercicio) : undefined}
    >
      {alBorrar && ejercicio.personalizado && (
        <button
          type="button"
          className="rut-info"
          aria-label={t(`Borrar ${ejercicio.nombre}`, `Delete ${ejercicio.nombre}`)}
          onClick={() => alBorrar(ejercicio)}
        >
          <IconoQuitar tam={20} />
        </button>
      )}
    </FilaEjercicio>
  )

  return (
    <div className="selej">
      <label className="selej-buscar">
        <IconoLupa tam={18} />
        <input
          className="input"
          type="search"
          placeholder={t('Buscar ejercicio…', 'Search exercises…')}
          aria-label={t('Buscar ejercicio', 'Search exercises')}
          value={busqueda}
          onChange={(ev) => buscar(ev.target.value)}
        />
      </label>
      <Opciones
        enFila
        etiqueta={t('Filtrar por músculo', 'Filter by muscle')}
        opciones={[['todos', t('Todos', 'All')], ...GRUPOS.map((g) => [g.id, nombreGrupo(g.id)])]}
        valor={grupo}
        onCambiar={setGrupo}
      />
      <Opciones
        enFila
        etiqueta={t('Filtrar por material', 'Filter by equipment')}
        opciones={[['todos', t('Todo el material', 'All equipment')], ...EQUIPAMIENTO.map((x) => [x.id, nombreEquipamiento(x.id)])]}
        valor={equipo}
        onCambiar={setEquipo}
      />
      {recientes.length > 0 && (
        <>
          <h3 className="titulo-seccion">{t('Lo último que has hecho', 'What you did last')}</h3>
          {recientes.map(fila)}
          <h3 className="titulo-seccion">{t('Todos', 'All')}</h3>
        </>
      )}
      {lista.map(fila)}
      {lista.length === 0 && (
        <p className="texto-suave rut-vacio">
          {t('Ningún ejercicio encaja con la búsqueda.', 'No exercise matches your search.')}
        </p>
      )}
      {lista.length === 0 && conFiltros && (
        <button type="button" className="btn rut-boton-ancho" onClick={() => filtrar('todos', 'todos')}>
          {t('Quitar los filtros', 'Clear the filters')}
        </button>
      )}
      {alCrear && (
        <button type="button" className="btn rut-boton-ancho" onClick={() => setCreando(true)}>
          {busqueda.trim() && lista.length === 0
            ? t(`Crear «${busqueda.trim()}»`, `Create “${busqueda.trim()}”`)
            : t('¿No está? Crea el tuyo', 'Not here? Create your own')}
        </button>
      )}
      {creando && (
        <Modal titulo={t('Nuevo ejercicio', 'New exercise')} abierto conservar onCerrar={() => setCreando(false)}>
          <FormEjercicio
            ejercicios={estado.ejercicios}
            nombreInicial={busqueda.trim()}
            grupoInicial={grupo === 'todos' ? undefined : grupo}
            alCrear={alCrear}
          />
        </Modal>
      )}
    </div>
  )
}
