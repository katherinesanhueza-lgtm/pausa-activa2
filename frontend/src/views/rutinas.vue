
<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import PausaPlayer from '../components/PausaPlayer.vue'
import { useAuthStore } from '../stores/authStore'
import {
  crearPausaComoRutina,
  listarEjerciciosActivos,
  listarMisPausas,
} from '../services/pausaActivaService'

const authStore = useAuthStore()
const ejercicios = ref([])
const pausas = ref([])
const seleccionados = ref([])
const busqueda = ref('')
const categoria = ref('')
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const pausaEnReproduccion = ref(null)
const form = reactive({
  nombre: '',
  descripcion: '',
  intensidad: 'Media',
  visibilidad: 'publica',
})

// La política de Supabase permite crear contenido al administrador y a docentes autorizados.
const puedeCrear = computed(() => authStore.esAdmin || authStore.puedeCrearContenido)
const categorias = computed(() => [...new Set(ejercicios.value.map(item => item.categoria).filter(Boolean))])
const ejerciciosFiltrados = computed(() => {
  const termino = busqueda.value.trim().toLocaleLowerCase()

  return ejercicios.value.filter(item => {
    const coincideCategoria = !categoria.value || item.categoria === categoria.value
    const coincideBusqueda = !termino || `${item.nombre} ${item.descripcion || ''}`.toLocaleLowerCase().includes(termino)
    return coincideCategoria && coincideBusqueda
  })
})
// La duración se calcula con el catálogo y el orden de selección se conserva al guardar.
const duracionTotal = computed(() => seleccionados.value.reduce(
  (total, ejercicio) => total + Number(ejercicio.duracion_segundos || 0),
  0,
))

async function cargarDatos() {
  loading.value = true
  error.value = ''

  try {
    const [catalogo, propias] = await Promise.all([
      listarEjerciciosActivos(),
      listarMisPausas(),
    ])
    ejercicios.value = catalogo
    pausas.value = propias
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function agregarEjercicio(ejercicio) {
  seleccionados.value.push(ejercicio)
  notice.value = ''
}

function quitarEjercicio(indice) {
  seleccionados.value.splice(indice, 1)
}

function moverEjercicio(indice, desplazamiento) {
  const destino = indice + desplazamiento
  if (destino < 0 || destino >= seleccionados.value.length) return

  const actual = seleccionados.value[indice]
  seleccionados.value[indice] = seleccionados.value[destino]
  seleccionados.value[destino] = actual
}

// Solo se incrustan como video archivos HTTPS con extensión multimedia conocida.
function urlVideoDirecto(url) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && /\.(mp4|webm)$/i.test(parsed.pathname)
      ? parsed.href
      : ''
  } catch {
    return ''
  }
}

// Los enlaces externos también se limitan a HTTPS para no abrir protocolos ejecutables.
function enlaceSeguro(url) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' ? parsed.href : ''
  } catch {
    return ''
  }
}

function reproducirPausa(pausa) {
  pausaEnReproduccion.value = pausa
}

function cerrarReproductor() {
  pausaEnReproduccion.value = null
}

