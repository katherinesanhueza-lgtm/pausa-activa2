<script setup>
// RF-05b: botón «Copiar y adaptar» y ventana para adaptar la copia antes de guardarla.
// La copia queda como rutina propia y guarda el crédito del autor original.
import { computed, reactive, ref, useId } from 'vue'
import ModalEjercicio from './ModalEjercicio.vue'
import { useAuthStore } from '../stores/authStore'
import { listarEjerciciosActivos } from '../services/pausaActivaService'
import { obtenerRutinaParaCopiar, guardarCopia, mensajeDeError } from '../services/copiaRutinaService'
import { INTENSIDADES, creditoDeCopia, moverItem, prepararCopia, validarCopia } from '../utils/copiaRutina.js'
import { normalizarTexto } from '../utils/biblioteca.js'
import { formatearSegundos } from '../utils/youtube.js'

const props = defineProps({
  rutina: { type: Object, required: true }, // necesita id_rutina y nombre
})
const emit = defineEmits(['copiada'])

const authStore = useAuthStore()
// Igual que en la base (puede_crear): crea rutinas el admin o quien tiene permiso.
const puedeCopiar = computed(() => authStore.esAdmin || authStore.puedeCrearContenido)

const abierta = ref(false)
const cargando = ref(false)
const guardando = ref(false)
const intento = ref(false)
const errorGeneral = ref('')
const original = ref(null)
const partes = ref([])
const items = ref([])
const omitidos = ref(0)
const catalogo = ref([])
const busqueda = ref('')
const datos = reactive({ nombre: '', descripcion: '', intensidad: 'Media', visibilidad: 'privada' })
const id = useId()

const credito = computed(() => (original.value ? creditoDeCopia(original.value) : ''))
const errores = computed(() => validarCopia(datos, items.value))
const variasPartes = computed(() => partes.value.length > 1)
const duracionTotal = computed(() => items.value.reduce((total, item) => total + Number(item.ejercicio.duracion_segundos || 0), 0))
const resultados = computed(() => {
  const palabras = normalizarTexto(busqueda.value).split(/\s+/).filter(Boolean)
  if (!palabras.length) return []
  return catalogo.value
    .filter(ejercicio => palabras.every(palabra => normalizarTexto(ejercicio.nombre).includes(palabra)))
    .slice(0, 6)
})

async function abrir() {
  abierta.value = true
  cargando.value = true
  intento.value = false
  errorGeneral.value = ''
  busqueda.value = ''
  try {
    const [leida, ejercicios] = await Promise.all([obtenerRutinaParaCopiar(props.rutina.id_rutina), listarEjerciciosActivos()])
    const copia = prepararCopia(leida.rutina, leida.partes, leida.ejercicios)
    original.value = leida.rutina
    partes.value = copia.partes
    items.value = copia.items
    omitidos.value = copia.omitidos
    Object.assign(datos, copia.datos)
    catalogo.value = ejercicios
  } catch (error) {
    errorGeneral.value = error?.code ? mensajeDeError(error) : (error?.message || mensajeDeError(error))
  } finally {
    cargando.value = false
  }
}

function cerrar() {
  abierta.value = false
  original.value = null
}

function mover(indice, desplazamiento) {
  items.value = moverItem(items.value, indice, desplazamiento)
}

function quitar(indice) {
  items.value = items.value.filter((_, i) => i !== indice)
}

// Los ejercicios nuevos van al final de la última parte.
function agregar(ejercicio) {
  items.value = [...items.value, { ejercicio, parte: partes.value.length - 1 }]
}

