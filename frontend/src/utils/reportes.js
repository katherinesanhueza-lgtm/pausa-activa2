// RF-16: reportes de contenido (motivos, validación y agrupación para el admin).
// No dependen de Vue ni de Supabase, así se pueden probar con: npm test

// En la base se guarda "valor"; en pantalla se muestra "texto".
export const MOTIVOS_REPORTE = [
  { valor: 'menores', texto: 'Aparecen menores de edad' },
  { valor: 'derechos_autor', texto: 'Derechos de autor' },
  { valor: 'inapropiado', texto: 'Contenido inapropiado' },
  { valor: 'otro', texto: 'Otro motivo' },
]

export const LARGO_MAXIMO_DETALLE = 500

export function reporteVacio() {
  return { motivo: '', descripcion: '' }
}

// Devuelve un mensaje por campo con error. Si está vacío, el reporte es válido.
export function validarReporte(datos) {
  const errores = {}
  const detalle = (datos.descripcion || '').trim()

  if (!MOTIVOS_REPORTE.some(opcion => opcion.valor === datos.motivo)) {
    errores.motivo = 'Elige el motivo del reporte.'
  }
  if (datos.motivo === 'otro' && !detalle) {
    errores.descripcion = 'Cuéntanos cuál es el problema.'
  } else if (detalle.length > LARGO_MAXIMO_DETALLE) {
    errores.descripcion = `Escribe como máximo ${LARGO_MAXIMO_DETALLE} caracteres.`
  }

  return errores
}

// Fila para la tabla reporte. Se reporta un ejercicio o una rutina, nunca los dos.
export function aFilaReporte(datos, { idUsuario, idEjercicio = null, idRutina = null }) {
  return {
    id_usuario_reporta: idUsuario,
    id_ejercicio: idEjercicio,
    id_rutina: idRutina,
    motivo: datos.motivo,
    descripcion: (datos.descripcion || '').trim() || null,
  }
}

// Junta los reportes pendientes por contenido, para que el admin decida una vez
// por ejercicio (o rutina). Primero los que tienen más reportes; si empatan,
// el que recibió un reporte más reciente.
export function agruparReportes(reportes) {
  const grupos = new Map()

  for (const reporte of reportes) {
    const esEjercicio = reporte.id_ejercicio !== null && reporte.id_ejercicio !== undefined
    const clave = esEjercicio ? `ejercicio-${reporte.id_ejercicio}` : `rutina-${reporte.id_rutina}`

    if (!grupos.has(clave)) {
      grupos.set(clave, {
        clave,
        tipo: esEjercicio ? 'ejercicio' : 'rutina',
        idContenido: esEjercicio ? reporte.id_ejercicio : reporte.id_rutina,
        contenido: (esEjercicio ? reporte.ejercicio : reporte.rutina) ?? null,
        reportes: [],
        motivos: {},
        ultimo: reporte.fecha_reporte,
      })
    }

    const grupo = grupos.get(clave)
    grupo.reportes.push(reporte)
    grupo.motivos[reporte.motivo] = (grupo.motivos[reporte.motivo] || 0) + 1
    if (reporte.fecha_reporte > grupo.ultimo) grupo.ultimo = reporte.fecha_reporte
  }

  return [...grupos.values()].sort((a, b) => {
    if (b.reportes.length !== a.reportes.length) return b.reportes.length - a.reportes.length
    return String(b.ultimo).localeCompare(String(a.ultimo))
  })
}
