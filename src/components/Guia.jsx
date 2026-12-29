import { IconoCalendario, IconoCopia, IconoEntreno, IconoInicio, IconoPeso, IconoProgreso, IconoRacha, IconoSubir } from './Iconos.jsx'
import Modal from './Modal.jsx'
import { NIVEL_HERO } from '../data/niveles.js'
import { XP_TABLA } from '../engine/xp.js'
import { t } from '../i18n/idioma.js'

const { sesionBase, porSerie, pr, semanaPerfecta } = XP_TABLA

const PUNTOS = [
  [IconoInicio, () => t('Tu personaje eres tú', 'Your character is you'), () => t(
    'Apuntas lo que haces y tu personaje avanza contigo. Todo se compara con tu punto de partida, nunca con el de nadie más.',
    'You log what you do and your character moves forward with you. Everything is measured against your own starting point, never anyone else’s.'
  )],
  [IconoSubir, () => t('XP y niveles', 'XP and levels'), () => t(
    `El XP sale solo de lo que haces: ${sesionBase} por entreno, ${porSerie} por serie, ${pr} por récord, ${semanaPerfecta} por cumplir la semana, y caminar y apuntar también suman. En el nivel ${NIVEL_HERO} eres Hero; después, cada nivel es una estrella.`,
    `XP comes only from what you do: ${sesionBase} per workout, ${porSerie} per set, ${pr} per record, ${semanaPerfecta} for completing your week, and walking and logging add up too. At level ${NIVEL_HERO} you are a Hero; after that, each level is a star.`
  )],
  [IconoRacha, () => t('La racha', 'The streak'), () => t(
    'Cuenta los entrenos que te propusiste y has cumplido. Manda la semana: puedes mover un día a otro. Descansar no rompe nada, uno perdido al mes se perdona y puedes ponerla en pausa.',
    'It counts the planned workouts you did. The week is what matters: you can move a day to another. Resting breaks nothing, one missed a month is forgiven, and you can pause it.'
  )],
  [IconoCalendario, () => t('El árbol', 'The tree'), () => t(
    'Crece un paso cada día que entrenas, caminas o apuntas algo, y cambia con las estaciones de verdad. Nunca encoge: si faltas, te espera.',
    'It grows one step every day you train, walk or log something, and it changes with the real seasons. It never shrinks: if you are away, it waits.'
  )],
  [IconoEntreno, () => t('Los atributos', 'The attributes'), () => t(
    'Fuerza sube con los entrenos y los récords. Resistencia, con los días que completas la barra de pasos y con el cardio. Constancia, con las semanas cumplidas.',
    'Strength rises with workouts and records. Endurance, with the days you fill the step bar and with cardio. Consistency, with the weeks you complete.'
  )],
  [IconoProgreso, () => t('Cuándo subir peso', 'When to add weight'), () => t(
    'Primero más repeticiones; cuando todas las series llegan arriba, un poco más de peso. La app te lo propone al entrenar y tú decides.',
    'More reps first; once every set reaches the top, a little more weight. The app suggests it while you train and you decide.'
  )],
  [IconoPeso, () => t('La báscula', 'The scale'), () => t(
    'Es solo tu gráfica: no da ni quita nada. Se enseña la media de varios días porque el peso baila de un día para otro.',
    'It is just your chart: it earns and costs nothing. It shows an average over several days because weight wobbles from one day to the next.'
  )],
  [IconoCopia, () => t('Tus datos', 'Your data'), () => t(
    'Se quedan en este dispositivo, sin cuenta ni servidor. Por eso conviene guardar una copia de vez en cuando, en Ajustes.',
    'It stays on this device, with no account and no server. That is why it is worth saving a backup now and then, in Settings.'
  )],
]

export default function Guia({ onCerrar }) {
  return (
    <Modal titulo={t('Cómo funciona', 'How it works')} abierto onCerrar={onCerrar}>
      <ul className="guia">
        {PUNTOS.map(([Icono, titulo, texto]) => (
          <li key={titulo()}>
            <Icono tam={24} />
            <span>
              <strong>{titulo()}</strong>
              <span className="texto-suave">{texto()}</span>
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
