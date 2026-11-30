
import { supabase } from '../lib/supabase'

// Obtener las pausas del docente autenticado
export async function obtenerMisPausas(
  fechaDesde,
  fechaHasta
) {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser()

  if (authError) throw authError

  if (!user) {
    throw new Error('No existe una sesión activa.')
  }

  const registros = []
  const limite = 500

  for (let desde = 0; ; desde += limite) {
    const { data, error } = await supabase
      .from('registro_pausa')
      .select(`
        id_registro,
        id_usuario,
        id_rutina,
        fecha_inicio,
        duracion_segundos,
        terminada
      `)
      .eq('id_usuario', user.id)
      .gte('fecha_inicio', fechaDesde)
      .lt('fecha_inicio', fechaHasta)
      .order('fecha_inicio', { ascending: false })
      .order('id_registro', { ascending: false })
      .range(desde, desde + limite - 1)

    if (error) throw error

    registros.push(...(data || []))

    if (!data || data.length < limite) break
  }

  return registros
}

// Calcular la cantidad de pausas por día
export function calcularActividadSemanal(
  registros,
  inicioSemana
) {
  const dias = [
    'Lun', 'Mar', 'Mié', 'Jue',
    'Vie', 'Sáb', 'Dom'
  ]

  return dias.map((dia, indice) => {
    const inicio = new Date(inicioSemana)

    inicio.setDate(inicio.getDate() + indice)

    const fin = new Date(inicio)

    fin.setDate(fin.getDate() + 1)

    const pausas = registros.filter(registro => {
      const fecha = new Date(registro.fecha_inicio)

      return fecha >= inicio && fecha < fin
    })

    return {
      dia,
      cantidad: pausas.length,
      completadas: pausas.filter(
        pausa => pausa.terminada === true
      ).length,
      incompletas: pausas.filter(
        pausa => pausa.terminada === false
      ).length
    }
  })
}
