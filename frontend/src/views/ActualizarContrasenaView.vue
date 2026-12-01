
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '../lib/supabase'
import { useAuthStore } from '../stores/authStore'
import { actualizarContrasena } from '../services/authService'
import '../assets/styles/auth.css'

const router = useRouter()
const authStore = useAuthStore()

const contrasena = ref('')
const confirmar = ref('')
const error = ref('')
const cargando = ref(false)
const enlaceValido = ref(false)
const verificando = ref(true)

const { data: listener } =
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && session) {
      enlaceValido.value = true
      verificando.value = false
    }
  })

onMounted(async () => {
  try {
    const { data, error: sessionError } =
      await supabase.auth.getSession()

    if (sessionError) throw sessionError

    if (!enlaceValido.value) {
      error.value =
        'Abre un enlace de recuperación válido desde tu correo.'
    }

  } catch (err) {
    error.value = 'No fue posible verificar el enlace.'
  } finally {
    verificando.value = false
  }
})

onUnmounted(() => {
  listener.subscription.unsubscribe()
})

async function guardarContrasena() {
  if (!enlaceValido.value || cargando.value) return

  error.value = ''

  if (contrasena.value.length < 8) {
    error.value =
      'La contraseña debe tener al menos 8 caracteres.'
    return
  }

  if (contrasena.value !== confirmar.value) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }

  cargando.value = true

  try {
    await actualizarContrasena(contrasena.value)

    await authStore.logout()

    await router.replace({
      name: 'login',
      query: { recuperada: '1' }
    })

  } catch (err) {
    error.value =
      err.message || 'No fue posible actualizar la contraseña.'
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

      <h1>Establecer nueva contraseña</h1>

      <p v-if="verificando">
        Verificando enlace de recuperación...
      </p>

      <form
        v-else-if="enlaceValido"
        class="auth-form"
        @submit.prevent="guardarContrasena"
      >

        <label for="nueva">
          Nueva contraseña
        </label>

        <input
          id="nueva"
          v-model="contrasena"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
        />

        <label for="confirmar">
          Confirmar contraseña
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

        <button type="submit" :disabled="cargando">
          {{
            cargando
              ? 'Guardando...'
              : 'Guardar contraseña'
          }}
        </button>

      </form>

      <p v-else class="auth-error" role="alert">
        {{ error }}
      </p>

      <RouterLink
        to="/recuperar-contrasena"
        class="auth-link"
      >
        Solicitar otro enlace
      </RouterLink>

      <RouterLink to="/login" class="auth-link">
        Volver al inicio de sesión
      </RouterLink>

    </section>
  </div>
</template>
