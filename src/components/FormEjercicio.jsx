import { useState } from 'react'
import { EQUIPAMIENTO, GRUPOS } from '../data/ejercicios.js'
import { ejercicioLlamado } from '../engine/biblioteca.js'
import { nombreEjercicio, nombreEquipamiento, nombreGrupo } from '../i18n/catalogo.js'
import { t } from '../i18n/idioma.js'

// Con un ejemplo cada una: «solo repeticiones» a secas no le dice nada a
// quien empieza.
const MEDIDAS = [
  ['peso_reps', () => t('Peso y repeticiones (press banca)', 'Weight and reps (bench press)')],
  ['reps', () => t('Solo repeticiones (flexiones)', 'Reps only (push-ups)')],
  ['segundos', () => t('Segundos (plancha)', 'Seconds (plank)')],
  ['tiempo', () => t('Minutos (cinta, bici)', 'Minutes (treadmill, bike)')],
]

function Campo({ id, etiqueta, valor, onCambiar, opciones }) {
  return (
    <>
      <label className="etiqueta" htmlFor={id}>{etiqueta}</label>
      <select id={id} className="input" value={valor} onChange={(ev) => onCambiar(ev.target.value)}>
        {opciones.map(([clave, nombre]) => <option key={clave} value={clave}>{nombre}</option>)}
      </select>
    </>
  )
}

export default function FormEjercicio({ ejercicios, nombreInicial = '', grupoInicial = GRUPOS[0].id, alCrear }) {
  const [datos, setDatos] = useState({ nombre: nombreInicial, grupo: grupoInicial, medida: 'peso_reps', equipo: 'mancuerna' })
  const poner = (campo) => (valor) => setDatos((d) => ({ ...d, [campo]: valor }))
  const repetido = ejercicioLlamado(ejercicios, datos.nombre)
  const listo = datos.nombre.trim() !== '' && !repetido

  return (
    <form
      className="rut-form"
      onSubmit={(ev) => {
        ev.preventDefault()
        if (listo) alCrear(datos)
      }}
    >
      <label className="etiqueta" htmlFor="fej-nombre">{t('Nombre', 'Name')}</label>
      <input
        id="fej-nombre"
        className="input"
        value={datos.nombre}
        onChange={(ev) => poner('nombre')(ev.target.value)}
        placeholder={t('Press Arnold', 'Arnold press')}
        autoComplete="off"
      />
      {repetido && (
        <p className="nota">
          {t(
            `«${nombreEjercicio(repetido)}» ya está en la biblioteca. Búscalo en la lista o ponle otro nombre a este.`,
            `“${nombreEjercicio(repetido)}” is already in the library. Look for it in the list or give this one another name.`
          )}
        </p>
      )}
      <Campo
        id="fej-grupo"
        etiqueta={t('Músculo principal', 'Main muscle')}
        valor={datos.grupo}
        onCambiar={poner('grupo')}
        opciones={GRUPOS.map((g) => [g.id, nombreGrupo(g.id)])}
      />
      <Campo
        id="fej-medida"
        etiqueta={t('Qué se apunta en cada serie', 'What you log in each set')}
        valor={datos.medida}
        onCambiar={poner('medida')}
        opciones={MEDIDAS.map(([id, nombre]) => [id, nombre()])}
      />
      <Campo
        id="fej-equipo"
        etiqueta={t('Material', 'Equipment')}
        valor={datos.equipo}
        onCambiar={poner('equipo')}
        opciones={EQUIPAMIENTO.map((x) => [x.id, nombreEquipamiento(x.id)])}
      />
      <button type="submit" className="btn btn-primario" disabled={!listo}>
        {t('Crear ejercicio', 'Create exercise')}
      </button>
    </form>
  )
}
