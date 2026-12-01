<script setup>
// RF-10: barra de búsqueda y filtros de la biblioteca de ejercicios.
// Se usa con v-model: recibe los filtros y avisa cada cambio con una copia nueva.
import { computed, useId } from 'vue'
import { CATEGORIAS, DIFICULTADES, ZONAS_CUERPO } from '../utils/ejercicio.js'
import { hayFiltros } from '../utils/biblioteca.js'

const props = defineProps({
  modelValue: { type: Object, required: true },
})
const emit = defineEmits(['update:modelValue', 'limpiar'])

const id = useId()
const conFiltros = computed(() => hayFiltros(props.modelValue))

function cambiar(campo, valor) {
  emit('update:modelValue', { ...props.modelValue, [campo]: valor })
}
</script>

<template>
  <form class="filtros" role="search" aria-label="Buscar ejercicios" @submit.prevent>
    <div class="campo buscar">
      <label :for="`${id}-texto`">Buscar</label>
      <input
        :id="`${id}-texto`"
        type="search"
        :value="modelValue.texto"
        placeholder="Ej.: brazos o respiración"
        @input="cambiar('texto', $event.target.value)"
      >
    </div>

    <div class="campo">
      <label :for="`${id}-categoria`">Categoría</label>
      <select :id="`${id}-categoria`" :value="modelValue.categoria" @change="cambiar('categoria', $event.target.value)">
        <option value="">Todas</option>
        <option v-for="opcion in CATEGORIAS" :key="opcion.valor" :value="opcion.valor">{{ opcion.texto }}</option>
      </select>
    </div>

    <div class="campo">
      <label :for="`${id}-dificultad`">Dificultad</label>
      <select :id="`${id}-dificultad`" :value="modelValue.dificultad" @change="cambiar('dificultad', $event.target.value)">
        <option value="">Todas</option>
        <option v-for="opcion in DIFICULTADES" :key="opcion.valor" :value="opcion.valor">{{ opcion.texto }}</option>
      </select>
    </div>

    <div class="campo">
      <label :for="`${id}-zona`">Zona del cuerpo</label>
      <select :id="`${id}-zona`" :value="modelValue.zona_cuerpo" @change="cambiar('zona_cuerpo', $event.target.value)">
        <option value="">Todas</option>
        <option v-for="opcion in ZONAS_CUERPO" :key="opcion.valor" :value="opcion.valor">{{ opcion.texto }}</option>
      </select>
    </div>

    <div class="pie">
      <label class="solo-mios">
        <input type="checkbox" :checked="modelValue.soloMios" @change="cambiar('soloMios', $event.target.checked)">
        Solo mis ejercicios
      </label>
      <button v-if="conFiltros" type="button" class="limpiar" @click="emit('limpiar')">
        Limpiar filtros
      </button>
    </div>
  </form>
</template>

<style scoped>
.filtros {
  display: grid;
  grid-template-columns: 2fr repeat(3, 1fr);
  gap: 12px 14px;
  margin-bottom: 16px;
  padding: 16px 18px;
  border: 1px solid var(--color-border, #d8e5ec);
  border-radius: 12px;
  background: #fff;
}
.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.campo label {
  font-size: 0.8rem;
  font-weight: 700;
  color: #153e52;
}
.campo input,
.campo select {
  width: 100%;
  min-height: 42px;
  padding: 0 12px;
  border: 1px solid #a9c1cd;
  border-radius: 8px;
  background: #fff;
  color: #153e52;
  font: inherit;
  font-size: 0.9rem;
}
.campo input:focus-visible,
.campo select:focus-visible,
.solo-mios input:focus-visible,
.limpiar:focus-visible {
  outline: 3px solid #ffbf47;
  outline-offset: 1px;
}
.pie {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.solo-mios {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.9rem;
  cursor: pointer;
}
.limpiar {
  min-height: 36px;
  padding: 0 14px;
  border: 1px solid #a9c1cd;
  border-radius: 7px;
  background: #fff;
  color: #153e52;
  font-size: 0.85rem;
  font-weight: 600;
}
.limpiar:hover {
  border-color: var(--color-primary, #087f8c);
  color: var(--color-primary, #087f8c);
}
@media (max-width: 760px) {
  .filtros {
    grid-template-columns: 1fr 1fr;
  }
  .buscar {
    grid-column: 1 / -1;
  }
}
@media (max-width: 420px) {
  .filtros {
    grid-template-columns: 1fr;
  }
}
</style>
