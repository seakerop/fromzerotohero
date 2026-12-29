// Persistencia local — IndexedDB `fzth` v1, sin librerías (CONTRACT.md §6).
// La conexión se abre una sola vez y se reutiliza en todo el módulo db.

const NOMBRE_BD = 'fzth'
const VERSION_BD = 1
const STORE_ESTADO = 'estado'
const STORE_FOTOS = 'fotos'
const CLAVE_ESTADO = 'v2'
// Donde guardaba la app hasta diciembre de 2026. Solo se lee la primera vez y
// no se vuelve a tocar: si queda abierta una ventana con aquella versión, lo
// único que puede pisar es esto.
const CLAVE_ANTIGUA = 'v1'
// Cambia en cada guardado: así una ventana sabe si ha escrito otra.
const CLAVE_MARCA = 'marca'

let promesaBD = null
// Durante el borrado total no se admite ni una escritura más: sin esto, el
// guardado al ocultarse la página podía RESUCITAR lo recién borrado (el fallo
// de «Borrar todos los datos» en iOS).
let borrando = false
// Lo último que esta ventana ha leído o guardado.
let enDisco = { estado: null, marca: undefined }

// Abre (o reutiliza) la conexión con la BD. Si el navegador la cierra por su
// cuenta, la siguiente operación vuelve a abrirla.
export function abrirBD() {
  if (promesaBD) return promesaBD
  promesaBD = new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(NOMBRE_BD, VERSION_BD)
    peticion.onupgradeneeded = () => {
      const bd = peticion.result
      if (!bd.objectStoreNames.contains(STORE_ESTADO)) {
        bd.createObjectStore(STORE_ESTADO)
      }
      if (!bd.objectStoreNames.contains(STORE_FOTOS)) {
        bd.createObjectStore(STORE_FOTOS, { keyPath: 'id' })
      }
    }
    peticion.onsuccess = () => {
      const bd = peticion.result
      bd.onclose = () => { promesaBD = null }
      // Si otra ventana trae una versión nueva de la base, se suelta la
      // conexión: mientras siga abierta, la otra no puede seguir.
      bd.onversionchange = () => {
        bd.close()
        promesaBD = null
      }
      resolver(bd)
    }
    peticion.onerror = () => {
      promesaBD = null
      rechazar(peticion.error || new Error('No se pudo abrir la base de datos local'))
    }
  })
  return promesaBD
}

// Ejecuta `operar(store)` en una transacción y resuelve con el resultado de la
// petición devuelta. Helper interno del módulo db (lo usa también fotos.js).
//
// iOS cierra a veces la conexión mientras la app duerme y no avisa: el primer
// intento falla y con una conexión nueva funciona. Por eso se prueba dos veces.
export async function enTransaccion(store, modo, operar) {
  const intentar = () => (borrando && modo === 'readwrite' ? undefined : unaTransaccion([store], modo, operar))
  try {
    return await intentar()
  } catch (error) {
    if (error && error.name === 'QuotaExceededError') throw error
    promesaBD = null
    return intentar()
  }
}

async function unaTransaccion(stores, modo, operar) {
  const bd = await abrirBD()
  return new Promise((resolver, rechazar) => {
    const transaccion = bd.transaction(stores, modo)
    const peticion = operar(...stores.map((nombre) => transaccion.objectStore(nombre)))
    transaccion.oncomplete = () => resolver(peticion ? peticion.result : undefined)
    transaccion.onabort = () => rechazar(transaccion.error || new Error('Operación cancelada en la base de datos'))
    transaccion.onerror = () => rechazar(transaccion.error || new Error('Error al acceder a la base de datos'))
  })
}

const leerClave = (clave) => enTransaccion(STORE_ESTADO, 'readonly', (store) => store.get(clave))
const nuevaMarca = () => `${Date.now()}-${Math.random()}`

// La marca va primero: si otra ventana guarda entre las dos lecturas, se nota
// en la siguiente. Sin marca, esta versión aún no ha guardado nada y vale lo
// antiguo; con marca y sin estado, es que se ha borrado todo.
async function leer() {
  const marca = await leerClave(CLAVE_MARCA)
  const bruto = await leerClave(marca === undefined ? CLAVE_ANTIGUA : CLAVE_ESTADO)
  return { marca, bruto: bruto ?? null }
}

// Lo guardado tal cual, sin migrar: para la copia de emergencia.
export async function leerEstadoCrudo() {
  return (await leer()).bruto
}

