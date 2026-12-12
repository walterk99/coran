/**
 * El reproductor. Un solo <audio> y sin Web Audio: en iPhone, pasar el sonido por un AudioContext lo corta al bloquear la pantalla,
 * y cualquier filtro sería una conversión más antes de los AirPods. El archivo llega al iPhone tal cual está publicado.
 */
import { pista, copias } from './catalogo.js'
import { ajustes } from './ajustes.js'
import { archivo, hecha } from './descargas.js'
import { barajar } from './util.js'

export const audio = new EventTarget()
export const NO = 0, TODAS = 1, UNA = 2
const e = { cola: [], orden: [], i: -1, aleatorio: false, repetir: NO, suena: false, cargando: false, sinRed: false, apagado: null }
let aMp3 = false // un FLAC no ha arrancado: lo que quede de sesión, de internet se oye en MP3
const copia = (p) => (aMp3 && copias(p).find((c) => c.ligera)) || copias(p)[0]
/** Está sonando la copia MP3 aunque lo normal sería el FLAC. */
export const enMp3 = () => { const p = actual(); return !!p && aMp3 && !locales.has(p.id) && !!copia(p).ligera }
let el = null, cargada = null, ultima = 0, fallos = 0, reintento = 0, cambiando = false, dormida = false, vigia = 0, lenta = 0
const locales = new Map() // id -> blob: de la que suena y de la siguiente, ya preparadas

export const estadoAudio = e
export const actual = () => pista(e.cola[e.orden[e.i]])
const siguienteDe = () => e.repetir === UNA ? e.i : e.i + 1 < e.orden.length ? e.i + 1 : e.repetir === TODAS ? 0 : -1
export const posicion = () => (cargada && cargada === actual()?.id && el.readyState && el.quiero == null ? Math.max(0, el.currentTime * 1000 - actual().desde) : ultima)
export const duracion = () => actual()?.ms ?? 1
const avisar = () => { audio.dispatchEvent(new Event('cambio')); ficha() }

/** Un elemento nuevo. Desde iOS 26 el de una web-app puede quedarse mudo al volver a abrirla (WebKit 295518): con otro, suena. */
function nuevo() {
  if (el) { const v = el; el = null; v.pause(); v.removeAttribute('src'); v.load() }
  const a = new Audio(); a.preload = 'auto'; el = a; cargada = null
  const oye = (n, f) => a.addEventListener(n, () => { if (el === a) f() })
  oye('playing', () => { fallos = 0; e.suena = true; e.cargando = false; e.sinRed = false; cambiando = false; avisar(); prepararSiguiente() })
  oye('waiting', () => { e.cargando = e.suena; avisar() })
  oye('pause', () => { if (!cambiando && !a.ended) { e.suena = false; e.cargando = false; guardar(); avisar() } })
  oye('timeupdate', alAvanzar)
  oye('ended', alAcabar)
  oye('error', alFallar)
  oye('canplay', () => { // por si el salto al punto de partida no ha entrado
    if (a.quiero != null) { if (Math.abs(a.currentTime - a.quiero) > 1.5) a.currentTime = a.quiero; a.quiero = null }
  })
}

function cargar(ms = 0) {
  const p = actual(); if (!p) return
  const s = (p.desde + ms) / 1000, c = copia(p), u = locales.get(p.id) ?? c.urls[fallos % c.urls.length]
  cambiando = true; ultima = ms; cargada = p.id
  el.src = s > 0 ? `${u}#t=${s.toFixed(3)}` : u
  el.quiero = s > 0 ? s : null
}

function arrancar() {
  e.suena = true; e.cargando = true
  const a = el
  a.play().catch((x) => {
    if (el !== a || x.name === 'AbortError') return
    cambiando = false
    if (x.name === 'NotAllowedError') { e.suena = false; e.cargando = false; dormida = document.hidden; avisar() }
  })
  const antes = a.currentTime, id = cargada
  clearTimeout(vigia); clearTimeout(lenta)
  lenta = setTimeout(() => { if (el === a && cargada === id && e.suena && !a.paused && !a.readyState) pasarAMp3() }, 9000)
  vigia = setTimeout(() => { // dice que suena pero no avanza: el fallo de iOS de arriba
    if (el !== a || !e.suena || a.paused || a.readyState < 3 || a.currentTime !== antes) return
    if (a.vuelto) { pausar(); return }
    const ms = posicion(); nuevo(); el.vuelto = true; cargar(ms); arrancar()
  }, 3500)
  avisar()
}

