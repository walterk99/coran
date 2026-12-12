import { pista, copias, ext, tipo } from './catalogo.js'
import { ajustes } from './ajustes.js'

/** id -> { hecha, parte, fallo }. Avisa con el evento «cambio». */
export const estado = new Map()
export const descargas = new EventTarget()
const nombres = new Map() // id -> archivo ya completo
const enMarcha = new Set()
const A_LA_VEZ = 3
let obrero, despierta
export const sePuede = !!navigator.storage?.getDirectory && !!window.Worker

const nombreDe = (p, c) => `${p.rec.id}_${p.sura.n}_${c.bytes}.${ext(c.urls[0])}`
const avisar = (detail) => descargas.dispatchEvent(new CustomEvent('cambio', { detail }))
export const hecha = (id) => !!estado.get(id)?.hecha

export function abrir() {
  if (!sePuede) return Promise.resolve()
  obrero = new Worker('js/obrero.js')
  const leido = new Promise((ok) => {
    obrero.onmessage = ({ data: m }) => {
      if (m.que === 'lista') { leerDisco(m.archivos); ok(); avisar(); seguir() }
      if (m.que === 'avance' && estado.has(m.id)) { estado.set(m.id, { parte: m.parte }); avisar(m.id) }
      if (m.que === 'hecha') { nombres.set(m.id, m.nombre); estado.set(m.id, { hecha: true, parte: 1 }); sale(m.id) }
      if (m.que === 'fallo') {
        // Sin conexión o con la app dormida no es un fallo: se queda en la cola y sigue al volver.
        if (m.lleno || (navigator.onLine && !document.hidden)) estado.set(m.id, { fallo: true, parte: 0 })
        sale(m.id, !m.lleno && (!navigator.onLine || document.hidden))
        if (m.lleno) { parar(ajustes.pendientes.map(pista).filter(Boolean)); descargas.dispatchEvent(new Event('lleno')) }
      }
      if (m.que === 'parada' || m.que === 'borrada') { enMarcha.delete(m.id); avisar(m.id); seguir() }
    }
    obrero.onerror = () => ok()
    setTimeout(ok, 1500)
  })
  obrero.postMessage({ que: 'lista' })
  addEventListener('online', seguir)
  document.addEventListener('visibilitychange', () => document.hidden || seguir())
  return leido
}

function leerDisco(archivos) {
  for (const [nombre, peso] of archivos) {
    const [rec, n, resto] = nombre.split('_'), p = pista(`${rec}/${n}`), c = p && copias(p).find((x) => nombreDe(p, x) === nombre)
    if (!c) { obrero.postMessage({ que: 'borrar', id: '-', nombre }); continue } // de un recitador o una copia que ya no está
    if (peso === c.bytes) { nombres.set(p.id, nombre); estado.set(p.id, { hecha: true, parte: 1 }) }
    else if (!hecha(p.id) && ajustes.pendientes.includes(p.id)) estado.set(p.id, { parte: peso / c.bytes })
    else if (!ajustes.pendientes.includes(p.id)) obrero.postMessage({ que: 'borrar', id: '-', nombre })
  }
  for (const id of ajustes.pendientes) if (pista(id) && !estado.has(id)) estado.set(id, { parte: 0 })
}

function sale(id, sigueEnCola) {
  enMarcha.delete(id)
  if (!sigueEnCola) ajustes.pendientes = ajustes.pendientes.filter((x) => x !== id)
  avisar(id); if (!sigueEnCola) seguir()
}

/** Mantiene tres en marcha y la pantalla encendida mientras baja: el iPhone para las descargas en cuanto se bloquea. */
function seguir() {
  const cola = ajustes.pendientes.filter((id) => pista(id) && !hecha(id))
  if (navigator.onLine) for (const id of cola) {
    if (enMarcha.size >= A_LA_VEZ) break
    if (enMarcha.has(id)) continue
    const p = pista(id), c = copias(p)[0]
    enMarcha.add(id)
    obrero.postMessage({ que: 'bajar', id, nombre: nombreDe(p, c), urls: c.urls.map((u) => new URL(u, document.baseURI).href), bytes: c.bytes })
  }
  if (cola.length && !document.hidden) {
    if (!despierta || despierta.released) navigator.wakeLock?.request('screen').then((w) => { despierta = w }).catch(() => {})
  } else if (despierta) { despierta.release().catch(() => {}); despierta = null }
}

export function bajar(pistas) {
  const nuevas = pistas.filter((p) => !hecha(p.id))
  nuevas.forEach((p) => estado.set(p.id, { parte: estado.get(p.id)?.parte ?? 0 }))
  ajustes.pendientes = [...new Set([...ajustes.pendientes, ...nuevas.map((p) => p.id)])]
  navigator.storage.persist?.().catch(() => {}) // que el móvil no las borre por su cuenta
  avisar(); seguir()
}

/** Quita de la cola lo que no ha terminado. */
export function parar(pistas) {
  const ids = new Set(pistas.filter((p) => !hecha(p.id)).map((p) => p.id))
  ajustes.pendientes = ajustes.pendientes.filter((id) => !ids.has(id))
  for (const id of ids) if (estado.has(id)) {
    estado.delete(id)
    const p = pista(id); obrero.postMessage({ que: 'borrar', id, nombre: nombreDe(p, copias(p)[0]) })
  }
  avisar(); seguir()
}

export function borrar(pistas) {
  parar(pistas)
  for (const p of pistas) if (hecha(p.id)) { obrero.postMessage({ que: 'borrar', id: p.id, nombre: nombres.get(p.id) }); nombres.delete(p.id); estado.delete(p.id) }
  avisar()
}

/** El archivo guardado, listo para sonar. El navegador lo lee del disco a medida que hace falta. */
export async function archivo(id) {
  const nombre = nombres.get(id)
  if (!nombre) return null
  try {
    const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('audios')
    const f = await (await d.getFileHandle(nombre)).getFile()
    return URL.createObjectURL(f.slice(0, f.size, tipo(ext(nombre))))
  } catch { nombres.delete(id); estado.delete(id); avisar(id); return null }
}
