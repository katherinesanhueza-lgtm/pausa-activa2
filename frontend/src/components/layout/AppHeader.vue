
<script setup>
import { useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()

const titulo = computed(() => {
  return route.meta.titulo || 'Comunidad'
})
</script>

<template>
  <header class="app-header">
    <span>Mi escuela</span>
    <span class="separator">/</span>
    <strong>{{ titulo }}</strong>
  </header>
</template>

<style scoped>
.app-header {
  height: 60px;
  background: white;
  border-bottom: 1px solid #d8e5ec;
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 0 35px;
  font-size: 12px;
}

.app-header span {
  color: #6b91a2;
}

.app-header strong {
  color: #153e52;
}

.separator {
  color: #b6cbd5;
}
</style>
