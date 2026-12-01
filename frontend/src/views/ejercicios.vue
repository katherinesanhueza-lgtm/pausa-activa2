<script setup>
// RF-08: biblioteca de ejercicios. Lista los ejercicios, permite subir uno nuevo
// y editar los propios. Cada ejercicio muestra su video de YouTube (RF-09).
// RF-10: búsqueda por texto y filtros por categoría, dificultad y zona del cuerpo.
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/authStore'
import * as ejercicioService from '../services/ejercicioService'
import { aFilaEjercicio, CATEGORIAS, DIFICULTADES, ZONAS_CUERPO, textoDe } from '../utils/ejercicio.js'
import { filtrosVacios, filtrarEjercicios, hayFiltros } from '../utils/biblioteca.js'
import { formatearSegundos } from '../utils/youtube.js'
import FiltrosEjercicios from '../components/FiltrosEjercicios.vue'
import TarjetaEjercicio from '../components/TarjetaEjercicio.vue'
import FormularioEjercicio from '../components/FormularioEjercicio.vue'
import ModalEjercicio from '../components/ModalEjercicio.vue'
import VideoYoutube from '../components/VideoYoutube.vue'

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
      ejercicios.value = ejercicios.value.map(ejercicio =>
        ejercicio.id_ejercicio === actualizado.id_ejercicio ? actualizado : ejercicio
      )
      mensajeExito.value = 'Los cambios del ejercicio quedaron guardados.'
    } else {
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

onMounted(cargar)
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
        @ver="viendo = $event"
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
        <VideoYoutube
          :enlace="viendo.url_video"
          :titulo="viendo.nombre"
          :inicio="viendo.segundo_inicio"
          :termino="viendo.segundo_termino"
        />

        <div class="etiquetas">
          <span class="etiqueta destacada">{{ textoDe(CATEGORIAS, viendo.categoria) }}</span>
          <span class="etiqueta">Dificultad {{ textoDe(DIFICULTADES, viendo.dificultad).toLowerCase() }}</span>
          <span class="etiqueta">{{ textoDe(ZONAS_CUERPO, viendo.zona_cuerpo) }}</span>
        </div>

        <p>{{ viendo.descripcion }}</p>

        <h3>Objetivo</h3>
        <p>{{ viendo.objetivo }}</p>

        <template v-if="pasos.length">
          <h3>Instrucciones</h3>
          <ol>
            <li v-for="(paso, indice) in pasos" :key="indice">{{ paso }}</li>
          </ol>
        </template>

        <div v-if="esPropio(viendo)" class="acciones-detalle">
          <button type="button" class="boton-editar" @click="abrirEdicion(viendo)">Editar ejercicio</button>
        </div>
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

.boton-editar:hover {
  background: #066a75;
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
