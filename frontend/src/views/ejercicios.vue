<script setup>
// RF-08: biblioteca de ejercicios. Lista los ejercicios, permite subir uno nuevo
// y editar los propios. Cada ejercicio muestra su video de YouTube (RF-09).
// RF-10: búsqueda por texto y filtros por categoría, dificultad y zona del cuerpo.
// RF-15: términos antes del primer ejercicio, y el admin retira o restaura ejercicios.
// RF-16: el docente reporta ejercicios de otros y el admin revisa los reportes.
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import * as ejercicioService from '../services/ejercicioService'
import * as terminosService from '../services/terminosService'
import * as reporteService from '../services/reporteService'
import { aFilaReporte } from '../utils/reportes.js'
import { aFilaEjercicio, CATEGORIAS, DIFICULTADES, ZONAS_CUERPO, textoDe } from '../utils/ejercicio.js'
import { filtrosVacios, filtrarEjercicios, hayFiltros } from '../utils/biblioteca.js'
import { formatearSegundos } from '../utils/youtube.js'
import FiltrosEjercicios from '../components/FiltrosEjercicios.vue'
import FormularioReporte from '../components/FormularioReporte.vue'
import PanelReportes from '../components/PanelReportes.vue'
import TarjetaEjercicio from '../components/TarjetaEjercicio.vue'
import FormularioEjercicio from '../components/FormularioEjercicio.vue'
import ModalEjercicio from '../components/ModalEjercicio.vue'
import VideoEjercicio from '../components/VideoEjercicio.vue'

const authStore = useAuthStore()

const ejercicios = ref([])
const cargando = ref(true)
const error = ref('')
const filtros = ref(filtrosVacios())
const mensajeExito = ref('')

const formularioAbierto = ref(false)
const enEdicion = ref(null) // ejercicio que se está editando; null si es uno nuevo
const guardando = ref(false)
const errorGuardar = ref('')
const viendo = ref(null) // ejercicio abierto en el detalle

// RF-15
const terminosAceptados = ref(false)
const confirmandoRetiro = ref(false)
const cambiandoEstado = ref(false)
const errorModeracion = ref('')

// RF-16
const idsReportados = ref([]) // ejercicios que este usuario ya reportó
const reportando = ref(false)
const enviandoReporte = ref(false)
const errorReporte = ref('')

// RF-08: el docente siempre puede subir ejercicios; otros perfiles, solo con el permiso.
const puedeSubir = computed(() =>
  authStore.esDocente || authStore.esAdmin || authStore.puedeCrearContenido
)
const idUsuario = computed(() => authStore.usuario?.id)

function esPropio(ejercicio) {
  return ejercicio.id_usuario_creador === idUsuario.value
}

const visibles = computed(() =>
  filtrarEjercicios(ejercicios.value, filtros.value, idUsuario.value)
)

function plural(cantidad) {
  return cantidad === 1 ? 'ejercicio' : 'ejercicios'
}

const textoContador = computed(() => {
  const total = ejercicios.value.length
  if (!hayFiltros(filtros.value)) return `${total} ${plural(total)}`
  return `Mostrando ${visibles.value.length} de ${total} ${plural(total)}`
})

function limpiarFiltros() {
  filtros.value = filtrosVacios()
}

const pasos = computed(() =>
  (viendo.value?.instrucciones || '')
    .split('\n')
    .map(paso => paso.trim())
    .filter(Boolean)
)

function textoDuracion(segundos) {
  return segundos < 60 ? `${segundos} segundos` : `${formatearSegundos(segundos)} minutos`
}

async function cargar() {
  cargando.value = true
  error.value = ''

  try {
    ejercicios.value = await ejercicioService.listarEjercicios()
  } catch (err) {
    console.error(err)
    error.value = ejercicioService.mensajeDeError(err)
  } finally {
    cargando.value = false
  }
}

// RF-15: si el docente ya aceptó los términos, el formulario no se los vuelve a pedir.
async function revisarTerminos() {
  if (!puedeSubir.value || !idUsuario.value) return

  try {
    terminosAceptados.value = await terminosService.yaAceptoTerminos(idUsuario.value)
  } catch (err) {
    // Si no se pudo revisar, se piden de nuevo: aceptarlos dos veces no hace daño.
    console.error(err)
    terminosAceptados.value = false
  }
}

