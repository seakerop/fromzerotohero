// Tabla de niveles (CONTRACT.md §9). XP_SUBIR[n] = XP para pasar del nivel
// n+1 al n+2 (índice 0 = subir del nivel 1). Total hasta nivel 25: 18.410.

export const XP_SUBIR = [
  100, 115, 130, 150, 175, 200, 230, 265, 305, 350, 405, 465,
  535, 615, 710, 815, 935, 1075, 1240, 1425, 1635, 1880, 2165, 2490,
]

// Nivel en el que se llega a la última etapa del viaje.
export const NIVEL_HERO = 25

// Después de Hero el camino sigue: cada nivel cuesta siempre lo mismo (más o
// menos un mes de constancia) y suma una estrella.
export const XP_POR_ESTRELLA = 2600
