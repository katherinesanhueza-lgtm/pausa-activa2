<script setup>
import { onMounted, ref, watch } from 'vue'
import PausaPlayer from '../components/PausaPlayer.vue'
import CopiarRutina from '../components/CopiarRutina.vue' // RF-05b
import ReportarRutina from '../components/ReportarRutina.vue' // RF-16
import { creditosDeRutinas } from '../services/copiaRutinaService' // RF-05b
import { listarPausasComunidad } from '../services/pausaActivaService'

const propias = ref([])
const comunidad = ref([])
const cargando = ref(true)
const error = ref('')
const pausaEnReproduccion = ref(null)

// RF-05b: crédito «Adaptada de…» de las pausas que son copias.
const creditos = ref({})
watch([propias, comunidad], async ([a, b]) => { creditos.value = await creditosDeRutinas([...a, ...b].map(p => p.id_rutina)) })

async function cargarPausas() {
  cargando.value = true
  error.value = ''

  try {
    const resultado = await listarPausasComunidad()
    propias.value = resultado.propias
    comunidad.value = resultado.comunidad
  } catch (err) {
    error.value = err.message || 'No se pudieron cargar las pausas activas.'
  } finally {
    cargando.value = false
  }
}

function fechaCorta(fecha) {
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return ''

  return new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium' }).format(valor)
}

function reproducirPausa(pausa) {
  pausaEnReproduccion.value = pausa
}

function cerrarReproductor() {
  pausaEnReproduccion.value = null
}

onMounted(cargarPausas)
</script>

<template>
  <section class="community-page">
    <header class="page-heading">
      <div>
        <p class="eyebrow">BIENESTAR EN MOVIMIENTO</p>
        <h1>Comunidad</h1>
        <p class="intro">Explora tus pausas activas y las que otros usuarios comparten públicamente.</p>
      </div>
      <button class="refresh-button" type="button" :disabled="cargando" @click="cargarPausas">
        {{ cargando ? 'Actualizando…' : 'Actualizar' }}
      </button>
    </header>

    <p v-if="cargando" class="empty-state" role="status">Cargando pausas activas…</p>

    <div v-else-if="error" class="message error-message" role="alert">
      <span>{{ error }}</span>
      <button class="retry-button" type="button" @click="cargarPausas">Reintentar</button>
    </div>

    <template v-else>
      <section class="pauses-section" aria-labelledby="own-pauses-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">TU BIBLIOTECA</p>
            <h2 id="own-pauses-title">Creadas por ti</h2>
          </div>
          <span class="count">{{ propias.length }}</span>
        </div>

        <p v-if="!propias.length" class="empty-state">Aún no tienes pausas activas creadas.</p>
        <div v-else class="pause-grid">
          <article v-for="pausa in propias" :key="pausa.id_rutina" class="pause-card">
            <div class="card-heading">
              <h3>{{ pausa.nombre }}</h3>
              <span class="tag" :class="pausa.visibilidad === 'publica' ? 'public-tag' : 'private-tag'">
                {{ pausa.visibilidad === 'publica' ? 'Pública' : 'Privada' }}
              </span>
            </div>
            <p v-if="creditos[pausa.id_rutina]" class="credito">Adaptada de {{ creditos[pausa.id_rutina] }}</p>
            <p class="description">{{ pausa.descripcion || 'Sin descripción.' }}</p>
            <div class="card-meta">
              <span>Intensidad: {{ pausa.intensidad || 'No especificada' }}</span>
              <time v-if="fechaCorta(pausa.fecha_creacion)" :datetime="pausa.fecha_creacion">
                {{ fechaCorta(pausa.fecha_creacion) }}
              </time>
            </div>
            <button
              class="play-button"
              type="button"
              @click="reproducirPausa(pausa)"
            >Reproducir pausa</button>
          </article>
        </div>
      </section>

      <section class="pauses-section" aria-labelledby="community-pauses-title">
        <div class="section-heading">
          <div>
            <p class="eyebrow">PARA COMPARTIR</p>
            <h2 id="community-pauses-title">Pausas de la comunidad</h2>
          </div>
          <span class="count">{{ comunidad.length }}</span>
        </div>

        <p v-if="!comunidad.length" class="empty-state">Todavía no hay pausas públicas de otros usuarios.</p>
        <div v-else class="pause-grid">
          <article v-for="pausa in comunidad" :key="pausa.id_rutina" class="pause-card">
            <div class="card-heading">
              <h3>{{ pausa.nombre }}</h3>
              <span class="tag public-tag">Pública</span>
            </div>
            <p v-if="creditos[pausa.id_rutina]" class="credito">Adaptada de {{ creditos[pausa.id_rutina] }}</p>
            <p class="description">{{ pausa.descripcion || 'Sin descripción.' }}</p>
            <div class="card-meta">
              <span>Intensidad: {{ pausa.intensidad || 'No especificada' }}</span>
              <time v-if="fechaCorta(pausa.fecha_creacion)" :datetime="pausa.fecha_creacion">
                {{ fechaCorta(pausa.fecha_creacion) }}
              </time>
            </div>
            <button
              class="play-button"
              type="button"
              @click="reproducirPausa(pausa)"
            >Reproducir pausa</button>
            <CopiarRutina :rutina="pausa" @copiada="cargarPausas" />
            <ReportarRutina :rutina="pausa" />
          </article>
        </div>
      </section>

      <PausaPlayer
        v-if="pausaEnReproduccion"
        :key="pausaEnReproduccion.id_rutina"
        :pausa="pausaEnReproduccion"
        @close="cerrarReproductor"
      />
    </template>
  </section>
