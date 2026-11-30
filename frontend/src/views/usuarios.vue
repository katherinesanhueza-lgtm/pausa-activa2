<script setup>
import { ref, computed, onMounted } from 'vue'
import { adminService } from '../services/adminService'

const tabActiva = ref('usuarios')

const cargando = ref(false)
const mensajeExito = ref('')
const mensajeError = ref('')
const colegios = ref([])
const usuarios = ref([])
const tiemposColegios = ref([])
const busquedaUsuario = ref('')
const filtroRol = ref('todos')

const formColegio = ref({
  nombre: '',
  direccion: '',
  telefono: '',
  correo: ''
})

const formUsuario = ref({
  nombre: '',
  apellido: '',
  correo: '',
  password: '',
  rol: 'docente',
  id_colegio: '',
  puede_crear_contenido: false
})

const modalPassword = ref({
  abierto: false,
  user_id: null,
  nombreUsuario: '',
  nueva_password: ''
})

onMounted(() => {
  cargarTodo()
})

async function cargarTodo() {
  cargando.value = true
  limpiarMensajes()
  try {
    const [listaColegios, listaUsuarios, listaTiempos] = await Promise.all([
      adminService.listarColegios(),
      adminService.listarUsuarios(),
      adminService.obtenerTiemposPorColegio()
    ])
    colegios.value = listaColegios
    usuarios.value = listaUsuarios
    tiemposColegios.value = listaTiempos
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

function limpiarMensajes() {
  mensajeExito.value = ''
  mensajeError.value = ''
}

function mostrarExito(texto) {
  mensajeError.value = ''
  mensajeExito.value = texto
  setTimeout(() => {
    mensajeExito.value = ''
  }, 4000)
}

async function handleCrearColegio() {
  if (!formColegio.value.nombre.trim()) {
    mensajeError.value = 'El nombre del colegio es obligatorio.'
    return
  }

  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.crearColegio(formColegio.value)
    formColegio.value = { nombre: '', direccion: '', telefono: '', correo: '' }
    await cargarTodo()
    mostrarExito('Colegio creado correctamente.')
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

async function toggleEstadoColegio(colegio) {
  const nuevoEstado = colegio.estado === 'activo' ? 'inactivo' : 'activo'
  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.actualizarColegio(colegio.id_colegio, { estado: nuevoEstado })
    await cargarTodo()
    mostrarExito(`Colegio ${nuevoEstado === 'activo' ? 'activado' : 'desactivado'}.`)
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

async function togglePermisoMasivoColegio(id_colegio, habilitar) {
  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.cambiarPermisoPorColegio(id_colegio, habilitar)
    await cargarTodo()
    mostrarExito(
      habilitar
        ? 'Permiso "Puede crear contenido" habilitado para todo el colegio.'
        : 'Permiso "Puede crear contenido" revocado para el colegio.'
    )
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

const usuariosFiltrados = computed(() => {
  return usuarios.value.filter((u) => {
    const coincideRol = filtroRol.value === 'todos' || u.rol === filtroRol.value
    const texto = busquedaUsuario.value.toLowerCase().trim()
    const coincideTexto =
      !texto ||
      u.nombre?.toLowerCase().includes(texto) ||
      u.apellido?.toLowerCase().includes(texto) ||
      u.correo?.toLowerCase().includes(texto) ||
      u.colegio?.nombre?.toLowerCase().includes(texto)
    return coincideRol && coincideTexto
  })
})

async function handleCrearUsuario() {
  if (
    !formUsuario.value.nombre.trim() ||
    !formUsuario.value.apellido.trim() ||
    !formUsuario.value.correo.trim() ||
    formUsuario.value.password.length < 6
  ) {
    mensajeError.value = 'Completa todos los campos obligatorios (contraseña mínimo 6 caracteres).'
    return
  }

  if (formUsuario.value.rol === 'colegio' && !formUsuario.value.id_colegio) {
    mensajeError.value = 'Una cuenta de tipo Colegio debe estar asociada a un colegio.'
    return
  }

  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.crearUsuario({
      ...formUsuario.value,
      id_colegio: formUsuario.value.id_colegio ? Number(formUsuario.value.id_colegio) : null
    })

    formUsuario.value = {
      nombre: '',
      apellido: '',
      correo: '',
      password: '',
      rol: 'docente',
      id_colegio: '',
      puede_crear_contenido: false
    }

    await cargarTodo()
    mostrarExito('Cuenta creada correctamente.')
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

async function toggleEstadoUsuario(usuario) {
  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.cambiarEstadoUsuario(usuario.id, !usuario.activo)
    await cargarTodo()
    mostrarExito(`Cuenta ${!usuario.activo ? 'reactivada' : 'desactivada'} correctamente.`)
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

async function togglePermisoUsuario(usuario) {
  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.cambiarPermisoCrearContenido(usuario.id, !usuario.puede_crear_contenido)
    await cargarTodo()
    mostrarExito('Permiso de creación actualizado.')
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

function abrirModalPassword(usuario) {
  modalPassword.value = {
    abierto: true,
    user_id: usuario.id,
    nombreUsuario: `${usuario.nombre} ${usuario.apellido} (${usuario.correo})`,
    nueva_password: ''
  }
}

async function handleRestablecerPassword() {
  if (modalPassword.value.nueva_password.length < 6) {
    mensajeError.value = 'La nueva contraseña debe tener al menos 6 caracteres.'
    return
  }

  cargando.value = true
  limpiarMensajes()
  try {
    await adminService.restablecerPassword(
      modalPassword.value.user_id,
      modalPassword.value.nueva_password
    )
    modalPassword.value.abierto = false
    mostrarExito('Contraseña restablecida con éxito.')
  } catch (err) {
    mensajeError.value = err.message
  } finally {
    cargando.value = false
  }
}

function formatearTiempo(segundos) {
  if (!segundos) return '0 min'
  const horas = Math.floor(segundos / 3600)
  const minutos = Math.floor((segundos % 3600) / 60)
  if (horas > 0) return `${horas} h ${minutos} min`
  return `${minutos} min (${segundos} s)`
}
</script>

<template>
  <section class="admin-panel">
    <header class="panel-header">
      <div>
        <h1>Administración de Plataforma</h1>
        <p class="subtitulo">Gestión de colegios, cuentas, permisos de creación y tiempos de uso</p>
      </div>
      <button class="btn-secundario" @click="cargarTodo" :disabled="cargando">
        {{ cargando ? 'Actualizando...' : 'Actualizar datos' }}
      </button>
    </header>

    <!-- Alertas -->
    <div v-if="mensajeExito" class="alerta alerta-exito" role="status">
      {{ mensajeExito }}
    </div>
    <div v-if="mensajeError" class="alerta alerta-error" role="alert">
      {{ mensajeError }}
    </div>

    <!-- Pestañas -->
    <nav class="tabs" aria-label="Secciones de administración">
      <button
        :class="['tab-btn', { activa: tabActiva === 'usuarios' }]"
        @click="tabActiva = 'usuarios'"
      >
        Cuentas y Permisos ({{ usuarios.length }})
      </button>
      <button
        :class="['tab-btn', { activa: tabActiva === 'colegios' }]"
        @click="tabActiva = 'colegios'"
      >
        Colegios ({{ colegios.length }})
      </button>
      <button
        :class="['tab-btn', { activa: tabActiva === 'tiempos' }]"
        @click="tabActiva = 'tiempos'"
      >
        Tiempos por Colegio
      </button>
    </nav>

    <div v-if="tabActiva === 'usuarios'" class="tab-contenido">
      <div class="card">
        <h2>Crear nueva cuenta</h2>
        <form @submit.prevent="handleCrearUsuario" class="form-grid">
          <div class="campo">
            <label for="u-nombre">Nombre *</label>
            <input id="u-nombre" v-model="formUsuario.nombre" type="text" required />
          </div>
          <div class="campo">
            <label for="u-apellido">Apellido *</label>
            <input id="u-apellido" v-model="formUsuario.apellido" type="text" required />
          </div>
          <div class="campo">
            <label for="u-correo">Correo electrónico *</label>
            <input id="u-correo" v-model="formUsuario.correo" type="email" required />
          </div>
          <div class="campo">
            <label for="u-pass">Contraseña inicial *</label>
            <input
              id="u-pass"
              v-model="formUsuario.password"
              type="password"
              minlength="6"
              placeholder="Mínimo 6 caracteres"
              required
            />
          </div>
          <div class="campo">
            <label for="u-rol">Rol *</label>
            <select id="u-rol" v-model="formUsuario.rol">
              <option value="docente">Docente</option>
              <option value="colegio">Colegio</option>
              <option value="admin">Administrador</option>
            </select>
          </div>
          <div class="campo">
            <label for="u-colegio">Colegio asociado</label>
            <select id="u-colegio" v-model="formUsuario.id_colegio">
              <option value="">Sin colegio asignado</option>
              <option v-for="col in colegios" :key="col.id_colegio" :value="col.id_colegio">
                {{ col.nombre }}
              </option>
            </select>
          </div>
          <div class="campo campo-check">
            <label>
              <input v-model="formUsuario.puede_crear_contenido" type="checkbox" />
              Puede crear contenido (ejercicios y rutinas)
            </label>
          </div>
          <div class="campo-accion">
            <button type="submit" class="btn-primario" :disabled="cargando">
              Crear cuenta
            </button>
          </div>
        </form>
      </div>

      <div class="card">
        <div class="filtros-barra">
          <h2>Cuentas registradas</h2>
          <div class="filtros-controles">
            <input
              v-model="busquedaUsuario"
              type="search"
              placeholder="Buscar por nombre, correo o colegio..."
            />
            <select v-model="filtroRol">
              <option value="todos">Todos los roles</option>
              <option value="docente">Docentes</option>
              <option value="colegio">Colegios</option>
              <option value="admin">Administradores</option>
            </select>
          </div>
        </div>

        <div class="tabla-responsive">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Colegio</th>
                <th>Estado</th>
                <th>Puede crear contenido</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in usuariosFiltrados" :key="u.id" :class="{ desactivado: !u.activo }">
                <td><strong>{{ u.nombre }} {{ u.apellido }}</strong></td>
                <td>{{ u.correo }}</td>
                <td><span class="badge">{{ u.rol }}</span></td>
                <td>{{ u.colegio?.nombre || '—' }}</td>
                <td>
                  <span :class="['estado-pill', u.activo ? 'activo' : 'inactivo']">
                    {{ u.activo ? 'Activa' : 'Desactivada' }}
                  </span>
                </td>
                <td>
                  <button
                    class="btn-toggle"
                    :class="{ encendido: u.puede_crear_contenido || u.rol === 'admin' }"
                    :disabled="u.rol === 'admin' || cargando"
                    @click="togglePermisoUsuario(u)"
                    :title="u.rol === 'admin' ? 'Admin siempre puede crear' : 'Cambiar permiso'"
                  >
                    {{ u.puede_crear_contenido || u.rol === 'admin' ? 'Sí' : 'No' }}
                  </button>
                </td>
                <td class="acciones-celda">
                  <button class="btn-sm" @click="abrirModalPassword(u)" :disabled="cargando">
                    Clave
                  </button>
                  <button
                    class="btn-sm"
                    :class="u.activo ? 'btn-peligro' : 'btn-exito'"
                    @click="toggleEstadoUsuario(u)"
                    :disabled="cargando"
                  >
                    {{ u.activo ? 'Desactivar' : 'Reactivar' }}
                  </button>
                </td>
              </tr>
              <tr v-if="usuariosFiltrados.length === 0">
                <td colspan="7" class="vacio">No se encontraron cuentas con ese filtro.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="tabActiva === 'colegios'" class="tab-contenido">
      <div class="card">
        <h2>Registrar nuevo colegio</h2>
        <form @submit.prevent="handleCrearColegio" class="form-grid">
          <div class="campo">
            <label for="c-nombre">Nombre del establecimiento *</label>
            <input id="c-nombre" v-model="formColegio.nombre" type="text" required />
          </div>
          <div class="campo">
            <label for="c-direccion">Dirección</label>
            <input id="c-direccion" v-model="formColegio.direccion" type="text" />
          </div>
          <div class="campo">
            <label for="c-telefono">Teléfono</label>
            <input id="c-telefono" v-model="formColegio.telefono" type="text" />
          </div>
          <div class="campo">
            <label for="c-correo">Correo institucional</label>
            <input id="c-correo" v-model="formColegio.correo" type="email" />
          </div>
          <div class="campo-accion">
            <button type="submit" class="btn-primario" :disabled="cargando">
              Guardar colegio
            </button>
          </div>
        </form>
      </div>

      <div class="card">
        <h2>Colegios registrados</h2>
        <div class="tabla-responsive">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Contacto</th>
                <th>Estado</th>
                <th>Permiso crear contenido (masivo)</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="col in colegios" :key="col.id_colegio">
                <td>#{{ col.id_colegio }}</td>
                <td>
                  <strong>{{ col.nombre }}</strong>
                  <div class="texto-menor">{{ col.direccion || 'Sin dirección' }}</div>
                </td>
                <td>
                  <div>{{ col.correo || '—' }}</div>
                  <div class="texto-menor">{{ col.telefono || '' }}</div>
                </td>
                <td>
                  <span :class="['estado-pill', col.estado === 'activo' ? 'activo' : 'inactivo']">
                    {{ col.estado }}
                  </span>
                </td>
                <td class="acciones-celda">
                  <button
                    class="btn-sm"
                    @click="togglePermisoMasivoColegio(col.id_colegio, true)"
                    :disabled="cargando"
                  >
                    Habilitar a todos
                  </button>
                  <button
                    class="btn-sm"
                    @click="togglePermisoMasivoColegio(col.id_colegio, false)"
                    :disabled="cargando"
                  >
                    Quitar a todos
                  </button>
                </td>
                <td>
                  <button
                    class="btn-sm"
                    :class="col.estado === 'activo' ? 'btn-peligro' : 'btn-exito'"
                    @click="toggleEstadoColegio(col)"
                    :disabled="cargando"
                  >
                    {{ col.estado === 'activo' ? 'Desactivar' : 'Activar' }}
                  </button>
                </td>
              </tr>
              <tr v-if="colegios.length === 0">
                <td colspan="6" class="vacio">Aún no hay colegios registrados.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="tabActiva === 'tiempos'" class="tab-contenido">
      <div class="card">
        <h2>Tiempo de uso en pausas activas por colegio</h2>
        <div class="tabla-responsive">
          <table>
            <thead>
              <tr>
                <th>Colegio</th>
                <th>Estado</th>
                <th>Pausas iniciadas</th>
                <th>Pausas terminadas</th>
                <th>Tiempo total acumulado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in tiemposColegios" :key="item.id_colegio">
                <td><strong>{{ item.nombre }}</strong></td>
                <td>
                  <span :class="['estado-pill', item.estado === 'activo' ? 'activo' : 'inactivo']">
                    {{ item.estado }}
                  </span>
                </td>
                <td>{{ item.total_pausas }}</td>
                <td>{{ item.pausas_completadas }}</td>
                <td><strong>{{ formatearTiempo(item.total_segundos) }}</strong></td>
              </tr>
              <tr v-if="tiemposColegios.length === 0">
                <td colspan="5" class="vacio">No hay colegios para mostrar métricas.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-if="modalPassword.abierto" class="modal-overlay" @click.self="modalPassword.abierto = false">
      <div class="modal-caja" role="dialog" aria-modal="true" aria-labelledby="modal-pass-titulo">
        <h3 id="modal-pass-titulo">Restablecer contraseña</h3>
        <p>Usuario: <strong>{{ modalPassword.nombreUsuario }}</strong></p>
        <form @submit.prevent="handleRestablecerPassword">
          <div class="campo">
            <label for="nueva-clave">Nueva contraseña (mínimo 6 caracteres)</label>
            <input
              id="nueva-clave"
              v-model="modalPassword.nueva_password"
              type="password"
              minlength="6"
              required
              autofocus
            />
          </div>
          <div class="modal-botones">
            <button type="button" class="btn-secundario" @click="modalPassword.abierto = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primario" :disabled="cargando">
              Guardar contraseña
            </button>
          </div>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
.admin-panel {
  max-width: 1150px;
  margin: 0 auto;
  padding: 1.5rem;
  color: #1e293b;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.panel-header h1 {
  margin: 0;
  font-size: 1.6rem;
}

.subtitulo {
  margin: 0.25rem 0 0;
  color: #475569;
  font-size: 0.95rem;
}

.alerta {
  padding: 0.85rem 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  font-weight: 500;
}

.alerta-exito {
  background-color: #dcfce7;
  color: #166534;
  border: 1px solid #86efac;
}

.alerta-error {
  background-color: #fee2e2;
  color: #991b1b;
  border: 1px solid #fca5a5;
}

.tabs {
  display: flex;
  gap: 0.5rem;
  border-bottom: 2px solid #e2e8f0;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.tab-btn {
  padding: 0.75rem 1.25rem;
  background: transparent;
  border: none;
  border-bottom: 3px solid transparent;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
}

.tab-btn.activa {
  color: #0f172a;
  border-bottom-color: #2563eb;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 1.25rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.card h2 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.2rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  align-items: end;
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.campo label {
  font-size: 0.88rem;
  font-weight: 600;
  color: #334155;
}

.campo input,
.campo select,
.filtros-controles input,
.filtros-controles select {
  padding: 0.55rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.95rem;
}

.campo-check {
  justify-content: center;
  padding-bottom: 0.4rem;
}

.campo-check label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.filtros-barra {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1rem;
}

.filtros-barra h2 {
  margin: 0;
}

.filtros-controles {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.tabla-responsive {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.92rem;
}

th,
td {
  text-align: left;
  padding: 0.75rem;
  border-bottom: 1px solid #e2e8f0;
}

th {
  background-color: #f8fafc;
  font-weight: 600;
  color: #334155;
}

tr.desactivado {
  opacity: 0.65;
  background-color: #f8fafc;
}

.texto-menor {
  font-size: 0.82rem;
  color: #64748b;
}

.badge {
  background: #e2e8f0;
  color: #1e293b;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: capitalize;
}

.estado-pill {
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
}

.estado-pill.activo {
  background: #dcfce7;
  color: #166534;
}

.estado-pill.inactivo {
  background: #fee2e2;
  color: #991b1b;
}

.acciones-celda {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}

button {
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primario {
  background-color: #2563eb;
  color: #ffffff;
  padding: 0.6rem 1.1rem;
}

.btn-secundario {
  background-color: #f1f5f9;
  color: #0f172a;
  border-color: #cbd5e1;
  padding: 0.55rem 1rem;
}

.btn-sm {
  padding: 0.35rem 0.65rem;
  font-size: 0.82rem;
  background-color: #f1f5f9;
  border-color: #cbd5e1;
  color: #0f172a;
}

.btn-peligro {
  background-color: #fee2e2;
  border-color: #fca5a5;
  color: #991b1b;
}

.btn-exito {
  background-color: #dcfce7;
  border-color: #86efac;
  color: #166534;
}

.btn-toggle {
  padding: 0.3rem 0.75rem;
  font-size: 0.82rem;
  background-color: #e2e8f0;
  color: #334155;
}

.btn-toggle.encendido {
  background-color: #2563eb;
  color: #ffffff;
}

.vacio {
  text-align: center;
  color: #64748b;
  padding: 1.5rem;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 50;
}

.modal-caja {
  background: #ffffff;
  padding: 1.5rem;
  border-radius: 10px;
  width: 100%;
  max-width: 420px;
}

.modal-caja h3 {
  margin-top: 0;
}

.modal-botones {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.25rem;
}
</style>