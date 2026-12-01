import { supabase } from '../lib/supabase'
import { VERSION_TERMINOS } from '../utils/terminos.js'

// RF-15: guardar y revisar que el docente aceptó los términos (tabla aceptacion_terminos).
// Cada usuario solo puede ver y registrar su propia aceptación (RLS).

// true si el usuario ya aceptó la versión actual de los términos.
export async function yaAceptoTerminos(idUsuario) {
  const { data, error } = await supabase
    .from('aceptacion_terminos')
    .select('id_aceptacion')
    .eq('id_usuario', idUsuario)
    .eq('version_terminos', VERSION_TERMINOS)
    .maybeSingle()

  if (error) throw error

  return Boolean(data)
}

// Registra que el usuario aceptó la versión actual, con la fecha de hoy.
export async function aceptarTerminos(idUsuario) {
  const { error } = await supabase
    .from('aceptacion_terminos')
    .insert({ id_usuario: idUsuario, version_terminos: VERSION_TERMINOS })

  // 23505: ya estaban aceptados (por ejemplo, desde otra pestaña). No es un problema.
  if (error && error.code !== '23505') throw error
}
