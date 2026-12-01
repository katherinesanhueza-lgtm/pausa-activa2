// RF-09: el video de un ejercicio puede ser un enlace de YouTube o un archivo de video
// (.mp4 o .webm), por ejemplo uno guardado en Supabase Storage. Aquí se decide qué tipo es.
import { esEnlaceYoutube, enlaceNormalizado } from './youtube.js'

// Archivo de video directo: enlace https que termina en .mp4 o .webm.
export function esArchivoDeVideo(enlace) {
  try {
    const url = new URL(String(enlace ?? '').trim())
    return url.protocol === 'https:' && /\.(mp4|webm)$/i.test(url.pathname)
  } catch {
    return false
  }
}

// 'youtube', 'archivo' o '' si el enlace no sirve.
export function tipoDeVideo(enlace) {
  if (esEnlaceYoutube(enlace)) return 'youtube'
  if (esArchivoDeVideo(enlace)) return 'archivo'
  return ''
}

export function esVideoValido(enlace) {
  return tipoDeVideo(enlace) !== ''
}

// Los de YouTube se guardan con un formato único; los archivos, tal como vienen.
export function enlaceParaGuardar(enlace) {
  return tipoDeVideo(enlace) === 'youtube' ? enlaceNormalizado(enlace) : String(enlace ?? '').trim()
}

// Archivo con tramo: el navegador lo reproduce desde "inicio" hasta "termino" (#t=inicio,termino).
export function urlArchivoConTramo(enlace, { inicio = 0, termino = null } = {}) {
  const base = String(enlace ?? '').trim().split('#')[0]
  const desde = Number(inicio) || 0
  const hasta = termino === null || termino === '' ? null : Number(termino)
  const conTermino = hasta !== null && hasta > desde

  if (!desde && !conTermino) return base
  return `${base}#t=${desde}${conTermino ? `,${hasta}` : ''}`
}
