<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { listarEjerciciosDePausa } from '../services/pausaActivaService'

const props = defineProps({
  pausa: {
    type: Object,
    required: true,
  },
})
const emit = defineEmits(['close'])

const playerPanel = ref(null)
const video = ref(null)
const ejercicios = ref([])
const indiceActual = ref(0)
const cargando = ref(true)
const finalizada = ref(false)
const error = ref('')
const ejercicioActual = computed(() => ejercicios.value[indiceActual.value] || null)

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

async function cargarEjercicios() {
  cargando.value = true
  error.value = ''

  try {
    const lista = await listarEjerciciosDePausa(props.pausa.id_rutina)
    if (!lista.length) {
      throw new Error('Esta pausa todavía no tiene ejercicios para reproducir.')
    }

    const noReproducible = lista.find(ejercicio => !urlVideoDirecto(ejercicio.url_video))
    if (noReproducible) {
      throw new Error(`El video de "${noReproducible.nombre}" no es un archivo MP4 o WebM reproducible.`)
    }

    ejercicios.value = lista
    await nextTick()
    playerPanel.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  } catch (err) {
    error.value = err.message || 'No se pudo preparar la reproducción de esta pausa.'
  } finally {
    cargando.value = false
  }
}

async function avanzarEjercicio() {
  error.value = ''

  if (indiceActual.value >= ejercicios.value.length - 1) {
    finalizada.value = true
    return
  }

  indiceActual.value += 1
  finalizada.value = false
  await nextTick()

  if (!video.value) return
  video.value.load()

  try {
    await video.value.play()
  } catch (err) {
    error.value = `El siguiente video está listo, pero no se pudo iniciar automáticamente: ${err.message || 'reproducción bloqueada'}. Pulsa reproducir para continuar.`
  }
}

function saltarAlSiguiente() {
  video.value?.pause()
  avanzarEjercicio()
}

async function reiniciar() {
  error.value = ''
  finalizada.value = false
  indiceActual.value = 0
  await nextTick()
  video.value?.load()
}

function cerrar() {
  video.value?.pause()
  emit('close')
}

function manejarErrorVideo() {
  if (ejercicioActual.value) {
    error.value = `No se pudo cargar el video de "${ejercicioActual.value.nombre}".`
  }
}

onMounted(cargarEjercicios)
onBeforeUnmount(() => video.value?.pause())
</script>

<template>
  <section ref="playerPanel" class="pause-player panel" aria-labelledby="player-title">
    <div class="player-heading">
      <div>
        <p class="eyebrow">REPRODUCCIÓN EN ORDEN</p>
        <h2 id="player-title">{{ pausa.nombre }}</h2>
      </div>
      <button class="close-player" type="button" aria-label="Cerrar reproductor" @click="cerrar">×</button>
    </div>

    <p v-if="cargando" class="empty-state" role="status">Cargando ejercicios de la pausa…</p>
    <p v-if="error" class="message error-message" role="alert">{{ error }}</p>

    <div v-if="ejercicios.length" class="player-layout">
      <div class="video-player">
        <div class="current-exercise">
          <span class="step-tag">Ejercicio {{ indiceActual + 1 }} de {{ ejercicios.length }}</span>
          <h3>{{ ejercicioActual?.nombre }}</h3>
          <p>{{ ejercicioActual?.descripcion || 'Sigue el video para completar este ejercicio.' }}</p>
        </div>
        <video
          ref="video"
          :src="urlVideoDirecto(ejercicioActual?.url_video)"
          controls
          playsinline
          preload="metadata"
          @ended="avanzarEjercicio"
          @error="manejarErrorVideo"
        />
        <p v-if="finalizada" class="success-message" role="status">Terminaste todos los ejercicios de esta pausa.</p>
        <div class="player-actions">
          <button
            v-if="indiceActual < ejercicios.length - 1"
            class="button secondary"
            type="button"
            @click="saltarAlSiguiente"
          >Siguiente video →</button>
          <button
            v-else-if="finalizada"
            class="button secondary"
            type="button"
            @click="reiniciar"
          >Reproducir de nuevo</button>
        </div>
      </div>

      <ol class="playlist" aria-label="Orden de los ejercicios">
        <li
          v-for="(ejercicio, indice) in ejercicios"
          :key="ejercicio.id_ejercicio"
          :class="{ 'playlist-item-active': indice === indiceActual }"
        >
          <span class="order-number">{{ indice + 1 }}</span>
          <span>{{ ejercicio.nombre }}</span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.panel { min-width: 0; border: 1px solid var(--color-border); border-radius: 14px; background: var(--color-white); }
.pause-player { margin-top: 18px; padding: 20px; color: #153e52; }
.eyebrow { margin: 0 0 8px; color: #397787; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; }
.player-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 16px; }
.player-heading h2 { margin: 0; font-size: 20px; }
.close-player { width: 32px; height: 32px; border: 0; border-radius: 8px; background: #f1f7f8; color: #456b7a; font-size: 22px; cursor: pointer; }
.player-layout { display: grid; grid-template-columns: minmax(0, 1fr) minmax(190px, .42fr); gap: 18px; }
.video-player { min-width: 0; }
.current-exercise { margin-bottom: 12px; }
.step-tag { color: #087f8c; font-size: 10px; font-weight: 700; }
.current-exercise h3 { margin: 6px 0; font-size: 17px; }
.current-exercise p { margin: 0; color: #627f8c; font-size: 12px; line-height: 1.5; }
.video-player video { display: block; width: 100%; max-height: 460px; border-radius: 10px; background: #153e52; }
.playlist { display: grid; align-content: start; gap: 8px; margin: 0; padding: 0; list-style: none; }
.playlist li { display: flex; align-items: center; gap: 9px; border: 1px solid #e2edf0; border-radius: 8px; padding: 9px; color: #516e7b; font-size: 11px; }
.playlist .playlist-item-active { border-color: #8bcacb; background: #eefafa; color: #087f8c; font-weight: 700; }
.player-actions { display: flex; justify-content: flex-end; margin-top: 12px; }
.button { display: inline-flex; min-height: 40px; align-items: center; justify-content: center; gap: 8px; border: 1px solid #b7d9de; border-radius: 8px; background: white; padding: 9px 13px; color: #087f8c; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.button:hover { background: #eaf8f8; }
.empty-state { margin: 0; border-radius: 9px; background: #f5fafb; padding: 18px; color: #68838e; font-size: 12px; line-height: 1.6; text-align: center; }
.message { margin: 0 0 14px; border: 1px solid #f0c7bf; border-radius: 9px; background: #fff3f0; padding: 12px 14px; color: #9c4236; font-size: 12px; line-height: 1.5; }
.success-message { margin: 12px 0 0; border: 1px solid #b8e4d4; border-radius: 9px; background: #eaf8f2; padding: 10px 12px; color: #246746; font-size: 11px; }
.order-number { display: grid; width: 23px; height: 23px; flex: 0 0 auto; place-items: center; border-radius: 7px; background: #e4f6f5; color: #087f8c; font-size: 10px; font-weight: 700; }

@media (max-width: 800px) {
  .player-layout { grid-template-columns: 1fr; }
}
</style>