</template>

<style scoped>
.community-page { max-width: 1440px; margin: 0 auto; color: #153e52; }
.page-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 28px; }
.eyebrow { margin: 0 0 8px; color: #397787; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; }
.page-heading h1 { margin: 0 0 8px; font-size: clamp(26px, 3vw, 36px); letter-spacing: -1px; }
.intro { margin: 0; color: #627f8c; font-size: 13px; }
.refresh-button { min-height: 38px; flex: 0 0 auto; border: 1px solid #b7d9de; border-radius: 8px; background: white; padding: 8px 13px; color: #087f8c; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; }
.refresh-button:hover:not(:disabled) { background: #eaf8f8; }
.refresh-button:disabled { cursor: wait; opacity: .6; }
.pauses-section + .pauses-section { margin-top: 32px; }
.section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.section-heading h2 { margin: 0; font-size: 20px; }
.section-heading .eyebrow { margin-bottom: 5px; }
.count { display: grid; min-width: 30px; height: 30px; place-items: center; border-radius: 9px; background: #e4f6f5; color: #087f8c; font-size: 12px; font-weight: 700; }
.pause-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px; }
.pause-card { min-width: 0; border: 1px solid #e0eaf0; border-radius: 11px; background: white; padding: 17px; }
.card-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.card-heading h3 { margin: 0; font-size: 15px; line-height: 1.4; }
.tag { flex: 0 0 auto; border-radius: 99px; padding: 5px 9px; font-size: 10px; font-weight: 700; }
.public-tag { background: #e4f6f5; color: #087f8c; }
.private-tag { background: #f1f3f5; color: #657985; }
.credito { margin: 10px 0 0; color: #066a75; font-size: 11px; font-weight: 600; } /* RF-05b */
.description { min-height: 38px; margin: 13px 0; color: #627f8c; font-size: 12px; line-height: 1.6; }
.card-meta { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; border-top: 1px solid #e5eef2; padding-top: 12px; color: #617c89; font-size: 10px; }
.play-button { width: 100%; min-height: 38px; margin-top: 14px; border: 1px solid #b7d9de; border-radius: 8px; background: white; padding: 8px 12px; color: #087f8c; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
.play-button:hover { background: #eaf8f8; }
.empty-state { margin: 0; border-radius: 9px; background: #f5fafb; padding: 18px; color: #68838e; font-size: 12px; line-height: 1.6; text-align: center; }
.message { margin: 0; border: 1px solid transparent; border-radius: 9px; padding: 12px 14px; font-size: 12px; line-height: 1.5; }
.error-message { border-color: #f0c7bf; background: #fff3f0; color: #9c4236; }
.retry-button { margin-left: 8px; border: 0; background: transparent; color: inherit; font: inherit; font-weight: 700; text-decoration: underline; cursor: pointer; }

@media (max-width: 640px) {
  .page-heading { align-items: flex-start; }
  .refresh-button { margin-top: 18px; }
}
</style>
