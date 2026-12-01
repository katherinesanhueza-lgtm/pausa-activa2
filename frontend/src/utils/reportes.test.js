// Pruebas de RF-16. Se corren con: npm test (desde la carpeta frontend).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MOTIVOS_REPORTE, reporteVacio, validarReporte, aFilaReporte, agruparReportes } from './reportes.js'

test('los motivos son los de la v3', () => {
  assert.deepEqual(MOTIVOS_REPORTE.map(m => m.valor), ['menores', 'derechos_autor', 'inapropiado', 'otro'])
})

test('el motivo es obligatorio y «Otro» pide detalle', () => {
  assert.ok(validarReporte(reporteVacio()).motivo)
  assert.deepEqual(validarReporte({ motivo: 'menores', descripcion: '' }), {})
  assert.ok(validarReporte({ motivo: 'otro', descripcion: '   ' }).descripcion)
  assert.deepEqual(validarReporte({ motivo: 'otro', descripcion: 'El video no carga' }), {})
  assert.ok(validarReporte({ motivo: 'inapropiado', descripcion: 'x'.repeat(501) }).descripcion)
})

test('la fila limpia el detalle y apunta solo al ejercicio', () => {
  const fila = aFilaReporte({ motivo: 'menores', descripcion: '  ' }, { idUsuario: 'u1', idEjercicio: 7 })
  assert.deepEqual(fila, {
    id_usuario_reporta: 'u1', id_ejercicio: 7, id_rutina: null, motivo: 'menores', descripcion: null,
  })
})

test('agrupa por contenido, cuenta motivos y ordena por cantidad', () => {
  const reportes = [
    { id_reporte: 1, id_ejercicio: 7, id_rutina: null, motivo: 'menores', fecha_reporte: '2026-11-30T10:00:00+00:00', ejercicio: { nombre: 'A' } },
    { id_reporte: 2, id_ejercicio: 9, id_rutina: null, motivo: 'otro', fecha_reporte: '2026-11-30T12:00:00+00:00', ejercicio: { nombre: 'B' } },
    { id_reporte: 3, id_ejercicio: 7, id_rutina: null, motivo: 'menores', fecha_reporte: '2026-11-30T11:00:00+00:00', ejercicio: { nombre: 'A' } },
    { id_reporte: 4, id_ejercicio: 7, id_rutina: null, motivo: 'inapropiado', fecha_reporte: '2026-11-30T09:00:00+00:00', ejercicio: { nombre: 'A' } },
  ]
  const grupos = agruparReportes(reportes)

  assert.deepEqual(grupos.map(g => g.clave), ['ejercicio-7', 'ejercicio-9'])
  assert.equal(grupos[0].reportes.length, 3)
  assert.deepEqual(grupos[0].motivos, { menores: 2, inapropiado: 1 })
  assert.equal(grupos[0].ultimo, '2026-11-30T11:00:00+00:00')
  assert.equal(grupos[0].contenido.nombre, 'A')
})

test('con la misma cantidad, primero el reporte más reciente', () => {
  const grupos = agruparReportes([
    { id_reporte: 1, id_ejercicio: 1, id_rutina: null, motivo: 'otro', fecha_reporte: '2026-11-29T10:00:00+00:00' },
    { id_reporte: 2, id_ejercicio: null, id_rutina: 5, motivo: 'otro', fecha_reporte: '2026-11-30T10:00:00+00:00' },
  ])
  assert.deepEqual(grupos.map(g => g.clave), ['rutina-5', 'ejercicio-1'])
  assert.equal(grupos[0].tipo, 'rutina')
})

test('una rutina se reporta con su id y el admin la ve agrupada con sus datos', () => {
  assert.deepEqual(aFilaReporte({ motivo: 'inapropiado', descripcion: '' }, { idUsuario: 'u2', idRutina: 5 }), {
    id_usuario_reporta: 'u2', id_ejercicio: null, id_rutina: 5, motivo: 'inapropiado', descripcion: null,
  })
  const [grupo] = agruparReportes([
    { id_reporte: 8, id_ejercicio: null, id_rutina: 5, motivo: 'inapropiado', fecha_reporte: '2026-12-01T10:00:00+00:00', rutina: { nombre: 'Pausa', visibilidad: 'publica' } },
  ])
  assert.equal(grupo.tipo, 'rutina')
  assert.equal(grupo.idContenido, 5)
  assert.equal(grupo.contenido.visibilidad, 'publica')
})
