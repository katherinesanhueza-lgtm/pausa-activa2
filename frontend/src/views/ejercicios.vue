<script setup>
import { computed, onMounted, ref } from 'vue'
import { listarEjerciciosActivos } from '../services/pausaActivaService'

const ejercicios = ref([])
const busqueda = ref('')
const categoria = ref('')
const cargando = ref(true)
const error = ref('')

const categorias = computed(() => [
  ...new Set(ejercicios.value.map(ejercicio => ejercicio.categoria).filter(Boolean)),
])

const ejerciciosFiltrados = computed(() => {
  const termino = busqueda.value.trim().toLocaleLowerCase()

  return ejercicios.value.filter(ejercicio => {
    const coincideCategoria = !categoria.value || ejercicio.categoria === categoria.value
    const texto = `${ejercicio.nombre} ${ejercicio.descripcion || ''}`.toLocaleLowerCase()
    return coincideCategoria && (!termino || texto.includes(termino))
  })
})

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

function enlaceSeguro(url) {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' ? parsed.href : ''
  } catch {
    return ''
  }
}

async function cargarEjercicios() {
  cargando.value = true
  error.value = ''

  try {
    ejercicios.value = await listarEjerciciosActivos()
  } catch (err) {
    error.value = err.message || 'No se pudo cargar la biblioteca de ejercicios.'
  } finally {
    cargando.value = false
  }
}

onMounted(cargarEjercicios)
</script>

<template>
  <section class="exercise-library">
    <header class="page-heading">
      <p class="eyebrow">BIENESTAR EN MOVIMIENTO</p>
      <h1>Biblioteca de ejercicios</h1>
      <p class="intro">Explora los ejercicios disponibles, revisa su video y conoce su intensidad.</p>
    </header>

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
        <input
          id="exercise-search"
          v-model="busqueda"
          type="search"
          placeholder="Buscar por nombre o descripción"
        />
        <label class="sr-only" for="exercise-category">Filtrar por categoría</label>
        <select id="exercise-category" v-model="categoria">
          <option value="">Todas las categorías</option>
          <option v-for="item in categorias" :key="item" :value="item">{{ item }}</option>
        </select>
      </div>

      <div v-if="cargando" class="empty-state" role="status">Cargando ejercicios…</div>

      <div v-else-if="error" class="message error-message" role="alert">
        <span>{{ error }}</span>
        <button class="retry-button" type="button" @click="cargarEjercicios">Reintentar</button>
      </div>

      <p v-else-if="!ejerciciosFiltrados.length" class="empty-state">
        {{ ejercicios.length ? 'No hay ejercicios que coincidan con la búsqueda.' : 'Todavía no hay ejercicios activos en la biblioteca.' }}
      </p>

      <div v-else class="exercise-grid">
        <article
          v-for="ejercicio in ejerciciosFiltrados"
          :key="ejercicio.id_ejercicio"
          class="exercise-card"
        >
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
          <span v-else class="video-link unavailable">Video no disponible</span>

          <div class="exercise-content">
            <span v-if="ejercicio.categoria" class="category-tag">{{ ejercicio.categoria }}</span>
            <h3>{{ ejercicio.nombre }}</h3>
            <p class="exercise-description">
              {{ ejercicio.descripcion || 'Descripción no disponible.' }}
            </p>
            <div class="exercise-meta">
              <span>{{ ejercicio.duracion_segundos }} segundos</span>
              <span>Intensidad: {{ ejercicio.dificultad || 'No especificada' }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<style scoped>
.exercise-library { max-width: 1440px; margin: 0 auto; color: #153e52; }
.page-heading { margin-bottom: 28px; }
.eyebrow { margin: 0 0 8px; color: #397787; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; }
.page-heading h1 { margin: 0 0 8px; font-size: clamp(26px, 3vw, 36px); letter-spacing: -1px; }
.intro { margin: 0; color: #627f8c; font-size: 13px; }
.panel { min-width: 0; border: 1px solid var(--color-border); border-radius: 14px; background: var(--color-white); }
.catalog { padding: 22px; }
.section-title { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 18px; }
.section-title h2 { margin: 0; font-size: 20px; }
.section-title .eyebrow { margin-bottom: 5px; }
.item-count { display: grid; min-width: 30px; height: 30px; place-items: center; border-radius: 9px; background: #e4f6f5; color: #087f8c; font-size: 12px; font-weight: 700; }
.catalog-filters { display: grid; grid-template-columns: minmax(0, 1fr) 190px; gap: 10px; margin-bottom: 18px; }
.catalog-filters input, .catalog-filters select { width: 100%; min-width: 0; border: 1px solid #d8e5ec; border-radius: 8px; background: #fbfdff; padding: 11px 12px; color: #244d62; font: inherit; font-size: 12px; }
.catalog-filters input:focus, .catalog-filters select:focus { outline: 3px solid #b6e4e3; border-color: #087f8c; }
.exercise-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.exercise-card { overflow: hidden; min-width: 0; border: 1px solid #e0eaf0; border-radius: 11px; background: white; }
.exercise-card video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #153e52; object-fit: cover; }
.video-link { display: grid; min-height: 100px; place-items: center; background: #e4f6f5; color: #087f8c; font-size: 12px; font-weight: 700; }
.video-link:hover { background: #d3f0ef; }
.video-link.unavailable { color: #68838e; font-weight: 400; }
.exercise-content { display: flex; min-height: 210px; flex-direction: column; padding: 14px; }
.category-tag { display: inline-flex; align-self: flex-start; border-radius: 99px; background: #e4f6f5; padding: 5px 9px; color: #087f8c; font-size: 10px; font-weight: 700; }
.exercise-content h3 { margin: 10px 0 6px; font-size: 15px; }
.exercise-description { flex: 1; margin: 0 0 12px; color: #627f8c; font-size: 11px; line-height: 1.6; }
.exercise-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; border-top: 1px solid #e5eef2; padding-top: 12px; color: #617c89; font-size: 10px; }
.empty-state { margin: 0; border-radius: 9px; background: #f5fafb; padding: 18px; color: #68838e; font-size: 12px; line-height: 1.6; text-align: center; }
.message { margin: 0; border: 1px solid transparent; border-radius: 9px; padding: 12px 14px; font-size: 12px; line-height: 1.5; }
.error-message { border-color: #f0c7bf; background: #fff3f0; color: #9c4236; }
.retry-button { margin-left: 8px; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }

@media (max-width: 800px) {
  .catalog { padding: 17px; }
  .catalog-filters { grid-template-columns: 1fr; }
}
</style>
