
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/authStore'

import AppLayout from '../components/layout/AppLayout.vue'

// Autenticación
import LoginView from '../views/LoginView.vue'
import RecuperarContrasenaView from '../views/RecuperarContrasenaView.vue'
import ActualizarContrasenaView from '../views/ActualizarContrasenaView.vue'
import CambiarContrasenaView from '../views/CambiarContrasenaView.vue'

// Vistas existentes
import UsuariosView from '../views/usuarios.vue'
import EjerciciosView from '../views/ejercicios.vue'
import RutinasView from '../views/rutinas.vue'
import ComunidadView from '../views/ComunidadView.vue'
import ModoClaseView from '../views/modoClase.vue'
import VistaPendiente from '../views/VistaPendiente.vue'
import DocentesView from '../views/DocentesView.vue'

// RF-04 - Resumen docente
import ResumenView from '../views/ResumenView.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: {
      titulo: 'Iniciar sesión',
      publica: true
    }
  },

  {
    path: '/recuperar-contrasena',
    name: 'recuperarContrasena',
    component: RecuperarContrasenaView,
    meta: {
      titulo: 'Recuperar contraseña',
      publica: true
    }
  },

  {
    path: '/actualizar-contrasena',
    name: 'actualizarContrasena',
    component: ActualizarContrasenaView,
    meta: {
      titulo: 'Actualizar contraseña',
      publica: true
    }
  },

  {
    path: '/',
    component: AppLayout,
    meta: {
      requiereAuth: true
    },

    children: [
      {
        path: '',
        redirect: '/comunidad'
      },

      {
        path: 'comunidad',
        name: 'comunidad',
        component: ComunidadView,
        meta: {
          titulo: 'Comunidad',
          roles: ['admin', 'colegio', 'docente']
        }
      },

      {
        path: 'usuarios',
        name: 'usuarios',
        component: UsuariosView,
        meta: {
          titulo: 'Colegios y usuarios',
          roles: ['admin']
        }
      },

      {
        path: 'ejercicios',
        name: 'ejercicios',
        component: EjerciciosView,
        meta: {
          titulo: 'Biblioteca de ejercicios',
          roles: ['admin', 'colegio', 'docente']
        }
      },

      {
        path: 'rutinas',
        name: 'rutinas',
        component: RutinasView,
        meta: {
          titulo: 'Crear pausa activa',
          roles: ['admin', 'docente']
        }
      },

      {
        path: 'modo-clase',
        name: 'modoClase',
        component: ModoClaseView,
        meta: {
          titulo: 'Modo clase',
          roles: ['docente']
        }
      },

      {
        path: 'resumen',
        name: 'resumen',
        component: ResumenView,
        meta: {
          titulo: 'Resumen',
          roles: ['docente', 'colegio']
        }
      },

      {
        path: 'docentes',
        name: 'docentes',
        component: DocentesView,
        meta: {
          titulo: 'Docentes',
          roles: ['colegio']
        }
      },

      {
        path: 'reportes',
        name: 'reportes',
        component: VistaPendiente,
        meta: {
          titulo: 'Reportes por institución',
          roles: ['admin', 'colegio']
        }
      },

      {
        path: 'cambiar-contrasena',
        name: 'cambiarContrasena',
        component: CambiarContrasenaView,
        meta: {
          titulo: 'Cambiar contraseña',
          roles: ['admin', 'colegio', 'docente']
        }
      }
    ]
  },

  {
    path: '/:pathMatch(.*)*',
    redirect: '/comunidad'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  // Permitir acceso al enlace de recuperación
  if (to.name === 'actualizarContrasena') {
    return true
  }

  // Restaurar sesión
  if (!authStore.inicializado) {
    await authStore.inicializar()
  }

  // Evitar volver al login con sesión iniciada
  if (to.name === 'login' && authStore.autenticado) {
    return { name: 'comunidad' }
  }

  // Proteger rutas privadas
  if (to.meta.requiereAuth && !authStore.autenticado) {
    return { name: 'login' }
  }

  // Validar roles
  if (
    to.meta.roles &&
    !to.meta.roles.includes(authStore.rol)
  ) {
    if (to.name === 'comunidad') {
      await authStore.logout()
      return { name: 'login' }
    }

    return { name: 'comunidad' }
  }

  // Mostrar resumen institucional al colegio
  if (
    to.name === 'resumen' &&
    authStore.rol === 'colegio'
  ) {
    return { name: 'docentes' }
  }

  return true
})

export default router