function reemplazarEnLista(actualizado) {
  ejercicios.value = ejercicios.value.map(ejercicio =>
    ejercicio.id_ejercicio === actualizado.id_ejercicio ? actualizado : ejercicio
  )
}

function verEjercicio(ejercicio) {
  viendo.value = ejercicio
  confirmandoRetiro.value = false
  errorModeracion.value = ''
  reportando.value = false
  errorReporte.value = ''
}

// Desde el panel de reportes el admin abre el ejercicio por su id.
function verPorId(idEjercicio) {
  const ejercicio = ejercicios.value.find(fila => fila.id_ejercicio === idEjercicio)
  if (ejercicio) verEjercicio(ejercicio)
}

// RF-16: se reportan ejercicios de otros. El admin no reporta: los retira directamente.
function puedeReportar(ejercicio) {
  return !esPropio(ejercicio) && !authStore.esAdmin
}

async function cargarMisReportes() {
  if (authStore.esAdmin || !idUsuario.value) return

  try {
    idsReportados.value = await reporteService.ejerciciosQueReporte(idUsuario.value)
  } catch (err) {
    console.error(err)
  }
}

async function enviarReporte(datos) {
  enviandoReporte.value = true
  errorReporte.value = ''

  try {
    await reporteService.crearReporte(
      aFilaReporte(datos, { idUsuario: idUsuario.value, idEjercicio: viendo.value.id_ejercicio })
    )
    idsReportados.value = [...idsReportados.value, viendo.value.id_ejercicio]
    reportando.value = false
    mensajeExito.value = 'Gracias. El administrador revisará tu reporte.'
  } catch (err) {
    console.error(err)
    errorReporte.value = reporteService.mensajeDeError(err)
  } finally {
    enviandoReporte.value = false
  }
}

// RF-15: el admin retira el ejercicio ('retirado') o lo devuelve a la biblioteca ('activo').
async function cambiarEstado(estado) {
  cambiandoEstado.value = true
  errorModeracion.value = ''

  try {
    const actualizado = await ejercicioService.cambiarEstadoEjercicio(viendo.value.id_ejercicio, estado)
    reemplazarEnLista(actualizado)
    viendo.value = actualizado
    confirmandoRetiro.value = false
    mensajeExito.value = estado === 'retirado'
      ? 'El ejercicio se retiró de la plataforma. El video sigue en YouTube.'
      : 'El ejercicio volvió a la biblioteca.'
  } catch (err) {
    console.error(err)
    errorModeracion.value = ejercicioService.mensajeDeError(err)
  } finally {
    cambiandoEstado.value = false
  }
}

function abrirNuevo() {
  enEdicion.value = null
  errorGuardar.value = ''
  formularioAbierto.value = true
}

function abrirEdicion(ejercicio) {
  viendo.value = null
  enEdicion.value = ejercicio
  errorGuardar.value = ''
  formularioAbierto.value = true
}

function cerrarFormulario() {
  formularioAbierto.value = false
  enEdicion.value = null
}

async function guardar(datos) {
  guardando.value = true
  errorGuardar.value = ''

  try {
    if (enEdicion.value) {
      const actualizado = await ejercicioService.actualizarEjercicio(
        enEdicion.value.id_ejercicio,
        aFilaEjercicio(datos)
      )
      reemplazarEnLista(actualizado)
      mensajeExito.value = 'Los cambios del ejercicio quedaron guardados.'
    } else {
      // RF-15: primero queda registrado que aceptó los términos.
      if (!terminosAceptados.value) {
        await terminosService.aceptarTerminos(idUsuario.value)
        terminosAceptados.value = true
      }
      const nuevo = await ejercicioService.crearEjercicio(
        aFilaEjercicio(datos, idUsuario.value)
      )
      ejercicios.value = [nuevo, ...ejercicios.value]
      mensajeExito.value = 'Tu ejercicio ya está en la biblioteca.'
    }
    cerrarFormulario()
  } catch (err) {
    console.error(err)
    errorGuardar.value = ejercicioService.mensajeDeError(err)
  } finally {
    guardando.value = false
  }
}

onMounted(() => {
  cargar()
  revisarTerminos()
  cargarMisReportes()
})
</script>

