# FromZeroToHero

PWA para gamificar mi progreso en el gimnasio. Yo soy el personaje: empiezo
siendo Zero y voy subiendo hasta Hero, con un árbol que crece un poco cada día
que entreno, camino o apunto algo. Hecha con React y Vite, sin backend: todo se
guarda en el propio dispositivo (IndexedDB) y se instala como app en el móvil.

Está en https://seakerop.github.io/fromzerotohero/

La regla más importante del diseño: el XP sale siempre de acciones (entrenar,
caminar, registrar datos, batir récords), nunca del peso corporal. La báscula
es una gráfica más; el número no da puntos ni castiga.

## Qué hace

- Rutinas por días con una biblioteca de 104 ejercicios dibujados y explicados.
  Para empezar hay rutinas recomendadas de gimnasio, casa y calistenia.
- Modo entreno pensado para usarlo con el móvil en el banco: botones grandes,
  lo que hiciste la última vez, una propuesta de cuándo subir peso y el
  descanso con aviso.
- Récords automáticos por peso y por 1RM estimado (fórmula de Epley). La
  primera vez que haces un ejercicio solo pone el listón: no hay récord
  regalado.
- La racha va por semanas: mover un entreno de día no la rompe, descansar
  tampoco, y se puede poner en pausa.
- Pasos, peso con media de 7, 14 o 30 días, medidas y fotos.
- Metas propias, 38 logros y tres atributos (Fuerza, Resistencia, Constancia)
  que se miden contra tu punto de partida, no contra números absolutos.
- Funciona sin conexión y está en español y en inglés.
- Copia de seguridad en un archivo, fotos incluidas.

## Correr en local

    npm install
    npm run dev

Los tests van con `npm test`, los iconos se regeneran con `npm run iconos` y la
imagen del enlace con `node scripts/portada.mjs`.

Hay una versión para iPhone hecha con Capacitor que lee los pasos de Apple
Salud, todavía sin probar en un móvil. Los pasos para compilarla están en
`docs/IOS-SALUD.md`.
