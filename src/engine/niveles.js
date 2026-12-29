// Nivel a partir del XP acumulado (CONTRACT.md §9).

import { NIVEL_HERO, XP_POR_ESTRELLA, XP_SUBIR } from '../data/niveles.js'
import { etapaDeNivel } from '../data/etapas.js'

export function nivelDesdeXp(xp) {
  let nivel = 1
  let restante = Math.max(0, xp)
  for (const coste of XP_SUBIR) {
    if (restante < coste) {
      return detalle(nivel, restante, coste, 0)
    }
    restante -= coste
    nivel += 1
  }
  const estrellas = Math.floor(restante / XP_POR_ESTRELLA)
  return detalle(NIVEL_HERO + estrellas, restante - estrellas * XP_POR_ESTRELLA, XP_POR_ESTRELLA, estrellas)
}

function detalle(nivel, xpEnNivel, xpParaSubir, estrellas) {
  return {
    nivel,
    etapa: etapaDeNivel(nivel),
    xpEnNivel,
    xpParaSubir,
    progreso: xpEnNivel / xpParaSubir,
    estrellas,
  }
}
