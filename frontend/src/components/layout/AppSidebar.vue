
<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/authStore'

const router = useRouter()
const authStore = useAuthStore()

const cerrandoSesion = ref(false)
const error = ref('')

const opciones = [
  {
    nombre: 'Comunidad',
    ruta: '/comunidad',
    icono: '⌂',
    roles: ['admin', 'colegio', 'docente']
  },
  {
    nombre: 'Crear pausa activa',
    ruta: '/rutinas',
    icono: '▤',
    roles: ['admin', 'docente']
  },
  {
    nombre: 'Resumen',
    ruta: '/resumen',
    icono: '▥',
    roles: ['colegio', 'docente']
  },
  {
    nombre: 'Colegios y usuarios',
    ruta: '/usuarios',
    icono: '▦',
    roles: ['admin']
  },
  {
    nombre: 'Docentes',
    ruta: '/docentes',
    icono: '♙',
    roles: ['colegio']
  },
  {
    nombre: 'Reportes por institución',
    ruta: '/reportes',
    icono: '▧',
    roles: ['admin', 'colegio']
  },
  {
    nombre: 'Biblioteca de ejercicios',
    ruta: '/ejercicios',
    icono: '✳',
    roles: ['admin', 'colegio', 'docente']
  },
  {
    nombre: 'Modo clase',
    ruta: '/modo-clase',
    icono: '▷',
    roles: ['docente']
  }
]

const menuVisible = computed(() =>
  opciones.filter(opcion =>
    opcion.roles.includes(authStore.rol)
  )
)

const nombreUsuario = computed(() =>
  authStore.nombreCompleto || 'Usuario'
)

const iniciales = computed(() => {
  const nombre = authStore.usuario?.nombre || ''
  const apellido = authStore.usuario?.apellido || ''

  return (
    nombre.charAt(0) + apellido.charAt(0)
  ).toUpperCase() || 'U'
})

const nombreRol = computed(() => {
  const roles = {
    admin: 'Administrador',
    colegio: 'Colegio',
    docente: 'Docente'
  }

  return roles[authStore.rol] || 'Sin sesión'
})

async function cerrarSesion() {
  if (cerrandoSesion.value) return

  cerrandoSesion.value = true
  error.value = ''

  try {
    await authStore.logout()
    await router.replace('/login')

  } catch (err) {
    console.error(err)
    error.value = 'No fue posible cerrar sesión.'

  } finally {
    cerrandoSesion.value = false
  }
}
</script>

<template>
  <aside class="sidebar">

    <div class="sidebar-logo">
      <span class="logo-icon">♧</span>
      <strong>pausa<span>activa</span></strong>
    </div>

    <div class="institucion">
      <small>ESPACIO DE TRABAJO</small>
      <strong>Comunidad educativa</strong>
      <span>{{ nombreRol }}</span>
    </div>

    <nav class="sidebar-menu" aria-label="Menú principal">
      <span class="menu-titulo">NAVEGACIÓN</span>

      <RouterLink
        v-for="opcion in menuVisible"
        :key="opcion.ruta"
        :to="opcion.ruta"
        class="menu-link"
      >
        <span class="menu-icon" aria-hidden="true">
          {{ opcion.icono }}
        </span>

        <span>{{ opcion.nombre }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar-footer">

      <div class="usuario">
        <div class="avatar">
          {{ iniciales }}
        </div>

        <div class="usuario-info">
          <strong>{{ nombreUsuario }}</strong>
          <small>{{ nombreRol }}</small>
        </div>
      </div>

      <RouterLink
        to="/cambiar-contrasena"
        class="configuracion"
        v-if="router.hasRoute('cambiarContrasena')"
      >
        Cambiar contraseña
      </RouterLink>

      <p v-if="error" class="error" role="alert">
        {{ error }}
      </p>

      <button
        class="logout"
        :disabled="cerrandoSesion"
        @click="cerrarSesion"
      >
        <span aria-hidden="true">↪</span>

        {{
          cerrandoSesion
            ? 'Cerrando sesión...'
            : 'Cerrar sesión'
        }}
      </button>

    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 245px;
  min-height: 100vh;
  background: #153e52;
  color: white;
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  flex-shrink: 0;
  box-sizing: border-box;
}

.sidebar-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 21px;
  margin-bottom: 30px;
}

.sidebar-logo strong span {
  color: #f27d71;
}

.logo-icon {
  background: #087f8c;
  border-radius: 8px;
  padding: 7px 11px;
}

.institucion {
  display: flex;
  flex-direction: column;
  gap: 7px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 15px;
  margin-bottom: 30px;
}

.institucion small,
.menu-titulo {
  font-size: 10px;
  letter-spacing: 1px;
  color: #9bbac9;
}

.institucion strong {
  font-size: 13px;
}

.institucion span {
  font-size: 11px;
  color: #a9c8d5;
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.menu-titulo {
  margin: 0 12px 12px;
}

.menu-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  color: #d1e3eb;
  text-decoration: none;
  border-radius: 8px;
  font-size: 13px;
  transition: background 0.2s;
}

.menu-link:hover {
  background: rgba(255, 255, 255, 0.08);
}

.menu-link.router-link-active {
  background: #087f8c;
  color: white;
  font-weight: 600;
}

.menu-icon {
  width: 20px;
  font-size: 19px;
  text-align: center;
}

.sidebar-footer {
  margin-top: auto;
  padding-top: 25px;
}

.usuario {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 5px;
  border-top: 1px solid rgba(255, 255, 255, 0.15);
}

.avatar {
  width: 38px;
  height: 38px;
  background: #087f8c;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-weight: 700;
  flex-shrink: 0;
}

.usuario-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.usuario-info strong {
  font-size: 12px;
  overflow-wrap: anywhere;
}

.usuario-info small {
  color: #a9c8d5;
  font-size: 11px;
}

.configuracion {
  display: block;
  color: #d1e3eb;
  font-size: 12px;
  text-decoration: none;
  padding: 10px;
}

.logout {
  width: 100%;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 8px;
  padding: 12px;
  color: #e4eef4;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 12px;
}

.logout:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
}

.logout:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error {
  color: #ffb5a4;
  font-size: 12px;
}
</style>
