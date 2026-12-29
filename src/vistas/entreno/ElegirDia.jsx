import { useState } from 'react'
import { IconoFlecha, IconoReloj } from '../../components/Iconos.jsx'
import { TiraMinis } from '../../components/MiniEjercicio.jsx'
import { claveDia, formatearFecha, sumarDias } from '../../engine/fechas.js'
import { semanaEnCurso } from '../../engine/motor.js'
import { minutosDeDia, proximoDia, sesionDeDia, sesionLibre } from '../../engine/sesion.js'
import { contar } from '../../i18n/formato.js'
import { t } from '../../i18n/idioma.js'

export function resumenDeDia(estado, dia) {
  const n = dia.ejercicios.length
  const ejercicios = contar(n, t('ejercicio', 'exercise'), t('ejercicios', 'exercises'))
  return n === 0 ? ejercicios : `${ejercicios} · ${t('unos', 'about')}\u00a0${minutosDeDia(estado, dia)}\u00a0min`
}

function FilaDia({ estado, dia, alPulsar }) {
  return (
    <button type="button" className="dia-fila" onClick={alPulsar}>
      <span className="dia-fila-texto">
        <span className="dia-nombre">{dia.nombre || t('Día', 'Day')}</span>
        <TiraMinis ejercicios={dia.ejercicios} />
        <span className="texto-suave dia-meta">{resumenDeDia(estado, dia)}</span>
      </span>
      <IconoFlecha tam={20} />
    </button>
  )
}

export default function ElegirDia({ estado, alEmpezar, irA, deAyerInicial = false }) {
  const [deAyer, setDeAyer] = useState(deAyerInicial)
  const hoy = claveDia()
  const ayer = sumarDias(hoy, -1)

  const cuando = () => ({ ahora: Date.now(), fechaObjetivo: deAyer ? ayer : null })
  const empezar = (rutina, dia) => alEmpezar(sesionDeDia(estado, rutina, dia, cuando()))

  const toca = proximoDia(estado)
  const diaDeHoy = semanaEnCurso(estado, hoy).dias.find((d) => d.esHoy)
  let titulo = t('Próxima gesta', 'Next quest')
  if (deAyer) titulo = t('Lo que tocaba', 'What was due')
  else if (estado.sesiones.length === 0) titulo = t('Tu primera gesta', 'Your first quest')
  else if (diaDeHoy.planificado && !diaDeHoy.hecho) titulo = t('Hoy toca', "Today's quest")

  return (
    <div className="vista">
      <h1 className="vista-titulo">{deAyer ? t('Entreno de ayer', "Yesterday's workout") : t('Entreno', 'Workout')}</h1>
      <p className="texto-suave vista-intro">
        {deAyer
          ? t(
              `Se guardará con fecha del ${formatearFecha(ayer)} y contará para tu semana.`,
              `It will be saved under ${formatearFecha(ayer)} and count toward your week.`
            )
          : diaDeHoy.hecho
            ? t('Hoy ya has entrenado. Lo de abajo puede esperar.', 'You already trained today. What is below can wait.')
            : t('Elige el día y a por ello.', 'Pick the day and go for it.')}
      </p>

      {toca && (
        <>
          <h2 className="titulo-seccion titulo-bosque">{titulo}</h2>
          <section className="panel panel-acento-bosque dia-toca">
            <div className="dia-nombre dia-nombre-grande">{toca.dia.nombre || t('Entreno', 'Workout')}</div>
            <TiraMinis ejercicios={toca.dia.ejercicios} />
            <p className="texto-suave dia-meta">{resumenDeDia(estado, toca.dia)}</p>
            <button type="button" className="btn btn-primario btn-grande" onClick={() => empezar(toca.rutina, toca.dia)}>
              {deAyer ? t('Apuntarlo', 'Log it') : t('Empezar', 'Start')}
            </button>
          </section>
        </>
      )}

      {estado.rutinas.map((rutina) => {
        const dias = rutina.dias.filter((d) => !toca || d.id !== toca.dia.id)
        if (dias.length === 0) return null
        return (
          <section key={rutina.id}>
            <h2 className="titulo-seccion">{rutina.nombre || t('Rutina', 'Routine')}</h2>
            {dias.map((dia) => <FilaDia key={dia.id} estado={estado} dia={dia} alPulsar={() => empezar(rutina, dia)} />)}
          </section>
        )
      })}

      {!toca && (
        <section className="panel vacio">
          <p>{t('Aún no tienes una rutina con ejercicios.', "You don't have a routine with exercises yet.")}</p>
          <p className="texto-suave">
            {t(
              'Una recomendada te deja listo en un toque: qué hacer, cuántas series y en qué orden.',
              'A recommended one gets you ready in one tap: what to do, how many sets and in what order.'
            )}
          </p>
          <button type="button" className="btn btn-primario" onClick={() => irA('rutinas', { ver: 'plantillas' })}>
            {t('Ver rutinas recomendadas', 'See recommended routines')}
          </button>
        </section>
      )}

      <h2 className="titulo-seccion">{t('Sin plan', 'No plan')}</h2>
      <button type="button" className="dia-fila dia-libre" onClick={() => alEmpezar(sesionLibre(t('Entreno libre', 'Free workout'), cuando()))}>
        <span className="dia-fila-texto">
          <span className="dia-nombre">{t('Entreno libre', 'Free workout')}</span>
          <span className="texto-suave dia-meta">{t('Añades ejercicios sobre la marcha', 'Add exercises as you go')}</span>
        </span>
        <IconoFlecha tam={20} />
      </button>

      {estado.perfil.creadoEl !== hoy && (
        <button type="button" className="btn btn-fantasma rut-boton-ancho" onClick={() => setDeAyer(!deAyer)}>
          <IconoReloj tam={18} />{' '}
          {deAyer ? t('Volver a hoy', 'Back to today') : t('Apuntar un entreno de ayer', "Log yesterday's workout")}
        </button>
      )}
    </div>
  )
}
