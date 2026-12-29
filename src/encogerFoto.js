// Una foto del móvil pesa varios megas y aquí solo se mira en pantalla. Se
// guarda a este tamaño como mucho: así la copia de seguridad sigue siendo
// manejable después de un año de fotos.
const LADO_MAX = 1600

export async function encogerFoto(fichero) {
  const url = URL.createObjectURL(fichero)
  try {
    const imagen = new Image()
    imagen.src = url
    await imagen.decode()
    const escala = Math.min(1, LADO_MAX / Math.max(imagen.naturalWidth, imagen.naturalHeight))
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(imagen.naturalWidth * escala)
    lienzo.height = Math.round(imagen.naturalHeight * escala)
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    const blob = await new Promise((listo) => lienzo.toBlob(listo, 'image/jpeg', 0.86))
    return blob && blob.size < fichero.size ? blob : fichero
  } catch {
    return fichero // un formato que el navegador no sabe abrir: tal cual
  } finally {
    URL.revokeObjectURL(url)
  }
}