/** El FLAC no arranca: se sigue con la copia MP3 del mismo recitador, si la hay. */
function pasarAMp3() {
  const p = actual()
  if (aMp3 || !p || locales.has(p.id) || !navigator.onLine || copia(p).ligera || copias(p).length < 2) return false
  aMp3 = true; fallos = 0; cargar(ultima); if (e.suena) arrancar(); return true
}

/** Pone la pista actual. Si está descargada, antes hay que pedir su archivo al disco. */
async function poner(ms = 0, sonar = true) {
  const p = actual(); if (!p) return
  fallos = 0; e.sinRed = false
  if (hecha(p.id) && !locales.has(p.id)) { const u = await archivo(p.id); if (u) locales.set(p.id, u); if (actual() !== p) return }
  cargar(ms); sonar ? arrancar() : avisar()
}

/** Deja lista la siguiente para encadenarla sin esperas: con el iPhone bloqueado no da tiempo a nada más. */
async function prepararSiguiente() {
  const j = siguienteDe(), s = j < 0 ? null : pista(e.cola[e.orden[j]]), valen = new Set([actual()?.id, s?.id])
  for (const [id, u] of locales) if (!valen.has(id)) { URL.revokeObjectURL(u); locales.delete(id) }
  if (s && hecha(s.id) && !locales.has(s.id)) { const u = await archivo(s.id); if (u) locales.set(s.id, u) }
}

function alAvanzar() {
  const p = actual(); if (!p || cambiando || cargada !== p.id) return
  ultima = posicion()
  if (e.cargando && !el.paused) { e.cargando = false; avisar() }
  if (e.apagado?.hora && Date.now() >= e.apagado.hora) { e.apagado = null; pausar(); return }
  if (p.hasta && el.currentTime * 1000 >= p.hasta) alAcabar()
  if (Date.now() - guardado > 5000) guardar()
}

function alAcabar() {
  if (cambiando) return
  if (e.apagado?.alAcabar) {
    e.apagado = null
    if (e.i + 1 < e.orden.length) e.i++
    cambiando = true; el.pause(); e.suena = false; e.cargando = false; cargada = null; ultima = 0; cambiando = false; guardar(); avisar(); return
  }
  const j = siguienteDe()
  if (j < 0) { cambiando = true; el.pause(); cambiando = false; e.suena = false; cargada = null; ultima = 0; guardar(); avisar(); return }
  // Sin esperar a nada entre una sura y otra: si se suelta el sonido un momento, el iPhone bloqueado duerme la app.
  e.i = j; fallos = 0; cargar(0); arrancar(); guardar()
}

function alFallar() {
  const p = actual(); if (!p || !el.getAttribute('src')) return
  const ms = ultima
  if (locales.has(p.id)) { URL.revokeObjectURL(locales.get(p.id)); locales.delete(p.id) }
  else if (pasarAMp3()) return
  if (++fallos <= copia(p).urls.length * 2 && navigator.onLine) { setTimeout(() => { if (actual() === p) { cargar(ms); e.suena && arrancar() } }, 500 * fallos); return }
  cambiando = false; cargada = null; e.sinRed = true; e.cargando = false; avisar()
  clearTimeout(reintento); reintento = setTimeout(volverAProbar, 8000)
}
function volverAProbar() { if (e.sinRed && e.suena && navigator.onLine) { fallos = 0; e.sinRed = false; cargar(ultima); arrancar() } }
addEventListener('online', volverAProbar)

// ---- Lo que se puede pedir