async function guardarPausa() {
  if (!puedeCrear.value || saving.value) return

  saving.value = true
  error.value = ''
  notice.value = ''

  try {
    await crearPausaComoRutina({
      ...form,
      nombre: form.nombre.trim(),
      ejercicios: seleccionados.value,
    })

    form.nombre = ''
    form.descripcion = ''
    form.intensidad = 'Media'
    form.visibilidad = 'publica'
    seleccionados.value = []
    notice.value = 'Pausa activa guardada.'

    try {
      pausas.value = await listarMisPausas()
    } catch (err) {
      error.value = `La pausa se guardó, pero no se pudo actualizar la lista: ${err.message}`
    }
  } catch (err) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

onMounted(cargarDatos)
</script>

<template>
  <section class="pausas-page">
    <header class="page-heading">
      <p class="eyebrow">BIENESTAR EN MOVIMIENTO</p>
      <h1>Arma una pausa activa</h1>
      <p class="intro">Elige ejercicios, ordénalos y guarda una secuencia para tu comunidad.</p>
    </header>

    <div v-if="error" class="message error-message" role="alert">
      <span>{{ error }}</span>
      <button class="retry-button" type="button" @click="cargarDatos">Reintentar</button>
    </div>
    <p v-if="notice" class="message success-message" role="status">{{ notice }}</p>
    <p v-if="!puedeCrear" class="message permission-message" role="status">
      Puedes explorar el catálogo, pero tu cuenta no tiene permiso para crear contenido.
    </p>

    <div class="creator-layout">
      <section class="catalog panel" aria-labelledby="catalog-title">
        <div class="section-title">
          <div>
            <p class="eyebrow">CATÁLOGO</p>
            <h2 id="catalog-title">Ejercicios disponibles</h2>
          </div>
          <span class="item-count">{{ ejerciciosFiltrados.length }}</span>
        </div>

        <div class="catalog-filters">
          <label class="sr-only" for="exercise-search">Buscar ejercicios</label>
          <input id="exercise-search" v-model="busqueda" type="search" placeholder="Buscar por nombre o descripción">
          <label class="sr-only" for="exercise-category">Filtrar por categoría</label>
          <select id="exercise-category" v-model="categoria">
            <option value="">Todas las categorías</option>
            <option v-for="item in categorias" :key="item" :value="item">{{ item }}</option>
          </select>
        </div>

        <p v-if="loading" class="empty-state" role="status">Cargando ejercicios…</p>
        <p v-else-if="!ejerciciosFiltrados.length" class="empty-state">
          {{ ejercicios.length ? 'No hay ejercicios que coincidan con la búsqueda.' : 'Todavía no hay ejercicios activos en el catálogo.' }}
        </p>

        <div v-else class="exercise-grid">
          <article v-for="ejercicio in ejerciciosFiltrados" :key="ejercicio.id_ejercicio" class="exercise-card">
            <video
              v-if="urlVideoDirecto(ejercicio.url_video)"
              :src="urlVideoDirecto(ejercicio.url_video)"
              controls
              playsinline
              preload="metadata"
              :aria-label="`Video de ${ejercicio.nombre}`"
            />
            <a
              v-else-if="enlaceSeguro(ejercicio.url_video)"
              class="video-link"
              :href="enlaceSeguro(ejercicio.url_video)"
              target="_blank"
              rel="noopener noreferrer"
            >Ver ejercicio ↗</a>
            <span v-else class="video-link unavailable">Vista previa no disponible</span>
            <div class="exercise-content">
              <span v-if="ejercicio.categoria" class="category-tag">{{ ejercicio.categoria }}</span>
              <h3>{{ ejercicio.nombre }}</h3>
              <p class="exercise-description">{{ ejercicio.descripcion || 'Ejercicio para incorporar a una pausa activa.' }}</p>
              <div class="exercise-meta">
                <span>{{ ejercicio.duracion_segundos }} segundos</span>
                <span v-if="ejercicio.dificultad">{{ ejercicio.dificultad }}</span>
              </div>
              <button
                class="button secondary add-button"
                type="button"
                :disabled="!puedeCrear"
                @click="agregarEjercicio(ejercicio)"
              >Añadir a la pausa <span aria-hidden="true">＋</span></button>
            </div>
          </article>
        </div>
      </section>

      <aside class="builder panel" aria-labelledby="builder-title">
        <p class="eyebrow">TU SELECCIÓN</p>
        <h2 id="builder-title">Nueva pausa</h2>
        <form @submit.prevent="guardarPausa">
          <label>
            Nombre
            <input v-model="form.nombre" type="text" maxlength="150" required placeholder="Ej. Activación de la mañana">
          </label>
          <label>
            Descripción <span class="optional">(opcional)</span>
            <textarea v-model="form.descripcion" rows="3" maxlength="2000" placeholder="¿Qué objetivo tiene esta pausa?"></textarea>
          </label>
          <label>
            Intensidad
            <select v-model="form.intensidad">
              <option>Baja</option>
              <option>Media</option>
              <option>Alta</option>
            </select>
          </label>
          <label>
            Visibilidad
            <select v-model="form.visibilidad">
              <option value="publica">Compartir con la comunidad</option>
              <option value="privada">Guardar como privada</option>
            </select>
          </label>

          <div class="selection-heading">
            <h3>Ejercicios en orden</h3>
            <span>{{ seleccionados.length }}</span>
          </div>
          <ol v-if="seleccionados.length" class="selected-list">
            <li v-for="(ejercicio, indice) in seleccionados" :key="`${ejercicio.id_ejercicio}-${indice}`">
              <span class="order-number">{{ indice + 1 }}</span>
              <span class="selected-name">{{ ejercicio.nombre }}</span>
              <div class="selected-actions">
                <button type="button" class="icon-action" :disabled="indice === 0" :aria-label="`Mover ${ejercicio.nombre} arriba`" @click="moverEjercicio(indice, -1)">↑</button>
                <button type="button" class="icon-action" :disabled="indice === seleccionados.length - 1" :aria-label="`Mover ${ejercicio.nombre} abajo`" @click="moverEjercicio(indice, 1)">↓</button>
                <button type="button" class="remove-action" :aria-label="`Quitar ${ejercicio.nombre}`" @click="quitarEjercicio(indice)">×</button>
              </div>
            </li>
          </ol>
          <p v-else class="selection-empty">Agrega ejercicios desde el catálogo para construir la secuencia.</p>

          <div class="duration-total">
            <span>Duración total estimada</span>
            <strong>{{ duracionTotal }} s</strong>
          </div>
          <button
            class="button primary save-button"
            type="submit"
            :disabled="saving || !puedeCrear || !form.nombre.trim() || !seleccionados.length"
          >{{ saving ? 'Guardando…' : 'Guardar pausa activa' }}</button>
        </form>
      </aside>
    </div>

    <section class="saved-pauses" aria-labelledby="saved-title">
      <div class="section-title">
        <div>
          <p class="eyebrow">TU BIBLIOTECA</p>
          <h2 id="saved-title">Pausas creadas</h2>
        </div>
      </div>
      <p v-if="!loading && !pausas.length" class="empty-state">Las pausas que guardes aparecerán aquí.</p>
      <div v-else class="saved-grid">
        <article v-for="pausa in pausas" :key="pausa.id_rutina" class="saved-card panel">
          <div class="saved-card-heading">
            <h3>{{ pausa.nombre }}</h3>
            <span class="visibility-tag">{{ pausa.visibilidad === 'publica' ? 'Comunidad' : 'Privada' }}</span>
          </div>
          <p>{{ pausa.descripcion || 'Pausa activa creada por ti.' }}</p>
          <span class="saved-meta">Intensidad {{ pausa.intensidad || 'Media' }}</span>
          <button
            class="button secondary play-pause-button"
            type="button"
            @click="reproducirPausa(pausa)"
          >Reproducir pausa</button>
        </article>
      </div>
      <PausaPlayer
        v-if="pausaEnReproduccion"
        :key="pausaEnReproduccion.id_rutina"
        :pausa="pausaEnReproduccion"
        @close="cerrarReproductor"
      />
    </section>
  </section>
</template>

<style scoped>
.pausas-page { max-width: 1440px; margin: 0 auto; color: #153e52; }
.page-heading { margin-bottom: 28px; }
.eyebrow { margin: 0 0 8px; color: #397787; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; }
.page-heading h1 { margin: 0 0 8px; font-size: clamp(26px, 3vw, 36px); letter-spacing: -1px; }
.intro { margin: 0; color: #627f8c; font-size: 13px; }
.creator-layout { display: grid; grid-template-columns: minmax(0, 1.7fr) minmax(300px, .8fr); gap: 22px; align-items: start; }
.panel { min-width: 0; border: 1px solid var(--color-border); border-radius: 14px; background: var(--color-white); }
.catalog { padding: 22px; }
.section-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.section-title h2, .builder h2 { margin: 0; font-size: 20px; }
.section-title .eyebrow { margin-bottom: 5px; }
.item-count, .selection-heading > span { display: grid; min-width: 30px; height: 30px; place-items: center; border-radius: 9px; background: #e4f6f5; color: #087f8c; font-size: 12px; font-weight: 700; }
.catalog-filters { display: grid; grid-template-columns: minmax(0, 1fr) 190px; gap: 10px; margin-bottom: 18px; }
.catalog-filters input, .catalog-filters select, .builder input, .builder select, .builder textarea { width: 100%; min-width: 0; border: 1px solid #d8e5ec; border-radius: 8px; background: #fbfdff; padding: 11px 12px; color: #244d62; font: inherit; font-size: 12px; }
.catalog-filters input:focus, .catalog-filters select:focus, .builder input:focus, .builder select:focus, .builder textarea:focus { outline: 3px solid #b6e4e3; border-color: #087f8c; }
.exercise-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.exercise-card { overflow: hidden; min-width: 0; border: 1px solid #e0eaf0; border-radius: 11px; background: white; }
.exercise-card video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #153e52; object-fit: cover; }
.video-link { display: grid; min-height: 100px; place-items: center; background: #e4f6f5; color: #087f8c; font-size: 12px; font-weight: 700; }
.video-link:hover { background: #d3f0ef; }
.video-link.unavailable { color: #68838e; font-weight: 400; }
.exercise-content { display: flex; min-height: 220px; flex-direction: column; padding: 14px; }
.category-tag, .visibility-tag { display: inline-flex; align-self: flex-start; border-radius: 99px; background: #e4f6f5; padding: 5px 9px; color: #087f8c; font-size: 10px; font-weight: 700; }
.exercise-content h3 { margin: 10px 0 6px; font-size: 15px; }
.exercise-description { flex: 1; margin: 0 0 12px; color: #627f8c; font-size: 11px; line-height: 1.6; }
.exercise-meta { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 12px; color: #617c89; font-size: 10px; }
.button { display: inline-flex; min-height: 40px; align-items: center; justify-content: center; gap: 8px; border: 1px solid transparent; border-radius: 8px; padding: 9px 13px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.button:disabled { cursor: not-allowed; opacity: .55; }
.secondary { border-color: #b7d9de; background: white; color: #087f8c; }
.secondary:hover:not(:disabled) { background: #eaf8f8; }
.primary { background: #087f8c; color: white; }
.primary:hover:not(:disabled) { background: #066d78; }
.add-button { width: 100%; }
.builder { position: sticky; top: 20px; padding: 22px; }
.builder > .eyebrow { margin-bottom: 6px; }
.builder form { display: grid; gap: 14px; margin-top: 20px; }
.builder form > label { display: grid; gap: 7px; color: #375d70; font-size: 11px; font-weight: 600; }
.builder textarea { resize: vertical; }
.optional { color: #7b929c; font-weight: 400; }
.selection-heading { display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #e5eef2; padding-top: 14px; }
.selection-heading h3 { margin: 0; font-size: 13px; }
.selection-heading > span { min-width: 25px; height: 25px; }
.selected-list { display: grid; max-height: 270px; gap: 8px; overflow: auto; margin: 0; padding: 0; list-style: none; }
.selected-list li { display: flex; min-width: 0; align-items: center; gap: 8px; border: 1px solid #e2edf0; border-radius: 8px; padding: 8px; }
.order-number { display: grid; width: 23px; height: 23px; flex: 0 0 auto; place-items: center; border-radius: 7px; background: #e4f6f5; color: #087f8c; font-size: 10px; font-weight: 700; }
.selected-name { flex: 1; overflow: hidden; color: #244d62; font-size: 11px; text-overflow: ellipsis; white-space: nowrap; }
.selected-actions { display: flex; flex: 0 0 auto; gap: 2px; }
.icon-action, .remove-action { width: 25px; height: 25px; border: 0; border-radius: 6px; background: transparent; color: #456b7a; cursor: pointer; }
.icon-action:hover:not(:disabled), .remove-action:hover { background: #eaf6f6; color: #087f8c; }
.icon-action:disabled { cursor: default; opacity: .35; }
.remove-action { color: #b34d4d; font-size: 18px; }
.selection-empty, .empty-state { margin: 0; border-radius: 9px; background: #f5fafb; padding: 18px; color: #68838e; font-size: 12px; line-height: 1.6; text-align: center; }
.duration-total { display: flex; justify-content: space-between; gap: 10px; border-top: 1px solid #e5eef2; padding-top: 13px; color: #516e7b; font-size: 11px; }
.duration-total strong { color: #153e52; font-size: 14px; }
.save-button { width: 100%; }
.message { margin: 0 0 14px; border: 1px solid transparent; border-radius: 9px; padding: 12px 14px; font-size: 12px; line-height: 1.5; }
.error-message { border-color: #f0c7bf; background: #fff3f0; color: #9c4236; }
.retry-button { margin-left: 8px; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
.success-message { border-color: #b8e4d4; background: #eaf8f2; color: #246746; }
.permission-message { border-color: #f4dea0; background: #fff8df; color: #765d1c; }
.saved-pauses { margin-top: 32px; }
.saved-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
.saved-card { padding: 16px; }
.saved-card-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.saved-card h3 { margin: 0; font-size: 15px; }
.visibility-tag { flex: 0 0 auto; font-size: 9px; }
.saved-card p { margin: 12px 0; color: #627f8c; font-size: 11px; line-height: 1.6; }
.saved-meta { color: #758b95; font-size: 10px; }
.play-pause-button { width: 100%; margin-top: 14px; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }

@media (max-width: 1050px) {
  .creator-layout { grid-template-columns: minmax(0, 1.3fr) minmax(280px, .8fr); gap: 14px; }
  .catalog, .builder { padding: 17px; }
}

@media (max-width: 800px) {
  .creator-layout { grid-template-columns: 1fr; }
  .builder { position: static; grid-row: 1; }
  .catalog-filters { grid-template-columns: 1fr; }
}
</style>
