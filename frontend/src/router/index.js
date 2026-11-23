
import { createRouter, createWebHistory } from 'vue-router'

// Layout principal (menú lateral y barra superior)
import AppLayout from '../components/layout/AppLayout.vue'

// Pantalla de inicio de sesión
import LoginView from '../views/LoginView.vue'

// Vistas existentes
import UsuariosView from '../views/usuarios.vue'
import EjerciciosView from '../views/ejercicios.vue'
import RutinasView from '../views/rutinas.vue'
import ModoClaseView from '../views/modoClase.vue'

// Vista temporal para módulos aún no desarrollados
const VistaPendiente = {
  template: `
    <section>
      <h1>Módulo en desarrollo</h1>
      <p>Esta sección se implementará próximamente.</p>
    </section>
  `
}

// Configuración de rutas
const routes = [

  // LOGIN - Sin menú lateral
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: {
      titulo: 'Iniciar sesión'
    }
  },

  // DASHBOARD - Con menú lateral
  {
    path: '/',
    component: AppLayout,

    children: [

      // Redirección inicial
      {
        path: '',
        redirect: '/comunidad'
      },

      // Comunidad
      {
        path: 'comunidad',
        name: 'comunidad',
        component: VistaPendiente,
        meta: {
          titulo: 'Comunidad'
        }
      },

      // Usuarios y colegios
      {
        path: 'usuarios',
        name: 'usuarios',
        component: UsuariosView,
        meta: {
          titulo: 'Colegios y usuarios'
        }
      },

      // Biblioteca de ejercicios
      {
        path: 'ejercicios',
        name: 'ejercicios',
        component: EjerciciosView,
        meta: {
          titulo: 'Biblioteca de ejercicios'
        }
      },

      // Rutinas
      {
        path: 'rutinas',
        name: 'rutinas',
        component: RutinasView,
        meta: {
          titulo: 'Mis rutinas'
        }
      },

      // Modo clase
      {
        path: 'modo-clase',
        name: 'modoClase',
        component: ModoClaseView,
        meta: {
          titulo: 'Modo clase'
        }
      },

      // Resumen
      {
        path: 'resumen',
        name: 'resumen',
        component: VistaPendiente,
        meta: {
          titulo: 'Resumen'
        }
      },

      // Docentes
      {
        path: 'docentes',
        name: 'docentes',
        component: VistaPendiente,
        meta: {
          titulo: 'Docentes'
        }
      },

      // Reportes por institución
      {
        path: 'reportes',
        name: 'reportes',
        component: VistaPendiente,
        meta: {
          titulo: 'Reportes por institución'
        }
      }
    ]
  },

  // Ruta para direcciones inexistentes
  {
    path: '/:pathMatch(.*)*',
    redirect: '/login'
  }
]

// Crear router
const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
