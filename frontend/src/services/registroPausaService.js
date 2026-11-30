
import { supabase } from '../lib/supabase'

// Obtener el usuario autenticado
async function obtenerUsuarioActual() {
  const {
    data: { user },
    error
  } = await supabase.auth.getUser()

  if (error) throw error

  if (!user) {
    throw new Error('No existe una sesión activa.')
  }

  return user
}

// Iniciar una pausa activa
export async function iniciarPausa(
  idRutina,
  idRutinaParte = null
) {
  if (!idRutina) {
    throw new Error('Debes seleccionar una rutina.')
  }

  const usuario = await obtenerUsuarioActual()

  const { data, error } = await supabase
    .from('registro_pausa')
    .insert({
      id_usuario: usuario.id,
      id_rutina: idRutina,
      id_rutina_parte: idRutinaParte,
      fecha_inicio: new Date().toISOString(),
      duracion_segundos: 0,
      terminada: false
    })
    .select()
    .single()

  if (error) throw error

  return data
}

// Actualizar el tiempo y estado de una pausa
export async function finalizarPausa(
  idRegistro,
  duracionSegundos,
  terminada = true
) {
  if (!idRegistro) {
    throw new Error('Registro de pausa inválido.')
  }

  if (
    !Number.isFinite(duracionSegundos) ||
    duracionSegundos < 0
  ) {
    throw new Error('La duración no es válida.')
  }

  const usuario = await obtenerUsuarioActual()

  const { data, error } = await supabase
    .from('registro_pausa')
    .update({
      duracion_segundos: Math.floor(duracionSegundos),
      terminada: terminada === true
    })
    .eq('id_registro', idRegistro)
    .eq('id_usuario', usuario.id)
    .select()
    .single()

  if (error) throw error

  return data
}

// Registrar una pausa interrumpida
export async function interrumpirPausa(
  idRegistro,
  duracionSegundos
) {
  return finalizarPausa(
    idRegistro,
    duracionSegundos,
    false
  )
}

// Obtener las rutinas disponibles para el usuario
export async function obtenerRutinasDisponibles() {
  const { data, error } = await supabase
    .from('rutina')
    .select(`
      id_rutina,
      nombre,
      descripcion,
      intensidad,
      visibilidad,
      estado
    `)
    .eq('estado', 'activa')
    .order('nombre', { ascending: true })

  if (error) throw error

  return data || []
}
