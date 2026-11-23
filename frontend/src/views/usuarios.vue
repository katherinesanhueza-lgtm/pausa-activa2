
<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/authStore'

const authStore = useAuthStore()

const nombre = computed(
  () => authStore.usuario?.nombre ?? 'Sin usuario'
)

function probarPinia() {
  authStore.establecerUsuario({
    id: 1,
    nombre: 'Usuario de prueba',
    correo: 'prueba@ejemplo.cl',
    rol: 'docente'
  })
}

function limpiarPrueba() {
  authStore.limpiarUsuario()
}
</script>

<template>
  <section>
    <h2>Prueba de Pinia</h2>

    <p><strong>Usuario:</strong> {{ nombre }}</p>
    <p><strong>Rol:</strong> {{ authStore.rol ?? 'Sin rol' }}</p>

    <p>
      <strong>Estado:</strong>
      {{ authStore.autenticado ? 'Con datos de prueba' : 'Sin usuario' }}
    </p>

    <button @click="probarPinia">
      Establecer usuario de prueba
    </button>

    <button @click="limpiarPrueba">
      Limpiar usuario
    </button>
  </section>
</template>

<style scoped>
section {
  padding: 20px;
}

button {
  padding: 10px 15px;
  margin: 5px;
  cursor: pointer;
}
</style>
