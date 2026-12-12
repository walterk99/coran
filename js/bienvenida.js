/** Lo primero que se ve: ponerla en la pantalla de inicio, elegir color y decir qué auriculares se usan. */
import { $ } from './util.js'
import { icono } from './iconos.js'
import { ajustes } from './ajustes.js'
import { temas } from './temas.js'
import { oidos } from './oidos.js'
import { nombreDorado, letraQaf } from './piezas.js'

export const bienvenida = $('#bienvenida')
export const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const instalada = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches

export const muestra = (t) => `<button class="color" data-h="tema" data-v="${t.id}" role="radio" aria-checked="${t.id === ajustes.tema}" style="--c-fondo:${t.fondo};--c-vivo:${t.vivo};--c-oro:${t.oro}"><i aria-hidden="true">${letraQaf}</i>${t.nombre}</button>`
export const eligeOidos = () => `<div role="radiogroup" aria-label="Auriculares">${oidos.map((o) => `<button class="elige" data-h="oido" data-v="${o.id}" role="radio" aria-checked="${o.id === ajustes.oidos}">${icono('auriculares')}<div><div class="medio">${o.nombre}</div><div class="fino plata">${o.nota}</div></div></button>`).join('')}</div>`
export const consejos = (o) => `<ul class="consejos">${o.consejos.map(([t, x]) => `<li><b>${t}</b><span>${x}</span></li>`).join('')}</ul>`

const pasos = {
  instalar: () => `<h1>Pon el Corán en tu pantalla de inicio</h1><p>Se abre como una app más y guarda las suras para escucharlas sin conexión.</p>
    <ol class="consejos pasos">
      <li><b>Toca Compartir ${icono('compartir')}</b><span>En Safari. Si no lo ves, está dentro de los tres puntos.</span></li>
      <li><b>Elige «Añadir a pantalla de inicio» ${icono('anadir')}</b><span>Hay que bajar un poco en la lista.</span></li>
      <li><b>Toca «Añadir»</b><span>Cierra Safari y ábrela desde el icono nuevo.</span></li>
    </ol><div class="pie"><button class="boton-texto" data-h="paso" data-v="color">Seguir aquí, sin instalarla</button></div>`,
  color: () => `${nombreDorado()}<h1>Elige tu color</h1><p>Puedes cambiarlo cuando quieras, al final de la portada.</p>
    <div class="colores" role="radiogroup" aria-label="Color">${temas.map(muestra).join('')}</div>
    <div class="pie"><button class="boton-lleno" data-h="paso" data-v="oidos">Seguir</button></div>`,
  oidos: () => `<h1>¿Con qué auriculares escuchas?</h1><p>La app manda el archivo original, sin tocarlo. Según cuáles uses, te digo qué ajustar para que suene mejor.</p>${eligeOidos()}
    <div class="pie"><button class="boton-lleno" data-h="paso" data-v="consejos" ${ajustes.oidos ? '' : 'disabled'}>Seguir</button></div>`,
  consejos: () => {
    const o = oidos.find((x) => x.id === ajustes.oidos)
    return `<h1>${o.id === 'otros' ? 'Antes de empezar' : `Deja listos tus ${o.nombre}`}</h1>${consejos(o)}<div class="pie"><button class="boton-lleno" data-h="empezar">Empezar a escuchar</button></div>`
  },
}
export function paso(n) {
  bienvenida.hidden = false
  bienvenida.innerHTML = `<div class="paso">${pasos[n]()}</div>`
  bienvenida.scrollTop = 0
}