async function guardar() {
  intento.value = true
  if (Object.keys(errores.value).length || guardando.value) return
  guardando.value = true
  errorGeneral.value = ''
  try {
    await guardarCopia({ original: original.value, datos, partes: partes.value, items: items.value, idUsuario: authStore.usuario.id })
    emit('copiada')
    cerrar()
  } catch (error) {
    errorGeneral.value = mensajeDeError(error)
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="accion-rutina">
    <button v-if="puedeCopiar" type="button" class="boton-copiar" @click="abrir">Copiar y adaptar</button>

    <ModalEjercicio
      v-if="abierta"
      titulo="Copiar y adaptar"
      :subtitulo="`Basada en «${rutina.nombre}». Se guarda como una rutina tuya.`"
      :bloqueado="guardando"
      @cerrar="cerrar"
    >
      <p v-if="cargando" role="status" class="estado">Cargando la rutina…</p>
      <p v-else-if="!original" role="alert" class="mensaje error">{{ errorGeneral }}</p>

      <form v-else class="copia" novalidate @submit.prevent="guardar">
        <p class="credito">
          <strong>Crédito al autor original:</strong> tu copia dirá «Adaptada de {{ credito }}».
        </p>
        <p v-if="omitidos" class="mensaje aviso">
          {{ omitidos === 1 ? '1 ejercicio de la rutina original ya no está disponible y no se copia.' : `${omitidos} ejercicios de la rutina original ya no están disponibles y no se copian.` }}
        </p>

        <label :for="`${id}-nombre`">Nombre</label>
        <input :id="`${id}-nombre`" v-model="datos.nombre" type="text" maxlength="150" :aria-invalid="intento && !!errores.nombre">
        <p v-if="intento && errores.nombre" class="error-campo">{{ errores.nombre }}</p>

        <label :for="`${id}-descripcion`">Descripción <span class="opcional">(opcional)</span></label>
        <textarea :id="`${id}-descripcion`" v-model="datos.descripcion" rows="2" placeholder="Ej.: versión para cursos más grandes" />

        <div class="fila">
          <div>
            <label :for="`${id}-intensidad`">Intensidad</label>
            <select :id="`${id}-intensidad`" v-model="datos.intensidad">
              <option v-for="opcion in INTENSIDADES" :key="opcion">{{ opcion }}</option>
            </select>
          </div>
          <div>
            <label :for="`${id}-visibilidad`">Quién la ve</label>
            <select :id="`${id}-visibilidad`" v-model="datos.visibilidad">
              <option value="privada">Solo yo (privada)</option>
              <option value="publica">Toda la comunidad (pública)</option>
            </select>
          </div>
        </div>

        <div class="titulo-lista">
          <h3>Ejercicios ({{ items.length }})</h3>
          <span>Duración total: {{ formatearSegundos(duracionTotal) }}</span>
        </div>
        <p v-if="intento && errores.ejercicios" class="error-campo">{{ errores.ejercicios }}</p>
        <ol class="lista">
          <li v-for="(item, indice) in items" :key="`${indice}-${item.ejercicio.id_ejercicio}`">
            <span class="nombre-ejercicio">
              {{ item.ejercicio.nombre }}
              <small>{{ formatearSegundos(item.ejercicio.duracion_segundos) }}<template v-if="variasPartes"> · {{ partes[item.parte].nombre }}</template></small>
            </span>
            <span class="acciones">
              <button type="button" :aria-label="`Subir ${item.ejercicio.nombre}`" :disabled="indice === 0 || items[indice - 1].parte !== item.parte" @click="mover(indice, -1)">↑</button>
              <button type="button" :aria-label="`Bajar ${item.ejercicio.nombre}`" :disabled="indice === items.length - 1 || items[indice + 1].parte !== item.parte" @click="mover(indice, 1)">↓</button>
              <button type="button" class="quitar" :aria-label="`Quitar ${item.ejercicio.nombre}`" @click="quitar(indice)">Quitar</button>
            </span>
          </li>
        </ol>

        <label :for="`${id}-buscar`">Agregar un ejercicio</label>
        <input :id="`${id}-buscar`" v-model="busqueda" type="search" placeholder="Busca por nombre, ej.: sentadilla">
        <ul v-if="resultados.length" class="resultados">
          <li v-for="ejercicio in resultados" :key="ejercicio.id_ejercicio">
            <span>{{ ejercicio.nombre }} <small>{{ formatearSegundos(ejercicio.duracion_segundos) }}</small></span>
            <button type="button" @click="agregar(ejercicio)">Agregar</button>
          </li>
        </ul>
        <p v-else-if="busqueda.trim()" class="estado">No hay ejercicios con ese nombre.</p>

        <p v-if="errorGeneral" role="alert" class="mensaje error">{{ errorGeneral }}</p>

        <div class="pie">
          <button type="button" class="secundario" :disabled="guardando" @click="cerrar">Cancelar</button>
          <button type="submit" class="principal" :disabled="guardando">{{ guardando ? 'Guardando…' : 'Guardar copia' }}</button>
        </div>
      </form>
    </ModalEjercicio>
  </div>
</template>

<style scoped>
.accion-rutina { display: contents; }
.boton-copiar {
  width: 100%;
  min-height: 38px;
  margin-top: 8px;
  border: 0;
  border-radius: 8px;
  background: #087f8c;
  padding: 8px 12px;
  color: #fff;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.boton-copiar:hover { background: #066a75; }
.copia { display: flex; flex-direction: column; gap: 6px; }
.copia label { margin-top: 8px; font-size: 0.9rem; font-weight: 600; }
.opcional { color: #718da0; font-weight: 400; }
.copia input,
.copia textarea,
.copia select {
  width: 100%;
  box-sizing: border-box;
  min-height: 40px;
  border: 1px solid #a9c1cd;
  border-radius: 8px;
  padding: 8px 10px;
  color: #153e52;
  font: inherit;
  background: #fff;
}
.copia [aria-invalid='true'] { border-color: #b3261e; }
.fila { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.credito { margin: 0; border-radius: 8px; background: #d7f6f1; padding: 10px 12px; color: #066a75; font-size: 0.9rem; }
.titulo-lista { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 14px; }
.titulo-lista h3 { margin: 0; font-size: 1rem; }
.titulo-lista span { color: #718da0; font-size: 0.85rem; }
.lista,
.resultados { display: flex; flex-direction: column; gap: 6px; margin: 4px 0 0; padding: 0; list-style: none; }
.lista { counter-reset: paso; }
.lista li,
.resultados li { display: flex; align-items: center; justify-content: space-between; gap: 8px; border: 1px solid #d8e5ec; border-radius: 8px; padding: 8px 10px; }
.lista li { counter-increment: paso; }
.lista li::before { content: counter(paso) '.'; min-width: 20px; color: #718da0; font-weight: 700; }
.nombre-ejercicio { flex: 1; min-width: 0; }
.nombre-ejercicio small,
.resultados small { display: block; color: #718da0; }
.resultados small { display: inline; margin-left: 6px; }
.acciones { display: flex; gap: 4px; }
.acciones button,
.resultados button {
  min-width: 34px;
  min-height: 34px;
  border: 1px solid #a9c1cd;
  border-radius: 7px;
  background: #fff;
  color: #153e52;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
.acciones button:disabled { opacity: 0.4; cursor: default; }
.acciones .quitar { padding: 0 10px; color: #b3261e; }
.resultados button { padding: 0 12px; color: #087f8c; }
.error-campo { margin: 0; color: #b3261e; font-size: 0.85rem; }
.estado { margin: 4px 0 0; color: #718da0; font-size: 0.9rem; }
.mensaje { margin: 4px 0 0; border-radius: 8px; padding: 10px 12px; font-size: 0.9rem; }
.mensaje.error { background: #fff3f0; color: #9c4236; }
.mensaje.aviso { background: #fff2ce; color: #7a5a14; }
.pie { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
.pie button { min-height: 42px; border-radius: 8px; padding: 0 18px; font: inherit; font-weight: 700; cursor: pointer; }
.secundario { border: 1px solid #a9c1cd; background: #fff; color: #153e52; }
.principal { border: 0; background: #087f8c; color: #fff; }
.principal:disabled { opacity: 0.6; cursor: wait; }
button:focus-visible,
.copia input:focus-visible,
.copia textarea:focus-visible,
.copia select:focus-visible { outline: 3px solid #ffbf47; outline-offset: 2px; }
@media (max-width: 480px) {
  .fila { grid-template-columns: 1fr; }
  .lista li { flex-wrap: wrap; }
}
</style>
