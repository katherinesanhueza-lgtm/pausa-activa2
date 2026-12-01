<script setup>
// RF-16: panel del admin con los reportes pendientes, agrupados por ejercicio o rutina.
// Por cada ejercicio decide una vez: retirarlo (RF-15) o descartar los reportes.
// Por cada rutina: hacerla privada (solo la ve su autor) o descartar los reportes.
import { computed, onMounted, ref } from 'vue'
import * as reporteService from '../services/reporteService'
import * as ejercicioService from '../services/ejercicioService'
import { MOTIVOS_REPORTE, agruparReportes } from '../utils/reportes.js'
import { textoDe } from '../utils/ejercicio.js'

const emit = defineEmits(['ver', 'ejercicio-actualizado'])

const grupos = ref([])
const cargando = ref(true)
const error = ref('')
const mensaje = ref('')
const procesando = ref('') // clave del grupo que se está resolviendo
const confirmando = ref('') // clave del grupo que pide confirmar el retiro

const total = computed(() =>
  grupos.value.reduce((suma, grupo) => suma + grupo.reportes.length, 0)
)

function nombreDe(grupo) {
  return grupo.contenido?.nombre ?? (grupo.tipo === 'rutina' ? 'Rutina sin nombre' : 'Ejercicio sin nombre')
}

// La rutina sigue a la vista de todos si es pública y activa.
function rutinaPublica(grupo) {
  return grupo.contenido?.visibilidad === 'publica' && grupo.contenido?.estado === 'activa'
}

const MENSAJES = {
  retirar: nombre => `Se retiró «${nombre}» y se cerraron sus reportes. El video sigue en YouTube.`,
  hacer_privada: nombre => `«${nombre}» ahora es privada (solo la ve su autor) y se cerraron sus reportes.`,
  descartar: (nombre, tipo) => `Se descartaron los reportes de «${nombre}». ${tipo === 'rutina' ? 'La rutina' : 'El ejercicio'} sigue publicado.`,
}

function personaDe(perfil) {
  return perfil ? `${perfil.nombre} ${perfil.apellido}` : 'Usuario desconocido'
}

