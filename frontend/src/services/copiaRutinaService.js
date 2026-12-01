import { supabase } from '../lib/supabase'
import { aFilaCopia, aFilasPartes, aFilasEjercicios } from '../utils/copiaRutina.js'

// RF-05b: leer una rutina para copiarla y guardar la copia como propia.
// Los permisos los decide la base de datos (RLS): solo se puede leer una rutina
// pública, propia o compartida, y solo crea rutinas quien tiene permiso.

// Trae la rutina original con sus partes y ejercicios.
// "creador" llega null para un docente, porque no puede ver perfiles de otros.
export async function obtenerRutinaParaCopiar(idRutina) {
  const [rutina, partes, ejercicios] = await Promise.all([
    supabase
      .from('rutina')
      .select('id_rutina, nombre, descripcion, intensidad, credito_autor_original, creador:perfiles ( nombre, apellido )')
      .eq('id_rutina', idRutina)
      .single(),
    supabase
      .from('rutina_partes')
      .select('id_rutina_parte, tipo, nombre, orden')
      .eq('id_rutina', idRutina),
    supabase
      .from('rutina_ejercicio')
      .select('id_rutina_parte, orden, ejercicio:ejercicio!rutina_ejercicio_id_ejercicio_fkey ( id_ejercicio, nombre, duracion_segundos )')
      .eq('id_rutina', idRutina),
  ])

  const error = rutina.error || partes.error || ejercicios.error
  if (error) throw error

  return { rutina: rutina.data, partes: partes.data ?? [], ejercicios: ejercicios.data ?? [] }
}

// Guarda la copia: la rutina, sus partes y sus ejercicios.
// Si algo falla a mitad de camino, borra la rutina para no dejar una copia incompleta.
export async function guardarCopia({ original, datos, partes, items, idUsuario }) {
  const { data: rutina, error } = await supabase
    .from('rutina')
    .insert(aFilaCopia(datos, original, idUsuario))
    .select('id_rutina')
    .single()
  if (error) throw error

  try {
    const { data: partesGuardadas, error: errorPartes } = await supabase
      .from('rutina_partes')
      .insert(aFilasPartes(partes, rutina.id_rutina))
      .select('id_rutina_parte, orden')
    if (errorPartes) throw errorPartes

    // La parte i se guardó con orden i + 1.
    const idsPartes = partes.map((_, indice) => partesGuardadas.find(p => p.orden === indice + 1)?.id_rutina_parte)
    const { error: errorEjercicios } = await supabase
      .from('rutina_ejercicio')
      .insert(aFilasEjercicios(items, rutina.id_rutina, idsPartes))
    if (errorEjercicios) throw errorEjercicios
  } catch (errorGuardado) {
    await supabase.from('rutina').delete().eq('id_rutina', rutina.id_rutina)
    throw errorGuardado
  }

  return rutina
}

// Créditos de las rutinas que son copias, para mostrar «Adaptada de…» en las tarjetas.
// Devuelve { idRutina: crédito }. Si la consulta falla, no muestra etiquetas.
export async function creditosDeRutinas(ids) {
  if (!ids.length) return {}
  const { data, error } = await supabase
    .from('rutina')
    .select('id_rutina, credito_autor_original')
    .in('id_rutina', ids)
    .not('credito_autor_original', 'is', null)
  if (error) return {}
  return Object.fromEntries(data.map(fila => [fila.id_rutina, fila.credito_autor_original]))
}

// Mensaje claro para mostrar en pantalla según el error de Supabase.
export function mensajeDeError(error) {
  if (error?.code === '42501') return 'No tienes permiso para crear rutinas. Pide a un administrador que te lo dé.'
  if (error?.code === 'PGRST116') return 'La rutina ya no está disponible para copiar.'
  return 'No se pudo completar la acción. Revisa tu conexión e inténtalo de nuevo.'
}
