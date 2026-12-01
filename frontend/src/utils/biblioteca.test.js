// Pruebas de RF-10. Se corren con: npm test (desde la carpeta frontend).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filtrosVacios, normalizarTexto, hayFiltros, filtrarEjercicios } from './biblioteca.js'

const YO = 'usuario-1'
const OTRO = 'usuario-2'

const EJERCICIOS = [
  {
    id_ejercicio: 1, id_usuario_creador: YO, nombre: 'Brazos arriba',
    descripcion: 'Estiramos los brazos hacia el techo.', objetivo: 'Activar el cuerpo.',
    instrucciones: 'Ponte de pie\nSube los brazos', categoria: 'estiramiento',
    dificultad: 'baja', zona_cuerpo: 'brazos_hombros',
  },
  {
    id_ejercicio: 2, id_usuario_creador: OTRO, nombre: 'Respiración del globo',
    descripcion: 'Inflamos la guatita como un globo.', objetivo: 'Calmar al curso.',
    instrucciones: null, categoria: 'respiracion',
    dificultad: 'baja', zona_cuerpo: 'tronco_espalda',
  },
  {
    id_ejercicio: 3, id_usuario_creador: OTRO, nombre: 'Saltos de rana',
    descripcion: 'Saltamos en el puesto.', objetivo: 'Mover las piernas.',
    instrucciones: 'Agáchate\nSalta', categoria: 'movimiento',
    dificultad: 'alta', zona_cuerpo: 'piernas_pies',
  },
]

function ids(lista) {
  return lista.map(ejercicio => ejercicio.id_ejercicio)
}

function filtros(cambios = {}) {
  return { ...filtrosVacios(), ...cambios }
}

test('sin filtros se muestran todos', () => {
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtrosVacios(), YO)), [1, 2, 3])
  assert.equal(hayFiltros(filtrosVacios()), false)
})

test('la búsqueda no distingue tildes ni mayúsculas', () => {
  assert.equal(normalizarTexto('  Respiración '), 'respiracion')
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ texto: 'RESPIRACION' }), YO)), [2])
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ texto: 'agachate' }), YO)), [3])
})

test('la búsqueda exige todas las palabras y mira categoría y zona', () => {
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ texto: 'brazos techo' }), YO)), [1])
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ texto: 'brazos globo' }), YO)), [])
  // "piernas" está en la zona "Piernas y pies" y en el objetivo del 3.
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ texto: 'piernas' }), YO)), [3])
})

test('filtra por categoría, dificultad y zona, y se pueden combinar', () => {
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ categoria: 'movimiento' }), YO)), [3])
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ dificultad: 'baja' }), YO)), [1, 2])
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ zona_cuerpo: 'tronco_espalda' }), YO)), [2])
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ dificultad: 'baja', texto: 'globo' }), YO)), [2])
  assert.equal(hayFiltros(filtros({ categoria: 'movimiento' })), true)
})

test('«Solo mis ejercicios» deja solo los del usuario', () => {
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ soloMios: true }), YO)), [1])
  assert.deepEqual(ids(filtrarEjercicios(EJERCICIOS, filtros({ soloMios: true }), OTRO)), [2, 3])
})
