
import { supabase } from '../lib/supabase'

// RF-08: leer, crear y editar ejercicios en Supabase.
// Los permisos los decide la base de datos (RLS): aquí solo se hacen las consultas.

// "creador" trae el nombre del autor desde perfiles. Por las reglas de acceso,
// un docente solo ve su propio perfil: para ejercicios de otros llega null.
const CAMPOS = `
  id_ejercicio,
  id_usuario_creador,
  nombre,
  descripcion,
  url_video,
  dificultad,
  categoria,
  zona_cuerpo,
  objetivo,
  instrucciones,
  duracion_segundos,
  segundo_inicio,
  segundo_termino,
  estado,
  fecha_creacion,
  creador:perfiles ( nombre, apellido )
`

// Lista los ejercicios que el usuario puede ver: los activos de todos,
// más los propios retirados (y todos, si es admin).
export async function listarEjercicios() {
  const { data, error } = await supabase
    .from('ejercicio')
    .select(CAMPOS)
    .order('fecha_creacion', { ascending: false })

  if (error) throw error

  return data || []
}

// Crea un ejercicio. "fila" viene de aFilaEjercicio(datos, idUsuario).
export async function crearEjercicio(fila) {
  const { data, error } = await supabase
    .from('ejercicio')
    .insert(fila)
    .select(CAMPOS)
    .single()

  if (error) throw error

  return data
}

// Edita un ejercicio propio. Si la regla de acceso no lo permite,
// Supabase no actualiza ninguna fila y .single() devuelve el error PGRST116.
export async function actualizarEjercicio(idEjercicio, cambios) {
  const { data, error } = await supabase
    .from('ejercicio')
    .update(cambios)
    .eq('id_ejercicio', idEjercicio)
    .select(CAMPOS)
    .single()

  if (error) throw error

  return data
}

// RF-15: el admin retira un ejercicio de la plataforma ('retirado') o lo restaura ('activo').
// Retirarlo no borra el video de YouTube: solo deja de verse en la biblioteca.
export async function cambiarEstadoEjercicio(idEjercicio, estado) {
  return actualizarEjercicio(idEjercicio, { estado })
}

// Convierte los errores de Supabase en mensajes para el docente.
export function mensajeDeError(error) {
  switch (error?.code) {
    case '42501':
      return 'No tienes permiso para publicar ejercicios. Pídele al administrador que active «Puede crear contenido» en tu cuenta.'
    case 'PGRST116':
      return 'No se encontró el ejercicio o no tienes permiso para modificarlo.'
    case '23514':
      return 'Algún dato no cumple las reglas del ejercicio. Revisa el tramo del video y la duración.'
    default:
      return 'No se pudo completar la acción. Revisa tu conexión e inténtalo de nuevo.'
  }
}
