<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/authStore'
import NuevoDocenteModal from '../components/NuevoDocenteModal.vue'

import {
  obtenerColegio,
  obtenerDocentes,
  obtenerPausasDocentes
} from '../services/colegioService'

import {
  obtenerFechas,
  calcularEstadisticas
} from '../services/estadisticasService'

const authStore = useAuthStore()

const colegio = ref(null)
const docentes = ref([])
const registros = ref([])
const busqueda = ref('')
const filtroEstado = ref('todos')
const cargando = ref(true)
const error = ref('')
const mostrarModal = ref(false)
const mensajeExito = ref('')
// Cargar información desde Supabase
async function cargarDatos() {
  cargando.value = true
  error.value = ''

  try {
    const idColegio = authStore.usuario?.id_colegio

    if (!idColegio) {
      throw new Error(
        'Tu cuenta no tiene un colegio asignado.'
      )
    }

    colegio.value = await obtenerColegio(idColegio)

    docentes.value = await obtenerDocentes(idColegio)

    const idsDocentes = docentes.value.map(
      docente => docente.id
    )

    const fechas = obtenerFechas()

    registros.value = await obtenerPausasDocentes(
      idsDocentes,
      fechas.inicioSemana,
      fechas.finSemana
    )

  } catch (err) {
    console.error('Error al cargar docentes:', err)

    error.value =
      err.message || 'No fue posible cargar los datos.'

  } finally {
    cargando.value = false
  }
}

// Estadísticas generales del colegio
const estadisticas = computed(() =>
  calcularEstadisticas(registros.value)
)

// Cantidad de docentes activos
const docentesActivos = computed(() =>
  docentes.value.filter(docente => docente.activo).length
)

// Estadísticas individuales
const docentesConEstadisticas = computed(() =>
  docentes.value.map(docente => {
    const pausas = registros.value.filter(
      registro => registro.id_usuario === docente.id
    )

    return {
      ...docente,
      estadisticas: calcularEstadisticas(pausas)
    }
  })
)

// Buscador y filtro de estado
const docentesFiltrados = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()

  return docentesConEstadisticas.value.filter(docente => {
    const nombreCompleto =
      `${docente.nombre} ${docente.apellido}`.toLowerCase()

    const coincideBusqueda =
      nombreCompleto.includes(texto) ||
      docente.correo.toLowerCase().includes(texto)

    const coincideEstado =
      filtroEstado.value === 'todos' ||
      (filtroEstado.value === 'activos' && docente.activo) ||
      (filtroEstado.value === 'inactivos' && !docente.activo)

    return coincideBusqueda && coincideEstado
  })
})

function obtenerIniciales(docente) {
  return (
    docente.nombre.charAt(0) +
    docente.apellido.charAt(0)
  ).toUpperCase()
}
async function docenteCreado(docente) {
  mostrarModal.value = false

  mensajeExito.value =
    `El docente ${docente.nombre} ${docente.apellido} fue creado correctamente.`

  await cargarDatos()
}
onMounted(cargarDatos)
</script>