<template>
  <section class="ejercicios-page">

    <div v-if="mensajeExito" class="mensaje-exito" role="status">
      <span>✓ {{ mensajeExito }}</span>
      <button type="button" aria-label="Cerrar mensaje" @click="mensajeExito = ''">×</button>
    </div>

    <!-- Encabezado -->
    <div class="banner">
      <div>
        <span class="banner-etiqueta">BIBLIOTECA</span>
        <h1>Biblioteca de ejercicios</h1>
        <p>Pausas activas creadas por los docentes de la comunidad, listas para usar en clase.</p>
      </div>
      <button v-if="puedeSubir" type="button" class="boton-subir" @click="abrirNuevo">
        + Subir ejercicio
      </button>
    </div>

    <!-- Reportes pendientes, solo para el admin (RF-16) -->
    <PanelReportes
      v-if="authStore.esAdmin"
      @ver="verPorId"
      @ejercicio-actualizado="reemplazarEnLista"
    />

    <!-- Búsqueda y filtros (RF-10) -->
    <template v-if="!cargando && !error && ejercicios.length">
      <FiltrosEjercicios v-model="filtros" @limpiar="limpiarFiltros" />
      <p class="contador" aria-live="polite">{{ textoContador }}</p>
    </template>

    <!-- Cargando -->
    <div v-if="cargando" class="estado-pantalla">Cargando ejercicios…</div>

    <!-- Error -->
    <div v-else-if="error" class="estado-error" role="alert">
      <p>{{ error }}</p>
      <button type="button" @click="cargar">Reintentar</button>
    </div>

    <!-- Sin ejercicios -->
    <div v-else-if="!ejercicios.length" class="estado-pantalla">
      <h2>Aún no hay ejercicios en la biblioteca</h2>
      <p v-if="puedeSubir">Sube el primero: pega el enlace de YouTube y completa los datos.</p>
      <button v-if="puedeSubir" type="button" class="boton-subir oscuro" @click="abrirNuevo">
        Subir mi primer ejercicio
      </button>
    </div>

    <!-- Ningún ejercicio cumple los filtros -->
    <div v-else-if="!visibles.length" class="estado-pantalla">
      <h2>No hay ejercicios con estos filtros</h2>
      <p>Prueba con otras palabras o quita algún filtro.</p>
      <button type="button" class="boton-subir oscuro" @click="limpiarFiltros">
        Limpiar filtros
      </button>
    </div>

    <!-- Lista -->
    <div v-else class="grilla">
      <TarjetaEjercicio
        v-for="ejercicio in visibles"
        :key="ejercicio.id_ejercicio"
        :ejercicio="ejercicio"
        :es-propio="esPropio(ejercicio)"
        @ver="verEjercicio"
        @editar="abrirEdicion"
      />
    </div>

    <!-- Crear o editar -->
    <ModalEjercicio
      v-if="formularioAbierto"
      :titulo="enEdicion ? 'Editar ejercicio' : 'Nuevo ejercicio'"
      subtitulo="Los ejercicios publicados los pueden ver todos los docentes."
      :bloqueado="guardando"
      @cerrar="cerrarFormulario"
    >
      <FormularioEjercicio
        :ejercicio="enEdicion"
        :guardando="guardando"
        :error-servidor="errorGuardar"
        :mostrar-titulo="false"
        :pedir-terminos="!enEdicion && !terminosAceptados"
        @guardar="guardar"
        @cancelar="cerrarFormulario"
      />
    </ModalEjercicio>

    <!-- Detalle con el video -->
    <ModalEjercicio
      v-if="viendo"
      :titulo="viendo.nombre"
      :subtitulo="textoDuracion(viendo.duracion_segundos)"
      @cerrar="viendo = null"
    >
      <div class="detalle">
        <VideoEjercicio
          :enlace="viendo.url_video"
          :titulo="viendo.nombre"
          :inicio="viendo.segundo_inicio"
          :termino="viendo.segundo_termino"
        />

        <div class="etiquetas">
          <span v-if="textoDe(CATEGORIAS, viendo.categoria)" class="etiqueta destacada">{{ textoDe(CATEGORIAS, viendo.categoria) }}</span>
          <span v-if="textoDe(DIFICULTADES, viendo.dificultad)" class="etiqueta">Dificultad {{ textoDe(DIFICULTADES, viendo.dificultad).toLowerCase() }}</span>
          <span v-if="textoDe(ZONAS_CUERPO, viendo.zona_cuerpo)" class="etiqueta">{{ textoDe(ZONAS_CUERPO, viendo.zona_cuerpo) }}</span>
          <span v-if="viendo.estado === 'retirado'" class="etiqueta aviso">Retirado</span>
        </div>

        <p v-if="viendo.estado === 'retirado'" class="aviso-retirado">
          Este ejercicio está retirado de la plataforma: solo lo ven su autor y el administrador.
        </p>

        <p>{{ viendo.descripcion }}</p>

        <template v-if="viendo.objetivo">
          <h3>Objetivo</h3>
          <p>{{ viendo.objetivo }}</p>
        </template>

        <template v-if="pasos.length">
          <h3>Instrucciones</h3>
          <ol>
            <li v-for="(paso, indice) in pasos" :key="indice">{{ paso }}</li>
          </ol>
        </template>

        <div v-if="esPropio(viendo)" class="acciones-detalle">
          <button type="button" class="boton-editar" @click="abrirEdicion(viendo)">Editar ejercicio</button>
        </div>

        <!-- RF-16: reportar un ejercicio de otro docente -->
        <section v-if="puedeReportar(viendo)" class="reportar">
          <p v-if="idsReportados.includes(viendo.id_ejercicio)" class="reporte-enviado" role="status">
            Ya reportaste este ejercicio. El administrador lo revisará.
          </p>
          <FormularioReporte
            v-else-if="reportando"
            :enviando="enviandoReporte"
            :error-servidor="errorReporte"
            @enviar="enviarReporte"
            @cancelar="reportando = false"
          />
          <button v-else type="button" class="boton-reportar" @click="reportando = true">
            Reportar este ejercicio
          </button>
        </section>

        <!-- RF-15: moderación, solo para el administrador -->
        <section v-if="authStore.esAdmin" class="moderacion" aria-labelledby="titulo-moderacion">
          <h3 id="titulo-moderacion">Moderación</h3>

          <template v-if="viendo.estado === 'activo'">
            <div v-if="confirmandoRetiro" class="confirmar" role="alert">
              <p>¿Retirar «{{ viendo.nombre }}»? Dejará de verse en la biblioteca. El video no se borra de YouTube.</p>
              <div class="botones">
                <button type="button" class="boton-secundario" :disabled="cambiandoEstado" @click="confirmandoRetiro = false">
                  Cancelar
                </button>
                <button type="button" class="boton-peligro" :disabled="cambiandoEstado" @click="cambiarEstado('retirado')">
                  {{ cambiandoEstado ? 'Retirando…' : 'Sí, retirar' }}
                </button>
              </div>
            </div>
            <template v-else>
              <p>Si el ejercicio no cumple los términos, puedes retirarlo de la plataforma.</p>
              <div class="botones">
                <button type="button" class="boton-peligro" @click="confirmandoRetiro = true">
                  Retirar de la plataforma
                </button>
              </div>
            </template>
          </template>

          <template v-else>
            <p>Si se retiró por error, puedes devolverlo a la biblioteca.</p>
            <div class="botones">
              <button type="button" class="boton-editar" :disabled="cambiandoEstado" @click="cambiarEstado('activo')">
                {{ cambiandoEstado ? 'Restaurando…' : 'Restaurar ejercicio' }}
              </button>
            </div>
          </template>

          <p v-if="errorModeracion" class="error-moderacion" role="alert">{{ errorModeracion }}</p>
        </section>
      </div>
    </ModalEjercicio>

  </section>
