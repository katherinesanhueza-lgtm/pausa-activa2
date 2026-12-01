
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import * as authService from '../services/authService'

export const useAuthStore = defineStore('auth', () => {

  const usuario = ref(null)
  const sesion = ref(null)
  const cargando = ref(false)
  const inicializado = ref(false)
  const error = ref(null)

  // Propiedades calculadas
  const autenticado = computed(() =>
    Boolean(sesion.value && usuario.value?.activo)
  )

  const rol = computed(() =>
    usuario.value?.rol ?? null
  )

  const esAdmin = computed(() =>
    rol.value === 'admin'
  )

  const esColegio = computed(() =>
    rol.value === 'colegio'
  )

  const esDocente = computed(() =>
    rol.value === 'docente'
  )

  const nombreCompleto = computed(() => {
    if (!usuario.value) return ''

    return `${usuario.value.nombre} ${usuario.value.apellido}`
  })

  const puedeCrearContenido = computed(() =>
    usuario.value?.puede_crear_contenido === true
  )

  // Limpiar información local
  function limpiarUsuario() {
    usuario.value = null
    sesion.value = null
  }

  // Iniciar sesión
  async function login(correo, contrasena) {
    cargando.value = true
    error.value = null
    limpiarUsuario()

    try {
      const data = await authService.iniciarSesion(
        correo,
        contrasena
      )

      const perfil = await authService.obtenerPerfil(
        data.user.id
      )

      if (!perfil.activo) {
        throw new Error('Tu cuenta se encuentra desactivada.')
      }

      usuario.value = perfil
      sesion.value = data.session
      inicializado.value = true

      return perfil

    } catch (err) {
      limpiarUsuario()

      try {
        await authService.cerrarSesion()
      } catch (logoutError) {
        console.error(logoutError)
      }

      error.value = err.message
      throw err

    } finally {
      cargando.value = false
    }
  }

  // Restaurar sesión al recargar la página
  async function inicializar() {
    if (inicializado.value) return

    cargando.value = true
    error.value = null

    try {
      const sesionActual = await authService.obtenerSesion()

      if (!sesionActual) {
        limpiarUsuario()
        return
      }

      const perfil = await authService.obtenerPerfil(
        sesionActual.user.id
      )

      if (!perfil.activo) {
        throw new Error('Tu cuenta se encuentra desactivada.')
      }

      usuario.value = perfil
      sesion.value = sesionActual

    } catch (err) {
      limpiarUsuario()
      error.value = err.message

      try {
        await authService.cerrarSesion()
      } catch (logoutError) {
        console.error(logoutError)
      }

      console.error('Error al restaurar sesión:', err)

    } finally {
      inicializado.value = true
      cargando.value = false
    }
  }

  // Cerrar sesión
  async function logout() {
    cargando.value = true
    error.value = null

    try {
      await authService.cerrarSesion()
      limpiarUsuario()

    } catch (err) {
      error.value = err.message
      throw err

    } finally {
      cargando.value = false
    }
  }

  return {
    usuario,
    sesion,
    cargando,
    inicializado,
    error,
    autenticado,
    rol,
    esAdmin,
    esColegio,
    esDocente,
    nombreCompleto,
    puedeCrearContenido,
    login,
    logout,
    inicializar,
    limpiarUsuario
  }
})
