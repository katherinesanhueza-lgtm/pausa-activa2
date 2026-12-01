
import { supabase } from '../lib/supabase'
import { obtenerEstadoPausa } from './estadisticasService'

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
        id_rutina_parte,
        fecha_inicio,
        fecha_fin,
        duracion_segundos,
        terminada,
        rutina (
          id_rutina,
          nombre
        )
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

  // Incorporar el nombre y estado de cada pausa
  return registros.map(registro => ({
    ...registro,

    nombreRutina:
      registro.rutina?.nombre ||
      `Rutina #${registro.id_rutina}`,

    estadoPausa: obtenerEstadoPausa(registro)
  }))
}

// Calcular la cantidad de pausas por día
export function calcularActividadSemanal(
  registros = [],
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

    const completadas = pausas.filter(
      pausa =>
        obtenerEstadoPausa(pausa) === 'completada'
    ).length

    const incompletas = pausas.filter(
      pausa =>
        obtenerEstadoPausa(pausa) === 'incompleta'
    ).length

    const sinCierre = pausas.filter(
      pausa =>
        obtenerEstadoPausa(pausa) === 'sin_cierre'
    ).length

    const segundosTotales = pausas.reduce(
      (total, pausa) => {
        const duracion = Number(pausa.duracion_segundos)

        return total + (
          Number.isFinite(duracion) && duracion > 0
            ? duracion
            : 0
        )
      },
      0
    )

    const totalFinalizadas =
      completadas + incompletas

    return {
      dia,
      cantidad: pausas.length,
      completadas,
      incompletas,
      sinCierre,
      totalFinalizadas,
      segundosTotales,
      minutosTotales: Math.round(
        segundosTotales / 60
      ),
      porcentajeCompletadas: totalFinalizadas > 0
        ? Math.round(
            completadas / totalFinalizadas * 100
          )
        : 0
    }
  })
}
