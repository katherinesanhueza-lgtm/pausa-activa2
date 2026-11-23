
<script setup>
import { ref } from 'vue'

const correo = ref('')
const contrasena = ref('')
const error = ref('')

function iniciarSesion() {
  error.value = ''

  if (!correo.value.trim() || !contrasena.value) {
    error.value = 'Debes ingresar tu correo y contraseña.'
    return
  }

  // Próximamente se conectará con Supabase Auth.
  error.value = 'El inicio de sesión estará disponible cuando se configure Supabase.'
}
</script>

<template>
  <div class="login-page">
    <section class="login-info">
      <div class="logo">
        <span class="logo-icon">♧</span>
        <strong>pausa<span>activa</span></strong>
      </div>

      <div class="hero">
        <span class="etiqueta">BIENESTAR EN LA ESCUELA</span>

        <h1>
          Pequeñas pausas.<br />
          <span>Grandes cambios.</span>
        </h1>

        <p>
          Un espacio para que tu comunidad educativa se
          mueva, respire y recargue energías.
        </p>

        <div class="ilustraciones" aria-hidden="true">
          <div class="figura figura-1">✳</div>
          <div class="figura figura-2">↗</div>
          <div class="figura figura-3">≈</div>
        </div>
      </div>

      <small>Más movimiento. Más conexión. Más bienestar.</small>
    </section>

    <section class="login-form-section">
      <form class="login-form" @submit.prevent="iniciarSesion">
        <span class="subtitulo">TU COMUNIDAD, CONECTADA</span>

        <h2>Te damos la bienvenida</h2>

        <p>Ingresa con tu cuenta de administrador o docente.</p>

        <label for="correo">Correo electrónico</label>
        <input
          id="correo"
          v-model="correo"
          type="email"
          placeholder="correo@escuela.cl"
          autocomplete="username"
          required
        />

        <label for="contrasena">Contraseña</label>
        <input
          id="contrasena"
          v-model="contrasena"
          type="password"
          placeholder="Ingresa tu contraseña"
          autocomplete="current-password"
          required
        />

        <p v-if="error" class="error" role="alert">{{ error }}</p>

        <button type="submit">
          Iniciar sesión →
        </button>

        <div class="form-footer">
          Si eres docente, solicita tu cuenta al administrador
          de tu escuela.
        </div>
      </form>
    </section>
  </div>
</template>

<style scoped>
.login-page {
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 100vh;
}

.login-info {
  background: linear-gradient(135deg, #d7f6f1, #dff3ff);
  padding: 28px 45px 20px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 22px;
  color: #153e52;
}

.logo span span,
.logo strong span {
  color: #f27d71;
}

.logo-icon {
  background: #087f8c;
  color: white;
  padding: 8px 12px;
  border-radius: 10px;
}

.hero {
  max-width: 550px;
}

.etiqueta {
  font-size: 11px;
  font-weight: 700;
  color: #688c62;
  letter-spacing: 1px;
}

.hero h1 {
  font-size: clamp(36px, 4vw, 60px);
  line-height: 1.15;
  margin: 30px 0;
  letter-spacing: -2px;
}

.hero h1 span {
  color: #087f8c;
}

.hero p {
  max-width: 380px;
  font-size: 15px;
  line-height: 1.8;
  color: #527e91;
}

.ilustraciones {
  display: flex;
  gap: 18px;
  margin-top: 50px;
}

.figura {
  width: 110px;
  height: 110px;
  border-radius: 20px;
  display: grid;
  place-items: center;
  font-size: 65px;
}

.figura-1 {
  background: #77dcd5;
  color: #087f8c;
  transform: rotate(-7deg);
}

.figura-2 {
  background: #ffe49a;
  color: #9d6c18;
  transform: rotate(8deg);
}

.figura-3 {
  background: #ffb5a4;
  color: #a54e39;
  transform: rotate(-5deg);
}

.login-info small {
  color: #608ca0;
  font-size: 11px;
}

.login-form-section {
  display: grid;
  place-items: center;
  padding: 40px;
  background: white;
}

.login-form {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
}

.subtitulo {
  color: #087f8c;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 2px;
}

.login-form h2 {
  font-size: 28px;
  margin: 20px 0 12px;
  color: #153e52;
}

.login-form > p {
  color: #718da0;
  font-size: 13px;
  margin-bottom: 28px;
}

.login-form label {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #496b7d;
}

.login-form input {
  width: 100%;
  height: 45px;
  border: 1px solid #c8dce9;
  background: #e8f0ff;
  border-radius: 6px;
  padding: 0 14px;
  margin-bottom: 20px;
  outline-color: #087f8c;
}

.login-form button {
  height: 46px;
  border: none;
  border-radius: 6px;
  background: #087f8c;
  color: white;
  font-weight: 700;
  margin-top: 5px;
}

.login-form button:hover {
  background: #066a75;
}

.login-form .error {
  color: #b42318;
  margin: 0 0 12px;
}

.form-footer {
  border-top: 1px solid #e1e9ee;
  margin-top: 25px;
  padding-top: 20px;
  font-size: 11px;
  color: #718da0;
  text-align: center;
}

@media (max-width: 768px) {
  .login-page {
    grid-template-columns: 1fr;
  }

  .login-info {
    min-height: 360px;
    padding: 25px;
    gap: 45px;
  }

  .hero h1 {
    font-size: 36px;
  }

  .ilustraciones {
    margin-top: 25px;
  }

  .figura {
    width: 65px;
    height: 65px;
    font-size: 38px;
  }

  .login-form-section {
    padding: 50px 25px;
  }
}
</style>
