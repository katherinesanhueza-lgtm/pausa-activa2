// RF-10: búsqueda y filtros de la biblioteca de ejercicios.
// No dependen de Vue ni de Supabase, así se pueden probar con: npm test
import { CATEGORIAS, ZONAS_CUERPO, textoDe } from './ejercicio.js'

// Filtros al abrir la biblioteca: se muestra todo.
export function filtrosVacios() {
  return {
    texto: '',
    categoria: '',
    dificultad: '',
    zona_cuerpo: '',
    soloMios: false,
  }
}

// Quita tildes y mayúsculas: "Respiración" y "respiracion" se tratan igual.
export function normalizarTexto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function hayFiltros(filtros) {
  return Boolean(
    filtros.texto.trim() ||
    filtros.categoria ||
    filtros.dificultad ||
    filtros.zona_cuerpo ||
    filtros.soloMios
  )
}

// Todo el texto del ejercicio donde se busca, incluidos los nombres de su
// categoría y zona (así "brazos" encuentra los de "Brazos y hombros").
function textoBuscable(ejercicio) {
  return normalizarTexto([
    ejercicio.nombre,
    ejercicio.descripcion,
    ejercicio.objetivo,
    ejercicio.instrucciones,
    textoDe(CATEGORIAS, ejercicio.categoria),
    textoDe(ZONAS_CUERPO, ejercicio.zona_cuerpo),
  ].join(' '))
}

// Devuelve los ejercicios que cumplen todos los filtros elegidos.
// En la búsqueda, cada palabra escrita tiene que aparecer en el ejercicio.
export function filtrarEjercicios(ejercicios, filtros, idUsuario) {
  const palabras = normalizarTexto(filtros.texto).split(/\s+/).filter(Boolean)

  return ejercicios.filter(ejercicio => {
    if (filtros.soloMios && ejercicio.id_usuario_creador !== idUsuario) return false
    if (filtros.categoria && ejercicio.categoria !== filtros.categoria) return false
    if (filtros.dificultad && ejercicio.dificultad !== filtros.dificultad) return false
    if (filtros.zona_cuerpo && ejercicio.zona_cuerpo !== filtros.zona_cuerpo) return false
    if (!palabras.length) return true

    const texto = textoBuscable(ejercicio)
    return palabras.every(palabra => texto.includes(palabra))
  })
}
