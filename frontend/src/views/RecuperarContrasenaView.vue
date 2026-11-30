
<script setup>
import { ref } from 'vue'
import { recuperarContrasena } from '../services/authService'
import '../assets/styles/auth.css'

const correo = ref('')
const cargando = ref(false)
const error = ref('')
const mensaje = ref('')

async function enviarCorreo() {
  if (cargando.value) return

  error.value = ''
  mensaje.value = ''
  cargando.value = true

  try {
    await recuperarContrasena(correo.value.trim())

    mensaje.value =
      'Si el correo está registrado, recibirás un enlace para recuperar tu contraseña.'

  } catch (err) {
    console.error(err)

    error.value =
      'No fue posible procesar la solicitud. Inténtalo nuevamente más tarde.'

  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <section class="auth-card">

      <div class="auth-brand">
        pausa<span>activa</span>
      </div>

      <h1>Recuperar contraseña</h1>

      <p>
        Ingresa tu correo electrónico y te enviaremos
        un enlace para establecer una nueva contraseña.
      </p>

      <form class="auth-form" @submit.prevent="enviarCorreo">

        <label for="correo">
          Correo electrónico
        </label>

        <input
          id="correo"
          v-model="correo"
          type="email"
          placeholder="correo@escuela.cl"
          autocomplete="email"
          :disabled="cargando"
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
              ? 'Enviando...'
              : 'Enviar enlace de recuperación'
          }}
        </button>

      </form>

      <RouterLink to="/login" class="auth-link">
        ← Volver al inicio de sesión
      </RouterLink>

    </section>
  </div>
</template>