</template>

<style scoped>
.ejercicios-page {
  color: #153e52;
}

.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  padding: 30px;
  border-radius: 15px;
  background: linear-gradient(120deg, #087f8c, #139da5);
  color: white;
}

.banner-etiqueta {
  font-size: 10px;
  letter-spacing: 2px;
  font-weight: 700;
  color: #bdeeea;
}

.banner h1 {
  margin: 12px 0;
  font-size: 29px;
}

.banner p {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: #d7f6f1;
}

.boton-subir {
  min-height: 44px;
  padding: 0 20px;
  border: 0;
  border-radius: 8px;
  background: white;
  color: #087f8c;
  font-weight: 700;
}

.boton-subir:hover {
  background: #e9fbf8;
}

.boton-subir.oscuro {
  margin-top: 8px;
  background: #087f8c;
  color: white;
}

.boton-subir.oscuro:hover {
  background: #066a75;
}

.boton-subir:focus-visible,
.boton-editar:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 2px;
}

.contador {
  margin: 0 0 12px;
  color: #5c7d8d;
  font-size: 13px;
}

.grilla {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 18px;
}

.estado-pantalla,
.estado-error {
  padding: 30px;
  border-radius: 12px;
  background: white;
  text-align: center;
}

.estado-pantalla h2 {
  font-size: 18px;
}

