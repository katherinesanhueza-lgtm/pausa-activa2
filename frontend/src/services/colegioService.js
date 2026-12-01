
import { supabase } from '../lib/supabase'

// Obtener información del colegio
export async function obtenerColegio(idColegio) {
  const { data, error } = await supabase
    .from('colegio')
    .select('*')
    .eq('id_colegio', idColegio)
    .single()

  if (error) throw error

  return data
}

// Obtener docentes de un colegio
export async function obtenerDocentes(idColegio) {
  const { data, error } = await supabase
    .from('perfiles')
    .select(`
      id,
      nombre,
      apellido,
      correo,
      rol,
      activo,
      id_colegio,
      puede_crear_contenido,
      fecha_registro
    `)
    .eq('id_colegio', idColegio)
    .eq('rol', 'docente')
    .order('nombre', { ascending: true })

  if (error) throw error

  return data || []
}

// Obtener registros de pausas de los docentes

export async function obtenerPausasDocentes(
  idsDocentes,
  fechaDesde,
  fechaHasta
) {
  if (!idsDocentes.length) return []

  const registros = []
  const limite = 500

  for (let desde = 0; ; desde += limite) {
    const { data, error } = await supabase
      .from('registro_pausa')
      .select(`
        id_registro,
        id_usuario,
        id_rutina,
        id_rutina_parte,
        fecha_inicio,
        fecha_fin,
        duracion_segundos,
        terminada
      `)
      .in('id_usuario', idsDocentes)
      .gte('fecha_inicio', fechaDesde)
      .lt('fecha_inicio', fechaHasta)
      .order('id_registro', { ascending: true })
      .range(desde, desde + limite - 1)

    if (error) throw error

    registros.push(...(data || []))

    if (!data || data.length < limite) {
      break
    }
  }

  return registros
}


export async function crearDocente(datos) {
  const { data, error } = await supabase.functions.invoke(
    'gestionar-usuarios',
    {
      body: {
        accion: 'crear_usuario',
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        correo: datos.correo.trim().toLowerCase(),
        password: datos.password,
        rol: 'docente',
        puede_crear_contenido: false
      }
    }
  )

  if (error) {
    let mensaje = error.message

    if (error.context instanceof Response) {
      try {
        const respuesta = await error.context.json()
        mensaje = respuesta.error || mensaje
      } catch {
        // Mantener el mensaje original
      }
    }

    throw new Error(mensaje)
  }

  if (data?.error) {
    throw new Error(data.error)
  }

  return data
}
