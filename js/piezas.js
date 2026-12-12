import { $ } from './util.js'
import { icono } from './iconos.js'
import { filas, grandes, coran, qaf } from './letras.js'

export const cara = (persona) => persona === 'favoritas'
  ? `<div class="cara estrella">${icono('estrella_llena')}</div>`
  : `<img class="cara" src="caras/${persona}.jpg" alt="" width="640" height="640" decoding="async">`
export const opcion = (h, ico, t, v) => `<button class="opcion" data-h="${h}" data-v="${v}">${icono(ico)}<div>${t}</div></button>`

let t
export function avisar(texto) {
  const a = $('#aviso'); a.textContent = texto; a.classList.add('ver')
  clearTimeout(t); t = setTimeout(() => a.classList.remove('ver'), 3800)
}

export const hoja = $('#hoja')
export function abrirHoja(html) { hoja.innerHTML = html; if (!hoja.open) hoja.showModal(); hoja.scrollTop = 0 }
// Tocar fuera la cierra; pero no al levantar el dedo que la acaba de abrir.
hoja.addEventListener('click', (ev) => { if (ev.target === hoja && dedoNuevo) hoja.close() })
let dedoNuevo = false
hoja.addEventListener('pointerdown', () => { dedoNuevo = true })
hoja.addEventListener('close', () => { dedoNuevo = false })
export function confirmar(titulo, texto, boton, hacer) {
  abrirHoja(`<h2>${titulo}</h2><p>${texto}</p><div class="botones"><button class="boton-lleno" data-h="si">${boton}</button><button class="boton-texto" data-h="no">Cancelar</button></div>`)
  confirmar.hacer = hacer
}

/** El nombre en cúfico, que se cubre de oro de derecha a izquierda. */
const dibujo = ([caja, d], clase = '') => `<svg class="${clase}" viewBox="${caja}"><path d="${d}"/></svg>`
export const nombreDorado = (sura) => { const g = sura ? grandes[sura.n - 1] : coran; return `<div class="dorado" aria-hidden="true">${dibujo(g)}${dibujo(g, 'oro')}</div>` }
export const letraQaf = dibujo(qaf)
/** En las listas, todos con la misma altura para que compartan renglón: 1,82 veces el cuerpo de la letra. */
export const nombreFila = (sura) => { const [x, w, d] = filas[sura.n - 1]; return `<svg class="ar" viewBox="${x} -1250 ${w} 1818" style="width:${(w * .022).toFixed(1)}px" role="img" aria-label="${sura.ar}" lang="ar"><path d="${d}"/></svg>` }
