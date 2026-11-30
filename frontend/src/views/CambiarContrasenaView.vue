
<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import {
  iniciarSesion,
  actualizarContrasena
} from '../services/authService'

import '../assets/styles/auth.css'

const authStore = useAuthStore()

const actual = ref('')
const nueva = ref('')
const confirmar = ref('')

const error = ref('')
const mensaje = ref('')
const cargando = ref(false)

async function cambiarContrasena() {
  if (cargando.value) return

  error.value = ''
  mensaje.value = ''

  if (nueva.value.length < 8) {
    error.value =
      'La nueva contraseña debe tener al menos 8 caracteres.'
    return
  }

  if (nueva.value !== confirmar.value) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }

  if (actual.value === nueva.value) {
    error.value =
      'La nueva contraseña debe ser diferente a la actual.'
    return
  }

  cargando.value = true

  try {
    // Verificar contraseña actual
    await iniciarSesion(
      authStore.sesion.user.email,
      actual.value
    )

    // Actualizar contraseña
    await actualizarContrasena(nueva.value)

    mensaje.value =
      'Tu contraseña fue modificada correctamente.'

    actual.value = ''
    nueva.value = ''
    confirmar.value = ''

  } catch (err) {
    if (err.message === 'Invalid login credentials') {
      error.value = 'La contraseña actual es incorrecta.'
    } else {
      error.value =
        err.message || 'No fue posible cambiar la contraseña.'
    }
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <section class="auth-interior">

    <div class="auth-card">

      <h1>Cambiar contraseña</h1>

      <p>
        Mantén protegida tu cuenta utilizando una
        contraseña segura.
      </p>

      <form
        class="auth-form"
        @submit.prevent="cambiarContrasena"
      >

        <label for="actual">
          Contraseña actual
        </label>

        <input
          id="actual"
          v-model="actual"
          type="password"
          autocomplete="current-password"
          required
        />

        <label for="nueva">
          Nueva contraseña
        </label>

        <input
          id="nueva"
          v-model="nueva"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
        />

        <label for="confirmar">
          Confirmar nueva contraseña
        </label>

        <input
          id="confirmar"
          v-model="confirmar"
          type="password"
          autocomplete="new-password"
          required
        />

        <p v-if="error" class="auth-error" role="alert">
          {{ error }}
        </p>

        <p v-if="mensaje" class="auth-success" role="status">
          {{ mensaje }}
        </p>

        <button type="submit" :disabled="cargando">
          {{
            cargando
              ? 'Guardando...'
              : 'Cambiar contraseña'
          }}
        </button>

      </form>

    </div>

  </section>
</template>