<template>
  <section class="docentes-page">

    <NuevoDocenteModal
      v-if="mostrarModal && colegio"
      :colegio="colegio"
      @cerrar="mostrarModal = false"
      @creado="docenteCreado"
    />

    <div v-if="mensajeExito" class="mensaje-exito" role="status">
      <span>✓ {{ mensajeExito }}</span>
      <button type="button" aria-label="Cerrar mensaje" @click="mensajeExito = ''">×</button>
    </div>


    <!-- Encabezado -->
    <div class="banner">
      <div>
        <span class="banner-etiqueta">
          GESTIÓN INSTITUCIONAL
        </span>

        <h1>Gestión de docentes</h1>

        <p>
          Administra y conoce la participación de los
          docentes de tu comunidad educativa.
        </p>

        <span v-if="colegio" class="nombre-colegio">
          {{ colegio.nombre }}
        </span>
      </div>

      <div class="banner-icono" aria-hidden="true">
        ✳
      </div>
    </div>

    <!-- Cargando -->
    <div v-if="cargando" class="estado-pantalla">
      Cargando información del colegio...
    </div>

    <!-- Error -->
    <div v-else-if="error" class="estado-error" role="alert">
      <p>{{ error }}</p>

      <button @click="cargarDatos">
        Reintentar
      </button>
    </div>

    <template v-else>

      <!-- Indicadores -->
      <div class="indicadores">

        <article class="indicador">
          <div class="indicador-icono verde">♙</div>

          <span>Docentes activos</span>

          <strong>{{ docentesActivos }}</strong>

          <small>
            De {{ docentes.length }} registrados
          </small>
        </article>

        <article class="indicador">
          <div class="indicador-icono azul">↗</div>

          <span>Pausas de hoy</span>

          <strong>{{ estadisticas.pausasHoy }}</strong>

          <small>Registros del día</small>
        </article>

        <article class="indicador">
          <div class="indicador-icono amarillo">▦</div>

          <span>Pausas semanales</span>

          <strong>{{ estadisticas.pausasSemana }}</strong>

          <small>Desde el lunes</small>
        </article>

        <article class="indicador">
          <div class="indicador-icono coral">✓</div>

          <span>Pausas completadas</span>

          <strong>
            {{ estadisticas.porcentajeCompletadas }}%
          </strong>

          <small>
            {{ estadisticas.completadas }} de {{ estadisticas.totalFinalizadas }} finalizadas · {{ estadisticas.sinCierre }} sin cierre
          </small>
        </article>

      </div>

      <!-- Tabla de docentes -->
      <section class="panel-docentes">

        <div class="panel-header">
          <div>
            <h2>Docentes del establecimiento</h2>

            <p>
              Consulta la actividad de tu equipo docente.
            </p>
          </div>

          <div class="acciones-panel">
            <button type="button" class="boton-actualizar" @click="cargarDatos">
              ↻ Actualizar
            </button>
            <button
              v-if="colegio && authStore.usuario?.rol === 'colegio'"
              type="button"
              class="boton-nuevo"
              @click="mensajeExito = ''; mostrarModal = true"
            >
              + Nuevo docente
            </button>
          </div>
        </div>

        <!-- Filtros -->
        <div class="filtros">

          <input
            v-model="busqueda"
            type="search"
            placeholder="Buscar por nombre o correo..."
            aria-label="Buscar docente"
          />

          <select
            v-model="filtroEstado"
            aria-label="Filtrar por estado"
          >
            <option value="todos">
              Todos los estados
            </option>

            <option value="activos">
              Activos
            </option>

            <option value="inactivos">
              Inactivos
            </option>
          </select>

        </div>

        <!-- Tabla -->
        <div class="tabla-contenedor">

          <table class="tabla-docentes">

            <thead>
              <tr>
                <th>Docente</th>
                <th>Estado</th>
                <th>Hoy</th>
                <th>Semana</th>
                <th>Completadas</th>
                <th>Incompletas</th>
                <th>Sin cierre</th>
                <th>Minutos</th>
              </tr>
            </thead>

            <tbody>

              <tr
                v-for="docente in docentesFiltrados"
                :key="docente.id"
              >

                <td>
                  <div class="docente-info">

                    <div class="avatar">
                      {{ obtenerIniciales(docente) }}
                    </div>

                    <div>
                      <strong>
                        {{ docente.nombre }}
                        {{ docente.apellido }}
                      </strong>

                      <small>{{ docente.correo }}</small>
                    </div>

                  </div>
                </td>

                <td>
                  <span
                    class="estado"
                    :class="docente.activo
                      ? 'activo'
                      : 'inactivo'"
                  >
                    {{
                      docente.activo
                        ? 'Activo'
                        : 'Inactivo'
                    }}
                  </span>
                </td>

                <td>
                  {{ docente.estadisticas.pausasHoy }}
                </td>

                <td>
                  {{ docente.estadisticas.pausasSemana }}
                </td>

                <td class="texto-verde">
                  {{ docente.estadisticas.completadas }}
                </td>

                <td class="texto-coral">
                  {{ docente.estadisticas.incompletas }}
                </td>

                <td class="texto-amarillo">{{ docente.estadisticas.sinCierre }}</td>
                <td>
                  {{ docente.estadisticas.minutosTotales }}
                </td>

              </tr>

              <tr v-if="docentesFiltrados.length === 0">
                <td colspan="8" class="sin-resultados">
                  No se encontraron docentes.
                </td>
              </tr>

            </tbody>

          </table>

        </div>

        <div class="panel-footer">
          Mostrando {{ docentesFiltrados.length }}
          de {{ docentes.length }} docentes.
        </div>

      </section>

    </template>

  </section>
</template>

<style scoped>
.docentes-page {
  padding: 28px;
  color: #153e52;
}