function fechaDe(fecha) {
  return new Date(fecha).toLocaleString('es-CL', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

function plural(cantidad, singular, varios) {
  return `${cantidad} ${cantidad === 1 ? singular : varios}`
}

async function cargar() {
  cargando.value = true
  error.value = ''

  try {
    grupos.value = agruparReportes(await reporteService.listarReportesPendientes())
  } catch (err) {
    console.error(err)
    error.value = reporteService.mensajeDeError(err)
  } finally {
    cargando.value = false
  }
}

// decision: 'retirar' (ejercicio), 'hacer_privada' (rutina) o 'descartar'.
// Primero se cambia el contenido y después se cierran sus reportes.
async function resolver(grupo, decision) {
  procesando.value = grupo.clave
  error.value = ''
  mensaje.value = ''

  try {
    if (decision === 'retirar' && grupo.contenido?.estado === 'activo') {
      const actualizado = await ejercicioService.cambiarEstadoEjercicio(grupo.idContenido, 'retirado')
      emit('ejercicio-actualizado', actualizado)
    }
    if (decision === 'hacer_privada' && grupo.contenido?.visibilidad === 'publica') {
      await reporteService.hacerPrivadaRutina(grupo.idContenido)
    }
    await reporteService.resolverReportes(grupo.reportes.map(reporte => reporte.id_reporte), decision)

    grupos.value = grupos.value.filter(otro => otro.clave !== grupo.clave)
    mensaje.value = MENSAJES[decision](nombreDe(grupo), grupo.tipo)
  } catch (err) {
    console.error(err)
    error.value = reporteService.mensajeDeError(err)
  } finally {
    procesando.value = ''
    confirmando.value = ''
  }
}

onMounted(cargar)
</script>

<template>
  <section class="panel-reportes" aria-labelledby="titulo-reportes">
    <header class="cabecera">
      <h2 id="titulo-reportes">
        Reportes pendientes
        <span v-if="!cargando" class="total">{{ total }}</span>
      </h2>
      <button type="button" class="boton secundario" :disabled="cargando" @click="cargar">Actualizar</button>
    </header>

    <p v-if="mensaje" class="mensaje" role="status">{{ mensaje }}</p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <p v-if="cargando" class="vacio">Cargando reportes…</p>
    <p v-else-if="!grupos.length" class="vacio">No hay reportes pendientes.</p>

    <ul v-else class="grupos">
      <li v-for="grupo in grupos" :key="grupo.clave" class="grupo">
        <div class="grupo-info">
          <button v-if="grupo.tipo === 'ejercicio'" type="button" class="titulo" @click="emit('ver', grupo.idContenido)">
            {{ nombreDe(grupo) }}
          </button>
          <p v-else class="titulo-rutina">
            <span class="etiqueta">Rutina</span> {{ nombreDe(grupo) }}
          </p>
          <p class="meta">
            De {{ personaDe(grupo.contenido?.creador) }} ·
            {{ plural(grupo.reportes.length, 'reporte', 'reportes') }}
            <span v-if="grupo.tipo === 'ejercicio' && grupo.contenido?.estado === 'retirado'" class="etiqueta aviso">Ya retirado</span>
            <span v-if="grupo.tipo === 'rutina' && !rutinaPublica(grupo)" class="etiqueta aviso">Ya no es pública</span>
          </p>
          <ul class="motivos" aria-label="Motivos">
            <li v-for="(cantidad, motivo) in grupo.motivos" :key="motivo" class="etiqueta">
              {{ textoDe(MOTIVOS_REPORTE, motivo) || motivo }} · {{ cantidad }}
            </li>
          </ul>
          <details>
            <summary>Ver cada reporte</summary>
            <ul class="detalle-reportes">
              <li v-for="reporte in grupo.reportes" :key="reporte.id_reporte">
                <strong>{{ textoDe(MOTIVOS_REPORTE, reporte.motivo) || reporte.motivo }}</strong>
                — {{ personaDe(reporte.reporta) }}, {{ fechaDe(reporte.fecha_reporte) }}
                <span v-if="reporte.descripcion" class="cita">«{{ reporte.descripcion }}»</span>
              </li>
            </ul>
          </details>
        </div>

        <!-- Rutinas: hacer privada (con confirmación) o descartar -->
        <template v-if="grupo.tipo === 'rutina'">
          <div v-if="confirmando === grupo.clave" class="confirmar" role="alert">
            <p>¿Hacer privada «{{ nombreDe(grupo) }}»? Dejará de verse en Comunidad; solo la verá su autor.</p>
            <div class="acciones">
              <button type="button" class="boton secundario" :disabled="procesando === grupo.clave" @click="confirmando = ''">
                Cancelar
              </button>
              <button type="button" class="boton peligro" :disabled="procesando === grupo.clave" @click="resolver(grupo, 'hacer_privada')">
                {{ procesando === grupo.clave ? 'Guardando…' : 'Sí, hacer privada' }}
              </button>
            </div>
          </div>
          <div v-else class="acciones">
            <button type="button" class="boton secundario" :disabled="procesando === grupo.clave" @click="resolver(grupo, 'descartar')">
              Descartar reportes
            </button>
            <button v-if="rutinaPublica(grupo)" type="button" class="boton peligro" :disabled="procesando === grupo.clave" @click="confirmando = grupo.clave">
              Hacer privada
            </button>
            <button v-else type="button" class="boton primario" :disabled="procesando === grupo.clave" @click="resolver(grupo, 'hacer_privada')">
              Cerrar reportes
            </button>
          </div>
        </template>

        <div v-else-if="confirmando === grupo.clave" class="confirmar" role="alert">
          <p>¿Retirar «{{ nombreDe(grupo) }}»? Dejará de verse en la biblioteca.</p>
          <div class="acciones">
            <button type="button" class="boton secundario" :disabled="procesando === grupo.clave" @click="confirmando = ''">
              Cancelar
            </button>
            <button type="button" class="boton peligro" :disabled="procesando === grupo.clave" @click="resolver(grupo, 'retirar')">
              {{ procesando === grupo.clave ? 'Retirando…' : 'Sí, retirar' }}
            </button>
          </div>
        </div>
        <div v-else class="acciones">
          <button type="button" class="boton secundario" :disabled="procesando === grupo.clave" @click="resolver(grupo, 'descartar')">
            Descartar reportes
          </button>
          <button
            v-if="grupo.contenido?.estado === 'activo'"
            type="button"
            class="boton peligro"
            :disabled="procesando === grupo.clave"
            @click="confirmando = grupo.clave"
          >
            Retirar ejercicio
          </button>
          <button
            v-else
            type="button"
            class="boton primario"
            :disabled="procesando === grupo.clave"
            @click="resolver(grupo, 'retirar')"
          >
            Cerrar reportes
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.panel-reportes {
  display: grid;
  gap: 12px;
  margin-bottom: 20px;
  padding: 18px 20px;
  border: 1px solid #f0d58c;
  border-radius: 12px;
  background: #fffaf0;
  color: #153e52;
}
.cabecera {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.cabecera h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 1.1rem;
}
.total {
  min-width: 26px;
  padding: 2px 8px;
  border-radius: 999px;
  background: #b42318;
  color: #fff;
  font-size: 0.8rem;
  text-align: center;
}
.vacio,
.mensaje,
.error {
  margin: 0;
  font-size: 0.9rem;
}
.vacio {
  color: #5c7d8d;
}
.mensaje {
  padding: 10px 12px;
  border-radius: 8px;
  background: #e5f7ec;
  color: #18794e;
}
.error {
  color: #b42318;
}
.grupos {
  display: grid;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.grupo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  padding: 14px 16px;
  border: 1px solid #d8e5ec;
  border-radius: 10px;
  background: #fff;
}
.grupo-info {
  display: grid;
  flex: 1 1 280px;
  gap: 6px;
  min-width: 0;
}
.titulo {
  justify-self: start;
  padding: 0;
  border: 0;
  background: none;
  color: #153e52;
  font: inherit;
  font-weight: 700;
  text-align: left;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.titulo:hover {
  color: #087f8c;
}
.titulo-rutina {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-weight: 700;
}
.titulo-rutina .etiqueta {
  background: #d7f6f1;
  color: #066a75;
}
.meta {
  margin: 0;
  color: #5c7d8d;
  font-size: 0.85rem;
}
.motivos {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.etiqueta {
  padding: 2px 8px;
  border-radius: 6px;
  background: #fbebeb;
  color: #912018;
  font-size: 0.78rem;
  font-weight: 600;
}
.etiqueta.aviso {
  background: #fff2ce;
  color: #7a5a14;
}
details {
  font-size: 0.85rem;
}
summary {
  cursor: pointer;
  color: #087f8c;
  font-weight: 600;
}
.detalle-reportes {
  display: grid;
  gap: 6px;
  margin: 8px 0 0;
  padding-left: 18px;
}
.cita {
  display: block;
  color: #4f6f80;
}
.confirmar {
  display: grid;
  gap: 8px;
  max-width: 320px;
}
.confirmar p {
  margin: 0;
  font-size: 0.9rem;
}
.acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}
.boton {
  min-height: 40px;
  padding: 0 14px;
  border-radius: 8px;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
}
.boton:disabled {
  opacity: 0.6;
  cursor: default;
}
.secundario {
  border: 1px solid #a9c1cd;
  background: #fff;
  color: #153e52;
}
.primario {
  border: 0;
  background: #087f8c;
  color: #fff;
}
.peligro {
  border: 0;
  background: #b42318;
  color: #fff;
}
.peligro:hover:not(:disabled) {
  background: #912018;
}
.boton:focus-visible,
.titulo:focus-visible,
summary:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 2px;
}
</style>