export function lanzar(pistas, i, { aleatorio = false, ms = 0 } = {}) {
  e.cola = pistas.map((p) => p.id); e.aleatorio = aleatorio
  ordenar(i); poner(ms); guardar()
}
function ordenar(i) {
  const n = e.cola.map((_, k) => k)
  e.orden = e.aleatorio ? [i, ...barajar(n.filter((k) => k !== i))] : n
  e.i = e.aleatorio ? 0 : i
}
export function pausar() { el.pause(); e.suena = false; e.cargando = false; guardar(); avisar() }
export function sigue() {
  const p = actual(); if (!p) return
  if (dormida || el.dormido) { const ms = posicion(); nuevo(); dormida = false; ultima = ms }
  if (cargada === p.id && !e.sinRed) arrancar()
  else if (locales.has(p.id) || !hecha(p.id)) { fallos = 0; e.sinRed = false; cargar(ultima); arrancar() } // sin esperas: el permiso para sonar es del toque
  else poner(ultima)
}
export const play = () => (e.suena ? pausar() : sigue())
export function siguiente() { if (e.i + 1 < e.orden.length) e.i++; else if (e.repetir === TODAS) e.i = 0; else return; poner(0); guardar() }
export function anterior() { if (posicion() < 3000 && e.i > 0) { e.i--; poner(0); guardar() } else ir(0) }
export function ir(ms) {
  const p = actual(); if (!p) return
  ultima = Math.min(Math.max(0, ms), p.ms - 500)
  if (cargada === p.id && el.readyState) el.currentTime = (p.desde + ultima) / 1000
  else if (cargada === p.id) el.quiero = (p.desde + ultima) / 1000
  guardar(); avisar()
}
export const saltar = (ms) => ir(posicion() + ms)
export function alAzar() {
  const k = e.orden[e.i]; e.aleatorio = !e.aleatorio
  if (k != null) ordenar(k); guardar(); prepararSiguiente(); avisar()
}
export function repetir() { e.repetir = (e.repetir + 1) % 3; guardar(); prepararSiguiente(); avisar() }
export function apagar(v) { e.apagado = v; avisar() }

// ---- Recordar por dónde iba

let guardado = 0
function guardar() {
  guardado = Date.now()
  if (e.i >= 0) ajustes.punto = { cola: e.cola, orden: e.orden, i: e.i, ms: posicion(), aleatorio: e.aleatorio, repetir: e.repetir }
}
export function recuperar() {
  nuevo()
  const g = ajustes.punto
  if (g && g.cola.every(pista) && g.orden.length === g.cola.length) Object.assign(e, { cola: g.cola, orden: g.orden, i: g.i, aleatorio: g.aleatorio, repetir: g.repetir }), ultima = g.ms
  avisar()
}
let oculta = 0
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { oculta = Date.now(); guardar(); return }
  if (!e.suena && Date.now() - oculta > 4000) el.dormido = true // al volver en pausa, la próxima vez se estrena elemento
  if (dormida) { dormida = false; sigue() } // el iPhone no dejó encadenar la siguiente con la pantalla bloqueada
})
addEventListener('pagehide', guardar)

// ---- Pantalla bloqueada y botones de los auriculares

let dicha = ''
function ficha() {
  const m = navigator.mediaSession, p = actual()
  if (!m || !p) return
  if (dicha !== p.id) {
    dicha = p.id
    m.metadata = new MediaMetadata({
      title: p.sura.nombre, artist: p.rec.nombre, album: p.sura.es,
      artwork: [{ src: new URL(`caras/${p.rec.persona}.jpg`, document.baseURI).href, sizes: '640x640', type: 'image/jpeg' }],
    })
  }
  m.playbackState = e.suena ? 'playing' : 'paused'
  try { m.setPositionState({ duration: p.ms / 1000, position: Math.min(posicion(), p.ms) / 1000, playbackRate: 1 }) } catch {}
}
// Sin «seekforward» ni «seekbackward» a propósito: con ellos el iPhone cambia los botones de sura por los de 10 segundos.
for (const [n, f] of Object.entries({ play: sigue, pause: pausar, nexttrack: siguiente, previoustrack: anterior, seekto: (d) => ir(d.seekTime * 1000) })) {
  try { navigator.mediaSession?.setActionHandler(n, f) } catch {}
}
