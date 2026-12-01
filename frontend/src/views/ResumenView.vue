
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '../stores/authStore'

import {
  obtenerMisPausas,
  calcularActividadSemanal
} from '../services/docenteService'

import {
  obtenerFechas,
  calcularEstadisticas,
  obtenerEstadoPausa
} from '../services/estadisticasService'

const authStore = useAuthStore()

const registros = ref([])
const cargando = ref(true)
const error = ref('')
const filtroEstado = ref('todos')
const fechas = ref(obtenerFechas())

// Cargar registros desde Supabase
async function cargarDatos() {
  cargando.value = true
  error.value = ''

  try {
    fechas.value = obtenerFechas()

    registros.value = await obtenerMisPausas(
      fechas.value.inicioSemana,
      fechas.value.finSemana
    )

  } catch (err) {
    console.error('Error al cargar resumen:', err)

    error.value =
      err.message || 'No fue posible cargar tu actividad.'

  } finally {
    cargando.value = false
  }
}

// Estadísticas personales
const estadisticas = computed(() =>
  calcularEstadisticas(registros.value)
)

// Actividad de lunes a domingo
const actividadSemanal = computed(() =>
  calcularActividadSemanal(
    registros.value,
    fechas.value.inicioSemana
  )
)

// Valor máximo para calcular las barras
const maximoPausas = computed(() =>
  Math.max(
    1,
    ...actividadSemanal.value.map(dia => dia.cantidad)
  )
)

// Filtrar historial
const historialFiltrado = computed(() => {
  return registros.value.filter(registro => {
    if (filtroEstado.value === 'completadas') {
      return obtenerEstadoPausa(registro) === 'completada'
    }

    if (filtroEstado.value === 'incompletas') {
      return obtenerEstadoPausa(registro) === 'incompleta'
    }

    if (filtroEstado.value === 'sin_cierre') {
      return obtenerEstadoPausa(registro) === 'sin_cierre'
    }

    return true
  })
})

// Nombre del docente
const nombreDocente = computed(() =>
  authStore.usuario?.nombre || 'Docente'
)

