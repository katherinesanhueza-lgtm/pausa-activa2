<script setup>
// RF-08 y RF-09: tarjeta de un ejercicio en la biblioteca.
// Solo carga la miniatura del video; el video se abre en el detalle (RNF-04).
import { computed } from 'vue'
import { obtenerIdYoutube, urlMiniatura, formatearSegundos } from '../utils/youtube.js'
import { CATEGORIAS, DIFICULTADES, ZONAS_CUERPO, textoDe } from '../utils/ejercicio.js'

const props = defineProps({
  ejercicio: { type: Object, required: true },
  esPropio: { type: Boolean, default: false },
})
const emit = defineEmits(['ver', 'editar'])

const miniatura = computed(() => urlMiniatura(obtenerIdYoutube(props.ejercicio.url_video), 'mqdefault'))
const duracion = computed(() => {
  const segundos = props.ejercicio.duracion_segundos
  return segundos < 60 ? `${segundos} s` : formatearSegundos(segundos)
})
const autor = computed(() => {
  if (props.esPropio) return 'Tú'
  const creador = props.ejercicio.creador
  return creador ? `${creador.nombre} ${creador.apellido}` : ''
})
</script>

<template>
  <article class="tarjeta" :class="{ retirado: ejercicio.estado === 'retirado' }">
    <button type="button" class="portada" :aria-label="`Ver ${ejercicio.nombre}`" @click="emit('ver', ejercicio)">
      <img v-if="miniatura" :src="miniatura" alt="" loading="lazy">
      <!-- Los archivos .mp4 no tienen miniatura: se muestra una portada simple. -->
      <span v-else class="sin-miniatura" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
      </span>
      <span class="duracion">{{ duracion }}</span>
    </button>

    <div class="cuerpo">
      <div class="etiquetas">
        <span v-if="textoDe(CATEGORIAS, ejercicio.categoria)" class="etiqueta categoria">{{ textoDe(CATEGORIAS, ejercicio.categoria) }}</span>
        <span v-if="textoDe(DIFICULTADES, ejercicio.dificultad)" class="etiqueta">{{ textoDe(DIFICULTADES, ejercicio.dificultad) }}</span>
        <span v-if="ejercicio.estado === 'retirado'" class="etiqueta aviso">Retirado</span>
      </div>

      <h3>
        <button type="button" class="titulo" @click="emit('ver', ejercicio)">{{ ejercicio.nombre }}</button>
      </h3>
      <p class="descripcion">{{ ejercicio.descripcion }}</p>
      <p class="zona">{{ textoDe(ZONAS_CUERPO, ejercicio.zona_cuerpo) }}</p>

      <div class="pie">
        <span class="autor">{{ autor ? `Por ${autor}` : '' }}</span>
        <button v-if="esPropio" type="button" class="editar" :aria-label="`Editar ${ejercicio.nombre}`" @click="emit('editar', ejercicio)">
          Editar
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.tarjeta {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #d8e5ec;
  border-radius: 12px;
  background: #fff;
}
.tarjeta.retirado {
  opacity: 0.75;
}
.portada {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  padding: 0;
  border: 0;
  background: #153e52;
}
.portada img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.sin-miniatura {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #153e52, #087f8c);
  color: rgba(255, 255, 255, 0.85);
}
.portada:focus-visible,
.titulo:focus-visible,
.editar:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 2px;
}
.duracion {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.75);
  color: #fff;
  font-size: 0.8rem;
  font-weight: 600;
}
.cuerpo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px 16px;
}
.etiquetas {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.etiqueta {
  padding: 2px 8px;
  border-radius: 6px;
  background: #f3f8fb;
  color: #4f6f80;
  font-size: 0.75rem;
  font-weight: 600;
}
.etiqueta.categoria {
  background: #d7f6f1;
  color: #066a75;
}
.etiqueta.aviso {
  background: #fff2ce;
  color: #7a5a14;
}
h3 {
  margin: 4px 0 0;
  font-size: 1rem;
}
.titulo {
  padding: 0;
  border: 0;
  background: none;
  color: #153e52;
  font: inherit;
  font-weight: 700;
  text-align: left;
}
.titulo:hover {
  color: #087f8c;
}
.descripcion {
  margin: 0;
  color: #4f6f80;
  font-size: 0.9rem;
}
.zona {
  margin: 0;
  color: #718da0;
  font-size: 0.8rem;
}
.pie {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 8px;
}
.autor {
  color: #718da0;
  font-size: 0.8rem;
}
.editar {
  min-height: 34px;
  padding: 0 14px;
  border: 1px solid #a9c1cd;
  border-radius: 7px;
  background: #fff;
  color: #153e52;
  font-size: 0.85rem;
  font-weight: 600;
}
.editar:hover {
  border-color: #087f8c;
  color: #087f8c;
}
</style>
