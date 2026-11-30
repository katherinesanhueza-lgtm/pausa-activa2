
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

// Calcular estadísticas de pausas activas
export function calcularEstadisticas(registros) {
  const fechas = obtenerFechas()

  const hoy = registros.filter(registro => {
    const fecha = new Date(registro.fecha_inicio)

    return (
      fecha >= new Date(fechas.inicioDia) &&
      fecha < new Date(fechas.finDia)
    )
  })

  const semana = registros.filter(registro => {
    const fecha = new Date(registro.fecha_inicio)

    return (
      fecha >= new Date(fechas.inicioSemana) &&
      fecha < new Date(fechas.finSemana)
    )
  })

  const completadas = semana.filter(
    registro => registro.terminada === true
  ).length

  const incompletas = semana.filter(
    registro => registro.terminada === false
  ).length

  const segundos = semana.reduce(
    (total, registro) =>
      total + (registro.duracion_segundos || 0),
    0
  )

  return {
    pausasHoy: hoy.length,
    pausasSemana: semana.length,
    completadas,
    incompletas,
    minutosTotales: Math.round(segundos / 60),
    porcentajeCompletadas: semana.length
      ? Math.round(
          (completadas / semana.length) * 100
        )
      : 0
  }
}