// Formatear fecha
function formatearFecha(fecha) {
  return new Date(fecha).toLocaleDateString('es-CL', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

// Formatear hora
function formatearHora(fecha) {
  return new Date(fecha).toLocaleTimeString('es-CL', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Formatear duración
function formatearDuracion(segundos) {
  const total = Math.max(0, Number(segundos) || 0)
  const minutos = Math.floor(total / 60)
  const restantes = Math.floor(total % 60)

  return `${minutos} min ${restantes} s`
}

onMounted(cargarDatos)
</script>

<template>
  <section class="resumen-page">

    <!-- Banner principal -->
    <div class="banner">

      <div>
        <span class="banner-etiqueta">
          MI ACTIVIDAD DOCENTE
        </span>

        <h1>¡Hola, {{ nombreDocente }}!</h1>

        <p>
          Conoce tu participación y el progreso de tus
          pausas activas durante esta semana.
        </p>
      </div>

      <div class="banner-icono" aria-hidden="true">
        ✳
      </div>

    </div>

    <!-- Estado de carga -->
    <div v-if="cargando" class="estado-pantalla">
      Cargando tu actividad...
    </div>

    <!-- Mensaje de error -->
    <div
      v-else-if="error"
      class="estado-error"
      role="alert"
    >
      <p>{{ error }}</p>

      <button @click="cargarDatos">
        Reintentar
      </button>
    </div>

    <template v-else>

      <!-- Indicadores personales -->
      <div class="indicadores">

        <article class="indicador">
          <div class="indicador-icono verde">↗</div>

          <span>Pausas de hoy</span>

          <strong>{{ estadisticas.pausasHoy }}</strong>

          <small>Actividad del día</small>
        </article>

        <article class="indicador">
          <div class="indicador-icono azul">▦</div>

          <span>Pausas semanales</span>

          <strong>{{ estadisticas.pausasSemana }}</strong>

          <small>Desde el lunes</small>
        </article>

        <article class="indicador">
          <div class="indicador-icono amarillo">◷</div>

          <span>Minutos de actividad</span>

          <strong>{{ estadisticas.minutosTotales }}</strong>

          <small>Tiempo acumulado semanal</small>
        </article>

        <article class="indicador">
          <div class="indicador-icono coral">✓</div>

          <span>Pausas completadas</span>

          <strong>
            {{ estadisticas.porcentajeCompletadas }}%
          </strong>

          <small>
            {{ estadisticas.completadas }} completadas
          </small>
        </article>

      </div>

      <!-- Actividad semanal -->
      <div class="paneles-estadisticas">

        <section class="panel grafico-panel">

          <div class="panel-header">
            <div>
              <h2>Actividad semanal</h2>

              <p>
                Cantidad de pausas realizadas por día.
              </p>
            </div>
          </div>

          <div
            class="grafico"
            role="img"
            :aria-label="actividadSemanal.map(
              dia => `${dia.dia}: ${dia.cantidad} pausas`
            ).join(', ')"
          >

            <div
              v-for="dia in actividadSemanal"
              :key="dia.dia"
              class="columna-grafico"
            >

              <div class="barra-contenedor">

                <div
                  class="barra"
                  :class="{ 'barra-vacia': dia.cantidad === 0 }"
                  :style="{
                    height: dia.cantidad === 0
                      ? '4px'
                      : `${dia.cantidad / maximoPausas * 100}%`
                  }"
                >
                  <span class="barra-valor">
                    {{ dia.cantidad }}
                  </span>
                </div>

              </div>

              <span class="dia-grafico">
                {{ dia.dia }}
              </span>

            </div>

          </div>

        </section>

        <!-- Estado de las pausas -->
        <section class="panel cumplimiento-panel">

          <div class="panel-header">
            <div>
              <h2>Cumplimiento semanal</h2>

              <p>Estado de tus pausas activas.</p>
            </div>
          </div>

          <div class="cumplimiento">

            <div
              class="grafico-circular"
              :style="{
                background: `conic-gradient(
                  #087f8c 0% ${estadisticas.porcentajeCompletadas}%,
                  ${estadisticas.totalFinalizadas ? '#d87563' : '#e0ebf1'} ${estadisticas.porcentajeCompletadas}% 100%
                )`
              }"
            >
              <div class="circulo-interior">

                <strong>
                  {{ estadisticas.porcentajeCompletadas }}%
                </strong>

                <small>Completadas</small>

              </div>
            </div>

            <div class="leyenda">

              <div class="leyenda-fila">
                <span class="punto punto-verde"></span>

                <span>Completadas</span>

                <strong>
                  {{ estadisticas.completadas }}
                </strong>
              </div>

              <div class="leyenda-fila">
                <span class="punto punto-coral"></span>

                <span>Incompletas</span>

                <strong>
                  {{ estadisticas.incompletas }}
                </strong>
              </div>

              <div class="leyenda-fila">
                <span class="punto punto-amarillo"></span>
                <span>Sin cierre</span>
                <strong>{{ estadisticas.sinCierre }}</strong>
              </div>
              <p class="nota-cumplimiento">Cumplimiento calculado sobre {{ estadisticas.totalFinalizadas }} pausas con resultado definitivo.</p>
              <div class="leyenda-fila total">
                <span>Total semanal</span>

                <strong>
                  {{ estadisticas.pausasSemana }}
                </strong>
              </div>

            </div>

          </div>

        </section>

      </div>

      <!-- Historial -->
      <section class="panel historial-panel">

        <div class="panel-header historial-header">

          <div>
            <h2>Historial de pausas activas</h2>

            <p>
              Revisa tus registros de la semana actual.
            </p>
          </div>

          <button
            class="boton-actualizar"
            @click="cargarDatos"
          >
            ↻ Actualizar
          </button>

        </div>

        <div class="filtros">

          <select
            v-model="filtroEstado"
            aria-label="Filtrar historial por estado"
          >
            <option value="todos">
              Todos los estados
            </option>

            <option value="completadas">
              Completadas
            </option>

            <option value="incompletas">
              Incompletas
            </option>
            <option value="sin_cierre">Sin cierre</option>
          </select>

        </div>

        <div class="tabla-contenedor">

          <table class="tabla-historial">

            <thead>
              <tr>
                <th>Rutina</th>
                <th>Fecha</th>
                <th>Hora</th>
                <th>Duración</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>

              <tr
                v-for="registro in historialFiltrado"
                :key="registro.id_registro"
              >

                <td>
                  <div class="rutina-info">

                    <div class="rutina-icono">✳</div>

                    <strong>
                      {{ registro.nombreRutina || `Rutina #${registro.id_rutina}` }}
                    </strong>

                  </div>
                </td>

                <td>
                  {{ formatearFecha(registro.fecha_inicio) }}
                </td>

                <td>
                  {{ formatearHora(registro.fecha_inicio) }}
                </td>

                <td>
                  {{
                    formatearDuracion(
                      registro.duracion_segundos
                    )
                  }}
                </td>

                <td>
                  <span
                    class="estado"
                    :class="obtenerEstadoPausa(registro)"
                  >
                    {{ ({ completada: 'Completada', incompleta: 'Incompleta', sin_cierre: 'Sin cierre' })[obtenerEstadoPausa(registro)] }}
                  </span>
                </td>

              </tr>

              <tr v-if="historialFiltrado.length === 0">
                <td colspan="5" class="sin-resultados">

                  <div class="vacio-icono">▦</div>

                  <strong>
                    No hay pausas para mostrar
                  </strong>

                  <p>
                    Los registros aparecerán aquí cuando
                    realices pausas activas.
                  </p>

                </td>
              </tr>

            </tbody>

          </table>

        </div>

        <div class="panel-footer">
          Mostrando {{ historialFiltrado.length }}
          de {{ registros.length }} registros.
        </div>

      </section>

    </template>

  </section>
</template>

<style scoped>
.resumen-page {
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
  line-height: 1.6;
  color: #d7f6f1;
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
  color: #153e52;
  font-size: 30px;
}

.indicador small {
  color: #718da0;
  font-size: 11px;
}

.paneles-estadisticas {
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: 20px;
  margin-bottom: 25px;
}

.panel {
  background: white;
  border: 1px solid #e0ebf1;
  border-radius: 12px;
  overflow: hidden;
  min-width: 0;
}

.panel-header {
  padding: 22px;
}

.panel-header h2 {
  font-size: 18px;
  margin: 0 0 8px;
}

.panel-header p {
  color: #718da0;
  font-size: 12px;
  margin: 0;
}

.grafico {
  display: flex;
  gap: 14px;
  padding: 25px 22px;
  height: 230px;
  box-sizing: border-box;
}

.columna-grafico {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.barra-contenedor {
  width: 100%;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.barra {
  position: relative;
  width: 65%;
  max-width: 45px;
  background: linear-gradient(
    180deg,
    #49c6c3,
    #087f8c
  );
  border-radius: 6px 6px 0 0;
  transition: height 0.3s ease;
}

.barra-vacia {
  background: #dce8ee;
}

.barra-valor {
  position: absolute;
  top: -22px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 12px;
  color: #527e91;
  font-weight: 600;
}

.dia-grafico {
  color: #718da0;
  font-size: 11px;
}

.cumplimiento {
  padding: 15px 25px 25px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 25px;
}

.grafico-circular {
  width: 145px;
  height: 145px;
  border-radius: 50%;
  display: grid;
  place-items: center;
}

.circulo-interior {
  width: 115px;
  height: 115px;
  border-radius: 50%;
  background: white;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.circulo-interior strong {
  color: #153e52;
  font-size: 27px;
}

.circulo-interior small {
  font-size: 10px;
  color: #718da0;
}

.leyenda {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.leyenda-fila {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 12px;
  color: #527e91;
}

.leyenda-fila strong {
  margin-left: auto;
  color: #153e52;
}

.punto {
  width: 9px;
  height: 9px;
  border-radius: 50%;
}

.punto-verde {
  background: #087f8c;
}

.punto-coral {
  background: #d87563;
}

.total {
  border-top: 1px solid #e0ebf1;
  padding-top: 12px;
  font-weight: 600;
}

.historial-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
}

.boton-actualizar,
.estado-error button {
  background: #087f8c;
  color: white;
  border: none;
  border-radius: 7px;
  padding: 11px 17px;
  font-weight: 600;
  cursor: pointer;
}

.boton-actualizar:hover {
  background: #066a75;
}

.filtros {
  padding: 0 22px 22px;
}

.filtros select {
  padding: 11px 13px;
  border: 1px solid #c8dce9;
  border-radius: 7px;
  background: #f8fbfd;
  color: #153e52;
  outline-color: #087f8c;
}

.tabla-contenedor {
  overflow-x: auto;
}

.tabla-historial {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
  font-size: 12px;
}

.tabla-historial th {
  padding: 15px;
  background: #f3f8fb;
  color: #718da0;
  text-align: left;
  font-weight: 600;
}

.tabla-historial td {
  padding: 15px;
  border-bottom: 1px solid #edf2f5;
}

.tabla-historial tbody tr:hover {
  background: #f8fbfd;
}

.rutina-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rutina-icono {
  width: 35px;
  height: 35px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: #d7f6f1;
  color: #087f8c;
  font-size: 20px;
}

.estado {
  display: inline-block;
  border-radius: 20px;
  padding: 6px 11px;
  font-size: 11px;
  font-weight: 600;
}

.completada {
  background: #e5f7ec;
  color: #18794e;
}

.incompleta {
  background: #ffe5df;
  color: #c65b4b;
}

.sin-estado {
  background: #edf2f5;
  color: #527e91;
}

.sin-resultados {
  text-align: center;
  padding: 45px 20px !important;
  white-space: normal;
  color: #718da0;
}

.sin-resultados strong {
  color: #153e52;
}

.sin-resultados p {
  font-size: 12px;
  margin-top: 10px;
}

.vacio-icono {
  font-size: 35px;
  color: #87b9bf;
  margin-bottom: 15px;
}

.panel-footer {
  padding: 18px 22px;
  color: #718da0;
  font-size: 12px;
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

@media (max-width: 1100px) {
  .indicadores {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .paneles-estadisticas {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .resumen-page {
    padding: 15px;
  }

  .indicadores {
    grid-template-columns: 1fr;
  }

  .banner-icono {
    display: none;
  }

  .banner h1 {
    font-size: 23px;
  }

  .historial-header {
    flex-direction: column;
    align-items: stretch;
  }

  .grafico {
    gap: 7px;
  }
}
 .sin_cierre { background: #fff0ce; color: #805b13; }
.punto-amarillo { background: #b48932; }
.nota-cumplimiento { font-size: 12px; color: #527e91; margin: 0; }
</style>
