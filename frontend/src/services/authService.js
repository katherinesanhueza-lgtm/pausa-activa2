
import { supabase } from '../lib/supabase'

// Iniciar sesión
export async function iniciarSesion(correo, contrasena) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: correo.trim(),
    password: contrasena
  })

  if (error) throw error

  return data
}

// Obtener perfil desde la base de datos
export async function obtenerPerfil(idUsuario) {
  const { data, error } = await supabase
    .from('perfiles')
    .select('*')
    .eq('id', idUsuario)
    .single()

  if (error) throw error

  return data
}

// Obtener sesión actual
export async function obtenerSesion() {
  const { data, error } = await supabase.auth.getSession()

  if (error) throw error

  return data.session
}

// Obtener usuario autenticado
export async function obtenerUsuario() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw error

  return data.user
}

// Cerrar sesión
export async function cerrarSesion() {
  const { error } = await supabase.auth.signOut()

  if (error) throw error
}

// Recuperar contraseña
export async function recuperarContrasena(correo) {
  const { data, error } =
    await supabase.auth.resetPasswordForEmail(
      correo.trim(),
      {
        redirectTo:
          `${window.location.origin}/actualizar-contrasena`
      }
    )

  if (error) throw error

  return data
}

// Actualizar contraseña
export async function actualizarContrasena(nuevaContrasena) {
  const { data, error } = await supabase.auth.updateUser({
    password: nuevaContrasena
  })

  if (error) throw error

  return data
}
