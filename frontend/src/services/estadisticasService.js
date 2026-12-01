
// Obtener los límites del día y de la semana
export function obtenerFechas() {
  const ahora = new Date()

  const inicioDia = new Date(ahora)
  inicioDia.setHours(0, 0, 0, 0)

  const finDia = new Date(inicioDia)
  finDia.setDate(finDia.getDate() + 1)

  const inicioSemana = new Date(inicioDia)

  // La semana comienza el lunes
  const dia = inicioSemana.getDay()
  const diferencia = dia === 0 ? 6 : dia - 1

  inicioSemana.setDate(
    inicioSemana.getDate() - diferencia
  )

  const finSemana = new Date(inicioSemana)
  finSemana.setDate(finSemana.getDate() + 7)

  return {
    inicioDia: inicioDia.toISOString(),
    finDia: finDia.toISOString(),
    inicioSemana: inicioSemana.toISOString(),
    finSemana: finSemana.toISOString()
  }
}

// Determinar el estado de una pausa
export function obtenerEstadoPausa(registro) {
  if (registro.terminada === true) {
    return 'completada'
  }

  if (!registro.fecha_fin) {
    return 'sin_cierre'
  }

  return 'incompleta'
}

// Calcular estadísticas de pausas activas
export function calcularEstadisticas(registros = []) {
  const fechas = obtenerFechas()

  const inicioDia = new Date(fechas.inicioDia)
  const finDia = new Date(fechas.finDia)

  const inicioSemana = new Date(fechas.inicioSemana)
  const finSemana = new Date(fechas.finSemana)

  // Registros del día actual
  const hoy = registros.filter(registro => {
    const fecha = new Date(registro.fecha_inicio)

    return fecha >= inicioDia && fecha < finDia
  })

  // Registros de la semana actual
  const semana = registros.filter(registro => {
    const fecha = new Date(registro.fecha_inicio)

    return fecha >= inicioSemana && fecha < finSemana
  })

  // Pausas completadas
  const completadas = semana.filter(
    registro =>
      obtenerEstadoPausa(registro) === 'completada'
  ).length

  // Pausas interrumpidas
  const incompletas = semana.filter(
    registro =>
      obtenerEstadoPausa(registro) === 'incompleta'
  ).length

  // Pausas que no tienen fecha de término
  const sinCierre = semana.filter(
    registro =>
      obtenerEstadoPausa(registro) === 'sin_cierre'
  ).length

  // Total de sesiones con resultado definitivo
  const totalFinalizadas = completadas + incompletas

  // Tiempo acumulado durante la semana
  const segundos = semana.reduce((total, registro) => {
    const duracion = Number(registro.duracion_segundos)

    return total + (
      Number.isFinite(duracion) && duracion > 0
        ? duracion
        : 0
    )
  }, 0)

  // Porcentaje de pausas completadas
  const porcentajeCompletadas = totalFinalizadas > 0
    ? Math.round(
        (completadas / totalFinalizadas) * 100
      )
    : 0

  return {
    pausasHoy: hoy.length,
    pausasSemana: semana.length,
    completadas,
    incompletas,
    sinCierre,
    totalFinalizadas,
    segundosTotales: segundos,
    minutosTotales: Math.round(segundos / 60),
    porcentajeCompletadas
  }
}
