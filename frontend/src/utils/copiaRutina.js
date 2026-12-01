// RF-05b: copiar una rutina pública (o compartida), adaptarla y guardarla como propia.
// No depende de Vue ni de Supabase. Los nombres de los campos son los de las tablas
// rutina, rutina_partes y rutina_ejercicio.

export const LARGO_MAXIMO_COPIA = { nombre: 150, credito: 200 }
export const INTENSIDADES = ['Baja', 'Media', 'Alta'] // las mismas de la página de rutinas

const limpio = valor => (typeof valor === 'string' ? valor.trim() : '')

function recortar(texto, largo) {
  return texto.length > largo ? `${texto.slice(0, largo - 1).trimEnd()}…` : texto
}

// Nombre sugerido para la copia: "Pausa de la mañana (copia)".
export function nombreDeCopia(nombre) {
  const sufijo = ' (copia)'
  return `${recortar(limpio(nombre), LARGO_MAXIMO_COPIA.nombre - sufijo.length)}${sufijo}`
}

// Texto del crédito que se guarda en la copia: «Título» de Nombre Apellido.
// Si la rutina ya era una copia, se mantiene el crédito de su autor original.
// Un docente no puede ver el perfil de otros (RLS): en ese caso el crédito lleva solo el título.
export function creditoDeCopia(original) {
  const heredado = limpio(original?.credito_autor_original)
  if (heredado) return heredado

  const creador = original?.creador
  const autor = creador ? limpio(`${creador.nombre ?? ''} ${creador.apellido ?? ''}`) : ''
  const sufijo = autor ? ` de ${autor}` : ''
  const titulo = recortar(limpio(original?.nombre), LARGO_MAXIMO_COPIA.credito - sufijo.length - 2)
  return `«${titulo}»${sufijo}`
}

// Partes y ejercicios de la rutina original, listos para editar.
// Los ejercicios que el usuario ya no puede ver (por ejemplo, retirados) quedan fuera.
export function prepararCopia(original, filasPartes = [], filasEjercicios = []) {
  const partesOrdenadas = [...filasPartes].sort((a, b) => a.orden - b.orden)
  const partes = partesOrdenadas.length
    ? partesOrdenadas.map(parte => ({ tipo: parte.tipo, nombre: parte.nombre }))
    : [{ tipo: 'sesion', nombre: 'Ejercicios de la pausa' }]
  const indiceDeParte = new Map(partesOrdenadas.map((parte, indice) => [parte.id_rutina_parte, indice]))

  const disponibles = filasEjercicios.filter(fila => fila.ejercicio)
  const items = disponibles
    .map(fila => ({ ejercicio: fila.ejercicio, parte: indiceDeParte.get(fila.id_rutina_parte) ?? 0, orden: fila.orden }))
    .sort((a, b) => a.parte - b.parte || a.orden - b.orden)
    .map(({ ejercicio, parte }) => ({ ejercicio, parte }))

  return {
    datos: {
      nombre: nombreDeCopia(original?.nombre),
      descripcion: limpio(original?.descripcion),
      intensidad: INTENSIDADES.includes(original?.intensidad) ? original.intensidad : 'Media',
      visibilidad: 'privada',
    },
    partes,
    items,
    omitidos: filasEjercicios.length - disponibles.length,
  }
}

// Mueve un ejercicio una posición, sin sacarlo de su parte. Devuelve una lista nueva.
export function moverItem(items, indice, desplazamiento) {
  const destino = indice + desplazamiento
  if (destino < 0 || destino >= items.length) return items
  if (items[destino].parte !== items[indice].parte) return items
  const copia = [...items]
  ;[copia[indice], copia[destino]] = [copia[destino], copia[indice]]
  return copia
}

export function validarCopia(datos, items) {
  const errores = {}
  const nombre = limpio(datos.nombre)
  if (!nombre) errores.nombre = 'Escribe un nombre para tu copia.'
  else if (nombre.length > LARGO_MAXIMO_COPIA.nombre) errores.nombre = `El nombre puede tener hasta ${LARGO_MAXIMO_COPIA.nombre} caracteres.`
  if (!['privada', 'publica'].includes(datos.visibilidad)) errores.visibilidad = 'Elige quién puede ver la copia.'
  if (!items.length) errores.ejercicios = 'La copia necesita al menos un ejercicio.'
  return errores
}

// Fila para insertar en rutina.
export function aFilaCopia(datos, original, idUsuario) {
  return {
    id_usuario_creador: idUsuario,
    copia_de: original.id_rutina,
    credito_autor_original: creditoDeCopia(original),
    nombre: limpio(datos.nombre),
    descripcion: limpio(datos.descripcion) || null,
    intensidad: datos.intensidad,
    visibilidad: datos.visibilidad,
    estado: 'activa',
  }
}

// Filas para rutina_partes (orden 1, 2, 3…).
export function aFilasPartes(partes, idRutina) {
  return partes.map((parte, indice) => ({ id_rutina: idRutina, tipo: parte.tipo, nombre: parte.nombre, orden: indice + 1 }))
}

// Filas para rutina_ejercicio. idsPartes[i] es el id que recibió la parte i al guardarse.
// El orden se cuenta dentro de cada parte, como lo lee el reproductor.
export function aFilasEjercicios(items, idRutina, idsPartes) {
  const contadores = new Map()
  return items.map(item => {
    const orden = (contadores.get(item.parte) ?? 0) + 1
    contadores.set(item.parte, orden)
    return {
      id_rutina: idRutina,
      id_rutina_parte: idsPartes[item.parte],
      id_ejercicio: item.ejercicio.id_ejercicio,
      orden,
    }
  })
}
