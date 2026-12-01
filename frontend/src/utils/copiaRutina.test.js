// Pruebas de RF-05b (copiar una rutina). Se corren con: npm test (desde la carpeta frontend).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  nombreDeCopia, creditoDeCopia, prepararCopia, moverItem, validarCopia,
  aFilaCopia, aFilasPartes, aFilasEjercicios,
} from './copiaRutina.js'

const ORIGINAL = { id_rutina: 7, nombre: 'Pausa de la mañana', descripcion: ' Para 3° básico ', intensidad: 'Alta', creador: { nombre: 'Ana', apellido: 'Pérez' } }
const SENTADILLA = { id_ejercicio: 3, nombre: 'Sentadilla' }
const TIJERAS = { id_ejercicio: 4, nombre: 'Tijeras' }

test('el nombre de la copia lleva «(copia)» y respeta el largo máximo', () => {
  assert.equal(nombreDeCopia('Pausa de la mañana'), 'Pausa de la mañana (copia)')
  assert.ok(nombreDeCopia('x'.repeat(200)).length <= 150)
})

test('el crédito nombra al autor original y se hereda en copias de copias', () => {
  assert.equal(creditoDeCopia(ORIGINAL), '«Pausa de la mañana» de Ana Pérez')
  assert.equal(creditoDeCopia({ nombre: 'Pausa', creador: null }), '«Pausa»') // docente sin acceso al perfil
  assert.equal(creditoDeCopia({ nombre: 'Mi versión', credito_autor_original: '«Pausa» de Ana Pérez' }), '«Pausa» de Ana Pérez')
  assert.ok(creditoDeCopia({ nombre: 'x'.repeat(300), creador: ORIGINAL.creador }).length <= 200)
})

test('prepara la copia en orden, conserva las partes y deja fuera lo no disponible', () => {
  const partes = [{ id_rutina_parte: 21, tipo: 'dia', nombre: 'Martes', orden: 2 }, { id_rutina_parte: 20, tipo: 'dia', nombre: 'Lunes', orden: 1 }]
  const filas = [
    { id_rutina_parte: 21, orden: 1, ejercicio: TIJERAS },
    { id_rutina_parte: 20, orden: 2, ejercicio: TIJERAS },
    { id_rutina_parte: 20, orden: 1, ejercicio: SENTADILLA },
    { id_rutina_parte: 20, orden: 3, ejercicio: null }, // retirado: no se ve
  ]
  const copia = prepararCopia(ORIGINAL, partes, filas)
  assert.deepEqual(copia.partes.map(p => p.nombre), ['Lunes', 'Martes'])
  assert.deepEqual(copia.items.map(i => [i.ejercicio.nombre, i.parte]), [['Sentadilla', 0], ['Tijeras', 0], ['Tijeras', 1]])
  assert.equal(copia.omitidos, 1)
  assert.deepEqual(copia.datos, { nombre: 'Pausa de la mañana (copia)', descripcion: 'Para 3° básico', intensidad: 'Alta', visibilidad: 'privada' })
})

test('sin partes guardadas se usa una sola sesión', () => {
  const copia = prepararCopia({ nombre: 'Pausa' }, [], [{ id_rutina_parte: null, orden: 1, ejercicio: SENTADILLA }])
  assert.equal(copia.partes.length, 1)
  assert.equal(copia.items[0].parte, 0)
  assert.equal(copia.datos.intensidad, 'Media')
})

test('mover un ejercicio no lo saca de su parte', () => {
  const items = [{ ejercicio: SENTADILLA, parte: 0 }, { ejercicio: TIJERAS, parte: 0 }, { ejercicio: TIJERAS, parte: 1 }]
  assert.deepEqual(moverItem(items, 0, 1).map(i => i.ejercicio.id_ejercicio), [4, 3, 4])
  assert.equal(moverItem(items, 1, 1), items) // el siguiente es de otra parte
  assert.equal(moverItem(items, 0, -1), items)
})

test('la copia necesita nombre y al menos un ejercicio', () => {
  assert.deepEqual(validarCopia({ nombre: 'Mi pausa', visibilidad: 'privada' }, [{}]), {})
  const errores = validarCopia({ nombre: '  ', visibilidad: 'otra' }, [])
  assert.ok(errores.nombre && errores.visibilidad && errores.ejercicios)
})

test('las filas guardan el vínculo, el crédito y el orden dentro de cada parte', () => {
  const fila = aFilaCopia({ nombre: ' Mi versión ', descripcion: '', intensidad: 'Baja', visibilidad: 'publica' }, ORIGINAL, 'u-1')
  assert.deepEqual(fila, {
    id_usuario_creador: 'u-1', copia_de: 7, credito_autor_original: '«Pausa de la mañana» de Ana Pérez',
    nombre: 'Mi versión', descripcion: null, intensidad: 'Baja', visibilidad: 'publica', estado: 'activa',
  })
  assert.deepEqual(aFilasPartes([{ tipo: 'dia', nombre: 'Lunes' }, { tipo: 'dia', nombre: 'Martes' }], 9).map(p => p.orden), [1, 2])
  const items = [{ ejercicio: SENTADILLA, parte: 0 }, { ejercicio: TIJERAS, parte: 0 }, { ejercicio: TIJERAS, parte: 1 }]
  assert.deepEqual(aFilasEjercicios(items, 9, [50, 51]), [
    { id_rutina: 9, id_rutina_parte: 50, id_ejercicio: 3, orden: 1 },
    { id_rutina: 9, id_rutina_parte: 50, id_ejercicio: 4, orden: 2 },
    { id_rutina: 9, id_rutina_parte: 51, id_ejercicio: 4, orden: 1 },
  ])
})