// Carga el estado guardado (o null si aún no hay nada) aplicando migrar().
export async function cargarEstado() {
  const { marca, bruto } = await leer()
  const estado = bruto === null ? null : migrar(bruto)
  enDisco = { estado, marca }
  return estado
}

// Guarda el estado de inmediato (App espera un poco antes de llamar). Si es el
// mismo que ya está guardado no escribe: una ventana sin nada nuevo pisaría lo
// que se haya apuntado en otra.
export async function guardarEstado(estado) {
  if (estado === enDisco.estado) return
  const marca = nuevaMarca()
  await enTransaccion(STORE_ESTADO, 'readwrite', (store) => {
    store.put(estado, CLAVE_ESTADO) // antes que la marca, que sola significa «borrado»
    return store.put(marca, CLAVE_MARCA)
  })
  enDisco = { estado, marca }
}

// Al volver a esta ventana, lo que haya guardado otra mientras tanto (la app
// instalada y una pestaña comparten los datos). undefined si no hay nada nuevo
// o si aquí queda algo sin guardar; null si lo han borrado todo.
export async function loDeOtraVentana(estado) {
  if (estado !== enDisco.estado) return undefined
  const marca = await leerClave(CLAVE_MARCA)
  if (marca === enDisco.marca) return undefined
  if (marca === undefined) {
    // No lo ha borrado nadie (quedaría la marca): lo ha vaciado el navegador, y
    // lo de esta ventana es lo único que queda. Se volverá a guardar.
    enDisco = { estado: null, marca }
    return undefined
  }
  return cargarEstado()
}

// Borra todo lo de este dispositivo y deja el módulo inerte hasta la recarga.
// Vacía los almacenes en vez de borrar la base, que obligaba a esperar a que
// la soltaran las demás ventanas. Queda solo una marca, para que se enteren.
export async function borrarTodo() {
  borrando = true
  promesaBD = null // en iOS la conexión de siempre puede estar muerta
  try {
    await unaTransaccion([STORE_ESTADO, STORE_FOTOS], 'readwrite', (estado, fotos) => {
      estado.clear()
      fotos.clear()
      estado.put(nuevaMarca(), CLAVE_MARCA)
    })
  } catch (error) {
    borrando = false
    throw error
  }
}

/* ---- migrar: normaliza cualquier objeto al modelo completo de §4 ---- */

const EXPERIENCIAS = ['ninguna', 'algo', 'habitual']

