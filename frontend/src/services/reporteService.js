import { supabase } from '../lib/supabase'

// RF-16: reportes de contenido en Supabase (tabla reporte).
// Por las reglas de acceso (RLS), cada usuario crea y ve sus propios reportes,
// y solo el admin ve todos y los resuelve.

// Para el panel del admin: el reporte, quién lo hizo y el ejercicio reportado con su autor.
const CAMPOS_ADMIN = `
  id_reporte,
  id_ejercicio,
  id_rutina,
  motivo,
  descripcion,
  estado,
  fecha_reporte,
  reporta:perfiles ( nombre, apellido ),
  ejercicio (
    id_ejercicio,
    nombre,
    estado,
    creador:perfiles ( nombre, apellido )
  )
`

// "fila" viene de aFilaReporte(datos, { idUsuario, idEjercicio }).
export async function crearReporte(fila) {
  const { error } = await supabase
    .from('reporte')
    .insert(fila)

  if (error) throw error
}

// Ids de los ejercicios que el usuario ya reportó y siguen sin revisar,
// para no pedirle que los reporte de nuevo.
export async function ejerciciosQueReporte(idUsuario) {
  const { data, error } = await supabase
    .from('reporte')
    .select('id_ejercicio')
    .eq('id_usuario_reporta', idUsuario)
    .eq('estado', 'pendiente')
    .not('id_ejercicio', 'is', null)

  if (error) throw error

  return (data || []).map(fila => fila.id_ejercicio)
}

// Admin: reportes de ejercicios sin revisar, del más nuevo al más antiguo.
// Los de rutinas se suman cuando exista el módulo de rutinas (RF-05).
export async function listarReportesPendientes() {
  const { data, error } = await supabase
    .from('reporte')
    .select(CAMPOS_ADMIN)
    .eq('estado', 'pendiente')
    .not('id_ejercicio', 'is', null)
    .order('fecha_reporte', { ascending: false })

  if (error) throw error

  return data || []
}

// Admin: cierra varios reportes con su decisión ('retirar' o 'descartar').
export async function resolverReportes(idsReportes, decision) {
  const { data, error } = await supabase
    .from('reporte')
    .update({
      estado: 'resuelto',
      decision_admin: decision,
      fecha_resolucion: new Date().toISOString(),
    })
    .in('id_reporte', idsReportes)
    .select('id_reporte')

  if (error) throw error

  // Si la regla de acceso no lo permite, Supabase no cambia ninguna fila.
  if (!data?.length) {
    const sinPermiso = new Error('No se pudo resolver el reporte')
    sinPermiso.code = '42501'
    throw sinPermiso
  }

  return data
}

export function mensajeDeError(error) {
  if (error?.code === '42501') {
    return 'No tienes permiso para hacer esto.'
  }
  return 'No se pudo completar la acción. Revisa tu conexión e inténtalo de nuevo.'
}