.estado-pantalla p {
  color: #718da0;
}

.estado-error {
  color: #b42318;
}

.estado-error button {
  padding: 10px 18px;
  border: none;
  border-radius: 6px;
  background: #087f8c;
  color: white;
}

.mensaje-exito {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  padding: 15px 20px;
  border: 1px solid #b9e5cd;
  border-radius: 9px;
  background: #e5f7ec;
  color: #18794e;
  font-size: 13px;
}

.mensaje-exito button {
  border: none;
  background: none;
  color: #18794e;
  font-size: 20px;
}

.detalle {
  display: grid;
  gap: 12px;
}

.detalle h3 {
  margin: 6px 0 0;
  font-size: 15px;
}

.detalle p {
  margin: 0;
  line-height: 1.6;
}

.detalle ol {
  margin: 0;
  padding-left: 22px;
  line-height: 1.7;
}

.etiquetas {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.etiqueta {
  padding: 3px 10px;
  border-radius: 6px;
  background: #f3f8fb;
  color: #4f6f80;
  font-size: 12px;
  font-weight: 600;
}

.etiqueta.destacada {
  background: #d7f6f1;
  color: #066a75;
}

.acciones-detalle {
  display: flex;
  justify-content: flex-end;
  padding-top: 6px;
}

.boton-editar {
  min-height: 42px;
  padding: 0 18px;
  border: 0;
  border-radius: 8px;
  background: #087f8c;
  color: white;
  font-weight: 700;
}

.boton-editar:hover:not(:disabled) {
  background: #066a75;
}

.etiqueta.aviso {
  background: #fff2ce;
  color: #7a5a14;
}

.aviso-retirado {
  padding: 10px 12px;
  border-radius: 8px;
  background: #fff8e6;
  color: #7a5a14;
  font-size: 14px;
}

.moderacion {
  display: grid;
  gap: 10px;
  margin-top: 6px;
  padding: 16px;
  border: 1px solid #d8e5ec;
  border-radius: 12px;
  background: #f3f8fb;
}

.moderacion h3 {
  margin: 0;
}

.moderacion p {
  font-size: 14px;
}

.confirmar {
  display: grid;
  gap: 10px;
}

.botones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.boton-peligro,
.boton-secundario {
  min-height: 42px;
  padding: 0 18px;
  border-radius: 8px;
  font-weight: 700;
}

.boton-peligro {
  border: 0;
  background: #b42318;
  color: white;
}

.boton-peligro:hover:not(:disabled) {
  background: #912018;
}

.boton-secundario {
  border: 1px solid #a9c1cd;
  background: white;
  color: #153e52;
}

.boton-peligro:disabled,
.boton-secundario:disabled,
.boton-editar:disabled {
  opacity: 0.6;
}

.boton-peligro:focus-visible,
.boton-secundario:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 2px;
}

.error-moderacion {
  color: #b42318;
}

.reportar {
  display: grid;
  gap: 10px;
  margin-top: 6px;
  padding-top: 14px;
  border-top: 1px solid #d8e5ec;
}

.boton-reportar {
  justify-self: start;
  min-height: 40px;
  padding: 0 14px;
  border: 1px solid #a9c1cd;
  border-radius: 8px;
  background: white;
  color: #b42318;
  font-weight: 700;
}

.boton-reportar:hover {
  border-color: #b42318;
}

.boton-reportar:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 2px;
}

.reporte-enviado {
  padding: 10px 12px;
  border-radius: 8px;
  background: #e5f7ec;
  color: #18794e;
  font-size: 14px;
}

@media (max-width: 600px) {
  .banner {
    padding: 22px;
  }

  .banner h1 {
    font-size: 24px;
  }
}
</style>
