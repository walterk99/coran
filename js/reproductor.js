/** La barra pequeña y la pantalla entera del reproductor: son la misma pieza, que sube y baja. */
import { $, reloj } from './util.js'
import { icono } from './iconos.js'
import { ajustes } from './ajustes.js'
import { formato } from './catalogo.js'
import * as D from './descargas.js'
import * as A from './audio.js'
import { cara, nombreDorado } from './piezas.js'

export const repro = $('#reproductor')
let puesta = null, arrastre = null

export function reproductor() {
  const p = A.actual(), s = A.estadoAudio
  repro.hidden = !p; if (!p) return
  if (puesta !== p.id) { puesta = p.id; montar(p) }
  const pon = (h, ico, txt, si) => repro.querySelectorAll(`[data-h=${h}]`).forEach((b) => { b.innerHTML = icono(ico); b.setAttribute('aria-label', txt); if (si != null) b.classList.toggle('si', si) })
  const fav = ajustes.favoritas.includes(p.id)
  pon('play', s.suena ? 'pausa' : 'reproducir', s.suena ? 'Pausar' : 'Reproducir')
  pon('estrella', fav ? 'estrella_llena' : 'estrella', fav ? 'Quitar de favoritas' : 'Marcar como favorita', fav)
  pon('luna', 'luna', s.apagado ? 'Apagado automático puesto' : 'Apagado automático', !!s.apagado)
  pon('aleatorio', 'aleatorio', s.aleatorio ? 'Quitar el orden al azar' : 'Orden al azar', s.aleatorio)
  pon('repetir', s.repetir === A.UNA ? 'repetir_una' : 'repetir', ['Repetir', 'Repitiendo la lista', 'Repitiendo esta sura'][s.repetir], s.repetir !== A.NO)
  $('.principal', repro).classList.toggle('cargando', s.cargando && !s.sinRed)
  const q = $('[data-x=quien]', repro)
  q.textContent = s.sinRed ? 'Esperando conexión' : p.rec.nombre; q.classList.toggle('mal', s.sinRed)
  $('[data-x=red]', repro).textContent = s.sinRed ? 'Esperando conexión' : ''
  pieDescarga(); hora()
}

function montar(p) {
  repro.innerHTML = `
    <div class="mini">
      <button class="abrir" data-h="ampliar" aria-label="Abrir el reproductor">${cara(p.rec.persona)}<div><div class="medio una">${p.sura.nombre}</div><div class="fino una plata" data-x="quien"></div></div></button>
      <button class="redondo" data-h="play"></button><button class="redondo" data-h="siguiente" aria-label="Sura siguiente">${icono('siguiente')}</button>
    </div>
    <div class="grande">
      <div class="entre cabo"><button class="boton" data-h="plegar" aria-label="Cerrar el reproductor">${icono('bajar')}</button><span class="entre"><button class="boton" data-h="luna"></button><button class="boton" data-h="estrella"></button></span></div>
      ${nombreDorado(p.sura)}
      <h1 class="una">${p.sura.nombre}</h1><div class="plata">${p.sura.es}, ${p.sura.aleyas} aleyas</div>
      <button class="voz" data-h="voces" aria-label="Cambiar de recitador. Ahora, ${p.rec.nombre}">${cara(p.rec.persona)}<span class="medio una">${p.rec.nombre}</span>${icono('bajar')}</button>
      <div class="tiempo" role="slider" tabindex="0" aria-label="Posición" aria-valuemin="0" aria-valuemax="${Math.round(p.ms / 1000)}"><i></i><b></b></div>
      <div class="entre fino plata"><span data-x="va"></span><span data-x="red" class="mal"></span><span>${reloj(p.ms)}</span></div>
      <div class="entre centro">
        <button class="redondo" data-h="anterior" aria-label="Sura anterior">${icono('anterior')}</button><button class="redondo" data-h="menos" aria-label="Atrás 10 segundos">${icono('atras10')}</button>
        <button class="redondo principal" data-h="play"></button>
        <button class="redondo" data-h="mas" aria-label="Adelante 10 segundos">${icono('adelante10')}</button><button class="redondo" data-h="siguiente" aria-label="Sura siguiente">${icono('siguiente')}</button>
      </div>
      <div class="entre cabo"><button class="boton" data-h="aleatorio"></button><button class="formato fino" data-h="esta"></button><button class="boton" data-h="repetir"></button></div>
    </div>`
  barraTiempo($('.tiempo', repro))
}