.banner {
  background: linear-gradient(120deg, #087f8c, #139da5);
  border-radius: 15px;
  padding: 30px;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 25px;
  overflow: hidden;
}

.banner-etiqueta {
  font-size: 10px;
  letter-spacing: 2px;
  font-weight: 700;
  color: #bdeeea;
}

.banner h1 {
  font-size: 29px;
  margin: 12px 0;
}

.banner p {
  font-size: 14px;
  color: #d7f6f1;
  line-height: 1.6;
}

.nombre-colegio {
  display: inline-block;
  margin-top: 12px;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 6px;
  padding: 8px 12px;
  font-size: 12px;
}

.banner-icono {
  font-size: 100px;
  opacity: 0.25;
  padding: 0 20px;
}

.indicadores {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 25px;
}

.indicador {
  background: white;
  border: 1px solid #e0ebf1;
  border-radius: 12px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.indicador-icono {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 24px;
}

.verde {
  background: #d7f6f1;
  color: #087f8c;
}

.azul {
  background: #e1efff;
  color: #477ac5;
}

.amarillo {
  background: #fff2ce;
  color: #a57a22;
}

.coral {
  background: #ffe5df;
  color: #d87563;
}

.indicador span {
  color: #718da0;
  font-size: 12px;
}

.indicador strong {
  font-size: 30px;
  color: #153e52;
}

.indicador small {
  font-size: 11px;
  color: #718da0;
}

.panel-docentes {
  background: white;
  border: 1px solid #e0ebf1;
  border-radius: 12px;
  overflow: hidden;
}

.panel-header {
  padding: 22px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 15px;
}

.panel-header h2 {
  font-size: 19px;
  margin: 0 0 8px;
}

.panel-header p {
  font-size: 12px;
  color: #718da0;
  margin: 0;
}

.boton-actualizar {
  background: #087f8c;
  color: white;
  border: none;
  border-radius: 7px;
  padding: 11px 17px;
  cursor: pointer;
  font-weight: 600;
}

.boton-actualizar:hover {
  background: #066a75;
}

.filtros {
  display: flex;
  gap: 12px;
  padding: 0 22px 22px;
}

.filtros input,
.filtros select {
  border: 1px solid #c8dce9;
  border-radius: 7px;
  padding: 11px 13px;
  background: #f8fbfd;
  color: #153e52;
  outline-color: #087f8c;
}

.filtros input {
  flex: 1;
  min-width: 0;
}

.tabla-contenedor {
  overflow-x: auto;
}

.tabla-docentes {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  white-space: nowrap;
}

.tabla-docentes th {
  background: #f3f8fb;
  color: #718da0;
  padding: 15px;
  text-align: left;
  font-weight: 600;
}

.tabla-docentes td {
  padding: 15px;
  border-bottom: 1px solid #edf2f5;
}

.tabla-docentes tbody tr:hover {
  background: #f8fbfd;
}

.docente-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #d7f6f1;
  color: #087f8c;
  display: grid;
  place-items: center;
  font-weight: 700;
  flex-shrink: 0;
}

.docente-info strong {
  display: block;
  font-size: 12px;
}

.docente-info small {
  display: block;
  color: #718da0;
  font-size: 11px;
  margin-top: 5px;
}

.estado {
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
}

.activo {
  background: #e5f7ec;
  color: #18794e;
}

.inactivo {
  background: #f1f1f1;
  color: #777;
}

.texto-verde {
  color: #18794e;
  font-weight: 600;
}

.texto-coral {
  color: #c65b4b;
  font-weight: 600;
}

.sin-resultados {
  text-align: center;
  color: #718da0;
  padding: 40px !important;
}

.panel-footer {
  padding: 18px 22px;
  font-size: 12px;
  color: #718da0;
}

.estado-pantalla,
.estado-error {
  background: white;
  padding: 30px;
  border-radius: 12px;
  text-align: center;
}

.estado-error {
  color: #b42318;
}

.estado-error button {
  background: #087f8c;
  color: white;
  border: none;
  padding: 10px 18px;
  border-radius: 6px;
  cursor: pointer;
}

@media (max-width: 1100px) {
  .indicadores {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .docentes-page {
    padding: 15px;
  }

  .indicadores {
    grid-template-columns: 1fr;
  }

  .filtros,
  .panel-header {
    flex-direction: column;
    align-items: stretch;
  }

  .banner-icono {
    display: none;
  }

  .banner h1 {
    font-size: 23px;
  }
}

.acciones-panel {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.boton-nuevo {
  background: #087f8c;
  color: white;
  border: none;
  border-radius: 7px;
  padding: 11px 17px;
  cursor: pointer;
  font-weight: 600;
}

.boton-nuevo:hover {
  background: #066a75;
}

.acciones-panel .boton-actualizar {
  background: white;
  color: #087f8c;
  border: 1px solid #087f8c;
}

.acciones-panel .boton-actualizar:hover {
  background: #eaf6f5;
}

.mensaje-exito {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  background: #e5f7ec;
  border: 1px solid #b9e5cd;
  color: #18794e;
  padding: 15px 20px;
  border-radius: 9px;
  margin-bottom: 20px;
  font-size: 13px;
}

.mensaje-exito button {
  background: none;
  border: none;
  color: #18794e;
  font-size: 20px;
  cursor: pointer;
}
.texto-amarillo { color: #805b13; font-weight: 600; }
</style>
