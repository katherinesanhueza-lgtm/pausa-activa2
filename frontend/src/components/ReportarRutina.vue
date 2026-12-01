<script setup>
// RF-16: botón «Reportar» para la rutina pública de otro docente.
// El admin no reporta: él resuelve los reportes desde el panel de la biblioteca.
import { computed, ref } from 'vue'
import ModalEjercicio from './ModalEjercicio.vue'
import FormularioReporte from './FormularioReporte.vue'
import { useAuthStore } from '../stores/authStore'
import { crearReporte, yaReporteRutina, mensajeDeError } from '../services/reporteService'
import { aFilaReporte } from '../utils/reportes.js'

const props = defineProps({
  rutina: { type: Object, required: true }, // necesita id_rutina y nombre
})

const authStore = useAuthStore()
const puedeReportar = computed(() => Boolean(authStore.usuario) && !authStore.esAdmin)

const abierta = ref(false)
const revisando = ref(false)
const yaReportada = ref(false)
const enviada = ref(false)
const enviando = ref(false)
const error = ref('')

// Al abrir se revisa si ya la reportó, para no pedirle que lo haga de nuevo.
async function abrir() {
  abierta.value = true
  enviada.value = false
  error.value = ''
  revisando.value = true
  try {
    yaReportada.value = await yaReporteRutina(authStore.usuario.id, props.rutina.id_rutina)
  } catch {
    yaReportada.value = false // si falla la revisión, igual se puede reportar
  } finally {
    revisando.value = false
  }
}

async function enviar(datos) {
  enviando.value = true
  error.value = ''
  try {
    await crearReporte(aFilaReporte(datos, { idUsuario: authStore.usuario.id, idRutina: props.rutina.id_rutina }))
    enviada.value = true
  } catch (err) {
    error.value = mensajeDeError(err)
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="accion-rutina">
    <button v-if="puedeReportar" type="button" class="boton-reportar" @click="abrir">Reportar</button>

    <ModalEjercicio
      v-if="abierta"
      titulo="Reportar rutina"
      :subtitulo="`«${rutina.nombre}»`"
      :bloqueado="enviando"
      @cerrar="abierta = false"
    >
      <p v-if="revisando" role="status" class="estado">Un momento…</p>
      <template v-else-if="enviada || yaReportada">
        <p role="status" class="estado listo">
          {{ enviada ? 'Gracias. El administrador revisará tu reporte.' : 'Ya reportaste esta rutina. El administrador la revisará.' }}
        </p>
        <div class="pie">
          <button type="button" class="cerrar" @click="abierta = false">Cerrar</button>
        </div>
      </template>
      <FormularioReporte
        v-else
        que-se-reporta="esta rutina"
        :enviando="enviando"
        :error-servidor="error"
        @enviar="enviar"
        @cancelar="abierta = false"
      />
    </ModalEjercicio>
  </div>
</template>

<style scoped>
.accion-rutina { display: contents; }
.boton-reportar {
  display: block;
  margin: 10px auto 0;
  padding: 4px 8px;
  border: 0;
  background: none;
  color: #8a4b3f;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
.boton-reportar:hover { color: #b42318; }
.boton-reportar:focus-visible,
.cerrar:focus-visible { outline: 3px solid #ffbf47; outline-offset: 2px; }
.estado { margin: 0; color: #4f6f80; }
.estado.listo { border-radius: 8px; background: #d7f6f1; padding: 12px 14px; color: #066a75; }
.pie { display: flex; justify-content: flex-end; margin-top: 16px; }
.cerrar { min-height: 42px; border: 1px solid #a9c1cd; border-radius: 8px; background: #fff; padding: 0 18px; color: #153e52; font: inherit; font-weight: 700; cursor: pointer; }
</style>
