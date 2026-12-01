<script setup>
// RF-16: formulario para reportar un ejercicio o una rutina de otro docente.
// No guarda en Supabase: emite "enviar" con el motivo y el detalle ya validados.
import { computed, nextTick, reactive, ref, useId } from 'vue'
import { MOTIVOS_REPORTE, LARGO_MAXIMO_DETALLE, reporteVacio, validarReporte } from '../utils/reportes.js'

defineProps({
  enviando: { type: Boolean, default: false },
  errorServidor: { type: String, default: '' },
  queSeReporta: { type: String, default: 'este ejercicio' }, // o «esta rutina»
})
const emit = defineEmits(['enviar', 'cancelar'])

const id = useId()
const datos = reactive(reporteVacio())
const intentoEnviar = ref(false)
const formulario = ref(null)

const errores = computed(() => validarReporte(datos))
// Los errores se muestran recién después del primer intento de enviar.
const visibles = computed(() => (intentoEnviar.value ? errores.value : {}))

async function enviar() {
  intentoEnviar.value = true
  if (Object.keys(errores.value).length) {
    await nextTick()
    formulario.value?.querySelector('[aria-invalid="true"]')?.focus()
    return
  }
  emit('enviar', { ...datos })
}
</script>

<template>
  <form ref="formulario" class="formulario-reporte" novalidate @submit.prevent="enviar">
    <fieldset class="campo" :aria-describedby="visibles.motivo ? `${id}-motivo-error` : undefined">
      <legend>¿Por qué reportas {{ queSeReporta }}?</legend>
      <label v-for="opcion in MOTIVOS_REPORTE" :key="opcion.valor" class="opcion">
        <input v-model="datos.motivo" type="radio" :name="`${id}-motivo`" :value="opcion.valor" :aria-invalid="Boolean(visibles.motivo)">
        {{ opcion.texto }}
      </label>
      <p v-if="visibles.motivo" :id="`${id}-motivo-error`" class="error">{{ visibles.motivo }}</p>
    </fieldset>

    <div class="campo">
      <label :for="`${id}-detalle`">
        Detalle
        <span class="opcional">{{ datos.motivo === 'otro' ? '(obligatorio)' : '(opcional)' }}</span>
      </label>
      <textarea
        :id="`${id}-detalle`"
        v-model="datos.descripcion"
        rows="3"
        :maxlength="LARGO_MAXIMO_DETALLE"
        placeholder="Por ejemplo: en el segundo 5 aparece un niño."
        :aria-invalid="Boolean(visibles.descripcion)"
        :aria-describedby="visibles.descripcion ? `${id}-detalle-error` : undefined"
      />
      <p v-if="visibles.descripcion" :id="`${id}-detalle-error`" class="error">{{ visibles.descripcion }}</p>
    </div>

    <p class="ayuda">Tu reporte lo ve solo el administrador. El autor no sabe quién lo reportó.</p>
    <p v-if="errorServidor" class="error-servidor" role="alert">{{ errorServidor }}</p>

    <div class="acciones">
      <button type="button" class="boton secundario" :disabled="enviando" @click="emit('cancelar')">Cancelar</button>
      <button type="submit" class="boton peligro" :disabled="enviando">
        {{ enviando ? 'Enviando…' : 'Enviar reporte' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.formulario-reporte {
  display: grid;
  gap: 14px;
}
.campo {
  display: grid;
  gap: 6px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
legend,
.campo > label {
  margin-bottom: 4px;
  font-weight: 600;
}
.opcion {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  cursor: pointer;
}
.opcional,
.ayuda {
  font-weight: 400;
  color: #5c7d8d;
}
.ayuda {
  margin: 0;
  font-size: 0.85rem;
}
textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid #a9c1cd;
  border-radius: 8px;
  font: inherit;
  color: inherit;
  resize: vertical;
}
textarea[aria-invalid='true'] {
  border-color: #b3261e;
}
input:focus-visible,
textarea:focus-visible,
.boton:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 1px;
}
.error,
.error-servidor {
  margin: 0;
  font-size: 0.875rem;
  color: #b3261e;
}
.error-servidor {
  padding: 10px 12px;
  border-radius: 8px;
  background: #fbebeb;
}
.acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}
.boton {
  min-height: 42px;
  padding: 0 18px;
  border-radius: 8px;
  font: inherit;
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
.peligro {
  border: 0;
  background: #b42318;
  color: #fff;
}
.peligro:hover:not(:disabled) {
  background: #912018;
}
</style>
