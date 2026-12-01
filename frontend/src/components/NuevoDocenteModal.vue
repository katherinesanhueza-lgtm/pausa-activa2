
<script setup>
import { ref, reactive } from 'vue'
import { crearDocente } from '../services/colegioService'

defineProps({
  colegio: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['cerrar', 'creado'])

const formulario = reactive({
  nombre: '',
  apellido: '',
  correo: '',
  password: '',
  confirmarPassword: ''
})

const cargando = ref(false)
const error = ref('')
const mostrarPassword = ref(false)

function cerrar() {
  if (!cargando.value) {
    emit('cerrar')
  }
}

async function guardarDocente() {
  error.value = ''

  if (cargando.value) return

  if (
    !formulario.nombre.trim() ||
    !formulario.apellido.trim() ||
    !formulario.correo.trim() ||
    !formulario.password
  ) {
    error.value = 'Completa todos los campos obligatorios.'
    return
  }

  if (formulario.password.length < 8) {
    error.value =
      'La contraseña debe tener al menos 8 caracteres.'
    return
  }

  if (
    formulario.password !== formulario.confirmarPassword
  ) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }

  cargando.value = true

  try {
    const respuesta = await crearDocente(formulario)

    formulario.password = ''
    formulario.confirmarPassword = ''

    emit('creado', respuesta.perfil)

  } catch (err) {
    error.value =
      err.message || 'No fue posible crear el docente.'

  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      class="modal-fondo"
      @click.self="cerrar"
      @keydown.esc="cerrar"
    >
      <section
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-docente"
      >
        <header class="modal-header">

          <div class="modal-icono" aria-hidden="true">
            +
          </div>

          <div class="modal-titulo">
            <h2 id="titulo-modal-docente">
              Nuevo docente
            </h2>

            <p>
              Agrega un docente a tu comunidad educativa.
            </p>
          </div>

          <button
            type="button"
            class="cerrar"
            aria-label="Cerrar formulario"
            :disabled="cargando"
            @click="cerrar"
          >
            ×
          </button>

        </header>

        <form @submit.prevent="guardarDocente">

          <div class="modal-contenido">

            <label>Establecimiento</label>

            <div class="colegio-asignado">
              {{ colegio.nombre }}
            </div>

            <div class="fila">

              <div class="campo">
                <label for="nuevo-nombre">
                  Nombre
                </label>

                <input
                  id="nuevo-nombre"
                  v-model="formulario.nombre"
                  placeholder="Ej. María"
                  autocomplete="given-name"
                  :disabled="cargando"
                  required
                />
              </div>

              <div class="campo">
                <label for="nuevo-apellido">
                  Apellido
                </label>

                <input
                  id="nuevo-apellido"
                  v-model="formulario.apellido"
                  placeholder="Ej. González"
                  autocomplete="family-name"
                  :disabled="cargando"
                  required
                />
              </div>

            </div>

            <div class="campo">
              <label for="nuevo-correo">
                Correo electrónico
              </label>

              <input
                id="nuevo-correo"
                v-model="formulario.correo"
                type="email"
                placeholder="docente@colegio.cl"
                autocomplete="off"
                :disabled="cargando"
                required
              />
            </div>

            <div class="campo">
              <label for="nueva-password">
                Contraseña inicial
              </label>

              <div class="password-contenedor">

                <input
                  id="nueva-password"
                  v-model="formulario.password"
                  :type="mostrarPassword
                    ? 'text'
                    : 'password'"
                  placeholder="Mínimo 8 caracteres"
                  autocomplete="new-password"
                  minlength="8"
                  :disabled="cargando"
                  required
                />

                <button
                  type="button"
                  class="mostrar-password"
                  @click="mostrarPassword = !mostrarPassword"
                >
                  {{ mostrarPassword ? 'Ocultar' : 'Ver' }}
                </button>

              </div>
            </div>

            <div class="campo">
              <label for="confirmar-password">
                Confirmar contraseña
              </label>

              <input
                id="confirmar-password"
                v-model="formulario.confirmarPassword"
                type="password"
                placeholder="Repite la contraseña"
                autocomplete="new-password"
                :disabled="cargando"
                required
              />
            </div>

            <div class="campo">
              <label>Rol asignado</label>

              <div class="rol-asignado">
                Docente
              </div>
            </div>

            <div class="informacion">
              La cuenta quedará asociada automáticamente
              a tu establecimiento. Entrega la contraseña
              inicial al docente de forma segura y solicita
              que la cambie al ingresar.
            </div>

            <div
              v-if="error"
              class="mensaje-error"
              role="alert"
            >
              {{ error }}
            </div>

          </div>

          <footer class="modal-footer">

            <button
              type="button"
              class="boton-cancelar"
              :disabled="cargando"
              @click="cerrar"
            >
              Cancelar
            </button>

            <button
              type="submit"
              class="boton-guardar"
              :disabled="cargando"
            >
              {{
                cargando
                  ? 'Creando docente...'
                  : '+ Crear docente'
              }}
            </button>

          </footer>

        </form>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-fondo {
  position: fixed;
  inset: 0;
  background: rgba(21, 62, 82, 0.55);
  backdrop-filter: blur(3px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 1000;
}

.modal {
  width: 100%;
  max-width: 520px;
  max-height: 95vh;
  overflow-y: auto;
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 60px #153e5233;
  color: #153e52;
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 24px;
  border-bottom: 1px solid #e0ebf1;
}

.modal-icono {
  width: 46px;
  height: 46px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border-radius: 12px;
  background: #d7f6f1;
  color: #087f8c;
  font-size: 28px;
}

.modal-titulo {
  flex: 1;
}

.modal-titulo h2 {
  font-size: 21px;
  margin: 0 0 6px;
}

.modal-titulo p {
  font-size: 12px;
  color: #718da0;
  margin: 0;
}

.cerrar {
  background: none;
  border: none;
  color: #718da0;
  font-size: 26px;
  cursor: pointer;
}

.modal-contenido {
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.modal-contenido label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #496b7d;
  margin-bottom: 7px;
}

.colegio-asignado {
  background: #eaf6f5;
  color: #087f8c;
  border-radius: 7px;
  padding: 12px;
  font-size: 13px;
  font-weight: 600;
}

.fila {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.campo {
  min-width: 0;
}

.campo input {
  box-sizing: border-box;
  width: 100%;
  height: 43px;
  border: 1px solid #c8dce9;
  background: #f8fbfd;
  border-radius: 7px;
  padding: 0 12px;
  color: #153e52;
  outline-color: #087f8c;
  font-size: 13px;
}

.password-contenedor {
  display: flex;
  align-items: center;
  position: relative;
}

.password-contenedor input {
  padding-right: 75px;
}

.mostrar-password {
  position: absolute;
  right: 10px;
  border: none;
  background: transparent;
  color: #087f8c;
  font-size: 12px;
  cursor: pointer;
}

.rol-asignado {
  background: #f3f9fc;
  border: 1px solid #e0ebf1;
  padding: 12px;
  border-radius: 7px;
  font-size: 13px;
}

.informacion {
  background: #eaf6f5;
  border-radius: 8px;
  padding: 14px;
  color: #527e91;
  font-size: 12px;
  line-height: 1.6;
}

.mensaje-error {
  background: #fff1ef;
  border: 1px solid #ffc9c0;
  color: #b42318;
  border-radius: 7px;
  padding: 12px;
  font-size: 12px;
}

.modal-footer {
  padding: 20px 24px;
  border-top: 1px solid #e0ebf1;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.boton-cancelar,
.boton-guardar {
  border-radius: 7px;
  padding: 12px 18px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.boton-cancelar {
  background: white;
  border: 1px solid #c8dce9;
  color: #527e91;
}

.boton-guardar {
  background: #087f8c;
  color: white;
  border: 1px solid #087f8c;
}

.boton-guardar:hover {
  background: #066a75;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 500px) {
  .fila {
    grid-template-columns: 1fr;
  }

  .modal-header,
  .modal-contenido,
  .modal-footer {
    padding: 18px;
  }
}
</style>
