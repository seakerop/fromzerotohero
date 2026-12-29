// Las preguntas de la bienvenida. Solo se pregunta lo que la app usa.

import ElegirDias from '../../components/ElegirDias.jsx'
import { TiraMinis } from '../../components/MiniEjercicio.jsx'
import Opciones from '../../components/Opciones.jsx'
import { EQUIPOS, plantillasFiltradas } from '../../data/plantillas-rutinas.js'
import { leerKg } from '../../engine/medidas.js'
import { nombreDiaPlantilla, nombreEquipoPlantilla, plantillaTexto } from '../../i18n/catalogo.js'
import { t } from '../../i18n/idioma.js'

function Tarjetas({ etiqueta, opciones, valor, onCambiar, enDos = false }) {
  return (
    <div className="onb-pregunta" role="group" aria-label={etiqueta}>
      <h2>{etiqueta}</h2>
      <div className={enDos ? 'onb-tarjetas onb-tarjetas-dos' : 'onb-tarjetas'}>
        {opciones.map(([id, titulo, detalle]) => (
          <button key={id} type="button" className={id === valor ? 'onb-tarjeta onb-tarjeta-activa' : 'onb-tarjeta'} aria-pressed={id === valor} onClick={() => onCambiar(id)}>
            <strong>{titulo}</strong>
            {detalle && <span className="texto-suave">{detalle}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}

export const Nombre = {
  titulo: () => t('¿Cómo te llamamos?', 'What shall we call you?'),
  frase: () => t('Tu nombre o un apodo. Solo lo ves tú.', 'Your name or a nickname. Only you see it.'),
  listo: (r) => r.apodo.trim() !== '',
  Cuerpo: ({ r, poner, alSeguir }) => (
    <form onSubmit={(ev) => { ev.preventDefault(); alSeguir() }}>
      <input
        className="input onb-nombre"
        type="text"
        maxLength={20}
        autoFocus
        autoComplete="off"
        enterKeyHint="next"
        aria-label={t('Tu nombre', 'Your name')}
        value={r.apodo}
        onChange={(ev) => poner({ apodo: ev.target.value })}
      />
    </form>
  ),
}

export const Partida = {
  titulo: () => t('Tu punto de partida', 'Your starting point'),
  frase: () => t('Aquí se compite contra uno mismo: esto solo marca de dónde sales.', 'Here you compete against yourself: this only marks where you start.'),
  listo: (r) => r.experiencia !== null && r.pasosDia !== null && (r.peso.trim() === '' || leerKg(r.peso) !== null),
  Cuerpo: ({ r, poner }) => (
    <>
      <Tarjetas
        etiqueta={t('¿Has entrenado con pesas?', 'Have you trained with weights?')}
        opciones={[
          ['ninguna', t('Nunca', 'Never'), t('Empiezo de cero', 'Starting from zero')],
          ['algo', t('A temporadas', 'On and off'), t('Me suenan los ejercicios', 'I know the exercises')],
          ['habitual', t('Entreno con regularidad', 'I train regularly'), t('Ya tengo mis pesos', 'I already have my weights')],
        ]}
        valor={r.experiencia}
        onCambiar={(experiencia) => poner({ experiencia })}
      />
      <Tarjetas
        enDos
        etiqueta={t('¿Cuántos pasos das al día?', 'How many steps do you take a day?')}
        opciones={[
          [2000, t('Menos de 3.000', 'Under 3,000')],
          [4500, t('De 3.000 a 6.000', '3,000 to 6,000')],
          [8000, t('De 6.000 a 10.000', '6,000 to 10,000')],
          [12000, t('Más de 10.000', 'Over 10,000')],
          [3000, t('No lo sé', 'I do not know')],
        ]}
        valor={r.pasosDia}
        onCambiar={(pasosDia) => poner({ pasosDia })}
      />
      <label className="onb-pregunta onb-peso">
        <span>
          <strong>{t('Tu peso hoy', 'Your weight today')}</strong>
          <span className="texto-suave">{t('Si quieres. Es el primer punto de tu gráfica y nada más.', 'If you like. It is the first dot on your chart and nothing else.')}</span>
        </span>
        <span className="onb-peso-campo">
          <input
            className="input"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={r.peso.trim() !== '' && leerKg(r.peso) === null}
            value={r.peso}
            onChange={(ev) => poner({ peso: ev.target.value })}
          />
          kg
        </span>
      </label>
    </>
  ),
}

export const Plan = {
  titulo: () => t('Tu plan', 'Your plan'),
  frase: () => t('Con tres días basta y sobra para empezar. Lo cambias cuando quieras.', 'Three days is plenty to start with. Change it whenever you like.'),
  listo: () => true,
  Cuerpo: ({ r, poner }) => (
    <>
      <Tarjetas
        etiqueta={t('¿Dónde entrenas?', 'Where do you train?')}
        opciones={EQUIPOS.map(([id, nombre]) => [
          id,
          nombreEquipoPlantilla(id, nombre),
          {
            gym: t('Máquinas, barras y mancuernas', 'Machines, barbells and dumbbells'),
            casa: t('Sin material', 'No equipment'),
            calistenia: t('Con una barra o un parque cerca', 'With a pull-up bar or a park nearby'),
          }[id],
        ])}
        valor={r.dondeEntrena}
        onCambiar={(dondeEntrena) => poner({ dondeEntrena, plantillaId: null })}
      />
      <div className="onb-pregunta">
        <h2>{t('¿Qué días?', 'Which days?')}</h2>
        <ElegirDias dias={r.dias} onCambiar={(dias) => poner({ dias, plantillaId: null })} />
        <p className="texto-suave">
          {r.dias.length === 0
            ? t('Sin días fijos también vale: los eliges luego en Ajustes.', 'No fixed days is fine too: pick them later in Settings.')
            : t('Si una semana entrenas otros días, cuentan igual.', 'If one week you train on other days, they count just the same.')}
        </p>
      </div>
    </>
  ),
}

// Las recomendadas para ese sitio y esos días. Sin gimnasio no hay de 4 ni de
// 5 días: se propone la de 3.
function opcionesPara({ dias, dondeEntrena }) {
  const cuantos = Math.min(5, Math.max(2, dias.length || 3))
  const opciones = plantillasFiltradas(cuantos, dondeEntrena)
  return opciones.length > 0 ? opciones : plantillasFiltradas(3, dondeEntrena)
}

export function plantillaElegida(r) {
  const opciones = opcionesPara(r)
  return opciones.find((p) => p.id === r.plantillaId) || opciones[0]
}

export const Rutina = {
  titulo: () => t('Tu primera rutina', 'Your first routine'),
  frase: () => t('La que recomendamos para ese plan. Luego la haces tuya: quitar, cambiar o empezar otra.', 'The one we recommend for that plan. Then make it yours: remove, swap or start another.'),
  listo: () => true,
  seguir: () => t('Usar esta rutina', 'Use this routine'),
  Cuerpo: ({ r, poner, alSaltar }) => {
    const opciones = opcionesPara(r)
    const plantilla = plantillaElegida(r)
    const { nombre, resumen } = plantillaTexto(plantilla)
    return (
      <>
        {opciones.length > 1 && (
          <Opciones
            enFila
            etiqueta={t('Opciones', 'Options')}
            opciones={opciones.map((p) => [p.id, plantillaTexto(p).nombre])}
            valor={plantilla.id}
            onCambiar={(plantillaId) => poner({ plantillaId })}
          />
        )}
        <section className="panel panel-acento-oro">
          <h2 className="pl-nombre">{nombre}</h2>
          <p className="texto-suave">{resumen}</p>
          {plantilla.dias.map((dia, i) => (
            <div key={i} className="onb-dia">
              <strong>{nombreDiaPlantilla(plantilla, i)}</strong>
              <TiraMinis ejercicios={dia.ejercicios} />
            </div>
          ))}
        </section>
        <button type="button" className="btn btn-fantasma" onClick={alSaltar}>{t('Prefiero montar la mía', 'I would rather build my own')}</button>
      </>
    )
  },
}
