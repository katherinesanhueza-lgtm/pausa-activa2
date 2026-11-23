
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {

  // Información del usuario autenticado
  const usuario = ref(null)

  // Indica si se están cargando los datos
  const cargando = ref(false)

  // Verifica si existe una sesión
  const autenticado = computed(() => usuario.value !== null)

  // Obtiene el rol del usuario
  const rol = computed(() => usuario.value?.rol ?? null)

  // Guarda la información del usuario
  function establecerUsuario(datos) {
    usuario.value = datos
  }

  // Limpia los datos al cerrar sesión
  function limpiarUsuario() {
    usuario.value = null
  }

  return {
    usuario,
    cargando,
    autenticado,
    rol,
    establecerUsuario,
    limpiarUsuario
  }
})
