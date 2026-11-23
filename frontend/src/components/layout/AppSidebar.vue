
<script setup>
import { useAuthStore } from '../../stores/authStore'

const authStore = useAuthStore()

const menu = [
  { nombre: 'Comunidad', ruta: '/comunidad', icono: '♧' },
  { nombre: 'Mis rutinas', ruta: '/rutinas', icono: '◉' },
  { nombre: 'Resumen', ruta: '/resumen', icono: '⌂' },
  { nombre: 'Colegios y usuarios', ruta: '/usuarios', icono: '▦' },
  { nombre: 'Docentes', ruta: '/docentes', icono: '♙' },
  { nombre: 'Reportes por institución', ruta: '/reportes', icono: '◷' },
  { nombre: 'Biblioteca de ejercicios', ruta: '/ejercicios', icono: '▣' },
  { nombre: 'Modo clase', ruta: '/modo-clase', icono: '▷' }
]
</script>

<template>
  <aside class="sidebar">
    <div class="logo">
      <span class="logo-icon">♧</span>
      <span>pausa<span class="logo-accent">activa</span></span>
    </div>

    <div class="institution">
      <span class="institution-icon">⌂</span>
      <div>
        <strong>Gestión de instituciones</strong>
        <small>Comunidad educativa</small>
      </div>
    </div>

    <p class="menu-label">MI ESPACIO</p>

    <nav class="menu" aria-label="Menú principal">
      <RouterLink
        v-for="item in menu"
        :key="item.ruta"
        :to="item.ruta"
        class="menu-item"
      >
        <span class="menu-icon">{{ item.icono }}</span>
        <span>{{ item.nombre }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar-bottom">
      <div class="message">
        <span class="message-icon">✳</span>
        <strong>Una pausa hace bien.</strong>
        <p>Unos minutos para reconectar pueden cambiar el día.</p>
      </div>

      <div class="user">
        <div class="avatar">
          {{ authStore.usuario?.nombre?.charAt(0) || 'U' }}
        </div>

        <div class="user-info">
          <strong>{{ authStore.usuario?.nombre || 'Usuario' }}</strong>
          <small>{{ authStore.rol || 'Sin sesión' }}</small>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 250px;
  min-height: 100vh;
  background: var(--color-sidebar);
  color: white;
  display: flex;
  flex-direction: column;
  padding: 20px 14px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 23px;
  font-weight: 800;
  margin-bottom: 40px;
}

.logo-icon {
  background: #12b9c2;
  padding: 8px;
  border-radius: 10px;
}

.logo-accent {
  color: #ff8d7e;
}

.institution {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  border: 1px solid #356377;
  border-radius: 10px;
  margin-bottom: 28px;
}

.institution-icon {
  font-size: 24px;
}

.institution strong,
.institution small {
  display: block;
  font-size: 11px;
}

.institution small {
  margin-top: 4px;
  color: #c3dce7;
}

.menu-label {
  font-size: 10px;
  letter-spacing: 2px;
  color: #91d6e3;
  margin: 0 10px 14px;
  font-weight: 700;
}

.menu {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 13px;
  border-radius: 8px;
  color: #e5f3f7;
  font-size: 12px;
  font-weight: 600;
}

.menu-item:hover {
  background: #24556a;
}

.menu-item.router-link-active {
  background: #91e5e0;
  color: #153e52;
}

.menu-icon {
  width: 20px;
  font-size: 19px;
}

.sidebar-bottom {
  margin-top: auto;
  padding-top: 24px;
}

.message {
  border: 1px solid #356377;
  background: #204f63;
  border-radius: 10px;
  padding: 16px;
  margin-bottom: 24px;
}

.message-icon {
  display: block;
  color: #ffd65e;
  font-size: 28px;
  margin-bottom: 10px;
}

.message strong {
  font-size: 12px;
}

.message p {
  color: #d3e7ee;
  font-size: 11px;
  line-height: 1.7;
  margin: 8px 0 0;
}

.user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 15px;
  border-top: 1px solid #356377;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #27697e;
  display: grid;
  place-items: center;
  font-weight: 700;
}

.user-info strong,
.user-info small {
  display: block;
}

.user-info strong {
  font-size: 12px;
}

.user-info small {
  color: #a8d7e5;
  font-size: 11px;
  margin-top: 4px;
}
</style>
