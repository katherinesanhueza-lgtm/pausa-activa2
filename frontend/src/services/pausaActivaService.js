import { supabase } from '../lib/supabase'

async function obtenerUsuarioAutenticado() {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw new Error(`No se pudo verificar la sesión: ${error.message}`)
  if (!data.user) throw new Error('Inicia sesión para continuar.')

  return data.user
}

export async function listarEjerciciosActivos() {
  const { data, error } = await supabase
    .from('ejercicio')
    .select('id_ejercicio,nombre,descripcion,url_video,dificultad,categoria,duracion_segundos')
    .eq('estado', 'activo')
    .order('nombre', { ascending: true })

  if (error) throw new Error(`No se pudo cargar el catálogo: ${error.message}`)

  return data || []
}

export async function listarMisPausas() {
  const user = await obtenerUsuarioAutenticado()
  const { data, error } = await supabase
    .from('rutina')
    .select('id_rutina,nombre,descripcion,intensidad,visibilidad,fecha_creacion')
    .eq('id_usuario_creador', user.id)
    .eq('estado', 'activa')
    .order('fecha_creacion', { ascending: false })

  if (error) throw new Error(`No se pudieron cargar tus pausas: ${error.message}`)

  return data || []
}

export async function listarEjerciciosDePausa(idRutina) {
  if (!Number.isInteger(Number(idRutina)) || Number(idRutina) <= 0) {
    throw new Error('La pausa seleccionada no es válida.')
  }

  const { data, error } = await supabase
    .from('rutina_ejercicio')
    .select(`
      id_ejercicio,
      orden,
      parte:rutina_partes!rutina_ejercicio_id_rutina_parte_fkey(orden),
      ejercicio:ejercicio!rutina_ejercicio_id_ejercicio_fkey(
        id_ejercicio,
        nombre,
        descripcion,
        url_video,
        duracion_segundos
      )
    `)
    .eq('id_rutina', idRutina)
    .order('orden', { ascending: true })

  if (error) throw new Error(`No se pudo cargar la secuencia de la pausa: ${error.message}`)

  const ejercicios = (data || []).map(item => {
    if (!item.ejercicio) {
      throw new Error(`El ejercicio ${item.id_ejercicio} no está disponible para reproducirse.`)
    }

    return {
      ...item.ejercicio,
      ordenParte: item.parte?.orden ?? 0,
      orden: item.orden,
    }
  })

  return ejercicios.sort((a, b) => a.ordenParte - b.ordenParte || a.orden - b.orden)
}

export async function listarPausasComunidad() {
  const user = await obtenerUsuarioAutenticado()
  const campos = 'id_rutina,nombre,descripcion,intensidad,visibilidad,fecha_creacion'

  const [propias, publicas] = await Promise.all([
    supabase
      .from('rutina')
      .select(campos)
      .eq('id_usuario_creador', user.id)
      .eq('estado', 'activa')
      .order('fecha_creacion', { ascending: false }),
    supabase
      .from('rutina')
      .select(campos)
      .neq('id_usuario_creador', user.id)
      .eq('visibilidad', 'publica')
      .eq('estado', 'activa')
      .order('fecha_creacion', { ascending: false }),
  ])

  if (propias.error) throw new Error(`No se pudieron cargar tus pausas: ${propias.error.message}`)
  if (publicas.error) throw new Error(`No se pudieron cargar las pausas de la comunidad: ${publicas.error.message}`)

  return {
    propias: propias.data || [],
    comunidad: publicas.data || [],
  }
}

export async function crearPausaComoRutina({ nombre, descripcion, intensidad, visibilidad, ejercicios }) {
  const user = await obtenerUsuarioAutenticado()

  if (!Array.isArray(ejercicios) || ejercicios.length === 0) {
    throw new Error('Selecciona al menos un ejercicio.')
  }

  const { data: rutina, error: rutinaError } = await supabase
    .from('rutina')
    .insert({
      id_usuario_creador: user.id,
      nombre: nombre.trim(),
      descripcion: descripcion.trim() || null,
      intensidad,
      visibilidad,
      estado: 'activa',
    })
    .select('id_rutina')
    .single()

  if (rutinaError) throw new Error(`No se pudo crear la pausa: ${rutinaError.message}`)

  try {
    const { data: parte, error: parteError } = await supabase
      .from('rutina_partes')
      .insert({
        id_rutina: rutina.id_rutina,
        tipo: 'sesion',
        nombre: 'Ejercicios de la pausa',
        orden: 1,
      })
      .select('id_rutina_parte')
      .single()

    if (parteError) throw parteError

    const relaciones = ejercicios.map((ejercicio, indice) => ({
      id_rutina: rutina.id_rutina,
      id_rutina_parte: parte.id_rutina_parte,
      id_ejercicio: ejercicio.id_ejercicio,
      orden: indice + 1,
    }))
    const { error: ejerciciosError } = await supabase
      .from('rutina_ejercicio')
      .insert(relaciones)

    if (ejerciciosError) throw ejerciciosError
  } catch (error) {
    const { error: limpiezaError } = await supabase
      .from('rutina')
      .delete()
      .eq('id_rutina', rutina.id_rutina)

    if (limpiezaError) {
      throw new Error(`No se completó la pausa (${error.message}) y tampoco se pudo limpiar la rutina parcial (${limpiezaError.message}).`)
    }

    throw new Error(`No se pudieron guardar los ejercicios de la pausa: ${error.message}`)
  }

  return rutina
}