export function pieDescarga() {
  const p = A.actual(), b = $('[data-h=esta]', repro); if (!p || !b) return
  const d = D.estado.get(p.id), f = A.enMp3() ? 'MP3' : formato(p.rec)
  b.innerHTML = d?.hecha ? `${f}, descargada` : d && !d.fallo ? `Descargando, ${Math.round(d.parte * 100)} %` : `${D.sePuede ? icono('descargar') : ''}${f}`
  b.disabled = !D.sePuede || (!!d && !d.fallo)
}

function hora() {
  const p = A.actual(); if (!p) return
  const parte = arrastre ?? Math.min(1, A.posicion() / p.ms), t = $('.tiempo', repro)
  repro.style.setProperty('--parte', parte.toFixed(5))
  $('[data-x=va]', repro).textContent = reloj(parte * p.ms)
  t.setAttribute('aria-valuenow', Math.round(parte * p.ms / 1000)); t.setAttribute('aria-valuetext', `${reloj(parte * p.ms)} de ${reloj(p.ms)}`)
}
setInterval(() => { if (!document.hidden && A.estadoAudio.suena && arrastre == null) hora() }, 250)

function barraTiempo(t) {
  const en = (ev) => { const r = t.getBoundingClientRect(); arrastre = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); hora() }
  t.onpointerdown = (ev) => { t.setPointerCapture(ev.pointerId); t.classList.add('tocando'); en(ev) }
  t.onpointermove = (ev) => { if (arrastre != null) en(ev) }
  t.onpointerup = () => { const a = arrastre; arrastre = null; t.classList.remove('tocando'); if (a != null) A.ir(a * A.duracion()) }
  t.onpointercancel = () => { arrastre = null; t.classList.remove('tocando'); hora() }
  t.onkeydown = (ev) => { const d = { ArrowRight: 10000, ArrowLeft: -10000 }[ev.key]; if (d) { ev.preventDefault(); A.saltar(d) } }
}

// ---- Subir y bajar

export function ponerRepro(si) {
  repro.classList.remove('suelto'); repro.style.transform = ''
  repro.classList.toggle('abierto', si)
  document.documentElement.style.overflow = si ? 'hidden' : ''
  if (si) hora()
}
export function abrirRepro(id) {
  if (repro.classList.contains('abierto')) return
  history.pushState({ v: 'repro', id }, ''); ponerRepro(true)
}

let dedo = null
repro.addEventListener('touchstart', (ev) => {
  dedo = ev.touches.length === 1 && !ev.target.closest('.tiempo') ? { y: ev.touches[0].clientY, t: Date.now(), abierto: repro.classList.contains('abierto'), d: 0 } : null
}, { passive: true })
repro.addEventListener('touchmove', (ev) => {
  if (!dedo) return
  const d = ev.touches[0].clientY - dedo.y
  if (!dedo.d && Math.abs(d) < 10) return
  dedo.d = d; ev.preventDefault()
  const alto = repro.clientHeight - $('.mini', repro).offsetHeight
  repro.classList.add('suelto'); repro.style.transform = `translateY(${Math.min(alto, Math.max(0, (dedo.abierto ? 0 : alto) + d))}px)`
}, { passive: false })
const soltar = () => {
  const x = dedo; dedo = null; if (!x?.d) return
  const lejos = Math.abs(x.d) > innerHeight * .25 || Math.abs(x.d) / Math.max(1, Date.now() - x.t) > .5
  const cambia = lejos && (x.abierto ? x.d > 0 : x.d < 0)
  if (!cambia) ponerRepro(x.abierto)
  else if (x.abierto) history.back()
  else { repro.classList.remove('suelto'); abrirRepro(history.state?.id) }
}
repro.addEventListener('touchend', soltar); repro.addEventListener('touchcancel', soltar)
