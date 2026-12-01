<script setup>
// Ventana modal del módulo de ejercicios (formulario y detalle).
// Se cierra con Esc, con el botón × o haciendo clic fuera, y devuelve el foco al cerrar.
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue'

const props = defineProps({
  titulo: { type: String, required: true },
  subtitulo: { type: String, default: '' },
  // Mientras se guarda no se puede cerrar, para no perder el envío.
  bloqueado: { type: Boolean, default: false },
})
const emit = defineEmits(['cerrar'])

const idTitulo = useId()
const ventana = ref(null)
let focoAnterior = null

function cerrar() {
  if (!props.bloqueado) emit('cerrar')
}

function alPresionarTecla(evento) {
  if (evento.key === 'Escape') cerrar()
}

onMounted(async () => {
  focoAnterior = document.activeElement
  document.addEventListener('keydown', alPresionarTecla)
  document.body.style.overflow = 'hidden'
  await nextTick()
  ventana.value?.focus()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', alPresionarTecla)
  document.body.style.overflow = ''
  focoAnterior?.focus?.()
})
</script>

<template>
  <Teleport to="body">
    <div class="modal-fondo" @click.self="cerrar">
      <section ref="ventana" class="modal" role="dialog" aria-modal="true" :aria-labelledby="idTitulo" tabindex="-1">
        <header class="modal-header">
          <div>
            <h2 :id="idTitulo">{{ titulo }}</h2>
            <p v-if="subtitulo">{{ subtitulo }}</p>
          </div>
          <button type="button" class="cerrar" aria-label="Cerrar" :disabled="bloqueado" @click="cerrar">×</button>
        </header>
        <div class="modal-cuerpo">
          <slot />
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.modal-fondo {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 32px 16px;
  overflow-y: auto;
  background: rgba(21, 62, 82, 0.55);
}
.modal {
  width: 100%;
  max-width: 680px;
  border-radius: 15px;
  background: #fff;
  color: #153e52;
  box-shadow: 0 20px 50px rgba(21, 62, 82, 0.25);
}
.modal:focus {
  outline: none;
}
.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 24px 16px;
  border-bottom: 1px solid #d8e5ec;
}
.modal-header h2 {
  margin: 0;
  font-size: 1.25rem;
}
.modal-header p {
  margin: 4px 0 0;
  color: #718da0;
  font-size: 0.9rem;
}
.cerrar {
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border: 0;
  border-radius: 8px;
  background: #f3f8fb;
  color: #153e52;
  font-size: 1.4rem;
  line-height: 1;
}
.cerrar:hover:not(:disabled) {
  background: #e2eef4;
}
.cerrar:focus-visible {
  outline: 3px solid #ffbf47;
}
.modal-cuerpo {
  padding: 20px 24px 24px;
}
@media (max-width: 480px) {
  .modal-fondo {
    padding: 0;
  }
  .modal {
    min-height: 100%;
    border-radius: 0;
  }
}
</style>