export function esObjeto(valor) {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

const ES_DIA = /^\d{4}-\d{2}-\d{2}$/
const esNumero = (x) => Number.isFinite(x)
const esTexto = (x) => typeof x === 'string'
export const conFecha = (x) => esObjeto(x) && ES_DIA.test(x.fecha)
const conEjercicio = (x) => esObjeto(x) && esTexto(x.ejercicioId)
const esMeta = (x) => esObjeto(x) && esNumero(x.objetivo) && (x.tipo !== 'marca' || conEjercicio(x))
const texto = (x) => (esTexto(x) ? x : '')

// Se queda con los elementos que valen. Uno solo roto (una copia tocada a
// mano, un fallo antiguo) dejaba la app sin abrir para siempre: mejor perder
// ese. Hay que decir siempre qué lleva la lista: no todas son de objetos.
function lista(valor, vale) {
  return Array.isArray(valor) ? valor.filter(vale) : []
}

function numero(valor, defecto) {
  return Number.isFinite(valor) ? valor : defecto
}

function numeroONulo(valor) {
  return Number.isFinite(valor) ? valor : null
}

function migrarPerfil(bruto) {
  // Sin perfil no hay personaje: App muestra el onboarding.
  if (!esObjeto(bruto)) return null
  return {
    ...bruto,
    apodo: texto(bruto.apodo),
    experiencia: EXPERIENCIAS.includes(bruto.experiencia) ? bruto.experiencia : 'ninguna',
    creadoEl: typeof bruto.creadoEl === 'string' ? bruto.creadoEl : null,
  }
}

function migrarBaseline(bruto) {
  const b = esObjeto(bruto) ? bruto : {}
  return {
    ...b,
    pasosDia: numero(b.pasosDia, 4000),
    diasEjercicioSemana: numero(b.diasEjercicioSemana, 0),
    pesoInicialKg: numeroONulo(b.pesoInicialKg),
    historial: lista(b.historial, conFecha),
    ultimaRecalibracion: typeof b.ultimaRecalibracion === 'string' ? b.ultimaRecalibracion : null,
  }
}

function migrarAjustes(bruto) {
  const b = esObjeto(bruto) ? bruto : {}
  return {
    ...b,
    diasPlanificados: lista(b.diasPlanificados, esNumero),
    descansoSeg: numero(b.descansoSeg, 90),
    // null = sin meta propia: se deriva del baseline (engine/xp.metaPasosDe).
    metaPasos: numeroONulo(b.metaPasos),
    ...(b.planesPasados && { planesPasados: lista(b.planesPasados, (p) => esObjeto(p) && ES_DIA.test(p.hasta) && Array.isArray(p.dias)) }),
    ...(b.pausas && { pausas: lista(b.pausas, (p) => esObjeto(p) && ES_DIA.test(p.desde)) }),
  }
}

function migrarContadores(bruto) {
  const b = esObjeto(bruto) ? bruto : {}
  return {
    ...b,
    sesionesTotales: numero(b.sesionesTotales, 0),
    prsTotales: numero(b.prsTotales, 0),
    diasPasosSobreBaseline: numero(b.diasPasosSobreBaseline, 0),
    semanasPerfectasClaves: lista(b.semanasPerfectasClaves, esTexto),
  }
}

function migrarProgreso(bruto) {
  const b = esObjeto(bruto) ? bruto : {}
  const logros = Object.entries(esObjeto(b.logros) ? b.logros : {}).filter(([, fecha]) => esTexto(fecha))
  return {
    ...b,
    xp: numero(b.xp, 0),
    logros: Object.fromEntries(logros),
    contadores: migrarContadores(b.contadores),
    rachaMejor: numero(b.rachaMejor, 0),
    xpLog: lista(b.xpLog, conFecha),
  }
}

function migrarSesion(sesion) {
  const serie = (s) => ({ ...s, pesoKg: numero(s.pesoKg, 0), reps: numero(s.reps, 0) })
  const ejercicios = lista(sesion.ejercicios, conEjercicio).map((ej) => ({ ...ej, series: lista(ej.series, esObjeto).map(serie) }))
  return { ...sesion, nombreDia: texto(sesion.nombreDia), ejercicios }
}

function migrarRutina(rutina) {
  const dias = lista(rutina.dias, esObjeto).map((dia) => (
    { ...dia, nombre: texto(dia.nombre), ejercicios: lista(dia.ejercicios, conEjercicio) }
  ))
  return { ...rutina, nombre: texto(rutina.nombre), dias }
}

function migrarSuplementos(bruto) {
  if (!esObjeto(bruto)) return null
  const tomas = Object.entries(esObjeto(bruto.tomas) ? bruto.tomas : {}).map(([dia, ids]) => [dia, lista(ids, esTexto)])
  return { ...bruto, pauta: lista(bruto.pauta, esTexto), tomas: Object.fromEntries(tomas) }
}

function migrarCuerpo(bruto) {
  const b = esObjeto(bruto) ? bruto : {}
  return {
    ...b,
    pesos: lista(b.pesos, (x) => conFecha(x) && esNumero(x.kg)),
    medidas: lista(b.medidas, conFecha),
    fotos: lista(b.fotos, conFecha),
  }
}

// Toma un objeto cualquiera y devuelve un estado con TODOS los campos del
// modelo §4: defaults donde falte algo, sin destruir los datos presentes (los
// campos desconocidos se conservan; solo se descarta lo que no hay por dónde
// coger).
export function migrar(bruto) {
  const b = esObjeto(bruto) ? bruto : {}
  return {
    ...b,
    version: 1,
    perfil: migrarPerfil(b.perfil),
    baseline: migrarBaseline(b.baseline),
    ajustes: migrarAjustes(b.ajustes),
    progreso: migrarProgreso(b.progreso),
    ejercicios: lista(b.ejercicios, (x) => esObjeto(x) && esTexto(x.id) && esTexto(x.nombre)),
    rutinas: lista(b.rutinas, esObjeto).map(migrarRutina),
    sesiones: lista(b.sesiones, conFecha).map(migrarSesion),
    sesionActiva: esObjeto(b.sesionActiva) ? migrarSesion(b.sesionActiva) : null,
    pasos: lista(b.pasos, (x) => conFecha(x) && esNumero(x.pasos)),
    cuerpo: migrarCuerpo(b.cuerpo),
    ...(b.metas && { metas: lista(b.metas, esMeta).map((m) => ({ ...m, inicial: numero(m.inicial, 0) })) }),
    ...(b.suplementos && { suplementos: migrarSuplementos(b.suplementos) }),
  }
}
