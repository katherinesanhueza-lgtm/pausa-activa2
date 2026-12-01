<script setup>
// RF-09: muestra el video de un ejercicio, sea un enlace de YouTube o un archivo
// .mp4/.webm (por ejemplo, de Supabase Storage). Primero se ve una portada y el
// video se carga al hacer clic (RNF-04: las listas no cargan videos).
// Si viene un tramo, reproduce solo desde "inicio" hasta "termino".
import { computed, ref, watch } from 'vue'
import { obtenerIdYoutube, urlMiniatura, urlIncrustada, formatearSegundos } from '../utils/youtube.js'
import { tipoDeVideo, urlArchivoConTramo } from '../utils/video.js'

const props = defineProps({
  enlace: { type: String, required: true },
  titulo: { type: String, default: 'Video del ejercicio' },
  inicio: { type: [Number, String], default: 0 },
  termino: { type: [Number, String], default: null },
  // En el modo clase el video puede empezar sin mostrar antes la portada.
  reproducirAlCargar: { type: Boolean, default: false },
})
const emit = defineEmits(['reproducir'])

const tipo = computed(() => tipoDeVideo(props.enlace)) // 'youtube', 'archivo' o ''
const id = computed(() => (tipo.value === 'youtube' ? obtenerIdYoutube(props.enlace) : null))
const reproduciendo = ref(props.reproducirAlCargar)
const tieneTramo = computed(() => props.termino !== null && props.termino !== '')
const textoTramo = computed(() => `${formatearSegundos(props.inicio)} – ${formatearSegundos(props.termino)}`)
const direccionYoutube = computed(() =>
  urlIncrustada(id.value, { inicio: props.inicio, termino: props.termino, autoplay: true })
)
const direccionArchivo = computed(() =>
  urlArchivoConTramo(props.enlace, { inicio: props.inicio, termino: props.termino })
)

// Si cambia el video (por ejemplo, el siguiente ejercicio), se vuelve a la portada.
watch(() => props.enlace, () => { reproduciendo.value = props.reproducirAlCargar })

function reproducir() {
  reproduciendo.value = true
  emit('reproducir')
}

// Respaldo por si el navegador no se detiene solo al final del tramo (#t=inicio,termino).
function alAvanzar(evento) {
  if (tieneTramo.value && evento.target.currentTime >= Number(props.termino)) {
    evento.target.pause()
  }
}
</script>

<template>
  <div class="video-ejercicio">
    <p v-if="!tipo" class="video-error" role="alert">
      El enlace no es un video válido. Usa un enlace de YouTube o un archivo .mp4.
    </p>

    <template v-else-if="reproduciendo">
      <iframe
        v-if="tipo === 'youtube'"
        :src="direccionYoutube"
        :title="titulo"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen
      />
      <video
        v-else
        :src="direccionArchivo"
        :aria-label="titulo"
        controls
        autoplay
        playsinline
        preload="metadata"
        @timeupdate="alAvanzar"
      />
    </template>

    <button v-else type="button" class="video-portada" :aria-label="`Reproducir: ${titulo}`" @click="reproducir">
      <img v-if="tipo === 'youtube'" :src="urlMiniatura(id)" alt="" loading="lazy">
      <span v-else class="video-archivo" aria-hidden="true">Video del ejercicio</span>
      <span class="video-play" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
      </span>
      <span v-if="tieneTramo" class="video-tramo">{{ textoTramo }}</span>
    </button>
  </div>
</template>

<style scoped>
.video-ejercicio {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  overflow: hidden;
  background: #111;
}
.video-ejercicio iframe,
.video-ejercicio video,
.video-portada {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}
.video-ejercicio video {
  object-fit: contain;
  background: #111;
}
.video-portada {
  padding: 0;
  cursor: pointer;
  background: #111;
}
.video-portada img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.video-archivo {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  padding: 12px 14px;
  background: linear-gradient(135deg, #153e52, #087f8c);
  color: #d7f6f1;
  font-size: 0.85rem;
  font-weight: 600;
}
.video-play {
  position: absolute;
  top: 50%;
  left: 50%;
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  color: #fff;
  background: rgba(0, 0, 0, 0.7);
  transform: translate(-50%, -50%);
  transition: background 0.15s;
}
.video-portada:hover .video-play {
  background: var(--color-primary, #087f8c);
}
.video-portada:focus-visible {
  outline: 3px solid var(--color-foco, #ffbf47);
  outline-offset: -3px;
}
.video-tramo {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 0.85rem;
  color: #fff;
  background: rgba(0, 0, 0, 0.75);
}
.video-error {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  padding: 16px;
  text-align: center;
  color: #fff;
}
</style>
