// Pruebas de los videos de ejercicio (YouTube o archivo .mp4). Se corren con: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { esArchivoDeVideo, tipoDeVideo, esVideoValido, enlaceParaGuardar, urlArchivoConTramo } from './video.js'

const MP4 = 'https://abc.supabase.co/storage/v1/object/public/ejercicios/sentadilla.mp4'

test('reconoce archivos .mp4 y .webm con https', () => {
  assert.equal(esArchivoDeVideo(MP4), true)
  assert.equal(esArchivoDeVideo('https://ejemplo.cl/video.WEBM?v=2'), true)
  assert.equal(esArchivoDeVideo('http://ejemplo.cl/video.mp4'), false) // sin https
  assert.equal(esArchivoDeVideo('https://ejemplo.cl/video.mov'), false)
  assert.equal(esArchivoDeVideo('no es un enlace'), false)
})

test('distingue YouTube, archivo y enlaces que no sirven', () => {
  assert.equal(tipoDeVideo('https://youtu.be/abcDEF12345'), 'youtube')
  assert.equal(tipoDeVideo(MP4), 'archivo')
  assert.equal(tipoDeVideo('https://vimeo.com/1'), '')
  assert.equal(esVideoValido(MP4), true)
  assert.equal(esVideoValido(''), false)
})

test('guarda YouTube con formato único y el archivo tal cual', () => {
  assert.equal(enlaceParaGuardar('https://youtu.be/abcDEF12345?si=x'), 'https://www.youtube.com/watch?v=abcDEF12345')
  assert.equal(enlaceParaGuardar(`  ${MP4}  `), MP4)
})

test('el archivo se reproduce solo en su tramo', () => {
  assert.equal(urlArchivoConTramo(MP4), MP4)
  assert.equal(urlArchivoConTramo(MP4, { inicio: 0, termino: null }), MP4)
  assert.equal(urlArchivoConTramo(MP4, { inicio: 5, termino: 12 }), `${MP4}#t=5,12`)
  assert.equal(urlArchivoConTramo(MP4, { inicio: '3', termino: '' }), `${MP4}#t=3`)
  assert.equal(urlArchivoConTramo(`${MP4}#t=1`, { inicio: 0, termino: 8 }), `${MP4}#t=0,8`)
})
