# Pausa Activa 2

Base del proyecto en Vue 3, JavaScript y Vite.

## Desarrollo local

Con Node.js 22.18 o 24 LTS instalado, copia `.env.example` a `.env` y reemplaza los valores de ejemplo por la URL y la clave publicable del proyecto Supabase. No compartas ni subas `.env`; está excluido por `.gitignore`.

En PowerShell:

```powershell
Copy-Item .env.example .env
```

Después, abre una terminal en la carpeta del proyecto y ejecuta:

```sh
npm install
npm run dev
```

Abre la dirección que indique la terminal. La pantalla inicial está en `src/App.vue`.

Para verificar la compilación, ejecuta `npm run build`.

## Crear pausas activas

La opción **Crear pausa activa** está disponible en `/rutinas` para administradores y docentes. El catálogo carga los ejercicios activos de Supabase; quien tenga permiso de creación puede ordenarlos, asignar nombre, intensidad y visibilidad, y guardar la pausa.

Para reutilizar el esquema actual, una pausa se guarda como una fila de `rutina`, una parte de tipo `sesion` en `rutina_partes` y sus ejercicios ordenados en `rutina_ejercicio`. La visibilidad pública o privada se guarda en `rutina.visibilidad`, y las políticas RLS existentes controlan quién puede crearla. Deben estar aplicadas las tablas y políticas de `supabase/schema_V3.sql`; no se usa el servidor ni las tablas PostgreSQL del proyecto anterior.

## Trabajo en equipo

Trabaja en una rama por cambio. Si cambian las dependencias, incluye los cambios de `package.json` y `package-lock.json` en el mismo commit. Con el archivo de bloqueo disponible, usa `npm ci` para instalar las mismas versiones que el resto del equipo.

## RF-02

Para este caso se hace uso de los siguientes comandos para instalación/inicialización de Supabase CLI
en la raiz del proyecto se ejecuta "npx supabase login", luego de completar este paso se ejecuta npx supabase link --project-ref TU_PROJECT_ID, el project_id corresponde al codigo de 20 letras que aparece en la url del dashboard de supabase (https://supabase.com/dashboard/project/TU_PROJECT_ID).

En caso de modificar la función, para volver a desplegarla se hace uso de "npx supabase functions deploy gestionar-usuarios --no-verify-jwt"

para efecto de prueba se hizo uso de Postman.
