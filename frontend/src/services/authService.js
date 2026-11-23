
import { supabase } from '../lib/supabase'

// Iniciar sesión con correo y contraseña
export async function iniciarSesion(correo, contrasena) {
  if (!supabase) {
    throw new Error('Supabase todavía no está configurado.')
  }

  const { data, error } =
    await supabase.auth.signInWithPassword({
      email: correo,
      password: contrasena
    })

  if (error) throw error

  return data
}

// Obtener usuario autenticado
export async function obtenerUsuario() {
  if (!supabase) return null

  const { data, error } = await supabase.auth.getUser()

  if (error) return null

  return data.user
}

// Cerrar sesión
export async function cerrarSesion() {
  if (!supabase) {
    throw new Error('Supabase todavía no está configurado.')
  }

  const { error } = await supabase.auth.signOut()

  if (error) throw error
}

// Enviar correo para recuperar contraseña
export async function recuperarContrasena(correo) {
  if (!supabase) {
    throw new Error('Supabase todavía no está configurado.')
  }

  const { data, error } =
    await supabase.auth.resetPasswordForEmail(correo, {
      redirectTo: `${window.location.origin}/actualizar-contrasena`
    })

  if (error) throw error

  return data
}

// Actualizar contraseña del usuario
export async function actualizarContrasena(nuevaContrasena) {
  if (!supabase) {
    throw new Error('Supabase todavía no está configurado.')
  }

  const { data, error } =
    await supabase.auth.updateUser({
      password: nuevaContrasena
    })

  if (error) throw error

  return data
}
